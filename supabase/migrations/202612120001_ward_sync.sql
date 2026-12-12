create schema wca_private;
revoke all on schema wca_private from public, anon, authenticated;
create table public.wca_admins (uid uuid primary key references auth.users(id) on delete cascade);
create table public.wca_groups (
 id text primary key, payload jsonb,
 check (payload is null or (payload->>'id'=id and payload ? 'wardId'))
);
create table wca_private.wca_reports (
 id uuid primary key, ward text not null, payload jsonb not null,
 created timestamptz not null default clock_timestamp(),
 status text not null check(status in ('moi_tiep_nhan','tdp_dang_xu_ly','da_chuyen_phuong','da_hoan_thanh')),
 check (length(ward) between 1 and 120 and pg_column_size(payload)<=8388608)
);
-- Only this narrow projection and the directory are broadcast.
create table public.wca_feed (
 id uuid primary key, ward text not null, status text not null, created timestamptz not null
);
create index on wca_private.wca_reports(ward,created desc);
create index on public.wca_feed(ward,created desc);
alter table public.wca_admins enable row level security;
alter table public.wca_groups enable row level security;
alter table wca_private.wca_reports enable row level security;
alter table public.wca_feed enable row level security;
revoke all on public.wca_admins,public.wca_groups,wca_private.wca_reports,public.wca_feed from public,anon,authenticated;
grant select on public.wca_groups,public.wca_feed to anon,authenticated;
grant select on public.wca_admins to authenticated;
grant insert,update on public.wca_groups to authenticated;

create policy self on public.wca_admins for select to authenticated using(uid=(select auth.uid()));
create policy directory on public.wca_groups for select to anon,authenticated using(true);
create policy tracking on public.wca_feed for select to anon,authenticated using(true);
create policy manage_groups on public.wca_groups for all to authenticated
 using(exists(select from public.wca_admins where uid=(select auth.uid()))) with check(exists(select from public.wca_admins where uid=(select auth.uid())));
create function public.wca_sync_feed() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
   delete from public.wca_feed where id=old.id;
   return old;
 end if;
 if tg_op='UPDATE' then
   new.payload := new.payload || jsonb_build_object('updatedAt',now(),'statusLogs',
    coalesce(old.payload->'statusLogs','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
     'status',new.status,'timestamp',now(),'actor','Quản trị / Tổ dân phố','label',
     case new.status when 'da_hoan_thanh' then 'Đã hoàn thành' when 'da_chuyen_phuong' then 'Đã chuyển phường'
     when 'tdp_dang_xu_ly' then 'Tổ dân phố đang xử lý' else 'Mới tiếp nhận' end)));
 end if;
 insert into public.wca_feed values(new.id,new.ward,new.status,new.created)
 on conflict(id) do update set status=excluded.status;
 return new;
end $$;
revoke all on function public.wca_sync_feed() from public,anon,authenticated;
create trigger sync_feed before insert or update or delete on wca_private.wca_reports
 for each row execute function public.wca_sync_feed();

create function public.wca_submit(report jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare
 code uuid := gen_random_uuid();
 initial text := case when report->>'routeTarget'='chuyen_phuong' then 'da_chuyen_phuong' else 'tdp_dang_xu_ly' end;
begin
 if jsonb_typeof(report) is distinct from 'object' or length(report::text)>8400000
 or coalesce(trim(report->>'transcript'),'')='' or coalesce(report->>'wardId','') !~ '^[a-zA-Z0-9_-]{1,120}$'
 or coalesce(report->>'category','') not in ('dien','duong','rac','an_ninh','khac')
 or coalesce(report->>'urgency','') not in ('khan_cap','uu_tien','binh_thuong')
 or coalesce(report->>'routeTarget','') not in ('chuyen_phuong','tdp_xu_ly')
 or exists(select from jsonb_each(report) e where e.key not in ('photoDataUrls','statusLogs')
 and jsonb_typeof(e.value) not in ('string','number','null'))
 or jsonb_typeof(report->'title') is distinct from 'string'
 or jsonb_typeof(report->'locationLabel') is distinct from 'string'
 or jsonb_typeof(report->'transcript') is distinct from 'string'
 or (report ? 'audioDataUrl' and report->>'audioDataUrl' !~ '^data:audio/')
 or exists(select from jsonb_array_elements_text(report->'photoDataUrls') p where p is null or p !~ '^data:image/(png|jpeg|webp|gif);base64,')
 then raise exception 'invalid report'; end if;
 insert into wca_private.wca_reports(id,ward,status,payload) values(code,report->>'wardId',initial,
  report || jsonb_build_object('updatedAt',now(),'statusLogs',jsonb_build_array(jsonb_build_object(
  'status',initial,'timestamp',now(),'label','Đã tiếp nhận','note',report->>'routingReason'))));
 return code;
end $$;
revoke all on function public.wca_submit(jsonb) from public;
grant execute on function public.wca_submit(jsonb) to anon,authenticated;
alter publication supabase_realtime add table public.wca_groups,public.wca_feed;

-- List updates never transfer audio or images. Fetch those only on demand.
create function wca_private.require_admin() returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.wca_admins a where a.uid=auth.uid())
 then raise exception 'Admin required' using errcode='42501'; end if;
end $$;
revoke all on function wca_private.require_admin() from public,anon,authenticated;

create function public.wca_inbox(ward_id text, page_start integer)
returns table(id uuid,ward text,status text,created timestamptz,payload jsonb)
language plpgsql security definer set search_path='' as $$
begin
 perform wca_private.require_admin();
 return query select r.id,r.ward,r.status,r.created,
 (r.payload - 'photoDataUrls' - 'audioDataUrl') || jsonb_build_object('hasMedia',
    r.payload ? 'audioDataUrl' or r.payload ? 'photoDataUrls')
 from wca_private.wca_reports r where r.ward=ward_id
 order by r.created desc,r.id limit 250 offset greatest(page_start,0);
end $$;

create function public.wca_media(code uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform wca_private.require_admin();
 return (select jsonb_build_object('audioDataUrl',payload->'audioDataUrl','photoDataUrls',payload->'photoDataUrls')
 from wca_private.wca_reports where id=code);
end $$;

create function public.wca_change(code uuid, new_status text) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform wca_private.require_admin();
 if new_status='delete' then delete from wca_private.wca_reports where id=code;
 else update wca_private.wca_reports set status=new_status where id=code;
 end if;
 if not found then raise exception 'Unknown report'; end if;
end $$;
revoke all on function public.wca_inbox(text,integer),public.wca_media(uuid),public.wca_change(uuid,text) from public,anon,authenticated;
grant execute on function public.wca_inbox(text,integer),public.wca_media(uuid),public.wca_change(uuid,text) to authenticated;
