import React, { useRef, useState, useEffect } from 'react';
import {
  MapPin,
  Landmark,
  Users,
  Zap,
  Construction,
  Trash2,
  ShieldAlert,
  HelpCircle,
  Home,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Crosshair,
  Eye,
  EyeOff,
  Route,
  ExternalLink
} from 'lucide-react';
import {
  Ward,
  ResidentialGroup,
  CivicIssueReport,
  CivicIssueCategory,
  HouseholdRecord
} from '../types';
import { getWardMapConfig, CATEGORY_LABELS } from '../data/residentialData';

interface WardDigitalMapProps {
  ward: Ward;
  groups: ResidentialGroup[];
  reports?: CivicIssueReport[];
  households?: HouseholdRecord[];
  selectedPin?: { x: number; y: number } | null;
  selectedGroupId?: string | null;
  selectedHouseholdId?: string | null;
  focusedReportId?: string | null;
  routeFromPoint?: { x: number; y: number; label?: string } | null;
  interactivePinMode?: boolean;
  onSelectMapPoint?: (x: number, y: number, lat: number, lng: number) => void;
  onSelectGroup?: (group: ResidentialGroup) => void;
  onSelectReport?: (report: CivicIssueReport) => void;
  onSelectHousehold?: (household: HouseholdRecord) => void;
  heightClass?: string;
}

const CATEGORY_COLORS: Record<CivicIssueCategory, string> = {
  dien: '#d97706', // amber-600
  duong: '#7c3aed', // violet-600 (đường/cống)
  rac: '#059669', // emerald-600
  an_ninh: '#1d4ed8', // blue-700
  khac: '#475569' // slate-600
};

function CategoryPinIcon({ category }: { category: CivicIssueCategory }) {
  switch (category) {
    case 'dien':
      return <Zap className="w-3.5 h-3.5 text-white" />;
    case 'duong':
      return <Construction className="w-3.5 h-3.5 text-white" />;
    case 'rac':
      return <Trash2 className="w-3.5 h-3.5 text-white" />;
    case 'an_ninh':
      return <ShieldAlert className="w-3.5 h-3.5 text-white" />;
    default:
      return <HelpCircle className="w-3.5 h-3.5 text-white" />;
  }
}

export const WardDigitalMap: React.FC<WardDigitalMapProps> = ({
  ward,
  groups,
  reports = [],
  households = [],
  selectedPin,
  selectedGroupId,
  selectedHouseholdId,
  focusedReportId,
  routeFromPoint,
  interactivePinMode = false,
  onSelectMapPoint,
  onSelectGroup,
  onSelectReport,
  onSelectHousehold,
  heightClass = 'h-[360px] sm:h-[420px]'
}) => {
  groups = groups.filter(g=>g.hasPin!==false);
  const activeHousehold = households.find((h) => h.id === selectedHouseholdId);
  const activeGroup = groups.find((g) => g.id === selectedGroupId);
  const focusedReport = reports.find((r) => r.id === focusedReportId);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const config = getWardMapConfig(ward.id);

  // Zoom, Pan & Full-View Expansion State
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const dragOriginRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    initPanX: number;
    initPanY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef<boolean>(false);

  // Layer Visibility Controls (Ẩn/Hiện từng nhóm thông tin trên bản đồ)
  const [showBaseLandmarks, setShowBaseLandmarks] = useState<boolean>(true);
  const [showRoads, setShowRoads] = useState<boolean>(true);
  const [showGroups, setShowGroups] = useState<boolean>(true);
  const [showHouseholds, setShowHouseholds] = useState<boolean>(true);
  const [onlySelectedHousehold, setOnlySelectedHousehold] = useState<boolean>(false);
  const [showReports, setShowReports] = useState<boolean>(true);
  const [showRoute, setShowRoute] = useState<boolean>(true);
  const [hideSecondaryLabels, setHideSecondaryLabels] = useState<boolean>(false);

  // Clamp pan within reasonable bounds based on zoom level
  const clampPan = (px: number, py: number, targetZoom: number) => {
    if (targetZoom <= 1 || !viewportRef.current) return { x: 0, y: 0 };
    const rect = viewportRef.current.getBoundingClientRect();
    const maxOffsetX = ((targetZoom - 1) * rect.width) / 2;
    const maxOffsetY = ((targetZoom - 1) * rect.height) / 2;
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, px)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, py))
    };
  };

  // Reset zoom/pan when switching wards
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [ward.id]);

  const handleZoomStep = (delta: number) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(3.4, Number((prev + delta).toFixed(2))));
      setPan((p) => clampPan(p.x, p.y, next));
      return next;
    });
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleFocusTarget = () => {
    const target =
      activeHousehold
        ? { x: activeHousehold.mapX, y: activeHousehold.mapY }
        : selectedPin
          ? { x: selectedPin.x, y: selectedPin.y }
          : focusedReport
            ? { x: focusedReport.mapX, y: focusedReport.mapY }
            : activeGroup
              ? { x: activeGroup.mapX, y: activeGroup.mapY }
              : { x: 50, y: 50 };

    if (!viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const targetZoom = Math.max(zoom, 1.85);
    const offsetX = ((50 - target.x) / 100) * rect.width * targetZoom;
    const offsetY = ((50 - target.y) / 100) * rect.height * targetZoom;
    setZoom(targetZoom);
    setPan(clampPan(offsetX, offsetY, targetZoom));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button[data-map-marker="true"]')) return;

    dragOriginRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      initPanX: pan.x,
      initPanY: pan.y,
      moved: false
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragOriginRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      drag.moved = true;
    }
    if (zoom > 1 && drag.moved) {
      setPan(clampPan(drag.initPanX + dx, drag.initPanY + dy, zoom));
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragOriginRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      if (drag.moved) {
        suppressClickRef.current = true;
        setTimeout(() => {
          suppressClickRef.current = false;
        }, 80);
      }
      dragOriginRef.current = null;
    }
    setIsDragging(false);
  };

  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) return;
    if (!interactivePinMode || !onSelectMapPoint || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const x = Math.max(4, Math.min(96, Math.round(rawX * 10) / 10));
    const y = Math.max(5, Math.min(95, Math.round(rawY * 10) / 10));

    const lat = Number((config.centerLat + ((50 - y) / 100) * config.latSpan).toFixed(5));
    const lng = Number((config.centerLng + ((x - 50) / 100) * config.lngSpan).toFixed(5));
    onSelectMapPoint(x, y, lat, lng);
  };

  // Determine households to display based on visibility filters
  const displayedHouseholds = !showHouseholds
    ? []
    : onlySelectedHousehold && activeHousehold
      ? [activeHousehold]
      : households;

  // Counter-scale markers gently when zooming so zooming spreads out overlapping badges cleanly
  const markerCounterScale = Number((1 / Math.pow(zoom, 0.72)).toFixed(3));

  // External Google Maps coordinate for quick link
  const externalLat = activeHousehold?.lat ?? focusedReport?.lat ?? activeGroup?.lat ?? config.centerLat;
  const externalLng = activeHousehold?.lng ?? focusedReport?.lng ?? activeGroup?.lng ?? config.centerLng;
  const externalMapsUrl = activeHousehold
    ? `https://www.google.com/maps/dir/?api=1&destination=${externalLat},${externalLng}`
    : `https://www.google.com/maps/search/?api=1&query=${externalLat},${externalLng}`;

  const mapViewportContent = (
    <div className="space-y-2">
      {/* Top Toolbar: Zoom Controls & Layer Visibility Toggles */}
      <div className="flex flex-col gap-2 bg-white rounded-2xl p-2.5 border border-slate-200 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Zoom & Pan Controls */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => handleZoomStep(-0.35)}
              disabled={zoom <= 1}
              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              title="Thu nhỏ bản đồ"
            >
              <ZoomOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Thu nhỏ</span>
            </button>

            <span className="px-2 py-1 rounded-lg bg-slate-900 text-white font-mono text-[11px] font-bold min-w-[50px] text-center">
              {Math.round(zoom * 100)}%
            </span>

            <button
              type="button"
              onClick={() => handleZoomStep(0.35)}
              disabled={zoom >= 3.4}
              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              title="Phóng to bản đồ để tách các điểm gần nhau"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Phóng to</span>
            </button>

            <button
              type="button"
              onClick={handleFocusTarget}
              className="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              title="Phóng to và căn giữa vào đối tượng đang chọn"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tâm điểm</span>
            </button>

            {zoom > 1 && (
              <button
                type="button"
                onClick={handleResetView}
                className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Đặt lại tỉ lệ 100%"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>100%</span>
              </button>
            )}
          </div>

          {/* Expand & Google Maps Link */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHideSecondaryLabels((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer ${
                hideSecondaryLabels
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
              title="Ẩn bớt nhãn chữ phụ để tránh đè chữ khi nhiều điểm gần nhau"
            >
              {hideSecondaryLabels ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{hideSecondaryLabels ? 'Đang ẩn nhãn phụ' : 'Gọn nhãn chữ'}</span>
            </button>

            <a
              href={externalMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold flex items-center gap-1 shadow-2xs"
              title="Mở vị trí hiện tại trên Google Maps"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Google Maps</span>
            </a>

            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title={isExpanded ? 'Thu gọn bản đồ' : 'Mở rộng bản đồ toàn khung'}
            >
              {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isExpanded ? 'Thu gọn' : 'Mở rộng'}</span>
            </button>
          </div>
        </div>

        {/* Layer Visibility Toggle Row (Ẩn / Hiện các nhóm thông tin trên bản đồ) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100 text-[11px]">
          <span className="font-black text-slate-500 uppercase tracking-wider mr-1">
            Lớp hiển thị:
          </span>

          {households.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowHouseholds((v) => !v)}
                className={`px-2 py-0.5 rounded-lg font-bold border flex items-center gap-1 cursor-pointer ${
                  showHouseholds
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white text-slate-500 border-slate-300 line-through'
                }`}
              >
                <Home className="w-3 h-3" />
                <span>Hộ dân ({households.length})</span>
              </button>

              {showHouseholds && activeHousehold && households.length > 1 && (
                <button
                  type="button"
                  onClick={() => setOnlySelectedHousehold((v) => !v)}
                  className={`px-2 py-0.5 rounded-lg font-bold border cursor-pointer ${
                    onlySelectedHousehold
                      ? 'bg-[#163a5f] text-white border-[#163a5f]'
                      : 'bg-sky-50 text-[#163a5f] border-sky-200 hover:bg-sky-100'
                  }`}
                >
                  {onlySelectedHousehold ? '✓ Chỉ hiện hộ đang chọn' : 'Chỉ hiện hộ đang chọn'}
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => setShowGroups((v) => !v)}
            className={`px-2 py-0.5 rounded-lg font-bold border flex items-center gap-1 cursor-pointer ${
              showGroups
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-500 border-slate-300 line-through'
            }`}
          >
            <Users className="w-3 h-3" />
            <span>Tổ dân phố ({groups.length})</span>
          </button>

          {reports.length > 0 && (
            <button
              type="button"
              onClick={() => setShowReports((v) => !v)}
              className={`px-2 py-0.5 rounded-lg font-bold border flex items-center gap-1 cursor-pointer ${
                showReports
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-slate-500 border-slate-300 line-through'
              }`}
            >
              <ShieldAlert className="w-3 h-3" />
              <span>Phản ánh ({reports.length})</span>
            </button>
          )}

          {routeFromPoint && activeHousehold && (
            <button
              type="button"
              onClick={() => setShowRoute((v) => !v)}
              className={`px-2 py-0.5 rounded-lg font-bold border flex items-center gap-1 cursor-pointer ${
                showRoute
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-500 border-slate-300 line-through'
              }`}
            >
              <Route className="w-3 h-3" />
              <span>Tuyến chỉ đường</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowBaseLandmarks((v) => !v)}
            className={`px-2 py-0.5 rounded-lg font-bold border flex items-center gap-1 cursor-pointer ${
              showBaseLandmarks
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-white text-slate-500 border-slate-300 line-through'
            }`}
          >
            <Landmark className="w-3 h-3" />
            <span>UBND &amp; Địa danh</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRoads((v) => !v)}
            className={`px-2 py-0.5 rounded-lg font-bold border cursor-pointer ${
              showRoads
                ? 'bg-slate-700 text-white border-slate-700'
                : 'bg-white text-slate-500 border-slate-300 line-through'
            }`}
          >
            <span>Tên đường</span>
          </button>
        </div>
      </div>

      {/* Interactive Zoomable & Pannable Map Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onClick={handleContainerClick}
        role={interactivePinMode ? 'button' : 'region'}
        aria-label={
          interactivePinMode
            ? `Bản đồ số ${ward.name}, chạm vào điểm bất kỳ để đặt ghim vị trí`
            : `Bản đồ số ${ward.name}`
        }
        className={`relative w-full ${
          isExpanded ? 'h-[68vh] min-h-[460px]' : heightClass
        } rounded-2xl overflow-hidden border-2 border-slate-300 bg-[#f6f5f0] select-none shadow-inner touch-none ${
          interactivePinMode
            ? 'cursor-crosshair'
            : zoom > 1
              ? isDragging
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : ''
        }`}
      >
        {/* Transformed Canvas */}
        <div
          ref={canvasRef}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 180ms ease-out'
          }}
          className="absolute inset-0 w-full h-full"
        >
          {/* Subtle map grid, roads & water edge */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <defs>
              <pattern id={`grid-${ward.id}`} width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e2e8f0" strokeWidth="0.35" />
              </pattern>
            </defs>
            <rect width="100" height="100" fill={`url(#grid-${ward.id})`} />

            {/* Urban green / residential blocks */}
            <rect x="20" y="14" width="24" height="20" rx="2" fill="#e9f2e6" opacity="0.7" />
            <rect x="58" y="48" width="20" height="18" rx="2" fill="#e9f2e6" opacity="0.65" />
            <rect x="22" y="74" width="26" height="14" rx="2" fill="#edf1f5" opacity="0.8" />

            {/* River or Bay water edge */}
            {config.waterEdge === 'right' && (
              <path d="M 88 0 L 100 0 L 100 100 L 86 100 Q 89 50 88 0 Z" fill="#bae6fd" opacity="0.75" />
            )}
            {config.waterEdge === 'top' && (
              <path d="M 0 0 L 100 0 L 100 16 Q 50 20 0 14 Z" fill="#bae6fd" opacity="0.75" />
            )}
            {config.waterEdge === 'bottom' && (
              <path d="M 0 86 Q 50 82 100 88 L 100 100 L 0 100 Z" fill="#bae6fd" opacity="0.75" />
            )}

            {/* Main roads (always visible for street geometry, labels controlled by showRoads) */}
            {config.roads.map((road) => (
              <g key={road.id}>
                <line
                  x1={road.x1}
                  y1={road.y1}
                  x2={road.x2}
                  y2={road.y2}
                  stroke="#cbd5e1"
                  strokeWidth={(road.width || 2.8) + 1.2}
                  strokeLinecap="round"
                />
                <line
                  x1={road.x1}
                  y1={road.y1}
                  x2={road.x2}
                  y2={road.y2}
                  stroke="#ffffff"
                  strokeWidth={road.width || 2.8}
                  strokeLinecap="round"
                />
              </g>
            ))}

            {/* Directional Route Line to Selected Household */}
            {showRoute && routeFromPoint && activeHousehold && (
              <g>
                <line
                  x1={routeFromPoint.x}
                  y1={routeFromPoint.y}
                  x2={activeHousehold.mapX}
                  y2={activeHousehold.mapY}
                  stroke="#0284c7"
                  strokeWidth={1.6 / Math.sqrt(zoom)}
                  strokeDasharray="2.5 1.8"
                  strokeLinecap="round"
                />
                <circle cx={routeFromPoint.x} cy={routeFromPoint.y} r={1.8 / Math.sqrt(zoom)} fill="#0284c7" />
                <circle cx={activeHousehold.mapX} cy={activeHousehold.mapY} r={2.2 / Math.sqrt(zoom)} fill="#163a5f" />
              </g>
            )}
          </svg>

          {/* Road name labels */}
          {showRoads &&
            !hideSecondaryLabels &&
            config.roads.map((road) => {
              const midX = (road.x1 + road.x2) / 2;
              const midY = (road.y1 + road.y2) / 2;
              return (
                <div
                  key={`${road.id}-lbl`}
                  style={{
                    left: `${midX}%`,
                    top: `${midY}%`,
                    transform: `translate(-50%, -50%) scale(${markerCounterScale})`
                  }}
                  className="absolute pointer-events-none z-5 px-1.5 py-0.5 rounded bg-white/85 text-[10px] font-bold text-slate-600 border border-slate-200 whitespace-nowrap shadow-2xs"
                >
                  {road.label}
                </div>
              );
            })}

          {/* Water body label */}
          {!hideSecondaryLabels && config.waterEdge && config.waterEdge !== 'none' && config.waterLabel && (
            <div
              style={{ transform: `scale(${markerCounterScale})`, transformOrigin: 'top right' }}
              className={`absolute pointer-events-none z-5 text-[10px] font-bold text-sky-900 bg-sky-100/85 px-2 py-0.5 rounded border border-sky-200 ${
                config.waterEdge === 'right'
                  ? 'right-2 top-3'
                  : config.waterEdge === 'top'
                    ? 'left-1/2 -translate-x-1/2 top-2'
                    : 'left-1/2 -translate-x-1/2 bottom-2'
              }`}
            >
              {config.waterLabel}
            </div>
          )}

          {/* Ward HQ & Landmarks */}
          {showBaseLandmarks &&
            config.landmarks.map((lm) => (
              <div
                key={lm.id}
                style={{
                  left: `${lm.x}%`,
                  top: `${lm.y}%`,
                  transform: `translate(-50%, -50%) scale(${markerCounterScale})`
                }}
                className="absolute pointer-events-none z-10 flex flex-col items-center"
              >
                {lm.kind === 'hq' ? (
                  <>
                    <div className="w-8 h-8 rounded-xl bg-[#163a5f] text-amber-300 flex items-center justify-center shadow-md ring-2 ring-white">
                      <Landmark className="w-4 h-4" />
                    </div>
                    {!hideSecondaryLabels && (
                      <span className="mt-1 px-2 py-0.5 rounded bg-[#152c44] text-white text-[10px] font-extrabold whitespace-nowrap shadow-xs">
                        {lm.label}
                      </span>
                    )}
                  </>
                ) : (
                  !hideSecondaryLabels && (
                    <span className="px-2 py-0.5 rounded bg-stone-800/80 text-white text-[10px] font-semibold whitespace-nowrap">
                      {lm.label}
                    </span>
                  )
                )}
              </div>
            ))}

          {/* Residential Group (Tổ dân phố) Markers */}
          {showGroups &&
            groups.map((grp) => {
              const isSelected = grp.id === selectedGroupId;
              return (
                <button
                  key={grp.id}
                  data-map-marker="true"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectGroup?.(grp);
                  }}
                  style={{
                    left: `${grp.mapX}%`,
                    top: `${grp.mapY}%`,
                    transform: `translate(-50%, -50%) scale(${
                      isSelected ? markerCounterScale * 1.1 : markerCounterScale
                    })`
                  }}
                  className={`absolute z-20 flex flex-col items-center cursor-pointer transition-transform ${
                    isSelected ? 'z-30' : 'hover:z-30'
                  }`}
                  title={`${grp.name} · ${grp.leaderName}`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shadow-sm border-2 ${
                      isSelected
                        ? 'bg-emerald-700 border-amber-300 text-white ring-3 ring-emerald-500/30'
                        : 'bg-white border-emerald-700 text-emerald-800'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  {(!hideSecondaryLabels || isSelected) && (
                    <span
                      className={`mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap shadow-xs border ${
                        isSelected
                          ? 'bg-emerald-800 text-white border-emerald-900'
                          : 'bg-white/95 text-slate-800 border-slate-300'
                      }`}
                    >
                      {grp.name.split(' - ')[0]}
                    </span>
                  )}
                </button>
              );
            })}

          {/* Existing Civic Reports Pins */}
          {showReports &&
            reports.map((rep) => {
              const isFocused = rep.id === focusedReportId;
              const bgColor = CATEGORY_COLORS[rep.category] || CATEGORY_COLORS.khac;
              return (
                <button
                  key={rep.id}
                  data-map-marker="true"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectReport?.(rep);
                  }}
                  style={{
                    left: `${rep.mapX}%`,
                    top: `${rep.mapY}%`,
                    transform: `translate(-50%, -50%) scale(${
                      isFocused ? markerCounterScale * 1.18 : markerCounterScale
                    })`
                  }}
                  className={`absolute z-25 flex flex-col items-center cursor-pointer transition-transform ${
                    isFocused ? 'z-35' : 'hover:z-35'
                  }`}
                  title={`${rep.title} (${CATEGORY_LABELS[rep.category]})`}
                >
                  <div
                    style={{ backgroundColor: bgColor }}
                    className={`w-7 h-7 rounded-full flex items-center justify-center shadow-md border-2 border-white ${
                      isFocused ? 'ring-3 ring-slate-900/40' : ''
                    }`}
                  >
                    <CategoryPinIcon category={rep.category} />
                  </div>
                  {isFocused && (
                    <span className="mt-1 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold max-w-[180px] truncate shadow-md">
                      {rep.title}
                    </span>
                  )}
                </button>
              );
            })}

          {/* Household Pins (when inspecting households in a Tổ) */}
          {displayedHouseholds.map((hh) => {
            const isSelectedHh = hh.id === selectedHouseholdId;
            return (
              <button
                key={hh.id}
                data-map-marker="true"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectHousehold?.(hh);
                }}
                style={{
                  left: `${hh.mapX}%`,
                  top: `${hh.mapY}%`,
                  transform: `translate(-50%, -50%) scale(${
                    isSelectedHh ? markerCounterScale * 1.15 : markerCounterScale
                  })`
                }}
                className={`absolute flex flex-col items-center cursor-pointer transition-transform ${
                  isSelectedHh ? 'z-40' : 'z-30 hover:z-35'
                }`}
                title={`${hh.headOfHousehold} · ${hh.address}`}
              >
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shadow-md border-2 ${
                    isSelectedHh
                      ? 'bg-[#163a5f] border-amber-300 text-white ring-3 ring-amber-400/50'
                      : 'bg-sky-700 border-white text-white'
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                </div>
                {isSelectedHh && (
                  <span className="mt-0.5 px-2 py-0.5 rounded bg-[#152c44] text-white text-[10px] font-black max-w-[180px] truncate shadow-md">
                    {hh.headOfHousehold}
                  </span>
                )}
              </button>
            );
          })}

          {/* User Active Selected Pin for New Report / Household Pin */}
          {selectedPin && (
            <div
              style={{
                left: `${selectedPin.x}%`,
                top: `${selectedPin.y}%`,
                transform: `translate(-50%, -100%) scale(${markerCounterScale})`
              }}
              className="absolute z-45 pointer-events-none flex flex-col items-center"
            >
              <span className="mb-0.5 px-2 py-0.5 rounded bg-[#163a5f] text-white text-[10px] font-black whitespace-nowrap shadow-md">
                Vị trí đã ghim
              </span>
              <MapPin className="w-8 h-8 text-[#163a5f] fill-amber-300 drop-shadow-md" />
            </div>
          )}
        </div>

        {/* Fixed Map Overlays (Do not scale with zoom) */}
        {interactivePinMode && (
          <div className="absolute top-2.5 left-2.5 pointer-events-none z-30">
            <span className="px-3 py-1.5 rounded-xl bg-slate-900/85 text-white text-[11px] font-bold shadow-sm">
              Chạm vào bản đồ để đặt ghim vị trí {zoom > 1 ? '· Kéo để di chuyển' : ''}
            </span>
          </div>
        )}

        {!interactivePinMode && zoom > 1 && (
          <div className="absolute bottom-2.5 left-2.5 pointer-events-none z-30">
            <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-[10px] font-bold shadow-sm">
              Kéo bản đồ để xem xung quanh · Đang phóng {Math.round(zoom * 100)}%
            </span>
          </div>
        )}
      </div>

      {/* Clean Legend Row */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-700 font-medium px-1">
        {showBaseLandmarks && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#163a5f] inline-block" />
            UBND Phường
          </span>
        )}
        {showGroups && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full border-2 border-emerald-700 bg-white inline-block" />
            Nhà văn hóa Tổ dân phố
          </span>
        )}
        {showHouseholds && households.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-sky-700 inline-block" />
            Hộ gia đình trong Tổ
          </span>
        )}
        {showReports && reports.length > 0 && (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" />
              Điện/Chiếu sáng
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-violet-600 inline-block" />
              Đường/Cống
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" />
              Rác/Môi trường
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-blue-700 inline-block" />
              An ninh
            </span>
          </>
        )}
      </div>
    </div>
  );

  if (isExpanded) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center">
        <div className="w-full max-w-6xl bg-[#f8fafc] rounded-3xl p-4 sm:p-5 border border-slate-300 shadow-2xl">
          {mapViewportContent}
        </div>
      </div>
    );
  }

  return mapViewportContent;
};
