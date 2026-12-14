// The DB checks the private dispatcher token before returning a batch.
// Web Push aes128gcm (RFC 8291) and VAPID ES256 (RFC 8292).
const enc = new TextEncoder();
const bytes = s => enc.encode(s);
const join = (...parts) => new Uint8Array(parts.flatMap(p => Array.from(p)));
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
const decode = s => Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
const subtle = crypto.subtle;
const curve = {name:'ECDH', namedCurve:'P-256'};
const signing = {...curve,name:'ECDSA'};
async function keys() {
  const pair = await subtle.generateKey(signing,true,['sign','verify']);
  return {pub:b64(await subtle.exportKey('raw',pair.publicKey)),priv:await subtle.exportKey('jwk',pair.privateKey)};
}
async function derive(input,salt,info,bits){
  const material=await subtle.importKey('raw',input,'HKDF',false,['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},material,bits));
}
async function request(sub,key,kind,id){
  const url=new URL(sub.endpoint);
  if(url.protocol!=='https:' || url.port || url.username || url.password ||
    !/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(url.hostname)) throw Error('provider');
  const token=[{typ:'JWT',alg:'ES256'},{aud:url.origin,exp:Math.floor(Date.now()/1000)+3600,sub:'https://sontra-wca.vercel.app/'}]
    .map(o=>b64(bytes(JSON.stringify(o)))).join('.');
  const signer=await subtle.importKey('jwk',key.priv,signing,false,['sign']);
  const sig=b64(await subtle.sign({name:'ECDSA',hash:'SHA-256'},signer,bytes(token)));
  const client=decode(sub.keys.p256dh);
  const peer=await subtle.importKey('raw',client,curve,false,[]);
  const pair=await subtle.generateKey(curve,true,['deriveBits']);
  const server=new Uint8Array(await subtle.exportKey('raw',pair.publicKey));
  const shared=await subtle.deriveBits({name:'ECDH',public:peer},pair.privateKey,256);
  const ikm=await derive(shared,decode(sub.keys.auth),join(bytes('WebPush: info\0'),client,server),256);
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const cek=await derive(ikm,salt,bytes('Content-Encoding: aes128gcm\0'),128);
  const iv=await derive(ikm,salt,bytes('Content-Encoding: nonce\0'),96);
  const aes=await subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']);
  const cipher=await subtle.encrypt({name:'AES-GCM',iv},aes,join(bytes(JSON.stringify({kind,id})),[2]));
  return new Request(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(6500),
    headers:{Authorization:'vapid t='+token+'.'+sig+', k='+key.pub,'Content-Type':'application/octet-stream',
      'Content-Encoding':'aes128gcm',TTL:kind==='sos'?'90':'600',Urgency:kind==='sos'?'high':'normal'},
    body:join(salt,[0,0,16,0,65],server,new Uint8Array(cipher))});
}
async function rpc(name,args){
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const res=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/wca_push_'+name,{
    method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(args)});
  if(!res.ok) throw Error('dispatcher');
  return res.json();
}
Deno.serve(async req=>{
  const token=req.headers.get('x-wca-worker');
  if(req.method!=='POST'||!token||token.length!==64) return new Response(null,{status:403});
  try {
    let batch=await rpc('claim',{token});
    if(!batch) return new Response(null,{status:403});
    if(!batch.key) batch=await rpc('claim',{token,seed:await keys()});
    const results=await Promise.all(batch.jobs.map(async job=>{
      let status=400;
      try{
        const msg=await request(job.sub,batch.key,job.kind,job.id);
        status=503;
        const response=await fetch(msg);
        status=response.status;
        await response.body?.cancel();
      }catch{ /* No endpoint or key in logs */ }
      return {id:job.id,status};
    }));
    if(results.length) await rpc('finish',{results});
    return Response.json({processed:results.length});
  }catch{return new Response(null,{status:500})}
});
