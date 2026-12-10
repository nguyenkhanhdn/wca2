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
  Layers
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
    <div className="text-center md:text-right bg-black/25 backdrop-blur-md px-5 py-2 rounded-2xl border border-white/20 shadow-inner shrink-0">
      <div className="text-xl sm:text-2xl lg:text-3xl font-mono font-black text-amber-300 tabular-nums tracking-wider whitespace-nowrap">
        {timeStr}
      </div>
      <div className="text-[11px] sm:text-xs font-semibold text-white/95 mt-0.5 whitespace-nowrap">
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
    setIsAdminLoginModalOpen
  } = useApp();

  const [imgError, setImgError] = useState(false);

  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-[#f4f6f9] text-slate-900 overflow-hidden">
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
      <header className="relative z-10 bg-gradient-to-r from-[#861419] via-[#9f191f] to-[#861419] text-white shadow-md border-b-3 border-[#ca8a04] px-4 sm:px-8 py-2.5 sm:py-3 shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 text-center md:text-left">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-[#be111a] to-[#7f0b11] flex items-center justify-center shadow-lg ring-2 ring-amber-300 shrink-0">
              <Landmark className="w-6 h-6 sm:w-7 sm:h-7 text-amber-300" />
            </div>

            <div>
              <h1 className="text-base sm:text-xl lg:text-2xl font-black text-white tracking-tight uppercase">
                TRUNG TÂM PHỤC VỤ HÀNH CHÍNH CÔNG
              </h1>
              <p className="text-xs sm:text-sm text-amber-100 flex flex-wrap items-center justify-center md:justify-start gap-x-2 gap-y-0.5 mt-0.5">
                <span className="flex items-center gap-1 font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>UBND {selectedWard.name} · {selectedWard.address}</span>
                </span>
                <span aria-hidden="true">·</span>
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
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-black/25 text-white border border-white/25 text-xs sm:text-sm font-bold focus:outline-none cursor-pointer"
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
      <main className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-8 py-5 sm:py-7 flex-1 flex flex-col justify-center gap-5 sm:gap-6">
        {/* Senior-Friendly Welcome Prompt */}
        <section className="text-center space-y-2 max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 tracking-tight leading-tight">
            Kính chào Bác! Bác muốn làm gì hôm nay?
          </h2>
          <p className="text-sm sm:text-base lg:text-lg font-semibold text-slate-700 leading-relaxed">
            Chạm trực tiếp vào 1 trong 4 ô lớn bên dưới để nói chuyện, kiểm tra giấy tờ, nhờ Tổ dân phố hoặc ghi âm phản ánh khu dân cư.
          </p>
        </section>

        {/* 4 Direct 1-Tap Action Cards */}
        <section
          aria-label="Các chức năng một chạm cho người dân"
          className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
        >
          {/* 1. 1-Tap Voice AI Assistant */}
          <button
            type="button"
            onClick={() => openAIAssistant(undefined, true)}
            className="group min-h-[136px] sm:min-h-[156px] p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#9b0e15] to-[#be111a] hover:from-[#850c12] hover:to-[#a50f17] text-white shadow-lg hover:shadow-xl transition-all active:scale-[0.985] border-2 border-amber-300 text-left flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-amber-400 text-[#861419] flex items-center justify-center shrink-0 shadow-md">
                <Mic className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-200 block">
                  1 chạm · Nói tự nhiên tiếng địa phương
                </span>
                <span className="text-lg sm:text-2xl font-black tracking-tight block leading-snug">
                  HỎI TRỢ LÝ BẰNG GIỌNG NÓI
                </span>
                <span className="text-xs sm:text-sm text-amber-50/95 block leading-snug">
                  Nói việc Bác cần làm, trợ lý đọc to hướng dẫn dễ hiểu
                </span>
              </div>
            </div>
            <ChevronRight className="w-7 h-7 text-amber-300 group-hover:translate-x-1 transition-transform shrink-0" />
          </button>

          {/* 2. 1-Tap Document Pre-Check & Large-Print Sheet */}
          <button
            type="button"
            onClick={() => {
              readText('Bác hãy chọn thủ tục để kiểm tra trước giấy tờ cần mang và in phiếu chữ to nhé.');
              setCurrentScreen('precheck_guide');
            }}
            className="group min-h-[136px] sm:min-h-[156px] p-5 sm:p-6 rounded-3xl bg-white/95 hover:bg-white text-slate-950 shadow-lg hover:shadow-xl transition-all active:scale-[0.985] border-2 border-slate-300 hover:border-[#be111a] text-left flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-md">
                <ClipboardCheck className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 block">
                  1 chạm · Tránh đi lại nhiều lần
                </span>
                <span className="text-lg sm:text-2xl font-black tracking-tight block leading-snug text-slate-950">
                  KIỂM TRA GIẤY TỜ &amp; IN PHIẾU CHỮ TO
                </span>
                <span className="text-xs sm:text-sm text-slate-700 block leading-snug">
                  Đánh dấu giấy tờ mang theo và in phiếu chữ lớn cầm tay
                </span>
              </div>
            </div>
            <ChevronRight className="w-7 h-7 text-slate-400 group-hover:text-[#be111a] group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          {/* 3. 1-Tap Connect Tổ trưởng TDP / Tổ CNSCĐ */}
          <button
            type="button"
            onClick={() => {
              readText('Bác hãy chọn Tổ dân phố để nhắn Zalo, SMS hoặc gọi trực tiếp Tổ trưởng đến hỗ trợ.');
              setCurrentScreen('tdp_connect');
            }}
            className="group min-h-[136px] sm:min-h-[156px] p-5 sm:p-6 rounded-3xl bg-white/95 hover:bg-white text-slate-950 shadow-lg hover:shadow-xl transition-all active:scale-[0.985] border-2 border-slate-300 hover:border-[#0068ff] text-left flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#0068ff] text-white flex items-center justify-center shrink-0 shadow-md">
                <Users className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0068ff] block">
                  1 chạm · Kết nối Zalo / SMS / Gọi ngay
                </span>
                <span className="text-lg sm:text-2xl font-black tracking-tight block leading-snug text-slate-950">
                  GỌI TỔ TRƯỞNG TDP &amp; TỔ CÔNG NGHỆ SỐ
                </span>
                <span className="text-xs sm:text-sm text-slate-700 block leading-snug">
                  Nhờ cán bộ khu dân cư đến hỗ trợ trực tiếp khi không tự làm được
                </span>
              </div>
            </div>
            <ChevronRight className="w-7 h-7 text-slate-400 group-hover:text-[#0068ff] group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          {/* 4. 1-Tap Audio Civic Issue Reporting + Digital Map */}
          <button
            type="button"
            onClick={() => {
              readText('Bác hãy bấm ghi âm phản ánh điện đường rác thải an ninh và chạm lên bản đồ để gửi ngay.');
              setCurrentScreen('civic_report');
            }}
            className="group min-h-[136px] sm:min-h-[156px] p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#b45309] to-[#c2410c] hover:from-[#92400e] hover:to-[#9a3412] text-white shadow-lg hover:shadow-xl transition-all active:scale-[0.985] border-2 border-amber-300 text-left flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-amber-100 text-[#9a3412] flex items-center justify-center shrink-0 shadow-md">
                <Radio className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-200 block">
                  1 chạm · AI chép lời &amp; gắn bản đồ số
                </span>
                <span className="text-lg sm:text-2xl font-black tracking-tight block leading-snug">
                  GHI ÂM PHẢN ÁNH KHU DÂN CƯ
                </span>
                <span className="text-xs sm:text-sm text-amber-50 block leading-snug">
                  Báo sự cố điện, đường, rác thải, an ninh gửi thẳng TDP hoặc Phường
                </span>
              </div>
            </div>
            <ChevronRight className="w-7 h-7 text-amber-200 group-hover:translate-x-1 transition-transform shrink-0" />
          </button>
        </section>

        {/* Secondary Compact Links for Catalog & Counter Map */}
        <section className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => setCurrentScreen('citizen_home')}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-white/95 hover:bg-white text-slate-900 border border-slate-300 shadow-xs font-bold text-sm flex items-center gap-2 cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 text-[#be111a]" />
            <span>Xem toàn bộ danh mục thủ tục hành chính</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentScreen('mindmap_view')}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-white/95 hover:bg-white text-slate-900 border border-slate-300 shadow-xs font-bold text-sm flex items-center gap-2 cursor-pointer"
          >
            <Layers className="w-4 h-4 text-emerald-700" />
            <span>Sơ đồ 8 Ô &amp; Cán bộ tiếp nhận</span>
          </button>

          <button
            type="button"
            onClick={() =>
              readText(
                `Kính chào Bác! Trên màn hình có 4 ô lớn: Hỏi trợ lý bằng giọng nói, Kiểm tra giấy tờ và in phiếu chữ to, Gọi Tổ trưởng tổ dân phố, và Ghi âm phản ánh khu dân cư. Bác muốn dùng mục nào chỉ cần chạm 1 lần vào ô đó.`
              )
            }
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs font-bold text-sm flex items-center gap-2 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>Nghe hướng dẫn màn hình này</span>
          </button>
        </section>
      </main>

      {/* Clean Institutional Footer */}
      <footer className="relative z-10 bg-white/95 border-t border-slate-200 py-2.5 sm:py-3 px-4 sm:px-8 lg:pr-28 shadow-xs shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 gap-3">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <span className="flex items-center gap-1.5 text-slate-800 font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#be111a] shrink-0" />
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
              className="flex items-center gap-1.5 text-slate-600 hover:text-[#be111a] font-semibold transition-colors cursor-pointer"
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
