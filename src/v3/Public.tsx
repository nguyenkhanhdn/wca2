import React,{useEffect,useRef,useState} from 'react'
import {useApp} from '../context/AppContext'
import Weather from './Weather'
import {rpc} from './cloud'
import {valid} from './model'
import './style.css'
export function PublicPanel(){
 const {cloud,currentWardGroups:groups,selectedWard:w,setSelectedWardId,setCurrentScreen,readText,currentWardUrgentNotifications:notices}=useApp()
 const box=useRef<HTMLDialogElement>(null),[qr,set]=useState<any>(),[team,choose]=useState(''),[msg,say]=useState('')
 const code=new URLSearchParams(location.search).get('house')
 useEffect(()=>{
  if(!code)return
  box.current?.showModal()
  rpc('lookup',{code}).then(p=>{if(!p)return say('Mã đã thu hồi hoặc không hợp lệ.');set(p);setSelectedWardId(p.ward)}).catch(()=>say('Không thể mở mã. Kiểm tra mạng hoặc mã QR.'))
 },[])
 const g=groups.find(x=>x.id===(qr?.team||team||localStorage.getItem('wca-team-'+w.id)))
 const b=cloud.list('bulletin')[0],contacts=cloud.list('emergency')[0]
 async function follow(enabled:boolean){
  try{
   if(!g||!('PushManager' in window)||!('serviceWorker' in navigator))return say('Hãy cài ứng dụng vào màn hình chính và mở lại để nhận thông báo.')
   if(enabled&&await Notification.requestPermission()!=='granted')return say('Chưa cấp quyền thông báo.')
   const reg=await navigator.serviceWorker.ready
   let sub=await reg.pushManager.getSubscription()
   const opts={w:w.id,g:g.id,enabled}
   if(!sub&&enabled){
    const key=await rpc('follow',{...opts,subscription:null})
    if(!key)throw Error()
    sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
   }
   if(sub)await rpc('follow',{...opts,subscription:sub.toJSON()})
   say(enabled?'Thiết bị nhận cảnh báo cho '+g.name+' và toàn phường.':'Đã tắt thông báo dân cư trên thiết bị này.')
  }catch{say('Chưa cập nhật được thông báo. Kiểm tra quyền và kết nối.')}
 }
 function close(){box.current?.close();if(code){history.replaceState(null,'',location.pathname);set(null)}}
 return <div className="v3">
 <button className="primary" style={{width:'100%'}} onClick={()=>box.current?.showModal()}>Tổ dân phố của tôi · Bản đồ &amp; báo cáo</button>
 <dialog ref={box} className="m-auto w-[94vw] max-w-3xl max-h-[90dvh] rounded-3xl p-5 backdrop:bg-slate-900/50" onCancel={close}>
 <div className="tools"><h2>{w.name}</h2><button onClick={close}>Đóng</button></div>
 {msg&&<p>{msg}</p>}
 {qr?<><h3>{qr.address} · {g?.name}</h3>{valid(qr)&&<a href={'https://www.google.com/maps/dir/?api=1&destination='+qr.lat+','+qr.lng}>Chỉ đường tới cổng</a>}</>:
 <select aria-label="Tổ của tôi" value={g?.id||''} onChange={e=>{choose(e.target.value);localStorage.setItem('wca-team-'+w.id,e.target.value);cloud.reload()}}><option value="">Chọn tổ để nhận tin</option>{groups.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>}
  {g&&<div className="tools"><button onClick={()=>follow(true)}>Nhận cảnh báo tổ này</button><button onClick={()=>follow(false)}>Tắt cảnh báo trên máy</button></div>}
 <div className="tools">{[['Tổ trưởng',g?.leaderPhone],['Trực phường',w.hotline],['Công an',contacts?.police],['Y tế',contacts?.clinic]].map(([l,n])=>n?<a key={l} href={'tel:'+n}>{l} · {n}</a>:null)}
 {contacts?.zalo?.startsWith('https://zalo.me/')&&<a href={contacts.zalo}>Zalo phường</a>}
 <button onClick={()=>{close();setCurrentScreen('citizen_home')}}>Dịch vụ công</button>
 <button onClick={()=>{close();setCurrentScreen('civic_report')}}>Gửi phản ánh / đề nghị chỉnh sửa</button></div>
 {notices.filter(n=>n.isActive&&(!n.groupId||n.groupId===g?.id)).map(n=><div className="hint" key={n.id}><strong>{n.title}</strong><p>{n.message} {n.actionInstruction}</p><button onClick={()=>readText(n.title+'. '+n.message+' '+(n.actionInstruction||''))}>Nghe</button></div>)}
 <h3>Báo cáo cộng đồng</h3>
 <p>{b?'Kỳ '+b.period+' · '+b.total+' phản ánh · '+b.done+' hoàn thành · '+(b.total?Math.round(100*b.done/b.total)+'%':'Chưa có tỷ lệ')+' · Công bố '+new Date(b.published).toLocaleString('vi-VN'):'Chưa có báo cáo được phê duyệt.'}</p>
 <Weather group={g?.id}/>
 </dialog></div>
}
