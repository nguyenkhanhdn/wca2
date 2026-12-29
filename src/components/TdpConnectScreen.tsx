import { SupportSend } from './SupportDesk';
import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Phone,
  MessageCircle,
  MessageSquare,
  Users,
  Smartphone,
  LocateFixed,
  Volume2,
  VolumeX,
  CheckCircle2,
  MapPin,
  Clock,
  Copy,
  Loader2,
  FileText,
  UserCog,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ResidentialGroup } from '../types';
import { findNearestGroup, getWardMapConfig } from '../data/residentialData';
import { WardDigitalMap } from './WardDigitalMap';

const SUPPORT_TYPE_OPTIONS = [
  'Nhờ đến nhà / Nhà văn hóa hướng dẫn giúp',
  'Nhờ kiểm tra trước giấy tờ khỏi đi lại nhiều lần',
  'Hỗ trợ người cao tuổi, khó khăn đi lại',
  'Nhờ Tổ Công nghệ số làm hộ VNeID / hồ sơ'
];

export const TdpConnectScreen: React.FC = () => {
  const {
    selectedWard,
    currentWardGroups,
    currentWardServices,
    currentWardTdpRequests,
    tdpContextService,
    tdpContextMissingDocs,
    addTdpRequest,
    setCurrentScreen,
    openAdminTab,
    readText,
    stopAudio,
    isSpeaking
  } = useApp();

  const activeWardGroups = currentWardGroups.filter((g) => g.isActive !== false);
  const selectableGroups = activeWardGroups.length > 0 ? activeWardGroups : currentWardGroups;

  const [selectedClusterId, setSelectedClusterId] = useState<string>('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    selectableGroups[0]?.id || ''
  );
  const wardClusters = getWardMapConfig(selectedWard.id).clusters || [];
  const displayedGroups = selectedClusterId
    ? selectableGroups.filter((g) => g.clusterId === selectedClusterId)
    : selectableGroups;
  const [supportType, setSupportType] = useState<string>(SUPPORT_TYPE_OPTIONS[0]);
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    tdpContextService?.id || ''
  );
  const [citizenNameOrPhone, setCitizenNameOrPhone] = useState<string>('');
  const [citizenAddressOrNote, setCitizenAddressOrNote] = useState<string>('');
  const [targetRole, setTargetRole] = useState<'leader' | 'digital'>('leader');
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [actionToast, setActionToast] = useState<string | null>(null);

  useEffect(() => {
    setSelectedClusterId('');
  }, [selectedWard.id]);

  useEffect(() => {
    if (selectableGroups.length > 0 && !selectableGroups.some((g) => g.id === selectedGroupId)) {
      setSelectedGroupId(selectableGroups[0].id);
    }
  }, [selectedWard.id, selectableGroups, selectedGroupId]);

  useEffect(() => {
    if (tdpContextService?.id) {
      setSelectedServiceId(tdpContextService.id);
    }
  }, [tdpContextService?.id]);

  const selectedGroup: ResidentialGroup | undefined =
    selectableGroups.find((g) => g.id === selectedGroupId) || selectableGroups[0];

  const chosenService =
    currentWardServices.find((s) => s.id === selectedServiceId) || null;

  const missingSummary =
    tdpContextMissingDocs.length > 0 &&
    (!chosenService || chosenService.id === tdpContextService?.id)
      ? tdpContextMissingDocs.join(', ')
      : '';

  const buildComposedMessage = () => {
    const recipientName =
      targetRole === 'leader'
        ? `${selectedGroup?.leaderRole || 'Tổ trưởng'} ${selectedGroup?.leaderName || ''}`
        : `${selectedGroup?.digitalTeamName || 'Tổ Công nghệ số cộng đồng'} (${selectedGroup?.digitalTeamLeader || ''})`;
    const parts = [
      `Kính gửi ${recipientName} - ${selectedGroup?.name || ''}, ${selectedWard.name}.`,
      `Yêu cầu hỗ trợ: ${supportType}.`
    ];
    if (chosenService) {
      parts.push(`Thủ tục cần làm: ${chosenService.name}.`);
    }
    if (missingSummary) {
      parts.push(`Giấy tờ đang thiếu/cần kiểm tra: ${missingSummary}.`);
    }
    if (citizenNameOrPhone.trim()) {
      parts.push(`Người nhờ hỗ trợ: ${citizenNameOrPhone.trim()}.`);
    }
    if (citizenAddressOrNote.trim()) {
      parts.push(`Địa chỉ / Ghi chú: ${citizenAddressOrNote.trim()}.`);
    }
    return parts.join(' ');
  };

  const activeCallPhone = selectedGroup
    ? targetRole === 'leader'
      ? selectedGroup.leaderPhone
      : selectedGroup.digitalTeamPhone
    : selectedWard.hotline;

  const activeZaloPhone = selectedGroup
    ? targetRole === 'leader'
      ? selectedGroup.leaderZaloPhone || selectedGroup.leaderPhone
      : selectedGroup.digitalTeamZaloPhone || selectedGroup.digitalTeamPhone
    : selectedWard.hotline;

  const cleanCallDigits = activeCallPhone.replace(/\D/g, '');
  const cleanZaloDigits = activeZaloPhone.replace(/\D/g, '');
  const composedMessage = buildComposedMessage();
  const zaloHref = `https://zalo.me/${cleanZaloDigits}`;
  const smsHref = `sms:${cleanCallDigits}?body=${encodeURIComponent(composedMessage)}`;
  const telHref = `tel:${cleanCallDigits}`;

  const recordOutreach = (channel: 'zalo' | 'sms' | 'call') => {
    if (!selectedGroup) return;
    const recipientLabel =
      targetRole === 'leader' ? selectedGroup.leaderName : selectedGroup.digitalTeamLeader;
    addTdpRequest({
      id: `tdp-req-${Date.now()}`,
      wardId: selectedWard.id,
      groupId: selectedGroup.id,
      groupName: selectedGroup.name,
      recipientName: recipientLabel,
      recipientRole: targetRole,
      recipientPhone: activeCallPhone,
      serviceId: chosenService?.id,
      serviceName: chosenService?.name,
      channel,
      supportType,
      citizenNote:
        [citizenNameOrPhone.trim(), citizenAddressOrNote.trim()]
          .filter(Boolean)
          .join(' · ') || 'Liên hệ trực tiếp từ Kiosk/Điện thoại',
      missingDocsSummary: missingSummary || undefined,
      status: 'da_gui',
      createdAt: new Date().toISOString()
    });

    if (channel === 'zalo') {
      try {
        navigator.clipboard.writeText(composedMessage);
      } catch {
        // ignore clipboard failure
      }
      setActionToast(
        `Đã sao chép sẵn nội dung nhắn và mở Zalo của ${
          targetRole === 'leader' ? selectedGroup.leaderName : selectedGroup.digitalTeamLeader
        }. Bác chỉ cần bấm Dán rồi Gửi trong Zalo!`
      );
      readText(
        `Cháu đã chép sẵn nội dung và mở Zalo để Bác nhắn cho ${
          targetRole === 'leader' ? selectedGroup.leaderName : selectedGroup.digitalTeamLeader
        }.`
      );
    } else if (channel === 'sms') {
      setActionToast(
        `Đang mở ứng dụng Tin nhắn SMS có điền sẵn nội dung gửi tới số ${activeCallPhone}.`
      );
    } else {
      setActionToast(`Đang kết nối cuộc gọi tới số ${activeCallPhone}.`);
    }
  };

  const handleFindNearestGroup = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Thiết bị không bật GPS. Bác chạm vào Tổ dân phố của mình trong danh sách.');
      return;
    }
    setIsLocating(true);
    setGpsStatus(null);
    const mapCfg = getWardMapConfig(selectedWard.id);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const rawX = 50 + ((lng - mapCfg.centerLng) / mapCfg.lngSpan) * 100;
        const rawY = 50 - ((lat - mapCfg.centerLat) / mapCfg.latSpan) * 100;
        const nearest = findNearestGroup(
          selectableGroups,
          Math.max(5, Math.min(95, rawX)),
          Math.max(5, Math.min(95, rawY))
        );
        if (nearest) {
          setSelectedGroupId(nearest.id);
          setGpsStatus(
            `Đã chọn Tổ gần vị trí của Bác nhất: ${nearest.name} (Tổ trưởng ${nearest.leaderName}).`
          );
          readText(`Tổ gần Bác nhất là ${nearest.name}, Tổ trưởng là ${nearest.leaderName}.`);
        }
        if(!nearest)setGpsStatus('Chưa có điểm được xác minh. Bác vui lòng chọn tổ cư trú trong danh sách.');
        setIsLocating(false);
      },
      () => {
        setGpsStatus('Không lấy được vị trí GPS lúc này. Bác vui lòng chọn Tổ dân phố thủ công.');
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const handleCopyMessageOnly = () => {
    try {
      navigator.clipboard.writeText(composedMessage);
      setActionToast('Đã chép sẵn tin nhắn vào bộ nhớ tạm.');
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] pb-16">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#152c44] via-[#1c3d5e] to-[#152c44] text-white border-b-3 border-[#ca8a04] px-4 sm:px-6 py-4 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentScreen('standby')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-black/25 hover:bg-black/35 text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300" />
              <span>Màn hình chờ</span>
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                KẾT NỐI NHANH TỔ TRƯỞNG TDP &amp; TỔ CÔNG NGHỆ SỐ CỘNG ĐỒNG
              </h1>
              <p className="text-xs sm:text-sm text-amber-100">
                UBND {selectedWard.name} · Gửi yêu cầu trực tiếp, nhắn Zalo, SMS hoặc gọi điện để được hỗ trợ tận nhà khi không tự làm được
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={()=>openAdminTab('support')} className="rounded-xl bg-white px-3 py-3 text-xs text-slate-900 font-bold">Cán bộ · Yêu cầu hỗ trợ</button>
            <button
              type="button"
              onClick={() => openAdminTab('groups')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer transition-colors"
              title="Dành cho Cán bộ Phường / Tổ trưởng cập nhật số điện thoại, Zalo và thành viên Tổ CNSCĐ"
            >
              <UserCog className="w-4 h-4 text-amber-300" />
              <span>Cập nhật thông tin Tổ</span>
            </button>
            <button
              type="button"
              onClick={() =>
                isSpeaking
                  ? stopAudio()
                  : readText(
                      `Nếu Bác không tự làm được giấy tờ hoặc đi lại khó khăn, Bác hãy chọn Tổ dân phố của mình rồi nhập số điện thoại và bấm Gửi yêu cầu trực tiếp lên hệ thống. Bác cũng có thể nhắn Zalo, SMS hoặc gọi trực tiếp cho Tổ trưởng hoặc Tổ công nghệ số cộng đồng đến hỗ trợ tận nhà.`
                    )
              }
              className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${
                isSpeaking ? 'bg-amber-600 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{isSpeaking ? 'Dừng đọc' : 'Nghe hướng dẫn'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Select Residential Group + Map */}
          <section className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  1. Chọn Tổ dân phố / Khối phố nơi Bác ở
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Chạm vào tên Tổ bên dưới hoặc chọn trực tiếp trên bản đồ {selectedWard.name}
                </p>
              </div>
              <button
                type="button"
                disabled={isLocating}
                onClick={handleFindNearestGroup}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
              >
                {isLocating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LocateFixed className="w-4 h-4 text-amber-300" />
                )}
                <span>Tìm Tổ gần tôi</span>
              </button>
            </div>

            {gpsStatus && (
              <p className="text-xs sm:text-sm font-semibold text-emerald-900 bg-emerald-50 px-3.5 py-2 rounded-xl border border-emerald-200">
                {gpsStatus}
              </p>
            )}

            {wardClusters.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedClusterId('')}
                  className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                    !selectedClusterId
                      ? 'bg-[#163a5f] text-white border-[#163a5f]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Tất cả ({selectableGroups.length} tổ)
                </button>
                {wardClusters.map((cl) => (
                  <button
                    key={cl.id}
                    type="button"
                    onClick={() => setSelectedClusterId(cl.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                      selectedClusterId === cl.id
                        ? 'text-white'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                    style={
                      selectedClusterId === cl.id
                        ? { backgroundColor: cl.color, borderColor: cl.color }
                        : undefined
                    }
                  >
                    {cl.shortName}
                  </button>
                ))}
              </div>
            )}

            <select className="w-full border rounded-xl p-3" aria-label="Chọn nhanh tổ cư trú" value={selectedGroupId} onChange={e=>setSelectedGroupId(e.target.value)}>
              {displayedGroups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
              {displayedGroups.map((group) => {
                const isSelected = group.id === selectedGroup?.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setSelectedGroupId(group.id)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-sky-50 border-[#163a5f] shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm sm:text-base font-black text-slate-900">
                        {group.name}
                      </span>
                      {isSelected && <CheckCircle2 className="w-5 h-5 text-[#163a5f] shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-600 leading-snug">{group.areaDescription}</p>
                    <p className="text-xs font-bold text-slate-800 pt-1">
                      {group.leaderRole || 'Tổ trưởng'}: {group.leaderName||'Chưa xác minh'} ·{' '}
                      <span className="font-mono">{group.leaderPhone}</span>
                    </p>
                    <p className="text-xs font-semibold text-emerald-800">
                      Tổ CNSCĐ: {group.digitalTeamLeader||'Chưa xác minh'} ·{' '}
                      <span className="font-mono">{group.digitalTeamPhone}</span>
                    </p>
                  </button>
                );
              })}
            </div>

            <WardDigitalMap
              ward={selectedWard}
              groups={selectableGroups}
              selectedClusterId={selectedClusterId || null}
              selectedGroupId={selectedGroup?.id}
              onSelectCluster={(cl) => setSelectedClusterId(cl ? cl.id : '')}
              onSelectGroup={(grp) => {
                setSelectedGroupId(grp.id);
                if (grp.clusterId) setSelectedClusterId(grp.clusterId);
              }}
              heightClass="h-[280px] sm:h-[320px]"
            />
          </section>

          {/* Right: 1-Tap Message Composer & Direct Zalo / SMS / Call Buttons */}
          <section className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
            {selectedGroup && (
              <>
                <div className="pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                      2. Gửi yêu cầu hoặc liên hệ riêng
                    </h2>
                    {selectedGroup.updatedAt && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Cập nhật {new Date(selectedGroup.updatedAt).toLocaleDateString('vi-VN')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#163a5f] shrink-0" />
                    <span>{selectedGroup.meetingPoint}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{selectedGroup.supportSchedule}</span>
                  </p>
                </div>

                {/* Target Person Switch: Tổ trưởng TDP vs Tổ Công nghệ số cộng đồng */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTargetRole('leader')}
                    className={`min-h-[72px] p-4 rounded-2xl border-2 text-left cursor-pointer transition-all flex items-start gap-3 ${
                      targetRole === 'leader'
                        ? 'bg-amber-50 border-amber-500 shadow-xs'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Users className="w-6 h-6 text-[#163a5f] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="text-xs font-bold uppercase text-slate-500 block">
                        {selectedGroup.leaderRole || 'Tổ trưởng Tổ dân phố'}
                      </span>
                      <span className="text-base font-black text-slate-900 block">
                        {selectedGroup.leaderName || 'Chưa xác minh'}
                      </span>
                      <span className="text-sm font-mono font-bold text-[#163a5f] block">
                        {selectedGroup.leaderPhone}
                      </span>
                      {selectedGroup.deputyLeaderName && (
                        <span className="text-[11px] text-slate-600 block mt-0.5">
                          Dự phòng: {selectedGroup.deputyLeaderName}
                          {selectedGroup.deputyLeaderPhone ? ` (${selectedGroup.deputyLeaderPhone})` : ''}
                        </span>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetRole('digital')}
                    className={`min-h-[72px] p-4 rounded-2xl border-2 text-left cursor-pointer transition-all flex items-start gap-3 ${
                      targetRole === 'digital'
                        ? 'bg-emerald-50 border-emerald-600 shadow-xs'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Smartphone className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="text-xs font-bold uppercase text-slate-500 block truncate">
                        {selectedGroup.digitalTeamName}
                      </span>
                      <span className="text-base font-black text-slate-900 block">
                        {selectedGroup.digitalTeamLeader || 'Chưa xác minh'}
                      </span>
                      <span className="text-sm font-mono font-bold text-emerald-800 block">
                        {selectedGroup.digitalTeamPhone}
                      </span>
                      {(selectedGroup.digitalTeamMembers || []).length > 0 && (
                        <span className="text-[11px] text-slate-600 block mt-0.5">
                          Cùng {(selectedGroup.digitalTeamMembers || []).length} thành viên hỗ trợ
                        </span>
                      )}
                    </div>
                  </button>
                </div>

                {/* Support Situation Selector */}
                <div className="space-y-2">
                  <span className="text-sm font-black text-slate-800 block">
                    Bác cần nhờ hỗ trợ việc gì?
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SUPPORT_TYPE_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSupportType(opt)}
                        className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                          supportType === opt
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional Procedure Picker + Citizen Name/Address */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="tdp-service-select"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Thủ tục đang cần làm (nếu có):
                    </label>
                    <select
                      id="tdp-service-select"
                      value={selectedServiceId}
                      onChange={(e) => setSelectedServiceId(e.target.value)}
                      className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#163a5f]"
                    >
                      <option value="">-- Không chọn cụ thể / Hỏi chung --</option>
                      {currentWardServices.map((srv) => (
                        <option key={srv.id} value={srv.id}>
                          {srv.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="tdp-citizen-phone"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Tên &amp; Số điện thoại của Bác (để Tổ liên hệ lại):
                    </label>
                    <input
                      id="tdp-citizen-phone"
                      type="text"
                      value={citizenNameOrPhone}
                      onChange={(e) => setCitizenNameOrPhone(e.target.value)}
                      placeholder="Ví dụ: Bác Hùng - 0905..."
                      className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#163a5f]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="tdp-citizen-address"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    Số nhà / Kiệt / Ghi chú thêm:
                  </label>
                  <input
                    id="tdp-citizen-address"
                    type="text"
                    value={citizenAddressOrNote}
                    onChange={(e) => setCitizenAddressOrNote(e.target.value)}
                    placeholder="Ví dụ: Nhà số 12 kiệt 14, mắt kém nhờ kiểm tra giúp giấy tờ..."
                    className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#163a5f]"
                  />
                </div>

                {missingSummary && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs sm:text-sm text-amber-950 flex items-start gap-2">
                    <FileText className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                    <span>
                      <strong>Giấy tờ đang thiếu từ bước kiểm tra:</strong> {missingSummary}
                    </span>
                  </div>
                )}

                <SupportSend key={selectedGroup.id} group={selectedGroup} contact={citizenNameOrPhone}
                  body={[supportType,chosenService?.name,missingSummary && 'Giấy tờ cần kiểm tra: '+missingSummary,citizenAddressOrNote.trim()].filter(Boolean).join('\n')}
                  clear={()=>{setCitizenNameOrPhone('');setCitizenAddressOrNote('');setActionToast(null)}} />
                {/* Composed Message Preview */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase text-slate-500">
                      Tin nhắn riêng cho Zalo hoặc SMS:
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyMessageOnly}
                      className="text-xs font-bold text-[#163a5f] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép</span>
                    </button>
                  </div>
                  <p className="text-sm text-slate-800 font-medium leading-relaxed">
                    {composedMessage}
                  </p>
                </div>

                {!cleanCallDigits ? <p>Chưa có số liên hệ được xác minh.</p> : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <a
                    href={zaloHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => recordOutreach('zalo')}
                    className="min-h-[58px] px-4 py-3 rounded-2xl bg-[#0068ff] hover:bg-[#0055d4] text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-md transition-transform active:scale-98"
                  >
                    <MessageCircle className="w-5 h-5 shrink-0" />
                    <span>Nhắn Zalo ngay</span>
                  </a>

                  <a
                    href={smsHref}
                    onClick={() => recordOutreach('sms')}
                    className="min-h-[58px] px-4 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-md transition-transform active:scale-98"
                  >
                    <MessageSquare className="w-5 h-5 shrink-0" />
                    <span>Gửi tin SMS</span>
                  </a>

                  <a
                    href={telHref}
                    onClick={() => recordOutreach('call')}
                    className="min-h-[58px] px-4 py-3 rounded-2xl bg-[#163a5f] hover:bg-[#102c48] text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-md transition-transform active:scale-98"
                  >
                    <Phone className="w-5 h-5 text-amber-300 shrink-0" />
                    <span>Gọi điện ngay</span>
                  </a>
                </div>

                )}
                {actionToast && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-sm font-bold text-emerald-950 flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{actionToast}</span>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        {/* Recent Support Dispatch History for Current Ward */}
        {currentWardTdpRequests.length > 0 && (
          <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-3">
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Lịch sử gọi, Zalo và SMS trên máy này ({currentWardTdpRequests.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {currentWardTdpRequests.slice(0, 6).map((req) => (
                <div key={req.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>{req.groupName}</span>
                    <span className="uppercase text-[11px] text-[#163a5f]">
                      {req.channel}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-900">{req.supportType}</p>
                  {req.serviceName && (
                    <p className="text-slate-600">Thủ tục: {req.serviceName}</p>
                  )}
                  <p className="text-slate-500">{req.citizenNote}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
