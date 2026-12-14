create extension if not exists pg_net;
create extension if not exists pg_cron;
select vault.create_secret('WCA_PROJECT_ANON_JWT','wca_gateway_anon');
select vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'wca_worker');
create table wca_private.push_devices(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users on delete cascade,
 sub jsonb not null, endpoint text generated always as (sub->>'endpoint') stored unique not null,
 label text not null, enabled boolean not null default true, registered timestamptz default now() not null,
 last_status int, last_attempt timestamptz, tested timestamptz);
create index push_owner on wca_private.push_devices(owner_id);
create table wca_private.push_jobs(
 id uuid primary key default gen_random_uuid(), device uuid references wca_private.push_devices on delete cascade,
 kind text not null, ref uuid, created timestamptz not null default now(), tries int not null default 0,
 due timestamptz not null default now());
create index push_due on wca_private.push_jobs(due);
create index push_device on wca_private.push_jobs(device);
alter table wca_private.push_devices enable row level security;
alter table wca_private.push_jobs enable row level security;
revoke all on wca_private.push_jobs,wca_private.push_devices from public,anon,authenticated;

create function wca_private.push_allowed(u uuid,k text,w text,g text) returns boolean
language sql stable set search_path='' as $$
 select (k in ('report','support') and exists(select from public.wca_admins where uid=u))
 or exists(select from wca_private.support_members m where member=u and ward=w
   and (duty='ward' or (team=g and (duty='leader' or k='support'))))
$$;

create function wca_private.wake_push() returns void language plpgsql security definer set search_path='' as $$
begin
 perform net.http_post(url:='https://knnkzcseqrwgkpxhmvcx.supabase.co/functions/v1/wca-push',
  headers:=jsonb_build_object('Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='wca_gateway_anon'),'Content-Type','application/json','x-wca-worker',
    (select encode(extensions.hmac(floor(extract(epoch from clock_timestamp())/60)::text,decrypted_secret,'sha256'),'hex') from vault.decrypted_secrets where name='wca_worker')),body:='{}',timeout_milliseconds:=20000);
exception when others then raise warning 'WCA push deferred';
end $$;

create function wca_private.queue_push() returns trigger language plpgsql security definer set search_path='' as $$
declare k text:=tg_argv[0]; g text;
begin
 if k='report' then g:=new.payload->>'groupId'; else g:=new.team; end if;
 if tg_op='UPDATE' then
   if new.routed is not distinct from old.routed then return new; end if;
   delete from wca_private.push_jobs where kind=k and ref=new.id;
 end if;
 insert into wca_private.push_jobs(device,kind,ref)
 select id,k,new.id from wca_private.push_devices d where enabled and wca_private.push_allowed(owner_id,k,new.ward,g);
 if found then perform wca_private.wake_push(); end if;
 return new;
exception when others then raise warning 'WCA notification enqueue failed'; return new;
end $$;
create trigger push_sos after insert or update of routed on wca_private.sos_cases for each row execute function wca_private.queue_push('sos');
create trigger push_support after insert on wca_private.support_requests for each row execute function wca_private.queue_push('support');
create trigger push_report after insert on wca_private.wca_reports for each row execute function wca_private.queue_push('report');

create function public.wca_push_devices(action text default 'list',target uuid default null,
 subscription jsonb default null,device_name text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); ep text:=subscription->>'endpoint'; pk text;
begin
 if u is null or not (exists(select from public.wca_admins where uid=u) or
 exists(select from wca_private.support_members where member=u)) then raise exception 'staff only'; end if;
 select decrypted_secret::jsonb->>'pub' into pk from vault.decrypted_secrets where name='wca_vapid';
 if action='register' then
   if pk is null or ep is null or length(ep)>1500 or ep !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/[^[:space:]]+$'
    or coalesce(subscription#>>'{keys,p256dh}','') !~ '^B[A-Za-z0-9_-]{86}$'
    or coalesce(subscription#>>'{keys,auth}','') !~ '^[A-Za-z0-9_-]{22}$'
    or length(subscription::text)>2200 then raise exception 'invalid subscription'; end if;
   perform pg_advisory_xact_lock(hashtextextended(ep,0));
   delete from wca_private.push_devices where endpoint=ep and owner_id<>u;
   if (select count(*) from wca_private.push_devices where owner_id=u and endpoint<>ep)>=12 then raise exception 'device limit'; end if;
   insert into wca_private.push_devices(owner_id,sub,label)
    values(u,subscription,left(coalesce(nullif(trim(device_name),''),'Điện thoại'),48))
    on conflict(endpoint) do update set sub=excluded.sub,label=excluded.label,enabled=true,registered=now(),last_status=null;
 elsif action='remove' then
   delete from wca_private.push_devices where id=target and owner_id=u;
 elsif action in ('on','off') then
   update wca_private.push_devices set enabled=action='on' where id=target and owner_id=u;
   if action='off' and found then delete from wca_private.push_jobs where device=target; end if;
 elsif action='test' then
   update wca_private.push_devices set tested=now() where id=target and owner_id=u and enabled and (tested is null or tested<now()-interval '30 seconds');
   if not found then raise exception 'wait 30 seconds'; end if;
   insert into wca_private.push_jobs(device,kind) values(target,'test');
   perform wca_private.wake_push();
 elsif action<>'list' then raise exception 'invalid action'; end if;
 return jsonb_build_object('key',pk,'devices',coalesce((select jsonb_agg(jsonb_build_object(
  'id',id,'label',label,'enabled',enabled,'current',coalesce(endpoint=ep,false),'status',last_status,'attempt',last_attempt)
  order by registered desc) from wca_private.push_devices where owner_id=u),'[]'));
end $$;

create function public.wca_push_claim(token text,seed jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare secret jsonb; batch jsonb;
begin
 if not exists(select from vault.decrypted_secrets cross join generate_series(0,1) as x(delta) where name='wca_worker' and encode(extensions.hmac((floor(extract(epoch from now())/60)-delta)::text,decrypted_secret,'sha256'),'hex')=token) then return null; end if;
 if seed is not null then
   perform pg_advisory_xact_lock(198110);
   if not exists(select from vault.secrets where name='wca_vapid') then perform vault.create_secret(seed::text,'wca_vapid'); end if;
 end if;
 select decrypted_secret::jsonb into secret from vault.decrypted_secrets where name='wca_vapid';
 if secret is null then return '{}'::jsonb; end if;
 with selected as (
  select j.id,d.sub from wca_private.push_jobs j join wca_private.push_devices d on d.id=j.device
  where j.due<=now() and j.tries<4 and d.enabled and j.created>now()-interval '10 minutes' and
   case j.kind
    when 'test' then true
    when 'sos' then j.created>now()-interval '90 seconds' and exists(select from wca_private.sos_cases s where s.id=j.ref and s.stage='new' and wca_private.push_allowed(d.owner_id,'sos',s.ward,s.team))
    when 'support' then exists(select from wca_private.support_requests s where s.id=j.ref and s.stage='new' and wca_private.push_allowed(d.owner_id,'support',s.ward,s.team))
    when 'report' then exists(select from wca_private.wca_reports r where r.id=j.ref and wca_private.push_allowed(d.owner_id,'report',r.ward,r.payload->>'groupId'))
    else false end
  order by (j.kind='sos') desc,j.created limit 30 for update of j skip locked
 ), leased as (
  update wca_private.push_jobs j set tries=tries+1,due=now()+interval '25 seconds' from selected s where j.id=s.id returning j.id,j.kind,s.sub
 ) select jsonb_agg(to_jsonb(l)) into batch from leased l;
 return jsonb_build_object('key',secret,'jobs',coalesce(batch,'[]'));
end $$;

create function public.wca_push_finish(results jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare r record; dev uuid;
begin
 for r in select * from jsonb_to_recordset(results) as t(id uuid,status int) loop
   select device into dev from wca_private.push_jobs where id=r.id;
   if r.status in (404,410) then delete from wca_private.push_devices where id=dev;
   else
    update wca_private.push_devices set last_status=r.status,last_attempt=now() where id=dev;
    if r.status<500 and r.status not in (408,429) then delete from wca_private.push_jobs where id=r.id; end if;
   end if;
 end loop;
 return true;
end $$;
revoke all on function wca_private.wake_push(),wca_private.queue_push(),wca_private.push_allowed(uuid,text,text,text),
 public.wca_push_devices(text,uuid,jsonb,text),public.wca_push_claim(text,jsonb),public.wca_push_finish(jsonb) from public,anon,authenticated;
grant execute on function public.wca_push_devices(text,uuid,jsonb,text) to authenticated;
grant execute on function public.wca_push_claim(text,jsonb),public.wca_push_finish(jsonb) to service_role;
select cron.schedule('wca-retry-push','* * * * *',$job$
 delete from wca_private.push_jobs where created<now()-interval '10 minutes' or tries>=4;
 select wca_private.wake_push() where exists(select from wca_private.push_jobs where due<=now());
$job$);
notify pgrst,'reload schema';
