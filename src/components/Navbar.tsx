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
  BellRing,
  Menu,
  X,
  HeartHandshake,
  Compass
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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const currentWard = wards.find((w) => w.id === selectedWardId) || wards[0];

  const handleTestAudio = () => {
    if (isSpeaking) {
      stopAudio();
    } else {
      const dialectCfg = getDialectConfig(currentWard.dialectProfile);
      readText(dialectCfg.navbarTestAudio(currentWard.name));
    }
  };

  const navItems = [
    {
      id: 'precheck_guide' as const,
      label: 'Kiểm tra',
      fullLabel: 'Kiểm tra giấy tờ',
      icon: ClipboardCheck
    },
    {
      id: 'tdp_connect' as const,
      label: 'Tổ DP',
      fullLabel: 'Gọi Tổ dân phố',
      icon: Users
    },
    {
      id: 'civic_report' as const,
      label: 'Phản ánh',
      fullLabel: 'Phản ánh & Bản đồ',
      icon: Radio
    },
    {
      id: 'gis_map' as const,
      label: 'GIS',
      fullLabel: 'Bản đồ GIS',
      icon: Compass
    },
    {
      id: 'community_rise' as const,
      label: 'Chung tay',
      fullLabel: 'Chung tay vươn lên',
      icon: HeartHandshake
    },
    {
      id: 'citizen_home' as const,
      label: 'Danh mục',
      fullLabel: 'Danh mục thủ tục',
      icon: Home
    },
    {
      id: 'mindmap_view' as const,
      label: 'Sơ đồ ô',
      fullLabel: 'Sơ đồ các ô',
      icon: Layers
    },
    {
      id: 'standby' as const,
      label: '1 chạm',
      fullLabel: 'Màn hình chờ 1 chạm',
      icon: Tv,
      hideOnXl: true
    }
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-4 h-12 flex items-center justify-between gap-2 min-w-0">
        {/* Zone 1: Brand & Current Ward */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink">
          <button
            onClick={() => setCurrentScreen('standby')}
            className="flex items-center gap-2 text-left group cursor-pointer shrink-0"
            title="Về màn hình chờ 1 chạm"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#163a5f] to-[#1e4d7a] flex items-center justify-center text-white shadow-xs ring-1 ring-sky-100 shrink-0">
              <Building2 className="w-4 h-4 text-amber-300" />
            </div>

            <div className="leading-none hidden 2xl:block">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#163a5f] block">
                {currentWard.name}
              </span>
              <span className="text-xs font-extrabold text-slate-900 group-hover:text-[#163a5f] transition-colors whitespace-nowrap">
                Phục vụ hành chính công
              </span>
            </div>
          </button>

          {/* Ward Switcher Dropdown */}
          <div className="relative min-w-0">
            <button
              onClick={() => {
                setIsWardDropdownOpen(!isWardDropdownOpen);
                setIsMobileMenuOpen(false);
              }}
              className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors border border-slate-200 cursor-pointer max-w-[min(140px,100%)] max-sm:px-1"
              title="Đổi Phường/Xã"
            >
              <MapPin className="hidden sm:block w-3 h-3 text-[#163a5f] shrink-0" />
              <span className="truncate"><span className="sm:hidden">{currentWard.name.replace(/^(Phường|Xã) +/, "")}</span><span className="hidden sm:inline">{currentWard.name}</span></span>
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
                      ward.id === selectedWardId ? 'font-bold text-[#163a5f] bg-sky-50/70' : 'text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{ward.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {ward.district} · {getDialectConfig(ward.dialectProfile).shortLabel}
                      </div>
                    </div>
                    {ward.id === selectedWardId && <Check className="w-4 h-4 text-[#163a5f]" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Zone 2: Navigation Links (Fits comfortably on >= xl without overflowing) */}
        <nav className="hidden xl:flex items-center gap-2 2xl:gap-3 text-xs font-semibold text-slate-600 min-w-0">
          {navItems.map((item) => {
            const IconComp = item.icon;
            const isActive = currentScreen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentScreen(item.id)}
                title={item.fullLabel}
                className={`${item.hideOnXl ? 'hidden 2xl:flex' : 'flex'} items-center gap-1 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive ? 'text-[#163a5f] font-bold border-b-2 border-[#163a5f]' : 'hover:text-slate-900'
                }`}
              >
                <IconComp className="w-3.5 h-3.5 shrink-0" />
                <span className="2xl:hidden">{item.label}</span>
                <span className="hidden 2xl:inline">{item.fullLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Accessibility, SOS, Alerts, AI & Voice */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Mobile / Tablet / <1280px Navigation Menu Trigger */}
          <div className="relative xl:hidden">
            <button
              onClick={() => {
                setIsMobileMenuOpen(!isMobileMenuOpen);
                setIsWardDropdownOpen(false);
              }}
              className="px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 cursor-pointer"
              title="Mở danh sách trang chức năng"
            >
              {isMobileMenuOpen ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Menu</span>
            </button>

            {isMobileMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50">
                <div className="px-3 py-1.5 text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  Chuyển nhanh màn hình
                </div>
                {navItems.map((item) => {
                  const IconComp = item.icon;
                  const isActive = currentScreen === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setCurrentScreen(item.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center gap-2 hover:bg-slate-50 cursor-pointer ${
                        isActive ? 'font-black text-[#163a5f] bg-sky-50/80' : 'font-semibold text-slate-700'
                      }`}
                    >
                      <IconComp className="w-4 h-4 shrink-0" />
                      <span>{item.fullLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="hidden sm:flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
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
                  ? 'bg-white text-[#163a5f] shadow-xs ring-1 ring-sky-200'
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
                  ? 'bg-white text-[#102c48] shadow-xs ring-1 ring-sky-300'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Cỡ chữ rất to"
            >
              A++
            </button>
          </div>

          <button
            onClick={() => setHighContrast(!accessibility.highContrast)}
            className={`hidden md:flex px-2 py-1 rounded-lg text-[11px] font-bold items-center gap-1 transition-colors border cursor-pointer ${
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
            className={`px-2 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 shadow-xs transition-all active:scale-95 cursor-pointer whitespace-nowrap ${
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
            <BellRing className="w-3.5 h-3.5 text-amber-700" />
            {unreadWardNotificationCount > 0 && (
              <span className="px-1 rounded-full bg-amber-600 text-white text-[10px] font-black leading-tight">
                {unreadWardNotificationCount}
              </span>
            )}
          </button>

          <button
            onClick={() => openAIAssistant(undefined, true)}
            className="px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs bg-gradient-to-r from-[#163a5f] to-[#1e4d7a] hover:from-[#1d4ed8] hover:to-[#163a5f] text-white transition-all active:scale-95 cursor-pointer whitespace-nowrap"
            title="Mở Trợ lý AI Giọng nói"
          >
            <AIAssistantIcon className="w-3.5 h-3.5 text-white" />
            <span className="hidden md:inline">Trợ lý AI</span>
          </button>

          <button
            onClick={handleTestAudio}
            className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs transition-colors cursor-pointer whitespace-nowrap ${
              isSpeaking
                ? 'bg-amber-600 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
            title={isSpeaking ? 'Dừng đọc giọng nói' : 'Thử giọng nói hướng dẫn'}
          >
            {isSpeaking ? (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Dừng</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Loa đọc</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
