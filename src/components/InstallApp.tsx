import {useEffect, useRef, useState} from 'react';
import {Smartphone, X} from 'lucide-react';
import {QRCodeSVG} from 'qrcode.react';

type InstallEvent = Event & { prompt(): Promise<void> };
let pending: InstallEvent | undefined;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  pending = event as InstallEvent;
});
window.addEventListener('appinstalled', () => { pending = undefined; });

export default function InstallApp() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [installed, setInstalled] = useState(matchMedia('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & {standalone?: boolean}).standalone));
  useEffect(() => {
    const done = () => setInstalled(true);
    window.addEventListener('appinstalled', done);
    return () => window.removeEventListener('appinstalled', done);
  }, []);
  if (installed) return null;
  return <>
    <button type="button" aria-haspopup="dialog" className="flex items-center justify-center gap-2 min-h-11 px-3 rounded-xl text-sm font-semibold text-white bg-white/15 hover:bg-white/25"
      onClick={async () => {
        const offer = pending;
        pending = undefined;
        if (offer) {
          try { await offer.prompt(); return; } catch { /* show manual steps */ }
        }
        dialog.current?.showModal();
      }}>
      <Smartphone size={17}/> Cài ứng dụng
    </button>
    <dialog ref={dialog} aria-labelledby="install-title" className="m-auto w-[92vw] max-w-md max-h-[90dvh] overflow-auto rounded-3xl p-6 text-left text-slate-700 backdrop:bg-slate-950/60">
      <header className="flex items-center justify-between">
        <h2 id="install-title" className="font-bold text-xl text-[#163a5f]">Cài WCA Sơn Trà</h2>
        <button type="button" aria-label="Đóng" className="p-3" onClick={() => dialog.current?.close()}><X size={20}/></button>
      </header>
      <div className="hidden md:block text-center my-4">
        <QRCodeSVG value={location.origin + '/'} size={180} marginSize={4} className="mx-auto"/>
        Quét mã bằng điện thoại để mở WCA
      </div>
      <h3 className="mt-4 font-bold text-[#163a5f]">iPhone · Safari</h3>
      <ol className="list-decimal pl-5 space-y-2 mt-2">
        <li>Mở trang này trong Safari và chọn <b>Chia sẻ</b>.</li>
        <li>Vuốt bảng chia sẻ lên, chọn <b>Thêm vào Màn hình chính</b>. Nếu chưa thấy, chọn <b>Sửa tác vụ</b> ở cuối danh sách.</li>
        <li>Bật <b>Mở dưới dạng ứng dụng web</b> nếu có, rồi nhấn <b>Thêm</b>.</li>
      </ol>
      <h3 className="mt-4 font-bold text-[#163a5f]">Android · Chrome</h3>
      <p className="mt-2">Mở menu ⋮, chọn <b>Thêm vào màn hình chính</b> rồi chọn <b>Cài đặt</b>.</p>
    </dialog>
  </>;
}
