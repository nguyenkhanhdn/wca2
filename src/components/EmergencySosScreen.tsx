import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  PhoneCall,
  Siren,
  MapPin,
  LocateFixed,
  Loader2,
  XCircle,
  CheckCircle2,
  Search,
  Clock,
  ShieldAlert,
  Truck,
  UserCheck,
  Volume2,
  VolumeX,
  Copy,
  Send,
  ChevronRight,
  Lock
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SosAlert, SosIncidentType, SosStatus } from '../types';
import {
  SOS_INCIDENT_META,
  SOS_STATUS_LABELS,
  findNearestGroup,
  getWardMapConfig
} from '../data/residentialData';
import { WardDigitalMap } from './WardDigitalMap';

const INCIDENT_ORDER: SosIncidentType[] = [
  'y_te',
  'chay_no',
  'an_ninh',
  'ngap_lut',
  'ho_tro_khan'
];

const SOS_PROGRESS_STEPS: SosStatus[] = [
  'da_tiep_nhan',
  'da_dieu_phoi',
  'dang_di_chuyen',
  'da_den_noi',
  'da_xu_ly'
];

function IncidentIllustration({ type }: { type: SosIncidentType }) {
  switch (type) {
    case 'y_te':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#fee2e2" stroke="#dc2626" strokeWidth="2.5" />
          <rect x="27" y="16" width="10" height="32" rx="2.5" fill="#dc2626" />
          <rect x="16" y="27" width="32" height="10" rx="2.5" fill="#dc2626" />
        </svg>
      );
    case 'chay_no':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#ffedd5" stroke="#ea580c" strokeWidth="2.5" />
          <path
            d="M34 14c2 8-4 12-4 18 0 3 2 5 5 5 4 0 6-4 5-8 5 4 8 9 8 15 0 8-7 12-16 12s-16-6-16-14c0-9 7-17 18-28z"
            fill="#ea580c"
          />
          <path d="M32 34c3 3 4 6 4 9a4 4 0 1 1-8 0c0-3 2-6 4-9z" fill="#fde047" />
        </svg>
      );
    case 'an_ninh':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#e0e7ff" stroke="#3730a3" strokeWidth="2.5" />
          <path
            d="M32 13l16 6v13c0 10.5-6.8 18.4-16 21-9.2-2.6-16-10.5-16-21V19l16-6z"
            fill="#3730a3"
          />
          <rect x="30" y="22" width="4" height="14" rx="2" fill="#fde047" />
          <circle cx="32" cy="41" r="2.5" fill="#fde047" />
        </svg>
      );
    case 'ngap_lut':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />
          <path d="M18 35l14-14 14 14v12H18V35z" fill="#92400e" />
          <path d="M14 44q6-4 12 0t12 0 12 0" fill="none" stroke="#0284c7" strokeWidth="4" strokeLinecap="round" />
          <path d="M14 51q6-4 12 0t12 0 12 0" fill="none" stroke="#0369a1" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'ho_tro_khan':
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#ffe4e6" stroke="#be123c" strokeWidth="2.5" />
          <circle cx="32" cy="21" r="6" fill="#be123c" />
          <path
            d="M24 31h14l6 10-4 2-4-6-3 13h-5l2-10-8 8-3-3 7-9-2-5z"
            fill="#be123c"
          />
        </svg>
      );
  }
}

function getWardPrefix(wardId: string): string {
  if (wardId.includes('sontra')) return 'ST';
  if (wardId.includes('tamky')) return 'QN';
  if (wardId.includes('thuanhoa')) return 'HU';
  return 'PX';
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return iso;
  }
}

export const EmergencySosScreen: React.FC = () => {
  const {
    selectedWard,
    currentWardGroups,
    sosAlerts,
    currentWardSosAlerts,
    addSosAlert,
    sosFocusTrackingCode,
    clearSosFocusTrackingCode,
    setCurrentScreen,
    openAdminTab,
    readText,
    stopAudio,
    isSpeaking
  } = useApp();

  const [activeMode, setActiveMode] = useState<'send' | 'track'>(
    sosFocusTrackingCode ? 'track' : 'send'
  );

  // GPS & location state
  const mapConfig = getWardMapConfig(selectedWard.id);
  const [selectedGroupId, setSelectedGroupId] = useState<string>(currentWardGroups[0]?.id || '');
  const [coords, setCoords] = useState<{ lat: number; lng: number; mapX: number; mapY: number; accuracy?: number }>({
    lat: currentWardGroups[0]?.lat || mapConfig.centerLat,
    lng: currentWardGroups[0]?.lng || mapConfig.centerLng,
    mapX: currentWardGroups[0]?.mapX || 50,
    mapY: currentWardGroups[0]?.mapY || 50
  });
  const [gpsState, setGpsState] = useState<'locating' | 'ready' | 'fallback'>('locating');
  const [gpsStatusNote, setGpsStatusNote] = useState<string>('Đang tự động lấy tọa độ GPS...');
  const [locationLabel, setLocationLabel] = useState<string>(
    currentWardGroups[0]
      ? `${currentWardGroups[0].areaDescription} · ${currentWardGroups[0].name}`
      : `Khu vực ${selectedWard.name}`
  );
  const [reporterName, setReporterName] = useState<string>('');
  const [reporterPhone, setReporterPhone] = useState<string>('');
  const [note, setNote] = useState<string>('');

  // 5-second countdown safety mechanism
  const [pendingIncident, setPendingIncident] = useState<SosIncidentType | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(5);
  const [justSentAlert, setJustSentAlert] = useState<SosAlert | null>(null);
  const [quickCallNotice, setQuickCallNotice] = useState<string | null>(null);

  // Tracking state
  const [searchCode, setSearchCode] = useState<string>(
    sosFocusTrackingCode || currentWardSosAlerts[0]?.trackingCode || ''
  );
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const selectedGroup =
    currentWardGroups.find((g) => g.id === selectedGroupId) || currentWardGroups[0];

  // Auto sync tracking code from global focus trigger
  useEffect(() => {
    if (sosFocusTrackingCode) {
      setActiveMode('track');
      setSearchCode(sosFocusTrackingCode);
      clearSosFocusTrackingCode();
    }
  }, [sosFocusTrackingCode, clearSosFocusTrackingCode]);

  // Reset selected group when ward changes
  useEffect(() => {
    if (currentWardGroups.length > 0 && !currentWardGroups.some((g) => g.id === selectedGroupId)) {
      const first = currentWardGroups[0];
      setSelectedGroupId(first.id);
      setLocationLabel(`${first.areaDescription} · ${first.name}`);
      setCoords({
        lat: first.lat,
        lng: first.lng,
        mapX: first.mapX,
        mapY: first.mapY
      });
    }
  }, [selectedWard.id, currentWardGroups, selectedGroupId]);

  const acquireGps = () => {
    if (!navigator.geolocation) {
      setGpsState('fallback');
      setGpsStatusNote('Thiết bị không bật GPS — dùng vị trí Tổ dân phố đang chọn.');
      return;
    }
    setGpsState('locating');
    setGpsStatusNote('Đang dò vị trí GPS hiện tại để gửi kèm SOS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy = Math.round(pos.coords.accuracy || 20);
        const rawX = 50 + ((lng - mapConfig.centerLng) / mapConfig.lngSpan) * 100;
        const rawY = 50 - ((lat - mapConfig.centerLat) / mapConfig.latSpan) * 100;
        const mapX = Math.max(8, Math.min(92, Math.round(rawX * 10) / 10));
        const mapY = Math.max(10, Math.min(90, Math.round(rawY * 10) / 10));
        const nearest = findNearestGroup(currentWardGroups, mapX, mapY);

        setCoords({ lat, lng, mapX, mapY, accuracy });
        if (nearest) {
          setSelectedGroupId(nearest.id);
          setLocationLabel(`Tọa độ GPS gần ${nearest.name} (${nearest.areaDescription})`);
        } else {
          setLocationLabel(`Tọa độ GPS (${lat}, ${lng}) tại ${selectedWard.name}`);
        }
        setGpsState('ready');
        setGpsStatusNote(`Đã khóa GPS chính xác ±${accuracy}m`);
      },
      () => {
        setGpsState('fallback');
        setGpsStatusNote('Không lấy được GPS trực tiếp — dùng vị trí Tổ dân phố hoặc chạm bản đồ.');
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  useEffect(() => {
    acquireGps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWard.id]);

  const dispatchSosNow = (incidentType: SosIncidentType) => {
    const now = new Date().toISOString();
    const meta = SOS_INCIDENT_META[incidentType];
    const prefix = getWardPrefix(selectedWard.id);
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const trackingCode = `SOS-${prefix}-${randomNum}`;

    const matchedTeam =
      incidentType === 'ho_tro_khan' && selectedGroup
        ? `${selectedGroup.leaderRole || 'Tổ trưởng'} ${selectedGroup.leaderName} (${selectedGroup.name})`
        : `${meta.defaultTeam} · ${selectedWard.name}`;

    const matchedPhone =
      incidentType === 'ho_tro_khan' && selectedGroup
        ? selectedGroup.leaderPhone
        : meta.recommendedHotline === 'Tổ trưởng'
          ? selectedGroup?.leaderPhone || selectedWard.hotline
          : meta.recommendedHotline;

    const newAlert: SosAlert = {
      id: `sos-${Date.now()}`,
      trackingCode,
      wardId: selectedWard.id,
      groupId: selectedGroup?.id,
      groupName: selectedGroup?.name,
      incidentType,
      reporterName: reporterName.trim() || 'Công dân gửi qua Kiosk 1 chạm',
      reporterPhone: reporterPhone.trim() || undefined,
      note: note.trim() || meta.description,
      lat: coords.lat,
      lng: coords.lng,
      mapX: coords.mapX,
      mapY: coords.mapY,
      locationLabel: locationLabel.trim() || `Vị trí tại ${selectedWard.name}`,
      gpsAccuracyMeters: coords.accuracy,
      status: 'da_tiep_nhan',
      assignedTeam: matchedTeam,
      teamContactPhone: matchedPhone,
      etaMinutes: 6,
      createdAt: now,
      updatedAt: now,
      timeline: [
        {
          status: 'da_tiep_nhan',
          label: `Đã nhận SOS (${meta.shortLabel}) kèm vị trí GPS (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
          timestamp: now,
          actor: 'Hệ thống SOS khẩn cấp'
        }
      ]
    };

    addSosAlert(newAlert);
    setPendingIncident(null);
    setJustSentAlert(newAlert);
    setSearchCode(trackingCode);
    readText(
      `Đã gửi tín hiệu SOS khẩn cấp thành công! Mã tra cứu của Bác là ${trackingCode
        .split('')
        .join(' ')}. ${matchedTeam} đã nhận vị trí của Bác.`
    );
  };

  // 5-second countdown effect
  useEffect(() => {
    if (!pendingIncident) return;
    if (countdownSeconds <= 0) {
      dispatchSosNow(pendingIncident);
      return;
    }
    const timer = setTimeout(() => {
      setCountdownSeconds((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingIncident, countdownSeconds]);

  const startSosCountdown = (type: SosIncidentType) => {
    setJustSentAlert(null);
    setPendingIncident(type);
    setCountdownSeconds(5);
    const meta = SOS_INCIDENT_META[type];
    readText(
      `Đang chuẩn bị gửi SOS ${meta.shortLabel} sau 5 giây. Nếu bấm nhầm, Bác hãy chạm nút Hủy ngay.`
    );
  };

  const cancelSosCountdown = () => {
    setPendingIncident(null);
    setCountdownSeconds(5);
    stopAudio();
    readText('Đã hủy gửi SOS theo yêu cầu của Bác.');
  };

  const trackedAlert = useMemo(() => {
    const clean = searchCode.trim().toUpperCase();
    if (!clean) {
      return justSentAlert || currentWardSosAlerts[0] || null;
    }
    return (
      sosAlerts.find((a) => a.trackingCode.toUpperCase() === clean) ||
      sosAlerts.find((a) => a.trackingCode.toUpperCase().includes(clean)) ||
      null
    );
  }, [searchCode, sosAlerts, currentWardSosAlerts, justSentAlert]);

  const handleCopyCode = (code: string) => {
    try {
      navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const leaderCleanDigits = (selectedGroup?.leaderPhone || selectedWard.hotline).replace(/\D/g, '');

  return (
    <div className="min-h-screen bg-[#f4f6f9] pb-16">
      {/* Urgent Header */}
      <div className="bg-gradient-to-r from-[#8b0000] via-[#b91c1c] to-[#8b0000] text-white border-b-4 border-amber-400 px-4 sm:px-6 py-4 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentScreen('standby')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-black/25 hover:bg-black/40 text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300" />
              <span>Màn hình chờ</span>
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight flex items-center gap-2">
                <Siren className="w-6 h-6 text-amber-300 shrink-0" />
                <span>SOS KHẨN CẤP &amp; THEO DÕI CỨU HỘ 24/7</span>
              </h1>
              <p className="text-xs sm:text-sm text-amber-100">
                UBND {selectedWard.name} · Chọn sự cố bằng hình · Đếm ngược 5 giây chống bấm nhầm · Gửi kèm GPS
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openAdminTab('sos_alerts')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-4 h-4 text-amber-300" />
              <span>Điều phối SOS (Quản trị)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                isSpeaking
                  ? stopAudio()
                  : readText(
                      'Nếu gặp nguy cấp, Bác chạm vào hình loại sự cố bên trái để gửi SOS kèm vị trí sau 5 giây, hoặc chạm thẳng nút gọi nhanh 113, 114, 115 và Tổ trưởng ở bên phải.'
                    )
              }
              className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${
                isSpeaking ? 'bg-slate-900 text-white' : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
              }`}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{isSpeaking ? 'Dừng đọc' : 'Nghe hướng dẫn'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        <div className="inline-flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveMode('send')}
            className={`min-h-[46px] px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-colors cursor-pointer ${
              activeMode === 'send'
                ? 'bg-[#b91c1c] text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Siren className="w-4 h-4" />
            <span>1. Gửi SOS khẩn cấp (5 giây hủy)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('track')}
            className={`min-h-[46px] px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-colors cursor-pointer ${
              activeMode === 'track'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Search className="w-4 h-4 text-amber-400" />
            <span>2. Theo dõi tiến trình SOS bằng mã ({currentWardSosAlerts.length})</span>
          </button>
        </div>
      </div>

      {/* Main Content Grid: Left Interactive SOS/Tracking + Right Persistent 113/114/115 & Tổ trưởng */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: SEND SOS OR TRACK SOS */}
        <div className="lg:col-span-8 space-y-5">
          {activeMode === 'send' ? (
            <>
              {/* 5-Second Countdown Safety Overlay Banner */}
              {pendingIncident && (
                <section
                  aria-live="assertive"
                  className="bg-red-950 text-white rounded-3xl p-6 sm:p-7 border-4 border-amber-400 shadow-xl space-y-5 animate-pulse"
                >
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-20 rounded-full bg-amber-400 text-red-950 font-black text-4xl flex items-center justify-center shrink-0 border-4 border-white shadow-lg tabular-nums">
                        {countdownSeconds}
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300 block">
                          Đếm ngược an toàn · Chống bấm nhầm
                        </span>
                        <h2 className="text-lg sm:text-xl font-bold text-white">
                          Sắp gửi SOS: {SOS_INCIDENT_META[pendingIncident].shortLabel}
                        </h2>
                        <p className="text-xs sm:text-sm text-amber-100">
                          Kèm tọa độ GPS ({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}) tới trực ban {selectedWard.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={cancelSosCountdown}
                        className="min-h-[60px] px-6 py-3 rounded-2xl bg-white hover:bg-slate-100 text-red-900 font-black text-base sm:text-lg flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                      >
                        <XCircle className="w-6 h-6 text-red-600" />
                        <span>HỦY NGAY (BẤM NHẦM)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => dispatchSosNow(pendingIncident)}
                        className="min-h-[60px] px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                      >
                        <Send className="w-5 h-5" />
                        <span>Gửi ngay lập tức</span>
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* Confirmation Card after SOS Sent */}
              {justSentAlert && !pendingIncident && (
                <section className="bg-emerald-50 rounded-3xl p-5 sm:p-6 border-2 border-emerald-500 shadow-md space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-8 h-8 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-emerald-800 block">
                          Đã phát tín hiệu SOS thành công
                        </span>
                        <h2 className="text-lg font-bold text-slate-950">
                          Mã tra cứu của Bác:{' '}
                          <span className="font-mono text-[#b91c1c] bg-white px-2.5 py-0.5 rounded-lg border border-emerald-300">
                            {justSentAlert.trackingCode}
                          </span>
                        </h2>
                        <p className="text-sm text-slate-700 mt-1">
                          Đội điều phối dự kiến: <strong>{justSentAlert.assignedTeam}</strong>
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Vị trí đã gửi: {justSentAlert.locationLabel} ({justSentAlert.lat}, {justSentAlert.lng})
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSearchCode(justSentAlert.trackingCode);
                        setActiveMode('track');
                      }}
                      className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm flex items-center gap-2 cursor-pointer"
                    >
                      <span>Xem tiến trình đội đang đến</span>
                      <ChevronRight className="w-4 h-4 text-amber-300" />
                    </button>
                  </div>
                </section>
              )}

              {/* Step 1: GPS Location Card */}
              <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-[#b91c1c]" />
                      <span>Vị trí GPS tự động đính kèm khi gửi SOS</span>
                    </h2>
                    <p className="text-xs text-slate-600">{gpsStatusNote}</p>
                  </div>
                  <button
                    type="button"
                    onClick={acquireGps}
                    disabled={gpsState === 'locating'}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    {gpsState === 'locating' ? (
                      <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                    ) : (
                      <LocateFixed className="w-4 h-4 text-amber-300" />
                    )}
                    <span>Lấy lại GPS</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label htmlFor="sos-location-label" className="font-bold text-slate-700 block mb-1">
                      Địa điểm xảy ra sự cố (tự nhận GPS hoặc gõ thêm số nhà):
                    </label>
                    <input
                      id="sos-location-label"
                      type="text"
                      value={locationLabel}
                      onChange={(e) => setLocationLabel(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="sos-tdp-select" className="font-bold text-slate-700 block mb-1">
                      Tổ dân phố / Khối phố phụ trách:
                    </label>
                    <select
                      id="sos-tdp-select"
                      value={selectedGroupId}
                      onChange={(e) => {
                        const grp = currentWardGroups.find((g) => g.id === e.target.value);
                        setSelectedGroupId(e.target.value);
                        if (grp) {
                          setCoords((prev) => ({
                            ...prev,
                            lat: grp.lat,
                            lng: grp.lng,
                            mapX: grp.mapX,
                            mapY: grp.mapY
                          }));
                          setLocationLabel(`${grp.areaDescription} · ${grp.name}`);
                        }
                      }}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 bg-white"
                    >
                      {currentWardGroups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.leaderName})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <input
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Tên người báo (không bắt buộc)"
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                  />
                  <input
                    type="tel"
                    value={reporterPhone}
                    onChange={(e) => setReporterPhone(e.target.value)}
                    placeholder="Số điện thoại gọi lại (nếu có)"
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                  />
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Mô tả ngắn thêm (ví dụ: kẹt cổng, khó thở...)"
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                  />
                </div>
              </section>

              {/* Step 2: Big Visual Incident Type Selection -> triggers 5s countdown */}
              <section className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-red-200 shadow-sm space-y-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#b91c1c] block">
                    Chạm chọn bằng hình ảnh · Có 5 giây hủy nếu bấm nhầm
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-950">
                    Bấm vào loại sự cố khẩn cấp đang gặp phải
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {INCIDENT_ORDER.map((type) => {
                    const meta = SOS_INCIDENT_META[type];
                    const isCountingThis = pendingIncident === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        disabled={Boolean(pendingIncident)}
                        onClick={() => startSosCountdown(type)}
                        className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3.5 cursor-pointer shadow-xs hover:shadow-md active:scale-[0.985] disabled:opacity-60 ${
                          isCountingThis
                            ? 'ring-4 ring-amber-400 border-red-700 bg-red-100'
                            : `${meta.colorClass} hover:brightness-98`
                        }`}
                      >
                        <IncidentIllustration type={type} />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-base sm:text-lg font-black leading-tight">
                              {meta.shortLabel}
                            </span>
                            <span className="text-[11px] font-black px-2 py-0.5 rounded-lg bg-white/80 border border-current shrink-0">
                              Gửi SOS
                            </span>
                          </div>
                          <p className="text-xs opacity-90 leading-snug">{meta.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            /* TRACK SOS BY CODE VIEW */
            <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
              <div className="space-y-3">
                <h2 className="text-base sm:text-lg font-bold text-slate-950 flex items-center gap-2">
                  <Search className="w-5 h-5 text-[#b91c1c]" />
                  <span>Tra cứu tiến trình SOS &amp; Đội cứu hộ đang đến</span>
                </h2>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={searchCode}
                    onChange={(e) => setSearchCode(e.target.value)}
                    placeholder="Nhập mã tra cứu SOS (ví dụ: SOS-ST-1024)..."
                    className="flex-1 min-h-[48px] px-4 py-2.5 rounded-2xl border-2 border-slate-300 focus:border-[#b91c1c] focus:outline-none font-mono font-bold text-base text-slate-900 uppercase"
                  />
                  {trackedAlert && (
                    <button
                      type="button"
                      onClick={() => handleCopyCode(trackedAlert.trackingCode)}
                      className="min-h-[48px] px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                      <span>{copiedCode ? 'Đã sao chép' : 'Sao chép mã'}</span>
                    </button>
                  )}
                </div>

                {/* Quick Pick Chips for Current Ward SOS */}
                {currentWardSosAlerts.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-500">Các ca SOS gần đây tại {selectedWard.name}:</span>
                    {currentWardSosAlerts.slice(0, 5).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSearchCode(item.trackingCode)}
                        className={`px-3 py-1.5 rounded-xl font-mono font-bold border cursor-pointer transition-colors ${
                          trackedAlert?.id === item.id
                            ? 'bg-[#b91c1c] text-white border-[#b91c1c]'
                            : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {item.trackingCode}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!trackedAlert ? (
                <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                  <ShieldAlert className="w-10 h-10 text-slate-400 mx-auto" />
                  <p className="font-bold text-slate-800">
                    Không tìm thấy mã SOS "{searchCode}".
                  </p>
                  <p className="text-xs text-slate-600">
                    Bác kiểm tra lại đúng mã tra cứu (ví dụ: SOS-ST-1024) hoặc chọn mã trong danh sách phía trên.
                  </p>
                </div>
              ) : (
                <div className="space-y-5 pt-2 border-t border-slate-100">
                  {/* Top Summary Card: Status & Assigned Team Moving */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-red-50 to-amber-50 border-2 border-red-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-black text-base px-2.5 py-0.5 rounded-lg bg-[#b91c1c] text-white">
                          {trackedAlert.trackingCode}
                        </span>
                        <span className="text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-lg bg-amber-300 text-slate-950">
                          {SOS_STATUS_LABELS[trackedAlert.status]}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-slate-950 flex items-center gap-2 pt-1">
                        <Truck className="w-5 h-5 text-[#b91c1c] shrink-0" />
                        <span>Đội đang đến: {trackedAlert.assignedTeam}</span>
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-700">
                        Sự cố: <strong>{SOS_INCIDENT_META[trackedAlert.incidentType].label}</strong> · Vị trí:{' '}
                        {trackedAlert.locationLabel}
                      </p>
                    </div>

                    <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                      {trackedAlert.etaMinutes !== undefined && trackedAlert.status !== 'da_xu_ly' && (
                        <div className="px-3.5 py-2 rounded-xl bg-white border border-red-200 text-center">
                          <span className="text-[11px] font-bold text-slate-500 block">Dự kiến đến nơi</span>
                          <span className="text-lg font-black text-[#b91c1c]">
                            ~{trackedAlert.etaMinutes} phút
                          </span>
                        </div>
                      )}
                      {trackedAlert.teamContactPhone && (
                        <a
                          href={`tel:${trackedAlert.teamContactPhone.replace(/\D/g, '')}`}
                          onClick={() =>
                            setQuickCallNotice(`Đang gọi đội phụ trách: ${trackedAlert.teamContactPhone}`)
                          }
                          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs flex items-center gap-1.5"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>Gọi đội: {trackedAlert.teamContactPhone}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* 5-Stage Progress Stepper */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {SOS_PROGRESS_STEPS.map((st, idx) => {
                      const currentIdx = SOS_PROGRESS_STEPS.indexOf(trackedAlert.status);
                      const isDone = idx <= currentIdx;
                      const isCurrent = idx === currentIdx;
                      return (
                        <div
                          key={st}
                          className={`p-2.5 rounded-xl border text-xs transition-all ${
                            isCurrent
                              ? 'bg-[#b91c1c] text-white border-[#b91c1c] shadow-sm font-black'
                              : isDone
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-400 font-bold'
                                : 'bg-slate-50 text-slate-400 border-slate-200 font-medium'
                          }`}
                        >
                          <div className="text-[10px] uppercase opacity-80">Bước {idx + 1}</div>
                          <div className="leading-snug mt-0.5">{SOS_STATUS_LABELS[st]}</div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Map + Timestamped Timeline Log */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="text-sm font-black text-slate-900">Vị trí GPS sự cố trên bản đồ</h4>
                      <WardDigitalMap
                        ward={selectedWard}
                        groups={currentWardGroups}
                        selectedPin={{ x: trackedAlert.mapX, y: trackedAlert.mapY }}
                        selectedGroupId={trackedAlert.groupId}
                        heightClass="h-[230px]"
                      />
                      <p className="text-xs font-mono text-slate-500">
                        Tọa độ GPS: {trackedAlert.lat}, {trackedAlert.lng}
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-[#b91c1c]" />
                        <span>Nhật ký tiến trình xử lý</span>
                      </h4>
                      <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                        {trackedAlert.timeline.map((log, i) => (
                          <div
                            key={`${log.timestamp}-${i}`}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
                              <span>{log.actor || 'Hệ thống'}</span>
                              <span className="font-mono">{formatDateTime(log.timestamp)}</span>
                            </div>
                            <p className="font-bold text-slate-900">{log.label}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        {/* RIGHT COLUMN: PERSISTENT QUICK CALL 113, 114, 115 & TỔ TRƯỞNG */}
        <aside className="lg:col-span-4 space-y-4">
          <section className="bg-white rounded-3xl p-5 border-2 border-red-300 shadow-sm space-y-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#b91c1c] block">
                Gọi khẩn cấp 1 chạm
              </span>
              <h2 className="text-lg font-black text-slate-950">
                Đường dây nóng 113 · 114 · 115 &amp; Tổ trưởng
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <a
                href="tel:113"
                onClick={() => setQuickCallNotice('Đang kết nối cuộc gọi khẩn cấp 113 (Công an).')}
                className="min-h-[60px] px-4 py-3 rounded-2xl bg-indigo-800 hover:bg-indigo-900 text-white flex items-center justify-between gap-3 shadow-sm transition-transform active:scale-98"
              >
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-xl bg-white text-indigo-900 font-black text-lg flex items-center justify-center shrink-0">
                    113
                  </span>
                  <div>
                    <span className="font-black text-sm block">CÔNG AN · AN NINH 113</span>
                    <span className="text-xs text-indigo-100 block">Trộm cướp, xô xát, mất trật tự</span>
                  </div>
                </div>
                <PhoneCall className="w-5 h-5 text-amber-300 shrink-0" />
              </a>

              <a
                href="tel:114"
                onClick={() => setQuickCallNotice('Đang kết nối cuộc gọi khẩn cấp 114 (Cảnh sát PCCC & Cứu nạn).')}
                className="min-h-[60px] px-4 py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white flex items-center justify-between gap-3 shadow-sm transition-transform active:scale-98"
              >
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-xl bg-white text-orange-700 font-black text-lg flex items-center justify-center shrink-0">
                    114
                  </span>
                  <div>
                    <span className="font-black text-sm block">CỨU HỎA · CỨU NẠN 114</span>
                    <span className="text-xs text-orange-100 block">Cháy nổ, mắc kẹt, thiên tai</span>
                  </div>
                </div>
                <PhoneCall className="w-5 h-5 text-amber-200 shrink-0" />
              </a>

              <a
                href="tel:115"
                onClick={() => setQuickCallNotice('Đang kết nối cuộc gọi khẩn cấp 115 (Cấp cứu Y tế).')}
                className="min-h-[60px] px-4 py-3 rounded-2xl bg-[#b91c1c] hover:bg-[#991b1b] text-white flex items-center justify-between gap-3 shadow-sm transition-transform active:scale-98"
              >
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-xl bg-white text-[#b91c1c] font-black text-lg flex items-center justify-center shrink-0">
                    115
                  </span>
                  <div>
                    <span className="font-black text-sm block">CẤP CỨU Y TẾ 115</span>
                    <span className="text-xs text-red-100 block">Đột quỵ, ngất xỉu, tai nạn</span>
                  </div>
                </div>
                <PhoneCall className="w-5 h-5 text-amber-300 shrink-0" />
              </a>
            </div>

            {/* Quick Call Tổ trưởng Tổ dân phố */}
            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase text-emerald-800 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  <span>Gọi ngay Tổ trưởng gần nhất</span>
                </span>
              </div>

              {selectedGroup ? (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 space-y-2.5">
                  <div>
                    <div className="text-xs font-bold text-emerald-800">{selectedGroup.name}</div>
                    <div className="text-base font-black text-slate-950">
                      {selectedGroup.leaderRole || 'Tổ trưởng'}: {selectedGroup.leaderName}
                    </div>
                    <div className="text-sm font-mono font-bold text-emerald-900">
                      {selectedGroup.leaderPhone}
                    </div>
                  </div>
                  <a
                    href={`tel:${leaderCleanDigits}`}
                    onClick={() =>
                      setQuickCallNotice(
                        `Đang gọi ${selectedGroup.leaderName} (${selectedGroup.leaderPhone}).`
                      )
                    }
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xs"
                  >
                    <PhoneCall className="w-5 h-5 text-amber-300" />
                    <span>GỌI TỔ TRƯỞNG NGAY</span>
                  </a>
                </div>
              ) : (
                <a
                  href={`tel:${selectedWard.hotline.replace(/\D/g, '')}`}
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm flex items-center justify-center gap-2"
                >
                  <PhoneCall className="w-5 h-5" />
                  <span>Gọi Hotline Phường: {selectedWard.hotline}</span>
                </a>
              )}

              {quickCallNotice && (
                <p className="text-xs font-bold text-emerald-900 bg-emerald-100 px-3 py-2 rounded-xl border border-emerald-300">
                  {quickCallNotice}
                </p>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
