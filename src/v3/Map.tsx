import {basemaps} from './basemaps'
import {useEffect,useMemo,useRef,useState} from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {Maximize2,Minimize2,MapPin,Undo2,Trash2,Crosshair} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {valid,palette,inside} from './model'
import type {Row} from './cloud'

export type AlertLevel='red'|'orange'|'green'

const ALERT_META:Record<AlertLevel,{label:string;short:string;color:string;fill:string;bg:string;border:string;text:string}>={
 red:{
  label:'Vùng đỏ · Nguy cơ cao',
  short:'Đỏ',
  color:'#dc2626',
  fill:'#ef4444',
  bg:'#fef2f2',
  border:'#fca5a5',
  text:'#991b1b'
 },
 orange:{
  label:'Vùng cam · Cảnh báo',
  short:'Cam',
  color:'#ea580c',
  fill:'#f97316',
  bg:'#fff7ed',
  border:'#fdba74',
  text:'#9a3412'
 },
 green:{
  label:'Vùng xanh · An toàn',
  short:'Xanh',
  color:'#059669',
  fill:'#10b981',
  bg:'#ecfdf5',
  border:'#6ee7b7',
  text:'#065f46'
 }
}

function resolveAlertLevel(z:Row):AlertLevel{
 if(z.alertLevel==='red'||z.alertLevel==='orange'||z.alertLevel==='green')return z.alertLevel
 if(z.hazard==='Sạt lở')return 'red'
 if(z.hazard==='Ngập')return 'orange'
 return 'green'
}

function zoneLabelText(z:Row):string{
 return String(z.areaName||z.groupName||z.hazard||'Khu vực').trim()
}

function zoneLatLngs(z:Row):L.LatLngTuple[]{
 const ring=z.geometry?.coordinates?.[0]
 if(!Array.isArray(ring))return []
 return ring.filter((p:any)=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])).map(([lng,lat]:number[])=>[lat,lng])
}

export default function MapView({homes,zones,open}:{homes:Row[];zones:Row[];open:(x:Row)=>void}){
 const {cloud,selectedWardId:w,currentWardGroups:groups}=useApp()
 const target=useRef<HTMLDivElement>(null)
 const map=useRef<L.Map|null>(null)

 const [mode,setMode]=useState('Ưu tiên')
 const [fullscreen,setFullscreen]=useState(false)
 const [filterLevel,setFilterLevel]=useState<'all'|AlertLevel>('all')

 const [drawing,setDrawing]=useState(false)
 const [alertLevel,setAlertLevel]=useState<AlertLevel>('red')
 const [hazard,setHazard]=useState('Ngập')
 const [groupId,setGroupId]=useState('')
 const [areaName,setAreaName]=useState('')
 const [points,setPoints]=useState<number[][]>([])
 const [saving,setSaving]=useState(false)

 const visibleZones=useMemo(
  ()=>zones.filter(z=>filterLevel==='all'||resolveAlertLevel(z)===filterLevel),
  [zones,filterLevel]
 )

 const levelCounts=useMemo(()=>{
  const counts:Record<AlertLevel,number>={red:0,orange:0,green:0}
  zones.forEach(z=>{counts[resolveAlertLevel(z)]+=1})
  return counts
 },[zones])

 // Lock page scroll and allow Esc to exit fullscreen
 useEffect(()=>{
  if(!fullscreen)return
  const prevOverflow=document.body.style.overflow
  document.body.style.overflow='hidden'
  const onKey=(e:KeyboardEvent)=>{
   if(e.key==='Escape'&&!drawing)setFullscreen(false)
  }
  window.addEventListener('keydown',onKey)
  return ()=>{
   document.body.style.overflow=prevOverflow
   window.removeEventListener('keydown',onKey)
  }
 },[fullscreen,drawing])

 // Ensure Leaflet recalculates tile bounds whenever fullscreen toggles
 useEffect(()=>{
  const m=map.current
  if(!m)return
  const t1=setTimeout(()=>m.invalidateSize(),60)
  const t2=setTimeout(()=>m.invalidateSize(),220)
  return ()=>{clearTimeout(t1);clearTimeout(t2)}
 },[fullscreen])

 // Initialize map
 useEffect(()=>{
  if(!target.current)return
  const el=target.current
  const m=L.map(el).setView(w==='ward-haivan'?[16.14,108.1]:[16.088,108.245],13)
  map.current=m
  basemaps(L,m)
  const pins=homes.filter(valid).map(h=>[h.lat,h.lng] as L.LatLngTuple)
  if(pins.length)m.fitBounds(pins,{maxZoom:16,padding:[28,28]})
  const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>m.invalidateSize()):null
  ro?.observe(el)
  const t=setTimeout(()=>m.invalidateSize(),120)
  return ()=>{clearTimeout(t);ro?.disconnect();m.remove();map.current=null}
 },[w])

 // Render zones, household markers, and live drawing preview
 useEffect(()=>{
  const m=map.current
  if(!m)return
  const layer=L.layerGroup().addTo(m)

  visibleZones.forEach(z=>{
   const level=resolveAlertLevel(z)
   const meta=ALERT_META[level]
   const latlngs=zoneLatLngs(z)
   if(latlngs.length<3)return

   const poly=L.polygon(latlngs,{
    color:meta.color,
    fillColor:meta.fill,
    weight:2.5,
    fillOpacity:0.24
   }).addTo(layer)

   const homeCount=homes.filter(h=>inside(h,z)).length
   const popupEl=document.createElement('div')
   popupEl.className='wca-zone-popup'

   const titleEl=document.createElement('strong')
   titleEl.textContent=zoneLabelText(z)
   popupEl.appendChild(titleEl)

   const badgeEl=document.createElement('div')
   badgeEl.style.color=meta.text
   badgeEl.style.fontWeight='600'
   badgeEl.style.marginTop='2px'
   badgeEl.textContent=`${meta.label} · ${z.hazard||'Khu vực chung'}`
   popupEl.appendChild(badgeEl)

   const metaEl=document.createElement('div')
   metaEl.style.fontSize='12px'
   metaEl.style.marginTop='3px'
   metaEl.textContent=`${z.groupName?z.groupName+' · ':''}${homeCount} hộ nằm trong vùng`
   popupEl.appendChild(metaEl)

   poly.bindPopup(popupEl)

   const center=poly.getBounds().getCenter()
   const tagEl=document.createElement('div')
   tagEl.className='wca-zone-tag'
   tagEl.style.borderColor=meta.color
   tagEl.style.color=meta.text
   const dotEl=document.createElement('span')
   dotEl.className='wca-zone-dot'
   dotEl.style.background=meta.color
   const textEl=document.createElement('span')
   textEl.textContent=zoneLabelText(z)
   tagEl.append(dotEl,textEl)

   L.marker(center,{
    icon:L.divIcon({
     className:'wca-zone-marker',
     html:tagEl,
     iconSize:[0,0],
     iconAnchor:[0,0]
    }),
    interactive:false
   }).addTo(layer)
  })

  homes.filter(valid).forEach(h=>{
   const c=mode==='Ưu tiên'?h.priority:mode==='Sơ tán'?h.evac==='An toàn'?3:h.evac?0:2:mode==='Cư trú'?h.members?.some((p:any)=>p.residence==='Tạm trú')?1:3:h.vulnerable?0:3
   const label=document.createElement('span')
   label.textContent=`${h.houseCode||'Hộ'} · ${h.headOfHousehold||''}`
   L.circleMarker([h.lat,h.lng],{
    radius:8,
    weight:2,
    color:'white',
    fillOpacity:1,
    fillColor:palette[c]
   }).bindTooltip(label).on('click',()=>{if(!drawing)open(h)}).addTo(layer)
  })

  if(drawing&&points.length){
   const activeMeta=ALERT_META[alertLevel]
   const latlngs=points.map(([lng,lat])=>[lat,lng] as L.LatLngTuple)
   if(latlngs.length>=3){
    L.polygon(latlngs,{
     color:activeMeta.color,
     fillColor:activeMeta.fill,
     weight:2.5,
     dashArray:'6 4',
     fillOpacity:0.22
    }).addTo(layer)
   }else if(latlngs.length===2){
    L.polyline(latlngs,{
     color:activeMeta.color,
     weight:2.5,
     dashArray:'6 4'
    }).addTo(layer)
   }
   latlngs.forEach((pt,idx)=>{
    const pin=L.circleMarker(pt,{
     radius:6,
     weight:2,
     color:'#ffffff',
     fillColor:activeMeta.color,
     fillOpacity:1
    }).addTo(layer)
    pin.bindTooltip(String(idx+1),{permanent:true,direction:'top',offset:[0,-6],className:'wca-vertex-tip'})
   })
  }

  const handleClick=(e:L.LeafletMouseEvent)=>{
   if(!drawing)return
   setPoints(prev=>[...prev,[e.latlng.lng,e.latlng.lat]])
  }

  m.on('click',handleClick)
  const container=m.getContainer()
  container.style.cursor=drawing?'crosshair':''

  return ()=>{
   m.off('click',handleClick)
   container.style.cursor=''
   layer.remove()
  }
 },[homes,visibleZones,drawing,points,mode,alertLevel])

 function resetDraft(){
  setPoints([])
  setGroupId('')
  setAreaName('')
  setDrawing(false)
 }

 function focusZone(z:Row){
  const m=map.current
  const latlngs=zoneLatLngs(z)
  if(!m||latlngs.length<3)return
  m.fitBounds(L.latLngBounds(latlngs),{maxZoom:17,padding:[36,36]})
 }

 function focusGroup(id:string){
  const g=groups.find(x=>x.id===id)
  const m=map.current
  if(!g||!m)return
  if(Number.isFinite(g.lat)&&Number.isFinite(g.lng)){
   m.flyTo([g.lat,g.lng],16,{duration:0.6})
  }
 }

 async function saveZone(){
  if(points.length<3||saving)return
  const selectedGroup=groups.find(g=>g.id===groupId)
  const cleanName=areaName.trim()||selectedGroup?.name||`${hazard} · ${ALERT_META[alertLevel].short}`
  setSaving(true)
  try{
   const ok=await cloud.save('zone',{
    id:crypto.randomUUID(),
    hazard,
    alertLevel,
    areaName:cleanName.slice(0,120),
    groupId:selectedGroup?.id||'',
    groupName:selectedGroup?.name||'',
    geometry:{type:'Polygon',coordinates:[[...points,points[0]]]}
   })
   if(ok){
    setFilterLevel('all')
    resetDraft()
   }
  }finally{
   setSaving(false)
  }
 }

 async function updateZoneLevel(z:Row,nextLevel:AlertLevel){
  if(resolveAlertLevel(z)===nextLevel)return
  await cloud.save('zone',{...z,alertLevel:nextLevel})
 }

 const activeGroup=groups.find(g=>g.id===groupId)
 const canFlyToGroup=Boolean(activeGroup&&Number.isFinite(activeGroup.lat)&&Number.isFinite(activeGroup.lng))

 return <div className={fullscreen?'wca-map-shell is-fullscreen':'wca-map-shell'}>
  <div className="tools wca-map-toolbar">
   <select aria-label="Chế độ hiển thị hộ dân" value={mode} onChange={e=>setMode(e.target.value)}>
    {['Ưu tiên','Sơ tán','Cư trú','Dễ tổn thương'].map(x=><option key={x}>{x}</option>)}
   </select>

   <button
    type="button"
    className={drawing?'':'primary'}
    onClick={()=>{
     if(drawing){resetDraft()}
     else{setPoints([]);setDrawing(true)}
    }}
   >
    <MapPin size={16}/>
    <span>{drawing?'Hủy khoanh vùng':'Khoanh vùng cảnh báo'}</span>
   </button>

   <div className="wca-zone-filters" role="group" aria-label="Lọc theo vùng cảnh báo">
    <button
     type="button"
     className={filterLevel==='all'?'is-active':''}
     onClick={()=>setFilterLevel('all')}
    >
     Tất cả ({zones.length})
    </button>
    {(['red','orange','green'] as AlertLevel[]).map(lv=>{
     const meta=ALERT_META[lv]
     const active=filterLevel===lv
     return <button
      key={lv}
      type="button"
      className={active?'is-active':''}
      style={active?{background:meta.bg,borderColor:meta.color,color:meta.text}:undefined}
      onClick={()=>setFilterLevel(lv)}
     >
      <span className="wca-zone-dot" style={{background:meta.color}}/>
      {meta.short} ({levelCounts[lv]})
     </button>
    })}
   </div>

   <button
    type="button"
    className="wca-fullscreen-btn"
    onClick={()=>setFullscreen(v=>!v)}
    title={fullscreen?'Thu gọn bản đồ (Esc)':'Mở bản đồ tràn màn hình'}
   >
    {fullscreen?<Minimize2 size={16}/>:<Maximize2 size={16}/>}
    <span>{fullscreen?'Thu gọn':'Tràn màn hình'}</span>
   </button>
  </div>

  {drawing&&<div className="wca-draw-bar">
   <div className="wca-draw-levels" role="radiogroup" aria-label="Mức cảnh báo">
    {(['red','orange','green'] as AlertLevel[]).map(lv=>{
     const meta=ALERT_META[lv]
     const selected=alertLevel===lv
     return <button
      key={lv}
      type="button"
      aria-checked={selected}
      role="radio"
      style={selected?{background:meta.color,borderColor:meta.color,color:'#fff'}:{background:meta.bg,borderColor:meta.border,color:meta.text}}
      onClick={()=>setAlertLevel(lv)}
     >
      {meta.label}
     </button>
    })}
   </div>

   <div className="tools" style={{margin:0}}>
    <select aria-label="Loại khu vực" value={hazard} onChange={e=>setHazard(e.target.value)}>
     <option value="Ngập">Ngập lụt</option>
     <option value="Sạt lở">Sạt lở</option>
     <option value="Khu vực chung">Khu vực tổ dân phố</option>
    </select>

    <select aria-label="Chọn tổ dân phố" value={groupId} onChange={e=>{setGroupId(e.target.value);if(e.target.value&&!areaName.trim()){const g=groups.find(x=>x.id===e.target.value);if(g)setAreaName(g.name)}}}>
     <option value="">Cả khu vực / Liên tổ</option>
     {groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
    </select>

    {canFlyToGroup&&<button type="button" onClick={()=>focusGroup(groupId)} title="Đưa bản đồ tới tổ đã chọn">
     <Crosshair size={15}/><span>Tới tổ</span>
    </button>}

    <input
     type="text"
     placeholder="Tên khu vực (VD: Kiệt 12 Tổ 5)"
     value={areaName}
     onChange={e=>setAreaName(e.target.value)}
     maxLength={120}
    />

    <button type="button" disabled={!points.length} onClick={()=>setPoints(prev=>prev.slice(0,-1))}>
     <Undo2 size={15}/><span>Lùi điểm</span>
    </button>

    <button type="button" className="primary" disabled={points.length<3||saving} onClick={()=>void saveZone()}>
     {saving?'Đang lưu…':`Lưu vùng (${points.length} điểm)`}
    </button>
   </div>
  </div>}

  <p className="wca-map-legend">
   {drawing
    ?`Chạm tối thiểu 3 điểm trên bản đồ để khoanh ${ALERT_META[alertLevel].label.toLowerCase()}. Vùng này dùng để theo dõi và cảnh báo địa bàn.`
    :`${({ 'Ưu tiên':'Đỏ · Khẩn cấp / Cam · Cao / Vàng · Theo dõi / Xanh · Bình thường','Sơ tán':'Đỏ · Chưa xác nhận / Xanh · An toàn / Vàng · Chưa phân loại','Cư trú':'Cam · Có tạm trú / Xanh · Còn lại','Dễ tổn thương':'Đỏ · Cần hỗ trợ / Xanh · Còn lại'} as Record<string,string>)[mode]} · ${homes.filter(valid).length}/${homes.length} hộ có GPS`}
  </p>

  <div className="wca-map-stage">
   <div className="wca-map-canvas" ref={target}/>
  </div>

  {zones.length>0&&<div className="wca-zone-list">
   {visibleZones.length===0
    ?<p className="wca-zone-empty">Chưa có vùng cảnh báo nào thuộc bộ lọc đã chọn.</p>
    :visibleZones.map(z=>{
     const lv=resolveAlertLevel(z)
     const meta=ALERT_META[lv]
     const homeCount=homes.filter(h=>inside(h,z)).length
     return <div className="wca-zone-item" key={z.id} style={{borderLeftColor:meta.color}}>
      <button type="button" className="wca-zone-focus" onClick={()=>focusZone(z)} title="Phóng tới vùng này">
       <span className="wca-zone-dot" style={{background:meta.color}}/>
       <strong>{zoneLabelText(z)}</strong>
       <small>{z.hazard||'Khu vực chung'}{z.groupName&&z.groupName!==zoneLabelText(z)?` · ${z.groupName}`:''} · {homeCount} hộ</small>
      </button>
      <div className="wca-zone-actions">
       {(['red','orange','green'] as AlertLevel[]).map(opt=>(
        <button
         key={opt}
         type="button"
         aria-label={`Đổi sang vùng ${ALERT_META[opt].short}`}
         title={`Đổi sang ${ALERT_META[opt].label}`}
         className={lv===opt?'wca-color-btn is-selected':'wca-color-btn'}
         style={{background:lv===opt?ALERT_META[opt].color:ALERT_META[opt].bg,borderColor:ALERT_META[opt].color,color:lv===opt?'#fff':ALERT_META[opt].text}}
         onClick={()=>void updateZoneLevel(z,opt)}
        >
         {ALERT_META[opt].short}
        </button>
       ))}
       <button
        type="button"
        className="wca-zone-del"
        aria-label={`Gỡ vùng ${zoneLabelText(z)}`}
        onClick={()=>{if(confirm(`Gỡ vùng "${zoneLabelText(z)}"?`))void cloud.remove('zone',z.id)}}
       >
        <Trash2 size={14}/><span>Gỡ</span>
       </button>
      </div>
     </div>
    })}
  </div>}
 </div>
}
