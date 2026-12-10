import React, { useRef } from 'react';
import {
  MapPin,
  Landmark,
  Users,
  Zap,
  Construction,
  Trash2,
  ShieldAlert,
  HelpCircle,
  Home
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
  duong: '#be111a', // institutional red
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
  const activeHousehold = households.find((h) => h.id === selectedHouseholdId);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const config = getWardMapConfig(ward.id);

  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactivePinMode || !onSelectMapPoint || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const x = Math.max(6, Math.min(94, Math.round(rawX * 10) / 10));
    const y = Math.max(8, Math.min(92, Math.round(rawY * 10) / 10));

    const lat = Number((config.centerLat + ((50 - y) / 100) * config.latSpan).toFixed(5));
    const lng = Number((config.centerLng + ((x - 50) / 100) * config.lngSpan).toFixed(5));
    onSelectMapPoint(x, y, lat, lng);
  };

  return (
    <div className="space-y-2.5">
      <div
        ref={containerRef}
        onClick={handleContainerClick}
        role={interactivePinMode ? 'button' : 'region'}
        aria-label={
          interactivePinMode
            ? `Bản đồ số ${ward.name}, chạm vào điểm bất kỳ để gắn vị trí sự cố`
            : `Bản đồ số ${ward.name}`
        }
        className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border-2 border-slate-300 bg-[#f6f5f0] select-none shadow-inner ${
          interactivePinMode ? 'cursor-crosshair' : ''
        }`}
      >
        {/* Subtle map grid & river/sea edge */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <pattern id={`grid-${ward.id}`} width="10" height="10" patternUnits="userSpaceOnUse">
              <path
                d="M 10 0 L 0 0 0 10"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="0.35"
              />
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

          {/* Main roads */}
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
          {routeFromPoint && activeHousehold && (
            <g>
              <line
                x1={routeFromPoint.x}
                y1={routeFromPoint.y}
                x2={activeHousehold.mapX}
                y2={activeHousehold.mapY}
                stroke="#0284c7"
                strokeWidth="1.6"
                strokeDasharray="2.5 1.8"
                strokeLinecap="round"
              />
              <circle cx={routeFromPoint.x} cy={routeFromPoint.y} r="1.8" fill="#0284c7" />
              <circle cx={activeHousehold.mapX} cy={activeHousehold.mapY} r="2.2" fill="#be111a" />
            </g>
          )}
        </svg>

        {/* Road name labels */}
        {config.roads.map((road) => {
          const midX = (road.x1 + road.x2) / 2;
          const midY = (road.y1 + road.y2) / 2;
          return (
            <div
              key={`${road.id}-lbl`}
              style={{ left: `${midX}%`, top: `${midY}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none px-1.5 py-0.5 rounded bg-white/85 text-[10px] font-bold text-slate-600 border border-slate-200 whitespace-nowrap shadow-2xs"
            >
              {road.label}
            </div>
          );
        })}

        {/* Water body label */}
        {config.waterEdge && config.waterEdge !== 'none' && config.waterLabel && (
          <div
            className={`absolute pointer-events-none text-[10px] font-bold text-sky-900 bg-sky-100/85 px-2 py-0.5 rounded border border-sky-200 ${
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
        {config.landmarks.map((lm) => (
          <div
            key={lm.id}
            style={{ left: `${lm.x}%`, top: `${lm.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 flex flex-col items-center"
          >
            {lm.kind === 'hq' ? (
              <>
                <div className="w-8 h-8 rounded-xl bg-[#be111a] text-amber-300 flex items-center justify-center shadow-md ring-2 ring-white">
                  <Landmark className="w-4 h-4" />
                </div>
                <span className="mt-1 px-2 py-0.5 rounded bg-[#861419] text-white text-[10px] font-extrabold whitespace-nowrap shadow-xs">
                  {lm.label}
                </span>
              </>
            ) : (
              <span className="px-2 py-0.5 rounded bg-stone-800/80 text-white text-[10px] font-semibold whitespace-nowrap">
                {lm.label}
              </span>
            )}
          </div>
        ))}

        {/* Residential Group (Tổ dân phố) Markers */}
        {groups.map((grp) => {
          const isSelected = grp.id === selectedGroupId;
          return (
            <button
              key={grp.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectGroup?.(grp);
              }}
              style={{ left: `${grp.mapX}%`, top: `${grp.mapY}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center cursor-pointer transition-transform ${
                isSelected ? 'scale-110 z-30' : 'hover:scale-105'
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
              <span
                className={`mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap shadow-xs border ${
                  isSelected
                    ? 'bg-emerald-800 text-white border-emerald-900'
                    : 'bg-white/95 text-slate-800 border-slate-300'
                }`}
              >
                {grp.name.split(' - ')[0]}
              </span>
            </button>
          );
        })}

        {/* Existing Civic Reports Pins */}
        {reports.map((rep) => {
          const isFocused = rep.id === focusedReportId;
          const bgColor = CATEGORY_COLORS[rep.category] || CATEGORY_COLORS.khac;
          return (
            <button
              key={rep.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectReport?.(rep);
              }}
              style={{ left: `${rep.mapX}%`, top: `${rep.mapY}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-25 flex flex-col items-center cursor-pointer transition-transform ${
                isFocused ? 'scale-120 z-35' : 'hover:scale-110'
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
        {households.map((hh) => {
          const isSelectedHh = hh.id === selectedHouseholdId;
          return (
            <button
              key={hh.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectHousehold?.(hh);
              }}
              style={{ left: `${hh.mapX}%`, top: `${hh.mapY}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center cursor-pointer transition-transform ${
                isSelectedHh ? 'scale-115 z-40' : 'hover:scale-105'
              }`}
              title={`${hh.headOfHousehold} · ${hh.address}`}
            >
              <div
                className={`w-7 h-7 rounded-xl flex items-center justify-center shadow-md border-2 ${
                  isSelectedHh
                    ? 'bg-[#be111a] border-amber-300 text-white ring-3 ring-amber-400/50'
                    : 'bg-sky-700 border-white text-white'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
              </div>
              {isSelectedHh && (
                <span className="mt-0.5 px-2 py-0.5 rounded bg-[#be111a] text-white text-[10px] font-black max-w-[170px] truncate shadow-md">
                  {hh.headOfHousehold}
                </span>
              )}
            </button>
          );
        })}

        {/* User Active Selected Pin for New Report */}
        {selectedPin && (
          <div
            style={{ left: `${selectedPin.x}%`, top: `${selectedPin.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-full z-40 pointer-events-none flex flex-col items-center"
          >
            <span className="mb-0.5 px-2 py-0.5 rounded bg-[#be111a] text-white text-[10px] font-black whitespace-nowrap shadow-md">
              Vị trí phản ánh
            </span>
            <MapPin className="w-8 h-8 text-[#be111a] fill-amber-300 drop-shadow-md" />
          </div>
        )}

        {/* Instructional top overlay inside interactive map */}
        {interactivePinMode && (
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none z-20">
            <span className="px-3 py-1.5 rounded-xl bg-slate-900/85 text-white text-xs font-bold shadow-sm">
              Chạm trực tiếp lên bản đồ để đặt ghim vị trí sự cố
            </span>
          </div>
        )}
      </div>

      {/* Clean Legend Row using plain markers */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-700 font-medium px-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#be111a] inline-block" />
          UBND Phường
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full border-2 border-emerald-700 bg-white inline-block" />
          Nhà văn hóa Tổ dân phố
        </span>
        {reports.length > 0 && (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" />
              Điện/Chiếu sáng
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#be111a] inline-block" />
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
};
