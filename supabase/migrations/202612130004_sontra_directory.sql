-- Stable application IDs, not administrative codes. The former demo IDs are
-- deliberately kept separate so no assignment, contact or boundary is inherited.
-- Sources: https://cttdt.danangportal.gov.vn/en/web/dng/w/phuong-son-tra-thanh-lap-41-to-dan-pho-sau-sap-xep
-- https://vi.wikipedia.org/wiki/Sơn_Trà_(phường) and XemQH, Sơn Trà directory, 2026.
with names as (
 select n, 'st26-'||lpad(i::text,2,'0') id from unnest(array[
 'Mân Quang 1','Thành Vinh 1','Thành Vinh 2','Thành Vinh 3','Thành Vinh 4','Thành Vinh 5','Thành Vinh 6',
 'Lộc Phước 1','Lộc Phước 2','Thọ Quang','Mân Quang 2','Thọ An 1','Thọ An 2','Quang Cư 1','Nam Thọ',
 'Quang Cư 2','Tân Thái','Mân Lập Đông','Mân Quang 3','Mân Lập Tây','Tân An','Mân Thái','Tân Thuận',
 'Tân Phú','Tân Lập','Cổ Mân','Vũng Thùng 1','Nại Thịnh 1','Vũng Thùng 2','Nại Hưng 1','Nại Thịnh 2',
 'Nại Hiên Đông','Nại Hưng 2','Nại Hưng 3','Vũng Thùng 3','Vũng Thùng 4','Nại Hưng 4','Nại Hưng 5',
 'Nại Hưng 6','Nại Hưng 7','Nại Hưng 8']) with ordinality a(n,i)
)
insert into public.wca_groups(id,payload)
select id,jsonb_build_object('id',id,'name','Tổ dân phố '||n,'wardId','ward-sontra',
 'areaDescription',case n when 'Nại Hưng 6' then 'Mốc tham khảo: chung cư 3A, 3B, 4A, 4B' when 'Nại Hưng 7' then 'Mốc tham khảo: 46 Nại Hiên Đông 16'
 when 'Thành Vinh 4' then 'Mốc tham khảo: 1 Trần Quang Khải' else '' end,
 'meetingPoint','','leaderRole','Tổ trưởng','leaderName','','leaderPhone','','leaderZaloPhone','',
 'digitalTeamName','Tổ công nghệ số '||n,'digitalTeamLeader','','digitalTeamPhone','','digitalTeamMembers','[]'::jsonb,
 'supportSchedule','','hasPin',false,'isActive',true,'mapX',null,'mapY',null,'lat',null,'lng',null)
from names on conflict(id) do nothing;

-- Retain the old records for history but never use them as current routing targets.
create or replace function wca_private.active_team(w text,g text) returns boolean language sql stable security definer set search_path='' as $$
 select case when w='ward-sontra' and g in ('tdp-st-01','tdp-st-02','tdp-st-03','tdp-st-04') then false
 when exists(select from public.wca_groups where id=g) then
 exists(select from public.wca_groups where id=g and payload->>'wardId'=w and payload->>'isActive' is distinct from 'false')
 else (w='ward-quangnam-tamky' and g in ('tdp-qn-01','tdp-qn-02','tdp-qn-03'))
 or (w='ward-hue-thuanhoa' and g in ('tdp-hue-01','tdp-hue-02','tdp-hue-03')) end
$$;

-- An explicitly selected home team and the physical location are separate.
create or replace function public.wca_sos_send(w text,k text,details jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
 x float8:= (details->>'lng')::float8; y float8:= (details->>'lat')::float8;
 acc float8:=(details->>'accuracy')::float8; destination text:=w; grp text; code uuid;
begin
 if k is null or k not in ('y_te','chay_no','an_ninh','ngap_lut','ho_tro_khan')
 or jsonb_typeof(details) is distinct from 'object' or length(details::text)>5000
 then raise exception 'invalid SOS';end if;
 if nullif(details->>'homeTeam','') is not null then
   if not coalesce(wca_private.active_team(w,details->>'homeTeam'),false) then raise exception 'Invalid residence'; end if;
   grp:=details->>'homeTeam';
 elsif x is not null and y is not null and acc>0 and acc<=100 and abs(y)<85 and abs(x)<=180 then
   -- Require a single containing zone with the full GPS uncertainty away from its boundary.
   select min(z.ward),min(z.team) into destination,grp from wca_private.sos_zones z
   where z.area @> point(x,y) and wca_private.active_team(z.ward,z.team)
   having count(*)=1 and min(point(x,y) <-> path(z.area))*110000*cos(radians(y))>acc;
 end if;
 destination:=coalesce(destination,w);
 if not wca_private.sos_staff(destination,'*') then raise exception 'No ward officer';end if;
 insert into wca_private.sos_cases(ward,team,kind,info) values(destination,grp,k,
 jsonb_build_object('name',details->>'name','phone',details->>'phone','note',details->>'note',
 'basis',case when grp is null then 'review' when grp=details->>'homeTeam' then 'declared' else 'gps' end,
 'location',details->>'location','lat',y,'lng',x,'accuracy',acc))
 returning receipt into code;
 return code;
end $$;
