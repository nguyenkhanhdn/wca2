import {basemaps} from './basemaps'
import {useEffect,useRef,useState} from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {useApp} from '../context/AppContext'
import {valid,palette} from './model'
import type {Row} from './cloud'

export default function MapView({homes,zones,open}:{homes:Row[];zones:Row[];open:(x:Row)=>void}){
 const {cloud,selectedWardId:w}=useApp()
 const target=useRef<HTMLDivElement>(null),[hazard,choose]=useState('Ngập'),[points,draw]=useState<number[][]>([]),[mode,set]=useState('Ưu tiên')
 const map=useRef<L.Map|null>(null)
 const [drawing,start]=useState(false)
 useEffect(()=>{
  if(!target.current)return
  const el=target.current
  const m=L.map(el).setView(w==='ward-haivan'?[16.14,108.1]:[16.088,108.245],13)
  map.current=m
  basemaps(L,m)
  const pins=homes.filter(valid).map(h=>[h.lat,h.lng] as L.LatLngTuple)
  if(pins.length)m.fitBounds(pins,{maxZoom:16,padding:[24,24]})
  const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>m.invalidateSize()):null
  ro?.observe(el)
  const t=setTimeout(()=>m.invalidateSize(),120)
  return ()=>{clearTimeout(t);ro?.disconnect();m.remove();map.current=null}
 },[w])
 useEffect(()=>{
  const m=map.current!
  const layer=L.layerGroup().addTo(m)
  zones.forEach(z=>L.geoJSON(z.geometry,{style:{color:z.hazard==='Ngập'?'#0079b9':'#b65b00'}}).addTo(layer))
  homes.filter(valid).forEach(h=>{
   const c=mode==='Ưu tiên'?h.priority:mode==='Sơ tán'?h.evac==='An toàn'?3:h.evac?0:2:mode==='Cư trú'?h.members?.some((p:any)=>p.residence==='Tạm trú')?1:3:h.vulnerable?0:3
   const label=document.createElement('span');label.textContent=h.houseCode
   L.circleMarker([h.lat,h.lng],{radius:9,weight:2,color:'white',fillOpacity:1,fillColor:palette[c]}).bindTooltip(label).on('click',()=>{if(!drawing)open(h)}).addTo(layer)
  })
  if(points.length)L.polygon(points.map(([x,y])=>[y,x] as L.LatLngTuple)).addTo(layer)
  function click(e:L.LeafletMouseEvent){if(drawing)draw(a=>[...a,[e.latlng.lng,e.latlng.lat]])}
  m.on('click',click)
  return ()=>{m.off('click',click);layer.remove()}
 },[homes,zones,drawing,points,mode])
 return <><div className="tools"><select value={mode} onChange={e=>set(e.target.value)}>{['Ưu tiên','Sơ tán','Cư trú','Dễ tổn thương'].map(x=><option key={x}>{x}</option>)}</select>
 <button onClick={()=>{draw([]);start(!drawing)}}>{drawing?'Hủy vẽ':'Vẽ vùng nguy cơ'}</button>
 {drawing&&<><select value={hazard} onChange={e=>choose(e.target.value)}><option>Ngập</option><option>Sạt lở</option></select>
 <button onClick={()=>draw(points.slice(0,-1))}>Lùi một điểm</button>
 <button className="primary" disabled={points.length<3} onClick={async()=>{if(await cloud.save('zone',{id:crypto.randomUUID(),hazard,geometry:{type:'Polygon',coordinates:[[...points,points[0]]]}})){draw([]);start(false)}}}>Lưu {points.length} điểm</button></>}</div>
 <p>{drawing?'Chạm ít nhất ba đỉnh. Vùng này chỉ dùng đánh giá nguy cơ, không điều hướng SOS.':({ 'Ưu tiên':'Đỏ · Khẩn cấp / Cam · Cao / Vàng · Theo dõi / Xanh · Bình thường','Sơ tán':'Đỏ · Chưa xác nhận / Xanh · An toàn / Vàng · Chưa phân loại','Cư trú':'Cam · Có tạm trú / Xanh · Còn lại','Dễ tổn thương':'Đỏ · Cần hỗ trợ / Xanh · Còn lại'} as Record<string,string>)[mode]} · {homes.filter(valid).length}/{homes.length} hộ có GPS</p>
 <div style={{height:'52vh',zIndex:0}} ref={target}/>
 {zones.map(z=><button key={z.id} onClick={()=>{if(confirm('Gỡ vùng này?'))void cloud.remove('zone',z.id)}}>Gỡ vùng {z.hazard} · {z.id.slice(0,6)}</button>)}</>
}
