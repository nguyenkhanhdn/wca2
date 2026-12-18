import React, { useState, useRef } from 'react';
import { BellRing, Send, Trash2, ChevronLeft, ChevronRight, Power, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UrgentNoticeSeverity, UrgentNotification } from '../types';

const PAGE_SIZE = 10;

function formatLogTime(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return iso;
  }
}

export const AdminSosAndAlertsManager: React.FC = () => {
  const {
    selectedWard,
    currentWardGroups,

    currentWardUrgentNotifications,
    addUrgentNotification,
    toggleUrgentNotification,
    deleteUrgentNotification
  } = useApp();

  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(1);
  const ordered = [...currentWardUrgentNotifications].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
  const pages = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const visible = ordered.slice(start, start + PAGE_SIZE);

  const [noticeGroupId, setNoticeGroupId] = useState<string>('all');
  const [noticeSeverity, setNoticeSeverity] = useState<UrgentNoticeSeverity>('khan_cap');
  const [noticeSender, setNoticeSender] = useState<string>(
    currentWardGroups[0]
      ? `${currentWardGroups[0].leaderRole || 'Tổ trưởng'} ${currentWardGroups[0].leaderName}`
      : `UBND ${selectedWard.name}`
  );
  const [noticeTitle, setNoticeTitle] = useState<string>('');
  const [noticeMessage, setNoticeMessage] = useState<string>('');
  const [noticeInstruction, setNoticeInstruction] = useState<string>('');
  const [broadcastFeedback, setBroadcastFeedback] = useState<string | null>(null);

  const handleBroadcastNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeMessage.trim()) return;
    const matchedGroup =
      noticeGroupId === 'all' ? undefined : currentWardGroups.find((g) => g.id === noticeGroupId);

    const newNotice: UrgentNotification = {
      id: `notif-${Date.now()}`,
      wardId: selectedWard.id,
      groupId: matchedGroup?.id,
      groupName: matchedGroup ? matchedGroup.name : `Toàn ${selectedWard.name}`,
      senderName: noticeSender.trim() || `UBND ${selectedWard.name}`,
      title: noticeTitle.trim(),
      message: noticeMessage.trim(),
      actionInstruction: noticeInstruction.trim() || undefined,
      severity: noticeSeverity,
      isActive: true,
      createdAt: new Date().toISOString()
    };

    if(!await addUrgentNotification(newNotice))return;
    setNoticeTitle('');
    setNoticeMessage('');
    setNoticeInstruction('');
    setPage(1);
    dialog.current?.close();
    setBroadcastFeedback('Đã phát cảnh báo “' + newNotice.title + '”.');
  };

  return (
    <section className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-gov-navy">Danh sách cảnh báo · {selectedWard.name}</h2>
          <button type="button" aria-haspopup="dialog" aria-label="Tạo cảnh báo"
            onClick={() => { setBroadcastFeedback(null); dialog.current?.showModal(); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gov-navy text-white text-sm font-medium">
            <BellRing size={16} className="text-amber-300"/> Cảnh báo
          </button>
        </div>
        {broadcastFeedback && <p role="status" className="text-sm text-emerald-800">{broadcastFeedback}</p>}
        <dialog ref={dialog} aria-labelledby="notice-heading"
          className="m-auto w-[94vw] max-w-4xl max-h-[90dvh] rounded-2xl p-4 sm:p-6 backdrop:bg-slate-950/50">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 id="notice-heading" className="font-semibold text-gov-navy">Phát cảnh báo · {selectedWard.name}</h2>
            <button type="button" aria-label="Đóng biểu mẫu" className="p-2" onClick={() => dialog.current?.close()}><X size={18}/></button>
          </div>
        <form onSubmit={handleBroadcastNotice} className="p-4 rounded-2xl bg-amber-50/70 border border-amber-300 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Phạm vi / Tổ dân phố:</label>
              <select
                value={noticeGroupId}
                onChange={(e) => {
                  const val = e.target.value;
                  setNoticeGroupId(val);
                  if (val === 'all') {
                    setNoticeSender(`UBND ${selectedWard.name}`);
                  } else {
                    const grp = currentWardGroups.find((g) => g.id === val);
                    if (grp) {
                      setNoticeSender(`${grp.leaderRole || 'Tổ trưởng'} ${grp.leaderName}`);
                    }
                  }
                }}
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-900"
              >
                <option value="all">Toàn {selectedWard.name}</option>
                {currentWardGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Mức độ cảnh báo:</label>
              <select
                value={noticeSeverity}
                onChange={(e) => setNoticeSeverity(e.target.value as UrgentNoticeSeverity)}
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-900"
              >
                <option value="khan_cap">Khẩn cấp (Cảnh báo đỏ + Chuông)</option>
                <option value="canh_bao">Cảnh báo cần lưu ý (Vàng cam)</option>
                <option value="thong_tin">Thông báo Tổ dân phố (Xanh)</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Người / Đơn vị phát thông báo:</label>
              <input
                type="text"
                required
                value={noticeSender}
                onChange={(e) => setNoticeSender(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Tiêu đề cảnh báo ngắn gọn:</label>
            <input
              type="text"
              required
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="Ví dụ: Cảnh báo khẩn cúp điện xử lý sự cố đường dây kiệt 14..."
              className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Nội dung chi tiết gửi người dân:</label>
              <textarea
                rows={2}
                required
                value={noticeMessage}
                onChange={(e) => setNoticeMessage(e.target.value)}
                placeholder="Ghi rõ thời gian, địa điểm, lý do và lưu ý an toàn..."
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Hướng dẫn hành động / SĐT liên hệ:</label>
              <textarea
                rows={2}
                value={noticeInstruction}
                onChange={(e) => setNoticeInstruction(e.target.value)}
                placeholder="Ví dụ: Nếu cần hỗ trợ khẩn, gọi Tổ trưởng hoặc bấm nút SOS..."
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" className="px-4 py-2 rounded-xl bg-white border border-slate-200" onClick={() => dialog.current?.close()}>Đóng</button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#163a5f] hover:bg-[#102c48] text-white font-black text-xs flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Send className="w-4 h-4 text-amber-300" />
              <span>Phát cảnh báo ngay</span>
            </button>
          </div>
        </form>
        </dialog>

        {/* Existing Notifications List */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table aria-label="Danh sách cảnh báo" className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-600 border-b border-slate-200">
                <th className="py-3 px-3.5">Ngày giờ phát</th>
                <th className="py-3 px-3.5">Mức độ &amp; Phạm vi</th>
                <th className="py-3 px-3.5">Tiêu đề &amp; Nội dung</th>
                <th className="py-3 px-3.5">Trạng thái</th>
                <th className="py-3 px-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentWardUrgentNotifications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    Chưa có thông báo khẩn nào tại {selectedWard.name}.
                  </td>
                </tr>
              ) : (
                visible.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50/80 align-top">
                    <td className="py-3 px-3.5 whitespace-nowrap font-mono text-[11px] text-slate-600">
                      {formatLogTime(n.createdAt)}
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap space-y-1">
                      <span
                        className={`px-2 py-0.5 rounded font-black text-[11px] inline-block ${
                          n.severity === 'khan_cap'
                            ? 'bg-red-100 text-red-900'
                            : n.severity === 'canh_bao'
                              ? 'bg-amber-100 text-amber-950'
                              : 'bg-sky-100 text-sky-900'
                        }`}
                      >
                        {n.severity === 'khan_cap'
                          ? 'Khẩn cấp'
                          : n.severity === 'canh_bao'
                            ? 'Cảnh báo'
                            : 'Thông tin'}
                      </span>
                      <div className="text-[11px] font-semibold text-slate-700">
                        {n.groupName || `Toàn ${selectedWard.name}`}
                      </div>
                      <div className="text-[11px] text-slate-500">{n.senderName}</div>
                    </td>
                    <td className="py-3 px-3.5 max-w-md space-y-1">
                      <div className="font-black text-slate-900">{n.title}</div>
                      <div className="text-slate-600">{n.message}</div>
                      {n.actionInstruction && (
                        <div className="text-[11px] font-semibold text-emerald-800">
                          Hướng dẫn: {n.actionInstruction}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                          n.isActive
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {n.isActive ? 'Đang phát cảnh báo' : 'Đã tạm tắt'}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => toggleUrgentNotification(n.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                        title={n.isActive ? 'Tạm tắt thông báo' : 'Bật phát thông báo lại'}
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>{n.isActive ? 'Tắt' : 'Bật lại'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteUrgentNotification(n.id)}
                        className="p-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 inline-flex cursor-pointer"
                        title="Xóa thông báo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {ordered.length > 0 && (
          <nav aria-label="Phân trang cảnh báo" className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span aria-live="polite">{start + 1}–{start + visible.length} / {ordered.length} cảnh báo</span>
            <div className="flex items-center gap-3">
              <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)}
                className="flex items-center gap-1 border rounded-lg px-3 py-2 disabled:opacity-40">
                <ChevronLeft size={15}/> Trước
              </button>
              <span>Trang {current} / {pages}</span>
              <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)}
                className="flex items-center gap-1 border rounded-lg px-3 py-2 disabled:opacity-40">
                Sau <ChevronRight size={15}/>
              </button>
            </div>
          </nav>
        )}
    </section>
  );
};
