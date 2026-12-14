// Run from the repository root with node --test tests/ward/push.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createECDH, randomBytes, createPublicKey, verify, hkdfSync, createDecipheriv} from 'node:crypto';

test('Web Push authenticates and encrypts only a generic routing hint', async()=>{
  const source=readFileSync('supabase/functions/wca-push/index.js','utf8').split('Deno.serve')[0];
  const {keys,request}=new Function(source+';return {keys,request}')();
  const client=createECDH('prime256v1'),auth=randomBytes(16),pub=client.generateKeys(),vapid=await keys();
  const subscription={endpoint:'https://web.push.apple.com/fixture',keys:{p256dh:pub.toString('base64url'),auth:auth.toString('base64url')}};
  for(const kind of ['test','sos','report','support']){
    const req=await request(subscription,vapid,kind,'fixture');
    const [a,b,c]=req.headers.get('authorization').split('t=')[1].split(',')[0].split('.');
    assert.equal(JSON.parse(Buffer.from(b,'base64url')).aud,'https://web.push.apple.com');
    assert(verify('sha256',Buffer.from(a+'.'+b),{key:createPublicKey({key:vapid.priv,format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(c,'base64url')));
    const body=Buffer.from(await req.arrayBuffer()),salt=body.subarray(0,16),server=body.subarray(21,86);
    const ikm=hkdfSync('sha256',client.computeSecret(server),auth,Buffer.concat([Buffer.from('WebPush: info\0'),pub,server]),32);
    const key=hkdfSync('sha256',ikm,salt,'Content-Encoding: aes128gcm\0',16);
    const iv=hkdfSync('sha256',ikm,salt,'Content-Encoding: nonce\0',12);
    const decoder=createDecipheriv('aes-128-gcm',key,iv);
    decoder.setAuthTag(body.subarray(-16));
    const plain=Buffer.concat([decoder.update(body.subarray(86,-16)),decoder.final()]);
    assert.equal(plain.at(-1),2);
    assert.deepEqual(JSON.parse(plain.subarray(0,-1)),{kind,id:'fixture'});
  }
  await assert.rejects(request({...subscription,endpoint:'https://example.org'},vapid,'test','fixture'));
});

test('service worker shows each notification without an open window',async()=>{
  const events={},shown=[];
  const worker={addEventListener:(name,cb)=>events[name]=cb,registration:{showNotification:async(...args)=>shown.push(args)}};
  new Function('self',readFileSync('public/sw.js','utf8'))(worker);
  for(const kind of ['test','sos','report','support']){
    let pending;
    events.push({data:{json:()=>({kind,id:'fixture'})},waitUntil:p=>pending=p});
    await pending;
    assert.equal(shown.at(-1)[1].data.kind,kind);
  }
});
