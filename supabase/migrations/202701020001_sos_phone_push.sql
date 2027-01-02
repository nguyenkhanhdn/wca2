-- Phone-based SOS / support staff assignment & enhanced SOS Web Push alerts.
-- Additive & backward compatible: existing RPCs (wca_support_staff, wca_support_assign) remain intact.

create or replace function wca_private.normalize_vn_phone(p text)
returns text language sql immutable set search_path='' as $$
  select case
    when digits ~ '^84[0-9]{9,10}$' then '0' || substr(digits, 3)
    else digits
  end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as digits) s
$$;
revoke all on function wca_private.normalize_vn_phone(text) from public, anon, authenticated;

alter table wca_private.support_members
  add column if not exists phone text;

create index if not exists support_members_phone_idx
  on wca_private.support_members (wca_private.normalize_vn_phone(phone))
  where phone is not null and phone <> '';

-- Backfill phone column from auth.users where already available (never overwrites non-empty values).
update wca_private.support_members m
set phone = coalesce(
  nullif(wca_private.normalize_vn_phone(u.phone), ''),
  nullif(wca_private.normalize_vn_phone(u.raw_user_meta_data->>'phone'), ''),
  case
    when split_part(coalesce(u.email, ''), '@', 1) ~ '^[+]?[0-9]{9,12}$'
      then wca_private.normalize_vn_phone(split_part(u.email, '@', 1))
    else null
  end
)
from auth.users u
where u.id = m.member
  and (m.phone is null or m.phone = '');

-- Returns staff list with phone number and number of active push notification devices.
create or replace function public.wca_support_staff_v2(w text)
returns table(team text, member uuid, duty text, phone text, push_count integer, email text)
language plpgsql stable security definer set search_path='' as $$
begin
  perform wca_private.require_admin();
  return query
  select
    m.team,
    m.member,
    m.duty,
    coalesce(
      nullif(m.phone, ''),
      nullif(wca_private.normalize_vn_phone(u.phone), ''),
      nullif(wca_private.normalize_vn_phone(u.raw_user_meta_data->>'phone'), ''),
      case
        when split_part(coalesce(u.email, ''), '@', 1) ~ '^[+]?[0-9]{9,12}$'
          then wca_private.normalize_vn_phone(split_part(u.email, '@', 1))
        else ''
      end
    )::text as phone,
    (
      select count(*)::int
      from wca_private.push_devices d
      where d.owner_id = m.member and d.enabled
    ) as push_count,
    u.email::text
  from wca_private.support_members m
  join auth.users u on u.id = m.member
  where m.ward = w
  order by (m.team = '*') desc, m.team, m.duty, u.created_at;
end $$;

-- Assign or remove SOS / support duty officers primarily by phone number.
-- Optional account_email lets an admin link an existing email-based Supabase Auth user
-- whose phone is not yet stored in auth.users.
create or replace function public.wca_support_assign_phone(
  w text,
  g text,
  role_name text,
  phone_num text,
  remove_uid uuid default null,
  account_email text default null
)
returns void language plpgsql security definer set search_path='' as $$
declare
  person uuid;
  norm_phone text := wca_private.normalize_vn_phone(phone_num);
  norm_email text := lower(trim(coalesce(account_email, '')));
begin
  perform wca_private.require_admin();
  if remove_uid is not null then
    delete from wca_private.support_members
    where ward = w and team = g and member = remove_uid;
  else
    if role_name is null or role_name not in ('leader', 'digital', 'ward') then
      raise exception 'invalid role';
    end if;
    if (g = '*') <> (role_name = 'ward') then
      raise exception 'invalid scope';
    end if;
    if g <> '*' and not wca_private.active_team(w, g) then
      raise exception 'invalid group';
    end if;
    if length(norm_phone) not between 9 and 12 then
      raise exception 'invalid phone';
    end if;

    if norm_email <> '' then
      if norm_email not like '%@%' then
        norm_email := norm_email || '@wca2.example.com';
      end if;
      select u.id into person
      from auth.users u
      where lower(u.email) = norm_email
        and (u.email_confirmed_at is not null or u.phone_confirmed_at is not null)
        and u.deleted_at is null
        and (u.banned_until is null or u.banned_until < now())
      limit 1;
    else
      select u.id into person
      from auth.users u
      where (u.email_confirmed_at is not null or u.phone_confirmed_at is not null)
        and u.deleted_at is null
        and (u.banned_until is null or u.banned_until < now())
        and (
          wca_private.normalize_vn_phone(u.phone) = norm_phone
          or wca_private.normalize_vn_phone(u.raw_user_meta_data->>'phone') = norm_phone
          or (
            split_part(coalesce(u.email, ''), '@', 1) ~ '^[+]?[0-9]{9,12}$'
            and wca_private.normalize_vn_phone(split_part(u.email, '@', 1)) = norm_phone
          )
          or exists (
            select 1 from wca_private.support_members sm
            where sm.member = u.id
              and wca_private.normalize_vn_phone(sm.phone) = norm_phone
          )
        )
      order by
        (wca_private.normalize_vn_phone(u.phone) = norm_phone) desc,
        (u.email_confirmed_at is not null) desc,
        u.created_at desc
      limit 1;
    end if;

    if person is null then
      raise exception 'phone_not_found' using errcode = 'P0002';
    end if;

    insert into wca_private.support_members(ward, team, member, duty, phone)
    values (w, g, person, role_name, norm_phone);
  end if;

  perform wca_private.support_signal(w, g);
  insert into public.wca_sos_signal(member, revision)
  select m.member, gen_random_uuid()
  from wca_private.support_members m
  where m.ward = w and (g = '*' or m.team in ('*', g))
  group by m.member
  on conflict(member) do update set revision = excluded.revision;
end $$;

-- Update the emergency phone number on an existing duty assignment without removing it.
create or replace function public.wca_support_phone_update(
  w text,
  g text,
  target_uid uuid,
  phone_num text
)
returns void language plpgsql security definer set search_path='' as $$
declare
  norm_phone text := wca_private.normalize_vn_phone(phone_num);
begin
  perform wca_private.require_admin();
  if length(norm_phone) not between 9 and 12 then
    raise exception 'invalid phone';
  end if;
  update wca_private.support_members
  set phone = norm_phone
  where ward = w and team = g and member = target_uid;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  perform wca_private.support_signal(w, g);
end $$;

-- Readiness summary for SOS officers and enabled Web Push devices in a ward.
create or replace function public.wca_sos_push_status(w text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  u uuid := auth.uid();
  is_admin boolean := exists(select from public.wca_admins where uid = u);
  is_staff boolean := exists(select from wca_private.support_members where ward = w and member = u);
begin
  if u is null or (not is_admin and not is_staff) then
    raise exception 'staff only' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'ward_officers', (
      select count(distinct m.member)::int
      from wca_private.support_members m
      join auth.users usr on usr.id = m.member
      where m.ward = w and m.team = '*' and m.duty = 'ward'
        and usr.deleted_at is null and (usr.banned_until is null or usr.banned_until < now())
    ),
    'ward_push_officers', (
      select count(distinct m.member)::int
      from wca_private.support_members m
      join auth.users usr on usr.id = m.member
      join wca_private.push_devices d on d.owner_id = m.member and d.enabled
      where m.ward = w and m.team = '*' and m.duty = 'ward'
        and usr.deleted_at is null and (usr.banned_until is null or usr.banned_until < now())
    ),
    'leaders', (
      select count(distinct m.member)::int
      from wca_private.support_members m
      join auth.users usr on usr.id = m.member
      where m.ward = w and m.duty = 'leader'
        and usr.deleted_at is null and (usr.banned_until is null or usr.banned_until < now())
    ),
    'leaders_push', (
      select count(distinct m.member)::int
      from wca_private.support_members m
      join auth.users usr on usr.id = m.member
      join wca_private.push_devices d on d.owner_id = m.member and d.enabled
      where m.ward = w and m.duty = 'leader'
        and usr.deleted_at is null and (usr.banned_until is null or usr.banned_until < now())
    ),
    'my_devices', (
      select count(*)::int
      from wca_private.push_devices d
      where d.owner_id = u and d.enabled
    ),
    'vapid_ready', exists(select 1 from vault.secrets where name = 'wca_vapid')
  );
end $$;

-- Prefer phone number as officer identifier in SOS audit history.
create or replace function public.wca_sos_act(cid uuid, rev int, op text, note text, w text, g text)
returns void language plpgsql security definer set search_path='' as $$
declare
  c wca_private.sos_cases%rowtype;
  duty text;
  stamp timestamptz;
  person text;
begin
  select * into strict c from wca_private.sos_cases where id = cid for update;
  duty := wca_private.sos_role(c.ward, c.team);
  if duty is null or c.revision is distinct from rev or c.stage = 'done' or length(note) > 1000 then
    raise exception 'Not permitted';
  end if;
  stamp := clock_timestamp();
  select coalesce(
    nullif(m.phone, ''),
    nullif(wca_private.normalize_vn_phone(u.phone), ''),
    nullif(wca_private.normalize_vn_phone(u.raw_user_meta_data->>'phone'), ''),
    split_part(u.email, '@', 1)
  ) into person
  from auth.users u
  left join wca_private.support_members m
    on m.member = u.id and m.ward = c.ward and m.team in ('*', coalesce(c.team, '*'))
  where u.id = auth.uid()
  order by (m.team = '*') desc nulls last
  limit 1;

  c.history := c.history || jsonb_build_array(jsonb_build_object(
    'at', stamp, 'actor', person, 'uid', auth.uid(), 'op', op, 'note', note,
    'ward', c.ward, 'team', c.team, 'routed', c.routed,
    'toWard', case when op = 'transfer' then w end,
    'toTeam', case when op = 'transfer' then g end
  ));
  if op = 'transfer' and duty = 'ward' and length(trim(note)) > 0 and wca_private.sos_staff(w, '*')
     and (g is null or (wca_private.active_team(w, g) and wca_private.sos_staff(w, g)))
     and (w <> c.ward or g is distinct from c.team) then
    c.ward := w; c.team := g; c.stage := 'new'; c.accepted := null; c.routed := stamp;
  elsif op = 'accept' and c.stage = 'new' then
    c.stage := 'accepted'; c.accepted := stamp;
  elsif op = 'dispatch' and c.stage = 'accepted' and length(trim(note)) > 0 then
    c.stage := 'dispatched';
  elsif op = 'arrive' and c.stage = 'dispatched' then
    c.stage := 'arrived';
  elsif op = 'finish' and c.accepted is not null and length(trim(note)) > 0 then
    c.stage := 'done'; c.finished := stamp;
  else
    raise exception 'Invalid action or destination';
  end if;
  update wca_private.sos_cases
  set ward = c.ward, team = c.team, stage = c.stage, routed = c.routed,
      accepted = c.accepted, finished = c.finished, history = c.history,
      revision = c.revision + 1
  where id = cid;
end $$;

-- Extend SOS push delivery window from 90 seconds to 5 minutes (only while stage = 'new').
-- Handles both schemas: wca3.wca_push_claim (after 202612180004_follow) and public.wca_push_claim.
do $$
declare
  target_schema text := case when to_regprocedure('wca3.wca_push_claim(text,jsonb)') is not null then 'wca3' else 'public' end;
begin
  execute format($fn$
    create or replace function %I.wca_push_claim(token text, seed jsonb default null)
    returns jsonb language plpgsql security definer set search_path='' as $body$
    declare secret jsonb; batch jsonb;
    begin
      if not exists(
        select from vault.decrypted_secrets
        cross join generate_series(0, 1) as x(delta)
        where name = 'wca_worker'
          and encode(extensions.hmac((floor(extract(epoch from now())/60)-delta)::text, decrypted_secret, 'sha256'), 'hex') = token
      ) then
        return null;
      end if;
      if seed is not null then
        perform pg_advisory_xact_lock(198110);
        if not exists(select from vault.secrets where name = 'wca_vapid') then
          perform vault.create_secret(seed::text, 'wca_vapid');
        end if;
      end if;
      select decrypted_secret::jsonb into secret from vault.decrypted_secrets where name = 'wca_vapid';
      if secret is null then return '{}'::jsonb; end if;
      with selected as (
        select j.id, d.sub
        from wca_private.push_jobs j
        join wca_private.push_devices d on d.id = j.device
        where j.due <= now() and j.tries < 4 and d.enabled and j.created > now() - interval '10 minutes'
          and case j.kind
            when 'test' then true
            when 'sos' then j.created > now() - interval '5 minutes'
              and exists(
                select from wca_private.sos_cases s
                where s.id = j.ref and s.stage = 'new'
                  and wca_private.push_allowed(d.owner_id, 'sos', s.ward, s.team)
              )
            when 'support' then exists(
              select from wca_private.support_requests s
              where s.id = j.ref and s.stage = 'new'
                and wca_private.push_allowed(d.owner_id, 'support', s.ward, s.team)
            )
            when 'report' then exists(
              select from wca_private.wca_reports r
              where r.id = j.ref
                and wca_private.push_allowed(d.owner_id, 'report', r.ward, r.payload->>'groupId')
            )
            else false
          end
        order by (j.kind = 'sos') desc, j.created
        limit 30
        for update of j skip locked
      ), leased as (
        update wca_private.push_jobs j
        set tries = tries + 1, due = now() + interval '25 seconds'
        from selected s
        where j.id = s.id
        returning j.id, j.kind, s.sub
      )
      select jsonb_agg(to_jsonb(l)) into batch from leased l;
      return jsonb_build_object('key', secret, 'jobs', coalesce(batch, '[]'));
    end $body$;
  $fn$, target_schema);
end $$;

revoke all on function
  public.wca_support_staff_v2(text),
  public.wca_support_assign_phone(text, text, text, text, uuid, text),
  public.wca_support_phone_update(text, text, uuid, text),
  public.wca_sos_push_status(text)
from public, anon, authenticated;

grant execute on function
  public.wca_support_staff_v2(text),
  public.wca_support_assign_phone(text, text, text, text, uuid, text),
  public.wca_support_phone_update(text, text, uuid, text),
  public.wca_sos_push_status(text)
to authenticated;

notify pgrst, 'reload schema';
