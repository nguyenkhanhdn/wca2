import React, { useState, useEffect } from 'react';
import {
  Volume2,
  Mic,
  MapPin,
  ShieldCheck,
  ChevronRight,
  Landmark,
  Lock,
  ClipboardCheck,
  Users,
  Radio,
  LayoutGrid,
  Layers,
  Siren,
  BellRing,
  Search,
  HeartHandshake
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import kioskHeroIllustration from '../assets/images/kiosk_hero_illustration_1795352996100.jpg';

const DigitalClock: React.FC = React.memo(() => {
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dayName = days[currentTime.getDay()];
  const day = currentTime.getDate().toString().padStart(2, '0');
  const month = (currentTime.getMonth() + 1).toString().padStart(2, '0');
  const year = currentTime.getFullYear();
  const dateStr = `${dayName}, ngày ${day}/${month}/${year}`;
  const timeStr = currentTime.toLocaleTimeString('vi-VN', { hour12: false }).replace(/:/g, ' : ');

  return (
    <div className="text-center md:text-right bg-black/25 backdrop-blur-md px-5 py-2.5 rounded-2xl border border-white/20 shadow-inner shrink-0">
      <div className="text-2xl sm:text-[26px] font-mono font-bold text-amber-300 tabular-nums tracking-[0.12em] leading-none whitespace-nowrap">
        {timeStr}
      </div>
      <div className="text-xs sm:text-[13px] font-semibold text-white/95 mt-1.5 leading-tight whitespace-nowrap">
        {dateStr}
      </div>
    </div>
  );
});

export const StandbyScreen: React.FC = () => {
  const {
    wards,
    selectedWard,
    selectedWardId,
    setSelectedWardId,
    setCurrentScreen,
    readText,
    openAIAssistant,
    isAdminLoggedIn,
    setIsAdminLoginModalOpen,
    activeWardUrgentNotifications,
    unreadWardNotificationCount,
    setIsNotificationDrawerOpen,
    currentWardSosAlerts,
    openSosScreen,
    openCommunityScreen
  } = useApp();

  const topUrgentNotice = activeWardUrgentNotifications[0] || null;
  const activeSosAlert =
    currentWardSosAlerts.find((a) => a.status !== 'da_xu_ly') || currentWardSosAlerts[0] || null;

  const [imgError, setImgError] = useState(false);

  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-[#f4f6f9] text-slate-900 overflow-x-hidden">
      {/* Softened, Blurred Atmospheric Background Illustration */}
      {!imgError && (
        <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <img
            src={kioskHeroIllustration}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center opacity-20 blur-[3px] scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#faf8f5]/88 via-[#f4f6f9]/82 to-[#eef2f6]/92" />
        </div>
      )}

      {/* Top Administrative Header Band */}
      <header className="relative z-10 bg-gradient-to-r from-[#152c44] via-[#1c3d5e] to-[#152c44] text-white shadow-lg border-b-2 border-[#ca8a04] px-4 sm:px-6 py-3 sm:py-3.5 shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 sm:gap-4 text-center md:text-left min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#7e1f26] to-[#5d151b] flex items-center justify-center shadow-lg ring-2 ring-amber-300 shrink-0">
              <Landmark className="w-6 h-6 sm:w-7 sm:h-7 text-amber-300" />
            </div>

            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl lg:text-[1.375rem] font-extrabold text-white tracking-tight uppercase leading-tight">
                TRUNG TÂM PHỤC VỤ HÀNH CHÍNH CÔNG
              </h1>
              <p className="text-xs sm:text-sm text-amber-100 mt-1 flex flex-wrap items-center justify-center md:justify-start gap-x-2 gap-y-0.5 leading-snug">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>UBND {selectedWard.name} · {selectedWard.address}</span>
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span>
                  Hotline: <strong className="text-white">{selectedWard.hotline}</strong>
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <select
              aria-label="Chọn Phường hoặc Xã"
              value={selectedWardId}
              onChange={(e) => setSelectedWardId(e.target.value)}
              className="h-10 sm:h-11 px-3.5 py-2 rounded-xl bg-black/25 text-white border border-white/25 text-sm font-bold focus:outline-none cursor-pointer"
            >
              {wards.map((w) => (
                <option key={w.id} value={w.id} className="text-slate-900">
                  {w.name}
                </option>
              ))}
            </select>
            <DigitalClock />
          </div>
        </div>
      </header>

      {/* Main 1-Tap Citizen Hub */}
      <main className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 py-2.5 sm:py-3.5 flex-1 flex flex-col justify-center gap-3 sm:gap-4">
        {/* Compact Senior-Friendly Welcome Prompt */}
        <section className="text-center space-y-0.5 max-w-4xl mx-auto">
          <h2 className="text-lg sm:text-xl lg:text-[1.375rem] font-bold text-slate-950 tracking-tight leading-tight">
            Kính chào Bác! Bác muốn làm gì hôm nay?
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-snug">
            Chạm 1 trong 4 ô bên dưới để hỏi giọng nói, kiểm tra giấy tờ, nhờ Tổ dân phố hoặc ghi âm phản ánh.
          </p>
        </section>

        {/* 4 Direct 1-Tap Action Cards */}
        <section
          aria-label="Các chức năng một chạm cho người dân"
          className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4"
        >
          {/* 1. 1-Tap Voice AI Assistant */}
          <button
            type="button"
            onClick={() => openAIAssistant(undefined, true)}
            className="group min-h-[108px] sm:min-h-[122px] p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#163a5f] to-[#1f4d7a] hover:from-[#122e4c] hover:to-[#183e63] text-white shadow-md hover:shadow-lg transition-all active:scale-[0.985] border-2 border-amber-300 text-left flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3 sm:gap-3.5">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-amber-400 text-[#122e4c] flex items-center justify-center shrink-0 shadow-md">
                <Mic className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-200 block">
                  1 chạm · Nói tự nhiên tiếng địa phương
                </span>
                <span className="text-base sm:text-lg font-bold tracking-tight block leading-tight">
                  HỎI TRỢ LÝ BẰNG GIỌNG NÓI
                </span>
                <span className="text-xs text-amber-50/95 block leading-snug">
                  Nói việc Bác cần làm, trợ lý đọc to hướng dẫn dễ hiểu
                </span>
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-amber-300 group-hover:translate-x-1 transition-transform shrink-0" />
          </button>

          {/* 2. 1-Tap Document Pre-Check & Large-Print Sheet */}
          <button
            type="button"
            onClick={() => {
              readText('Bác hãy chọn thủ tục để kiểm tra trước giấy tờ cần mang và in phiếu chữ to nhé.');
              setCurrentScreen('precheck_guide');
            }}
            className="group min-h-[108px] sm:min-h-[122px] p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl bg-white/95 hover:bg-white text-slate-950 shadow-md hover:shadow-lg transition-all active:scale-[0.985] border-2 border-slate-300 hover:border-emerald-600 text-left flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3 sm:gap-3.5">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-md">
                <ClipboardCheck className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 block">
                  1 chạm · Tránh đi lại nhiều lần
                </span>
                <span className="text-base sm:text-lg font-bold tracking-tight block leading-tight text-slate-950">
                  KIỂM TRA GIẤY TỜ &amp; IN PHIẾU CHỮ TO
                </span>
                <span className="text-xs text-slate-700 block leading-snug">
                  Đánh dấu giấy tờ mang theo và in phiếu chữ lớn cầm tay
                </span>
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-slate-400 group-hover:text-emerald-700 group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          {/* 3. 1-Tap Connect Tổ trưởng TDP / Tổ CNSCĐ */}
          <button
            type="button"
            onClick={() => {
              readText('Bác hãy chọn Tổ dân phố để nhắn Zalo, SMS hoặc gọi trực tiếp Tổ trưởng đến hỗ trợ.');
              setCurrentScreen('tdp_connect');
            }}
            className="group min-h-[108px] sm:min-h-[122px] p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl bg-white/95 hover:bg-white text-slate-950 shadow-md hover:shadow-lg transition-all active:scale-[0.985] border-2 border-slate-300 hover:border-[#0068ff] text-left flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3 sm:gap-3.5">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#0068ff] text-white flex items-center justify-center shrink-0 shadow-md">
                <Users className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0068ff] block">
                  1 chạm · Kết nối Zalo / SMS / Gọi ngay
                </span>
                <span className="text-base sm:text-lg font-bold tracking-tight block leading-tight text-slate-950">
                  GỌI TỔ TRƯỞNG TDP &amp; TỔ CÔNG NGHỆ SỐ
                </span>
                <span className="text-xs text-slate-700 block leading-snug">
                  Nhờ cán bộ khu dân cư đến hỗ trợ trực tiếp khi không tự làm được
                </span>
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-slate-400 group-hover:text-[#0068ff] group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          {/* 4. 1-Tap Audio Civic Issue Reporting + Digital Map */}
          <button
            type="button"
            onClick={() => {
              readText('Bác hãy bấm ghi âm phản ánh điện đường rác thải an ninh và chạm lên bản đồ để gửi ngay.');
              setCurrentScreen('civic_report');
            }}
            className="group min-h-[108px] sm:min-h-[122px] p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#0f5b52] to-[#134e4a] hover:from-[#0c4a43] hover:to-[#0f3f3c] text-white shadow-md hover:shadow-lg transition-all active:scale-[0.985] border-2 border-amber-300 text-left flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3 sm:gap-3.5">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-amber-100 text-[#0f5b52] flex items-center justify-center shrink-0 shadow-md">
                <Radio className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-200 block">
                  1 chạm · AI chép lời &amp; gắn bản đồ số
                </span>
                <span className="text-base sm:text-lg font-bold tracking-tight block leading-tight">
                  GHI ÂM PHẢN ÁNH KHU DÂN CƯ
                </span>
                <span className="text-xs text-amber-50 block leading-snug">
                  Báo sự cố điện, đường, rác thải, an ninh gửi thẳng TDP hoặc Phường
                </span>
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-amber-200 group-hover:translate-x-1 transition-transform shrink-0" />
          </button>
        </section>

        {/* Compact Emergency SOS & Neighborhood Alert Strip */}
        <section
          aria-label="Khẩn cấp SOS và Thông báo Tổ dân phố"
          className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch"
        >
          {/* 1-Tap SOS Emergency + Track SOS */}
          <div className="lg:col-span-5 flex flex-wrap sm:flex-nowrap items-stretch gap-2">
            <button
              type="button"
              onClick={() => openSosScreen()}
              className="flex-1 min-h-[48px] px-4 py-2 rounded-2xl bg-gradient-to-r from-[#b91c1c] to-[#dc2626] hover:from-[#991b1b] hover:to-[#b91c1c] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm border-2 border-amber-300 cursor-pointer transition-transform active:scale-[0.98]"
            >
              <Siren className="w-5 h-5 text-amber-300 shrink-0" />
              <span>SOS KHẨN CẤP · 113 / 114 / 115</span>
            </button>

            <button
              type="button"
              onClick={() => openSosScreen(activeSosAlert?.trackingCode || '')}
              className="min-h-[48px] px-3.5 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
              title="Theo dõi tiến trình SOS bằng mã tra cứu"
            >
              <Search className="w-4 h-4 text-amber-300" />
              <span>Theo dõi SOS</span>
            </button>
          </div>

          {/* Urgent Notification Alert Strip from TDP */}
          <button
            type="button"
            onClick={() => setIsNotificationDrawerOpen(true)}
            className={`lg:col-span-7 min-h-[48px] px-4 py-2 rounded-2xl border-2 text-left flex items-center justify-between gap-3 shadow-xs cursor-pointer transition-colors ${
              topUrgentNotice?.severity === 'khan_cap'
                ? 'bg-red-50 hover:bg-red-100 border-red-400 text-red-950'
                : topUrgentNotice
                  ? 'bg-amber-50 hover:bg-amber-100 border-amber-400 text-amber-950'
                  : 'bg-white/95 hover:bg-white border-slate-300 text-slate-800'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  topUrgentNotice?.severity === 'khan_cap'
                    ? 'bg-[#b91c1c] text-amber-200'
                    : 'bg-[#163a5f] text-amber-300'
                }`}
              >
                <BellRing className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span
                  className={`text-[11px] font-black uppercase tracking-wider block leading-none ${
                    topUrgentNotice?.severity === 'khan_cap' ? 'text-[#b91c1c]' : 'text-[#163a5f]'
                  }`}
                >
                  Thông báo khẩn từ Tổ dân phố
                  {unreadWardNotificationCount > 0 ? ` (${unreadWardNotificationCount} tin mới)` : ''}
                </span>
                <span className="text-xs sm:text-sm font-bold truncate block mt-0.5">
                  {topUrgentNotice
                    ? topUrgentNotice.title
                    : 'Chạm để xem toàn bộ thông báo từ Tổ dân phố & Phường'}
                </span>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-500 shrink-0" />
          </button>
        </section>

        {/* Secondary Compact Links for Community Rise, Catalog & Counter Map */}
        <section className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => openCommunityScreen('actions')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#0f6b58] to-[#0c5647] hover:from-[#0c5647] hover:to-[#094438] text-white border border-amber-300 shadow-xs font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
          >
            <HeartHandshake className="w-4 h-4 text-amber-300" />
            <span>Chung tay vươn lên · Học nghề &amp; Hỗ trợ</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentScreen('citizen_home')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-white/95 hover:bg-white text-slate-900 border border-slate-300 shadow-xs font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 text-[#163a5f]" />
            <span>Danh mục thủ tục</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentScreen('mindmap_view')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-white/95 hover:bg-white text-slate-900 border border-slate-300 shadow-xs font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
          >
            <Layers className="w-4 h-4 text-emerald-700" />
            <span>Sơ đồ 8 Ô &amp; Cán bộ</span>
          </button>

          <button
            type="button"
            onClick={() =>
              readText(
                `Kính chào Bác! Trên màn hình có 4 ô lớn: Hỏi trợ lý bằng giọng nói, Kiểm tra giấy tờ và in phiếu chữ to, Gọi Tổ trưởng tổ dân phố, và Ghi âm phản ánh khu dân cư. Phía dưới còn có nút SOS khẩn cấp, Thông báo từ Tổ dân phố và mục Chung tay vươn lên để đăng ký học nghề, hỗ trợ cộng đồng.`
              )
            }
            className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>Nghe hướng dẫn</span>
          </button>
        </section>
      </main>

      {/* Clean Institutional Footer */}
      <footer className="relative z-10 bg-white/95 border-t border-slate-200 py-2 px-4 sm:px-6 lg:pr-28 shadow-xs shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 gap-2">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="flex items-center gap-1.5 text-slate-800 font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#163a5f] shrink-0" />
              <span>Hỗ trợ công dân 1 chạm · Giọng nói tiếng Việt vùng miền</span>
            </span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline">
              {selectedWard.workingHours}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (isAdminLoggedIn) {
                  setCurrentScreen('admin');
                } else {
                  setIsAdminLoginModalOpen(true);
                }
              }}
              className="flex items-center gap-1.5 text-slate-600 hover:text-[#163a5f] font-semibold transition-colors cursor-pointer"
              title="Đăng nhập cán bộ quản trị"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{isAdminLoggedIn ? 'Bảng quản trị (Đã đăng nhập)' : 'Đăng nhập quản trị'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
