insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('wca3-files','wca3-files',false,12582912,array['application/octet-stream']);
create table wca3.media(ref uuid primary key references wca_private.wca_reports on delete cascade,path text unique default gen_random_uuid()::text,ready boolean default false,attempt timestamptz);
alter table wca3.media enable row level security;
create function wca3.valid_worker(token text) returns boolean language sql stable set search_path='' as $$
 select exists(select from vault.decrypted_secrets cross join generate_series(0,1) as x(delta) where name='wca_worker' and encode(extensions.hmac((floor(extract(epoch from now())/60)-delta)::text,decrypted_secret,'sha256'),'hex')=token)
$$;
create function wca3.pack(p jsonb) returns bytea language sql set search_path='' as $$
 select extensions.pgp_sym_encrypt(jsonb_build_object('audioDataUrl',p->'audioDataUrl','photoDataUrls',p->'photoDataUrls')::text,wca3.secret(),'cipher-algo=aes256')
$$;
create function public.wca3_media_job(token text) returns jsonb language plpgsql security definer set search_path='' as $$
declare j wca3.media;
begin
 if not wca3.valid_worker(token) then return null;end if;
 select * into j from wca3.media where not ready and (attempt is null or attempt<now()-interval '5 minutes') order by attempt nulls first limit 1 for update skip locked;
 if not found then return '{}'::jsonb;end if;
 update wca3.media set attempt=now() where ref=j.ref;
 return (select jsonb_build_object('path',j.path,'ref',j.ref,'content',encode(wca3.pack(payload),'base64')) from wca_private.wca_reports where id=j.ref);
end $$;
create function public.wca3_media_commit(token text,ref uuid,path text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not wca3.valid_worker(token) then return false;end if;
 update wca3.media m set ready=true where m.ref=$2 and m.path=$3 and not ready and exists(select from storage.objects where bucket_id='wca3-files' and name=$3);
 if not found then return false;end if;
 update wca_private.wca_reports set payload=payload-'photoDataUrls'-'audioDataUrl' where id=$2;
 return true;
end $$;
create function wca3.enqueue_file() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if length(coalesce(new.payload->>'audioDataUrl',''))>0 or (jsonb_typeof(new.payload->'photoDataUrls')='array' and new.payload->'photoDataUrls'<>'[]'::jsonb) then insert into wca3.media(ref) values(new.id); end if;
 return new;
end $$;
create trigger archive_media after insert on wca_private.wca_reports for each row execute function wca3.enqueue_file();
create function wca3.move_files() returns void language plpgsql security definer set search_path='' as $$
begin
 if exists(select from wca3.media where not ready and (attempt is null or attempt<now()-interval '5 minutes')) then
 perform net.http_post(url:='https://knnkzcseqrwgkpxhmvcx.supabase.co/functions/v1/wca3-media',
 headers:=jsonb_build_object('Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='wca_gateway_anon'),'Content-Type','application/json','x-wca-worker',
 (select encode(extensions.hmac(floor(extract(epoch from clock_timestamp())/60)::text,decrypted_secret,'sha256'),'hex') from vault.decrypted_secrets where name='wca_worker')),body:='{}',timeout_milliseconds:=30000);
 end if;
end $$;
select cron.schedule('wca3-media','* * * * *','select wca3.move_files()');
create or replace function public.wca_inbox(ward_id text, page_start integer)
returns table(id uuid,ward text,status text,created timestamptz,payload jsonb)
language plpgsql security definer set search_path='' as $$
begin
 perform wca_private.require_admin();
 return query select r.id,r.ward,r.status,r.created,
 (r.payload - 'photoDataUrls' - 'audioDataUrl') || jsonb_build_object('hasMedia',
    r.payload ? 'audioDataUrl' or r.payload ? 'photoDataUrls' or exists(select from wca3.media m where m.ref=r.id and ready))
 from wca_private.wca_reports r where r.ward=ward_id
 order by r.created desc,r.id limit 250 offset greatest(page_start,0);
end $$;
create or replace function public.wca_media(code uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform wca_private.require_admin();
 insert into wca3.audit(op,kind,ref,ward) select 'view','media',code::text,ward from wca_private.wca_reports where id=code;
 return (select jsonb_build_object('path',m.path,'audioDataUrl',payload->'audioDataUrl','photoDataUrls',payload->'photoDataUrls')
 from wca_private.wca_reports r left join wca3.media m on m.ref=r.id and ready where r.id=code);
end $$;
create function public.wca3_open_file(content text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform wca_private.require_admin();
 return extensions.pgp_sym_decrypt(decode(content,'base64'),wca3.secret())::jsonb;
end $$;
create policy wca3_admin_download on storage.objects for select to authenticated using(bucket_id='wca3-files' and exists(select from public.wca_admins where uid=auth.uid()));
revoke all on all functions in schema wca3 from public,anon,authenticated;
revoke all on function public.wca3_media_job(text),public.wca3_media_commit(text,uuid,text),public.wca3_open_file(text) from public,anon,authenticated;
grant execute on function public.wca3_media_job(text),public.wca3_media_commit(text,uuid,text) to service_role;
grant execute on function public.wca3_open_file(text) to authenticated;
