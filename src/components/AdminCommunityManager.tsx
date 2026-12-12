import React, { useState, useMemo, useEffect } from 'react';
import {
  HeartHandshake,
  Home,
  GraduationCap,
  Plus,
  Edit3,
  Trash2,
  X,
  Save,
  MapPin,
  Filter,
  ChevronLeft,
  ChevronRight,
  Clock,
  History,
  Phone,
  ClipboardPlus,
  Power,
  CheckCircle2,
  Navigation,
  Search,
  BarChart3,
  Volume2,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CommunityProgram,
  CommunityProgramCategory,
  CommunitySubmissionStatus,
  HouseholdPolicyCategory,
  HouseholdRecord
} from '../types';
import {
  COMMUNITY_ACTION_META,
  COMMUNITY_PROGRAM_CATEGORY_LABELS,
  COMMUNITY_SUBMISSION_STATUS_LABELS,
  POLICY_CATEGORY_META
} from '../data/communityData';
import { getWardMapConfig } from '../data/residentialData';
import { WardDigitalMap } from './WardDigitalMap';

const PAGE_SIZE = 10;

const POLICY_KEYS: HouseholdPolicyCategory[] = [
  'gia_dinh_chinh_sach',
  'nguoi_co_cong',
  'ho_ngheo',
  'ho_can_ngheo',
  'phu_nu_kho_khan',
  'nguoi_cao_tuoi_neo_don',
  'ho_dan_thuong'
];

const PROGRAM_CATEGORIES: CommunityProgramCategory[] = [
  'day_nghe_phu_nu',
  'ho_tro_sinh_ke',
  'tham_hoi_chinh_sach',
  'dao_tao_ky_nang_so',
  'tuyen_dung_viec_lam'
];

function formatTimestamp(iso?: string): string {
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

export const AdminCommunityManager: React.FC = () => {
  const {
    selectedWard,
    currentWardGroups,
    currentWardHouseholds,
    currentWardCommunityPrograms,
    currentWardCommunitySubmissions,
    addHousehold,
    updateHousehold,
    deleteHousehold,
    addHouseholdVisitLog,
    addCommunityProgram,
    updateCommunityProgram,
    deleteCommunityProgram,
    updateCommunitySubmissionStatus,
    deleteCommunitySubmission,
    readText
  } = useApp();

  const [sectionTab, setSectionTab] = useState<'routing' | 'submissions' | 'households' | 'programs'>('routing');

  // --- SECTION 1 (CADRE ONLY): INTERACTIVE TỔ STATS, HOUSEHOLD LOOKUP & ROUTE DIRECTIONS ---
  const [routeGroupId, setRouteGroupId] = useState<string>(currentWardGroups[0]?.id || '');
  const [routePolicyFilter, setRoutePolicyFilter] = useState<HouseholdPolicyCategory | 'all'>('all');
  const [routeSearch, setRouteSearch] = useState<string>('');
  const [selectedHouseholdId, setSelectedHouseholdId] = useState<string>('');
  const [showInlineVisitForm, setShowInlineVisitForm] = useState<boolean>(false);
  const [inlineVisitorUnit, setInlineVisitorUnit] = useState<string>(
    'Tổ trưởng TDP, Chi hội Phụ nữ & Mặt trận Tổ quốc'
  );
  const [inlineVisitPurpose, setInlineVisitPurpose] = useState<string>(
    'Thăm hỏi, nắm bắt nhu cầu hỗ trợ & dạy nghề'
  );
  const [inlineVisitSupport, setInlineVisitSupport] = useState<string>('');
  const [inlineVisitNote, setInlineVisitNote] = useState<string>('');
  const [visitSavedBanner, setVisitSavedBanner] = useState<string | null>(null);

  // --- SECTION 2: SUBMISSIONS TABLE STATE ---
  const [hideCompletedSubs, setHideCompletedSubs] = useState<boolean>(true);
  const [subSearch, setSubSearch] = useState<string>('');
  const [subPage, setSubPage] = useState<number>(1);
  const [expandedSubLogId, setExpandedSubLogId] = useState<string | null>(null);

  // --- SECTION 3: HOUSEHOLDS CRUD STATE ---
  const [hhGroupFilter, setHhGroupFilter] = useState<string>('all');
  const [hhPolicyFilter, setHhPolicyFilter] = useState<HouseholdPolicyCategory | 'all'>('all');
  const [hhSearch, setHhSearch] = useState<string>('');
  const [editingHousehold, setEditingHousehold] = useState<HouseholdRecord | null>(null);
  const [needsTagsInput, setNeedsTagsInput] = useState<string>('');
  const [isHouseholdModalOpen, setIsHouseholdModalOpen] = useState<boolean>(false);

  // Quick Visit Log modal (used in CRUD grid)
  const [visitTargetHousehold, setVisitTargetHousehold] = useState<HouseholdRecord | null>(null);
  const [visitVisitorUnit, setVisitVisitorUnit] = useState<string>(
    'Tổ trưởng TDP, Chi hội Phụ nữ & Mặt trận Tổ quốc'
  );
  const [visitPurpose, setVisitPurpose] = useState<string>('Thăm hỏi, khảo sát nhu cầu hỗ trợ');
  const [visitSupportGiven, setVisitSupportGiven] = useState<string>('');
  const [visitNote, setVisitNote] = useState<string>('');

  // --- SECTION 4: PROGRAMS CRUD STATE ---
  const [editingProgram, setEditingProgram] = useState<CommunityProgram | null>(null);
  const [isProgramModalOpen, setIsProgramModalOpen] = useState<boolean>(false);

  useEffect(() => {
    setSubPage(1);
    setHhGroupFilter('all');
    setHhPolicyFilter('all');
    setHhSearch('');
    setRoutePolicyFilter('all');
    setRouteSearch('');
  }, [selectedWard.id]);

  useEffect(() => {
    if (currentWardGroups.length > 0 && !currentWardGroups.some((g) => g.id === routeGroupId)) {
      setRouteGroupId(currentWardGroups[0].id);
    }
  }, [selectedWard.id, currentWardGroups, routeGroupId]);

  useEffect(() => {
    setSubPage(1);
  }, [hideCompletedSubs, subSearch]);

  // Statistics across Ward & per Tổ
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
    return { total, chinhSach, coCong, ngheoCanNgheo, phuNu, nctNeoDon };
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

  const activePrograms = useMemo(
    () => currentWardCommunityPrograms.filter((p) => p.isActive),
    [currentWardCommunityPrograms]
  );

  const selectedRouteGroup =
    currentWardGroups.find((g) => g.id === routeGroupId) || currentWardGroups[0];

  const routeGroupHouseholds = useMemo(() => {
    const q = routeSearch.trim().toLowerCase();
    return currentWardHouseholds.filter((hh) => {
      if (selectedRouteGroup && hh.groupId !== selectedRouteGroup.id) return false;
      if (routePolicyFilter !== 'all' && !hh.policyCategories.includes(routePolicyFilter)) return false;
      if (!q) return true;
      return (
        hh.headOfHousehold.toLowerCase().includes(q) ||
        hh.address.toLowerCase().includes(q) ||
        hh.houseCode.toLowerCase().includes(q) ||
        hh.notes.toLowerCase().includes(q)
      );
    });
  }, [currentWardHouseholds, selectedRouteGroup, routePolicyFilter, routeSearch]);

  useEffect(() => {
    if (
      routeGroupHouseholds.length > 0 &&
      !routeGroupHouseholds.some((h) => h.id === selectedHouseholdId)
    ) {
      setSelectedHouseholdId(routeGroupHouseholds[0].id);
    } else if (routeGroupHouseholds.length === 0) {
      setSelectedHouseholdId('');
    }
  }, [routeGroupHouseholds, selectedHouseholdId]);

  const selectedHousehold: HouseholdRecord | undefined =
    routeGroupHouseholds.find((h) => h.id === selectedHouseholdId) || routeGroupHouseholds[0];

  // Filtered submissions
  const filteredSubmissions = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return [...currentWardCommunitySubmissions]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((item) => {
        if (hideCompletedSubs && item.status === 'da_hoan_thanh') return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.details.toLowerCase().includes(q) ||
          item.applicantName.toLowerCase().includes(q) ||
          (item.targetPersonName || '').toLowerCase().includes(q) ||
          (item.groupName || '').toLowerCase().includes(q)
        );
      });
  }, [currentWardCommunitySubmissions, hideCompletedSubs, subSearch]);

  const totalSubPages = Math.max(1, Math.ceil(filteredSubmissions.length / PAGE_SIZE));
  const safeSubPage = Math.min(subPage, totalSubPages);
  const pagedSubmissions = filteredSubmissions.slice(
    (safeSubPage - 1) * PAGE_SIZE,
    safeSubPage * PAGE_SIZE
  );

  // Filtered households for CRUD
  const filteredHouseholds = useMemo(() => {
    const q = hhSearch.trim().toLowerCase();
    return currentWardHouseholds.filter((hh) => {
      if (hhGroupFilter !== 'all' && hh.groupId !== hhGroupFilter) return false;
      if (hhPolicyFilter !== 'all' && !hh.policyCategories.includes(hhPolicyFilter)) return false;
      if (!q) return true;
      return (
        hh.headOfHousehold.toLowerCase().includes(q) ||
        hh.address.toLowerCase().includes(q) ||
        hh.houseCode.toLowerCase().includes(q) ||
        hh.groupName.toLowerCase().includes(q)
      );
    });
  }, [currentWardHouseholds, hhGroupFilter, hhPolicyFilter, hhSearch]);

  const pendingSubCount = currentWardCommunitySubmissions.filter(
    (s) => s.status !== 'da_hoan_thanh'
  ).length;

  // --- HANDLERS ---
  const handleSaveInlineVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHousehold || !inlineVisitPurpose.trim()) return;
    addHouseholdVisitLog(selectedHousehold.id, {
      id: `vlog-${Date.now()}`,
      visitedAt: new Date().toISOString(),
      visitorUnit: inlineVisitorUnit.trim() || 'Tổ dân phố, Chi hội & MTTQ',
      purpose: inlineVisitPurpose.trim(),
      supportGiven: inlineVisitSupport.trim() || undefined,
      note: inlineVisitNote.trim() || undefined
    });
    setInlineVisitSupport('');
    setInlineVisitNote('');
    setShowInlineVisitForm(false);
    setVisitSavedBanner(`Đã lưu nhật ký thăm hỏi hộ ${selectedHousehold.headOfHousehold}!`);
    setTimeout(() => setVisitSavedBanner(null), 4000);
  };

  const handleOpenAddHousehold = () => {
    const defaultGroup = currentWardGroups[0];
    const mapCfg = getWardMapConfig(selectedWard.id);
    setEditingHousehold({
      id: `hh-${Date.now()}`,
      wardId: selectedWard.id,
      groupId: defaultGroup?.id || '',
      groupName: defaultGroup?.name || '',
      houseCode: `${selectedWard.name.slice(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      headOfHousehold: '',
      phone: '',
      address: '',
      directionsHint: '',
      memberCount: 2,
      femaleCount: 1,
      elderlyCount: 0,
      policyCategories: ['ho_dan_thuong'],
      womenAssociationMember: false,
      needsSupportTags: [],
      notes: '',
      mapX: defaultGroup?.mapX ?? 50,
      mapY: defaultGroup?.mapY ?? 50,
      lat: defaultGroup?.lat ?? mapCfg.centerLat,
      lng: defaultGroup?.lng ?? mapCfg.centerLng,
      visitLogs: [],
      updatedAt: new Date().toISOString()
    });
    setNeedsTagsInput('');
    setIsHouseholdModalOpen(true);
  };

  const handleOpenEditHousehold = (hh: HouseholdRecord) => {
    setEditingHousehold({ ...hh });
    setNeedsTagsInput(hh.needsSupportTags.join(', '));
    setIsHouseholdModalOpen(true);
  };

  const handleTogglePolicyCategory = (cat: HouseholdPolicyCategory) => {
    if (!editingHousehold) return;
    const exists = editingHousehold.policyCategories.includes(cat);
    const next = exists
      ? editingHousehold.policyCategories.filter((c) => c !== cat)
      : [...editingHousehold.policyCategories, cat];
    setEditingHousehold({
      ...editingHousehold,
      policyCategories: next.length > 0 ? next : ['ho_dan_thuong']
    });
  };

  const handleSaveHousehold = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHousehold) return;
    const matchedGroup = currentWardGroups.find((g) => g.id === editingHousehold.groupId);
    const parsedTags = needsTagsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: HouseholdRecord = {
      ...editingHousehold,
      wardId: selectedWard.id,
      groupName: matchedGroup?.name || editingHousehold.groupName,
      needsSupportTags: parsedTags,
      updatedAt: new Date().toISOString()
    };

    if (currentWardHouseholds.some((h) => h.id === payload.id)) {
      updateHousehold(payload);
    } else {
      addHousehold(payload);
    }
    setIsHouseholdModalOpen(false);
    setEditingHousehold(null);
  };

  const handleSaveVisitLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitTargetHousehold || !visitPurpose.trim()) return;
    addHouseholdVisitLog(visitTargetHousehold.id, {
      id: `vlog-${Date.now()}`,
      visitedAt: new Date().toISOString(),
      visitorUnit: visitVisitorUnit.trim() || 'Tổ dân phố, Chi hội & MTTQ',
      purpose: visitPurpose.trim(),
      supportGiven: visitSupportGiven.trim() || undefined,
      note: visitNote.trim() || undefined
    });
    setVisitTargetHousehold(null);
    setVisitSupportGiven('');
    setVisitNote('');
  };

  const handleOpenAddProgram = () => {
    setEditingProgram({
      id: `prog-${Date.now()}`,
      wardId: selectedWard.id,
      groupId: undefined,
      groupName: undefined,
      title: '',
      category: 'day_nghe_phu_nu',
      organizer: `Hội LHPN & MTTQ ${selectedWard.name}`,
      schedule: '',
      location: '',
      targetAudience: 'Phụ nữ hộ nghèo, cận nghèo, lao động nữ tìm việc',
      supportBenefits: '',
      slotsTotal: 25,
      slotsRegistered: 0,
      isActive: true,
      createdAt: new Date().toISOString()
    });
    setIsProgramModalOpen(true);
  };

  const handleOpenEditProgram = (prog: CommunityProgram) => {
    setEditingProgram({ ...prog });
    setIsProgramModalOpen(true);
  };

  const handleSaveProgram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProgram) return;
    const matchedGroup = editingProgram.groupId
      ? currentWardGroups.find((g) => g.id === editingProgram.groupId)
      : undefined;

    const payload: CommunityProgram = {
      ...editingProgram,
      wardId: selectedWard.id,
      groupId: matchedGroup?.id || undefined,
      groupName: matchedGroup?.name || undefined
    };

    if (currentWardCommunityPrograms.some((p) => p.id === payload.id)) {
      updateCommunityProgram(payload);
    } else {
      addCommunityProgram(payload);
    }
    setIsProgramModalOpen(false);
    setEditingProgram(null);
  };

  return (
    <div className="space-y-3.5">
      {/* Sub-navigation Switcher (Protected Cadre Workspace - Compact 2-row layout) */}
      <div className="bg-white rounded-2xl p-3 sm:px-4 sm:py-3 border border-slate-200 shadow-xs space-y-2.5">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[#163a5f] text-[11px] font-black uppercase w-fit shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Phân hệ nội bộ: Tổ dân phố · Phường · Chi hội · MTTQ</span>
          </div>

          <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-1.5 leading-snug xl:text-right">
            <HeartHandshake className="w-4 h-4 text-[#163a5f] shrink-0" />
            <span>
              Dữ liệu Hộ gia đình theo Tổ, Chỉ đường thăm hỏi &amp; Chung tay vươn lên ({selectedWard.name})
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSectionTab('routing')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              sectionTab === 'routing'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Navigation className="w-3.5 h-3.5 text-amber-400" />
            <span>Thống kê Tổ &amp; Chỉ đường hộ ({wardStats.total})</span>
          </button>

          <button
            type="button"
            onClick={() => setSectionTab('submissions')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              sectionTab === 'submissions'
                ? 'bg-[#163a5f] text-white border-[#163a5f]'
                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5" />
            <span>Tiếp nhận Chung tay ({pendingSubCount} chờ)</span>
          </button>

          <button
            type="button"
            onClick={() => setSectionTab('households')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              sectionTab === 'households'
                ? 'bg-sky-700 text-white border-sky-700'
                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>Cập nhật Hộ dân ({currentWardHouseholds.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSectionTab('programs')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              sectionTab === 'programs'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Chương trình Chi hội / MTTQ ({currentWardCommunityPrograms.length})</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: CADRE ONLY - TỔ STATISTICS, HOUSEHOLD LOOKUP, ROUTE DIRECTIONS & VISIT LOGS */}
      {sectionTab === 'routing' && (
        <div className="space-y-4">
          {/* Ward Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div className="bg-white px-3 py-2.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold text-slate-500 leading-tight">Tổng hộ quản lý</div>
              <div className="text-xl font-black text-slate-950">{wardStats.total}</div>
            </div>
            <div className="bg-rose-50/70 px-3 py-2.5 rounded-2xl border border-rose-200 shadow-2xs flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold text-rose-900 leading-tight">Gia đình chính sách</div>
              <div className="text-xl font-black text-rose-950">{wardStats.chinhSach}</div>
            </div>
            <div className="bg-amber-50 px-3 py-2.5 rounded-2xl border border-amber-200 shadow-2xs flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold text-amber-800 leading-tight">Người có công</div>
              <div className="text-xl font-black text-amber-950">{wardStats.coCong}</div>
            </div>
            <div className="bg-rose-50 px-3 py-2.5 rounded-2xl border border-rose-200 shadow-2xs flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold text-rose-800 leading-tight">Hộ nghèo / Cận nghèo</div>
              <div className="text-xl font-black text-rose-900">{wardStats.ngheoCanNgheo}</div>
            </div>
            <div className="bg-pink-50 px-3 py-2.5 rounded-2xl border border-pink-200 shadow-2xs flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold text-pink-800 leading-tight">Phụ nữ / Hội viên</div>
              <div className="text-xl font-black text-pink-900">{wardStats.phuNu}</div>
            </div>
            <div className="bg-indigo-50 px-3 py-2.5 rounded-2xl border border-indigo-200 shadow-2xs flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold text-indigo-800 leading-tight">NCT neo đơn</div>
              <div className="text-xl font-black text-indigo-900">{wardStats.nctNeoDon}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: Step 1 Pick Tổ + Step 2 Pick Household */}
            <div className="lg:col-span-5 space-y-4">
              <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-3">
                <h3 className="text-sm sm:text-base font-black text-slate-950">
                  1. Chọn Tổ dân phố ({currentWardGroups.length} tổ)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                  {currentWardGroups.map((grp) => {
                    const st = groupStatsMap[grp.id] || {
                      total: 0,
                      chinhSach: 0,
                      hoNgheo: 0,
                      hoCanNgheo: 0,
                      phuNuKhoKhan: 0
                    };
                    const isSel = selectedRouteGroup?.id === grp.id;
                    return (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => setRouteGroupId(grp.id)}
                        className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1 ${
                          isSel
                            ? 'bg-sky-50 border-[#163a5f] shadow-xs'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-black text-xs sm:text-sm text-slate-950">{grp.name}</span>
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[11px] font-black text-slate-800">
                            {st.total} hộ
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          {grp.leaderRole || 'Tổ trưởng'}: <strong>{grp.leaderName}</strong> · {grp.leaderPhone}
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10px] font-bold">
                          <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-900 border border-rose-200">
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

              <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-black text-slate-950">
                    2. Chọn Hộ gia đình trong {selectedRouteGroup?.name}
                  </h3>
                  <button
                    type="button"
                    onClick={handleOpenAddHousehold}
                    className="px-2.5 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm hộ</span>
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={routeSearch}
                    onChange={(e) => setRouteSearch(e.target.value)}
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
                      onClick={() => setRoutePolicyFilter(flt.id as HouseholdPolicyCategory | 'all')}
                      className={`px-2 py-1 rounded-lg font-bold border cursor-pointer ${
                        routePolicyFilter === flt.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {flt.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {routeGroupHouseholds.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      Không có hộ gia đình nào khớp điều kiện lọc trong tổ này.
                    </p>
                  ) : (
                    routeGroupHouseholds.map((hh) => {
                      const isSel = selectedHousehold?.id === hh.id;
                      return (
                        <button
                          key={hh.id}
                          type="button"
                          onClick={() => setSelectedHouseholdId(hh.id)}
                          className={`w-full p-3 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1 ${
                            isSel
                              ? 'bg-sky-50 border-[#163a5f] shadow-xs'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-xs sm:text-sm text-slate-950">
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

            {/* RIGHT: Step 3 Household Details, Map Route & Visit Logs */}
            <div className="lg:col-span-7 space-y-4">
              {!selectedHousehold ? (
                <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center text-slate-500 text-sm">
                  Chọn một Tổ dân phố và Hộ gia đình bên trái để xem chi tiết &amp; chỉ đường thăm hỏi.
                </div>
              ) : (
                <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#163a5f] text-white font-mono text-xs font-black">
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
                      <h3 className="text-base sm:text-lg font-bold text-slate-950 flex items-center gap-2">
                        <Home className="w-5 h-5 text-[#163a5f] shrink-0" />
                        <span>{selectedHousehold.headOfHousehold}</span>
                      </h3>
                      <p className="text-xs sm:text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#163a5f] shrink-0" />
                        <span>{selectedHousehold.address}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {selectedHousehold.phone && (
                        <a
                          href={`tel:${selectedHousehold.phone.replace(/\D/g, '')}`}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5" />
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
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                        <span>Nghe chỉ đường</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEditHousehold(selectedHousehold)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Sửa hộ</span>
                      </button>
                    </div>
                  </div>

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

                  <div className="space-y-3 p-4 rounded-2xl bg-sky-50/60 border border-sky-200">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-sky-950 flex items-center gap-1.5">
                        <Navigation className="w-4 h-4 text-sky-700" />
                        <span>Chỉ đường từ {selectedRouteGroup?.name || 'Nhà văn hóa Tổ'} đến nhà hộ dân</span>
                      </h4>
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
                      households={routeGroupHouseholds}
                      selectedGroupId={selectedRouteGroup?.id}
                      selectedHouseholdId={selectedHousehold.id}
                      onSelectHousehold={(hh) => setSelectedHouseholdId(hh.id)}
                      routeFromPoint={
                        selectedRouteGroup
                          ? {
                              x: selectedRouteGroup.mapX,
                              y: selectedRouteGroup.mapY,
                              label: selectedRouteGroup.name
                            }
                          : null
                      }
                      heightClass="h-[260px] sm:h-[300px]"
                    />
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-slate-950 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-[#163a5f]" />
                        <span>Nhật ký thăm hỏi &amp; hỗ trợ ({selectedHousehold.visitLogs.length})</span>
                      </h4>
                      <button
                        type="button"
                        onClick={() => setShowInlineVisitForm((v) => !v)}
                        className="px-3.5 py-1.5 rounded-xl bg-[#163a5f] hover:bg-[#102c48] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <ClipboardPlus className="w-4 h-4 text-amber-300" />
                        <span>{showInlineVisitForm ? 'Đóng biểu mẫu' : 'Ghi nhận chuyến thăm hỏi'}</span>
                      </button>
                    </div>

                    {visitSavedBanner && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-900">
                        {visitSavedBanner}
                      </div>
                    )}

                    {showInlineVisitForm && (
                      <form
                        onSubmit={handleSaveInlineVisit}
                        className="p-4 rounded-2xl bg-slate-50 border border-slate-300 space-y-2.5 text-xs"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="font-bold text-slate-700 block mb-1">Đoàn / Đơn vị thăm hỏi:</label>
                            <input
                              type="text"
                              required
                              value={inlineVisitorUnit}
                              onChange={(e) => setInlineVisitorUnit(e.target.value)}
                              className="w-full p-2 rounded-xl border border-slate-300 bg-white font-semibold"
                            />
                          </div>
                          <div>
                            <label className="font-bold text-slate-700 block mb-1">Nội dung / Quà hỗ trợ:</label>
                            <input
                              type="text"
                              value={inlineVisitSupport}
                              onChange={(e) => setInlineVisitSupport(e.target.value)}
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
                            value={inlineVisitPurpose}
                            onChange={(e) => setInlineVisitPurpose(e.target.value)}
                            className="w-full p-2 rounded-xl border border-slate-300 bg-white"
                          />
                        </div>
                        <div>
                          <label className="font-bold text-slate-700 block mb-1">Ghi chú thêm tình hình hộ:</label>
                          <input
                            type="text"
                            value={inlineVisitNote}
                            onChange={(e) => setInlineVisitNote(e.target.value)}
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
                              <span className="font-mono">{formatTimestamp(log.visitedAt)}</span>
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

          {/* Per-Tổ Statistics Table & Program Matching for Cadres, Chi hội & MTTQ */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-black text-slate-950 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#163a5f]" />
                <span>Bảng Thống kê Dân cư Chính sách &amp; Hỗ trợ theo Tổ tại {selectedWard.name}</span>
              </h3>
              <p className="text-xs text-slate-600">
                Tổng hợp theo từng Tổ để Tổ dân phố, UBND Phường, Chi hội Phụ nữ và Mặt trận Tổ quốc lên kế hoạch thăm hỏi, mở lớp dạy nghề
              </p>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-600 border-b border-slate-200">
                    <th className="py-3 px-3.5">Tổ dân phố / Khối phố</th>
                    <th className="py-3 px-3 text-center">Tổng hộ</th>
                    <th className="py-3 px-3 text-center">Chính sách</th>
                    <th className="py-3 px-3 text-center">Người có công</th>
                    <th className="py-3 px-3 text-center">Hộ nghèo</th>
                    <th className="py-3 px-3 text-center">Cận nghèo</th>
                    <th className="py-3 px-3 text-center">Phụ nữ khó khăn</th>
                    <th className="py-3 px-3 text-center">NCT neo đơn</th>
                    <th className="py-3 px-3 text-center">Lượt thăm</th>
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
                        <td className="py-3 px-3 text-center font-bold text-rose-800">{st.chinhSach}</td>
                        <td className="py-3 px-3 text-center font-bold text-amber-800">{st.coCong}</td>
                        <td className="py-3 px-3 text-center font-bold text-rose-800">{st.hoNgheo}</td>
                        <td className="py-3 px-3 text-center font-bold text-orange-800">{st.hoCanNgheo}</td>
                        <td className="py-3 px-3 text-center font-bold text-pink-800">{st.phuNuKhoKhan}</td>
                        <td className="py-3 px-3 text-center font-bold text-indigo-800">{st.nctNeoDon}</td>
                        <td className="py-3 px-3 text-center font-bold text-emerald-800">{st.visits}</td>
                        <td className="py-3 px-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setRouteGroupId(grp.id)}
                            className="px-3 py-1.5 rounded-xl bg-[#163a5f] hover:bg-[#102c48] text-white font-bold text-[11px] cursor-pointer"
                          >
                            Chọn tổ này
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Matching candidate households for Chi hội Phụ nữ / MTTQ programs */}
            <div className="pt-2 space-y-3">
              <h4 className="text-sm font-black text-slate-950 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-pink-700" />
                <span>Đối chiếu Hộ phù hợp theo Tổ cho Lớp Dạy nghề Chi hội Phụ nữ &amp; Chương trình MTTQ</span>
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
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
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="px-2 py-0.5 rounded bg-pink-100 text-pink-900">{prog.organizer}</span>
                        <span className="text-slate-600">{prog.groupName || `Toàn ${selectedWard.name}`}</span>
                      </div>
                      <div className="font-black text-sm text-slate-950">{prog.title}</div>
                      <div>
                        <strong>Hộ phù hợp cần mời / thăm hỏi ({candidateHouseholds.length} hộ):</strong>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {candidateHouseholds.map((hh) => (
                            <button
                              key={hh.id}
                              type="button"
                              onClick={() => {
                                setRouteGroupId(hh.groupId);
                                setSelectedHouseholdId(hh.id);
                              }}
                              className="px-2.5 py-1 rounded-xl bg-white hover:bg-amber-50 border border-slate-300 text-slate-900 font-bold text-[11px] cursor-pointer"
                            >
                              {hh.headOfHousehold} ({hh.groupName.split(' - ')[0]}) →
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SECTION 2: CHUNG TAY SUBMISSIONS TABLE (10-ROW PAGINATED, HIDE COMPLETED DEFAULT) */}
      {sectionTab === 'submissions' && (
        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-black text-slate-900">
                Bảng Tiếp nhận "Chung tay vươn lên" tại {selectedWard.name}
              </h3>
              <p className="text-xs text-slate-500">
                {pendingSubCount} yêu cầu đang chờ / {currentWardCommunitySubmissions.length} tổng số · Mặc định ẩn mục đã hoàn thành và phân trang 10 dòng
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Tìm người gửi, tiêu đề, Tổ..."
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs text-slate-800 w-48 sm:w-56"
              />
              <button
                type="button"
                onClick={() => setHideCompletedSubs((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                  hideCompletedSubs
                    ? 'bg-amber-50 text-amber-950 border-amber-300'
                    : 'bg-slate-900 text-white border-slate-900'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>
                  {hideCompletedSubs ? 'Bỏ bộ lọc (Hiện cả đã xong)' : 'Đang hiện tất cả (Ẩn đã xong)'}
                </span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-600 border-b border-slate-200">
                  <th className="py-3 px-3.5">Ngày giờ &amp; Nhật ký</th>
                  <th className="py-3 px-3.5">Loại &amp; Người gửi</th>
                  <th className="py-3 px-3.5">Nội dung đăng ký / Báo tin / Tuyển dụng</th>
                  <th className="py-3 px-3.5">Tổ dân phố &amp; Địa chỉ</th>
                  <th className="py-3 px-3.5 text-right">Trạng thái &amp; Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedSubmissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      Không có hồ sơ Chung tay nào chưa xử lý khớp bộ lọc.
                      {hideCompletedSubs && currentWardCommunitySubmissions.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setHideCompletedSubs(false)}
                          className="ml-2 font-bold text-[#163a5f] underline cursor-pointer"
                        >
                          Bỏ bộ lọc để xem cả mục đã xong
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  pagedSubmissions.map((sub) => {
                    const actionMeta = COMMUNITY_ACTION_META[sub.actionType];
                    const logs =
                      sub.statusLogs && sub.statusLogs.length > 0
                        ? sub.statusLogs
                        : [
                            {
                              status: sub.status,
                              label: COMMUNITY_SUBMISSION_STATUS_LABELS[sub.status],
                              timestamp: sub.createdAt
                            }
                          ];
                    const isLogExpanded = expandedSubLogId === sub.id;

                    return (
                      <tr key={sub.id} className="hover:bg-slate-50/80 align-top">
                        <td className="py-3.5 px-3.5 whitespace-nowrap">
                          <div className="font-bold text-slate-900 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{formatTimestamp(sub.createdAt)}</span>
                          </div>
                          {sub.updatedAt && sub.updatedAt !== sub.createdAt && (
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Cập nhật: {formatTimestamp(sub.updatedAt)}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => setExpandedSubLogId(isLogExpanded ? null : sub.id)}
                            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                          >
                            <History className="w-3 h-3" />
                            <span>{isLogExpanded ? 'Ẩn nhật ký' : `Nhật ký (${logs.length})`}</span>
                          </button>
                          {isLogExpanded && (
                            <div className="mt-2 p-2 rounded-xl bg-slate-50 border border-slate-200 space-y-1 max-w-[230px] whitespace-normal">
                              {logs.map((lg, i) => (
                                <div key={i} className="text-[11px] leading-snug">
                                  <span className="font-bold text-slate-800">{lg.label}</span>
                                  <span className="text-slate-500 block">{formatTimestamp(lg.timestamp)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-3.5">
                          <span className={`inline-block px-2 py-0.5 rounded font-bold text-[11px] ${actionMeta.badgeClass}`}>
                            {actionMeta.shortTitle}
                          </span>
                          <div className="font-extrabold text-slate-900 mt-1">{sub.applicantName}</div>
                          {sub.applicantPhone && (
                            <a
                              href={`tel:${sub.applicantPhone.replace(/\s+/g, '')}`}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline mt-0.5"
                            >
                              <Phone className="w-3 h-3" />
                              <span>{sub.applicantPhone}</span>
                            </a>
                          )}
                        </td>

                        <td className="py-3.5 px-3.5 max-w-sm">
                          <div className="font-bold text-slate-900">{sub.title}</div>
                          {sub.programTitle && (
                            <div className="text-[11px] font-bold text-pink-800 mt-0.5">
                              Chương trình: {sub.programTitle}
                            </div>
                          )}
                          {sub.targetPersonName && (
                            <div className="text-[11px] font-bold text-teal-800 mt-0.5">
                              Người cần quan tâm: {sub.targetPersonName}
                            </div>
                          )}
                          <p className="text-slate-700 mt-1 leading-relaxed">{sub.details}</p>
                          {sub.contributionOrJobMeta && (
                            <span className="inline-block mt-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-900 font-semibold text-[11px] border border-indigo-200">
                              {sub.contributionOrJobMeta}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3.5">
                          <div className="font-semibold text-slate-800">
                            {sub.groupName || `Toàn ${selectedWard.name}`}
                          </div>
                          {sub.targetAddress && (
                            <div className="text-[11px] text-slate-600 mt-0.5 flex items-start gap-1">
                              <MapPin className="w-3 h-3 text-[#163a5f] shrink-0 mt-0.5" />
                              <span>{sub.targetAddress}</span>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                          <div className="flex flex-col items-end gap-2">
                            <select
                              aria-label="Cập nhật trạng thái hồ sơ Chung tay"
                              value={sub.status}
                              onChange={(e) =>
                                updateCommunitySubmissionStatus(
                                  sub.id,
                                  e.target.value as CommunitySubmissionStatus
                                )
                              }
                              className="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-white"
                            >
                              <option value="moi_tiep_nhan">Mới tiếp nhận</option>
                              <option value="dang_ket_noi">Đang kết nối</option>
                              <option value="da_hoan_thanh">Đã xong</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => deleteCommunitySubmission(sub.id)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                              title="Xóa bản ghi"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {filteredSubmissions.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
              <span>
                Hiển thị {(safeSubPage - 1) * PAGE_SIZE + 1}–
                {Math.min(safeSubPage * PAGE_SIZE, filteredSubmissions.length)} trên{' '}
                <strong>{filteredSubmissions.length}</strong> bản ghi
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeSubPage <= 1}
                  onClick={() => setSubPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 flex items-center gap-1 font-bold cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Trước
                </button>
                <span className="px-2 font-bold">
                  Trang {safeSubPage}/{totalSubPages}
                </span>
                <button
                  type="button"
                  disabled={safeSubPage >= totalSubPages}
                  onClick={() => setSubPage((p) => Math.min(totalSubPages, p + 1))}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 flex items-center gap-1 font-bold cursor-pointer"
                >
                  Sau
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SECTION 3: HOUSEHOLD REGISTRY CRUD BY TỔ */}
      {sectionTab === 'households' && (
        <section className="space-y-4">
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={hhGroupFilter}
                onChange={(e) => setHhGroupFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-white"
              >
                <option value="all">Tất cả Tổ dân phố ({currentWardHouseholds.length} hộ)</option>
                {currentWardGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({currentWardHouseholds.filter((h) => h.groupId === g.id).length} hộ)
                  </option>
                ))}
              </select>

              <select
                value={hhPolicyFilter}
                onChange={(e) => setHhPolicyFilter(e.target.value as HouseholdPolicyCategory | 'all')}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-white"
              >
                <option value="all">Mọi nhóm đối tượng</option>
                {POLICY_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {POLICY_CATEGORY_META[k].label}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={hhSearch}
                onChange={(e) => setHhSearch(e.target.value)}
                placeholder="Tìm tên chủ hộ, mã hộ, địa chỉ..."
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 w-52"
              />
            </div>

            <button
              type="button"
              onClick={handleOpenAddHousehold}
              className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0 self-start lg:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm Hộ gia đình mới</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredHouseholds.map((hh) => (
              <div
                key={hh.id}
                className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white text-[11px] font-mono font-bold">
                      {hh.houseCode}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      {hh.groupName}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-black text-slate-900">{hh.headOfHousehold}</h4>
                    <p className="text-xs text-slate-600 flex items-start gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#163a5f] shrink-0 mt-0.5" />
                      <span>{hh.address}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {hh.policyCategories.map((cat) => (
                      <span
                        key={cat}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${POLICY_CATEGORY_META[cat].badgeClass}`}
                      >
                        {POLICY_CATEGORY_META[cat].shortLabel}
                      </span>
                    ))}
                    {hh.womenAssociationMember && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-50 text-pink-900 border border-pink-300">
                        Hội viên Phụ nữ
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-slate-700 bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                    <div className="font-semibold">
                      {hh.memberCount} nhân khẩu ({hh.femaleCount} nữ · {hh.elderlyCount} cao tuổi) ·{' '}
                      {hh.visitLogs.length} lượt thăm hỏi
                    </div>
                    {hh.directionsHint && (
                      <div className="text-[11px] text-sky-900 mt-1">
                        <strong>Chỉ dẫn:</strong> {hh.directionsHint}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVisitTargetHousehold(hh)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <ClipboardPlus className="w-3.5 h-3.5" />
                      <span>Ghi thăm hỏi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRouteGroupId(hh.groupId);
                        setSelectedHouseholdId(hh.id);
                        setSectionTab('routing');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Chỉ đường</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEditHousehold(hh)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHousehold(hh.id)}
                      className="p-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                      title="Xóa hộ gia đình"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 4: WOMEN'S UNION, MTTQ & COMMUNITY PROGRAMS */}
      {sectionTab === 'programs' && (
        <section className="space-y-4">
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-900">
                Các Chương trình Hỗ trợ, MTTQ &amp; Lớp Dạy nghề Chi hội Phụ nữ ({selectedWard.name})
              </h3>
              <p className="text-xs text-slate-600">
                Quản lý lớp dạy nghề, hỗ trợ sinh kế, thăm hỏi chính sách cho từng Tổ hoặc toàn Phường
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenAddProgram}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm Chương trình / Lớp mới</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentWardCommunityPrograms.map((prog) => (
              <div
                key={prog.id}
                className={`bg-white rounded-3xl p-5 border shadow-xs flex flex-col justify-between gap-3 ${
                  prog.isActive ? 'border-slate-200' : 'border-slate-200 opacity-65'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-pink-50 text-pink-900 border border-pink-200 text-[11px] font-bold">
                      {COMMUNITY_PROGRAM_CATEGORY_LABELS[prog.category]}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        prog.isActive ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {prog.isActive ? 'Đang mở đăng ký' : 'Tạm đóng'}
                    </span>
                  </div>

                  <h4 className="text-base font-black text-slate-900">{prog.title}</h4>
                  <div className="text-xs text-slate-600 space-y-1">
                    <div>
                      <strong>Đơn vị tổ chức:</strong> {prog.organizer}
                    </div>
                    <div>
                      <strong>Phạm vi:</strong> {prog.groupName || `Toàn ${selectedWard.name}`}
                    </div>
                    <div>
                      <strong>Lịch học / Thời gian:</strong> {prog.schedule}
                    </div>
                    <div>
                      <strong>Địa điểm:</strong> {prog.location}
                    </div>
                    <div className="text-emerald-800 font-semibold">
                      <strong>Quyền lợi:</strong> {prog.supportBenefits}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => updateCommunityProgram({ ...prog, isActive: !prog.isActive })}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{prog.isActive ? 'Tạm đóng' : 'Mở lại'}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEditProgram(prog)}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCommunityProgram(prog.id)}
                      className="p-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                      title="Xóa chương trình"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* MODAL: ADD / EDIT HOUSEHOLD */}
      {isHouseholdModalOpen && editingHousehold && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-6 max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 bg-sky-800 text-white">
              <h3 className="font-black text-base">
                {currentWardHouseholds.some((h) => h.id === editingHousehold.id)
                  ? `Cập nhật Hộ gia đình (${editingHousehold.houseCode})`
                  : 'Thêm Hộ gia đình mới vào Tổ dân phố'}
              </h3>
              <button
                type="button"
                onClick={() => setIsHouseholdModalOpen(false)}
                className="text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveHousehold} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tổ dân phố (*):</label>
                  <select
                    value={editingHousehold.groupId}
                    onChange={(e) => setEditingHousehold({ ...editingHousehold, groupId: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold"
                  >
                    {currentWardGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Mã hộ gia đình (*):</label>
                  <input
                    type="text"
                    required
                    value={editingHousehold.houseCode}
                    onChange={(e) => setEditingHousehold({ ...editingHousehold, houseCode: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Số điện thoại liên hệ:</label>
                  <input
                    type="tel"
                    value={editingHousehold.phone || ''}
                    onChange={(e) => setEditingHousehold({ ...editingHousehold, phone: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                    placeholder="0905..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Họ tên Chủ hộ / Đại diện (*):</label>
                  <input
                    type="text"
                    required
                    value={editingHousehold.headOfHousehold}
                    onChange={(e) =>
                      setEditingHousehold({ ...editingHousehold, headOfHousehold: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Địa chỉ chi tiết (*):</label>
                  <input
                    type="text"
                    required
                    value={editingHousehold.address}
                    onChange={(e) => setEditingHousehold({ ...editingHousehold, address: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Chỉ dẫn đường đi vào nhà (ngõ, kiệt, mốc nhận biết):
                </label>
                <textarea
                  rows={2}
                  value={editingHousehold.directionsHint}
                  onChange={(e) =>
                    setEditingHousehold({ ...editingHousehold, directionsHint: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                  placeholder="Ví dụ: Từ Nhà văn hóa Tổ 12 đi thẳng 80m, rẽ trái kiệt 14..."
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tổng nhân khẩu:</label>
                  <input
                    type="number"
                    min={1}
                    value={editingHousehold.memberCount}
                    onChange={(e) =>
                      setEditingHousehold({
                        ...editingHousehold,
                        memberCount: Math.max(1, Number(e.target.value) || 1)
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Số nữ trong hộ:</label>
                  <input
                    type="number"
                    min={0}
                    value={editingHousehold.femaleCount}
                    onChange={(e) =>
                      setEditingHousehold({
                        ...editingHousehold,
                        femaleCount: Math.max(0, Number(e.target.value) || 0)
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Người cao tuổi:</label>
                  <input
                    type="number"
                    min={0}
                    value={editingHousehold.elderlyCount}
                    onChange={(e) =>
                      setEditingHousehold({
                        ...editingHousehold,
                        elderlyCount: Math.max(0, Number(e.target.value) || 0)
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1.5">Phân loại đối tượng / chính sách:</label>
                <div className="flex flex-wrap gap-2">
                  {POLICY_KEYS.map((cat) => {
                    const checked = editingHousehold.policyCategories.includes(cat);
                    return (
                      <label
                        key={cat}
                        className={`px-2.5 py-1.5 rounded-xl border font-bold cursor-pointer flex items-center gap-1.5 ${
                          checked
                            ? 'bg-sky-50 border-[#163a5f] text-[#163a5f]'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleTogglePolicyCategory(cat)}
                        />
                        <span>{POLICY_CATEGORY_META[cat].label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 font-bold text-pink-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingHousehold.womenAssociationMember)}
                    onChange={(e) =>
                      setEditingHousehold({
                        ...editingHousehold,
                        womenAssociationMember: e.target.checked
                      })
                    }
                  />
                  <span>Có hội viên Chi hội Phụ nữ trong hộ</span>
                </label>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nhu cầu hỗ trợ (ngăn cách bởi dấu phẩy):
                </label>
                <input
                  type="text"
                  value={needsTagsInput}
                  onChange={(e) => setNeedsTagsInput(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                  placeholder="Ví dụ: Học nghề may, Hỗ trợ vốn sinh kế, Thăm hỏi định kỳ"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Ghi chú hoàn cảnh chi tiết:</label>
                <textarea
                  rows={2}
                  value={editingHousehold.notes}
                  onChange={(e) => setEditingHousehold({ ...editingHousehold, notes: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Chạm lên bản đồ để đặt đúng vị trí nhà hộ dân (đang chọn: {editingHousehold.lat}, {editingHousehold.lng}):
                </label>
                <WardDigitalMap
                  ward={selectedWard}
                  groups={currentWardGroups}
                  selectedGroupId={editingHousehold.groupId}
                  selectedPin={{ x: editingHousehold.mapX, y: editingHousehold.mapY }}
                  interactivePinMode={true}
                  onSelectMapPoint={(x, y, lat, lng) =>
                    setEditingHousehold({ ...editingHousehold, mapX: x, mapY: y, lat, lng })
                  }
                  heightClass="h-[240px]"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsHouseholdModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Lưu Hộ gia đình</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: QUICK VISIT LOG */}
      {visitTargetHousehold && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-emerald-800 text-white">
              <h3 className="font-black text-sm sm:text-base">
                Ghi nhận Thăm hỏi · {visitTargetHousehold.headOfHousehold}
              </h3>
              <button
                type="button"
                onClick={() => setVisitTargetHousehold(null)}
                className="text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveVisitLog} className="p-6 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Đơn vị / Cán bộ đến thăm:</label>
                <input
                  type="text"
                  required
                  value={visitVisitorUnit}
                  onChange={(e) => setVisitVisitorUnit(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Mục đích thăm hỏi:</label>
                <input
                  type="text"
                  required
                  value={visitPurpose}
                  onChange={(e) => setVisitPurpose(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Hỗ trợ / Quà đã trao (nếu có):</label>
                <input
                  type="text"
                  value={visitSupportGiven}
                  onChange={(e) => setVisitSupportGiven(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                  placeholder="Ví dụ: Giới thiệu lớp dạy nghề may, tặng quà..."
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Ghi chú sau thăm:</label>
                <textarea
                  rows={2}
                  value={visitNote}
                  onChange={(e) => setVisitNote(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setVisitTargetHousehold(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Lưu Nhật ký thăm</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT WOMEN'S UNION / MTTQ / COMMUNITY PROGRAM */}
      {isProgramModalOpen && editingProgram && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-6 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#152c44] to-[#1e4d7a] text-white">
              <h3 className="font-black text-base">
                {currentWardCommunityPrograms.some((p) => p.id === editingProgram.id)
                  ? 'Chỉnh sửa Chương trình / Lớp học nghề'
                  : 'Thêm Chương trình Hỗ trợ / Dạy nghề mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsProgramModalOpen(false)}
                className="text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProgram} className="p-6 overflow-y-auto space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Tên chương trình / lớp học nghề (*):</label>
                <input
                  type="text"
                  required
                  value={editingProgram.title}
                  onChange={(e) => setEditingProgram({ ...editingProgram, title: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Phân loại:</label>
                  <select
                    value={editingProgram.category}
                    onChange={(e) =>
                      setEditingProgram({
                        ...editingProgram,
                        category: e.target.value as CommunityProgramCategory
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold"
                  >
                    {PROGRAM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {COMMUNITY_PROGRAM_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tổ chức tại:</label>
                  <select
                    value={editingProgram.groupId || ''}
                    onChange={(e) =>
                      setEditingProgram({ ...editingProgram, groupId: e.target.value || undefined })
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold"
                  >
                    <option value="">Toàn {selectedWard.name}</option>
                    {currentWardGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Đơn vị chủ trì (*):</label>
                  <input
                    type="text"
                    required
                    value={editingProgram.organizer}
                    onChange={(e) => setEditingProgram({ ...editingProgram, organizer: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Chỉ tiêu học viên / suất:</label>
                  <input
                    type="number"
                    min={1}
                    value={editingProgram.slotsTotal}
                    onChange={(e) =>
                      setEditingProgram({
                        ...editingProgram,
                        slotsTotal: Math.max(1, Number(e.target.value) || 1)
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Lịch học / Thời gian (*):</label>
                  <input
                    type="text"
                    required
                    value={editingProgram.schedule}
                    onChange={(e) => setEditingProgram({ ...editingProgram, schedule: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                    placeholder="Tối thứ 3-5-7 (19h00 - 21h00)"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Địa điểm (*):</label>
                  <input
                    type="text"
                    required
                    value={editingProgram.location}
                    onChange={(e) => setEditingProgram({ ...editingProgram, location: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Đối tượng ưu tiên:</label>
                <input
                  type="text"
                  value={editingProgram.targetAudience}
                  onChange={(e) => setEditingProgram({ ...editingProgram, targetAudience: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Quyền lợi &amp; Hỗ trợ đi kèm:</label>
                <textarea
                  rows={2}
                  value={editingProgram.supportBenefits}
                  onChange={(e) =>
                    setEditingProgram({ ...editingProgram, supportBenefits: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsProgramModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#163a5f] hover:bg-[#102c48] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Lưu Chương trình</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
