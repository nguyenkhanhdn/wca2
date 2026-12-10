import React, { useState } from 'react';
import {
  Building2,
  MapPin,
  Volume2,
  VolumeX,
  Eye,
  Home,
  Layers,
  Tv,
  ChevronDown,
  Check,
  ClipboardCheck,
  Users,
  Radio,
  Siren,
  BellRing
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AIAssistantIcon } from './AIAssistantIcon';
import { getDialectConfig } from '../data/regionalDialects';

export const Navbar: React.FC = () => {
  const {
    wards,
    selectedWardId,
    setSelectedWardId,
    currentScreen,
    setCurrentScreen,
    accessibility,
    setTextScale,
    setHighContrast,
    isSpeaking,
    stopAudio,
    readText,
    openAIAssistant,
    unreadWardNotificationCount,
    setIsNotificationDrawerOpen,
    openSosScreen
  } = useApp();

  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);
  const currentWard = wards.find((w) => w.id === selectedWardId) || wards[0];

  const handleTestAudio = () => {
    if (isSpeaking) {
      stopAudio();
    } else {
      const dialectCfg = getDialectConfig(currentWard.dialectProfile);
      readText(dialectCfg.navbarTestAudio(currentWard.name));
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-12 flex items-center justify-between gap-2">
        {/* Zone 1: Brand & Current Ward */}
        <div className="flex items-center gap-2 shrink-0 min-w-0">
          <button
            onClick={() => setCurrentScreen('standby')}
            className="flex items-center gap-2 text-left group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-600 to-amber-600 flex items-center justify-center text-white shadow-xs ring-1 ring-red-100 shrink-0">
              <Building2 className="w-4 h-4 text-amber-200" />
            </div>

            <div className="leading-none hidden sm:block">
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 block">
                {currentWard.name}
              </span>
              <span className="text-xs font-extrabold text-slate-900 group-hover:text-red-700 transition-colors whitespace-nowrap">
                Phục vụ hành chính công
              </span>
            </div>
          </button>

          {/* Ward Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsWardDropdownOpen(!isWardDropdownOpen)}
              className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors border border-slate-200 cursor-pointer"
              title="Đổi Phường/Xã"
            >
              <MapPin className="w-3 h-3 text-red-600 shrink-0" />
              <span className="max-w-[96px] truncate">{currentWard.name}</span>
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
            </button>

            {isWardDropdownOpen && (
              <div
                className="absolute left-0 mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-fade-in"
                onMouseLeave={() => setIsWardDropdownOpen(false)}
              >
                <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  Chọn Phường / Xã tiếp nhận
                </div>
                {wards.map((ward) => (
                  <button
                    key={ward.id}
                    onClick={() => {
                      setSelectedWardId(ward.id);
                      setIsWardDropdownOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer ${
                      ward.id === selectedWardId ? 'font-bold text-red-700 bg-red-50/50' : 'text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{ward.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {ward.district} · {getDialectConfig(ward.dialectProfile).shortLabel}
                      </div>
                    </div>
                    {ward.id === selectedWardId && <Check className="w-4 h-4 text-red-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Zone 2: Navigation Links (Compact single-line text links) */}
        <nav className="hidden lg:flex items-center gap-3 xl:gap-4 text-xs font-semibold text-slate-600 shrink-0">
          <button
            onClick={() => setCurrentScreen('precheck_guide')}
            className={`flex items-center gap-1 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentScreen === 'precheck_guide' ? 'text-red-700 font-bold border-b-2 border-red-700' : 'hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Kiểm tra giấy tờ</span>
          </button>

          <button
            onClick={() => setCurrentScreen('tdp_connect')}
            className={`flex items-center gap-1 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentScreen === 'tdp_connect' ? 'text-red-700 font-bold border-b-2 border-red-700' : 'hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Gọi Tổ dân phố</span>
          </button>

          <button
            onClick={() => setCurrentScreen('civic_report')}
            className={`flex items-center gap-1 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentScreen === 'civic_report' ? 'text-red-700 font-bold border-b-2 border-red-700' : 'hover:text-slate-900'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Phản ánh &amp; Bản đồ</span>
          </button>

          <button
            onClick={() => setCurrentScreen('citizen_home')}
            className={`flex items-center gap-1 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentScreen === 'citizen_home' ? 'text-red-700 font-bold border-b-2 border-red-700' : 'hover:text-slate-900'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>Danh mục</span>
          </button>

          <button
            onClick={() => setCurrentScreen('mindmap_view')}
            className={`flex items-center gap-1 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentScreen === 'mindmap_view' ? 'text-red-700 font-bold border-b-2 border-red-700' : 'hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Sơ đồ ô</span>
          </button>

          <button
            onClick={() => setCurrentScreen('standby')}
            className="flex items-center gap-1 py-1 transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 cursor-pointer"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>1 chạm</span>
          </button>
        </nav>

        {/* Zone 3: Accessibility & Voice */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
            <button
              onClick={() => setTextScale('normal')}
              className={`px-1.5 py-0.5 text-[11px] font-bold rounded-md transition-colors cursor-pointer ${
                accessibility.textScale === 'normal'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Cỡ chữ tiêu chuẩn"
            >
              A
            </button>
            <button
              onClick={() => setTextScale('large')}
              className={`px-1.5 py-0.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                accessibility.textScale === 'large'
                  ? 'bg-white text-red-700 shadow-xs ring-1 ring-red-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Cỡ chữ to (Khuyên dùng cho người già)"
            >
              A+
            </button>
            <button
              onClick={() => setTextScale('xlarge')}
              className={`px-1.5 py-0.5 text-xs font-extrabold rounded-md transition-colors cursor-pointer ${
                accessibility.textScale === 'xlarge'
                  ? 'bg-white text-red-800 shadow-xs ring-1 ring-red-300'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Cỡ chữ rất to"
            >
              A++
            </button>
          </div>

          <button
            onClick={() => setHighContrast(!accessibility.highContrast)}
            className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors border cursor-pointer ${
              accessibility.highContrast
                ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-xs'
                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
            }`}
            title="Bật/Tắt chế độ tương phản cao"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => openSosScreen()}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 shadow-xs transition-all active:scale-95 cursor-pointer whitespace-nowrap ${
              currentScreen === 'sos_emergency'
                ? 'bg-red-800 text-amber-300 ring-2 ring-amber-400'
                : 'bg-[#dc2626] hover:bg-[#b91c1c] text-white'
            }`}
            title="Mở SOS khẩn cấp & Theo dõi cứu hộ"
          >
            <Siren className="w-3.5 h-3.5 text-amber-200" />
            <span>SOS</span>
          </button>

          <button
            onClick={() => setIsNotificationDrawerOpen(true)}
            className="relative px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 transition-colors cursor-pointer whitespace-nowrap"
            title="Thông báo khẩn từ Tổ dân phố"
          >
            <BellRing className="w-3.5 h-3.5 text-[#be111a]" />
            {unreadWardNotificationCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#be111a] text-white text-[10px] font-black leading-tight">
                {unreadWardNotificationCount}
              </span>
            )}
          </button>

          <button
            onClick={() => openAIAssistant(undefined, true)}
            className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs bg-gradient-to-r from-[#be111a] to-[#990e15] hover:from-red-600 hover:to-[#be111a] text-white transition-all active:scale-95 cursor-pointer whitespace-nowrap"
            title="Mở Trợ lý AI Giọng nói"
          >
            <AIAssistantIcon className="w-3.5 h-3.5 text-white" />
            <span className="hidden sm:inline">Trợ lý AI</span>
          </button>

          <button
            onClick={handleTestAudio}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs transition-colors cursor-pointer whitespace-nowrap ${
              isSpeaking
                ? 'bg-red-600 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
            title={isSpeaking ? 'Dừng đọc giọng nói' : 'Thử giọng nói hướng dẫn'}
          >
            {isSpeaking ? (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Dừng</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Loa đọc</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
