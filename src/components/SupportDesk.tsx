import LabDialog from '../v3/LabDialog'
import Office from '../v3/Office';
import {PushDevices} from './PushDevices';
import {deviceNotice} from '../utils/deviceNotice';
import {SosDesk,SosBell,SosProvider} from './SosDesk';
import React, { useState, useEffect, useRef } from 'react';
import { Bell, ChevronLeft, Check, Send, Phone, BellRing, AlertTriangle } from 'lucide-react';
import { db } from '../context/wardSync';
import { useApp } from '../context/AppContext';
import type { ResidentialGroup } from '../types';

const primary =
  'inline-flex gap-2 items-center justify-center bg-[#163a5f] text-white text-sm font-bold rounded-xl px-4 py-3 disabled:opacity-50 hover:bg-[#102c48]';
const field = 'p-2.5 rounded-xl border border-slate-300 bg-white text-sm min-w-0';
const roles = { leader: 'Tổ trưởng', digital: 'Cán bộ công nghệ số', ward: 'Cán bộ phường' };
type Duty = keyof typeof roles;
type Staff = { member: string; phone?: string; push_count?: number; email?: string; duty: Duty; team: string };
const normalizeVnPhone = (raw: string) => {
  const digits = (raw || '').replace(/\D/g, '');
  if (/^84\d{9,10}$/.test(digits)) return '0' + digits.slice(2);
  return digits;
};
const isMissingRpc = (err: { code?: string; message?: string } | null | undefined) =>
  Boolean(err && (err.code === 'PGRST202' || /could not find the function/i.test(err.message || '')));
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
  const [phone, setPhone] = useState('');
  const [linkAccount, setLinkAccount] = useState('');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingPhone, setEditingPhone] = useState('');
  const [legacyMode, setLegacyMode] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [version, refresh] = useState(0);

  const selectedGroup = groups.find((g) => g.id === team);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!db) return;
      const v2 = await db.rpc('wca_support_staff_v2', { w: ward });
      if (!active) return;
      if (!v2.error) {
        setLegacyMode(false);
        setStaff((v2.data as Staff[]) || []);
        return;
      }
      if (isMissingRpc(v2.error)) {
        const legacy = await db.rpc('wca_support_staff', { w: ward });
        if (!active) return;
        setLegacyMode(true);
        if (legacy.error) setMsg('Không tải được phân công.');
        else {
          setStaff(
            ((legacy.data as Staff[]) || []).map((row) => {
              const prefix = row.email?.split('@')[0] || '';
              const inferredPhone = /^\d{9,12}$/.test(prefix) ? normalizeVnPhone(prefix) : '';
              return { ...row, phone: row.phone || inferredPhone };
            })
          );
        }
      } else {
        setMsg('Không tải được phân công.');
      }
    })();
    return () => {
      active = false;
    };
  }, [ward, version]);

  useEffect(()=>{
    if (!focus) return;
    setTeam(focus.id);
    setDuty('leader');
    const targetGroup = groups.find((g) => g.id === focus.id);
    setPhone(targetGroup?.leaderPhone || '');
    setLinkAccount('');
    setMsg('');
    const panel=document.getElementById('assign-panel') as HTMLDetailsElement | null;
    if (panel) {
      panel.open=true;
      panel.scrollIntoView({block:'center'});
    }
    document.getElementById('support-phone')?.focus();
  },[focus, groups]);

  useEffect(()=>{onRoster(staff.filter(s=>s.duty==='leader').map(s=>s.team),staff.some(s=>s.duty==='ward'))},[staff,onRoster]);

  async function savePhoneEdit(s: Staff) {
    if (!db || busy) return;
    const norm = normalizeVnPhone(editingPhone);
    if (!/^\d{9,12}$/.test(norm)) {
      setMsg('Số điện thoại không hợp lệ (cần 9–12 chữ số).');
      return;
    }
    setBusy(true);
    const { error } = await db.rpc('wca_support_phone_update', {
      w: ward,
      g: s.team,
      target_uid: s.member,
      phone_num: norm,
    });
    setBusy(false);
    if (error) {
      setMsg(
        isMissingRpc(error)
          ? 'Cần chạy migration SQL 202701020001_sos_phone_push.sql trên Supabase để lưu số điện thoại.'
          : 'Không cập nhật được số điện thoại.'
      );
      return;
    }
    setEditingKey(null);
    setEditingPhone('');
    setMsg(`Đã cập nhật số điện thoại ${norm}.`);
    refresh((n) => n + 1);
  }

  async function change(remove?: Staff) {
    if (!db || busy) return;
    const g = remove?.team ?? (duty === 'ward' ? '*' : team);
    const normPhone = normalizeVnPhone(phone);
    if (!remove && !/^\d{9,12}$/.test(normPhone)) {
      setMsg('Vui lòng nhập số điện thoại hợp lệ (9–12 chữ số, VD: 0987408555).');
      document.getElementById('support-phone')?.focus();
      return;
    }
    if(!remove && duty==='leader' && !groups.some(x=>x.id===g && x.leaderName.trim() && x.leaderPhone.trim())){
      setMsg('Cần cập nhật họ tên và điện thoại tổ trưởng trong hồ sơ tổ trước khi phân công.');
      return;
    }
    const label = g === '*' ? 'toàn phường' : groups.find((x) => x.id === g)?.name || g;
    const targetDisplay = remove ? (remove.phone || remove.email || remove.member) : normPhone;
    if (
      !window.confirm(
        remove
          ? 'Gỡ quyền của ' + targetDisplay + ' tại ' + label + '?'
          : 'Cho phép số điện thoại ' + normPhone + (duty==='digital'?' xem và xử lý yêu cầu hỗ trợ tại ':' xem, nhận thông báo đẩy và xử lý yêu cầu hỗ trợ & SOS (gồm vị trí người gửi) tại ') + label + '?',
      )
    )
      return;
    setBusy(true);
    let rpcError: { code?: string; message?: string } | null = null;
    const v2Res = await db.rpc('wca_support_assign_phone', {
      w: ward,
      g,
      role_name: remove?.duty ?? duty,
      phone_num: remove ? (remove.phone || '0000000000') : normPhone,
      remove_uid: remove?.member ?? null,
      account_email: !remove && linkAccount.trim() ? linkAccount.trim() : null,
    });
    rpcError = v2Res.error;

    if (rpcError && isMissingRpc(rpcError)) {
      setLegacyMode(true);
      if (remove) {
        const leg = await db.rpc('wca_support_assign', {
          w: ward, g, role_name: remove.duty, account: remove.email || '', remove_uid: remove.member,
        });
        rpcError = leg.error;
      } else {
        const fallbackAccount = linkAccount.trim();
        if (!fallbackAccount) {
          setBusy(false);
          setMsg('Máy chủ Supabase chưa chạy migration phân công theo số điện thoại (202701020001_sos_phone_push.sql). Bạn có thể chạy migration trong SQL Editor, hoặc tạm mở "Tài khoản liên kết" bên dưới để nhập tài khoản đăng nhập.');
          return;
        }
        const leg = await db.rpc('wca_support_assign', {
          w: ward, g, role_name: duty, account: fallbackAccount, remove_uid: null,
        });
        rpcError = leg.error;
      }
    }

    setBusy(false);
    if (rpcError) {
      if (rpcError.code === '23505') {
        return setMsg('Cán bộ đã được phân công hoặc tổ đã có tổ trưởng. Hãy gỡ phân công cũ trước.');
      }
      if (rpcError.code === 'P0002' || /phone_not_found/i.test(rpcError.message || '')) {
        return setMsg(`Chưa tìm thấy tài khoản cán bộ gắn với số ${normPhone}. Hãy mở "Tài khoản liên kết" bên dưới để chỉ định tài khoản đăng nhập của cán bộ này.`);
      }
      return setMsg('Không lưu được phân công. Kiểm tra số điện thoại, tài khoản cán bộ đã xác nhận và tổ đã chọn.');
    }
    setPhone('');
    setLinkAccount('');
    setMsg(remove ? 'Đã gỡ quyền.' : `Đã phân công số ${normPhone} nhận hỗ trợ${duty !== 'digital' ? ' & SOS' : ''}. Nhắc cán bộ bật Thông báo đẩy trên điện thoại.`);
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
    <details id="assign-panel" className="rounded-2xl p-4 border bg-white border-slate-200 text-sm space-y-3">
      <summary className="font-bold cursor-pointer">
        Phân công nhận SOS &amp; thông báo · {gaps.length} tổ chưa đủ · {staff.filter(x=>x.duty==='ward').length} trực phường
      </summary>
      <p className="text-slate-600 text-xs sm:text-sm">
        Phân công khẩn cấp dùng <strong>số điện thoại</strong> cán bộ để liên hệ gọi ngay khi có sự cố SOS. Mỗi tổ có một tổ trưởng và có thể có nhiều cán bộ công nghệ số. Chỉ tổ trưởng và cán bộ phường được phân công nhận SOS.
      </p>
      {legacyMode && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs text-amber-950 flex items-start gap-2">
          <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-700" />
          <span>
            Máy chủ chưa cập nhật bản SQL mới (<code>202701020001_sos_phone_push.sql</code>) nên tạm chưa hiện trạng thái bật thông báo đẩy từng cán bộ và chưa tra cứu trực tiếp theo số điện thoại. Sau khi chạy file SQL trong Supabase SQL Editor, toàn bộ tính năng SĐT &amp; thống kê push sẽ tự động kích hoạt.
          </span>
        </div>
      )}
      <PushDevices variant="card" title="Bật thông báo đẩy SOS trên thiết bị này" />
      <div className="max-h-60 overflow-y-auto">
      {gaps.map((g) => {
        const groupInfo = groups.find((x) => x.id === g.id);
        return (
        <div key={g.id} className="flex flex-wrap items-center gap-2 py-2 border-b border-slate-100">
          <strong>{g.name}</strong>
          {g.missing.map((d) => (
            <button
              type="button"
              key={d}
              className="rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold p-2 cursor-pointer"
              onClick={() => {
                setTeam(g.id);
                setDuty(d);
                setPhone(d === 'leader' ? (groupInfo?.leaderPhone || '') : (groupInfo?.digitalTeamPhone || ''));
                setLinkAccount('');
                setMsg('');
                document.getElementById('support-phone')?.focus();
              }}
            >
              + Gán {roles[d]}
            </button>
          ))}
        </div>
      );})}
      </div>
      <form
        className="space-y-2.5 my-3"
        onSubmit={(e) => {
          e.preventDefault();
          void change();
        }}
      >
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Vai trò"
            className={field}
            value={duty}
            onChange={(e) => {
              const nextDuty = e.target.value as Duty;
              setDuty(nextDuty);
              if (!phone.trim() && selectedGroup) {
                if (nextDuty === 'leader') setPhone(selectedGroup.leaderPhone || '');
                if (nextDuty === 'digital') setPhone(selectedGroup.digitalTeamPhone || '');
              }
            }}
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
              onChange={(e) => {
                setTeam(e.target.value);
                const grp = groups.find((x) => x.id === e.target.value);
                if (grp) {
                  setPhone(duty === 'leader' ? (grp.leaderPhone || '') : (grp.digitalTeamPhone || ''));
                }
              }}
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
            id="support-phone"
            type="tel"
            inputMode="tel"
            required
            placeholder="Số điện thoại cán bộ (VD: 0987408555)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <button disabled={busy} className={primary + ' cursor-pointer'}>
            Phân công
          </button>
        </div>
        <details className="text-xs text-slate-600" open={legacyMode || undefined}>
          <summary className="cursor-pointer font-medium text-sky-900">
            Tài khoản liên kết (chỉ nhập nếu SĐT chưa gắn trong tài khoản cán bộ)
          </summary>
          <input
            className={field + ' w-full mt-2'}
            type="text"
            placeholder="Tên đăng nhập hoặc email tài khoản Supabase Auth (tuỳ chọn)"
            value={linkAccount}
            onChange={(e) => setLinkAccount(e.target.value)}
          />
        </details>
      </form>
      {duty!=='ward' && (
        <p className="text-xs text-slate-600">
          Liên hệ trong hồ sơ tổ: <strong>{selectedGroup?.leaderName || 'Chưa xác minh'}</strong> ·{' '}
          {selectedGroup?.leaderPhone ? (
            <a href={`tel:${normalizeVnPhone(selectedGroup.leaderPhone)}`} className="underline text-[#163a5f] font-semibold">
              {selectedGroup.leaderPhone}
            </a>
          ) : 'Chưa có số'}
        </p>
      )}
      {msg && <p role="status" className="text-xs font-semibold text-sky-950 bg-sky-50 border border-sky-200 rounded-xl p-2.5">{msg}</p>}
      <div className="divide-y divide-slate-200 border-t border-slate-200">
      {staff.map((s) => {
        const key = s.member + ':' + s.team;
        const phoneVal = s.phone ? normalizeVnPhone(s.phone) : '';
        const pushCount = typeof s.push_count === 'number' ? s.push_count : null;
        return (
        <div
          key={key}
          className="flex flex-wrap items-center justify-between py-2.5 gap-2"
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-medium text-slate-800">
              {s.team === '*' ? 'Toàn phường' : groups.find((g) => g.id === s.team)?.name || s.team} ·{' '}
              <span className="text-slate-600">{roles[s.duty]}</span>
            </span>
            {editingKey === key ? (
              <span className="inline-flex items-center gap-1.5">
                <input
                  type="tel"
                  className="p-1.5 rounded-lg border border-slate-300 text-xs w-36"
                  value={editingPhone}
                  onChange={(e) => setEditingPhone(e.target.value)}
                  placeholder="09xxxxxxxx"
                />
                <button type="button" disabled={busy} onClick={() => void savePhoneEdit(s)} className="rounded-lg bg-[#163a5f] text-white text-xs font-bold px-2.5 py-1.5 cursor-pointer">
                  Lưu
                </button>
                <button type="button" onClick={() => setEditingKey(null)} className="text-xs text-slate-500 px-1 cursor-pointer">
                  Hủy
                </button>
              </span>
            ) : phoneVal ? (
              <a
                href={`tel:${phoneVal}`}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-xs px-2 py-1"
              >
                <Phone size={12} />
                {phoneVal}
              </a>
            ) : (
              <span className="text-xs text-amber-800 italic">Chưa có SĐT</span>
            )}
            {pushCount !== null && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  pushCount > 0 ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
                }`}
              >
                <BellRing size={11} />
                {pushCount > 0 ? `Push: ${pushCount} máy` : 'Chưa bật Push'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs">
            {!legacyMode && editingKey !== key && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setEditingKey(key);
                  setEditingPhone(phoneVal);
                }}
                className="text-sky-800 font-semibold hover:underline cursor-pointer"
              >
                {phoneVal ? 'Sửa SĐT' : '+ Thêm SĐT'}
              </button>
            )}
            <button type="button" disabled={busy} onClick={() => change(s)} className="text-red-700 font-semibold underline cursor-pointer">
              Gỡ quyền
            </button>
          </div>
        </div>
      );})}
      </div>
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
          void deviceNotice('WCA2 · Hỗ trợ tổ dân phố', text, 'wca-support');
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
      <button onClick={show} className={primary + ' fixed bottom-24 sm:bottom-4 left-4 z-40 shadow-lg'}>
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
        <button className="rounded-xl bg-[#163a5f] text-white px-3 py-2" onClick={()=>setAdminActiveTab('office')}>WCA 3.0.1 · Dân cư</button><LabDialog/><PushDevices/>
        {open && !supportOnly && (
          <button onClick={() => setAdminActiveTab('reports')} className="inline-flex items-center">
            <ChevronLeft size={16} />
            Về quản trị
          </button>
        )}
        {open && <button onClick={logoutAdmin}>Đăng xuất</button>}
      </div>
      {adminActiveTab==='office'?<Office key={selectedWard.id}/>:supportOnly && adminActiveTab==='sos_alerts' ? <SosDesk/> : !open ? (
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
