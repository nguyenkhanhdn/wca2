import {useState} from 'react'
import {useApp} from '../context/AppContext'
import {Row} from './cloud'
import {empty,exportBook} from './model'
import sample from './sample.json'
const keys:Record<string,string>={home:'households_v1',submission:'community_submissions_v1',program:'community_programs_v1',alert:'urgent_notifications_v1',service:'services_v3',counter:'counters_v3',officer:'officers_v3',ward:'wards_v3'}
const columns=['MaHo','MaTo','ChuHo','DiaChi','SoNguoi','ViDo','KinhDo','DienThoai']
export default function Transfers(){
 const {currentWardGroups:groups,selectedWardId:w,cloud}=useApp()
 const [rows,set]=useState<Row[]>([]),[kind,select]=useState('home'),[msg,say]=useState(''),[busy,lock]=useState(false)
 function review(records:Row[]){
   set(records.filter(r=>kind==='ward'?r.id===w:r.wardId===w));say('Chỉ nhập mới, không ghi đè bản đã có. Hãy kiểm tra toàn bộ dòng trước khi xác nhận.')
 }
 function group(id:string){return groups.find(g=>g.id===id||g.id==='hv-'+id.toLowerCase())}
 function legacy(){
  try{review(JSON.parse(localStorage.getItem('dvc_sontra_'+keys[kind])||'[]'))}catch{say('Không đọc được bản cũ.')}
 }
 const old=cloud.list(kind)
 function error(r:Row,i:number){
  if(old.some(a=>a.id===r.id||kind==='home'&&a.houseCode===r.houseCode)||rows.slice(0,i).some(a=>a.id===r.id||kind==='home'&&a.houseCode===r.houseCode))return 'Trùng'
  if(kind==='home'&&(!group(r.groupId||'')||!r.houseCode||!r.headOfHousehold||!r.address||!Number.isInteger(r.memberCount)||r.memberCount<1))return 'Kiểm tra tổ, mã, địa chỉ, số khẩu'
  return ''
 }
 async function file(f:File){
  set([])
  try{
   if(f.size>5e6)throw Error()
   const {Workbook}=await import('exceljs'),book=new Workbook()
   await book.xlsx.load(await f.arrayBuffer())
   const sheet=book.worksheets[0]
   if(sheet.rowCount>1001||columns.some((k,i)=>sheet.getCell(1,i+1).text.trim()!==k))throw Error()
   const next:Row[]=[]
   sheet.eachRow((row,i)=>{
    if(i===1)return
    const [houseCode,g,name,address,n,x,y,phone]=columns.map((_,j)=>row.getCell(j+1).text.trim())
    const t=group(g)
    next.push({...empty(w,t?.id||g),groupName:t?.name,headOfHousehold:name,houseCode,address,memberCount:Number(n),lat:x?+x:null,lng:y?+y:null,phone})
   });review(next)
  }catch{say('Cần tệp .xlsx đúng mẫu, tối đa 1.000 hộ và 5 MB.')}
 }
 async function run(){
  if(!confirm('Nhập các dòng hợp lệ chưa có trên máy chủ?'))return
  lock(true);let n=0
  for(const [i,r] of rows.entries()){
   if(error(r,i))continue
   if(!await cloud.save(kind,{...r,_rev:0,...(kind==='alert'?{isActive:false}:{})}))break
   n++;say('Đã ghi '+n)
  }
  say('Đã ghi '+n+' dòng. Giữ nguyên dữ liệu cũ.');lock(false);set([])
 }
 return <><h3>Dữ liệu trên máy này</h3><p>Thực hiện riêng trên từng máy. Trước khi nhập, lưu bản sao ở nơi được bảo vệ. Tệp xuất có thể chứa thông tin cá nhân. Cảnh báo cũ sẽ được nhập ở trạng thái tắt.</p>
 <div className="tools"><select disabled={busy} value={kind} onChange={e=>{select(e.target.value);set([])}}>{['Hộ dân','Đăng ký hỗ trợ','Chương trình','Cảnh báo','Thủ tục','Quầy','Cán bộ','Phường'].map((x,i)=><option key={x} value={Object.keys(keys)[i]}>{x}</option>)}</select>
 <button disabled={busy} onClick={legacy}>Đọc dữ liệu cũ</button>
 <button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(Object.fromEntries(Object.entries(keys).map(([k,x])=>[k,localStorage.getItem('dvc_sontra_'+x)])))]));a.download='WCA-ban-cu.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}}>Sao lưu máy này</button></div>
 {kind==='home'&&<><div className="tools"><button onClick={()=>exportBook('Mau-ho',[columns,...groups.map(g=>['',g.id,'','','','','',''])])}>Mẫu Excel</button><input type="file" accept=".xlsx" disabled={busy} onChange={e=>e.target.files?.[0]&&file(e.target.files[0])}/>
 {w==='ward-haivan'&&<button onClick={()=>exportBook('Doi-soat',[['Mã','Tổ','Khu vực','Hộ mẫu','Hộ đã nhập'],...sample.map(r=>[r[0],r[1],r[2],r[3],old.filter(h=>h.groupId==='hv-'+String(r[0]).toLowerCase()).length])])}>Đối soát 29 tổ mẫu</button>}</div>
 <p>Bảng 16 hộ mẫu chỉ có số tổng, không dùng để tạo hồ sơ. Xóa các dòng trống và chọn mã tổ tương ứng trong tệp nhập.</p></>}
 <p role="status">{msg} · {rows.length} dòng</p>
 {rows.length>0&&<><button className="primary" disabled={busy} onClick={run}>Nhập dòng hợp lệ</button>
 <div className="scroll">{rows.map((r,i)=><details key={i}><summary>{i+1}. {r.houseCode||r.name||r.title||r.id} · {r.headOfHousehold||r.groupName} · {error(r,i)||'Thêm mới'}</summary>{kind==='home'&&<select aria-label="Đối chiếu tổ" disabled={busy} value={r.groupId||''} onChange={e=>{const t=group(e.target.value);if(t)set(rows.map(x=>x===r?{...r,groupId:t.id,groupName:t.name}:x))}}><option value="">Chọn lại tổ</option>{groups.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>}<pre>{JSON.stringify(r,null,2)}</pre></details>)}</div></>}
 </>
}
