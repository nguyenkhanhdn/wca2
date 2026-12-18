-- Append aggregates to future reports only. No household identifiers in output.
create function wca3.metrics_v1(w text, homes jsonb) returns jsonb
language sql stable set search_path='' as $$
with h as materialized (
 select d, (d->>'memberCount')::int n,coalesce(d->'members','[]') people,
 case when jsonb_typeof(d->'lat')='number' and jsonb_typeof(d->'lng')='number'
 and abs((d->>'lat')::float8)<=90 and abs((d->>'lng')::float8)<=180
 and ((d->>'lat')::float8<>0 or (d->>'lng')::float8<>0)
 then gis.st_setsrid(gis.st_makepoint((d->>'lng')::float8,(d->>'lat')::float8),4326) end pt
 from jsonb_array_elements(homes) d
), p as (
 select m,case when m->>'year' ~ '^[0-9]{4}$' then extract(year from now() at time zone 'Asia/Ho_Chi_Minh')::int-(m->>'year')::int end age
 from h cross join lateral jsonb_array_elements(people) m
), t as (
 select h.*,n=jsonb_array_length(people) complete,
 array(select hazard from wca3.zones z where z.ward=w and gis.st_contains(z.boundary,h.pt)) hazards
 from h
), a as (
 select count(*) total,sum(n) pop,bool_and(complete) ok,bool_and(pt is not null) located,
 count(*) filter(where d->'policyCategories'?'ho_ngheo') poor,
 count(*) filter(where d->'policyCategories'?'ho_can_ngheo') nearpoor,
 count(*) filter(where d->'policyCategories'?'gia_dinh_chinh_sach') benefit,
 count(*) filter(where d->>'business'='true') biz,
 count(*) filter(where 'Ngập'=any(hazards)) flood,
 count(*) filter(where 'Sạt lở'=any(hazards)) slide,
 count(*) filter(where cardinality(hazards)>0 and (d->'policyCategories'?'nguoi_cao_tuoi_neo_don'
 or exists(select from jsonb_array_elements(people) x where 'true' in (x->>'medical',x->>'disabled',x->>'alone')))) urgent,
 count(*) filter(where d->>'evac' in ('Chờ hỗ trợ','Đang di chuyển')) waiting,
 count(*) filter(where d->>'evac'='An toàn') safe from t
), b as (
 select count(*) filter(where m->>'residence'='Thường trú') perm,
 count(*) filter(where m->>'residence'='Tạm trú') temp,
 count(*) filter(where m->>'merit'='true') merit,
 count(*) filter(where m->>'benefit'='true') aid,
 count(*) filter(where age>=60) elder,
 count(*) filter(where age>=60 and m->>'alone'='true') alone,
 count(*) filter(where m->>'disabled'='true') disabled,
 count(*) filter(where m->>'medical'='true') medical,
 count(*) filter(where age between 0 and 5) child,
 count(*) filter(where m->>'livelihood'='true') livelihood from p
)
select case when total=0 then to_jsonb(array_fill(null::int,array[21])) else
 jsonb_build_array(total,pop,case when ok then perm end,case when ok then temp end,poor,nearpoor,benefit,
 case when ok then merit end,case when ok then aid end,case when ok then elder end,case when ok then alone end,
 case when ok then disabled end,case when ok then medical end,case when ok then child end,case when ok then livelihood end,biz,
 case when located and exists(select from wca3.zones where ward=w and hazard='Ngập') then flood end,
 case when located and exists(select from wca3.zones where ward=w and hazard='Sạt lở') then slide end,
 case when ok and located and exists(select from wca3.zones where ward=w) then urgent end,waiting,safe) end from a,b
$$;
revoke all on function wca3.metrics_v1(text,jsonb) from public, anon, authenticated;
do $$
declare result jsonb;
begin
 result:=wca3.metrics_v1('lab','[{"memberCount":1,"evac":"An toàn"},{"memberCount":2,"evac":"Chờ hỗ trợ"}]');
 if jsonb_array_length(result)<>21 or result->>2 is not null or result->>19 is distinct from '1' or result->>20 is distinct from '1' then raise exception 'Invalid metrics';end if;
end $$;
create function wca3.enrich_snapshot() returns trigger language plpgsql set search_path='' as $$
begin
 new.report:=new.report||jsonb_build_object('version',1,'metrics',
 wca3.metrics_v1(new.ward,(select coalesce(jsonb_agg(extensions.pgp_sym_decrypt(sealed,wca3.secret())::jsonb),'[]')
 from wca3.docs where kind='home' and ward=new.ward and not deleted)));
 return new;
end $$;
revoke all on function wca3.enrich_snapshot() from public,anon,authenticated;
create trigger include_metrics before insert on wca3.snapshots for each row execute function wca3.enrich_snapshot();
