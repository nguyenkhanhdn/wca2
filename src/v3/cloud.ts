import {useEffect,useState} from 'react'
import {db} from '../context/wardSync'
export type Row={id:string;wardId:string;groupId?:string;_rev?:number;_qr?:string;[key:string]:any}
type Doc={kind:string;id:string;rev:number;data:Row|null;qr?:string}
type View={scope:string;docs:Doc[];requests:any[];snapshots:any[];audit:any[]}
export async function rpc(name:string,params:Record<string,unknown>){
  if(!db) throw Error('Chưa kết nối Supabase')
  const {data,error}=await db.rpc('wca3_'+name,params)
  if(error) throw Error(error.message.includes('version_conflict')?'Hồ sơ đã thay đổi. Tải lại và đối chiếu trước khi lưu.':
    error.message.includes('second reviewer')?'Cần người khác duyệt phiếu.':error.message.includes('invalid home')?'Kiểm tra mã hộ, tổ, chủ hộ và số người.':
    'Thao tác chưa thành công. Kiểm tra quyền, dữ liệu và kết nối.')
  return data
}
export function useCloud(w:string,staff:boolean){
 const [view,set]=useState<View>()
 const [err,message]=useState('')
 const [tick,inc]=useState(0)
 const reload=()=>inc(x=>x+1)
 const scope=w+':'+staff
 useEffect(()=>{
  if(!db)return
  let closed=false,busy=false,again=false
  async function load(){
   if(busy){again=true;return}
   busy=true
   try{
    const [docs,part]=await Promise.all([rpc('catalog',{w}),staff?rpc('private',{w}):{} as any])
    if(!closed){
     set({scope,docs:[...(docs||[]),...(part.docs||[])],requests:part.requests||[],audit:part.audit||[],snapshots:part.snapshots||[]})
     message('')
    }
   }catch{if(!closed){message('Chưa tải được dữ liệu WCA 3.0. Kiểm tra kết nối trước khi cập nhật.');set(undefined)}}
   finally{busy=false;if(again&&!closed){again=false;void load()}}
  }
  const ch=db.channel('wca3-'+crypto.randomUUID()).on('postgres_changes',{event:'*',schema:'public',table:'wca3_signal',filter:'ward=eq.'+w},()=>void load()).subscribe(s=>{if(s==='SUBSCRIBED')void load()})
  void load()
  const timer=setInterval(()=>{if(!document.hidden)void load()},90000)
  window.addEventListener('online',load)
  return ()=>{closed=true;clearInterval(timer);window.removeEventListener('online',load);void db?.removeChannel(ch)}
 },[scope,tick])
 const data=view?.scope===scope?view:undefined
 const list=(kind:string):Row[]=>(data?.docs||[]).filter(x=>x.kind===kind&&x.data).map(x=>({...x.data!,id:x.id,_rev:x.rev,_qr:x.qr}))
 async function save(kind:string,b:Partial<Row>,drop=false){
  if(!data||!b.id){alert('Chưa tải xong dữ liệu. Hãy thử lại.');return false}
  const prior=data.docs.find(x=>x.kind===kind&&x.id===b.id)
  try{
   await rpc('save',{k:kind,w:kind==='ward'?b.id:b.wardId||w,i:b.id,v:b._rev??prior?.rev??0,b,drop_row:drop})
   reload();return true
  }catch(e){alert((e as Error).message);reload();return false}
 }
 const remove=(k:string,id:string)=>save(k,list(k).find(x=>x.id===id)||{id},true)
 return {data,err,list,save,remove,reload}
}
