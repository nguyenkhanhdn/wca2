import React, { useState, useMemo, useEffect } from 'react';
import {
  Siren,
  BellRing,
  Send,
  Trash2,
  Edit3,
  Clock,
  MapPin,
  PhoneCall,
  CheckCircle2,
  Filter,
  ChevronLeft,
  ChevronRight,
  Power,
  X,
  Truck
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  SosAlert,
  SosStatus,
  UrgentNoticeSeverity,
  UrgentNotification
} from '../types';
import { SOS_INCIDENT_META, SOS_STATUS_LABELS } from '../data/residentialData';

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
    currentWardSosAlerts,
    currentWardUrgentNotifications,
    updateSosAlert,
    deleteSosAlert,
    addUrgentNotification,
    toggleUrgentNotification,
    deleteUrgentNotification
  } = useApp();

  // SOS filter & pagination
  const [hideCompletedSos, setHideCompletedSos] = useState<boolean>(true);
  const [sosSearch, setSosSearch] = useState<string>('');
  const [sosPage, setSosPage] = useState<number>(1);
  const [editingSos, setEditingSos] = useState<SosAlert | null>(null);
  const [dispatchForm, setDispatchForm] = useState<{
    status: SosStatus;
    assignedTeam: string;
    teamContactPhone: string;
    etaMinutes: string;
    timelineNote: string;
  }>({
    status: 'da_dieu_phoi',
    assignedTeam: '',
    teamContactPhone: '',
    etaMinutes: '5',
    timelineNote: ''
  });

  // Urgent Notification broadcast form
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

  useEffect(() => {
    setSosPage(1);
  }, [selectedWard.id, hideCompletedSos, sosSearch]);

  const filteredSosAlerts = useMemo(() => {
    const q = sosSearch.trim().toLowerCase();
    return [...currentWardSosAlerts]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((item) => {
        if (hideCompletedSos && item.status === 'da_xu_ly') return false;
        if (!q) return true;
        return (
          item.trackingCode.toLowerCase().includes(q) ||
          item.locationLabel.toLowerCase().includes(q) ||
          item.assignedTeam.toLowerCase().includes(q) ||
          (item.reporterName || '').toLowerCase().includes(q)
        );
      });
  }, [currentWardSosAlerts, hideCompletedSos, sosSearch]);

  const totalSosPages = Math.max(1, Math.ceil(filteredSosAlerts.length / PAGE_SIZE));
  const safeSosPage = Math.min(sosPage, totalSosPages);
  const pagedSosAlerts = filteredSosAlerts.slice(
    (safeSosPage - 1) * PAGE_SIZE,
    safeSosPage * PAGE_SIZE
  );

  const openDispatchModal = (alert: SosAlert) => {
    setEditingSos(alert);
    setDispatchForm({
      status: alert.status,
      assignedTeam: alert.assignedTeam,
      teamContactPhone: alert.teamContactPhone || '',
      etaMinutes: alert.etaMinutes !== undefined ? String(alert.etaMinutes) : '5',
      timelineNote: ''
    });
  };

  const handleSaveDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSos) return;
    const parsedEta = Number(dispatchForm.etaMinutes);
    updateSosAlert(editingSos.id, {
      status: dispatchForm.status,
      assignedTeam: dispatchForm.assignedTeam.trim() || editingSos.assignedTeam,
      teamContactPhone: dispatchForm.teamContactPhone.trim() || undefined,
      etaMinutes: Number.isFinite(parsedEta) && parsedEta >= 0 ? parsedEta : undefined,
      timelineNote: dispatchForm.timelineNote.trim() || undefined,
      actor: `Trực ban Quản trị ${selectedWard.name}`
    });
    setEditingSos(null);
  };

  const handleBroadcastNotice = (e: React.FormEvent) => {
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

    addUrgentNotification(newNotice);
    setNoticeTitle('');
    setNoticeMessage('');
    setNoticeInstruction('');
    setBroadcastFeedback(`Đã phát cảnh báo "${newNotice.title}" lên toàn bộ màn hình công dân!`);
    setTimeout(() => setBroadcastFeedback(null), 5000);
  };

  const activeSosCount = currentWardSosAlerts.filter((a) => a.status !== 'da_xu_ly').length;

  return (
    <div className="space-y-6">
      {/* SECTION 1: SOS DISPATCH & TRACKING MANAGEMENT */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Siren className="w-5 h-5 text-[#b91c1c]" />
              <span>
                Điều phối Tín hiệu SOS khẩn cấp tại {selectedWard.name} ({activeSosCount} đang xử lý /{' '}
                {currentWardSosAlerts.length} tổng)
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Gán đội cứu hộ đang đến, cập nhật thời gian ETA và ghi nhật ký để người dân tra cứu theo mã SOS
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={sosSearch}
              onChange={(e) => setSosSearch(e.target.value)}
              placeholder="Tìm mã SOS, vị trí, đội..."
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs text-slate-800 w-48 sm:w-56"
            />

            <button
              type="button"
              onClick={() => setHideCompletedSos((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                hideCompletedSos
                  ? 'bg-amber-50 text-amber-950 border-amber-300'
                  : 'bg-slate-900 text-white border-slate-900'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>
                {hideCompletedSos ? 'Đang ẩn SOS đã xử lý (Bỏ bộ lọc)' : 'Đang hiện tất cả (Ẩn đã xử lý)'}
              </span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-600 border-b border-slate-200">
                <th className="py-3 px-3.5">Mã SOS &amp; Ngày giờ</th>
                <th className="py-3 px-3.5">Sự cố &amp; Người báo</th>
                <th className="py-3 px-3.5">Vị trí GPS &amp; Khu vực</th>
                <th className="py-3 px-3.5">Đội đang đến &amp; ETA</th>
                <th className="py-3 px-3.5">Trạng thái</th>
                <th className="py-3 px-3.5 text-right">Điều phối</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedSosAlerts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Không có ca SOS nào khớp bộ lọc hiện tại.
                    {hideCompletedSos && currentWardSosAlerts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHideCompletedSos(false)}
                        className="ml-2 font-bold text-[#be111a] underline cursor-pointer"
                      >
                        Bỏ bộ lọc để xem các ca đã xử lý
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                pagedSosAlerts.map((sos) => {
                  const meta = SOS_INCIDENT_META[sos.incidentType];
                  return (
                    <tr key={sos.id} className="hover:bg-slate-50/80 align-top">
                      <td className="py-3 px-3.5 whitespace-nowrap space-y-1">
                        <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-[#b91c1c] text-white inline-block">
                          {sos.trackingCode}
                        </span>
                        <div className="text-[11px] text-slate-600 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>Gửi: {formatLogTime(sos.createdAt)}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Cập nhật: {formatLogTime(sos.updatedAt)}
                        </div>
                      </td>

                      <td className="py-3 px-3.5 max-w-[220px] space-y-1">
                        <div className="font-black text-slate-900">{meta.shortLabel}</div>
                        <div className="text-slate-700">{sos.note}</div>
                        <div className="text-[11px] text-slate-500">
                          Báo tin: <strong>{sos.reporterName || 'Công dân'}</strong>
                          {sos.reporterPhone ? ` · ${sos.reporterPhone}` : ''}
                        </div>
                      </td>

                      <td className="py-3 px-3.5 max-w-[220px] space-y-1">
                        <div className="font-semibold text-slate-800 flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#b91c1c] shrink-0 mt-0.5" />
                          <span>{sos.locationLabel}</span>
                        </div>
                        {sos.groupName && (
                          <div className="text-[11px] font-bold text-emerald-800">{sos.groupName}</div>
                        )}
                        <div className="font-mono text-[11px] text-slate-500">
                          GPS: {sos.lat}, {sos.lng}
                        </div>
                      </td>

                      <td className="py-3 px-3.5 max-w-[220px] space-y-1">
                        <div className="font-bold text-slate-900 flex items-start gap-1">
                          <Truck className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                          <span>{sos.assignedTeam}</span>
                        </div>
                        {sos.teamContactPhone && (
                          <div className="text-[11px] font-mono text-emerald-800 flex items-center gap-1">
                            <PhoneCall className="w-3 h-3" />
                            <span>{sos.teamContactPhone}</span>
                          </div>
                        )}
                        {sos.etaMinutes !== undefined && sos.status !== 'da_xu_ly' && (
                          <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-950 font-bold text-[11px]">
                            ETA: ~{sos.etaMinutes} phút
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-block ${
                            sos.status === 'da_xu_ly'
                              ? 'bg-emerald-100 text-emerald-900'
                              : sos.status === 'dang_di_chuyen' || sos.status === 'da_den_noi'
                                ? 'bg-amber-100 text-amber-950'
                                : 'bg-red-100 text-red-900'
                          }`}
                        >
                          {SOS_STATUS_LABELS[sos.status]}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-1">
                          {sos.timeline.length} mốc nhật ký
                        </div>
                      </td>

                      <td className="py-3 px-3.5 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openDispatchModal(sos)}
                          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                          <span>Điều phối</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Xóa bản ghi SOS ${sos.trackingCode}?`)) {
                              deleteSosAlert(sos.id);
                            }
                          }}
                          className="p-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 inline-flex cursor-pointer"
                          title="Xóa ca SOS"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* SOS Pagination */}
        {filteredSosAlerts.length > PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
            <span>
              Hiển thị {(safeSosPage - 1) * PAGE_SIZE + 1}–
              {Math.min(safeSosPage * PAGE_SIZE, filteredSosAlerts.length)} / {filteredSosAlerts.length} ca SOS
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeSosPage <= 1}
                onClick={() => setSosPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Trước</span>
              </button>
              <span className="font-bold px-2">
                Trang {safeSosPage}/{totalSosPages}
              </span>
              <button
                type="button"
                disabled={safeSosPage >= totalSosPages}
                onClick={() => setSosPage((p) => Math.min(totalSosPages, p + 1))}
                className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>Sau</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* SECTION 2: BROADCAST URGENT NOTIFICATIONS FROM TDP / WARD */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
            <BellRing className="w-5 h-5 text-amber-600" />
            <span>Phát Thông báo khẩn từ Tổ dân phố / Phường tới Người dân ({selectedWard.name})</span>
          </h2>
          <p className="text-xs text-slate-500">
            Thông báo phát đi sẽ bật cảnh báo nổi (Notification + âm thanh báo hiệu) và hiển thị ngay trên màn hình công dân
          </p>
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
            {broadcastFeedback ? (
              <span className="text-emerald-800 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {broadcastFeedback}
              </span>
            ) : (
              <span className="text-slate-600">
                Thông báo sẽ xuất hiện ngay ở chuông cảnh báo &amp; dải thông báo màn hình chờ.
              </span>
            )}
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#be111a] hover:bg-[#990e15] text-white font-black text-xs flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Send className="w-4 h-4 text-amber-300" />
              <span>Phát cảnh báo ngay</span>
            </button>
          </div>
        </form>

        {/* Existing Notifications List */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left border-collapse text-xs">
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
                currentWardUrgentNotifications.map((n) => (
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
      </section>

      {/* DISPATCH MODAL FOR EDITING AN SOS ALERT */}
      {editingSos && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 bg-[#b91c1c] text-white flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase text-amber-200 block">
                  Điều phối cứu hộ · {editingSos.trackingCode}
                </span>
                <h3 className="text-base font-black">
                  {SOS_INCIDENT_META[editingSos.incidentType].label}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingSos(null)}
                className="p-1.5 rounded-lg bg-black/20 hover:bg-black/35 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDispatch} className="p-5 overflow-y-auto space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">
                  Vị trí: {editingSos.locationLabel} ({editingSos.lat}, {editingSos.lng})
                </div>
                <div className="text-slate-600">
                  Người báo: {editingSos.reporterName || 'Công dân'}
                  {editingSos.reporterPhone ? ` · ${editingSos.reporterPhone}` : ''}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Trạng thái tiến trình:</label>
                <select
                  value={dispatchForm.status}
                  onChange={(e) =>
                    setDispatchForm((prev) => ({ ...prev, status: e.target.value as SosStatus }))
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 bg-white"
                >
                  {Object.entries(SOS_STATUS_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Đội cứu hộ / Lực lượng đang đến:
                </label>
                <input
                  type="text"
                  required
                  value={dispatchForm.assignedTeam}
                  onChange={(e) =>
                    setDispatchForm((prev) => ({ ...prev, assignedTeam: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold text-slate-900"
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {[
                    `Công an ${selectedWard.name} & Tổ ANTT cơ sở`,
                    `Trạm Y tế ${selectedWard.name} & Xe 115`,
                    `Đội PCCC cơ sở ${selectedWard.name}`,
                    ...(currentWardGroups[0]
                      ? [`Tổ trưởng ${currentWardGroups[0].leaderName} (${currentWardGroups[0].name})`]
                      : [])
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDispatchForm((prev) => ({ ...prev, assignedTeam: preset }))}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">SĐT liên hệ đội:</label>
                  <input
                    type="text"
                    value={dispatchForm.teamContactPhone}
                    onChange={(e) =>
                      setDispatchForm((prev) => ({ ...prev, teamContactPhone: e.target.value }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono"
                    placeholder="0905... hoặc 113/114/115"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Dự kiến đến nơi (phút):</label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={dispatchForm.etaMinutes}
                    onChange={(e) =>
                      setDispatchForm((prev) => ({ ...prev, etaMinutes: e.target.value }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Ghi chú thêm vào nhật ký tiến trình (người dân sẽ nhìn thấy):
                </label>
                <input
                  type="text"
                  value={dispatchForm.timelineNote}
                  onChange={(e) =>
                    setDispatchForm((prev) => ({ ...prev, timelineNote: e.target.value }))
                  }
                  placeholder="Ví dụ: Đội đã xuất phát từ trụ sở, còn cách hiện trường 300m..."
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1.5 pt-1">
                <span className="font-bold text-slate-700 block">Lịch sử nhật ký hiện có:</span>
                <div className="max-h-28 overflow-y-auto space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  {editingSos.timeline.map((t, idx) => (
                    <div key={idx} className="text-[11px] text-slate-700">
                      <span className="font-mono text-slate-500">{formatLogTime(t.timestamp)}</span> ·{' '}
                      <strong>{t.label}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSos(null)}
                  className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 font-bold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white font-black cursor-pointer"
                >
                  Lưu cập nhật điều phối
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
