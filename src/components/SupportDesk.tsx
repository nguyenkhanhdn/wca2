import {SosDesk,SosBell,SosProvider} from './SosDesk';
import React, { useState, useEffect, useRef } from 'react';
import { Bell, ChevronLeft, Check, Send } from 'lucide-react';
import { db } from '../context/wardSync';
import { useApp } from '../context/AppContext';
import type { ResidentialGroup } from '../types';

const primary =
  'inline-flex gap-2 items-center justify-center bg-[#163a5f] text-white text-sm font-bold rounded-xl px-4 py-3 disabled:opacity-50 hover:bg-[#102c48]';
const field = 'p-2.5 rounded-xl border border-slate-300 bg-white text-sm min-w-0';
const roles = { leader: 'Tổ trưởng', digital: 'Cán bộ công nghệ số', ward: 'Cán bộ phường' };
type Duty = keyof typeof roles;
type Staff = { member: string; email: string; duty: Duty; team: string };
const stages = { new: 'Chờ tiếp nhận', working: 'Đang hỗ trợ', done: 'Đã hoàn thành' };
type Ticket = {
  id: string;
  ward: string;
  team: string;
  contact: string;
  details: string;
  created: string;
  unread: boolean;
  stage: keyof typeof stages;
  result: string;
  history: { role: Duty; at: string; stage: keyof typeof stages; note: string }[];
};
const time = (date: string) => new Date(date).toLocaleString('vi-VN');

export function SupportSend({
  group,
  contact,
  body,
  clear,
}: {
  group: ResidentialGroup;
  contact: string;
  body: string;
  clear: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');
  const last = useRef({ input: '', id: '' });
  async function send() {
    if (!db || busy) return;
    setError('');
    if (!/^\d{9,12}$/.test(contact.replace(/\D/g, '')))
      return setError('Bác vui lòng nhập số điện thoại để cán bộ liên hệ lại.');
    if (contact.length > 160 || body.length > 4000)
      return setError('Bác vui lòng rút ngắn thông tin liên hệ hoặc ghi chú.');
    const input = JSON.stringify([group.id, contact, body]);
    if (input !== last.current.input) last.current = { input, id: crypto.randomUUID() };
    setBusy(true);
    try {
      const { data, error } = await db.rpc('wca_support_send', {
        w: group.wardId,
        g: group.id,
        contact_info: contact,
        body,
        request_key: last.current.id,
      });
      if (error || !data) throw new Error();
      setReceipt(data);
      clear();
      last.current = { input: '', id: '' };
    } catch {
      setError('Chưa xác nhận được yêu cầu. Bác hãy kiểm tra kết nối và thử lại hoặc gọi trực tiếp.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 space-y-2">
      {receipt ? (
        <div role="status" className="text-sm text-emerald-900">
          <strong>Đã gửi tới {group.name}</strong>
          <p className="break-all">Mã yêu cầu · {receipt}</p>
          <button className="underline mt-2" onClick={() => setReceipt('')}>
            Gửi yêu cầu khác
          </button>
        </div>
      ) : (
        <>
          <p className="text-sm font-semibold text-[#163a5f]">{group.name}</p>
          <p className="text-xs text-slate-700">
            Yêu cầu được chuyển đến tổ đã chọn và phường. Tổ trưởng và cán bộ công nghệ số được phân công sẽ
            nhận thông báo. Không nhập mật khẩu hoặc mã OTP.
          </p>
          <button
            type="button"
            disabled={busy || group.isActive === false}
            onClick={send}
            className={primary + ' w-full'}
          >
            <Send size={17} />
            {busy ? 'Đang gửi…' : 'Gửi yêu cầu trực tiếp lên hệ thống'}
          </button>
          {error && (
            <p role="alert" className="text-sm text-red-800">
              {error}
            </p>
          )}
        </>
      )}
    </div>
  );
}

export function Assign({ ward, groups, focus, onRoster }: { ward: string; groups: ResidentialGroup[]; focus:{id:string}|null; onRoster:(leaders:string[],wardReady:boolean)=>void }) {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [team, setTeam] = useState(groups[0]?.id || '');
  useEffect(()=>{if(!groups.some(g=>g.id===team))setTeam(groups[0]?.id||'')},[groups,team]);
  const [duty, setDuty] = useState<Duty>('leader');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [version, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    db?.rpc('wca_support_staff', { w: ward }).then(({ data, error }) => {
      if (!active) return;
      if (error) setMsg('Không tải được phân công.');
      else setStaff(data);
    });
    return () => {
      active = false;
    };
  }, [ward, version]);
  useEffect(()=>{
    if (!focus) return;
    setTeam(focus.id);
    setDuty('leader');
    setEmail('');
    setMsg('');
    const panel=document.getElementById('assign-panel') as HTMLDetailsElement;
    panel.open=true;
    panel.scrollIntoView({block:'center'});
    document.getElementById('support-email')?.focus();
  },[focus]);
  useEffect(()=>{onRoster(staff.filter(s=>s.duty==='leader').map(s=>s.team),staff.some(s=>s.duty==='ward'))},[staff,onRoster]);
  async function change(remove?: Staff) {
    if (!db || busy) return;
    const g = remove?.team ?? (duty === 'ward' ? '*' : team);
    if(!remove && duty==='leader' && !groups.some(x=>x.id===g && x.leaderName.trim() && x.leaderPhone.trim())){
      setMsg('Cần cập nhật họ tên và điện thoại tổ trưởng trong hồ sơ tổ trước khi phân công.');
      return;
    }
    const label = g === '*' ? 'toàn phường' : groups.find((x) => x.id === g)?.name || g;
    if (
      !window.confirm(
        remove
          ? 'Gỡ quyền của ' + remove.email + ' tại ' + label + '?'
          : 'Cho phép ' + email + (duty==='digital'?' xem và xử lý yêu cầu hỗ trợ tại ':' xem và xử lý yêu cầu hỗ trợ và SOS, gồm vị trí người gửi tại ') + label + '?',
      )
    )
      return;
    setBusy(true);
    const { error } = await db.rpc('wca_support_assign', {
      w: ward,
      g,
      role_name: remove?.duty ?? duty,
      account: email.trim(),
      remove_uid: remove?.member ?? null,
    });
    setBusy(false);
    if (error)
      return setMsg(
        error.code === '23505'
          ? 'Tài khoản đã được gán hoặc tổ đã có tổ trưởng. Hãy gỡ phân công cũ trước.'
          : 'Không lưu được. Kiểm tra email đã xác nhận trong Supabase Auth và tổ đã chọn.',
      );
    setEmail('');
    setMsg(remove ? 'Đã gỡ quyền.' : 'Đã lưu phân công.');
    refresh((n) => n + 1);
  }
  const gaps = groups
    .filter((g) => g.isActive !== false)
    .map((g) => ({
      name: g.name,
      id: g.id,
      missing: (['leader', 'digital'] as Duty[]).filter(
        (d) => !staff.some((s) => s.team === g.id && s.duty === d),
      ),
    }))
    .filter((g) => g.missing.length);
  return (
    <details id="assign-panel" className="rounded-2xl p-4 border bg-white border-slate-200 text-sm">
      <summary className="font-bold cursor-pointer">
        Phân công nhận thông báo · {gaps.length} tổ chưa đủ người nhận hỗ trợ · {staff.filter(x=>x.duty==='ward').length} cán bộ trực phường
      </summary>
      <p className="my-3 text-slate-600">
        Dùng email đã xác nhận trong Supabase Auth. Mỗi tổ có một tổ trưởng và có thể có nhiều cán bộ công
        nghệ số. Chỉ tổ trưởng và cán bộ phường được phân công nhận SOS. Cần ít nhất một cán bộ trực phường để tiếp nhận.
      </p>
      <div className="max-h-60 overflow-y-auto">
      {gaps.map((g) => (
        <div key={g.id} className="flex flex-wrap items-center gap-2 py-2 border-b border-slate-100">
          <strong>{g.name}</strong>
          {g.missing.map((d) => (
            <button
              type="button"
              key={d}
              className="rounded-lg bg-amber-50 text-amber-900 text-xs font-bold p-2"
              onClick={() => {
                setTeam(g.id);
                setDuty(d);
                setEmail('');
                setMsg('');
                document.getElementById('support-email')?.focus();
              }}
            >
              + Gán {roles[d]}
            </button>
          ))}
        </div>
      ))}
      </div>
      <form
        className="flex flex-wrap gap-2 my-4"
        onSubmit={(e) => {
          e.preventDefault();
          void change();
        }}
      >
        <select
          aria-label="Vai trò"
          className={field}
          value={duty}
          onChange={(e) => setDuty(e.target.value as Duty)}
        >
          {Object.entries(roles).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        {duty !== 'ward' && (
          <select
            aria-label="Tổ phụ trách"
            required
            className={field}
            value={team}
            onChange={(e) => setTeam(e.target.value)}
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        )}
        <input
          className={field + ' grow'}
          id="support-email"
          type="email"
          required
          placeholder="Email cán bộ"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button disabled={busy} className={primary}>
          Phân công
        </button>
      </form>
      {duty!=='ward' && <p className="text-xs">Liên hệ trong hồ sơ tổ: {groups.find(g=>g.id===team)?.leaderName || 'Chưa xác minh'} · {groups.find(g=>g.id===team)?.leaderPhone || 'Chưa có số'}</p>}
      <p role="status">{msg}</p>
      {staff.map((s) => (
        <div
          key={s.member + s.team}
          className="flex flex-wrap justify-between py-2 border-t border-slate-200 gap-2"
        >
          <span>
            {s.team === '*' ? 'Toàn phường' : groups.find((g) => g.id === s.team)?.name || s.team} ·{' '}
            {roles[s.duty]} · {s.email}
          </span>
          <button disabled={busy} onClick={() => change(s)} className="text-red-700 underline">
            Gỡ quyền
          </button>
        </div>
      ))}
    </details>
  );
}

function Case({
  item,
  team,
  reload,
  simulate,
}: {
  item: Ticket;
  team: string;
  reload: () => void;
  simulate?: (action: 'read' | 'working' | 'done', note: string) => void;
}) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function act(action: 'read' | 'working' | 'done') {
    if (simulate) {
      simulate(action, note);
      setNote('');
      return;
    }
    if (!db || busy) return;
    setBusy(true);
    const result = await db.rpc('wca_support_act', { code: item.id, action, note: note.trim() });
    setBusy(false);
    setError(result.error ? 'Không cập nhật được. Kiểm tra trạng thái hiện tại và quyền xử lý.' : '');
    if (!result.error) setNote('');
    reload();
  }
  return (
    <article className="bg-white p-5 border border-slate-200 rounded-2xl space-y-3 text-sm break-words">
      <header className="flex gap-2 justify-between flex-wrap">
        <strong>
          {team} · {time(item.created)}
        </strong>
        <span className="font-semibold text-sky-900">
          {item.unread ? '● Chưa đọc · ' : ''}
          {stages[item.stage]}
        </span>
      </header>
      <p className="text-xs text-slate-500 break-all">{item.id}</p>
      <p className="whitespace-pre-line">{item.details}</p>
      <p>
        Liên hệ ·{' '}
        {simulate ? (
          item.contact
        ) : (
          <a
            className="text-sky-800 font-bold underline"
            href={'tel:' + item.contact.replace(/[^+0-9]/g, '')}
          >
            {item.contact}
          </a>
        )}
      </p>
      {item.history.map((h) => (
        <p key={h.stage} className="bg-emerald-50 text-emerald-950 p-3 rounded-xl">
          {time(h.at)} · {roles[h.role]} · {stages[h.stage]} {h.note && '— ' + h.note}
        </p>
      ))}
      {item.stage === 'working' && (
        <textarea
          className={field + ' w-full'}
          maxLength={1500}
          placeholder="Nhập kết quả hỗ trợ để hoàn thành"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        {item.stage !== 'done' && (
          <button
            className={primary}
            disabled={busy || (item.stage === 'working' && !note.trim())}
            onClick={() => act(item.stage === 'new' ? 'working' : 'done')}
          >
            <Check size={16} />
            {item.stage === 'new' ? 'Tiếp nhận' : 'Hoàn thành'}
          </button>
        )}
        {item.unread && (
          <button className="text-sky-900 underline" disabled={busy} onClick={() => act('read')}>
            Đánh dấu đã đọc
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </article>
  );
}

export function SupportDesk({children}:{children:React.ReactNode}){
 return <SosProvider><Desk>{children}</Desk></SosProvider>
}
function Desk({ children }: { children: React.ReactNode }) {
  const {
    supportOnly,
    currentScreen,
    setCurrentScreen,
    selectedWard,
    wards,
    residentialGroups,
    adminActiveTab,
    setAdminActiveTab,
    logoutAdmin,
  } = useApp();
  const [items, setItems] = useState<Ticket[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState('');
  const [ward, setWard] = useState(supportOnly ? '' : selectedWard.id);
  const [team, setTeam] = useState('');
  const [filter, setFilter] = useState('');
  const [demo, setDemo] = useState(false);
  const [permission, setPermission] = useState(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  );
  const refresh = useRef(() => {});
  const open = supportOnly || adminActiveTab === 'support';
  useEffect(() => {
    const client = db;
    if (!client) return;
    let disposed = false,
      running = false,
      again = false,
      live = false,
      failed = false,
      previous: Set<string> | undefined;
    async function sync() {
      if (disposed || !client) return;
      if (running) {
        again = true;
        return;
      }
      running = true;
      try {
        const next: Ticket[] = [];
        for (let start = 0; ; start += 100) {
          const { data, error } = await client.rpc('wca_support_list', { page_start: start });
          if (error) throw error;
          next.push(...data);
          if (data.length < 100) break;
        }
        if (disposed) return;
        const added = next.filter((t) => previous && !previous.has(t.id) && t.unread);
        previous = new Set(next.map((t) => t.id));
        setItems(next);
        setError('');
        failed = false;
        if (added.length) {
          const text = 'Có ' + added.length + ' yêu cầu hỗ trợ mới';
          setAlert(text);
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              const n = new Notification('WCA2 · Hỗ trợ tổ dân phố', { body: text, tag: 'wca-support' });
              n.onclick = () => {
                window.focus();
                n.close();
              };
            } catch {
              /* In-app alert remains visible. */
            }
          }
        }
      } catch {
        if (!disposed) {
          failed = true;
          setItems([]);
          setError('Không tải được yêu cầu. Đang thử kết nối lại…');
        }
      } finally {
        running = false;
        if (!disposed) setLoading(false);
        if (again && !disposed) {
          again = false;
          void sync();
        }
      }
    }
    refresh.current = sync;
    const channel = client
      .channel('support-' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wca_support_events' }, sync)
      .subscribe((s) => {
        live = s === 'SUBSCRIBED';
        void sync();
      });
    void sync();
    let ticks = 0;
    const timer = setInterval(() => {
      if (!live || failed || ++ticks >= 6) {
        ticks = 0;
        void sync();
      }
    }, 5000);
    window.addEventListener('focus', sync);
    return () => {
      disposed = true;
      clearInterval(timer);
      window.removeEventListener('focus', sync);
      void client.removeChannel(channel);
    };
  }, []);
  const unread = items.filter((t) => t.unread).length;
  const groups = residentialGroups.filter((g) => g.wardId === ward);
  const scoped = items.filter((t) => (!ward || t.ward === ward) && (!team || t.team === team));
  const visible = scoped.filter((t) => !filter || (filter === 'unread' ? t.unread : t.stage === filter));
  function show() {
    setAlert('');
    setFilter('');
    setWard(supportOnly || items.some((t) => t.unread && t.ward !== selectedWard.id) ? '' : selectedWard.id);
    setTeam('');
    setDemo(false);
    setAdminActiveTab('support');
    setCurrentScreen('admin');
  }
  if (currentScreen !== 'admin')
    return unread > 0 ? (
      <button onClick={show} className={primary + ' fixed bottom-4 left-4 z-40 shadow-lg'}>
        <Bell size={16} />
        {unread} yêu cầu chưa đọc
      </button>
    ) : null;
  return (
    <>
      <div className="bg-white border-b border-slate-200 flex flex-wrap gap-3 items-center justify-between px-5 py-2 text-sm">
        <SosBell/>
        <button onClick={show} className="flex items-center gap-2 font-bold text-sky-900">
          <Bell size={18} />
          Yêu cầu hỗ trợ TDP{' '}
          <span className="rounded-full bg-red-700 text-white px-2">{unread} chưa đọc</span>
        </button>
        <div role="status" className="text-amber-900">
          {error || alert}
        </div>
        {permission === 'default' && (
          <button
            className="underline"
            onClick={async () => setPermission(await Notification.requestPermission())}
          >
            Bật thông báo trình duyệt
          </button>
        )}
        {permission === 'denied' && <span>Trình duyệt đang chặn thông báo</span>}
        {open && !supportOnly && (
          <button onClick={() => setAdminActiveTab('reports')} className="inline-flex items-center">
            <ChevronLeft size={16} />
            Về quản trị
          </button>
        )}
        {open && <button onClick={logoutAdmin}>Đăng xuất</button>}
      </div>
      {supportOnly && adminActiveTab==='sos_alerts' ? <SosDesk/> : !open ? (
        children
      ) : (
        <section className="max-w-6xl mx-auto p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl font-bold">Theo dõi hỗ trợ tổ dân phố</h1>
            {!supportOnly && (
              <button className={field} onClick={() => setDemo(!demo)}>
                {demo ? 'Trở lại yêu cầu thật' : 'Thử với dữ liệu demo'}
              </button>
            )}
          </div>
          {demo && !supportOnly ? (
            <Demo groups={residentialGroups} />
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Phường"
                  value={ward}
                  onChange={(e) => {
                    setWard(e.target.value);
                    setTeam('');
                  }}
                  className={field}
                >
                  <option value="">Tất cả phường được phép</option>
                  {wards.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Lọc tổ"
                  className={field}
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                >
                  <option value="">Tất cả tổ</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Trạng thái"
                  className={field}
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="">Mọi trạng thái</option>
                  <option value="unread">Chưa đọc</option>
                  {Object.entries(stages).map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              {!supportOnly && <button className={field} onClick={()=>setAdminActiveTab('groups')}>Phân công trong Tổ dân phố</button>}
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(stages).map(([v, label]) => (
                  <div key={v} className="p-3 rounded-xl bg-white text-sm">
                    {label}
                    <strong className="block text-xl">{scoped.filter((t) => t.stage === v).length}</strong>
                  </div>
                ))}
              </div>
              {loading ? 'Đang tải…' : !error && !visible.length && <p>Chưa có yêu cầu phù hợp.</p>}
              {visible.map((t) => (
                <Case
                  item={t}
                  key={t.id}
                  reload={() => refresh.current()}
                  team={
                    (wards.find((w) => w.id === t.ward)?.name || t.ward) +
                    ' · ' +
                    (residentialGroups.find((g) => g.id === t.team)?.name || t.team)
                  }
                />
              ))}
            </>
          )}
        </section>
      )}
    </>
  );
}

function Demo({ groups }: { groups: ResidentialGroup[] }) {
  const [team, setTeam] = useState(groups[0]?.id || '');
  useEffect(()=>{if(!groups.some(g=>g.id===team))setTeam(groups[0]?.id||'')},[groups,team]);
  const [duty, setDuty] = useState<Duty>('ward');
  const [notice, setNotice] = useState('');
  const [tickets, setTickets] = useState<Ticket[]>(() =>
    groups.flatMap((g) =>
      (['new', 'working', 'done'] as const).map((stage, i) => {
        const created = new Date(Date.now() - 3600000 * (1 + i)).toISOString();
        const result = i === 2 ? 'Đã hướng dẫn nộp hồ sơ tại nhà văn hóa.' : '';
        const history: Ticket['history'] = [];
        if (i > 0) history.push({ role: 'leader', stage: 'working', at: created, note: '' });
        if (i === 2) history.push({ role: 'digital', stage: 'done', at: created, note: result });
        return {
          id: 'DEMO-' + g.id + '-' + i,
          ward: g.wardId,
          team: g.id,
          contact: 'Công dân mẫu ' + (i + 1),
          details: [
            'Cần hỗ trợ sử dụng VNeID',
            'Nhờ kiểm tra giấy tờ trước khi nộp',
            'Nhờ hướng dẫn nộp hồ sơ trực tuyến',
          ][i],
          created,
          unread: i === 0,
          stage,
          result,
          history,
        };
      }),
    ),
  );
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const target = groups.find((g) => g.id === team);
  const list = tickets
    .filter((t) => (duty === 'ward' ? t.ward === target?.wardId : t.team === team))
    .map((t) => ({ ...t, unread: t.unread && !seen.has(t.id + duty) }));
  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-amber-100 p-3 text-sm">
        Mô phỏng riêng trên máy này. Thay đổi được xóa khi thoát demo. Để dùng tài khoản thật, trở lại danh
        sách và chọn phường → Phân công nhận thông báo.
      </p>
      <div className="flex flex-wrap gap-2">
        <select
          className={field}
          aria-label="Tổ demo"
          value={team}
          onChange={(e) => {
            setTeam(e.target.value);
            setNotice('');
          }}
        >
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <select
          className={field}
          aria-label="Vai trò demo"
          value={duty}
          onChange={(e) => setDuty(e.target.value as Duty)}
        >
          <option value="ward">Phường · Minh An</option>
          <option value="leader">Tổ trưởng · Hoàng Nam</option>
          <option value="digital">Công nghệ số · Thanh Hà</option>
        </select>
        <button
          className={primary}
          onClick={() => {
            const sample = tickets.find((t) => t.id === 'DEMO-' + team + '-0');
            if (!sample) return;
            setTickets([
              {
                ...sample,
                id: 'DEMO-' + Date.now(),
                stage: 'new',
                unread: true,
                created: new Date().toISOString(),
                history: [],
                result: '',
              },
              ...tickets,
            ]);
            setNotice('Có yêu cầu mẫu mới tại ' + target?.name);
          }}
        >
          Gửi thử tới tổ đã chọn
        </button>
      </div>
      <p role="status" className="text-sky-900 font-bold">
        {notice} · {list.length} yêu cầu mẫu · {list.filter((t) => t.unread).length} chưa đọc
      </p>
      {list.map((t) => (
        <Case
          key={t.id}
          item={t}
          team={groups.find((g) => g.id === t.team)?.name || t.team}
          reload={() => {}}
          simulate={(action, note) => {
            setSeen(old => new Set([...old,t.id+duty]));
            const stage = action === 'read' ? t.stage : action;
            setTickets((old) =>
              old.map((row) =>
                row.id !== t.id
                  ? row
                  : {
                      ...row,
                      stage,
                      result: note,
                      history:
                        action === 'read'
                          ? row.history
                          : [...row.history, { role: duty, stage, at: new Date().toISOString(), note }],
                    },
              ),
            );
          }}
        />
      ))}
    </div>
  );
}
