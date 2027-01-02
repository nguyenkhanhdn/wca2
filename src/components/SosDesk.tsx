import Dispatch from '../v3/Dispatch';
import { deviceNotice, playSosAlertChime } from '../utils/deviceNotice';
import { PushDevices } from './PushDevices';
import { Phone, BellRing, Volume2, VolumeX, CheckCircle2, AlertTriangle } from 'lucide-react';
import React, {
  useState,
  useEffect,
  useRef,
  useContext,
  createContext,
} from 'react';
import { db } from '../context/wardSync';
import { useApp } from '../context/AppContext';
import { SOS_INCIDENT_META } from '../data/residentialData';
import type { SosIncidentType } from '../types';

const normalizeVnPhone = (raw: string) => {
  const digits = (raw || '').replace(/\D/g, '');
  if (/^84\d{9,10}$/.test(digits)) return '0' + digits.slice(2);
  return digits;
};
const isMissingRpc = (err: { code?: string; message?: string } | null | undefined) =>
  Boolean(err && (err.code === 'PGRST202' || /could not find the function/i.test(err.message || '')));

const names: Record<string, string> = {
  new: 'Chờ tiếp nhận',
  accepted: 'Đã tiếp nhận',
  dispatched: 'Đã điều phối',
  arrived: 'Đã đến nơi',
  done: 'Đã xử lý',
  accept: 'Tiếp nhận',
  dispatch: 'Điều phối',
  arrive: 'Đã đến nơi',
  finish: 'Hoàn thành',
  transfer: 'Điều chuyển',
};
const time = (s: string) =>
  new Date(s).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
const button =
  'rounded-lg bg-gov-navy text-white text-xs px-3 py-2 disabled:opacity-50';
const field = 'rounded-lg border border-slate-300 p-2 max-w-full text-sm';
type Event = {
  op: string;
  actor: string;
  uid: string;
  at: string;
  routed: string;
  note: string;
  team: string;
  ward: string;
  toWard: string;
  toTeam: string;
};
type Case = {
  id: string;
  role: string;
  kind: SosIncidentType;
  leader: boolean;
  revision: number;
  stage: string;
  ward: string;
  team: string;
  created: string;
  routed: string;
  accepted?: string;
  finished?: string;
  history: Event[];
  info: {
    basis?: string;
    lat: number;
    lng: number;
    accuracy: number;
    name: string;
    phone: string;
    location: string;
    note: string;
  };
};
const Context = createContext({
  items: [] as Case[],
  error: '',
  reload: () => {},
  soundOn: true,
  toggleSound: () => {},
});
export function SosProvider({ children }: { children: React.ReactNode }) {
  const [items, set] = useState<Case[]>([]);
  const [error, message] = useState('');
  const [soundOn, setSoundOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem('wca_sos_sound') !== 'off';
    } catch {
      return true;
    }
  });
  const soundRef = useRef(soundOn);
  useEffect(() => {
    soundRef.current = soundOn;
    try {
      localStorage.setItem('wca_sos_sound', soundOn ? 'on' : 'off');
    } catch {}
  }, [soundOn]);
  const refresh = useRef(() => {});
  useEffect(() => {
    let disposed = false,
      busy = false,
      initialized = false,
      seen = new Set<string>();
    async function load() {
      if (!db || busy || disposed) return;
      busy = true;
      try {
        const r = await db
          .rpc('wca_sos_list')
          .abortSignal(AbortSignal.timeout(8000));
        if (disposed) return;
        if (r.error) throw r.error;
        const rows: Case[] = r.data || [];
        set(rows);
        message('');
        const active = rows
          .filter((c) => c.stage === 'new')
          .map((c) => c.id + c.routed);
        if (initialized && active.some((k) => !seen.has(k))) {
          if (soundRef.current) playSosAlertChime();
          void deviceNotice('SOS mới cần tiếp nhận', 'Có ca khẩn cấp mới. Mở mục SOS ngay.', 'wca-sos');
        }
        seen = new Set(active);
        initialized = true;
      } catch {
        if (!disposed) {
          set([]);
          message('Chưa kết nối được trực ban SOS. Đang thử lại…');
        }
      } finally {
        busy = false;
      }
    }
    refresh.current = load;
    void load();
    const channel = db
      ?.channel('wca-sos-inbox')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wca_sos_signal' },
        () => void load(),
      )
      .subscribe();
    const timer = setInterval(load, 5000);
    window.addEventListener('focus', load);
    return () => {
      disposed = true;
      if (channel) void db?.removeChannel(channel);
      clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, []);
  return (
    <Context.Provider
      value={{
        items,
        error,
        reload: () => refresh.current(),
        soundOn,
        toggleSound: () => setSoundOn((v) => !v),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function SosBell() {
  const { items, error } = useContext(Context);
  const { setCurrentScreen, setAdminActiveTab, supportOnly } = useApp();
  const count = items.filter((c) => c.stage === 'new').length;
  if (!supportOnly && !count && !error) return null;
  return (
    <button
      onClick={() => {
        setAdminActiveTab('sos_alerts');
        setCurrentScreen('admin');
      }}
      className="bg-red-700 text-white text-sm rounded-lg px-3 py-2"
      aria-live="polite"
    >
      {error || 'SOS · ' + count + ' chờ nhận'}
    </button>
  );
}

export function SosTracker({
  code,
  setCode,
}: {
  code: string;
  setCode: (s: string) => void;
}) {
  const [text, set] = useState('');
  useEffect(() => {
    const key = code.trim();
    if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key)) {
      set('Nhập đầy đủ mã riêng đã nhận khi gửi SOS.');
      return;
    }
    let disposed = false;
    async function lookup() {
      const r = await db!.rpc('wca_sos_track', { code: key });
      if (disposed) return;
      const c = r.data;
      set(
        r.error
          ? 'Không thể kết nối.'
          : !c
            ? 'Không tìm thấy mã SOS.'
            : names[c.stage] +
              ' · Gửi ' +
              time(c.created) +
              (c.accepted ? ' · Nhận ' + time(c.accepted) : '') +
              (c.crew?' · Đội '+c.crew:'') + (c.finished ? ' · Xong ' + time(c.finished) : ''),
      );
    }
    void lookup();
    const id = setInterval(lookup, 5000);
    return () => {
      disposed = true;
      clearInterval(id);
    };
  }, [code]);
  return (
    <section className="p-5 bg-white rounded-xl space-y-3">
      <h2 className="font-semibold">Theo dõi SOS</h2>
      <input
        className={field + ' w-full'}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Mã tra cứu riêng"
      />
      <p role="status">{text}</p>
    </section>
  );
}

export function Zone() {
  const { selectedWard, currentWardGroups } = useApp();
  const [group, choose] = useState('');
  async function save(ring: unknown) {
    if (
      !currentWardGroups.some((g) => g.id === group) ||
      !window.confirm(
        'Xác nhận cập nhật ranh giới định tuyến SOS cho tổ đã chọn?',
      )
    )
      return;
    const { error } = await db!.rpc('wca_sos_zone', {
      w: selectedWard.id,
      g: group,
      ring,
    });
    alert(error ? 'Không lưu được ranh giới.' : 'Đã cập nhật ranh giới.');
  }
  return (
    <details className="bg-white p-4 rounded-xl space-y-2">
      <summary className="cursor-pointer">
        Thiết lập địa bàn SOS · {selectedWard.name}
      </summary>
      <p>
        Phân công trực phường và tổ trưởng ở mục Phân công nhận thông báo
        phía trên. Chỉ tải ranh giới đã xác minh (GeoJSON Polygon,
        một vòng khép kín, kinh độ trước vĩ độ). Khi chưa rõ tổ cư trú và thiếu ranh giới, cán bộ
        phường xác minh và điều chuyển.
      </p>
      <select
        className={field}
        value={group}
        onChange={(e) => choose(e.target.value)}
      >
        <option value="">Chọn tổ</option>
        {currentWardGroups.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
      <input
        type="file"
        disabled={!group}
        accept=".json,.geojson"
        className="max-w-full"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            const data = JSON.parse(await f.text());
            const poly = data.geometry || data;
            if (
              poly.type !== 'Polygon' ||
              poly.coordinates.length !== 1 ||
              !Array.isArray(poly.coordinates[0])
            )
              throw Error();
            await save(poly.coordinates[0]);
          } catch {
            alert('Tệp GeoJSON không hợp lệ.');
          }
        }}
      />
      <button
        className="text-red-700 underline"
        disabled={!group}
        onClick={() => save(null)}
      >
        Gỡ ranh giới
      </button>
    </details>
  );
}

function Ticket({ c }: { c: Case }) {
  const { wards, residentialGroups } = useApp();
  const { reload } = useContext(Context);
  const [w, ward] = useState(c.ward),
    [g, team] = useState(''),
    [note, write] = useState(''),
    [busy, lock] = useState(false);
  const loc = (a: string, b: string) =>
    (wards.find((x) => x.id === a)?.name || a) +
    ' · ' +
    (residentialGroups.find((x) => x.id === b)?.name || b || 'Phường xác minh');
  async function act(op: string) {
    if (
      op === 'transfer' &&
      !confirm(
        'Chuyển SOS đến ' + loc(w, g) + '? Quyền xem sẽ chuyển theo địa bàn.',
      )
    )
      return;
    lock(true);
    const { error } = await db!.rpc('wca_sos_act', {
      cid: c.id,
      rev: c.revision,
      op,
      note: note.trim(),
      w,
      g: g || null,
    });
    if (error)
      alert(
        'Chưa cập nhật. Kiểm tra phân công trực tại nơi nhận, quyền hạn và trạng thái mới nhất.',
      );
    else write('');
    lock(false);
    reload();
  }
  const p = c.info;
  return (
    <article className="rounded-2xl bg-white p-4 border space-y-2 break-words">
      <div className="flex flex-wrap gap-2 justify-between">
        <strong>
          {SOS_INCIDENT_META[c.kind].label} · {c.id.slice(0, 8)}
        </strong>
        <b className="text-red-700">{names[c.stage]}</b>{c.stage!=='done'&&<Dispatch key={c.revision} c={c} reload={reload}/>}
      </div>
      <p>
        {loc(c.ward, c.team)}{' '}
        {!c.history.some(h=>h.op==='transfer') && (p.basis==='declared'?' · Tổ cư trú do người gửi chọn':p.basis==='gps'?' · Theo GPS sự cố':'')}
        {c.team && !c.leader && ' · Chưa có tổ trưởng trực'}
      </p>
      <p>
        Gửi {time(c.created)} ·{' '}
        {c.accepted
          ? 'Nhận ' + time(c.accepted)
          : 'Chờ ' +
            Math.max(
              0,
              Math.floor((Date.now() - Date.parse(c.routed)) / 60000),
            ) +
            ' phút'}{' '}
        {c.finished && ' · Xong ' + time(c.finished)}
      </p>
      <p className="flex flex-wrap items-center gap-2">
        <span>{p.name || 'Người dân'}</span>
        {p.phone ? (
          <a
            href={`tel:${normalizeVnPhone(p.phone)}`}
            className="inline-flex items-center gap-1 rounded-lg bg-red-50 border border-red-200 text-red-800 font-bold text-xs px-2 py-1 hover:bg-red-100"
          >
            <Phone size={12} />
            {p.phone} · Gọi lại
          </a>
        ) : null}
        {p.note && <span>· {p.note}</span>}
      </p>
      <p>
        {p.location}{' '}
        {Number.isFinite(p.lat) && Number.isFinite(p.lng) ? (
          <a
            className="underline text-sky-800"
            href={
              'https://www.google.com/maps/search/?api=1&query=' +
              p.lat +
              ',' +
              p.lng
            }
            target="_blank"
            rel="noreferrer"
          >
            Mở bản đồ · GPS ±{p.accuracy} m
          </a>
        ) : (
          'Chưa có GPS'
        )}
      </p>
      {c.stage !== 'done' && (
        <div className="space-y-2">
          <input
            className={field + ' w-full'}
            maxLength={1000}
            value={note}
            placeholder="Đội hỗ trợ, dự kiến đến, kết quả hoặc lý do điều chuyển"
            onChange={(e) => write(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {(c.stage === 'new'
              ? ['accept']
              : c.stage === 'accepted'
                ? ['dispatch', 'finish']
                : c.stage === 'dispatched'
                  ? ['arrive', 'finish']
                  : ['finish']
            ).map((op) => (
              <button
                key={op}
                className={button}
                disabled={
                  busy || (['dispatch', 'finish'].includes(op) && !note.trim())
                }
                onClick={() => act(op)}
              >
                {names[op]}
              </button>
            ))}
          </div>
          {c.role === 'ward' && (
            <details>
              <summary className="cursor-pointer text-sky-800">
                Điều chuyển tổ hoặc phường/xã
              </summary>
              <div className="flex flex-wrap gap-2 my-2">
                <select
                  className={field}
                  value={w}
                  onChange={(e) => {
                    ward(e.target.value);
                    team('');
                  }}
                >
                  {wards.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
                <select
                  className={field}
                  value={g}
                  onChange={(e) => team(e.target.value)}
                >
                  <option value="">Trực ban phường/xã</option>
                  {residentialGroups
                    .filter((x) => x.wardId === w && x.isActive !== false)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                </select>
                <button
                  className={button}
                  disabled={
                    busy ||
                    !note.trim() ||
                    (w === c.ward && g === (c.team || ''))
                  }
                  onClick={() => act('transfer')}
                >
                  Chuyển ca
                </button>
              </div>
              Nhập lý do ở trên. Nơi nhận phải có cán bộ được phân công.
            </details>
          )}
        </div>
      )}
      <details>
        <summary className="cursor-pointer">
          Nhật ký ({c.history.length})
        </summary>
        {c.history.map((h, i) => (
          <p key={i}>
            {time(h.at)} · {h.actor} · {names[h.op]}{' '}
            {h.toWard && loc(h.toWard, h.toTeam)} {h.note}
          </p>
        ))}
      </details>
    </article>
  );
}
type PushReadiness = {
  ward_officers: number;
  ward_push_officers: number;
  leaders: number;
  leaders_push: number;
  my_devices: number;
  vapid_ready: boolean;
};

export function SosDesk() {
  const { items, error, reload, soundOn, toggleSound } = useContext(Context);
  const { supportOnly, wards, residentialGroups, selectedWard, setAdminActiveTab } = useApp();
  const [limit, setLimit] = useState(5),
    [filter, setFilter] = useState(''),
    [from, start] = useState(''),
    [to, end] = useState('');
  const [wardReady, setWardReady] = useState<boolean | null>(null);
  const [pushStats, setPushStats] = useState<PushReadiness | null>(null);
  const [dutyPhone, setDutyPhone] = useState('');
  const [activating, setActivating] = useState(false);
  const [setupMsg, setSetupMsg] = useState('');
  const [statsVersion, bumpStats] = useState(0);

  useEffect(() => {
    let active = true;
    setWardReady(null);
    setPushStats(null);
    setSetupMsg('');
    db?.rpc('wca_sos_ready', { w: selectedWard.id }).then(({ data, error: err }) => {
      if (active) setWardReady(err ? null : data === true);
    });
    db?.rpc('wca_sos_push_status', { w: selectedWard.id }).then(({ data, error: err }) => {
      if (active && !err && data) setPushStats(data as PushReadiness);
    });
    db?.auth.getUser().then(({ data }) => {
      if (!active) return;
      const metaPhone =
        data?.user?.phone ||
        (data?.user?.user_metadata as { phone?: string } | undefined)?.phone ||
        '';
      setDutyPhone((prev) => prev || normalizeVnPhone(metaPhone || selectedWard.hotline || ''));
    });
    return () => { active = false; };
  }, [selectedWard.id, selectedWard.hotline, statsVersion]);

  async function activateSelfForWard() {
    if (!db || activating) return;
    const normPhone = normalizeVnPhone(dutyPhone);
    if (!/^\d{9,12}$/.test(normPhone)) {
      setSetupMsg('Vui lòng nhập số điện thoại trực SOS hợp lệ (9–12 chữ số, VD: 0987408555).');
      return;
    }
    setActivating(true);
    setSetupMsg('');
    try {
      const { data: userRes, error: userErr } = await db.auth.getUser();
      const email = userRes?.user?.email?.trim() || null;
      if (userErr || !userRes?.user) {
        setSetupMsg('Không lấy được thông tin tài khoản hiện tại. Vui lòng đăng nhập lại.');
        return;
      }
      if (!window.confirm(`Phân công số điện thoại ${normPhone} làm Cán bộ trực SOS toàn phường cho ${selectedWard.name}?`)) {
        return;
      }
      let assignErr = (
        await db.rpc('wca_support_assign_phone', {
          w: selectedWard.id,
          g: '*',
          role_name: 'ward',
          phone_num: normPhone,
          remove_uid: null,
          account_email: email,
        })
      ).error;

      if (assignErr && isMissingRpc(assignErr) && email) {
        assignErr = (
          await db.rpc('wca_support_assign', {
            w: selectedWard.id,
            g: '*',
            role_name: 'ward',
            account: email,
            remove_uid: null,
          })
        ).error;
      }

      if (assignErr) {
        setSetupMsg(
          assignErr.code === '23505'
            ? 'Tài khoản này đã được phân công trực phường.'
            : `Chưa kích hoạt được (${assignErr.message}). Hãy kiểm tra quyền quản trị và phân công trong mục Tổ dân phố.`
        );
        return;
      }
      setWardReady(true);
      setSetupMsg(`Đã phân công số ${normPhone} trực SOS cho ${selectedWard.name}. Hãy bật thông báo đẩy ngay bên dưới để nhận cảnh báo tức thì.`);
      bumpStats((n) => n + 1);
      reload();
    } finally {
      setActivating(false);
    }
  }
  const rows = items.filter((c) => {
    const d = new Date(Date.parse(c.created) + 25200000)
      .toISOString()
      .slice(0, 10);
    return (!from || d >= from) && (!to || d <= to);
  });
  const waits = rows
    .filter((c) => c.accepted)
    .map((c) => Date.parse(c.accepted!) - Date.parse(c.routed));
  const overdue = rows.filter(
    (c) => !c.accepted && Date.now() - Date.parse(c.routed) > limit * 60000,
  ).length;
  const stats = new Map<string, { name: string; times: number[] }>();
  for (const c of rows)
    for (const h of c.history.filter(
      (e) =>
        e.op === 'accept' &&
        e.ward === c.ward &&
        (c.role === 'ward' || c.team === e.team),
    )) {
      const key = h.uid + h.ward + h.team;
      if (!stats.has(key))
        stats.set(key, {
          name:
            h.actor +
            ' · ' +
            (residentialGroups.find((g) => g.id === h.team)?.name ||
              wards.find((w) => w.id === h.ward)?.name ||
              h.ward),
          times: [],
        });
      stats.get(key)!.times.push(Date.parse(h.at) - Date.parse(h.routed));
    }
  const avg = (a: number[]) =>
    a.length
      ? Math.round(a.reduce((s, n) => s + n, 0) / a.length / 1000) + ' giây'
      : '—';
  return (
    <section className="admin-panel max-w-7xl mx-auto text-sm space-y-3 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-slate-900 text-lg">
          Trực ban SOS · {selectedWard.name}
        </h2>
        <button
          type="button"
          onClick={toggleSound}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
            soundOn
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-slate-100 border-slate-300 text-slate-600'
          }`}
        >
          {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
          Chuông báo SOS: {soundOn ? 'Đang bật' : 'Đã tắt'}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <PushDevices
        variant="card"
        title="Thông báo đẩy khẩn cấp SOS"
        onStatusChange={() => bumpStats((n) => n + 1)}
      />
      {pushStats && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center gap-x-4 gap-y-1.5 ${
            pushStats.ward_push_officers > 0
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-bold">
            {pushStats.ward_push_officers > 0 ? (
              <CheckCircle2 size={14} className="text-emerald-700" />
            ) : (
              <AlertTriangle size={14} className="text-amber-700" />
            )}
            Trực phường bật Push: {pushStats.ward_push_officers}/{pushStats.ward_officers}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <BellRing size={13} />
            Tổ trưởng bật Push: {pushStats.leaders_push}/{pushStats.leaders}
          </span>
          {!pushStats.vapid_ready && (
            <span className="text-red-800 font-semibold">
              Chưa khởi tạo khóa Web Push trên máy chủ (wca_vapid).
            </span>
          )}
        </div>
      )}
      {!supportOnly && wardReady === false && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 space-y-2.5 text-amber-950">
          <p className="font-bold">
            Chưa phân công cán bộ trực SOS cho {selectedWard.name}
          </p>
          <p className="text-xs sm:text-sm">
            Người dân sẽ không thể gửi SOS trực tuyến cho phường này cho đến khi có ít nhất 1 <strong>Cán bộ phường</strong> trực ban (đăng ký bằng số điện thoại để gọi khẩn cấp).
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="tel"
              inputMode="tel"
              value={dutyPhone}
              onChange={(e) => setDutyPhone(e.target.value)}
              placeholder="Số điện thoại trực SOS (VD: 0987408555)"
              className="rounded-xl border border-amber-400 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 w-64 max-w-full"
            />
            <button
              type="button"
              disabled={activating}
              onClick={() => void activateSelfForWard()}
              className="rounded-xl bg-[#163a5f] hover:bg-[#102c48] text-white font-bold text-xs px-4 py-2.5 disabled:opacity-60 cursor-pointer"
            >
              {activating ? 'Đang kích hoạt…' : 'Kích hoạt nhanh: Phân công tôi trực SOS'}
            </button>
            <button
              type="button"
              onClick={() => setAdminActiveTab('groups')}
              className="rounded-xl bg-white border border-amber-400 text-amber-950 font-bold text-xs px-4 py-2.5 cursor-pointer"
            >
              Mở phân công chi tiết (Tổ dân phố)
            </button>
          </div>
          {setupMsg && <p role="status" className="text-xs font-semibold">{setupMsg}</p>}
        </div>
      )}
      {!supportOnly && wardReady === true && setupMsg && (
        <p role="status" className="rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 p-3 text-xs font-semibold">{setupMsg}</p>
      )}
      {!supportOnly && wardReady !== false && <p className="text-slate-600 text-xs">Phân công thêm số điện thoại trực hoặc cập nhật ranh giới SOS tại mục <button type="button" className="underline font-semibold text-sky-900 cursor-pointer" onClick={() => setAdminActiveTab('groups')}>Tổ dân phố</button>.</p>}
      <div className="bg-white p-4 rounded-xl space-y-3">
        <div className="flex gap-3 flex-wrap">
          <label>
            Từ{' '}
            <input
              type="date"
              className={field}
              value={from}
              onChange={(e) => start(e.target.value)}
            />
          </label>
          <label>
            Đến{' '}
            <input
              className={field}
              type="date"
              value={to}
              onChange={(e) => end(e.target.value)}
            />
          </label>
          <label>
            Mốc tham khảo{' '}
            <select
              className={field}
              value={limit}
              onChange={(e) => setLimit(+e.target.value)}
            >
              {[1, 3, 5, 10, 15, 30].map((n) => (
                <option key={n} value={n}>
                  {n} phút
                </option>
              ))}
            </select>
          </label>
        </div>
        <p>
          {rows.length} ca · {rows.length - waits.length} chờ nhận · {overdue}{' '}
          chờ quá mốc · {rows.filter((c) => c.finished).length} hoàn thành
        </p>
        <p>
          Nhận trong {limit} phút:{' '}
          {waits.filter((n) => n <= limit * 60000).length}/
          {waits.length + overdue} · Trung bình từ khi giao gần nhất đến nhận:{' '}
          {avg(waits)}
        </p>
        <details>
          <summary className="cursor-pointer">
            Theo cán bộ và địa bàn · từng lượt tiếp nhận
          </summary>
          {Array.from(stats, ([key, s]) => (
            <p key={key}>
              {s.name} · {s.times.length} lượt · {avg(s.times)} ·{' '}
              {s.times.filter((t) => t <= limit * 60000).length} đúng hạn
            </p>
          ))}
        </details>
        <p className="text-xs text-slate-600">
          Lọc ngày gửi theo giờ Việt Nam. Tỷ lệ tính trên ca đã nhận và ca chờ
          quá mốc. Tối đa 500 ca được phép xem, ưu tiên ca mở.
        </p>
      </div>
      <select
        className={field}
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      >
        <option value="">Tất cả trạng thái</option>
        {['new', 'accepted', 'dispatched', 'arrived', 'done'].map((k) => (
          <option key={k} value={k}>
            {names[k]}
          </option>
        ))}
      </select>
      {!rows.length && (
        <p>Không có ca trong phạm vi được phân công và thời gian đã chọn.</p>
      )}
      {rows
        .filter((c) => !filter || c.stage === filter)
        .map((c) => (
          <Ticket key={c.id + c.routed} c={c} />
        ))}
    </section>
  );
}
