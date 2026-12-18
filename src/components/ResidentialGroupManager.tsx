import {db} from '../context/wardSync';
import {INITIAL_RESIDENTIAL_GROUPS} from '../data/residentialData';
import {Assign} from './SupportDesk';
import {Zone} from './SosDesk';
import React, { useState, useMemo } from 'react';
import {
  Users,
  Smartphone,
  Plus,
  Edit3,
  Trash2,
  Search,
  Download,
  CheckCircle2,
  MapPin,
  Clock,
  ShieldCheck,
  PauseCircle,
  PlayCircle
} from 'lucide-react';
import { ResidentialGroup, Ward } from '../types';
import { getWardMapConfig } from '../data/residentialData';
import { ResidentialGroupModal } from './ResidentialGroupModal';

interface ResidentialGroupManagerProps {
  selectedWard: Ward;
  wards: Ward[];
  currentWardGroups: ResidentialGroup[];
  allGroups: ResidentialGroup[];
  onAddGroup: (group: ResidentialGroup) => Promise<boolean>;
  onUpdateGroup: (group: ResidentialGroup) => Promise<boolean>;
  onDeleteGroup: (id: string) => Promise<boolean>;
}

export const ResidentialGroupManager: React.FC<ResidentialGroupManagerProps> = ({
  selectedWard,
  wards,
  currentWardGroups,
  allGroups,
  onAddGroup,
  onUpdateGroup,
  onDeleteGroup
}) => {
  const [focus,selectTeam]=useState<{id:string}|null>(null);
  const [leaders,setLeaders]=useState<string[]>([]);
  const [wardReady,setWardReady]=useState(false);
  const onRoster=React.useCallback((ids:string[],ready:boolean)=>{setLeaders(ids);setWardReady(ready)},[]);
  const legacy=useMemo<ResidentialGroup[]>(()=>{
    if(!db) return [];
    try {
      const rows=JSON.parse(localStorage.getItem('dvc_sontra_tdp_groups_v1')||'[]');
      return Array.isArray(rows)?rows.filter(g=>g?.leaderPhone && INITIAL_RESIDENTIAL_GROUPS.some(
        initial=>initial.id===g.id && initial.leaderPhone!==g.leaderPhone)):[];
    } catch {return [];}
  },[]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [editingGroup, setEditingGroup] = useState<ResidentialGroup | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentWardGroups.filter((g) => {
      const isGroupActive = g.isActive !== false;
      if (statusFilter === 'active' && !isGroupActive) return false;
      if (statusFilter === 'inactive' && isGroupActive) return false;
      if (!q) return true;
      const haystack = [
        g.name,
        g.areaDescription,
        g.meetingPoint,
        g.leaderName,
        g.leaderPhone,
        g.leaderZaloPhone,
        g.deputyLeaderName || '',
        g.digitalTeamName,
        g.digitalTeamLeader,
        g.digitalTeamPhone,
        ...(g.digitalTeamMembers || [])
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [currentWardGroups, searchQuery, statusFilter]);

  const activeCount = currentWardGroups.filter((g) => g.isActive !== false).length;
  const totalDigitalStaff = currentWardGroups.reduce(
    (sum, g) => sum + Number(Boolean(g.digitalTeamLeader)) + (g.digitalTeamMembers?.length || 0),
    0
  );
  const verifiedCount = currentWardGroups.filter((g) => Boolean(g.verifiedBy)).length;

  const handleOpenAdd = () => {
    const mapCfg = getWardMapConfig(selectedWard.id);
    setEditingGroup({
      id: `tdp-${Date.now()}`,
      wardId: selectedWard.id,
      name: `Tổ dân phố mới ${currentWardGroups.length + 1}`,
      areaDescription: 'Các tuyến đường / kiệt phụ trách',
      meetingPoint: `Nhà văn hóa Tổ dân phố ${currentWardGroups.length + 1}`,
      leaderName: '',
      leaderRole: 'Tổ trưởng Tổ dân phố',
      leaderPhone: '',
      leaderZaloPhone: '',
      deputyLeaderName: '',
      deputyLeaderPhone: '',
      digitalTeamName: `Tổ Công nghệ số cộng đồng số ${currentWardGroups.length + 1}`,
      digitalTeamLeader: '',
      digitalTeamPhone: '',
      digitalTeamZaloPhone: '',
      digitalTeamMembers: [],
      supportSchedule: 'Hỗ trợ người cao tuổi từ 08h00 - 17h00 hằng ngày qua Zalo/SMS',
      isActive: true,
      verifiedBy: `UBND ${selectedWard.name}`,
      mapX: 50,
      mapY: 50,
      lat: mapCfg.centerLat,
      lng: mapCfg.centerLng
    });
    setIsModalOpen(true);
  };

  const handleSave = async (savedGroup: ResidentialGroup) => {
    const exists = allGroups.some((g) => g.id === savedGroup.id);
    if (exists) {
      if (!await onUpdateGroup(savedGroup)) return;
      showToast(`Đã cập nhật thông tin Tổ trưởng & Tổ CNSCĐ cho "${savedGroup.name}".`);
    } else {
      if (!await onAddGroup(savedGroup)) return;
      showToast(`Đã thêm mới "${savedGroup.name}" vào danh bạ ${selectedWard.name}.`);
    }
    setIsModalOpen(false);
    setEditingGroup(null);
  };

  const handleToggleActive = async (group: ResidentialGroup) => {
    const nextActive = group.isActive === false;
    if (!await onUpdateGroup({ ...group, isActive: nextActive })) return;
    showToast(
      nextActive
        ? `Đã kích hoạt lại "${group.name}" trên màn hình công dân.`
        : `Đã chuyển "${group.name}" sang trạng thái Tạm ngưng / Đang kiện toàn.`
    );
  };

  const handleExportCSV = () => {
    const headers = [
      'Phường/Xã',
      'Tổ dân phố / Khối phố',
      'Khu vực phụ trách',
      'Nhà văn hóa',
      'Chức danh',
      'Tổ trưởng TDP',
      'SĐT Tổ trưởng',
      'Zalo Tổ trưởng',
      'Tổ phó / Dự phòng',
      'SĐT Tổ phó',
      'Tên Tổ CNSCĐ',
      'Đầu mối Tổ CNSCĐ',
      'SĐT CNSCĐ',
      'Zalo CNSCĐ',
      'Thành viên CNSCĐ',
      'Lịch trực hỗ trợ',
      'Trạng thái',
      'Xác nhận bởi',
      'Cập nhật gần nhất'
    ];
    const escapeCell = (v?: string | boolean) =>
      `"${String(v ?? '').replace(/"/g, '""')}"`;

    const rows = currentWardGroups.map((g) => [
      selectedWard.name,
      g.name,
      g.areaDescription,
      g.meetingPoint,
      g.leaderRole || 'Tổ trưởng Tổ dân phố',
      g.leaderName,
      g.leaderPhone,
      g.leaderZaloPhone,
      g.deputyLeaderName || '',
      g.deputyLeaderPhone || '',
      g.digitalTeamName,
      g.digitalTeamLeader,
      g.digitalTeamPhone,
      g.digitalTeamZaloPhone || g.digitalTeamPhone,
      (g.digitalTeamMembers || []).join('; '),
      g.supportSchedule,
      g.isActive !== false ? 'Đang hoạt động' : 'Tạm ngưng',
      g.verifiedBy || '',
      g.updatedAt ? new Date(g.updatedAt).toLocaleString('vi-VN') : ''
    ]);

    const csvContent =
      '\uFEFF' +
      [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join(
        '\n'
      );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `danh_ba_tdp_cnscd_${selectedWard.id}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất danh bạ Tổ trưởng & Tổ CNSCĐ ra tệp CSV (mở bằng Excel).');
  };

  return (
    <div className="space-y-4">
      {/* Top Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900">
            Tổ dân phố và Tổ công nghệ số cộng đồng
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý liên hệ tổ trưởng, thành viên, lịch trực và vị trí nhà văn hóa.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4 text-emerald-700" />
            <span>Xuất danh bạ CSV</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold text-xs shadow-xs cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm tổ dân phố</span>
          </button>
        </div>
      </div>

      <Assign ward={selectedWard.id} groups={currentWardGroups} focus={focus} onRoster={onRoster}/>
      <Zone/>
      {/* KPI Summary Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200">
          <span className="text-xs font-medium text-slate-600 block">
            Tổng số tổ
          </span>
          <span className="text-xl font-black text-slate-900 mt-0.5 block">
            {currentWardGroups.length} tổ
          </span>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200">
          <span className="text-xs font-medium text-slate-600 block">
            Tổ có trực SOS
          </span>
          <span className="text-xl font-black text-emerald-800 mt-0.5 block">
            {wardReady ? currentWardGroups.filter(g=>g.isActive!==false && leaders.includes(g.id)).length : 0} / {currentWardGroups.length} tổ
          </span>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200">
          <span className="text-xs font-medium text-slate-600 block">
            Tổ công nghệ số
          </span>
          <span className="text-xl font-black text-sky-900 mt-0.5 block">
            {totalDigitalStaff} thành viên
          </span>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200">
          <span className="text-xs font-medium text-slate-600 block">
            Đã xác minh
          </span>
          <span className="text-xl font-black text-amber-900 mt-0.5 block">
            {verifiedCount} / {currentWardGroups.length} tổ
          </span>
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-3.5 rounded-2xl border border-slate-200">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm tổ, khu vực, cán bộ hoặc số điện thoại"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-sky-600"
          />
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {[
            { id: 'all', label: `Tất cả (${currentWardGroups.length})` },
            { id: 'active', label: `Đang hoạt động (${activeCount})` },
            { id: 'inactive', label: `Tạm ngưng (${currentWardGroups.length - activeCount})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                statusFilter === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {toastMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-400 text-xs sm:text-sm font-bold text-emerald-950 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Groups Grid */}
      {filteredGroups.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-2">
          <p className="text-sm font-bold text-slate-700">
            Không tìm thấy Tổ dân phố hoặc thành viên Tổ CNSCĐ phù hợp.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('all');
            }}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
          >
            Xem tất cả
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredGroups.map((group) => {
            const isGroupActive = group.isActive !== false;
            const hasSeparateLeaderZalo =
              group.leaderZaloPhone &&
              group.leaderZaloPhone.replace(/\D/g, '') !== (group.leaderPhone || '').replace(/\D/g, '');
            const prior=legacy.find(g=>g.id===group.id && g.leaderPhone!==group.leaderPhone);
            const digitalZalo = group.digitalTeamZaloPhone || group.digitalTeamPhone || '';
            const hasSeparateDigitalZalo =
              digitalZalo.replace(/\D/g, '') !== (group.digitalTeamPhone || '').replace(/\D/g, '');

            return (
              <div
                key={group.id}
                className={`bg-white rounded-2xl p-4 border shadow-xs space-y-3 transition-all ${
                  isGroupActive ? 'border-slate-200' : 'border-amber-300 bg-amber-50/20'
                }`}
              >
                {prior && <button type="button" className="text-sm text-amber-900 bg-amber-50 p-2 rounded-lg"
                  onClick={()=>{setEditingGroup({...group,leaderPhone:prior.leaderPhone,
                    leaderZaloPhone:prior.leaderZaloPhone||prior.leaderPhone});setIsModalOpen(true);}}>
                  Kiểm tra số từng lưu trên máy này · {prior.leaderPhone}
                </button>}
                {/* Card Header */}
                <div className="flex flex-col sm:flex-row items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-black text-slate-900">{group.name}</h3>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                          isGroupActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-200 text-amber-950'
                        }`}
                      >
                        {isGroupActive ? 'Đang hoạt động' : 'Tạm ngưng'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{group.areaDescription}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(group)}
                      className="p-2 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 cursor-pointer"
                      title={isGroupActive ? 'Tạm ngưng tổ này' : 'Kích hoạt lại'}
                    >
                      {isGroupActive ? (
                        <PauseCircle className="w-4 h-4" />
                      ) : (
                        <PlayCircle className="w-4 h-4 text-emerald-700" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGroup(group);
                        setIsModalOpen(true);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 font-bold text-xs flex items-center gap-1 cursor-pointer"
                      title="Cập nhật thông tin Tổ trưởng & Tổ CNSCĐ"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Cập nhật</span>
                    </button>

                    {confirmDeleteId === group.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!await onDeleteGroup(group.id)) return;
                            setConfirmDeleteId(null);
                            showToast(`Đã xóa "${group.name}".`);
                          }}
                          className="px-2 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Xóa luôn
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(group.id)}
                        className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Xóa Tổ dân phố"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                  <span>{!isGroupActive?'Tạm ngưng':!leaders.includes(group.id)?'Chưa gán tài khoản tổ trưởng':wardReady?'Đã phân công nhận SOS':'Chưa phân công trực phường'}</span>
                  <button className="text-sky-800 underline" onClick={()=>selectTeam({id:group.id})}>Phân công nhận SOS</button>
                </div>
                {/* Two-Column Personnel Blocks */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Tổ trưởng TDP */}
                  <div className="p-3 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-black uppercase text-[#152c44]">
                      <Users className="w-3.5 h-3.5 text-[#163a5f]" />
                      <span>{group.leaderRole || 'Tổ trưởng TDP'}</span>
                    </div>
                    <p className="font-black text-slate-900 text-sm">{group.leaderName||'Chưa xác minh'}</p>
                    <p className="font-mono font-bold text-[#163a5f]">
                      ĐT/SMS: {group.leaderPhone}
                    </p>
                    <p className="font-mono font-semibold text-[#0068ff] text-[11px]">
                      Zalo: {!group.leaderPhone?'—':hasSeparateLeaderZalo ? group.leaderZaloPhone : `${group.leaderPhone} (cùng số)`}
                    </p>
                    {group.deputyLeaderName && (
                      <p className="text-[11px] text-slate-600 pt-1 border-t border-sky-200/70">
                        Dự phòng: <strong>{group.deputyLeaderName}</strong>
                        {group.deputyLeaderPhone ? ` · ${group.deputyLeaderPhone}` : ''}
                      </p>
                    )}
                  </div>

                  {/* Tổ CNSCĐ */}
                  <div className="p-3 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-black uppercase text-emerald-900">
                      <Smartphone className="w-3.5 h-3.5 text-emerald-700" />
                      <span className="truncate">{group.digitalTeamName}</span>
                    </div>
                    <p className="font-black text-slate-900 text-sm">{group.digitalTeamLeader||'Chưa xác minh'}</p>
                    <p className="font-mono font-bold text-emerald-800">
                      ĐT/SMS: {group.digitalTeamPhone}
                    </p>
                    <p className="font-mono font-semibold text-[#0068ff] text-[11px]">
                      Zalo: {!group.digitalTeamPhone?'—':hasSeparateDigitalZalo ? digitalZalo : `${group.digitalTeamPhone} (cùng số)`}
                    </p>
                    {(group.digitalTeamMembers || []).length > 0 && (
                      <p className="text-[11px] text-slate-700 pt-1 border-t border-emerald-200/70 leading-snug">
                        Thành viên: {(group.digitalTeamMembers || []).join(', ')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Meeting Point, Schedule & Last Verified */}
                <div className="text-xs text-slate-600 space-y-1 pt-1">
                  <p className="flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#163a5f] shrink-0 mt-0.5" />
                    <span>
                      <strong>Điểm tiếp dân:</strong> {group.meetingPoint || 'Chưa xác minh'}
                    </span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Lịch hỗ trợ:</strong> {group.supportSchedule}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 text-[11px] text-slate-500 border-t border-slate-100">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                      Xác nhận: {group.verifiedBy || 'Chưa xác minh'}
                    </span>
                    {group.updatedAt && (
                      <span>
                        Cập nhật: {new Date(group.updatedAt).toLocaleDateString('vi-VN')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ResidentialGroupModal
        isOpen={isModalOpen}
        initialGroup={editingGroup}
        isNew={Boolean(editingGroup && !allGroups.some((g) => g.id === editingGroup.id))}
        wards={wards}
        existingWardGroups={currentWardGroups}
        onClose={() => {
          setIsModalOpen(false);
          setEditingGroup(null);
        }}
        onSave={handleSave}
      />
    </div>
  );
};
