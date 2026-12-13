-- SOS never enters public feeds. Only dispatch assignments confer access.
create table wca_private.sos_zones(ward text,team text,area polygon not null,primary key(ward,team));
create table wca_private.sos_cases(
 id uuid primary key default gen_random_uuid(), receipt uuid unique not null default gen_random_uuid(),
 ward text not null,team text,kind text not null,info jsonb not null,
 stage text not null default 'new',created timestamptz not null default clock_timestamp(),
 routed timestamptz not null default clock_timestamp(),accepted timestamptz,finished timestamptz,
 history jsonb not null default '[]', revision int not null default 0);
create index sos_queue on wca_private.sos_cases(ward,team,created desc);
alter table wca_private.sos_cases enable row level security;
alter table wca_private.sos_zones enable row level security;
revoke all on wca_private.sos_cases,wca_private.sos_zones from public,anon,authenticated;

create function public.wca_sos_zone(w text,g text,ring jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare vertices text;
begin
 perform wca_private.require_admin();
 if ring is null then delete from wca_private.sos_zones where ward=w and team=g;return;end if;
 if not wca_private.active_team(w,g) or jsonb_array_length(ring) not between 4 and 2000
 or ring->0 is distinct from ring->-1 then raise exception 'invalid ring';end if;
 select string_agg(format('(%s,%s)',(p->>0)::float8,(p->>1)::float8),',' order by i)
 into vertices from jsonb_array_elements(ring) with ordinality a(p,i)
 where (p->>0)::float8 between -180 and 180 and (p->>1)::float8 between -90 and 90;
 if vertices is null or npoints(vertices::polygon)<>jsonb_array_length(ring) or area(path(vertices::polygon))<=0 then raise exception 'invalid coordinates';end if;
 insert into wca_private.sos_zones values(w,g,vertices::polygon)
 on conflict(ward,team) do update set area=excluded.area;
end $$;

create function wca_private.sos_staff(w text,g text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from wca_private.support_members m join auth.users u on m.member=u.id
 where m.ward=w and m.team=g and m.duty=case when g='*' then 'ward' else 'leader' end
 and u.deleted_at is null and (u.banned_until is null or u.banned_until<now()))
$$;
create function wca_private.sos_role(w text,g text) returns text
language sql stable security definer set search_path='' as $$
 select duty from wca_private.support_members where member=auth.uid() and ward=w and
 (duty='ward' or (duty='leader' and team=g)) order by duty desc limit 1
$$;

create function public.wca_sos_send(w text,k text,details jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
 x float8:= (details->>'lng')::float8; y float8:= (details->>'lat')::float8;
 acc float8:=(details->>'accuracy')::float8; destination text:=w; grp text; code uuid;
begin
 if k is null or k not in ('y_te','chay_no','an_ninh','ngap_lut','ho_tro_khan')
 or jsonb_typeof(details) is distinct from 'object' or length(details::text)>5000
 then raise exception 'invalid SOS';end if;
 if x is not null and y is not null and acc>0 and acc<=100 and abs(y)<85 and abs(x)<=180 then
   -- Require a single containing zone with the full GPS uncertainty away from its boundary.
   select min(z.ward),min(z.team) into destination,grp from wca_private.sos_zones z
   where z.area @> point(x,y) and wca_private.active_team(z.ward,z.team)
   having count(*)=1 and min(point(x,y) <-> path(z.area))*110000*cos(radians(y))>acc;
 end if;
 destination:=coalesce(destination,w);
 if not wca_private.sos_staff(destination,'*') then raise exception 'No ward officer';end if;
 insert into wca_private.sos_cases(ward,team,kind,info) values(destination,grp,k,
 jsonb_build_object('name',details->>'name','phone',details->>'phone','note',details->>'note',
 'location',details->>'location','lat',y,'lng',x,'accuracy',acc))
 returning receipt into code;
 return code;
end $$;

create function public.wca_sos_track(code uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('stage',stage,'created',created,'accepted',accepted,'finished',finished)
 from wca_private.sos_cases where receipt=code
$$;

create function public.wca_sos_list() returns setof jsonb
language sql stable security definer set search_path='' as $$
 select (to_jsonb(c)-'receipt') || jsonb_build_object('role',wca_private.sos_role(c.ward,c.team),
 'leader',wca_private.sos_staff(c.ward,c.team))
 from wca_private.sos_cases c where wca_private.sos_role(c.ward,c.team) is not null
 order by (c.stage='done'),c.routed desc,c.id limit 500
$$;

create function public.wca_sos_act(cid uuid,rev int,op text,note text,w text,g text) returns void
language plpgsql security definer set search_path='' as $$
declare c wca_private.sos_cases%rowtype; duty text; stamp timestamptz; person text;
begin
 select * into strict c from wca_private.sos_cases where id=cid for update;
 duty:=wca_private.sos_role(c.ward,c.team);
 if duty is null or c.revision is distinct from rev or c.stage='done' or length(note)>1000 then raise exception 'Not permitted';end if;
 stamp:=clock_timestamp();
 select split_part(email,'@',1) into person from auth.users where id=auth.uid();
 c.history:=c.history||jsonb_build_array(jsonb_build_object('at',stamp,'actor',person,'uid',auth.uid(),'op',op,'note',note,
 'ward',c.ward,'team',c.team,'routed',c.routed,'toWard',case when op='transfer' then w end,'toTeam',case when op='transfer' then g end));
 if op='transfer' and duty='ward' and length(trim(note))>0 and wca_private.sos_staff(w,'*')
 and (g is null or (wca_private.active_team(w,g) and wca_private.sos_staff(w,g)))
 and (w<>c.ward or g is distinct from c.team) then
   c.ward:=w;c.team:=g;c.stage:='new';c.accepted:=null;c.routed:=stamp;
 elsif op='accept' and c.stage='new' then c.stage:='accepted';c.accepted:=stamp;
 elsif op='dispatch' and c.stage='accepted' and length(trim(note))>0 then c.stage:='dispatched';
 elsif op='arrive' and c.stage='dispatched' then c.stage:='arrived';
 elsif op='finish' and c.accepted is not null and length(trim(note))>0 then c.stage:='done';c.finished:=stamp;
 else raise exception 'Invalid action or destination';end if;
 update wca_private.sos_cases set ward=c.ward,team=c.team,stage=c.stage,routed=c.routed,accepted=c.accepted,
 finished=c.finished,history=c.history,revision=c.revision+1 where id=cid;
end $$;
revoke all on function wca_private.sos_staff(text,text),wca_private.sos_role(text,text),public.wca_sos_zone(text,text,jsonb),
 public.wca_sos_list(),public.wca_sos_act(uuid,int,text,text,text,text),public.wca_sos_send(text,text,jsonb),public.wca_sos_track(uuid) from public,anon,authenticated;
grant execute on function public.wca_sos_zone(text,text,jsonb),public.wca_sos_list(),public.wca_sos_act(uuid,int,text,text,text,text) to authenticated;
grant execute on function public.wca_sos_send(text,text,jsonb),public.wca_sos_track(uuid) to anon,authenticated;

-- Per-user invalidation, never broadcast incident identifiers, GPS or contact details.
create table public.wca_sos_signal(member uuid primary key, revision uuid not null);
alter table public.wca_sos_signal enable row level security;
revoke all on public.wca_sos_signal from public,anon,authenticated;
grant select on public.wca_sos_signal to authenticated;
create policy own_signal on public.wca_sos_signal for select to authenticated using(member=(select auth.uid()));
alter publication supabase_realtime add table public.wca_sos_signal;
create function wca_private.sos_signal() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.wca_sos_signal(member,revision)
 select member,gen_random_uuid() from wca_private.support_members m
 where (m.ward=new.ward and (duty='ward' or (duty='leader' and m.team=new.team)))
 or (tg_op='UPDATE' and m.ward=old.ward and (duty='ward' or (duty='leader' and m.team=old.team)))
 group by member order by member
 on conflict(member) do update set revision=excluded.revision;
 return new;
end $$;
revoke all on function wca_private.sos_signal() from public,anon,authenticated;
create trigger sos_signal after insert or update on wca_private.sos_cases for each row execute function wca_private.sos_signal();

create function public.wca_sos_ready(w text) returns boolean
language sql stable security definer set search_path='' as $$
 select wca_private.sos_staff(w,'*')
$$;
revoke all on function public.wca_sos_ready(text) from public;
grant execute on function public.wca_sos_ready(text) to anon,authenticated;
