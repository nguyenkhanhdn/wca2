import React,{lazy,Suspense,useState} from 'react'
import {House,MapPinned,ChartColumn,ClipboardList,FileUp,HeartHandshake,Siren,PanelLeft,CloudRain,ShieldCheck} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import {useApp} from '../context/AppContext'
import {rpc,type Row} from './cloud'
import {ages,empty,enrich,levels,metrics,valid,exportBook,palette} from './model'
import {seedDemoHouseholdsForFirstFiveGroups} from './demoHomes'
import Dossier from './Dossier'
import Transfers from './Transfers'
import Weather from './Weather'
import './style.css'
const MapView=lazy(()=>import('./Map'))
const tabs=[['Hộ dân',House],['Phiếu duyệt',ClipboardList],['Thống kê',ChartColumn],['Bản đồ',MapPinned],['Đội ứng cứu',Siren],['Nguy cơ',CloudRain],['Đồng hành',HeartHandshake],['Nhập dữ liệu',FileUp],['Nhật ký',ShieldCheck]] as const
const fold=(x:string)=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
export default function Office(){
 const {cloud,selectedWard:w,currentWardGroups:groups,supportOnly,setAdminActiveTab}=useApp()
 const [tab,pick]=useState(0),[mini,toggle]=useState(false),[team,choose]=useState(''),[query,find]=useState(''),[edit,show]=useState<Row|null>(null),[page,more]=useState(1)
 const [drafts,stash]=useState<{original:Row;body:Row}[]>([])
 const [metric,select]=useState(-1),[size,resize]=useState('plate'),[checked,mark]=useState<string[]>([]),[region,area]=useState('')
 const contacts=cloud.list('emergency')[0]
 const zones=cloud.list('zone'),all=cloud.list('home').map(h=>enrich(h,zones))
 const scope=groups.filter(g=>!region||g.areaDescription===region)
 const homes=all.filter(h=>(!team||h.groupId===team)&&(!region||scope.some(g=>g.id===h.groupId)))
 const shown=homes.filter(h=>fold([h.address,h.houseCode,h.headOfHousehold,h.groupName].join(' ')).includes(fold(query))&&(metric<0||metrics[metric][1](h)))
 const doc=(id:string)=>cloud.list('home').find(h=>h.id===id)!
 const open=(h:Row)=>show(doc(h.id)||h)
 const [note,say]=useState('')
 const [seeding,setSeeding]=useState(false)
 const act=async(fn:()=>Promise<any>)=>{try{await fn();cloud.reload();say('Đã cập nhật.')}catch(e){say((e as Error).message)}}
 const seedDemo=async()=>{
  if(!groups.length||seeding)return
  const names=groups.slice(0,5).map(g=>g.name).join(', ')
  if(!confirm(`Khởi tạo 30 hộ dân mẫu cho 5 tổ đầu tiên (${names})? Các hộ mẫu đã tồn tại sẽ được bỏ qua.`))return
  setSeeding(true)
  say('Đang đồng bộ tổ và khởi tạo 30 hộ dân mẫu…')
  try{
   const res=await seedDemoHouseholdsForFirstFiveGroups(w.id,groups,all)
   cloud.reload()
   const detail=res.failed&&res.lastError?` Chi tiết lỗi: ${res.lastError}`:''
   const synced=res.syncedGroups?` (đã đồng bộ ${res.syncedGroups} tổ lên máy chủ)`:''
   say(`Đã khởi tạo ${res.created}/30 hộ mẫu${res.skipped?`, bỏ qua ${res.skipped} hộ đã có`:''}${res.failed?`, lỗi ${res.failed} hộ`:''}${synced} — ${res.groupsUsed.join(', ')}.${detail}`)
  }catch(e){
   say((e as Error).message||'Không thể khởi tạo dữ liệu mẫu.')
  }finally{
   setSeeding(false)
  }
 }
 const req=cloud.data?.requests||[]
 const columns=scope.filter(g=>!team||team===g.id)
 const matrix=metrics.map(([label,count],i)=>[label,...columns.map(g=>{
  const rows=homes.filter(h=>h.groupId===g.id)
  const incomplete=rows.some(h=>h.members?.length!==h.memberCount)
  if(!rows.length||((i===2||i===3||i>=7&&i<=14||i===18)&&incomplete)
   ||([16,17,18].includes(i)&&(!zones.some(z=>i===18||z.hazard===(i===16?'Ngập':'Sạt lở'))||rows.some(h=>!valid(h)))))return '—'
  return rows.reduce((sum,h)=>sum+count(h),0)
 })])
 const print=()=>{if(!shown.some(h=>h._qr&&(!checked.length||checked.includes(h.id))))return say('Chưa có mã công khai trong danh sách.');document.body.classList.add('wca-print');window.addEventListener('afterprint',()=>document.body.classList.remove('wca-print'),{once:true});window.print()}
 const reset=()=>{more(1);select(-1);find('');mark([])}
 const cases=cloud.list('rescue')
 const missing=homes.reduce((n,h)=>n+Math.max(0,h.memberCount-(h.members?.length||0)),0)
 if(!cloud.data&&!edit)return <p className="p-6">{cloud.err||'Đang tải hồ sơ…'}</p>
 return <div className={'v3 work '+(mini?'mini':'')}>
 <aside><button aria-label="Thu gọn" onClick={()=>toggle(!mini)}><PanelLeft size={18}/><span>WCA 3.0.1</span></button>
 {tabs.map(([t,Icon],i)=>supportOnly&&i>1?null:<button title={t} className={i===tab?'primary':''} key={t} onClick={()=>{show(null);pick(i);reset();say('')}}><Icon size={18}/><span>{t}{i===1?' · '+req.length:''}</span></button>)}
 <button onClick={()=>setAdminActiveTab('support')}>↩ <span>Tiếp nhận</span></button></aside>
 <div className="workspace">
 <div className="tools"><h2>{tabs[tab][0]} · {w.name}</h2><button onClick={cloud.reload}>Tải lại</button>{!supportOnly&&<button onClick={()=>setAdminActiveTab('groups')}>Quản trị địa bàn</button>}</div>
 {w.id==='ward-haivan'&&<p className="hint">Địa bàn thí điểm · Danh mục tổ tham khảo, chưa xác nhận ranh giới.</p>}
 {note&&<p role="status">{note}</p>}
 {edit?<Dossier key={edit.id} initial={edit} draft={drafts.find(d=>d.original.id===edit.id)?.body}
  keep={body=>{stash(a=>[...a.filter(d=>d.original.id!==edit.id),{original:edit,body}]);show(null);pick(0);say('Đã giữ nháp trong phiên WCA Officer. Rời phân hệ hoặc tải lại trang sẽ mất nháp.')}}
  close={saved=>{if(saved)stash(a=>a.filter(d=>d.original.id!==edit.id));show(null)}}/>:<>
 {[0,2,3,6].includes(tab)&&<><div className="tools">
 <select aria-label="Khu vực" value={region} onChange={e=>{area(e.target.value);choose('');reset()}}><option value="">Tất cả khu vực</option>{[...new Set(groups.map(g=>g.areaDescription).filter(Boolean))].map(x=><option key={x}>{x}</option>)}</select>
 <select aria-label="Tổ dân phố" value={team} onChange={e=>{choose(e.target.value);reset()}}><option value="">Tất cả tổ</option>{scope.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select>
 <strong>{homes.length} hộ · {homes.reduce((s,h)=>s+h.memberCount,0)} nhân khẩu</strong>
 </div></>}
 {tab===0&&<>
 {drafts.map(({original,body})=><div className="tools" key={original.id}><button onClick={()=>show(original)}>Mở nháp · {body.houseCode||'Chưa đặt mã'}</button><button onClick={()=>{if(confirm('Bỏ bản nháp trong phiên?'))stash(a=>a.filter(d=>d.original.id!==original.id))}}>Bỏ nháp</button></div>)}
 <details className="box"><summary>WCA Officer · Tiến độ hồ sơ theo tổ</summary><table><thead><tr><th>Tổ</th><th>Hộ</th><th>Đủ nhân khẩu</th><th>Đã ghim GPS</th></tr></thead><tbody>
 {columns.map(g=>{const a=homes.filter(h=>h.groupId===g.id);return <tr key={g.id}><td>{g.name}</td><td>{a.length}</td><td>{a.filter(h=>h.members?.length===h.memberCount).length}</td><td>{a.filter(valid).length}</td></tr>})}</tbody></table></details>
 <div className="tools"><input type="search" placeholder="Tìm tên, mã hộ, địa chỉ…" value={query} onChange={e=>{find(e.target.value);more(1)}}/>
 <button className="primary" disabled={!scope.length} onClick={()=>open(empty(w.id,team||scope[0]?.id))}>+ Thêm hộ</button>
 {!supportOnly&&<button disabled={!groups.length||seeding} onClick={()=>void seedDemo()}>{seeding?'Đang khởi tạo…':'Khởi tạo 30 hộ mẫu (5 tổ đầu)'}</button>}
 {metric>=0&&<button onClick={()=>select(-1)}>{metrics[metric][0]} ×</button>}</div>
 {!supportOnly&&<div className="tools">
 <select value={size} onChange={e=>resize(e.target.value)}><option value="plate">Biển nhôm</option><option value="sticker">Tem dán</option><option value="large">Khổ lớn</option></select>
 <button onClick={print}>In QR {checked.length?'đã chọn ('+checked.length+')':'theo bộ lọc'}</button>
 <button onClick={()=>mark([])}>Bỏ chọn</button></div>}
 {!shown.length&&<p className="box">Không có hộ trong phạm vi này. Kiểm tra phân công, thêm hộ hoặc nhập dữ liệu.</p>}
 {shown.slice(0,page*20).map(h=><div className="box" key={h.id}>
 <div className="tools">{!supportOnly&&h._qr&&<input aria-label={'In '+h.houseCode} type="checkbox" checked={checked.includes(h.id)} onChange={e=>mark(e.target.checked?[...checked,h.id]:checked.filter(i=>i!==h.id))}/>}
 <button onClick={()=>open(h)}>{h.houseCode} · {h.headOfHousehold}</button>
 <b style={{color:palette[h.priority]}}>{levels[h.priority]}</b> {h.memberCount} khẩu · v{h._rev}
 {!supportOnly&&<button onClick={()=>{if(confirm(h._qr?'Thu hồi mã cũ?':'Công khai địa chỉ đã duyệt trên QR? Địa chỉ không được chứa tên, số điện thoại.'))void act(()=>rpc('plate',{i:h.id,v:h._rev,enable:!h._qr,show_pin:!h._qr&&valid(h)&&confirm('Cho phép công khai tọa độ cổng?')}))}}>{h._qr?'Thu hồi QR':'Cấp QR'}</button>}</div>
 <p>{h.address} · {h.groupName} · {h.hazards.join(', ')||(!valid(h)?'Thiếu GPS':'Chưa ghi nhận vùng nguy cơ')} {h.vulnerable?'· Cần hỗ trợ':''}</p>
 {h._qr&&!supportOnly&&<a target="_blank" rel="noopener" href={'/?house='+h._qr}>Xem trang công khai</a>}
 </div>)}
 {shown.length>page*20&&<button onClick={()=>more(page+1)}>Xem tiếp</button>}
 {!supportOnly&&<div className={'plates '+size}>{shown.filter(h=>h._qr&&(!checked.length||checked.includes(h.id))).map(h=><div key={h.id}><QRCodeSVG value={location.origin+'/?house='+h._qr} marginSize={4}/><strong>{h.address}</strong><br/>{h.groupName} · {w.name}</div>)}</div>}
 </>}
 {tab===1&&<>{!req.length&&<p>Không có phiếu chờ.</p>}{req.map(p=><div key={p.id} className="box"><h3>{p.value.houseCode} · {p.value.headOfHousehold} · v{p.base}</h3>
 <div className="fields">{[doc(p.home),p.value].map((v,j)=><details key={j}><summary>{j?'Đề nghị':'Hiện tại'}</summary><pre>{JSON.stringify(v,null,2)}</pre></details>)}</div>
 {!supportOnly&&<div className="tools">{[true,false].map(approve=><button key={String(approve)} onClick={()=>act(()=>rpc('review',{r:p.id,approve}))}>{approve?'Duyệt':'Từ chối'}</button>)}</div>}</div>)}</>}
 {tab===2&&<>
 <div className="tools"><button onClick={()=>exportBook('Thong-ke', [['Chỉ tiêu',...columns.map(g=>g.name)],...matrix])}>Xuất Excel</button>
 <button onClick={()=>window.print()}>In / PDF</button>
 <button onClick={()=>{if(confirm('Công bố tổng số phản ánh và số hoàn thành tháng này cho người dân?'))void cloud.save('bulletin',{id:w.id})}}>Duyệt báo cáo công khai</button></div>
 <p>Dấu — chỉ dữ liệu còn thiếu. Chạm vào số để mở danh sách hộ. Thiếu chi tiết {missing} nhân khẩu.  Màu đậm hơn biểu thị giá trị cao hơn trong từng dòng.</p>
 <div className="scroll"><table><thead><tr><th>21 chỉ tiêu</th>{columns.map(g=><th key={g.id}>{g.name}</th>)}</tr></thead><tbody>
 {matrix.map(([t,...cells],i)=><tr key={t}><th>{t}</th>{cells.map((v,j)=><td key={j}><button disabled={v==='—'} style={{background:'rgba(0,155,153,'+((Number(v)||0)/Math.max(1,...cells.map(x=>Number(x)||0))*.43)+')'}} onClick={()=>{choose(columns[j].id);select(i);pick(0)}}>{v}</button></td>)}</tr>)}</tbody></table></div>
 <h3>Báo cáo tự động toàn phường · 7 giờ và mỗi 2 giờ khi có cảnh báo</h3>
 {(cloud.data?.snapshots||[]).map(({slot,report:r})=><details key={slot}><summary>{new Date(slot).toLocaleString('vi-VN')} · {r.homes} hộ · {r.people} người · {r.reports} phản ánh · {r.openSOS} SOS chưa kết thúc</summary>{r.metrics?<table><tbody>{metrics.map(([label],i)=><tr key={label}><th>{label}</th><td>{r.metrics[i]??'—'}</td></tr>)}</tbody></table>:'Kỳ cũ chỉ lưu bốn số liệu.'}</details>)}
 </>}
 {tab===3&&<>
 {!supportOnly&&!all.length&&groups.length>0&&<div className="box tools"><span>Chưa có hộ dân trên bản đồ.</span><button className="primary" disabled={seeding} onClick={()=>void seedDemo()}>{seeding?'Đang khởi tạo…':'Khởi tạo 30 hộ mẫu (5 tổ đầu)'}</button></div>}
 <Suspense fallback="Đang mở bản đồ…"><MapView homes={homes} zones={zones} open={open}/></Suspense>
 </>}
 {tab===4&&<>
 <form className="tools" onSubmit={async e=>{e.preventDefault();const f=e.currentTarget,d=new FormData(f);if(await cloud.save('rescue',{id:crypto.randomUUID(),name:d.get('name'),lat:+d.get('lat')!,lng:+d.get('lng')!}))f.reset()}}>
 <input required name="name" placeholder="Tên đội công khai"/><input name="lat" required type="number" step="any" min="-90" max="90" placeholder="Vĩ độ"/><input required type="number" step="any" min="-180" max="180" name="lng" placeholder="Kinh độ"/><button className="primary">Thêm đội</button></form>
 {cases.map(c=><div className="box" key={c.id}>{c.name} · {c.lat}, {c.lng} <button onClick={()=>cloud.save('rescue',{...c,paused:!c.paused})}>{c.paused?'Cho trực':'Tạm ngưng'}</button></div>)}
 <button onClick={()=>setAdminActiveTab('sos_alerts')}>Mở điều phối SOS</button></>}
  {tab===5&&<><Weather admin/><h3>Đề xuất sơ tán theo vùng nguy cơ</h3>
 <p>Ưu tiên hộ dễ tổn thương. Cán bộ kiểm tra và xác nhận trên từng hồ sơ.</p>
 {homes.filter(h=>h.hazards.length||h.evac).sort((a,b)=>a.priority-b.priority).map(h=><article className="box" key={h.id}><button onClick={()=>open(h)}>{h.houseCode} · {h.headOfHousehold}</button> {levels[h.priority]} · {h.hazards.join(', ')} · {h.evac||'Chờ xác minh'} · {h.evacNeeds}</article>)}</>}
 {tab===6&&<>
 <div className="tools"><button onClick={()=>exportBook('Ket-qua-an-sinh',[['Mã hộ','Tổ','Trước hỗ trợ','Sau hỗ trợ','Ngày đánh giá','Kết quả'],...homes.map(h=>[h.houseCode,h.groupName||'',h.beforeAid||'',h.afterAid||'',h.aidDate||'',h.outcome||''])])}>Xuất kết quả hỗ trợ</button></div>
 <div className="tools"><h3>{homes.filter(h=>h.outcome).length} hộ ghi nhận kết quả · {homes.filter(h=>h.consent).length} hộ đồng ý nhận lời mời</h3></div>
 {homes.map(h=><article key={h.id} className="box"><button onClick={()=>open(h)}>{h.headOfHousehold}</button> {h.evacNeeds} {h.livelihood} · {h.outcome||'Chưa có kết quả'}
 <p>{h.consent?'Đã đồng ý · '+(h.invitation||'Chưa mời'):'Không gửi lời mời'} · {h.nextVisit?'Hẹn thăm '+h.nextVisit:'Chưa hẹn'} {h.nextVisit&&h.nextVisit<=new Date().toLocaleDateString('sv-SE')?'· Đến hạn':''}</p>
 {(h.members||[]).filter((p:any)=>[70,75,80,85,90,95,100].includes(ages(p))).map((p:any)=><p key={p.id}>Mừng thọ · {p.name} · {ages(p)} tuổi</p>)}</article>)}</>}
  {tab===7&&<><h3>Đầu mối công khai trên QR</h3>
 <form className="tools" key={w.id+contacts?._rev} onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(await cloud.save('emergency',{id:w.id,wardId:w.id,...Object.fromEntries(f)}))say('Đã lưu liên hệ công khai.')}}>
 <input name="police" placeholder="Công an" defaultValue={contacts?.police}/><input name="clinic" placeholder="Trạm y tế" defaultValue={contacts?.clinic}/><input name="zalo" type="url" placeholder="https://zalo.me/…" defaultValue={contacts?.zalo}/><button>Lưu đầu mối</button></form><Transfers/></>}
 {tab===8&&<>{cloud.data?.audit.map((a,i)=><p key={i}>{new Date(a.at).toLocaleString('vi-VN')} · {a.op} · {a.kind} · {a.ref} · {a.actor}</p>)}</>}
 </>}
 </div></div>
}
