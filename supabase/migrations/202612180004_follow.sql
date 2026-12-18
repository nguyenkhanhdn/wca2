create or replace function public.wca3_submit(w text,b jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare code uuid:=gen_random_uuid();p wca3.docs;
begin
 if exists(select from jsonb_each(b - 'statusLogs') where jsonb_typeof(value) not in ('string','null')) or length(b::text)>12000 or coalesce(trim(b->>'applicantName'),'')='' or coalesce(b->>'actionType','') not in ('hoc_nghe_ho_tro','de_nghi_giup','bao_nguoi_can_giup','dang_ky_tinh_nguyen','dong_gop','tuyen_dung')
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
create or replace function public.wca3_propose(w text,b jsonb,nonce uuid) returns void language plpgsql security definer set search_path='' as $$
declare g text:=b->>'groupId'; i text:=b->>'id';
begin
 if (not wca3.admin() and not wca3.allowed(w,g)) or not wca_private.active_team(w,g) or length(b::text)>75000 or (coalesce((b->>'_rev')::int,0)>0 and not exists(select from wca3.docs where kind='home' and id=i and ward=w and (team=g or wca3.admin()) and not deleted)) then raise exception 'scope';end if;
 insert into wca3.proposals(id,ward,team,home,base,author,body) values(nonce,w,g,i,coalesce((b->>'_rev')::int,0),auth.uid(),extensions.pgp_sym_encrypt(b::text,wca3.secret())) on conflict(id) do nothing;
 perform wca3.signal(w);
end $$;
create or replace function public.wca3_review(r uuid,approve boolean) returns void language plpgsql security definer set search_path='' as $$
declare p wca3.proposals;
begin
 perform wca_private.require_admin();
 select * into strict p from wca3.proposals where id=r and state='pending' for update;
 if approve then
  if not exists(select from public.wca_admins where uid=p.author) and not exists(select from wca_private.support_members where member=p.author and ward=p.ward and (duty='ward' or (duty='leader' and team=p.team))) then raise exception 'scope';end if;
  if p.author=auth.uid() then raise exception 'second reviewer'; end if;
  perform public.wca3_save('home',p.ward,p.home,p.base,extensions.pgp_sym_decrypt(p.body,wca3.secret())::jsonb,false);
 end if;
 update wca3.proposals set state=case when approve then 'approved' else 'declined' end,reviewer=auth.uid() where id=r;
 insert into wca3.audit(op,kind,ref,ward) values(case when approve then 'approve' else 'decline' end,'proposal',r::text,p.ward);
 perform wca3.signal(p.ward);
end $$;
alter table wca3.docs add column code_hash bytea;
create unique index home_code_per_ward on wca3.docs(ward,code_hash) where kind='home' and not deleted;
create function wca3.check_code() returns trigger language plpgsql set search_path='' as $$
begin
 if new.kind='home' and not new.deleted then
 new.code_hash:=extensions.hmac(lower(trim(extensions.pgp_sym_decrypt(new.sealed,wca3.secret())::jsonb->>'houseCode')),wca3.secret(),'sha256');
 end if;
 return new;
end $$;
create trigger check_home before insert or update on wca3.docs for each row execute function wca3.check_code();
update wca3.docs set changed=changed where kind='home';
create table wca3.followers(device uuid primary key default gen_random_uuid(),ep text unique,sub jsonb,ward text,team text);
create table wca3.outbox(id uuid primary key default gen_random_uuid(),device uuid references wca3.followers on delete cascade,kind text,due timestamptz default now(),tries int default 0,created timestamptz default now());
alter table wca3.followers enable row level security;
alter table wca3.outbox enable row level security;
create function public.wca3_follow(w text,g text,subscription jsonb,enabled boolean) returns text language plpgsql security definer set search_path='' as $$
declare ep text:=subscription->>'endpoint';pk text;
begin
 select decrypted_secret::jsonb->>'pub' into pk from vault.decrypted_secrets where name='wca_vapid';
 if subscription is null then return pk;end if;
   if pk is null or ep is null or length(ep)>1500 or ep !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/[^[:space:]]+$'
    or coalesce(subscription#>>'{keys,p256dh}','') !~ '^B[A-Za-z0-9_-]{86}$'
    or coalesce(subscription#>>'{keys,auth}','') !~ '^[A-Za-z0-9_-]{22}$'
    or length(subscription::text)>2200 then raise exception 'invalid subscription'; end if;
 perform pg_advisory_xact_lock(hashtextextended(ep,0));
 delete from wca3.followers where followers.ep=$3->>'endpoint' and sub->'keys'=subscription->'keys';
 if enabled then
  if not coalesce(wca_private.active_team(w,g),false) then raise exception 'scope';end if;
  insert into wca3.followers(ep,sub,ward,team) values(ep,subscription,w,g);
 end if;
 return 'ok';
end $$;
create function wca3.risk(d jsonb) returns int language sql immutable set search_path='' as $$
 select case when (d#>>'{days,precipitation_sum,0}')::float>=100 or (d#>>'{days,wind_gusts_10m_max,0}')::float>=75 then 2
 when (d#>>'{days,precipitation_sum,0}')::float>=40 or (d#>>'{days,wind_gusts_10m_max,0}')::float>=50 then 1 else 0 end
$$;
create function wca3.notify_followers() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.deleted then return new;end if;
 if (new.kind='alert' and new.data->>'isActive'='true' and (tg_op='INSERT' or old.data->>'isActive' is distinct from 'true'))
 or (new.kind='forecast' and tg_op='UPDATE' and wca3.risk(new.data)>wca3.risk(old.data)) then
 insert into wca3.outbox(device,kind) select device,new.kind from wca3.followers where ward=new.ward and (new.team is null or team=new.team);
 if found then perform wca_private.wake_push();end if;
 end if;
 return new;
end $$;
create trigger follow_alert after insert or update on wca3.docs for each row when (new.kind in ('alert','forecast')) execute function wca3.notify_followers();
alter function public.wca_push_claim(text,jsonb) set schema wca3;
alter function public.wca_push_finish(jsonb) set schema wca3;
create function public.wca_push_claim(token text,seed jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare batch jsonb:=wca3.wca_push_claim(token,seed);extra jsonb;
begin
 if batch is null or not (batch?'key') or jsonb_array_length(batch->'jobs')>0 then return batch;end if;
 with leased as (select id from wca3.outbox where due<=now() and tries<4 and created>now()-interval '10 minutes' order by due limit 20 for update skip locked),
 jobs as (update wca3.outbox o set tries=tries+1,due=now()+interval '45 seconds' from leased l where l.id=o.id returning o.*)
 select jsonb_agg(jsonb_build_object('id',j.id,'sub',f.sub,'kind',j.kind)) into extra from jobs j join wca3.followers f using(device);
 return jsonb_set(batch,'{jobs}',coalesce(extra,'[]'));
end $$;
create function public.wca_push_finish(results jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare r record;
begin
 for r in select * from jsonb_to_recordset(results) as t(id uuid,status int) loop
 if r.status in (404,410) then delete from wca3.followers where device=(select device from wca3.outbox where id=r.id);
 elsif r.status<500 and r.status not in (408,429) then delete from wca3.outbox where id=r.id;end if;
 end loop;
 return wca3.wca_push_finish(results);
end $$;
revoke all on function public.wca_push_claim(text,jsonb),public.wca_push_finish(jsonb) from public,anon,authenticated;
grant execute on function public.wca_push_claim(text,jsonb),public.wca_push_finish(jsonb) to service_role;
grant execute on function public.wca3_follow(text,text,jsonb,boolean) to anon,authenticated;
select cron.schedule('wca3-advisory','30 seconds',$job$
 delete from wca3.outbox where tries>=4 or created<now()-interval '10 minutes';
 select wca_private.wake_push() where exists(select from wca3.outbox where due<=now());
$job$);
