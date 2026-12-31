import {basemaps} from './basemaps'
import React,{useEffect,useRef,useState} from 'react'
import {useApp} from '../context/AppContext'
import {rpc,type Row} from './cloud'
import {valid} from './model'
import './style.css'
const tone=['#087663','#926300','#b61727']
const label=['Thấp','Cần theo dõi','Cao']
function score(r:number,g:number){return r>=100||g>=75?2:r>=40||g>=50?1:0}
function fresh(f:Row){return Date.now()-Date.parse(f.at)<7200000}
function ForecastMap({items,day}:{items:Row[];day:number}){
 const target=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  let closed=false,dispose=()=>{}
  void Promise.all([import('leaflet'),import('leaflet/dist/leaflet.css')]).then(([lib])=>{
    if(closed||!target.current)return
    const el=target.current
    const L=lib.default,m=L.map(el)
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>m.invalidateSize()):null
    ro?.observe(el)
    const timer=setTimeout(()=>m.invalidateSize(),120)
    dispose=()=>{clearTimeout(timer);ro?.disconnect();m.remove()}
    m.fitBounds(items.map(f=>[f.lat,f.lng] as [number,number]),{maxZoom:13})
    basemaps(L,m)
    for(const f of items){
      const r=f.days.precipitation_sum[day],g=f.days.wind_gusts_10m_max[day]
      if(r==null||g==null)continue
      const t=document.createElement('span');t.textContent=f.name+' · '+label[score(r,g)]
      L.circleMarker([f.lat,f.lng],{radius:12,fillOpacity:.8,color:tone[score(r,g)]}).bindTooltip(t).addTo(m)
    }
  })
  return ()=>{closed=true;dispose()}
 },[JSON.stringify(items),day])
 return <div ref={target} style={{height:250,zIndex:0}}/>
}
export default function Weather({admin=false,group=''}:{admin?:boolean;group?:string}){
 const {currentWardGroups:groups,cloud,selectedWardId:w,readText}=useApp()
 const [sel,choose]=useState(''),[day,setDay]=useState(0),[drill,test]=useState(false),[rain,r]=useState(40),[wind,g]=useState(30)
 const id=group||sel||groups[0]?.id
 const forecasts:Row[]=cloud.list('forecast').filter(f=>fresh(f)&&valid(f)).map(f=>({...f,name:groups.find(x=>x.id===f.groupId)?.name}))
 const f=forecasts.find(f=>f.groupId===id)
 async function point(x:number|null,y:number|null){
  try{await rpc('weather_point',{w,g:id,x,y});cloud.reload();alert(x===null?'Đã tắt.':'Đã cấu hình. Tải lại sau khoảng 2 phút để kiểm tra dữ liệu.')}catch(e){alert((e as Error).message)}
 }
 return <section className="box"><h3>Thời tiết 3 ngày · Tham khảo</h3>
 {!group&&<select value={id} onChange={e=>choose(e.target.value)}>{groups.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>}
 {admin&&<><form key={id} className="tools" onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);void point(Number(d.get('lng')),Number(d.get('lat')))}}><input type="number" name="lat" defaultValue={f?.lat} step="any" required placeholder="Vĩ độ đại diện tổ"/><input type="number" name="lng" defaultValue={f?.lng} required step="any" placeholder="Kinh độ"/>
 <button disabled={!id}>Lấy dự báo mỗi giờ</button><button type="button" onClick={()=>point(null,null)}>Tắt</button></form>
 <p>Chỉ nhập điểm đại diện công cộng, gửi tới Open-Meteo. Không dùng GPS hộ dân.</p>
 <label><input type="checkbox" checked={drill} onChange={()=>test(!drill)}/>Diễn tập riêng · không gửi thông báo</label>
 {drill&&<div className="fields"><label>Mưa mm<input type="number" value={rain} onChange={e=>r(+e.target.value)}/></label><label>Gió giật km/h<input type="number" value={wind} onChange={e=>g(+e.target.value)}/></label></div>}</>}
 {!drill&&forecasts.length>0&&<><div className="tools">{[0,1,2].map(i=><button key={i} className={day===i?'primary':''} onClick={()=>setDay(i)}>{forecasts[0].days.time[i]}</button>)}</div><ForecastMap items={forecasts} day={day}/></>}
 {!f&&!drill&&<p>Chưa có dự báo còn hiệu lực cho tổ này.</p>}
 {(drill?[0]:f?[0,1,2]:[]).map(i=>{
 const a=drill?rain:f!.days.precipitation_sum[i],b=drill?wind:f!.days.wind_gusts_10m_max[i]
 if(a==null||b==null)return <p key={i}>Thiếu số liệu.</p>
 const l=score(a,b),text=(drill?'Diễn tập':f!.days.time[i])+' · '+label[l]+' · Mưa '+a+' mm · Gió giật '+b+' km/h. '+['Theo dõi bản tin địa phương.','Kiểm tra khuyến cáo của phường.','Theo dõi sát thông báo chính thức và hướng dẫn tại địa phương.'][l]
 return <p key={i} style={{color:tone[l]}}>{text} <button onClick={()=>readText(text)}>Nghe</button></p>})}
 <small>Ngưỡng thử nghiệm 40/100 mm hoặc 50/75 km/h. Không phải cảnh báo chính thức. Nguồn <a href="https://open-meteo.com/">Open-Meteo</a> {f&&new Date(f.at).toLocaleString('vi-VN')}</small></section>
}
