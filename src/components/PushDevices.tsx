import {useRef,useState} from 'react';
import {BellRing,Smartphone,X} from 'lucide-react';
import {db} from '../context/wardSync';

type Device={id:string;label:string;enabled:boolean;current:boolean;status:number|null;attempt:string|null};
type Settings={key:string;devices:Device[]};
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
const installed=matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & {standalone?:boolean}).standalone);
const supported='serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const button='min-h-11 px-3 rounded-xl font-semibold bg-slate-100 text-[#163a5f] disabled:opacity-50';

export function PushDevices(){
  const dialog=useRef<HTMLDialogElement>(null);
  const [state,set]=useState<Settings>();
  const [busy,lock]=useState(false);
  const [message,say]=useState('');
  const [name,rename]=useState(ios?'iPhone / iPad':/Android/.test(navigator.userAgent)?'Android':'Máy tính');
  async function run(action='list',target?:string){
    if(!db || busy) return;
    lock(true); say('');
    try{
      const register=action==='register';
      if(register && await Notification.requestPermission()!=='granted'){
        say('Chưa được cấp quyền. Hãy bật thông báo cho WCA trong Cài đặt của thiết bị.');return;
      }
      const sw=supported?await navigator.serviceWorker.getRegistration():undefined;
      let sub=await sw?.pushManager?.getSubscription();
      if(register){
        if(!sw?.active || !state?.key){say('Chưa sẵn sàng. Hãy đóng ứng dụng, mở lại và thử tiếp.');return;}
        const key=Uint8Array.from(atob(state.key.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
        if(sub && (!state.devices.some(d=>d.current) || !sub.options.applicationServerKey ||
          new Uint8Array(sub.options.applicationServerKey).some((v,i)=>key[i]!==v))){
          await sub.unsubscribe(); sub=null;
        }
        sub??=await sw.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      }
      const res=await db.rpc('wca_push_devices',{action,target:target??null,subscription:sub?.toJSON()??null,device_name:name});
      if(res.error) {
        say(res.error.message.includes('30 seconds')?'Vui lòng đợi 30 giây giữa hai lần thử.':
          res.error.message.includes('device limit')?'Đã đủ 12 thiết bị. Hãy gỡ thiết bị cũ.':'Không cập nhật được. Kiểm tra kết nối và đăng nhập lại.');
        return;
      }
      set(res.data);
      if(action==='remove' && state?.devices.some(d=>d.id===target && d.current)) await sub?.unsubscribe();
      if(action==='test') say('Đã xếp hàng gửi thử. Kiểm tra thông báo trên thiết bị đã chọn.');
      if(register) say('Đã đăng ký. Bấm Gửi thử để kiểm tra thiết bị.');
    }catch{say('Thao tác chưa hoàn tất. Kiểm tra quyền thông báo và tải lại danh sách.');}
    finally{lock(false);}
  }
  const current=state?.devices.find(d=>d.current);
  return <>
    <button className="inline-flex items-center gap-2 text-[#163a5f] min-h-11 font-semibold" onClick={()=>{dialog.current?.showModal();void run()}}>
      <BellRing size={17}/>Thiết bị nhận tin
    </button>
    <dialog ref={dialog} aria-labelledby="push-title" className="m-auto w-[94vw] max-w-lg rounded-3xl backdrop:bg-slate-950/60 max-h-[88dvh] overflow-auto p-5 bg-white text-slate-800 text-sm">
      <header className="flex items-center justify-between">
        <h2 id="push-title" className="text-lg font-bold text-[#163a5f]">Thiết bị nhận tin</h2>
        <button className="p-3" aria-label="Đóng" onClick={()=>dialog.current?.close()}><X size={20}/></button>
      </header>
      <p className="leading-relaxed">Chỉ đăng ký máy cá nhân. Máy vẫn nhận tin theo phân công khi đóng ứng dụng hoặc đăng xuất. Hãy tắt hoặc gỡ máy khi bàn giao.</p>
      <div className="my-4 rounded-2xl bg-sky-50 p-3 space-y-2">
        {ios&&!installed?<p>Thêm WCA vào Màn hình chính rồi mở từ biểu tượng để bật thông báo trên iOS 16.4 trở lên.</p>:
          !supported?<p>Trình duyệt chưa hỗ trợ thông báo đẩy.</p>:
          Notification.permission==='denied'?<p>Thông báo đang bị chặn. Hãy cấp quyền cho WCA trong Cài đặt.</p>:
          !current || Notification.permission!=='granted'?<>
            <label className="block">Tên thiết bị này
              <input className="mt-1 bg-white w-full border border-slate-300 rounded-xl p-2" maxLength={48} value={name} onChange={e=>rename(e.target.value)}/>
            </label>
            <button className="w-full rounded-xl min-h-11 bg-[#163a5f] text-white disabled:opacity-50" disabled={busy||!name.trim()||!state?.key} onClick={()=>run('register')}>Bật thông báo trên máy này</button>
          </>:<p>Máy này · {current.enabled?'Đang bật':'Đã tắt'}</p>}
      </div>
      <div className="flex items-center justify-between"><strong>Máy đã đăng ký ({state?.devices.length??0})</strong>
        <button disabled={busy} className={button} onClick={()=>run()}>Tải lại</button></div>
      <p role="status" className="text-sky-900 mt-2">{busy?'Đang cập nhật…':message}</p>
      {state?.devices.map(d=><section key={d.id} className="border-t mt-3 pt-3 border-slate-200 space-y-2">
        <div className="flex items-center gap-2"><Smartphone size={16}/><strong className="break-all">{d.label}{d.current?' · Máy này':''}</strong>
          <span className="ml-auto whitespace-nowrap">{d.enabled?'Đang bật':'Đã tắt'}</span></div>
        {d.attempt && <p className="text-xs">{new Date(d.attempt).toLocaleString('vi-VN')} · {d.status && d.status>=200 && d.status<300?'Dịch vụ đẩy đã tiếp nhận':'Gửi lỗi '+d.status}</p>}
        <div className="flex flex-wrap gap-2">
          <button disabled={busy} className={button} onClick={()=>run(d.enabled?'off':'on',d.id)}>{d.enabled?'Tắt':'Bật'}</button>
          <button disabled={busy||!d.enabled} className={button} onClick={()=>run('test',d.id)}>Gửi thử</button>
          <button disabled={busy} className="px-3 text-red-700" onClick={()=>{if(confirm('Gỡ thiết bị '+d.label+' khỏi danh sách?')) void run('remove',d.id)}}>Gỡ</button>
        </div>
      </section>)}
    </dialog>
  </>;
}
