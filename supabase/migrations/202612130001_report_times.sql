-- Keep routing separate from the first authenticated human action.
create or replace function public.wca_sync_feed() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
   delete from public.wca_feed where id=old.id;
   return old;
 end if;
 if tg_op='INSERT' then
   if new.status='tdp_dang_xu_ly' then new.status:='moi_tiep_nhan'; end if;
   new.payload:=new.payload || jsonb_build_object('updatedAt',new.created,'statusLogs',
    jsonb_build_array(jsonb_build_object('status',new.status,'timestamp',new.created,
    'action','received','label','Hệ thống nhận phản ánh','note',new.payload->>'routingReason')));
 end if;
 insert into public.wca_feed(id,ward,status,created) values(new.id,new.ward,new.status,new.created)
 on conflict(id) do update set status=excluded.status;
 return new;
end $$;

create or replace function public.wca_change(code uuid,new_status text) returns void
language plpgsql security definer set search_path='' as $$
declare
 r wca_private.wca_reports%rowtype;
 stamp timestamptz;
 logs jsonb;
 who text;
 target text;
 caption text;
begin
 perform wca_private.require_admin();
 select * into strict r from wca_private.wca_reports where id=code for update;
 if new_status='delete' then delete from wca_private.wca_reports where id=code; return; end if;
 logs:=r.payload->'statusLogs';
 stamp:=clock_timestamp();
 select coalesce(nullif(split_part(email,'@',1),''),'Cán bộ') into who from auth.users where id=auth.uid();
 target:=new_status;
 if new_status in ('start','contact') then
   if r.status='da_hoan_thanh' or logs @> jsonb_build_array(jsonb_build_object('action',new_status)) then
     raise exception 'Already recorded';
   end if;
   if new_status='contact' and not logs @> '[{"action":"start"}]' then raise exception 'Not started'; end if;
   target:=case when r.status='moi_tiep_nhan' then 'tdp_dang_xu_ly' else r.status end;
 elsif new_status=r.status then return;
 end if;
 caption:=case new_status when 'start' then 'Nhận xử lý' when 'contact' then 'Đã liên hệ người dân'
 when 'da_hoan_thanh' then 'Đã hoàn thành' when 'da_chuyen_phuong' then 'Đã chuyển phường'
 when 'tdp_dang_xu_ly' then 'Tổ dân phố đang xử lý' else 'Mới tiếp nhận' end;
 update wca_private.wca_reports set status=target,payload=r.payload || jsonb_build_object(
  'updatedAt',stamp,'statusLogs',logs || jsonb_build_array(jsonb_build_object(
  'status',target,'action',new_status,'timestamp',stamp,'actorId',auth.uid(),'actor',who,'label',caption)))
 where id=code;
end $$;
