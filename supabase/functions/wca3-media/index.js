// Only encrypted objects cross the DB/Storage boundary. Verify the stored bytes before committing.
const base=Deno.env.get('SUPABASE_URL')
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const headers={Authorization:'Bearer '+key,apikey:key}
async function rpc(name,args){
 const r=await fetch(base+'/rest/v1/rpc/wca3_'+name,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(args)})
 if(!r.ok)throw Error('database')
 return r.json()
}
Deno.serve(async req=>{
 const token=req.headers.get('x-wca-worker')
 if(req.method!=='POST'||token?.length!==64)return new Response(null,{status:403})
 try{
  const job=await rpc('media_job',{token})
  if(!job)return new Response(null,{status:403})
  if(!job.path)return Response.json({moved:false})
  const url=base+'/storage/v1/object/wca3-files/'+job.path
  const data=Uint8Array.from(atob(job.content),c=>c.charCodeAt(0))
  const upload=await fetch(url,{method:'POST',headers:{...headers,'x-upsert':'true','Content-Type':'application/octet-stream'},body:data})
  if(!upload.ok)throw Error('upload')
  const check=await fetch(url,{headers})
  if(!check.ok)throw Error('download')
  const copy=new Uint8Array(await check.arrayBuffer())
  if(copy.length!==data.length||!copy.every((b,i)=>b===data[i]))throw Error('mismatch')
  const moved=await rpc('media_commit',{token,ref:job.ref,path:job.path})
  return Response.json({moved})
 }catch{return new Response(null,{status:500})}
})
