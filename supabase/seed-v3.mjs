// node --import tsx supabase/seed-v3.mjs > seed.sql
import * as d from '../src/data/initialData.ts'
import rows from '../src/v3/sample.json' with {type:'json'}
const hv={id:'ward-haivan',name:'Phường Hải Vân',district:'',city:'Đà Nẵng',address:'Địa bàn thí điểm',hotline:'',workingHours:'',supportOfficer:'',description:'Danh mục 29 tổ tham khảo. Chưa xác minh địa giới.'}
const groups=rows.map(([code,name,area])=>({id:'hv-'+code.toLowerCase(),name,wardId:hv.id,areaDescription:area,meetingPoint:'',leaderRole:'Tổ trưởng',leaderName:'',leaderPhone:'',leaderZaloPhone:'',digitalTeamName:'Tổ công nghệ số '+name,digitalTeamLeader:'',digitalTeamPhone:'',digitalTeamMembers:[],supportSchedule:'',hasPin:false,isActive:true,mapX:null,mapY:null,lat:null,lng:null}))
const list={ward:[...d.INITIAL_WARDS,hv],counter:d.INITIAL_COUNTERS,officer:d.INITIAL_OFFICERS,service:d.INITIAL_SERVICES}
const text=data=>"'"+JSON.stringify(data).replaceAll("'","''")+"'"
console.log("insert into public.wca_groups(id,payload) select x->>'id',x from jsonb_array_elements("+text(groups)+") x on conflict do nothing;")
for(const [kind,values] of Object.entries(list))console.log("insert into wca3.docs(kind,id,ward,data) select '"+kind+"',x->>'id',coalesce(x->>'wardId',x->>'id'),x from jsonb_array_elements("+text(values)+") x on conflict do nothing;")
