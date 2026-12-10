import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  HeartHandshake,
  GraduationCap,
  HandHeart,
  UserPlus,
  Users,
  Gift,
  Briefcase,
  MapPin,
  Navigation,
  Home,
  Phone,
  Volume2,
  VolumeX,
  CheckCircle2,
  BarChart3,
  Calendar,
  Send,
  Search,
  Lock,
  Clock,
  ClipboardPlus,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CommunityActionType,
  CommunityProgram,
  HouseholdPolicyCategory,
  HouseholdRecord
} from '../types';
import {
  COMMUNITY_ACTION_META,
  COMMUNITY_PROGRAM_CATEGORY_LABELS,
  POLICY_CATEGORY_META
} from '../data/communityData';
import { WardDigitalMap } from './WardDigitalMap';

const ACTION_ORDER: CommunityActionType[] = [
  'hoc_nghe_ho_tro',
  'de_nghi_giup',
  'bao_nguoi_can_giup',
  'dang_ky_tinh_nguyen',
  'dong_gop',
  'tuyen_dung'
];

function ActionIcon({ type, className = 'w-6 h-6' }: { type: CommunityActionType; className?: string }) {
  switch (type) {
    case 'hoc_nghe_ho_tro':
      return <GraduationCap className={className} />;
    case 'de_nghi_giup':
      return <HandHeart className={className} />;
    case 'bao_nguoi_can_giup':
      return <UserPlus className={className} />;
    case 'dang_ky_tinh_nguyen':
      return <Users className={className} />;
    case 'dong_gop':
      return <Gift className={className} />;
    case 'tuyen_dung':
      return <Briefcase className={className} />;
  }
}

function formatDateTime(iso?: string): string {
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

export const CommunityRiseScreen: React.FC = () => {
  const {
    selectedWard,
    currentWardGroups,
    currentWardHouseholds,
    currentWardCommunityPrograms,
    currentWardCommunitySubmissions,
    communityFocusTab,
    clearCommunityFocusTab,
    addCommunitySubmission,
    addHouseholdVisitLog,
    setCurrentScreen,
    openAdminTab,
    readText,
    stopAudio,
    isSpeaking
  } = useApp();

  const [activeTab, setActiveTab] = useState<'actions' | 'households' | 'programs'>(
    communityFocusTab || 'actions'
  );

  // Sync external focus tab
  useEffect(() => {
    if (communityFocusTab) {
      setActiveTab(communityFocusTab);
      clearCommunityFocusTab();
    }
  }, [communityFocusTab, clearCommunityFocusTab]);

  // --- TAB 1: CHUNG TAY VƯƠN LÊN FORM STATE ---
  const formSectionRef = useRef<HTMLElement | null>(null);
  const [selectedAction, setSelectedAction] = useState<CommunityActionType>('hoc_nghe_ho_tro');
  const [formGroupId, setFormGroupId] = useState<string>(currentWardGroups[0]?.id || '');
  const [formProgramId, setFormProgramId] = useState<string>('');
  const [applicantName, setApplicantName] = useState<string>('');
  const [applicantPhone, setApplicantPhone] = useState<string>('');
  const [targetPersonName, setTargetPersonName] = useState<string>('');
  const [targetAddress, setTargetAddress] = useState<string>('');
  const [formTitle, setFormTitle] = useState<string>('');
  const [formDetails, setFormDetails] = useState<string>('');
  const [contributionOrJobMeta, setContributionOrJobMeta] = useState<string>('');
  const [submitSuccessMsg, setSubmitSuccessMsg] = useState<string | null>(null);

  // --- TAB 2: HOUSEHOLD BY TỔ & DIRECTIONS STATE ---
  const [selectedGroupId, setSelectedGroupId] = useState<string>(currentWardGroups[0]?.id || '');
  const [policyFilter, setPolicyFilter] = useState<HouseholdPolicyCategory | 'all'>('all');
  const [householdSearch, setHouseholdSearch] = useState<string>('');
  const [selectedHouseholdId, setSelectedHouseholdId] = useState<string>('');

  // Quick Visit Log State
  const [showVisitForm, setShowVisitForm] = useState<boolean>(false);
  const [visitorUnit, setVisitorUnit] = useState<string>('Chi hội Phụ nữ & Tổ trưởng Tổ dân phố');
  const [visitPurpose, setVisitPurpose] = useState<string>('Thăm hỏi, nắm bắt nhu cầu hỗ trợ & dạy nghề');
  const [visitSupportGiven, setVisitSupportGiven] = useState<string>('');
  const [visitNote, setVisitNote] = useState<string>('');
  const [visitSavedBanner, setVisitSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    if (currentWardGroups.length > 0) {
      if (!currentWardGroups.some((g) => g.id === selectedGroupId)) {
        setSelectedGroupId(currentWardGroups[0].id);
      }
      if (!currentWardGroups.some((g) => g.id === formGroupId)) {
        setFormGroupId(currentWardGroups[0].id);
      }
    }
  }, [selectedWard.id, currentWardGroups, selectedGroupId, formGroupId]);

  const activePrograms = useMemo(
    () => currentWardCommunityPrograms.filter((p) => p.isActive),
    [currentWardCommunityPrograms]
  );

  // Ward-wide & per-Tổ statistics
  const wardStats = useMemo(() => {
    const total = currentWardHouseholds.length;
    const chinhSach = currentWardHouseholds.filter((h) =>
      h.policyCategories.includes('gia_dinh_chinh_sach')
    ).length;
    const coCong = currentWardHouseholds.filter((h) =>
      h.policyCategories.includes('nguoi_co_cong')
    ).length;
    const ngheoCanNgheo = currentWardHouseholds.filter(
      (h) => h.policyCategories.includes('ho_ngheo') || h.policyCategories.includes('ho_can_ngheo')
    ).length;
    const phuNu = currentWardHouseholds.filter(
      (h) => h.policyCategories.includes('phu_nu_kho_khan') || h.womenAssociationMember
    ).length;
    const nctNeoDon = currentWardHouseholds.filter((h) =>
      h.policyCategories.includes('nguoi_cao_tuoi_neo_don')
    ).length;
    const totalVisits = currentWardHouseholds.reduce((sum, h) => sum + h.visitLogs.length, 0);
    return { total, chinhSach, coCong, ngheoCanNgheo, phuNu, nctNeoDon, totalVisits };
  }, [currentWardHouseholds]);

  const groupStatsMap = useMemo(() => {
    const map: Record<
      string,
      {
        total: number;
        chinhSach: number;
        coCong: number;
        hoNgheo: number;
        hoCanNgheo: number;
        phuNuKhoKhan: number;
        nctNeoDon: number;
        visits: number;
      }
    > = {};
    for (const grp of currentWardGroups) {
      const list = currentWardHouseholds.filter((h) => h.groupId === grp.id);
      map[grp.id] = {
        total: list.length,
        chinhSach: list.filter((h) => h.policyCategories.includes('gia_dinh_chinh_sach')).length,
        coCong: list.filter((h) => h.policyCategories.includes('nguoi_co_cong')).length,
        hoNgheo: list.filter((h) => h.policyCategories.includes('ho_ngheo')).length,
        hoCanNgheo: list.filter((h) => h.policyCategories.includes('ho_can_ngheo')).length,
        phuNuKhoKhan: list.filter((h) => h.policyCategories.includes('phu_nu_kho_khan')).length,
        nctNeoDon: list.filter((h) => h.policyCategories.includes('nguoi_cao_tuoi_neo_don')).length,
        visits: list.reduce((s, h) => s + h.visitLogs.length, 0)
      };
    }
    return map;
  }, [currentWardGroups, currentWardHouseholds]);

  const selectedGroup =
    currentWardGroups.find((g) => g.id === selectedGroupId) || currentWardGroups[0];

  const groupHouseholds = useMemo(() => {
    const q = householdSearch.trim().toLowerCase();
    return currentWardHouseholds.filter((hh) => {
      if (selectedGroup && hh.groupId !== selectedGroup.id) return false;
      if (policyFilter !== 'all' && !hh.policyCategories.includes(policyFilter)) return false;
      if (!q) return true;
      return (
        hh.headOfHousehold.toLowerCase().includes(q) ||
        hh.address.toLowerCase().includes(q) ||
        hh.houseCode.toLowerCase().includes(q) ||
        hh.notes.toLowerCase().includes(q)
      );
    });
  }, [currentWardHouseholds, selectedGroup, policyFilter, householdSearch]);

  useEffect(() => {
    if (groupHouseholds.length > 0 && !groupHouseholds.some((h) => h.id === selectedHouseholdId)) {
      setSelectedHouseholdId(groupHouseholds[0].id);
    } else if (groupHouseholds.length === 0) {
      setSelectedHouseholdId('');
    }
  }, [groupHouseholds, selectedHouseholdId]);

  const selectedHousehold: HouseholdRecord | undefined =
    groupHouseholds.find((h) => h.id === selectedHouseholdId) || groupHouseholds[0];

  const handleChooseActionCard = (action: CommunityActionType, program?: CommunityProgram) => {
    setSelectedAction(action);
    if (program) {
      setFormProgramId(program.id);
      if (program.groupId) setFormGroupId(program.groupId);
      setFormTitle(`Đăng ký: ${program.title}`);
    } else {
      if (action !== 'hoc_nghe_ho_tro') setFormProgramId('');
      setFormTitle('');
    }
    setSubmitSuccessMsg(null);
    setTimeout(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSubmitCommunityForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicantName.trim() || !formTitle.trim()) return;
    const grp = currentWardGroups.find((g) => g.id === formGroupId);
    const prog = currentWardCommunityPrograms.find((p) => p.id === formProgramId);

    addCommunitySubmission({
      id: `csub-${Date.now()}`,
      wardId: selectedWard.id,
      groupId: grp?.id,
      groupName: grp?.name || `Toàn ${selectedWard.name}`,
      actionType: selectedAction,
      programId: prog?.id,
      programTitle: prog?.title,
      applicantName: applicantName.trim(),
      applicantPhone: applicantPhone.trim() || undefined,
      targetPersonName: targetPersonName.trim() || undefined,
      targetAddress: targetAddress.trim() || undefined,
      title: formTitle.trim(),
      details: formDetails.trim() || COMMUNITY_ACTION_META[selectedAction].subtitle,
      contributionOrJobMeta: contributionOrJobMeta.trim() || undefined,
      status: 'moi_tiep_nhan',
      createdAt: new Date().toISOString()
    });

    const msg = `Đã ghi nhận "${COMMUNITY_ACTION_META[selectedAction].shortTitle}" của ${applicantName.trim()}. Tổ dân phố và Chi hội chuyên trách sẽ liên hệ kết nối sớm nhất!`;
    setSubmitSuccessMsg(msg);
    readText(msg);

    setApplicantName('');
    setApplicantPhone('');
    setTargetPersonName('');
    setTargetAddress('');
    setFormTitle('');
    setFormDetails('');
    setContributionOrJobMeta('');
  };

  const handleSaveVisitLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHousehold || !visitPurpose.trim()) return;
    addHouseholdVisitLog(selectedHousehold.id, {
      id: `vlog-${Date.now()}`,
      visitedAt: new Date().toISOString(),
      visitorUnit: visitorUnit.trim() || 'Cán bộ Tổ dân phố & Chi hội Phụ nữ',
      purpose: visitPurpose.trim(),
      supportGiven: visitSupportGiven.trim() || undefined,
      note: visitNote.trim() || undefined
    });
    setVisitSupportGiven('');
    setVisitNote('');
    setShowVisitForm(false);
    setVisitSavedBanner(`Đã lưu lịch sử thăm hỏi hộ ${selectedHousehold.headOfHousehold}!`);
    setTimeout(() => setVisitSavedBanner(null), 4000);
  };

  const publicJobsAndContributions = useMemo(
    () =>
      currentWardCommunitySubmissions.filter(
        (s) => s.actionType === 'tuyen_dung' || s.actionType === 'dong_gop'
      ),
    [currentWardCommunitySubmissions]
  );

  return (
    <div className="min-h-screen bg-[#f4f6f9] pb-16">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#861419] via-[#a9161d] to-[#861419] text-white border-b-4 border-[#ca8a04] px-4 sm:px-6 py-4 shadow-sm">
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
              <h1 className="text-lg sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                <HeartHandshake className="w-6 h-6 text-amber-300 shrink-0" />
                <span>CHUNG TAY VƯƠN LÊN &amp; DỮ LIỆU DÂN CƯ THEO TỔ</span>
              </h1>
              <p className="text-xs sm:text-sm text-amber-100">
                UBND {selectedWard.name} · Học nghề, Hỗ trợ, Tình nguyện, Tuyển dụng &amp; Thống kê – Chỉ đường Hộ gia đình
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openAdminTab('community')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-4 h-4 text-amber-300" />
              <span>Quản trị Hộ dân &amp; Chi hội</span>
            </button>

            <button
              type="button"
              onClick={() =>
                isSpeaking
                  ? stopAudio()
                  : readText(
                      `Chuyên mục Chung tay vươn lên tại ${selectedWard.name}. Bác có thể chạm vào các ô để đăng ký học nghề, đề nghị được giúp, báo hàng xóm cần quan tâm, đăng ký tình nguyện, đóng góp hoặc tìm việc làm. Cán bộ cũng có thể chọn Tổ và hộ gia đình để xem thống kê và chỉ đường thăm hỏi.`
                    )
              }
              className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${
                isSpeaking ? 'bg-red-800 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{isSpeaking ? 'Dừng đọc' : 'Nghe hướng dẫn'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('actions')}
            className={`min-h-[46px] px-4 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'actions'
                ? 'bg-[#be111a] text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <HeartHandshake className="w-4 h-4" />
            <span>1. Chung tay vươn lên &amp; Học nghề ({activePrograms.length} lớp)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('households')}
            className={`min-h-[46px] px-4 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'households'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Navigation className="w-4 h-4 text-amber-400" />
            <span>2. Hộ gia đình theo Tổ &amp; Chỉ đường ({wardStats.total} hộ)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('programs')}
            className={`min-h-[46px] px-4 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'programs'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>3. Thống kê theo Tổ &amp; Chương trình Chi hội Phụ nữ</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6">
        {/* ================= TAB 1: CHUNG TAY VƯƠN LÊN ================= */}
        {activeTab === 'actions' && (
          <>
            {/* 6 Direct Action Cards */}
            <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#be111a] block">
                  Kết nối cộng đồng 1 chạm
                </span>
                <h2 className="text-lg sm:text-xl font-black text-slate-950">
                  Bác hoặc gia đình muốn tham gia nội dung nào?
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {ACTION_ORDER.map((action) => {
                  const meta = COMMUNITY_ACTION_META[action];
                  const isActive = selectedAction === action;
                  return (
                    <button
                      key={action}
                      type="button"
                      onClick={() => handleChooseActionCard(action)}
                      className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                        meta.cardClass
                      } ${isActive ? 'ring-3 ring-[#be111a]/40 shadow-md scale-[1.01]' : 'shadow-2xs'}`}
                    >
                      <div className="w-11 h-11 rounded-xl bg-white/90 border border-current/20 flex items-center justify-center shrink-0">
                        <ActionIcon type={action} className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <span className="text-sm sm:text-base font-black block leading-tight">
                          {meta.shortTitle}
                        </span>
                        <span className="text-xs opacity-90 block leading-snug">
                          {meta.subtitle}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Interactive Participation Form + Active Vocational/Support Programs */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Submission Form */}
              <section
                ref={formSectionRef}
                className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border-2 border-[#be111a]/25 shadow-sm space-y-4"
              >
                <div className="pb-3 border-b border-slate-100">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase ${COMMUNITY_ACTION_META[selectedAction].badgeClass}`}
                  >
                    {COMMUNITY_ACTION_META[selectedAction].shortTitle}
                  </span>
                  <h2 className="text-lg font-black text-slate-950 mt-1">
                    {COMMUNITY_ACTION_META[selectedAction].label}
                  </h2>
                </div>

                <form onSubmit={handleSubmitCommunityForm} className="space-y-3.5 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1 text-xs">
                        Tổ dân phố / Khối phố:
                      </label>
                      <select
                        value={formGroupId}
                        onChange={(e) => setFormGroupId(e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-slate-900"
                      >
                        <option value="">Toàn {selectedWard.name}</option>
                        {currentWardGroups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedAction === 'hoc_nghe_ho_tro' && (
                      <div>
                        <label className="font-bold text-slate-700 block mb-1 text-xs">
                          Chọn lớp học nghề / chương trình:
                        </label>
                        <select
                          value={formProgramId}
                          onChange={(e) => {
                            setFormProgramId(e.target.value);
                            const p = activePrograms.find((x) => x.id === e.target.value);
                            if (p && !formTitle.trim()) {
                              setFormTitle(`Đăng ký: ${p.title}`);
                            }
                          }}
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-slate-900"
                        >
                          <option value="">-- Đăng ký nhu cầu khác --</option>
                          {activePrograms.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1 text-xs">
                        {selectedAction === 'tuyen_dung'
                          ? 'Tên cơ sở / Người tuyển dụng:'
                          : selectedAction === 'dong_gop'
                            ? 'Tên nhà hảo tâm / Đơn vị đóng góp:'
                            : 'Họ tên người đăng ký / người báo:'}{' '}
                        <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={applicantName}
                        onChange={(e) => setApplicantName(e.target.value)}
                        placeholder="Ví dụ: Cô Nguyễn Thị Lan..."
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900 font-semibold"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1 text-xs">
                        Số điện thoại liên hệ:
                      </label>
                      <input
                        type="tel"
                        value={applicantPhone}
                        onChange={(e) => setApplicantPhone(e.target.value)}
                        placeholder="0905..."
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900 font-mono"
                      />
                    </div>
                  </div>

                  {(selectedAction === 'bao_nguoi_can_giup' ||
                    selectedAction === 'de_nghi_giup' ||
                    selectedAction === 'tuyen_dung') && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedAction === 'bao_nguoi_can_giup' && (
                        <div>
                          <label className="font-bold text-slate-700 block mb-1 text-xs">
                            Tên người / hộ cần được quan tâm:
                          </label>
                          <input
                            type="text"
                            value={targetPersonName}
                            onChange={(e) => setTargetPersonName(e.target.value)}
                            placeholder="Ví dụ: Bà Sáu sống neo đơn..."
                            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900"
                          />
                        </div>
                      )}
                      <div className={selectedAction === 'bao_nguoi_can_giup' ? '' : 'sm:col-span-2'}>
                        <label className="font-bold text-slate-700 block mb-1 text-xs">
                          Địa chỉ cụ thể / Nơi làm việc:
                        </label>
                        <input
                          type="text"
                          value={targetAddress}
                          onChange={(e) => setTargetAddress(e.target.value)}
                          placeholder="Số nhà, kiệt/hẻm, tuyến đường..."
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900"
                        />
                      </div>
                    </div>
                  )}

                  {(selectedAction === 'dong_gop' || selectedAction === 'tuyen_dung') && (
                    <div>
                      <label className="font-bold text-slate-700 block mb-1 text-xs">
                        {selectedAction === 'tuyen_dung'
                          ? 'Mức lương / Quyền lợi / Thời gian làm việc:'
                          : 'Vật phẩm / Kinh phí dự kiến đóng góp:'}
                      </label>
                      <input
                        type="text"
                        value={contributionOrJobMeta}
                        onChange={(e) => setContributionOrJobMeta(e.target.value)}
                        placeholder={
                          selectedAction === 'tuyen_dung'
                            ? 'Ví dụ: 7 triệu/tháng, nhận làm bán thời gian hoặc tại nhà'
                            : 'Ví dụ: 100kg gạo hoặc 02 máy may hỗ trợ Chi hội Phụ nữ'
                        }
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900"
                      />
                    </div>
                  )}

                  <div>
                    <label className="font-bold text-slate-700 block mb-1 text-xs">
                      Tiêu đề tóm tắt nội dung: <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder={
                        selectedAction === 'hoc_nghe_ho_tro'
                          ? 'Ví dụ: Đăng ký học cắt may / làm bánh bán online'
                          : selectedAction === 'dang_ky_tinh_nguyen'
                            ? 'Ví dụ: Tình nguyện hỗ trợ sửa điện nước hoặc dạy kèm trẻ'
                            : 'Ghi ngắn gọn điều Bác muốn gửi...'
                      }
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900 font-bold"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1 text-xs">
                      Mô tả hoàn cảnh / Chi tiết thêm:
                    </label>
                    <textarea
                      rows={3}
                      value={formDetails}
                      onChange={(e) => setFormDetails(e.target.value)}
                      placeholder="Ghi rõ thời gian thuận tiện, hoàn cảnh hoặc yêu cầu cụ thể..."
                      className="w-full p-3 rounded-xl border border-slate-300 text-slate-900"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-[#be111a] hover:bg-[#990e15] text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-md cursor-pointer"
                  >
                    <Send className="w-5 h-5 text-amber-300" />
                    <span>Gửi thông tin tới Tổ dân phố &amp; Chi hội</span>
                  </button>

                  {submitSuccessMsg && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-xs sm:text-sm font-bold text-emerald-950 flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{submitSuccessMsg}</span>
                    </div>
                  )}
                </form>
              </section>

              {/* Right: Active Women's Union & Vocational Programs + Open Jobs/Contributions */}
              <div className="lg:col-span-6 space-y-5">
                <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-3.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-slate-950 flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-pink-700" />
                        <span>Lớp Dạy nghề &amp; Hỗ trợ đang mở ({activePrograms.length})</span>
                      </h2>
                      <p className="text-xs text-slate-600">
                        Chạm 1 nút để đăng ký tham gia chương trình của Chi hội Phụ nữ &amp; Phường
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {activePrograms.map((prog) => {
                      const remaining = Math.max(0, prog.slotsTotal - prog.slotsRegistered);
                      return (
                        <article
                          key={prog.id}
                          className="p-4 rounded-2xl bg-pink-50/50 border border-pink-200 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold">
                            <span className="px-2 py-0.5 rounded bg-pink-100 text-pink-900">
                              {COMMUNITY_PROGRAM_CATEGORY_LABELS[prog.category]}
                            </span>
                            <span className="text-emerald-800">
                              {prog.groupName || `Toàn ${selectedWard.name}`} · Còn {remaining}/{prog.slotsTotal} suất
                            </span>
                          </div>
                          <h3 className="text-sm sm:text-base font-black text-slate-950">{prog.title}</h3>
                          <p className="text-xs font-semibold text-slate-700">
                            Đơn vị tổ chức: {prog.organizer}
                          </p>
                          <div className="text-xs text-slate-600 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-pink-700 shrink-0" />
                              <span>{prog.schedule}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#be111a] shrink-0" />
                              <span>{prog.location}</span>
                            </div>
                          </div>
                          <p className="text-xs text-emerald-900 bg-white/80 p-2 rounded-xl border border-pink-200">
                            <strong>Quyền lợi:</strong> {prog.supportBenefits}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleChooseActionCard('hoc_nghe_ho_tro', prog)}
                            className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-pink-700 hover:bg-pink-800 text-white font-black text-xs sm:text-sm cursor-pointer transition-colors"
                          >
                            Đăng ký tham gia lớp / chương trình này
                          </button>
                        </article>
                      );
                    })}
                  </div>
                </section>

                {/* Recent Jobs & Contributions */}
                {publicJobsAndContributions.length > 0 && (
                  <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-3">
                    <h2 className="text-base font-black text-slate-950 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-indigo-700" />
                      <span>Tin Tuyển dụng &amp; Đóng góp cộng đồng tại {selectedWard.name}</span>
                    </h2>
                    <div className="space-y-2.5">
                      {publicJobsAndContributions.slice(0, 4).map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2 py-0.5 rounded font-black text-[10px] uppercase ${COMMUNITY_ACTION_META[item.actionType].badgeClass}`}
                            >
                              {COMMUNITY_ACTION_META[item.actionType].shortTitle}
                            </span>
                            <span className="text-slate-500">{item.groupName}</span>
                          </div>
                          <div className="font-black text-sm text-slate-950">{item.title}</div>
                          <p className="text-slate-700">{item.details}</p>
                          {item.contributionOrJobMeta && (
                            <div className="font-bold text-indigo-900">{item.contributionOrJobMeta}</div>
                          )}
                          <div className="text-slate-600 font-semibold">
                            Liên hệ: {item.applicantName}
                            {item.applicantPhone ? ` · ${item.applicantPhone}` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </>
        )}

        {/* ================= TAB 2: DỮ LIỆU HỘ GIA ĐÌNH THEO TỔ & CHỈ ĐƯỜNG ================= */}
        {activeTab === 'households' && (
          <div className="space-y-5">
            {/* Ward Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                <div className="text-[11px] font-bold text-slate-500">Tổng hộ quản lý</div>
                <div className="text-2xl font-black text-slate-950">{wardStats.total}</div>
              </div>
              <div className="bg-red-50 p-3.5 rounded-2xl border border-red-200 shadow-2xs">
                <div className="text-[11px] font-bold text-red-800">Gia đình chính sách</div>
                <div className="text-2xl font-black text-red-900">{wardStats.chinhSach}</div>
              </div>
              <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 shadow-2xs">
                <div className="text-[11px] font-bold text-amber-800">Người có công</div>
                <div className="text-2xl font-black text-amber-950">{wardStats.coCong}</div>
              </div>
              <div className="bg-rose-50 p-3.5 rounded-2xl border border-rose-200 shadow-2xs">
                <div className="text-[11px] font-bold text-rose-800">Hộ nghèo / Cận nghèo</div>
                <div className="text-2xl font-black text-rose-900">{wardStats.ngheoCanNgheo}</div>
              </div>
              <div className="bg-pink-50 p-3.5 rounded-2xl border border-pink-200 shadow-2xs">
                <div className="text-[11px] font-bold text-pink-800">Phụ nữ / Hội viên</div>
                <div className="text-2xl font-black text-pink-900">{wardStats.phuNu}</div>
              </div>
              <div className="bg-indigo-50 p-3.5 rounded-2xl border border-indigo-200 shadow-2xs">
                <div className="text-[11px] font-bold text-indigo-800">NCT neo đơn</div>
                <div className="text-2xl font-black text-indigo-900">{wardStats.nctNeoDon}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* LEFT: Step 1 Pick Tổ + Step 2 Pick Household */}
              <div className="lg:col-span-5 space-y-4">
                {/* Pick Tổ dân phố */}
                <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3">
                  <h2 className="text-base font-black text-slate-950">
                    1. Chọn Tổ dân phố ({currentWardGroups.length} tổ)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                    {currentWardGroups.map((grp) => {
                      const st = groupStatsMap[grp.id] || {
                        total: 0,
                        chinhSach: 0,
                        hoNgheo: 0,
                        hoCanNgheo: 0,
                        phuNuKhoKhan: 0
                      };
                      const isSel = selectedGroup?.id === grp.id;
                      return (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => setSelectedGroupId(grp.id)}
                          className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1 ${
                            isSel
                              ? 'bg-red-50 border-[#be111a] shadow-xs'
                              : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-sm text-slate-950">{grp.name}</span>
                            <span className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[11px] font-black text-slate-800">
                              {st.total} hộ
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {grp.leaderRole || 'Tổ trưởng'}: <strong>{grp.leaderName}</strong> ·{' '}
                            {grp.leaderPhone}
                          </div>
                          <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-bold">
                            <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-900">
                              Chính sách: {st.chinhSach}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-900">
                              Nghèo/CN: {st.hoNgheo + st.hoCanNgheo}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-pink-100 text-pink-900">
                              Phụ nữ: {st.phuNuKhoKhan}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Pick Household inside selected Tổ */}
                <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-black text-slate-950">
                      2. Chọn Hộ gia đình trong {selectedGroup?.name}
                    </h2>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={householdSearch}
                      onChange={(e) => setHouseholdSearch(e.target.value)}
                      placeholder="Tìm tên chủ hộ, số nhà, mã hộ..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {[
                      { id: 'all', label: 'Tất cả' },
                      { id: 'gia_dinh_chinh_sach', label: 'Chính sách' },
                      { id: 'nguoi_co_cong', label: 'Người có công' },
                      { id: 'ho_ngheo', label: 'Hộ nghèo' },
                      { id: 'ho_can_ngheo', label: 'Cận nghèo' },
                      { id: 'phu_nu_kho_khan', label: 'Phụ nữ cần hỗ trợ' },
                      { id: 'nguoi_cao_tuoi_neo_don', label: 'NCT neo đơn' }
                    ].map((flt) => (
                      <button
                        key={flt.id}
                        type="button"
                        onClick={() => setPolicyFilter(flt.id as HouseholdPolicyCategory | 'all')}
                        className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                          policyFilter === flt.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {flt.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                    {groupHouseholds.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">
                        Không có hộ gia đình nào khớp điều kiện lọc trong tổ này.
                      </p>
                    ) : (
                      groupHouseholds.map((hh) => {
                        const isSel = selectedHousehold?.id === hh.id;
                        return (
                          <button
                            key={hh.id}
                            type="button"
                            onClick={() => setSelectedHouseholdId(hh.id)}
                            className={`w-full p-3 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1 ${
                              isSel
                                ? 'bg-amber-50 border-[#be111a] shadow-xs'
                                : 'bg-white border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-black text-sm text-slate-950">
                                {hh.headOfHousehold}
                              </span>
                              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                {hh.houseCode}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600">{hh.address}</p>
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {hh.policyCategories.map((cat) => (
                                <span
                                  key={cat}
                                  className={`px-2 py-0.5 rounded border text-[10px] font-bold ${POLICY_CATEGORY_META[cat].badgeClass}`}
                                >
                                  {POLICY_CATEGORY_META[cat].shortLabel}
                                </span>
                              ))}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </section>
              </div>

              {/* RIGHT: Step 3 Household Details, Map Route Directions & Visit Logging */}
              <div className="lg:col-span-7 space-y-4">
                {!selectedHousehold ? (
                  <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center text-slate-500">
                    Chọn một Tổ dân phố và Hộ gia đình bên trái để xem chi tiết &amp; chỉ đường đến nhà.
                  </div>
                ) : (
                  <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-lg bg-[#be111a] text-white font-mono text-xs font-black">
                            {selectedHousehold.houseCode}
                          </span>
                          <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                            {selectedHousehold.groupName}
                          </span>
                          {selectedHousehold.womenAssociationMember && (
                            <span className="text-xs font-bold text-pink-900 bg-pink-100 px-2.5 py-0.5 rounded-lg">
                              Hội viên Chi hội Phụ nữ
                            </span>
                          )}
                        </div>
                        <h2 className="text-xl font-black text-slate-950 flex items-center gap-2">
                          <Home className="w-5 h-5 text-[#be111a] shrink-0" />
                          <span>{selectedHousehold.headOfHousehold}</span>
                        </h2>
                        <p className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-[#be111a] shrink-0" />
                          <span>{selectedHousehold.address}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {selectedHousehold.phone && (
                          <a
                            href={`tel:${selectedHousehold.phone.replace(/\D/g, '')}`}
                            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5"
                          >
                            <Phone className="w-4 h-4" />
                            <span>Gọi: {selectedHousehold.phone}</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            readText(
                              `Thông tin hộ ${selectedHousehold.headOfHousehold}, tại ${selectedHousehold.address}. Chỉ đường đi: ${selectedHousehold.directionsHint}`
                            )
                          }
                          className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4 text-amber-300" />
                          <span>Nghe chỉ đường</span>
                        </button>
                      </div>
                    </div>

                    {/* Policy Categories & Demographics */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <span className="font-black text-slate-800 block uppercase text-[11px]">
                          Diện quản lý / Chính sách
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedHousehold.policyCategories.map((cat) => (
                            <span
                              key={cat}
                              className={`px-2.5 py-1 rounded-lg border font-bold ${POLICY_CATEGORY_META[cat].badgeClass}`}
                            >
                              {POLICY_CATEGORY_META[cat].label}
                            </span>
                          ))}
                        </div>
                        <div className="text-slate-700 pt-1">
                          Nhân khẩu: <strong>{selectedHousehold.memberCount} người</strong> (Nữ:{' '}
                          {selectedHousehold.femaleCount} · Người cao tuổi: {selectedHousehold.elderlyCount})
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
                        <span className="font-black text-amber-950 block uppercase text-[11px]">
                          Nhu cầu quan tâm &amp; Hỗ trợ
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedHousehold.needsSupportTags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded bg-white border border-amber-300 font-bold text-amber-950"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <p className="text-slate-700 leading-snug">{selectedHousehold.notes}</p>
                      </div>
                    </div>

                    {/* Directions Section: Digital Map Route + Step-by-Step Text + Google Maps */}
                    <div className="space-y-3 p-4 rounded-2xl bg-sky-50/60 border border-sky-200">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-black text-sky-950 flex items-center gap-1.5">
                          <Navigation className="w-4 h-4 text-sky-700" />
                          <span>Chỉ đường từ {selectedGroup?.name || 'Nhà văn hóa Tổ'} đến nhà hộ dân</span>
                        </h3>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${selectedHousehold.lat},${selectedHousehold.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-black text-xs inline-flex items-center gap-1.5 shadow-2xs"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Mở chỉ đường Google Maps</span>
                        </a>
                      </div>

                      <p className="text-xs sm:text-sm font-semibold text-slate-900 bg-white p-3 rounded-xl border border-sky-200">
                        <strong>Lộ trình chi tiết:</strong> {selectedHousehold.directionsHint}
                      </p>

                      <WardDigitalMap
                        ward={selectedWard}
                        groups={currentWardGroups}
                        households={groupHouseholds}
                        selectedGroupId={selectedGroup?.id}
                        selectedHouseholdId={selectedHousehold.id}
                        onSelectHousehold={(hh) => setSelectedHouseholdId(hh.id)}
                        routeFromPoint={
                          selectedGroup
                            ? { x: selectedGroup.mapX, y: selectedGroup.mapY, label: selectedGroup.name }
                            : null
                        }
                        heightClass="h-[260px] sm:h-[300px]"
                      />
                    </div>

                    {/* Visit History & Quick Log Visit Button for Officers / Women's Union */}
                    <div className="space-y-3 pt-2 border-t border-slate-100">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-black text-slate-950 flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-[#be111a]" />
                          <span>Nhật ký thăm hỏi &amp; hỗ trợ hộ gia đình ({selectedHousehold.visitLogs.length})</span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowVisitForm((v) => !v)}
                          className="px-3.5 py-1.5 rounded-xl bg-[#be111a] hover:bg-[#990e15] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <ClipboardPlus className="w-4 h-4 text-amber-300" />
                          <span>{showVisitForm ? 'Đóng biểu mẫu' : 'Ghi nhận chuyến thăm hỏi'}</span>
                        </button>
                      </div>

                      {visitSavedBanner && (
                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-900">
                          {visitSavedBanner}
                        </div>
                      )}

                      {showVisitForm && (
                        <form
                          onSubmit={handleSaveVisitLog}
                          className="p-4 rounded-2xl bg-slate-50 border border-slate-300 space-y-2.5 text-xs"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="font-bold text-slate-700 block mb-1">Đoàn / Đơn vị thăm hỏi:</label>
                              <input
                                type="text"
                                required
                                value={visitorUnit}
                                onChange={(e) => setVisitorUnit(e.target.value)}
                                className="w-full p-2 rounded-xl border border-slate-300 bg-white font-semibold"
                              />
                            </div>
                            <div>
                              <label className="font-bold text-slate-700 block mb-1">Nội dung / Quà hỗ trợ:</label>
                              <input
                                type="text"
                                value={visitSupportGiven}
                                onChange={(e) => setVisitSupportGiven(e.target.value)}
                                placeholder="Ví dụ: Quà 300k, tư vấn lớp dạy nghề may..."
                                className="w-full p-2 rounded-xl border border-slate-300 bg-white"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="font-bold text-slate-700 block mb-1">Mục đích thăm hỏi:</label>
                            <input
                              type="text"
                              required
                              value={visitPurpose}
                              onChange={(e) => setVisitPurpose(e.target.value)}
                              className="w-full p-2 rounded-xl border border-slate-300 bg-white"
                            />
                          </div>
                          <div>
                            <label className="font-bold text-slate-700 block mb-1">Ghi chú thêm tình hình hộ:</label>
                            <input
                              type="text"
                              value={visitNote}
                              onChange={(e) => setVisitNote(e.target.value)}
                              placeholder="Tình hình sức khỏe, nhu cầu học nghề của thành viên..."
                              className="w-full p-2 rounded-xl border border-slate-300 bg-white"
                            />
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="submit"
                              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black cursor-pointer"
                            >
                              Lưu nhật ký thăm hỏi
                            </button>
                          </div>
                        </form>
                      )}

                      {selectedHousehold.visitLogs.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          Chưa có lịch sử thăm hỏi nào được ghi nhận cho hộ này.
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {selectedHousehold.visitLogs.map((log) => (
                            <div
                              key={log.id}
                              className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-0.5"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
                                <span className="text-emerald-800">{log.visitorUnit}</span>
                                <span className="font-mono">{formatDateTime(log.visitedAt)}</span>
                              </div>
                              <div className="font-black text-slate-900">{log.purpose}</div>
                              {log.supportGiven && (
                                <div className="text-slate-700">Hỗ trợ: {log.supportGiven}</div>
                              )}
                              {log.note && <div className="text-slate-600 italic">{log.note}</div>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: THỐNG KÊ THEO TỔ & CHI HỘI PHỤ NỮ ================= */}
        {activeTab === 'programs' && (
          <div className="space-y-6">
            {/* Per-Tổ Statistics Table */}
            <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-950">
                    Bảng Thống kê Dân cư Chính sách &amp; Hỗ trợ theo Tổ tại {selectedWard.name}
                  </h2>
                  <p className="text-xs text-slate-600">
                    Tổng hợp số liệu theo từng Tổ dân phố để Cán bộ các cấp &amp; Chi hội Phụ nữ lập kế hoạch thăm hỏi, mở lớp dạy nghề
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openAdminTab('community')}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
                >
                  Cập nhật dữ liệu &amp; Mở lớp mới (Quản trị)
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-600 border-b border-slate-200">
                      <th className="py-3 px-3.5">Tổ dân phố / Khối phố</th>
                      <th className="py-3 px-3 text-center">Tổng hộ</th>
                      <th className="py-3 px-3 text-center">Gia đình chính sách</th>
                      <th className="py-3 px-3 text-center">Người có công</th>
                      <th className="py-3 px-3 text-center">Hộ nghèo</th>
                      <th className="py-3 px-3 text-center">Cận nghèo</th>
                      <th className="py-3 px-3 text-center">Phụ nữ cần hỗ trợ</th>
                      <th className="py-3 px-3 text-center">NCT neo đơn</th>
                      <th className="py-3 px-3 text-center">Lượt đã thăm</th>
                      <th className="py-3 px-3.5 text-right">Xem hộ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentWardGroups.map((grp) => {
                      const st = groupStatsMap[grp.id] || {
                        total: 0,
                        chinhSach: 0,
                        coCong: 0,
                        hoNgheo: 0,
                        hoCanNgheo: 0,
                        phuNuKhoKhan: 0,
                        nctNeoDon: 0,
                        visits: 0
                      };
                      return (
                        <tr key={grp.id} className="hover:bg-slate-50/80">
                          <td className="py-3 px-3.5">
                            <div className="font-black text-slate-950">{grp.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {grp.leaderRole || 'Tổ trưởng'}: {grp.leaderName}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center font-black text-slate-900">{st.total}</td>
                          <td className="py-3 px-3 text-center font-bold text-red-800">{st.chinhSach}</td>
                          <td className="py-3 px-3 text-center font-bold text-amber-800">{st.coCong}</td>
                          <td className="py-3 px-3 text-center font-bold text-rose-800">{st.hoNgheo}</td>
                          <td className="py-3 px-3 text-center font-bold text-orange-800">{st.hoCanNgheo}</td>
                          <td className="py-3 px-3 text-center font-bold text-pink-800">{st.phuNuKhoKhan}</td>
                          <td className="py-3 px-3 text-center font-bold text-indigo-800">{st.nctNeoDon}</td>
                          <td className="py-3 px-3 text-center font-bold text-emerald-800">{st.visits}</td>
                          <td className="py-3 px-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedGroupId(grp.id);
                                setActiveTab('households');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#be111a] hover:bg-[#990e15] text-white font-bold text-[11px] cursor-pointer"
                            >
                              Chỉ đường hộ
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Women's Union Vocational & Support Programs Matching Target Households */}
            <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-950 flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-pink-700" />
                  <span>Gợi ý Kết nối Chi hội Phụ nữ &amp; Chương trình Hỗ trợ theo từng Tổ</span>
                </h2>
                <p className="text-xs text-slate-600">
                  Đối chiếu tự động các chương trình dạy nghề / thăm hỏi với danh sách hộ phù hợp trong Tổ để cán bộ mời tham gia kịp thời
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activePrograms.map((prog) => {
                  const candidateHouseholds = currentWardHouseholds.filter((hh) => {
                    if (prog.groupId && hh.groupId !== prog.groupId) return false;
                    if (prog.category === 'day_nghe_phu_nu' || prog.category === 'ho_tro_sinh_ke') {
                      return (
                        hh.policyCategories.includes('phu_nu_kho_khan') ||
                        hh.policyCategories.includes('ho_ngheo') ||
                        hh.policyCategories.includes('ho_can_ngheo')
                      );
                    }
                    if (prog.category === 'tham_hoi_chinh_sach') {
                      return (
                        hh.policyCategories.includes('gia_dinh_chinh_sach') ||
                        hh.policyCategories.includes('nguoi_co_cong') ||
                        hh.policyCategories.includes('nguoi_cao_tuoi_neo_don')
                      );
                    }
                    return true;
                  });

                  return (
                    <div
                      key={prog.id}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="px-2 py-0.5 rounded bg-pink-100 text-pink-900">
                          {prog.organizer}
                        </span>
                        <span className="text-slate-600">
                          {prog.groupName || `Toàn ${selectedWard.name}`}
                        </span>
                      </div>
                      <h3 className="text-sm font-black text-slate-950">{prog.title}</h3>
                      <div className="text-xs text-slate-700">
                        <strong>Hộ phù hợp cần mời/thăm hỏi ({candidateHouseholds.length} hộ):</strong>
                        {candidateHouseholds.length === 0 ? (
                          <span className="text-slate-500 ml-1">Chưa có hộ đánh dấu nhu cầu này.</span>
                        ) : (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {candidateHouseholds.map((hh) => (
                              <button
                                key={hh.id}
                                type="button"
                                onClick={() => {
                                  setSelectedGroupId(hh.groupId);
                                  setSelectedHouseholdId(hh.id);
                                  setActiveTab('households');
                                }}
                                className="px-2.5 py-1 rounded-xl bg-white hover:bg-amber-50 border border-slate-300 text-slate-900 font-bold text-[11px] cursor-pointer"
                              >
                                {hh.headOfHousehold} ({hh.groupName.split(' - ')[0]}) →
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
