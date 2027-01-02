import {db} from '../context/wardSync';
import {SosTracker} from './SosDesk';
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
import { SosIncidentType } from '../types';
import {
  SOS_INCIDENT_META,

} from '../data/residentialData';


const INCIDENT_ORDER: SosIncidentType[] = [
  'y_te',
  'chay_no',
  'an_ninh',
  'ngap_lut',
  'ho_tro_khan'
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

export const EmergencySosScreen: React.FC = () => {
  const {
    selectedWard,
    currentWardGroups,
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
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [coords,setCoords]=useState<{lat:number;lng:number;accuracy:number}|null>(null);
  const [ready,setReady]=useState<boolean|null>(null);
  const [syncedGroupIds,setSyncedGroupIds]=useState<Set<string>|null>(null);
  useEffect(()=>{
    let cancelled=false;
    setReady(null);
    const check=()=>db?.rpc('wca_sos_ready',{w:selectedWard.id}).then(({data,error})=>{
      if(!cancelled)setReady(error?null:data===true);
    });
    void check();
    const timer=setInterval(check,30000);
    return()=>{cancelled=true;clearInterval(timer)};
  },[selectedWard.id]);
  useEffect(()=>{
    let cancelled=false;
    if(!db){setSyncedGroupIds(null);return;}
    db.from('wca_groups').select('id,payload').then(({data,error})=>{
      if(cancelled)return;
      if(error||!data){setSyncedGroupIds(null);return;}
      const ids=new Set<string>();
      for(const row of data){
        if(row.payload&&row.payload.wardId===selectedWard.id&&row.payload.isActive!==false){
          ids.add(row.id);
        }
      }
      // Also allow legacy fallback IDs baked into wca_private.active_team
      if(selectedWard.id==='ward-quangnam-tamky')['tdp-qn-01','tdp-qn-02','tdp-qn-03'].forEach(id=>ids.add(id));
      if(selectedWard.id==='ward-hue-thuanhoa')['tdp-hue-01','tdp-hue-02','tdp-hue-03'].forEach(id=>ids.add(id));
      setSyncedGroupIds(ids);
    });
    return()=>{cancelled=true;};
  },[selectedWard.id]);
  const [gpsState, setGpsState] = useState<'locating' | 'ready' | 'fallback'>('locating');
  const [gpsStatusNote, setGpsStatusNote] = useState<string>('Đang tự động lấy tọa độ GPS...');
  const [locationLabel,setLocationLabel]=useState('');
  const [sending,setSending]=useState(false);
  const lock=React.useRef(false);
  const [failure,setFailure]=useState('');
  const [failureCode,setFailureCode]=useState<''|'no_officer'|'invalid_team'|'other'>('');
  const [reporterName, setReporterName] = useState<string>('');
  const [reporterPhone, setReporterPhone] = useState<string>('');
  const [note, setNote] = useState<string>('');

  // 5-second countdown safety mechanism
  const [pendingIncident, setPendingIncident] = useState<SosIncidentType | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(5);
  const [justSentAlert, setJustSentAlert] = useState<{trackingCode:string} | null>(null);
  const [quickCallNotice, setQuickCallNotice] = useState<string | null>(null);

  // Tracking state
  const [searchCode, setSearchCode] = useState<string>(
    ''
  );
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const isGroupRoutable = (groupId: string) =>
    syncedGroupIds === null || syncedGroupIds.size === 0 || syncedGroupIds.has(groupId);
  const selectedGroup =
    currentWardGroups.find((g) => g.id === selectedGroupId && g.isActive!==false);

  // Auto sync tracking code from global focus trigger
  useEffect(() => {
    if (sosFocusTrackingCode) {
      setActiveMode('track');
      setSearchCode(sosFocusTrackingCode==='track'?'':sosFocusTrackingCode);
      clearSosFocusTrackingCode();
    }
  }, [sosFocusTrackingCode, clearSosFocusTrackingCode]);

  const acquireGps = () => {
    if (!navigator.geolocation) {
      setGpsState('fallback');
      setGpsStatusNote('Thiết bị không bật GPS — hãy nhập địa điểm cụ thể.');
      return;
    }
    setGpsState('locating');
    setGpsStatusNote('Đang dò vị trí GPS hiện tại để gửi kèm SOS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy = Math.ceil(pos.coords.accuracy);
        setCoords({lat,lng,accuracy});
        setGpsState('ready');
        setGpsStatusNote(`Độ chính xác GPS ước tính ±${accuracy}m`);
      },
      () => {
        setGpsState('fallback');
        setGpsStatusNote('Không lấy được GPS trực tiếp — hãy nhập địa điểm cụ thể.');
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  useEffect(() => {
    if(activeMode!=='send')return;
    acquireGps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWard.id,activeMode]);

  const dispatchSosNow = async (incidentType:SosIncidentType) => {
    if(lock.current)return;
    lock.current=true;
    setPendingIncident(null);
    setSending(true);
    setFailure('');
    setFailureCode('');
    try{
      if(!db)throw Error('offline');
      const gps=gpsState==='ready'&&coords?{lat:coords.lat,lng:coords.lng,accuracy:coords.accuracy}:{};
      const safeTeam=selectedGroup&&isGroupRoutable(selectedGroup.id)?selectedGroup.id:undefined;
      const {data,error}=await db.rpc('wca_sos_send',{w:selectedWard.id,k:incidentType,details:{
        ...gps,homeTeam:safeTeam,location:locationLabel.trim(),name:reporterName.trim(),phone:reporterPhone.trim(),note:note.trim()
      }}).abortSignal(AbortSignal.timeout(10000));
      if(error)throw error;
      if(!data)throw Error('empty');
      setSelectedGroupId('');
      setJustSentAlert({trackingCode:data});
      setSearchCode(data);
      readText('Hệ thống đã lưu tín hiệu. Chưa có xác nhận của cán bộ. Nếu nguy cấp, hãy gọi ngay đường dây khẩn cấp.');
    }catch(err){
      const raw=(err as {message?:string})?.message||'';
      if(raw.includes('No ward officer')){
        setReady(false);
        setFailureCode('no_officer');
        const msg=`${selectedWard.name} chưa phân công cán bộ trực SOS trên hệ thống. Hãy gọi ngay 113, 114, 115 hoặc hotline phường ${selectedWard.hotline}.`;
        setFailure(msg);readText(msg);
      }else if(raw.includes('Invalid residence')){
        setFailureCode('invalid_team');
        const msg='Tổ cư trú vừa chọn chưa được đồng bộ trên máy chủ. Hãy đổi sang "Tự xác định theo GPS hoặc chuyển phường" rồi gửi lại, hoặc gọi trực tiếp số khẩn cấp.';
        setFailure(msg);readText(msg);
      }else{
        setFailureCode('other');
        const msg='Chưa xác nhận được việc gửi SOS. Hãy gọi ngay số khẩn cấp phù hợp hoặc trực ban phường.';
        setFailure(msg);readText(msg);
      }
    }finally{lock.current=false;setSending(false)}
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
    if(lock.current||ready===false)return;
    setFailure('');
    setFailureCode('');
    setJustSentAlert(null);
    setPendingIncident(type);
    document.getElementById('sos-send-area')?.scrollIntoView();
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
                <span>SOS KHẨN CẤP &amp; THEO DÕI</span>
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
            disabled={sending||Boolean(pendingIncident)} onClick={() => setActiveMode('track')}
            className={`min-h-[46px] px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-colors cursor-pointer ${
              activeMode === 'track'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Search className="w-4 h-4 text-amber-400" />
            <span>2. Theo dõi tiến trình SOS bằng mã</span>
          </button>
        </div>
      </div>

      {/* Main Content Grid: Left Interactive SOS/Tracking + Right Persistent 113/114/115 & Tổ trưởng */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: SEND SOS OR TRACK SOS */}
        <div id="sos-send-area" className="lg:col-span-8 space-y-5">
          <p className="text-amber-950 bg-amber-50 border border-amber-200 p-3 rounded-xl text-sm">SOS trên hệ thống không thay thế cuộc gọi khẩn cấp. Gặp nguy hiểm, hãy gọi ngay số phù hợp. Nếu chưa có GPS, vui lòng nhập địa điểm cụ thể để phường xác minh.</p>
          {ready===false && (
            <div role="alert" className="rounded-2xl p-4 bg-rose-900 text-white space-y-2 shadow-sm">
              <p className="font-bold text-sm sm:text-base">
                {selectedWard.name} chưa phân công cán bộ trực SOS trên hệ thống.
              </p>
              <p className="text-xs sm:text-sm text-rose-100">
                Để được hỗ trợ ngay, hãy gọi trực tiếp 113 / 114 / 115 hoặc hotline phường. Quản trị viên cần vào <strong>Điều phối SOS (Quản trị)</strong> để kích hoạt trực ban cho phường này.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <a className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-rose-900 font-bold text-xs sm:text-sm" href={'tel:'+selectedWard.hotline.replace(/\D/g,'')}>
                  <PhoneCall className="w-4 h-4" />
                  <span>Gọi phường {selectedWard.hotline}</span>
                </a>
                <button type="button" onClick={()=>openAdminTab('sos_alerts')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-800 hover:bg-rose-700 border border-rose-300/40 text-white font-bold text-xs sm:text-sm cursor-pointer">
                  <Lock className="w-4 h-4 text-amber-300" />
                  <span>Mở Điều phối SOS (Quản trị)</span>
                </button>
              </div>
            </div>
          )}
          {failure && !(ready===false && failureCode==='no_officer') && (
            <div role="alert" className="bg-amber-900 text-white p-4 rounded-2xl text-sm space-y-2">
              <p className="font-semibold">{failure}</p>
              {failureCode==='invalid_team' && (
                <button type="button" onClick={()=>{setSelectedGroupId('');setFailure('');setFailureCode('');}} className="px-3 py-1.5 rounded-lg bg-white text-slate-900 font-bold text-xs cursor-pointer">
                  Chuyển về Tự xác định theo GPS
                </button>
              )}
            </div>
          )}
          {sending && <p role="status">Đang gửi SOS…</p>}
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
                          {gpsState==='ready'?'Kèm vị trí GPS':'Chưa có GPS · Cần xác minh vị trí'}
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
                          Đã lưu SOS · Chờ cán bộ xác nhận
                        </span>
                        <h2 className="text-lg font-bold text-slate-950">
                          Mã tra cứu của Bác:{' '}
                          <span className="break-all font-mono text-[#b91c1c] bg-white px-2.5 py-0.5 rounded-lg border border-emerald-300">
                            {justSentAlert.trackingCode}
                          </span>
                        </h2>
                        <p className="text-sm text-slate-700 mt-1">
                          Giữ riêng mã này để tra cứu. <button className="underline" onClick={()=>handleCopyCode(justSentAlert.trackingCode)}>{copiedCode?'Đã sao chép':'Sao chép mã'}</button>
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
                      <span>Theo dõi SOS</span>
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
                      Tổ cư trú nhận SOS (nếu biết):
                    </label>
                    <select
                      id="sos-tdp-select"
                      value={selectedGroupId}
                      onChange={(e) => {
                        setSelectedGroupId(e.target.value);
                      }}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 bg-white"
                    >
                      <option value="">Tự xác định theo GPS hoặc chuyển phường</option>
                      {currentWardGroups.filter(g=>g.isActive!==false).map((g) => {
                        const routable=isGroupRoutable(g.id);
                        return (
                          <option key={g.id} value={g.id} disabled={!routable}>
                            {g.name} {g.leaderName||''}{!routable?' (chưa đồng bộ máy chủ)':''}
                          </option>
                        );
                      })}
                    </select>
                    <p className="mt-1 text-slate-600">Tổ đã chọn được ưu tiên nhận SOS cùng cán bộ phường. GPS vẫn là vị trí xảy ra sự cố.</p>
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
                    const blocked = ready === false;
                    return (
                      <button
                        key={type}
                        type="button"
                        disabled={sending||Boolean(pendingIncident)||blocked}
                        onClick={() => startSosCountdown(type)}
                        className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3.5 shadow-xs ${
                          blocked
                            ? 'opacity-55 cursor-not-allowed border-slate-200 bg-slate-50 text-slate-600'
                            : isCountingThis
                              ? 'cursor-pointer ring-4 ring-amber-400 border-red-700 bg-red-100'
                              : `cursor-pointer hover:shadow-md active:scale-[0.985] ${meta.colorClass} hover:brightness-98`
                        }`}
                      >
                        <IncidentIllustration type={type} />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-base sm:text-lg font-black leading-tight">
                              {meta.shortLabel}
                            </span>
                            <span className="text-[11px] font-black px-2 py-0.5 rounded-lg bg-white/80 border border-current shrink-0">
                              {blocked ? 'Chưa bật trực' : 'Gửi SOS'}
                            </span>
                          </div>
                          <p className="text-xs opacity-90 leading-snug">{meta.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {ready===false && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    Nút gửi SOS đang tạm khóa vì <strong>{selectedWard.name}</strong> chưa có cán bộ trực SOS được phân công trên hệ thống. Hãy dùng các nút gọi khẩn cấp 113 / 114 / 115 hoặc hotline phường ở bên cạnh.
                  </p>
                )}
              </section>
            </>
          ) : (
            <SosTracker code={searchCode} setCode={setSearchCode}/>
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
                  <span>Gọi Tổ trưởng đã chọn</span>
                </span>
              </div>

              {selectedGroup?.leaderPhone ? (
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
