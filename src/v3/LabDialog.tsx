import React from 'react'
import {laboratory} from './lab'
export default function LabDialog(){
 const ref=React.useRef<HTMLDialogElement>(null)
 const [html,set]=React.useState('')
 return <>
 <button className="rounded-xl bg-amber-100 text-amber-950 px-3 py-2" onClick={()=>{set(laboratory());ref.current?.showModal()}}>Dữ liệu thử nghiệm</button>
 <dialog ref={ref} style={{margin:'auto',width:'100vw',height:'100dvh',maxWidth:'100%',maxHeight:'100%',padding:0}} onClose={()=>set('')}>
 <div className="flex flex-wrap items-center justify-between p-3 gap-2 bg-amber-100 text-amber-950 text-sm"><strong>WCA 3.0.1 · Diễn tập Hải Vân</strong><span>Dữ liệu giả · Không gửi tin · Thay đổi mất khi thoát</span>
 <button className="rounded-lg px-3 py-2 bg-white" onClick={()=>ref.current?.close()}>Trở về dữ liệu thực tế</button></div>
 {html&&<iframe title="Diễn tập cách ly" sandbox="allow-scripts" style={{width:'100%',height:'calc(100dvh - 62px)'}} srcDoc={html}/>}
 </dialog></>
}
