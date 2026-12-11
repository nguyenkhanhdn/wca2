import React, { useState } from 'react';
import {
  BellRing,
  AlertTriangle,
  Info,
  Volume2,
  VolumeX,
  CheckCheck,
  X,
  Siren,
  Bell,
  Clock
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UrgentNotification, UrgentNoticeSeverity } from '../types';

const SEVERITY_META: Record<
  UrgentNoticeSeverity,
  {
    label: string;
    bannerClass: string;
    badgeClass: string;
    cardClass: string;
  }
> = {
  khan_cap: {
    label: 'Cảnh báo khẩn cấp',
    bannerClass: 'bg-red-900 text-white border-b-2 border-amber-400',
    badgeClass: 'bg-amber-400 text-slate-950',
    cardClass: 'bg-red-50 border-2 border-red-400 text-slate-950'
  },
  canh_bao: {
    label: 'Cảnh báo cần chú ý',
    bannerClass: 'bg-amber-100 text-amber-950 border-b-2 border-amber-500',
    badgeClass: 'bg-amber-600 text-white',
    cardClass: 'bg-amber-50 border-2 border-amber-400 text-slate-950'
  },
  thong_tin: {
    label: 'Thông báo từ Tổ dân phố',
    bannerClass: 'bg-sky-50 text-sky-950 border-b border-sky-300',
    badgeClass: 'bg-sky-700 text-white',
    cardClass: 'bg-sky-50/70 border border-sky-300 text-slate-950'
  }
};

function sortNoticesByPriority(list: UrgentNotification[]): UrgentNotification[] {
  const rank: Record<UrgentNoticeSeverity, number> = {
    khan_cap: 0,
    canh_bao: 1,
    thong_tin: 2
  };
  return [...list].sort((a, b) => {
    const rDiff = rank[a.severity] - rank[b.severity];
    if (rDiff !== 0) return rDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

function formatNoticeTime(iso: string): string {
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

export const UrgentNotificationCenter: React.FC = () => {
  const {
    currentScreen,
    selectedWard,
    activeWardUrgentNotifications,
    readNotificationIds,
    unreadWardNotificationCount,
    isNotificationDrawerOpen,
    setIsNotificationDrawerOpen,
    latestToastNotification,
    dismissToastNotification,
    markNotificationRead,
    markAllNotificationsRead,
    readText,
    stopAudio,
    isSpeaking,
    openSosScreen
  } = useApp();

  const [browserPerm, setBrowserPerm] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const sortedActive = sortNoticesByPriority(activeWardUrgentNotifications);
  const topNotice = sortedActive.find((n) => !readNotificationIds.includes(n.id)) || sortedActive[0];

  const handleRequestBrowserPermission = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const res = await Notification.requestPermission();
      setBrowserPerm(res);
    } catch {
      // ignore permission request errors
    }
  };

  if (currentScreen === 'admin') return null;

  return (
    <>
      {/* Slim Top Urgent Alert Banner on Citizen Inner Pages (StandbyScreen has its own integrated strip) */}
      {currentScreen !== 'standby' && topNotice && (
        <div
          role="region"
          aria-label="Thông báo khẩn từ Tổ dân phố"
          className={`px-3 sm:px-6 py-2 shadow-xs print:hidden ${
            SEVERITY_META[topNotice.severity].bannerClass
          }`}
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span
                className={`px-2 py-0.5 rounded-md font-black text-[11px] uppercase shrink-0 flex items-center gap-1 ${
                  SEVERITY_META[topNotice.severity].badgeClass
                }`}
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{topNotice.groupName ? topNotice.groupName.split(' - ')[0] : 'TDP'}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  markNotificationRead(topNotice.id);
                  setIsNotificationDrawerOpen(true);
                }}
                className="font-bold truncate text-left hover:underline cursor-pointer"
                title={topNotice.title}
              >
                {topNotice.title}
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  readText(
                    `${SEVERITY_META[topNotice.severity].label} từ ${topNotice.senderName}. ${
                      topNotice.title
                    }. ${topNotice.message} ${topNotice.actionInstruction || ''}`
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-black/20 hover:bg-black/30 font-bold text-xs flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Nghe đọc</span>
              </button>

              <button
                type="button"
                onClick={() => setIsNotificationDrawerOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-white text-slate-950 font-black text-xs cursor-pointer shadow-2xs"
              >
                Xem thông báo ({sortedActive.length})
                {unreadWardNotificationCount > 0 ? ` · ${unreadWardNotificationCount} mới` : ''}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real-Time Toast Popup when new Notification arrives */}
      {latestToastNotification && (
        <div
          role="alert"
          className={`fixed top-14 right-4 z-50 w-[calc(100%-2rem)] max-w-md bg-white rounded-2xl border-2 shadow-2xl p-4 space-y-2.5 animate-fade-in print:hidden ${
            latestToastNotification.severity === 'khan_cap'
              ? 'border-red-600'
              : latestToastNotification.severity === 'canh_bao'
                ? 'border-amber-500'
                : 'border-[#163a5f]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`w-8 h-8 rounded-xl text-white flex items-center justify-center shrink-0 ${
                  latestToastNotification.severity === 'khan_cap'
                    ? 'bg-red-600'
                    : latestToastNotification.severity === 'canh_bao'
                      ? 'bg-amber-600'
                      : 'bg-[#163a5f]'
                }`}
              >
                <BellRing className="w-4 h-4" />
              </span>
              <div>
                <span
                  className={`text-[11px] font-black uppercase block ${
                    latestToastNotification.severity === 'khan_cap'
                      ? 'text-red-700'
                      : latestToastNotification.severity === 'canh_bao'
                        ? 'text-amber-800'
                        : 'text-[#163a5f]'
                  }`}
                >
                  Thông báo mới từ {latestToastNotification.senderName}
                </span>
                <h4 className="text-sm font-black text-slate-950 leading-snug">
                  {latestToastNotification.title}
                </h4>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissToastNotification}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Đóng cảnh báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed line-clamp-3">
            {latestToastNotification.message}
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                readText(
                  `${latestToastNotification.title}. ${latestToastNotification.message}`
                )
              }
              className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Nghe đọc</span>
            </button>
            <button
              type="button"
              onClick={() => {
                markNotificationRead(latestToastNotification.id);
                dismissToastNotification();
                setIsNotificationDrawerOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs cursor-pointer"
            >
              Xem chi tiết
            </button>
          </div>
        </div>
      )}

      {/* Full Urgent Notification Drawer / Modal */}
      {isNotificationDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 print:hidden"
          onClick={() => setIsNotificationDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[88vh] flex flex-col"
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-[#152c44] to-[#1e4d7a] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <BellRing className="w-6 h-6 text-amber-300 shrink-0" />
                <div>
                  <h2 className="text-base sm:text-lg font-black">
                    THÔNG BÁO KHẨN TỪ TỔ DÂN PHỐ · {selectedWard.name.toUpperCase()}
                  </h2>
                  <p className="text-xs text-amber-100">
                    {sortedActive.length} thông báo đang hiệu lực · {unreadWardNotificationCount} chưa đọc
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNotificationDrawerOpen(false)}
                className="p-2 rounded-xl bg-black/20 hover:bg-black/35 text-white cursor-pointer"
                aria-label="Đóng hộp thông báo"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Action Toolbar */}
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {unreadWardNotificationCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Đánh dấu tất cả đã đọc</span>
                  </button>
                )}

                {browserPerm === 'default' && (
                  <button
                    type="button"
                    onClick={handleRequestBrowserPermission}
                    className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-xs font-bold text-amber-950 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Bật cảnh báo trên thiết bị</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsNotificationDrawerOpen(false);
                  openSosScreen();
                }}
                className="px-3 py-1.5 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Siren className="w-3.5 h-3.5 text-amber-300" />
                <span>Cần hỗ trợ SOS khẩn</span>
              </button>
            </div>

            {/* Notification List */}
            <div className="p-5 overflow-y-auto space-y-3.5 flex-1">
              {sortedActive.length === 0 ? (
                <div className="py-10 text-center text-slate-500 text-sm space-y-2">
                  <Info className="w-8 h-8 mx-auto text-slate-400" />
                  <p>Hiện chưa có thông báo khẩn nào từ Tổ dân phố tại {selectedWard.name}.</p>
                </div>
              ) : (
                sortedActive.map((notice) => {
                  const meta = SEVERITY_META[notice.severity];
                  const isUnread = !readNotificationIds.includes(notice.id);
                  return (
                    <article
                      key={notice.id}
                      className={`p-4 rounded-2xl space-y-2 transition-all ${meta.cardClass} ${
                        isUnread ? 'ring-2 ring-amber-400' : 'opacity-90'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-black uppercase inline-flex items-center gap-1 ${meta.badgeClass}`}
                          >
                            {notice.severity === 'khan_cap' ? (
                              <AlertTriangle className="w-3 h-3" />
                            ) : (
                              <BellRing className="w-3 h-3" />
                            )}
                            <span>{meta.label}</span>
                          </span>
                          {notice.groupName && (
                            <span className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[11px] font-bold text-slate-800">
                              {notice.groupName}
                            </span>
                          )}
                          {isUnread && (
                            <span className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-black uppercase">
                              Mới
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-slate-600 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatNoticeTime(notice.createdAt)}
                        </span>
                      </div>

                      <h3 className="text-base font-black text-slate-950">{notice.title}</h3>
                      <p className="text-xs font-bold text-slate-700">
                        Người gửi: {notice.senderName}
                      </p>
                      <p className="text-sm text-slate-800 leading-relaxed">{notice.message}</p>

                      {notice.actionInstruction && (
                        <div className="p-2.5 rounded-xl bg-white/90 border border-slate-300 text-xs font-bold text-slate-900">
                          Hướng dẫn hành động: {notice.actionInstruction}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            isSpeaking
                              ? stopAudio()
                              : readText(
                                  `${meta.label} từ ${notice.senderName}. ${notice.title}. ${notice.message} ${
                                    notice.actionInstruction || ''
                                  }`
                                )
                          }
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          {isSpeaking ? (
                            <VolumeX className="w-3.5 h-3.5" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                          <span>{isSpeaking ? 'Dừng đọc' : 'Nghe đọc thông báo'}</span>
                        </button>

                        {isUnread && (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(notice.id)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
                          >
                            Đánh dấu đã đọc
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
