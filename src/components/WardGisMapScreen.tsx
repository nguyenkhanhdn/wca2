import React, { useMemo, useState, useEffect } from 'react';
import {
  ArrowLeft,
  MapPin,
  Users,
  Layers,
  Search,
  Phone,
  Building2,
  Compass,
  School,
  Stethoscope,
  ShoppingBasket,
  Trees,
  Landmark,
  Radio,
  ShieldCheck,
  Volume2,
  VolumeX,
  BarChart3,
  Clock
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getWardMapConfig } from '../data/residentialData';
import { WardMapCluster, ResidentialGroup } from '../types';
import { WardDigitalMap } from './WardDigitalMap';
import { OsmLiveSnapshot, OSM_CATEGORY_META } from '../utils/osmLiveData';

export const WardGisMapScreen: React.FC = () => {
  const {
    wards,
    selectedWard,
    selectedWardId,
    setSelectedWardId,
    currentWardGroups,
    currentWardCivicReports,
    setCurrentScreen,
    openAdminTab,
    readText,
    stopAudio,
    isSpeaking
  } = useApp();

  const mapConfig = useMemo(() => getWardMapConfig(selectedWard.id), [selectedWard.id]);
  const clusters = mapConfig.clusters || [];

  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [clusterDensityMode, setClusterDensityMode] = useState<boolean>(true);
  const [osmSnapshot, setOsmSnapshot] = useState<OsmLiveSnapshot | null>(null);
  const [focusedReportId, setFocusedReportId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedClusterId(null);
    setSelectedGroupId(null);
    setSearchQuery('');
    setOsmSnapshot(null);
    setFocusedReportId(null);
  }, [selectedWard.id]);

  const activeGroups = useMemo(
    () => currentWardGroups.filter((g) => g.isActive !== false),
    [currentWardGroups]
  );

  const openReports = useMemo(
    () => currentWardCivicReports.filter((r) => r.status !== 'da_hoan_thanh'),
    [currentWardCivicReports]
  );

  const activeCluster: WardMapCluster | null = useMemo(
    () => clusters.find((c) => c.id === selectedClusterId) || null,
    [clusters, selectedClusterId]
  );

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeGroups.filter((g) => {
      if (selectedClusterId && g.clusterId !== selectedClusterId) return false;
      if (!q) return true;
      return `${g.name} ${g.areaDescription} ${g.meetingPoint} ${g.leaderName} ${g.clusterName || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [activeGroups, selectedClusterId, searchQuery]);

  const selectedGroup: ResidentialGroup | null = useMemo(
    () => activeGroups.find((g) => g.id === selectedGroupId) || null,
    [activeGroups, selectedGroupId]
  );

  const totalEstimatedHouseholds = useMemo(() => {
    if (clusters.length > 0) {
      return clusters.reduce((sum, c) => sum + (c.estimatedHouseholds || 0), 0);
    }
    return activeGroups.reduce((sum, g) => sum + (g.estimatedHouseholds || 0), 0);
  }, [clusters, activeGroups]);

  const totalEstimatedPopulation = useMemo(() => {
    if (clusters.length > 0) {
      return clusters.reduce((sum, c) => sum + (c.estimatedPopulation || 0), 0);
    }
    return activeGroups.reduce((sum, g) => sum + (g.estimatedPopulation || 0), 0);
  }, [clusters, activeGroups]);

  const totalEstimatedArea = useMemo(() => {
    if (clusters.length === 0) return null;
    return clusters.reduce((sum, c) => sum + (c.estimatedAreaKm2 || 0), 0);
  }, [clusters]);

  const getClusterMetrics = (cl: WardMapCluster) => {
    const groupsInCluster = activeGroups.filter((g) => g.clusterId === cl.id);
    const groupIds = new Set(groupsInCluster.map((g) => g.id));
    const reportsInCluster = openReports.filter((r) => r.groupId && groupIds.has(r.groupId)).length;
    const density =
      cl.estimatedPopulation && cl.estimatedAreaKm2
        ? Math.round(cl.estimatedPopulation / cl.estimatedAreaKm2)
        : 0;
    return {
      groupCount: groupsInCluster.length,
      reportsInCluster,
      density
    };
  };

  const handleToggleCluster = (cl: WardMapCluster) => {
    setSelectedClusterId((prev) => (prev === cl.id ? null : cl.id));
    setSelectedGroupId(null);
  };

  const terrainLabel = (terrain?: WardMapCluster['terrain']) => {
    switch (terrain) {
      case 'ven_bien':
        return 'Ven biển';
      case 'do_thi':
        return 'Đô thị mới';
      case 'chan_deo':
        return 'Chân đèo / Sông';
      case 'mien_nui':
        return 'Miền núi';
      default:
        return 'Khu dân cư';
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] pb-16">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#152c44] via-[#1c3d5e] to-[#152c44] text-white border-b-3 border-[#ca8a04] px-4 sm:px-6 py-4 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setCurrentScreen('standby')}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-black/25 hover:bg-black/35 text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">Màn hình chờ</span>
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
                <Compass className="w-5 h-5 text-amber-300 shrink-0" />
                <span>BẢN ĐỒ GIS DÂN CƯ &amp; CỤM TỔ — {selectedWard.name.toUpperCase()}</span>
              </h1>
              <p className="text-xs sm:text-sm text-amber-100 mt-0.5 leading-snug">
                {mapConfig.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Chọn Phường để xem bản đồ GIS"
              value={selectedWardId}
              onChange={(e) => setSelectedWardId(e.target.value)}
              className="min-h-[42px] px-3 py-1.5 rounded-xl bg-black/25 border border-white/25 text-white font-bold text-xs sm:text-sm cursor-pointer"
            >
              {wards.map((w) => (
                <option key={w.id} value={w.id} className="text-slate-900">
                  {w.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                isSpeaking
                  ? stopAudio()
                  : readText(
                      `Đây là bản đồ số GIS OpenStreetMap của ${selectedWard.name}, hiển thị ${activeGroups.length} tổ dân phố${
                        clusters.length > 0 ? ` được chia thành ${clusters.length} cụm địa lý` : ''
                      }. Bác có thể chạm vào từng cụm tổ để phóng to và tra cứu nhà văn hóa, trường học, trạm y tế gần nhà.`
                    )
              }
              className={`min-h-[42px] px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer ${
                isSpeaking ? 'bg-amber-600 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{isSpeaking ? 'Dừng đọc' : 'Nghe hướng dẫn'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Top GIS KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-700" />
              <span>Tổ dân phố hiện có</span>
            </div>
            <div className="text-xl font-black text-[#152c44] mt-1 tabular-nums">
              {activeGroups.length} tổ
            </div>
            <div className="text-[11px] text-slate-500">
              {clusters.length > 0 ? `${clusters.length} cụm bản đồ GIS` : 'Đang hiển thị toàn phường'}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-sky-700" />
              <span>Quy mô dân cư (tham chiếu)</span>
            </div>
            <div className="text-xl font-black text-[#152c44] mt-1 tabular-nums">
              {totalEstimatedPopulation > 0
                ? `~${totalEstimatedPopulation.toLocaleString('vi-VN')}`
                : 'Đang cập nhật'}
            </div>
            <div className="text-[11px] text-slate-500">
              {totalEstimatedHouseholds > 0
                ? `~${totalEstimatedHouseholds.toLocaleString('vi-VN')} hộ ước tính`
                : 'Theo số liệu nội bộ'}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-indigo-700" />
              <span>Diện tích vùng GIS</span>
            </div>
            <div className="text-xl font-black text-[#152c44] mt-1 tabular-nums">
              {totalEstimatedArea ? `~${totalEstimatedArea.toFixed(1)} km²` : 'Toàn phường'}
            </div>
            <div className="text-[11px] text-slate-500">
              {selectedWard.id === 'ward-haivan' ? 'Phường loại đặc biệt' : selectedWard.city}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-amber-600" />
              <span>Phản ánh đang xử lý</span>
            </div>
            <div className="text-xl font-black text-[#152c44] mt-1 tabular-nums">
              {openReports.length} vụ
            </div>
            <button
              type="button"
              onClick={() => setCurrentScreen('civic_report')}
              className="text-[11px] font-bold text-[#163a5f] hover:underline cursor-pointer"
            >
              Gửi phản ánh mới →
            </button>
          </div>

          <div className="col-span-2 lg:col-span-1 bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-teal-700" />
              <span>Hạ tầng OSM thời gian thực</span>
            </div>
            <div className="text-xl font-black text-teal-800 mt-1 tabular-nums">
              {osmSnapshot ? `${osmSnapshot.pois.length} điểm` : 'Đang đồng bộ'}
            </div>
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>
                {osmSnapshot
                  ? osmSnapshot.sourceStatus === 'offline'
                    ? 'Ngoại tuyến Overpass'
                    : new Date(osmSnapshot.fetchedAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })
                  : 'OpenStreetMap Overpass'}
              </span>
            </div>
          </div>
        </div>

        {/* Cluster Selector Cards (e.g. 6 real geographic clusters of Phường Hải Vân) */}
        {clusters.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#163a5f]" />
                  <span>Các cụm bản đồ theo Tổ dân phố ({clusters.length} cụm · {activeGroups.length} tổ)</span>
                </h2>
                <p className="text-xs text-slate-600">
                  Chạm vào một cụm để thu gọn danh sách tổ và phóng to trực tiếp tới khu vực tương ứng trên OpenStreetMap.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 bg-white px-3 py-1.5 rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={clusterDensityMode}
                  onChange={(e) => setClusterDensityMode(e.target.checked)}
                  className="accent-[#163a5f] w-4 h-4"
                />
                <span>Tô màu theo mật độ dân cư</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {clusters.map((cl) => {
                const isSelected = cl.id === selectedClusterId;
                const metrics = getClusterMetrics(cl);
                return (
                  <button
                    key={cl.id}
                    type="button"
                    onClick={() => handleToggleCluster(cl)}
                    className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-sky-50/90 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                    style={isSelected ? { borderColor: cl.color } : undefined}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold text-white mb-1"
                          style={{ backgroundColor: cl.color }}
                        >
                          {terrainLabel(cl.terrain)} · {metrics.groupCount} tổ
                        </span>
                        <h3 className="text-sm font-black text-slate-900 leading-snug">
                          {cl.name}
                        </h3>
                      </div>
                      {metrics.reportsInCluster > 0 && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                          {metrics.reportsInCluster} phản ánh
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                      {cl.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 border-t border-slate-100 text-[11px] text-slate-700 font-semibold">
                      {cl.estimatedHouseholds && <span>~{cl.estimatedHouseholds.toLocaleString('vi-VN')} hộ</span>}
                      {cl.estimatedPopulation && <span>~{cl.estimatedPopulation.toLocaleString('vi-VN')} dân</span>}
                      {metrics.density > 0 && (
                        <span className="text-slate-500">
                          {metrics.density.toLocaleString('vi-VN')} ng/km²
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Main Split: Map (8 cols) + TDP Directory & Live OSM Breakdown (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-8 bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3">
            <WardDigitalMap
              ward={selectedWard}
              groups={activeGroups}
              reports={openReports}
              selectedClusterId={selectedClusterId}
              selectedGroupId={selectedGroupId}
              focusedReportId={focusedReportId}
              showOsmLiveByDefault={true}
              showClustersByDefault={true}
              clusterDensityMode={clusterDensityMode}
              onSelectCluster={(cl) => {
                setSelectedClusterId(cl ? cl.id : null);
                setSelectedGroupId(null);
              }}
              onSelectGroup={(grp) => {
                setSelectedGroupId(grp.id);
                if (grp.clusterId) setSelectedClusterId(grp.clusterId);
              }}
              onSelectReport={(rep) => setFocusedReportId(rep.id)}
              onOsmSnapshotChange={(snap) => setOsmSnapshot(snap)}
              heightClass="h-[420px] sm:h-[520px]"
            />

            {/* Selected Group quick info strip under map */}
            {selectedGroup && (
              <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[11px] font-bold text-[#163a5f] uppercase flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>
                      {selectedGroup.clusterName ? `Cụm ${selectedGroup.clusterName} · ` : ''}
                      {selectedGroup.name}
                    </span>
                  </div>
                  <p className="text-sm font-black text-slate-900">{selectedGroup.meetingPoint}</p>
                  <p className="text-xs text-slate-700">{selectedGroup.areaDescription}</p>
                  <p className="text-xs font-semibold text-slate-800">
                    {selectedGroup.leaderRole || 'Tổ trưởng'}: {selectedGroup.leaderName} ·{' '}
                    <span className="font-mono text-[#163a5f]">{selectedGroup.leaderPhone}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {selectedGroup.leaderPhone && (
                    <a
                      href={`tel:${selectedGroup.leaderPhone.replace(/\D/g, '')}`}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Gọi Tổ trưởng</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setCurrentScreen('tdp_connect')}
                    className="px-3.5 py-2 rounded-xl bg-[#163a5f] hover:bg-[#102c48] text-white text-xs font-bold cursor-pointer"
                  >
                    Kết nối Zalo/SMS
                  </button>
                </div>
              </div>
            )}

            {/* Live OSM Infrastructure Breakdown */}
            {osmSnapshot && (
              <div className="pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                    Thống kê hạ tầng dân sinh thực tế từ OpenStreetMap ({osmSnapshot.pois.length} điểm)
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Nguồn: Overpass API ·{' '}
                    {osmSnapshot.sourceStatus === 'live'
                      ? 'Vừa tải trực tiếp'
                      : osmSnapshot.sourceStatus === 'cached'
                        ? 'Đồng bộ gần đây'
                        : 'Chưa kết nối được API'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-xs">
                  {(
                    [
                      ['government', Landmark],
                      ['health', Stethoscope],
                      ['school', School],
                      ['market', ShoppingBasket],
                      ['community', Trees],
                      ['worship', Building2]
                    ] as const
                  ).map(([cat, Icon]) => (
                    <div
                      key={cat}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2"
                    >
                      <span
                        className="w-7 h-7 rounded-lg text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: OSM_CATEGORY_META[cat].color }}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0 leading-tight">
                        <div className="text-[10px] font-semibold text-slate-500 truncate">
                          {OSM_CATEGORY_META[cat].shortLabel}
                        </div>
                        <div className="text-sm font-black text-slate-900 tabular-nums">
                          {osmSnapshot.counts[cat]}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Right Sidebar: Searchable TDP List & Privacy-Aware Cadre Shortcut */}
          <aside className="lg:col-span-4 space-y-4">
            <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  Danh bạ Tổ dân phố ({filteredGroups.length})
                </h2>
                {activeCluster && (
                  <button
                    type="button"
                    onClick={() => setSelectedClusterId(null)}
                    className="text-[11px] font-bold text-[#163a5f] hover:underline cursor-pointer"
                  >
                    Xem tất cả
                  </button>
                )}
              </div>

              {activeCluster && (
                <div
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-white"
                  style={{ backgroundColor: activeCluster.color }}
                >
                  Đang lọc: {activeCluster.name}
                </div>
              )}

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên tổ, tuyến đường, tổ trưởng…"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#163a5f]/30"
                />
              </div>

              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {filteredGroups.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">
                    Không tìm thấy tổ dân phố phù hợp.
                  </p>
                ) : (
                  filteredGroups.map((grp) => {
                    const isSel = grp.id === selectedGroupId;
                    return (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => {
                          setSelectedGroupId(grp.id);
                          if (grp.clusterId) setSelectedClusterId(grp.clusterId);
                        }}
                        className={`w-full p-3 rounded-2xl border text-left transition-all cursor-pointer space-y-1 ${
                          isSel
                            ? 'bg-sky-50 border-[#163a5f] shadow-xs'
                            : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs sm:text-sm font-black text-slate-900">
                            {grp.name}
                          </span>
                          {grp.estimatedHouseholds && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                              ~{grp.estimatedHouseholds} hộ
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                          {grp.areaDescription}
                        </p>
                        <div className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
                          <span className="font-semibold text-slate-800 truncate">
                            {grp.leaderName}
                          </span>
                          <span className="font-mono font-bold text-[#163a5f] shrink-0">
                            {grp.leaderPhone}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </section>

            {/* Privacy-aware Cadre Household Registry Link */}
            <section className="bg-gradient-to-br from-[#152c44] to-[#1e4d7a] rounded-3xl p-4 text-white shadow-sm space-y-2.5">
              <div className="flex items-center gap-2 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" />
                <span>Phân hệ nội bộ Cán bộ</span>
              </div>
              <p className="text-xs text-slate-100 leading-relaxed">
                Thông tin chi tiết từng hộ gia đình chính sách, hộ nghèo, người có công và chỉ đường thăm hỏi theo tổ được bảo mật riêng trong cổng Cán bộ Tổ dân phố, Phường &amp; MTTQ.
              </p>
              <button
                type="button"
                onClick={() => openAdminTab('community')}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm cursor-pointer transition-colors"
              >
                Mở dữ liệu Hộ gia đình theo Tổ (Đăng nhập)
              </button>
            </section>
          </aside>
        </div>

        {/* Transparent Data Provenance Notice */}
        <p className="text-[11px] text-slate-500 text-center leading-relaxed px-2">
          Ghi chú: Nền bản đồ và lớp tiện ích hạ tầng (trường học, y tế, chợ, cơ quan) được đồng bộ trực tiếp từ OpenStreetMap / Overpass API. Danh sách 29 tổ dân phố Phường Hải Vân phản ánh cấu trúc sắp xếp năm 2026; số điện thoại liên hệ mẫu, số hộ/dân ước tính và đa giác ranh giới cụm là dữ liệu tham chiếu để cán bộ tiếp tục chuẩn hóa.
        </p>
      </div>
    </div>
  );
};
