import React,{useState} from 'react'
import {useApp} from '../context/AppContext'
import {rpc,type Row} from './cloud'
import {ages,flags,valid,policies} from './model'

export default function Dossier({initial,close,keep,draft}:{initial:Row;close:(saved:boolean)=>void;keep:(body:Row)=>void;draft?:Row}){
 const {cloud,currentWardGroups:groups,supportOnly}=useApp()
 const [h,edit]=useState<Row>(()=>structuredClone(draft??initial))
 const [busy,lock]=useState(false),[msg,say]=useState(''),[step,go]=useState(0)
 const people:any[]=h.members||[]
 const change=(v:any)=>edit(x=>({...x,...v}))
 const field=(label:string,k:string,type='text')=><label>{label}<input type={type} step={type==='number'?'any':undefined} value={h[k]??''} onChange={e=>change({[k]:type==='number'?(e.target.value===''?null:+e.target.value):e.target.value})}/></label>
 const steps=['Hộ dân','Địa chỉ','Nhân khẩu','Chính sách','Sơ tán','Đồng hành','Xác nhận']
 async function save(){
  if(busy)return
  const g=groups.find(x=>x.id===h.groupId)
  if(!g||!h.headOfHousehold?.trim()||!h.houseCode?.trim()||!h.address?.trim()||!Number.isInteger(h.memberCount)||h.memberCount<1||h.memberCount<people.length||people.some(p=>!p.name?.trim()||!p.year||ages(p)<0||ages(p)>130)){say('Kiểm tra tổ, mã hộ, chủ hộ, địa chỉ, số khẩu và năm sinh.');return}
  if((h.lat!=null||h.lng!=null)&&!valid(h)){say('Kiểm tra cặp tọa độ GPS.');return}
  if(h.invitation&&!h.consent){say('Cần ghi nhận đồng ý trước khi mời.');return}
  lock(true)
  const payload={...h,groupName:g.name,members:people,elderlyCount:people.length===h.memberCount?people.filter(p=>ages(p)>=60).length:h.elderlyCount,femaleCount:people.length===h.memberCount?people.filter(p=>p.female).length:h.femaleCount}
  try{
   if(supportOnly||h._rev&&(initial.groupId!==h.groupId||JSON.stringify(initial.policyCategories)!==JSON.stringify(h.policyCategories))){
    await rpc('propose',{w:h.wardId,b:payload,nonce:crypto.randomUUID()});alert('Đã gửi phiếu chờ duyệt.');cloud.reload()
   }else if(!await cloud.save('home',payload))return
   close(true)
  }catch(e){say((e as Error).message+' Giữ màn hình này để thử lại.')}finally{lock(false)}
 }
 return <section className="box">
 <div className="tools"><h2>{h._rev?'Cập nhật hộ · v'+h._rev:'Hồ sơ mới'}</h2><button disabled={busy} onClick={()=>keep(h)}>Giữ nháp trong phiên</button><button disabled={busy} onClick={()=>close(false)}>Đóng</button></div>
 <small>Nháp chỉ giữ trong bộ nhớ khi đang ở WCA Officer. Khi có mạng, mở nháp và xác nhận gửi lại.</small>
 {cloud.err&&<p role="status">{cloud.err}</p>}
 <div className="tools">{steps.map((s,i)=><button key={s} className={i===step?'primary':''} onClick={()=>go(i)}>{i+1}. {s}</button>)}</div>
 {step===0&&<div className="fields">
 <label>Tổ phụ trách<select value={h.groupId} onChange={e=>change({groupId:e.target.value})}>{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
 {field('Mã hộ','houseCode')}{field('Chủ hộ','headOfHousehold')}{field('Liên hệ nội bộ','phone','tel')}{field('Tổng nhân khẩu','memberCount','number')}</div>}
 {step===1&&<><div className="fields">{field('Địa chỉ','address')}{field('Cách vào nhà','directionsHint')}{field('Vĩ độ','lat','number')}{field('Kinh độ','lng','number')}</div>
 <button onClick={()=>navigator.geolocation.getCurrentPosition(x=>{change({lat:x.coords.latitude,lng:x.coords.longitude});say('Sai số GPS khoảng '+Math.round(x.coords.accuracy)+' m. Xác nhận trước khi lưu.')},()=>say('Chưa lấy được GPS. Nhập tọa độ thủ công.'),{enableHighAccuracy:true,timeout:12000})}>Lấy GPS tại cổng nhà</button></>}
 {step===2&&<><p>Đã khai {people.length}/{h.memberCount} người. Tuổi ước tính theo năm sinh. Không nhập CCCD.</p>
 {people.map((p,j)=>{
 const put=(o:any)=>change({members:people.map((a,i)=>j===i?{...a,...o}:a)})
 return <div key={p.id} className="box"><div className="fields"><label>Họ tên<input value={p.name} onChange={e=>put({name:e.target.value})}/></label>
 <label>Năm sinh<input type="number" value={p.year||''} onChange={e=>put({year:+e.target.value})}/></label>
 <label>Cư trú<select value={p.residence} onChange={e=>put({residence:e.target.value})}><option>Thường trú</option><option>Tạm trú</option></select></label></div>
 <div className="tools">{Object.entries({female:'Nữ',...flags}).map(([k,l])=><label key={k}><input type="checkbox" checked={!!p[k]} onChange={e=>put({[k]:e.target.checked})}/>{l}</label>)}
 <button onClick={()=>change({members:people.filter((_,i)=>j!==i)})}>Bỏ thành viên</button></div></div>})}
 <button onClick={()=>change({members:[...people,{id:crypto.randomUUID(),name:'',residence:'Thường trú'}]})}>+ Thêm nhân khẩu</button></>}
 {step===3&&<div className="fields">{Object.entries(policies).map(([k,l])=><label key={k}><input type="checkbox" checked={h.policyCategories.includes(k)} onChange={e=>change({policyCategories:e.target.checked?[...h.policyCategories,k]:h.policyCategories.filter((p:string)=>p!==k)})}/>{l}</label>)}<label><input type="checkbox" checked={!!h.business} onChange={e=>change({business:e.target.checked})}/>Kinh doanh / trọ</label></div>}
 {step===4&&<div className="fields">{field('Nhu cầu di chuyển, hỗ trợ','evacNeeds')}{field('Điểm tập kết','shelter')}<label>Trạng thái<select value={h.evac||''} onChange={e=>change({evac:e.target.value})}><option value="">Chưa đưa vào đợt</option><option>Chờ hỗ trợ</option><option>Đang di chuyển</option><option>An toàn</option></select></label></div>}
 {step===5&&<div className="fields">{field('Nhu cầu sinh kế','livelihood')}{field('Lần thăm tới','nextVisit','date')}
 <label><input type="checkbox" checked={!!h.consent} onChange={e=>change({consent:e.target.checked,consentedAt:e.target.checked?new Date().toISOString():null,invitation:''})}/>Đã có sự đồng ý nhận lời mời</label>
 {h.consent&&field('Chương trình được mời','invitation')}
 {field('Tình trạng trước hỗ trợ','beforeAid')}{field('Tình trạng sau hỗ trợ','afterAid')}{field('Ngày đánh giá','aidDate','date')}
 <label>Kết quả<select value={h.outcome||''} onChange={e=>change({outcome:e.target.value})}><option value="">Chưa đánh giá</option><option>Có việc làm</option><option>Tăng thu nhập</option><option>Thoát nghèo</option></select></label></div>}
 {step===6&&<div><h3>{h.houseCode} · {h.headOfHousehold}</h3><p>{h.address} · {h.memberCount} khẩu · {valid(h)?h.lat+', '+h.lng:'Chưa ghim GPS'}</p><p>{h.policyCategories.map((k:string)=>policies[k]).join(', ')} {h.evacNeeds}</p>
 <p>Phiếu do cán bộ cơ sở lập hoặc thay đổi tổ, diện chính sách cần người khác duyệt. Dữ liệu chỉ được ghi nhận sau xác nhận máy chủ.</p></div>}
 {msg&&<p role="status">{msg}</p>}
 <div className="tools"><button disabled={!step||busy} onClick={()=>go(step-1)}>Quay lại</button>
 {step<6?<button className="primary" onClick={()=>go(step+1)}>Tiếp theo</button>:<button disabled={busy} className="primary" onClick={save}>{busy?'Đang lưu…':'Xác nhận và gửi'}</button>}</div>
 </section>
}
