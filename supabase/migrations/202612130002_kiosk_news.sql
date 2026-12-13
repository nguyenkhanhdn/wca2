-- Never copy free-form citizen text into the public feed.
alter table public.wca_feed add column summary text check (char_length(summary) between 1 and 160);
create function wca_private.news_topic(p jsonb) returns text
language sql immutable set search_path='' as $$
 select case p->>'category'
 when 'dien' then case when t like '%mất điện%' then 'Phản ánh mất điện'
   when t like '%đèn%' then 'Sự cố đèn chiếu sáng' else 'Sự cố điện và chiếu sáng' end
 when 'duong' then case when t like '%ổ gà%' then 'Đường có ổ gà'
   when t like '%ngập%' then 'Phản ánh ngập đường'
   when t like '%cống%' then 'Sự cố cống thoát nước' else 'Phản ánh về đường sá' end
 when 'rac' then case when t like '%chưa thu gom%' then 'Rác thải chưa được thu gom'
   when t like '%mùi hôi%' then 'Phản ánh mùi hôi' else 'Phản ánh rác thải và vệ sinh môi trường' end
 when 'an_ninh' then case when t like '%tiếng ồn%' or t like '%ồn ào%' then 'Phản ánh tiếng ồn'
   else 'Phản ánh an ninh trật tự' end
 else 'Phản ánh dân sinh khác' end
 from (select lower(left(p->>'transcript',2000)) t) s
$$;
revoke all on function wca_private.news_topic(jsonb) from public,anon,authenticated;
update public.wca_feed f set summary=wca_private.news_topic(r.payload)
 from wca_private.wca_reports r where r.id=f.id;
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
 insert into public.wca_feed(id,ward,status,created,summary) values(new.id,new.ward,new.status,new.created,wca_private.news_topic(new.payload))
 on conflict(id) do update set status=excluded.status;
 return new;
end $$;

create function public.wca_publish_summary(code uuid, body text) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform wca_private.require_admin();
 if body is null or length(trim(body))>160 or body ~ '(@|[[:cntrl:]]|[0-9]([ .+-]*[0-9]){8})' then
   raise exception 'Invalid summary';
 end if;
 update public.wca_feed f set summary=coalesce(nullif(trim(body),''),wca_private.news_topic(r.payload))
 from wca_private.wca_reports r where f.id=code and f.id=r.id;
 if not found then raise exception 'Unknown report'; end if;
end $$;
revoke all on function public.wca_publish_summary(uuid,text) from public,anon,authenticated;
grant execute on function public.wca_publish_summary(uuid,text) to authenticated;
