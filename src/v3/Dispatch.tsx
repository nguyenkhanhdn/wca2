import {useState} from 'react'
import {rpc} from './cloud'
export default function Dispatch({c,reload}:{c:{id:string;stage:string;revision:number};reload:()=>void}){
 const [data,set]=useState<any>()
 async function load(id?:string){
  try{
   if(id){if(!confirm('Xác nhận điều phối đội này?'))return;await rpc('dispatch',{cid:c.id,rev:c.revision,crew_id:id});reload()}
   set(await rpc('nearby',{cid:c.id}))
  }catch(e){alert((e as Error).message)}
 }
 return <div><button className="rounded-xl px-3 py-2 bg-sky-50" onClick={()=>load()}>Đội trực và hộ ưu tiên gần đây</button>
 {data&&<div>{data.assigned&&<p>Đã điều phối · {data.assigned}</p>}{!data.list?.length&&<p>Chưa có gợi ý.</p>}
 {data.list?.map((x:any)=><div key={x.id}>{x.kind==='home'?'Hộ':'Đội'} {x.label} · {x.meters==null?'Chưa có GPS':x.meters+' m đường thẳng'} {x.kind==='rescue'&&c.stage==='accepted'&&<button className="text-blue-800" onClick={()=>load(x.id)}>Điều phối</button>}</div>)}</div>}</div>
}
