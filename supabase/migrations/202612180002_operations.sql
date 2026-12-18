-- A forecast requires a point explicitly approved by an administrator.
create table wca3.weather(ward text,team text,lat float8,lng float8,req bigint,requested timestamptz,primary key(ward,team));
alter table wca3.weather enable row level security;
create function wca3.fetch_weather() returns void language plpgsql security definer set search_path='' as $$
begin
 update wca3.weather set req=net.http_get(url:='https://api.open-meteo.com/v1/forecast',
 params:=jsonb_build_object('latitude',lat,'longitude',lng,'timezone','Asia/Ho_Chi_Minh','forecast_days',3,
 'daily','precipitation_sum,wind_gusts_10m_max'),timeout_milliseconds:=12000),requested=now()
 where requested is null or requested<now()-interval '55 minutes';
end $$;
create function public.wca3_weather_point(w text,g text,x float8,y float8) returns void language plpgsql security definer set search_path='' as $$
begin
 perform wca_private.require_admin();
 if not wca_private.active_team(w,g) then raise exception 'team';end if;
 if x is null or y is null then
  delete from wca3.weather where ward=w and team=g;
 else
  if not(x between 102 and 110 and y between 8 and 24) then raise exception 'point';end if;
  insert into wca3.weather(ward,team,lat,lng) values(w,g,y,x)
  on conflict(ward,team) do update set lat=y,lng=x,req=null,requested=null;
  perform wca3.fetch_weather();
 end if;
 delete from wca3.docs where kind='forecast' and id=g and ward=w;
 insert into wca3.audit(op,kind,ref,ward) values('point','weather',g,w);
 perform wca3.signal(w);
end $$;
create function wca3.read_weather() returns void language plpgsql security definer set search_path='' as $$
declare rec record; days jsonb;
begin
 for rec in select q.*,r.content from wca3.weather q join net._http_response r on r.id=q.req where r.status_code=200 and q.requested>now()-interval '15 minutes' loop
  begin
   days:=rec.content::jsonb->'daily';
   if jsonb_array_length(days->'time')=3 and days->'precipitation_sum'->>0 is not null and days->'wind_gusts_10m_max'->>0 is not null then
    insert into wca3.docs(kind,id,ward,team,data) values('forecast',rec.team,rec.ward,rec.team,jsonb_build_object('wardId',rec.ward,'groupId',rec.team,'at',rec.requested,'days',days,'lat',rec.lat,'lng',rec.lng))
     on conflict(kind,id) do update set data=excluded.data,rev=wca3.docs.rev+1,changed=now();
    perform wca3.signal(rec.ward);
   end if;
   update wca3.weather set req=null where req=rec.req;
  exception when others then raise warning 'Forecast not usable'; end;
 end loop;
end $$;
select cron.schedule('wca3-weather','4 * * * *','select wca3.fetch_weather()');
select cron.schedule('wca3-weather-results','* * * * *','select wca3.read_weather()');

create table wca3.dispatch(case_id uuid primary key references wca_private.sos_cases on delete cascade,crew text unique,label text,ward text);
alter table wca3.dispatch enable row level security;
create function wca3.release_crew() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.stage in ('new','done') then delete from wca3.dispatch where case_id=new.id;end if;return new;
end $$;
create trigger release_crew after update of stage on wca_private.sos_cases for each row execute function wca3.release_crew();
create function public.wca3_nearby(cid uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s wca_private.sos_cases; p gis.geography; secret text;
begin
 select * into strict s from wca_private.sos_cases where id=cid;
 if wca_private.sos_role(s.ward,s.team) is null then raise exception 'scope';end if;
 p:=gis.st_setsrid(gis.st_makepoint((s.info->>'lng')::float8,(s.info->>'lat')::float8),4326)::gis.geography;
 secret:=wca3.secret();
 insert into wca3.audit(op,kind,ref,ward) values('view','nearby',cid::text,s.ward);
 return jsonb_build_object('assigned',(select label from wca3.dispatch where case_id=cid),'list',(
 with raw as materialized (select id,kind,extensions.pgp_sym_decrypt(sealed,secret)::jsonb b from wca3.docs
 where ward=s.ward and not deleted and (kind='rescue' or (kind='home' and wca3.allowed(ward,team)))),
 ranked as (select id,kind,case when kind='rescue' then b->>'name' else b->>'houseCode' end label,
 round(gis.st_distance(p,gis.st_setsrid(gis.st_makepoint((b->>'lng')::float8,(b->>'lat')::float8),4326)::gis.geography)) meters
 from raw where (kind='rescue' and b->>'paused' is distinct from 'true' and not exists(select from wca3.dispatch d where d.crew=raw.id)) or
 (kind='home' and (b->>'evac' in ('Chờ hỗ trợ','Đang di chuyển') or b->'policyCategories' ? 'nguoi_cao_tuoi_neo_don' or exists(select from jsonb_array_elements(b->'members') m where m->>'disabled'='true' or m->>'medical'='true' or m->>'alone'='true'))))
 select jsonb_agg(to_jsonb(item) order by meters) from (select * from ranked where kind='rescue' or meters<1000 order by kind desc,meters limit 30)item));
end $$;
create function public.wca3_dispatch(cid uuid,rev int,crew_id text) returns void language plpgsql security definer set search_path='' as $$
declare s wca_private.sos_cases; b jsonb;
begin
 select * into strict s from wca_private.sos_cases where id=cid for update;
 if wca_private.sos_role(s.ward,s.team) is null then raise exception 'scope'; end if;
 select extensions.pgp_sym_decrypt(sealed,wca3.secret())::jsonb into strict b from wca3.docs where kind='rescue' and id=crew_id and ward=s.ward and not deleted for update;
 if b->>'paused'='true' then raise exception 'paused'; end if;
 insert into wca3.dispatch values(cid,crew_id,b->>'name',s.ward);
 perform public.wca_sos_act(cid,rev,'dispatch',b->>'name',s.ward,s.team);
end $$;
create or replace function public.wca_sos_track(code uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('stage',stage,'created',created,'accepted',accepted,'finished',finished,'crew',d.label)
 from wca_private.sos_cases c left join wca3.dispatch d on d.case_id=c.id where c.receipt=code
$$;
revoke all on function public.wca3_weather_point(text,text,float8,float8), public.wca3_nearby(uuid),public.wca3_dispatch(uuid,int,text),wca3.fetch_weather(),wca3.read_weather(),wca3.release_crew() from public,anon,authenticated;
grant execute on function public.wca3_weather_point(text,text,float8,float8), public.wca3_nearby(uuid),public.wca3_dispatch(uuid,int,text) to authenticated;
