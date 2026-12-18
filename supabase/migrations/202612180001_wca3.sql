-- Additive deployment. No old records, device subscriptions or local copies removed.
create schema if not exists gis;
create extension if not exists postgis with schema gis;
create schema wca3;
revoke all on schema wca3 from public,anon,authenticated;
select vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'wca3_documents');
create table wca3.audit(n bigint generated always as identity primary key, at timestamptz default now(), actor uuid default auth.uid(), op text, kind text, ref text, ward text, rev int);
create table wca3.docs(
 kind text, id text, ward text not null, team text, rev integer not null default 1, changed timestamptz default now(),
 data jsonb, sealed bytea, deleted boolean not null default false, primary key(kind,id));
create index v3_scope on wca3.docs(ward,team,kind) where not deleted;
create table wca3.history (kind text,id text,rev int, sealed bytea, at timestamptz default now(),primary key(kind,id,rev));
create table wca3.plates(token uuid primary key default gen_random_uuid(),home text unique,ward text,team text,approved jsonb not null);
create table wca3.proposals(id uuid primary key,ward text,team text,home text,base int,author uuid not null,body bytea,state text default 'pending',created timestamptz default now(),reviewer uuid);
create table wca3.snapshots(ward text,slot timestamptz,report jsonb,primary key(ward,slot));
create table wca3.zones(id text primary key,ward text, hazard text, boundary gis.geometry(Polygon,4326));
create index v3_zone_geometry on wca3.zones using gist(boundary);
create table public.wca3_signal(ward text primary key,nonce uuid default gen_random_uuid());
alter table public.wca3_signal enable row level security;
revoke all on public.wca3_signal from public,anon,authenticated;
grant select on public.wca3_signal to anon,authenticated;
create policy signal_read on public.wca3_signal for select to anon,authenticated using(true);
alter publication supabase_realtime add table public.wca3_signal;
do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='wca3' loop
 execute format('alter table wca3.%I enable row level security',t); end loop;
end $$;
create function wca3.secret() returns text language sql stable set search_path='' as $$
 select decrypted_secret from vault.decrypted_secrets where name='wca3_documents'
$$;
create function wca3.admin() returns boolean language sql stable set search_path='' as $$
 select exists(select from public.wca_admins where uid=auth.uid())
$$;
create function wca3.allowed(w text,g text) returns boolean language sql stable set search_path='' as $$
 select wca3.admin() or exists(select from wca_private.support_members m where m.ward=w and m.member=auth.uid() and (duty='ward' or (duty='leader' and team=g)))
$$;
create function wca3.signal(w text) returns void language sql set search_path='' as $$
 insert into public.wca3_signal(ward) values(w) on conflict(ward) do update set nonce=gen_random_uuid()
$$;
-- Only this allowlist can be returned to anonymous sessions.
create function public.wca3_catalog(w text) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'id',id,'rev',rev,'data',case when not deleted then data end) order by changed desc),'[]')
 from wca3.docs where kind='ward' or (ward=w and kind in ('service','counter','officer','alert','program','bulletin','forecast','emergency'))
$$;
create function public.wca3_private(w text) returns jsonb language plpgsql security definer set search_path='' as $$
declare a boolean:=wca3.admin(); keyval text:=wca3.secret(); result jsonb;
begin
 if not a and not exists(select from wca_private.support_members where ward=w and member=auth.uid() and duty in ('ward','leader')) then return '{}'::jsonb; end if;
 insert into wca3.audit(op,kind,ref,ward,rev) select 'view',kind,id,ward,rev from wca3.docs where ward=w and not deleted and sealed is not null and (a or (kind='home' and wca3.allowed(w,team)));
 select jsonb_build_object('docs',coalesce(jsonb_agg(jsonb_build_object('kind',d.kind,'id',d.id,'rev',d.rev,'data',extensions.pgp_sym_decrypt(d.sealed,keyval)::jsonb,'qr',p.token)),'[]')) into result
 from wca3.docs d left join wca3.plates p on p.home=d.id and d.kind='home'
 where d.ward=w and not d.deleted and d.sealed is not null and (a or (d.kind='home' and wca3.allowed(w,d.team)));
 return result || jsonb_build_object('requests',coalesce((select jsonb_agg((to_jsonb(p)-'body')||jsonb_build_object('value',extensions.pgp_sym_decrypt(p.body,keyval)::jsonb) order by created desc)
 from wca3.proposals p where p.ward=w and (a or (author=auth.uid() and wca3.allowed(w,team))) and state='pending'),'[]'),
 'snapshots',case when a then (select jsonb_agg(x) from (select slot,report from wca3.snapshots where ward=w order by slot desc limit 31) x) end,
 'audit',case when a then (select jsonb_agg(x) from (select at,actor,op,kind,ref,rev from wca3.audit where ward=w and op<>'view' order by n desc limit 50)x) end);
end $$;

create function public.wca3_save(k text,w text,i text,v int,b jsonb,drop_row boolean default false) returns int
language plpgsql security definer set search_path='' as $$
declare oldrow wca3.docs; priv boolean:=k in ('home','submission','zone','rescue','evac','case'); g text:=nullif(b->>'groupId',''); val jsonb; geom gis.geometry; newrev int;
begin
 perform wca_private.require_admin();
 if k is null or k not in ('ward','service','officer','counter','alert','program','home','submission','zone','rescue','evac','case','bulletin','emergency')
 or i is null or length(i) not between 1 and 150 or length(w) not between 1 and 100 or coalesce(jsonb_typeof(b),'')<>'object' or length(b::text)>400000
 or b::text ~* '"(cccd|soCCCD|identityNumber)"\s*:' then raise exception 'invalid record'; end if;
 perform pg_advisory_xact_lock(hashtextextended(k||':'||i,0));
 select * into oldrow from wca3.docs where kind=k and id=i for update;
 if coalesce(oldrow.rev,0) is distinct from v or (oldrow.ward is not null and oldrow.ward<>w) or (drop_row and v=0) then raise exception 'version_conflict'; end if;
 if k='ward' and i<>w then raise exception 'wrong ward'; end if;
 val:=(b-array['_rev','_qr','_kind'])||jsonb_build_object('id',i,'wardId',w);
 if k='home' and not drop_row then
  if g is null or not wca_private.active_team(w,g) or coalesce(trim(val->>'headOfHousehold'),'')='' or coalesce(trim(val->>'houseCode'),'')='' or coalesce((val->>'memberCount')::int,0) not between 1 and 999
   or jsonb_typeof(val->'policyCategories') is distinct from 'array' or jsonb_typeof(val->'visitLogs') is distinct from 'array'
   or jsonb_typeof(val->'needsSupportTags') is distinct from 'array' then raise exception 'invalid home'; end if;
  if val ? 'members' and jsonb_array_length(val->'members')>(val->>'memberCount')::int then raise exception 'members'; end if;
  if val->>'consent' is distinct from 'true' then val:=val-'invitation'; end if;
  if (oldrow.team is distinct from g) then delete from wca3.plates where home=i; end if;
  val:=val||jsonb_build_object('updatedAt',now());
 end if;
 if k='home' and drop_row then delete from wca3.plates where home=i; end if;
 if k='zone' then
  delete from wca3.zones where id=i;
  if not drop_row then
   geom:=gis.st_setsrid(gis.st_geomfromgeojson(val->>'geometry'),4326);
   if geom is null or not gis.st_isvalid(geom) or gis.st_npoints(geom)>500 or gis.st_area(geom)<=0 then raise exception 'invalid polygon'; end if;
   insert into wca3.zones values(i,w,val->>'hazard',geom);
  end if;
 end if;
 if k='bulletin' then
  if i<>w then raise exception 'invalid bulletin';end if;
  select jsonb_build_object('period',to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM'),'published',now(),'total',count(*),'done',count(*) filter(where status='da_hoan_thanh'))
  into val from wca_private.wca_reports where ward=w and date_trunc('month',created at time zone 'Asia/Ho_Chi_Minh')=date_trunc('month',now() at time zone 'Asia/Ho_Chi_Minh');
 end if;
 if oldrow.sealed is not null then insert into wca3.history(kind,id,rev,sealed) values(k,i,v,oldrow.sealed); end if;
 newrev:=v+1;
 insert into wca3.docs(kind,id,ward,team,rev,data,sealed,deleted)
 values(k,i,w,g,newrev,case when not priv then val end,case when priv then extensions.pgp_sym_encrypt(val::text,wca3.secret(),'cipher-algo=aes256') end,drop_row)
 on conflict(kind,id) do update set team=excluded.team,rev=excluded.rev,data=excluded.data,sealed=excluded.sealed,changed=now(),deleted=excluded.deleted;
 insert into wca3.audit(op,kind,ref,ward,rev) values(case when drop_row then 'archive' else 'write' end,k,i,w,newrev);
 perform wca3.signal(w);return newrev;
end $$;
create function public.wca3_submit(w text,b jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare code uuid:=gen_random_uuid();p wca3.docs;
begin
 if length(b::text)>12000 or coalesce(trim(b->>'applicantName'),'')='' or coalesce(b->>'actionType','') not in ('hoc_nghe_ho_tro','de_nghi_giup','bao_nguoi_can_giup','dang_ky_tinh_nguyen','dong_gop','tuyen_dung')
 or not exists(select from wca3.docs where kind='ward' and id=w and not deleted) then raise exception 'invalid submission'; end if;
 if nullif(b->>'programId','') is not null then
  select * into p from wca3.docs where kind='program' and ward=w and id=b->>'programId' and not deleted for update;
  if p.id is null or p.data->>'isActive'<>'true' or (p.data->>'slotsRegistered')::int>=(p.data->>'slotsTotal')::int then raise exception 'closed'; end if;
  update wca3.docs set rev=rev+1,data=jsonb_set(data,'{slotsRegistered}',to_jsonb((data->>'slotsRegistered')::int+1)) where kind='program' and id=p.id;
 end if;
 b:=b||jsonb_build_object('id',code,'wardId',w,'status','moi_tiep_nhan','createdAt',now(),'statusLogs','[]'::jsonb);
 insert into wca3.docs(kind,id,ward,team,sealed) values('submission',code::text,w,b->>'groupId',extensions.pgp_sym_encrypt(b::text,wca3.secret()));
 perform wca3.signal(w);return code;
end $$;
create function public.wca3_propose(w text,b jsonb,nonce uuid) returns void language plpgsql security definer set search_path='' as $$
declare g text:=b->>'groupId'; i text:=b->>'id';
begin
 if not wca3.allowed(w,g) or not wca_private.active_team(w,g) or length(b::text)>75000 or (coalesce((b->>'_rev')::int,0)>0 and not exists(select from wca3.docs where kind='home' and id=i and ward=w and team=g and not deleted)) then raise exception 'scope';end if;
 insert into wca3.proposals(id,ward,team,home,base,author,body) values(nonce,w,g,i,coalesce((b->>'_rev')::int,0),auth.uid(),extensions.pgp_sym_encrypt(b::text,wca3.secret())) on conflict(id) do nothing;
 perform wca3.signal(w);
end $$;
create function public.wca3_review(r uuid,approve boolean) returns void language plpgsql security definer set search_path='' as $$
declare p wca3.proposals;
begin
 perform wca_private.require_admin();
 select * into strict p from wca3.proposals where id=r and state='pending' for update;
 if approve then
  if not exists(select from wca_private.support_members where member=p.author and ward=p.ward and (duty='ward' or (duty='leader' and team=p.team))) then raise exception 'scope';end if;
  if p.author=auth.uid() then raise exception 'second reviewer'; end if;
  perform public.wca3_save('home',p.ward,p.home,p.base,extensions.pgp_sym_decrypt(p.body,wca3.secret())::jsonb,false);
 end if;
 update wca3.proposals set state=case when approve then 'approved' else 'declined' end,reviewer=auth.uid() where id=r;
 insert into wca3.audit(op,kind,ref,ward) values(case when approve then 'approve' else 'decline' end,'proposal',r::text,p.ward);
 perform wca3.signal(p.ward);
end $$;

create function public.wca3_plate(i text,v int,enable boolean,show_pin boolean default false) returns uuid language plpgsql security definer set search_path='' as $$
declare d wca3.docs; h jsonb; code uuid;
begin
 perform wca_private.require_admin();
 select * into strict d from wca3.docs where kind='home' and id=i and rev=v and not deleted for update;
 delete from wca3.plates where home=i;
 if enable then
  h:=extensions.pgp_sym_decrypt(d.sealed,wca3.secret())::jsonb;
  insert into wca3.plates(home,ward,team,approved) values(i,d.ward,d.team,jsonb_strip_nulls(jsonb_build_object('address',h->>'address','lat',case when show_pin then h->'lat' end,'lng',case when show_pin then h->'lng' end))) returning token into code;
 end if;
 insert into wca3.audit(op,kind,ref,ward) values(case when enable then 'publish' else 'withdraw' end,'qr',i,d.ward);
 perform wca3.signal(d.ward);return code;
end $$;
create function public.wca3_lookup(code uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare p wca3.plates;
begin
 select * into p from wca3.plates where token=code;
 if not found then return null;end if;
 insert into wca3.audit(op,kind,ref,ward) values('scan','qr',p.home,p.ward);
 return p.approved||jsonb_build_object('ward',p.ward,'team',p.team);
end $$;

create function wca3.snapshot() returns void language sql security definer set search_path='' as $$
 insert into wca3.snapshots
 select w.id,date_trunc('hour',now()),jsonb_build_object(
 'homes',(select count(*) from wca3.docs where kind='home' and ward=w.id and not deleted),
 'people',(select coalesce(sum((extensions.pgp_sym_decrypt(sealed,wca3.secret())::jsonb->>'memberCount')::int),0) from wca3.docs where kind='home' and ward=w.id and not deleted),
 'reports',(select count(*) from wca_private.wca_reports where ward=w.id),
 'openSOS',(select count(*) from wca_private.sos_cases where ward=w.id and stage<>'done'))
 from wca3.docs w where w.kind='ward' and not w.deleted and
 (extract(hour from now() at time zone 'Asia/Ho_Chi_Minh')=7 or exists(select from wca3.docs d where d.ward=w.id and d.kind='alert' and not d.deleted and d.data->>'isActive'='true'))
 on conflict do nothing
$$;
select cron.schedule('wca3-daily','0 0 * * *','select wca3.snapshot()');
select cron.schedule('wca3-incident','0 */2 * * *','select wca3.snapshot()');
revoke all on all functions in schema wca3 from public,anon,authenticated;
revoke all on function public.wca3_private(text),public.wca3_save(text,text,text,int,jsonb,boolean),public.wca3_propose(text,jsonb,uuid),public.wca3_review(uuid,boolean),public.wca3_plate(text,int,boolean,boolean) from public,anon,authenticated;
grant execute on function public.wca3_private(text),public.wca3_save(text,text,text,int,jsonb,boolean),public.wca3_propose(text,jsonb,uuid),public.wca3_review(uuid,boolean),public.wca3_plate(text,int,boolean,boolean) to authenticated;
grant execute on function public.wca3_catalog(text),public.wca3_lookup(uuid),public.wca3_submit(text,jsonb) to anon,authenticated;
