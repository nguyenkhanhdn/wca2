import { useEffect, useRef, useState } from 'react';
import { BellRing, BellOff, CheckCircle2, AlertTriangle, Smartphone, X, Send, Volume2 } from 'lucide-react';
import { db } from '../context/wardSync';
import { deviceNotice, playSosAlertChime, setActivePushSubscription } from '../utils/deviceNotice';

type Device = {
  id: string;
  label: string;
  enabled: boolean;
  current: boolean;
  status: number | null;
  attempt: string | null;
};
type Settings = { key: string | null; devices: Device[] };

export type PushStatusSummary = {
  registered: boolean;
  enabled: boolean;
  count: number;
  ready: boolean;
  permission: NotificationPermission | 'unsupported';
};

const isBrowser = typeof window !== 'undefined' && typeof navigator !== 'undefined';
const ios =
  isBrowser &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
const installed =
  isBrowser &&
  (window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
const supported =
  isBrowser && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const button =
  'min-h-10 px-3 rounded-xl font-semibold text-xs bg-slate-100 hover:bg-slate-200 text-[#163a5f] disabled:opacity-50 cursor-pointer';

function defaultDeviceName() {
  if (!isBrowser) return 'Thiết bị';
  if (ios) return 'iPhone / iPad';
  if (/Android/.test(navigator.userAgent)) return 'Điện thoại Android';
  return 'Máy tính trực ban';
}

export function PushDevices({
  variant = 'link',
  onStatusChange,
  title = 'Thông báo đẩy khẩn cấp (SOS)',
}: {
  variant?: 'link' | 'card';
  onStatusChange?: (status: PushStatusSummary) => void;
  title?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, set] = useState<Settings>();
  const [busy, lock] = useState(false);
  const [message, say] = useState('');
  const [swReady, setSwReady] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    isBrowser && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [name, rename] = useState(defaultDeviceName);

  const reportStatus = (data: Settings | undefined, nextSwReady: boolean, perm: NotificationPermission | 'unsupported') => {
    const current = data?.devices?.find((d) => d.current);
    const activeHere = Boolean(current?.enabled && perm === 'granted');
    setActivePushSubscription(activeHere);
    onStatusChange?.({
      registered: Boolean(current),
      enabled: activeHere,
      count: data?.devices?.filter((d) => d.enabled).length ?? 0,
      ready: Boolean(nextSwReady && data?.key),
      permission: perm,
    });
  };

  async function run(action: 'list' | 'register' | 'remove' | 'on' | 'off' | 'test' = 'list', target?: string, silent = false) {
    if (!db || (busy && !silent)) return;
    if (!silent) {
      lock(true);
      say('');
    }
    try {
      const register = action === 'register';
      let currentPerm: NotificationPermission | 'unsupported' =
        isBrowser && 'Notification' in window ? Notification.permission : 'unsupported';

      if (register) {
        if (currentPerm === 'unsupported') {
          say('Trình duyệt này chưa hỗ trợ thông báo.');
          return;
        }
        currentPerm = await Notification.requestPermission();
        setPermission(currentPerm);
        if (currentPerm !== 'granted') {
          say('Chưa được cấp quyền thông báo. Hãy bật thông báo cho WCA trong Cài đặt thiết bị.');
          return;
        }
      }

      const sw = supported ? await navigator.serviceWorker.getRegistration() : undefined;
      const isSwActive = Boolean(sw?.active);
      setSwReady(isSwActive);

      let sub = await sw?.pushManager?.getSubscription();

      if (register) {
        if (!isSwActive) {
          say('Đã bật thông báo khi đang mở trang. Để nhận thông báo đẩy khi khóa máy/đóng ứng dụng, hãy mở bản phát hành chính thức (hoặc cài WCA ra Màn hình chính) và thử lại.');
          return;
        }
        if (!state?.key) {
          say('Máy chủ chưa khởi tạo khóa Web Push (wca_vapid). Thông báo khi mở trang vẫn hoạt động bình thường.');
          return;
        }
        const keyBytes = Uint8Array.from(atob(state.key.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
          c.charCodeAt(0)
        );
        if (
          sub &&
          (!state.devices.some((d) => d.current) ||
            !sub.options.applicationServerKey ||
            new Uint8Array(sub.options.applicationServerKey).some((v, i) => keyBytes[i] !== v))
        ) {
          await sub.unsubscribe();
          sub = null;
        }
        sub ??= await sw!.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes,
        });
      }

      const res = await db.rpc('wca_push_devices', {
        action,
        target: target ?? null,
        subscription: sub?.toJSON() ?? null,
        device_name: name.trim() || defaultDeviceName(),
      });
      if (res.error) {
        if (!silent) {
          say(
            res.error.message.includes('30 seconds')
              ? 'Vui lòng đợi 30 giây giữa hai lần gửi thử.'
              : res.error.message.includes('device limit')
                ? 'Đã đủ 12 thiết bị. Hãy gỡ thiết bị cũ trước khi thêm mới.'
                : res.error.message.includes('staff only')
                  ? 'Chỉ cán bộ đã được phân công mới đăng ký nhận thông báo đẩy.'
                  : 'Chưa cập nhật được thiết bị nhận tin. Kiểm tra kết nối và đăng nhập lại.'
          );
        }
        return;
      }

      const nextData = res.data as Settings;
      set(nextData);
      reportStatus(nextData, isSwActive, currentPerm);

      if (action === 'remove' && state?.devices.some((d) => d.id === target && d.current)) {
        await sub?.unsubscribe().catch(() => {});
        setActivePushSubscription(false);
      }
      if (action === 'test') {
        say('Đã xếp hàng gửi thông báo đẩy thử nghiệm. Kiểm tra trên thiết bị đã chọn (thường đến trong vài giây).');
      }
      if (register) {
        say('Đã bật thông báo đẩy SOS trên thiết bị này. Bấm "Gửi thử" để kiểm tra ngay.');
        playSosAlertChime();
      }
    } catch {
      if (!silent) say('Thao tác chưa hoàn tất. Kiểm tra quyền thông báo và tải lại danh sách.');
    } finally {
      if (!silent) lock(false);
    }
  }

  async function enableForegroundNotice() {
    if (!isBrowser || !('Notification' in window)) {
      say('Trình duyệt này chưa hỗ trợ thông báo hệ thống.');
      return;
    }
    const perm = await Notification.requestPermission();
    setPermission(perm);
    if (perm === 'granted') {
      playSosAlertChime();
      void deviceNotice('WCA · Đã bật cảnh báo SOS', 'Thiết bị sẽ báo ngay khi có ca SOS mới.', 'wca-test', {
        force: true,
        urgent: false,
      });
      if (swReady && state?.key) {
        void run('register');
      } else {
        say('Đã bật thông báo trực tiếp & chuông báo SOS khi đang mở trang.');
      }
    } else {
      say('Trình duyệt đang chặn thông báo. Hãy cho phép trong cài đặt trang web.');
    }
  }

  useEffect(() => {
    void run('list', undefined, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = state?.devices?.find((d) => d.current);
  const enabledCount = state?.devices?.filter((d) => d.enabled).length ?? 0;
  const activeHere = Boolean(current?.enabled && permission === 'granted');
  const openDialog = () => {
    dialog.current?.showModal();
    void run('list');
  };

  const statusChip = activeHere ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-900 px-2 py-0.5 text-[11px] font-bold">
      <CheckCircle2 size={12} />
      Đang bật ({enabledCount} máy)
    </span>
  ) : permission === 'granted' ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 text-sky-900 px-2 py-0.5 text-[11px] font-bold">
      <BellRing size={12} />
      {enabledCount > 0 ? `${enabledCount} máy khác` : 'Chưa bật đẩy nền'}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 px-2 py-0.5 text-[11px] font-bold">
      <AlertTriangle size={12} />
      Chưa bật
    </span>
  );

  return (
    <>
      {variant === 'card' ? (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-3.5 text-sm space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-[#163a5f]">
              <BellRing size={17} className="text-red-700 shrink-0" />
              <span>{title}</span>
            </div>
            {statusChip}
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            {activeHere
              ? 'Thiết bị này đang nhận thông báo đẩy khẩn cấp ngay cả khi khóa màn hình hoặc đóng ứng dụng.'
              : ios && !installed
                ? 'Trên iPhone/iPad: bấm Chia sẻ → Thêm vào Màn hình chính, rồi mở lại từ biểu tượng để bật thông báo đẩy nền.'
                : permission === 'denied'
                  ? 'Thông báo đang bị chặn trên trình duyệt. Hãy bật lại quyền thông báo cho WCA trong Cài đặt.'
                  : !swReady
                    ? 'Chưa có Service Worker nền trên môi trường này. Bạn vẫn bật được cảnh báo trình duyệt + chuông báo SOS ngay bên dưới.'
                    : !state?.key
                      ? 'Máy chủ chưa có khóa VAPID cho thông báo nền. Cảnh báo khi đang mở trang vẫn hoạt động bình thường.'
                      : 'Bật thông báo đẩy trên điện thoại/máy tính này để nhận ngay cảnh báo SOS khẩn cấp kèm rung và chuông.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {!activeHere && permission !== 'denied' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void (swReady && state?.key ? run('register') : enableForegroundNotice())}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#163a5f] hover:bg-[#102c48] text-white font-bold text-xs px-3.5 py-2 disabled:opacity-50 cursor-pointer"
              >
                <BellRing size={14} />
                {busy ? 'Đang bật…' : 'Bật thông báo đẩy trên máy này'}
              </button>
            )}
            {current && current.enabled && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void run('test', current.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-sky-300 text-[#163a5f] hover:bg-sky-100 font-bold text-xs px-3 py-2 disabled:opacity-50 cursor-pointer"
              >
                <Send size={13} />
                Gửi thử thông báo đẩy
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playSosAlertChime();
                if (permission === 'granted') {
                  void deviceNotice('WCA · Kiểm tra chuông SOS', 'Chuông và thông báo trực tiếp đang hoạt động.', 'wca-test', {
                    force: true,
                    urgent: true,
                  });
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 font-semibold text-xs px-3 py-2 cursor-pointer"
            >
              <Volume2 size={13} />
              Thử chuông SOS
            </button>
            <button
              type="button"
              onClick={openDialog}
              className="text-xs font-semibold text-[#163a5f] underline px-1.5 py-2 cursor-pointer"
            >
              Quản lý thiết bị ({state?.devices?.length ?? 0})
            </button>
          </div>
          {message && (
            <p role="status" className="text-xs font-semibold text-sky-950">
              {message}
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-[#163a5f] min-h-10 font-semibold text-xs sm:text-sm cursor-pointer"
          onClick={openDialog}
        >
          {activeHere ? <BellRing size={16} className="text-emerald-700" /> : <BellOff size={16} className="text-amber-700" />}
          <span>Thiết bị nhận tin</span>
          {activeHere && (
            <span className="rounded-full bg-emerald-100 text-emerald-900 px-1.5 py-0.5 text-[10px] font-bold">
              {enabledCount}
            </span>
          )}
        </button>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="push-title"
        className="m-auto w-[94vw] max-w-lg rounded-3xl backdrop:bg-slate-950/60 max-h-[88dvh] overflow-auto p-5 bg-white text-slate-800 text-sm shadow-2xl"
      >
        <header className="flex items-center justify-between">
          <h2 id="push-title" className="text-lg font-bold text-[#163a5f]">
            Thiết bị nhận thông báo đẩy
          </h2>
          <button type="button" className="p-2 rounded-full hover:bg-slate-100 cursor-pointer" aria-label="Đóng" onClick={() => dialog.current?.close()}>
            <X size={20} />
          </button>
        </header>
        <p className="leading-relaxed text-xs text-slate-600 mt-1">
          Đăng ký điện thoại hoặc máy tính cá nhân của cán bộ trực ban. Thiết bị vẫn nhận cảnh báo SOS khẩn cấp theo phân công ngay cả khi đóng ứng dụng hoặc khóa màn hình. Hãy tắt hoặc gỡ máy khi bàn giao ca trực.
        </p>

        <div className="my-4 rounded-2xl bg-sky-50 border border-sky-200 p-3.5 space-y-2.5">
          {ios && !installed ? (
            <p className="text-xs text-amber-900 font-medium">
              Trên iPhone/iPad (iOS 16.4+): mở bằng Safari → bấm Chia sẻ → Thêm vào Màn hình chính, rồi mở từ biểu tượng WCA để bật thông báo đẩy.
            </p>
          ) : !supported ? (
            <p className="text-xs text-amber-900 font-medium">Trình duyệt chưa hỗ trợ thông báo đẩy nền (Web Push).</p>
          ) : permission === 'denied' ? (
            <p className="text-xs text-red-800 font-medium">
              Thông báo đang bị chặn. Hãy cấp quyền thông báo cho WCA trong Cài đặt của trình duyệt/thiết bị rồi tải lại trang.
            </p>
          ) : !current || permission !== 'granted' ? (
            <>
              <label className="block text-xs font-semibold text-slate-700">
                Tên thiết bị này
                <input
                  className="mt-1 bg-white w-full border border-slate-300 rounded-xl p-2 text-sm"
                  maxLength={48}
                  value={name}
                  onChange={(e) => rename(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="w-full rounded-xl min-h-11 bg-[#163a5f] hover:bg-[#102c48] text-white font-bold text-sm disabled:opacity-50 cursor-pointer"
                disabled={busy || !name.trim()}
                onClick={() => void (swReady && state?.key ? run('register') : enableForegroundNotice())}
              >
                {swReady && state?.key ? 'Bật thông báo đẩy trên máy này' : 'Bật cảnh báo trực tiếp trên máy này'}
              </button>
              {(!swReady || !state?.key) && (
                <p className="text-[11px] text-amber-900">
                  {!swReady
                    ? 'Lưu ý: Web Push nền cần mở từ bản phát hành chính thức (HTTPS có Service Worker hoạt động).'
                    : 'Lưu ý: Máy chủ chưa cấu hình khóa wca_vapid cho Web Push nền.'}
                </p>
              )}
            </>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-900">
                Máy này · {current.enabled ? 'Đang bật thông báo đẩy SOS' : 'Đang tạm tắt'}
              </span>
              {current.enabled && (
                <button type="button" disabled={busy} className={button} onClick={() => void run('test', current.id)}>
                  Gửi thử
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between">
          <strong>Máy đã đăng ký ({state?.devices.length ?? 0})</strong>
          <button type="button" disabled={busy} className={button} onClick={() => void run('list')}>
            Tải lại
          </button>
        </div>
        <p role="status" className="text-xs font-semibold text-sky-900 mt-2 min-h-4">
          {busy ? 'Đang cập nhật…' : message}
        </p>

        {!state?.devices?.length && (
          <p className="text-xs text-slate-500 mt-3">Chưa có thiết bị nào được đăng ký cho tài khoản này.</p>
        )}

        {state?.devices.map((d) => (
          <section key={d.id} className="border-t mt-3 pt-3 border-slate-200 space-y-2">
            <div className="flex items-center gap-2">
              <Smartphone size={16} className="text-[#163a5f] shrink-0" />
              <strong className="break-all text-xs sm:text-sm">
                {d.label}
                {d.current ? ' · Máy này' : ''}
              </strong>
              <span
                className={`ml-auto whitespace-nowrap text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  d.enabled ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {d.enabled ? 'Đang bật' : 'Đã tắt'}
              </span>
            </div>
            {d.attempt && (
              <p className="text-[11px] text-slate-600">
                {new Date(d.attempt).toLocaleString('vi-VN')} ·{' '}
                {d.status && d.status >= 200 && d.status < 300
                  ? 'Dịch vụ đẩy đã tiếp nhận'
                  : 'Gửi lỗi HTTP ' + d.status}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} className={button} onClick={() => void run(d.enabled ? 'off' : 'on', d.id)}>
                {d.enabled ? 'Tắt' : 'Bật'}
              </button>
              <button type="button" disabled={busy || !d.enabled} className={button} onClick={() => void run('test', d.id)}>
                Gửi thử
              </button>
              <button
                type="button"
                disabled={busy}
                className="px-3 text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                onClick={() => {
                  if (window.confirm('Gỡ thiết bị ' + d.label + ' khỏi danh sách nhận tin?')) {
                    void run('remove', d.id);
                  }
                }}
              >
                Gỡ
              </button>
            </div>
          </section>
        ))}
      </dialog>
    </>
  );
}
