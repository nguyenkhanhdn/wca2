-- Only scoped, non-personal change signals are published. Request data stays private.
create table wca_private.support_members(
 ward text not null, team text not null, member uuid references auth.users(id) on delete cascade,
 duty text not null check(duty in ('leader','digital','ward')),
 primary key(ward,team,member), check((team='*')=(duty='ward'))
);
create index support_by_member on wca_private.support_members(member);
create unique index support_leader on wca_private.support_members(ward,team) where duty='leader';
create table wca_private.support_requests(
 id uuid primary key default gen_random_uuid(), ward text not null, team text not null,
 contact text not null, details text not null, created timestamptz default now() not null,
 stage text not null default 'new', result text not null default '', history jsonb not null default '[]'
);
create index support_by_team on wca_private.support_requests(ward,team,created desc);
create table wca_private.support_reads(
 member uuid references auth.users(id) on delete cascade,
 ticket uuid references wca_private.support_requests(id) on delete cascade,
 primary key(member,ticket)
);
revoke all on wca_private.support_members,wca_private.support_requests,wca_private.support_reads from public,anon,authenticated;

create function wca_private.support_allowed(w text,g text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.wca_admins where uid=auth.uid()) or
 exists(select from wca_private.support_members where member=auth.uid() and ward=w and team in ('*',g))
$$;
revoke all on function wca_private.support_allowed(text,text) from public,anon,authenticated;
create function public.wca_support_scope(w text,g text) returns boolean
language sql stable security definer set search_path='' as $$
 select wca_private.support_allowed(w,g)
$$;
create table public.wca_support_events(
 ward text not null, team text not null, revision uuid not null default gen_random_uuid(),primary key(ward,team)
);
alter table public.wca_support_events enable row level security;
revoke all on public.wca_support_events from public,anon,authenticated;
grant select on public.wca_support_events to authenticated;
create policy support_events_scoped on public.wca_support_events for select to authenticated
 using(public.wca_support_scope(ward,team));
alter publication supabase_realtime add table public.wca_support_events;
create function wca_private.support_signal(w text,g text) returns void
language sql security definer set search_path='' as $$
 insert into public.wca_support_events(ward,team) values(w,g)
 on conflict(ward,team) do update set revision=gen_random_uuid()
$$;
revoke all on function wca_private.support_signal(text,text) from public,anon,authenticated;

-- The seeded directory is shipped with the client. Overrides and deleted entries take precedence.
create function wca_private.active_team(w text,g text) returns boolean language sql stable security definer set search_path='' as $$
 select case when exists(select from public.wca_groups where id=g) then
 exists(select from public.wca_groups where id=g and payload->>'wardId'=w and payload->>'isActive' is distinct from 'false')
 else (w='ward-sontra' and g in ('tdp-st-01','tdp-st-02','tdp-st-03','tdp-st-04'))
 or (w='ward-quangnam-tamky' and g in ('tdp-qn-01','tdp-qn-02','tdp-qn-03'))
 or (w='ward-hue-thuanhoa' and g in ('tdp-hue-01','tdp-hue-02','tdp-hue-03')) end
$$;
revoke all on function wca_private.active_team(text,text) from public,anon,authenticated;

create function public.wca_support_send(w text,g text,contact_info text,body text,request_key uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare code uuid;
begin
 if w is null or g is null or g='*' or not wca_private.active_team(w,g)
 or length(coalesce(trim(body),'')) not between 3 and 4000
 or length(coalesce(contact_info,''))>160 or length(regexp_replace(coalesce(contact_info,''),'[^0-9]','','g')) not between 9 and 12
 then raise exception 'invalid request';end if;
 insert into wca_private.support_requests(id,ward,team,contact,details)
 values(request_key,w,g,trim(contact_info),trim(body)) on conflict(id) do nothing returning id into code;
 if code is not null then perform wca_private.support_signal(w,g);
 elsif not exists(select from wca_private.support_requests where id=request_key and ward=w and team=g and contact=trim(contact_info) and details=trim(body))
 then raise exception 'invalid request key'; end if;
 return request_key;
end $$;
revoke all on function public.wca_support_send(text,text,text,text,uuid) from public;
grant execute on function public.wca_support_send(text,text,text,text,uuid) to anon,authenticated;

create function public.wca_support_roles() returns table(ward text,team text,duty text)
language sql stable security definer set search_path='' as $$
 select m.ward,m.team,m.duty from wca_private.support_members m where member=auth.uid()
$$;
create function public.wca_support_staff(w text) returns table(team text,member uuid,duty text,email text)
language plpgsql stable security definer set search_path='' as $$
begin
 perform wca_private.require_admin();
 return query select m.team,m.member,m.duty,u.email::text from wca_private.support_members m join auth.users u on u.id=m.member where m.ward=w;
end $$;
create function public.wca_support_assign(w text,g text,role_name text,account text,remove_uid uuid default null)
returns void language plpgsql security definer set search_path='' as $$
declare person uuid;
begin
 perform wca_private.require_admin();
 if remove_uid is not null then
 delete from wca_private.support_members where ward=w and team=g and member=remove_uid;
 else
 if g<>'*' and not wca_private.active_team(w,g) then raise exception 'invalid group';end if;
 select id into strict person from auth.users where lower(email)=lower(trim(account)) and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<now());
 insert into wca_private.support_members values(w,g,person,role_name);
 end if;
 perform wca_private.support_signal(w,g);
end $$;

create function public.wca_support_list(page_start integer default 0)
returns table(id uuid,ward text,team text,contact text,details text,created timestamptz,stage text,result text,history jsonb,unread boolean)
language sql stable security definer set search_path='' as $$
 select r.*,s.ticket is null from wca_private.support_requests r
 left join wca_private.support_reads s on s.ticket=r.id and s.member=auth.uid()
 where wca_private.support_allowed(r.ward,r.team)
 order by r.created desc,r.id limit 100 offset greatest(page_start,0)
$$;
create function public.wca_support_act(code uuid,action text,note text default '') returns void
language plpgsql security definer set search_path='' as $$
declare r wca_private.support_requests%rowtype; actor_role text;
begin
 select * into r from wca_private.support_requests where id=code for update;
 if not found or not wca_private.support_allowed(r.ward,r.team) then raise exception 'not authorized' using errcode='42501';end if;
 insert into wca_private.support_reads values(auth.uid(),code) on conflict do nothing;
 if action='read' then return;end if;
 if action is null or not ((action='working' and r.stage='new') or (action='done' and r.stage='working'))
 or length(coalesce(trim(note),''))>1500 or (action='done' and coalesce(trim(note),'')='')
 then raise exception 'invalid transition';end if;
 select duty into actor_role from wca_private.support_members where member=auth.uid() and ward=r.ward and team in ('*',r.team) order by team limit 1;
 update wca_private.support_requests set stage=action,result=trim(note),
 history=history||jsonb_build_array(jsonb_build_object('actor',auth.uid(),'role',coalesce(actor_role,'ward'),'at',now(),'stage',action,'note',trim(note)))
 where id=code;
 perform wca_private.support_signal(r.ward,r.team);
end $$;
revoke all on function public.wca_support_scope(text,text), public.wca_support_roles(),public.wca_support_staff(text),public.wca_support_assign(text,text,text,text,uuid),public.wca_support_list(integer),public.wca_support_act(uuid,text,text) from public,anon,authenticated;
grant execute on function public.wca_support_scope(text,text),public.wca_support_roles(),public.wca_support_staff(text),public.wca_support_assign(text,text,text,text,uuid),public.wca_support_list(integer),public.wca_support_act(uuid,text,text) to authenticated;
