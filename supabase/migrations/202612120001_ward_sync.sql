create table public.wca_admins (uid uuid primary key references auth.users(id) on delete cascade);
create table public.wca_groups (
 id text primary key, payload jsonb,
 check (payload is null or (payload->>'id'=id and payload ? 'wardId'))
);
create table public.wca_reports (
 id uuid primary key, ward text not null, payload jsonb not null,
 created timestamptz not null default clock_timestamp(),
 status text not null check(status in ('moi_tiep_nhan','tdp_dang_xu_ly','da_chuyen_phuong','da_hoan_thanh')),
 check (length(ward) between 1 and 120 and pg_column_size(payload)<=8388608)
);
-- Only this narrow projection and the directory are broadcast.
create table public.wca_feed (
 id uuid primary key, ward text not null, status text not null, created timestamptz not null
);
create index on public.wca_reports(ward,created desc);
create index on public.wca_feed(ward,created desc);
alter table public.wca_admins enable row level security;
alter table public.wca_groups enable row level security;
alter table public.wca_reports enable row level security;
alter table public.wca_feed enable row level security;
revoke all on public.wca_admins,public.wca_groups,public.wca_reports,public.wca_feed from public,anon,authenticated;
grant select on public.wca_groups,public.wca_feed to anon,authenticated;
grant select on public.wca_admins,public.wca_reports to authenticated;
grant insert,update on public.wca_groups to authenticated;
grant update(status),delete on public.wca_reports to authenticated;
create policy self on public.wca_admins for select to authenticated using(uid=(select auth.uid()));
create policy directory on public.wca_groups for select to anon,authenticated using(true);
create policy tracking on public.wca_feed for select to anon,authenticated using(true);
create policy manage_groups on public.wca_groups for all to authenticated
 using(exists(select from public.wca_admins)) with check(exists(select from public.wca_admins));
create policy manage_reports on public.wca_reports for all to authenticated
 using(exists(select from public.wca_admins)) with check(exists(select from public.wca_admins));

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
create trigger sync_feed before insert or update or delete on public.wca_reports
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
 insert into public.wca_reports(id,ward,status,payload) values(code,report->>'wardId',initial,
  report || jsonb_build_object('updatedAt',now(),'statusLogs',jsonb_build_array(jsonb_build_object(
  'status',initial,'timestamp',now(),'label','Đã tiếp nhận','note',report->>'routingReason'))));
 return code;
end $$;
revoke all on function public.wca_submit(jsonb) from public;
grant execute on function public.wca_submit(jsonb) to anon,authenticated;
alter publication supabase_realtime add table public.wca_groups,public.wca_feed;

-- List updates never transfer audio or images. Fetch those only on demand.
create view public.wca_inbox with (security_invoker=true) as
 select id,ward,status,created,
 (payload - 'photoDataUrls' - 'audioDataUrl') || jsonb_build_object('hasMedia',
    payload ? 'audioDataUrl' or payload ? 'photoDataUrls') as payload
 from public.wca_reports;
revoke all on public.wca_inbox from public,anon,authenticated;
grant select on public.wca_inbox to authenticated;
