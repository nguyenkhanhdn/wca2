import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Landmark,
  Users,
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
  ExternalLink,
  Layers,
  ShieldAlert,
  RefreshCw,
  Loader2,
  Compass
} from 'lucide-react';
import {
  Ward,
  ResidentialGroup,
  CivicIssueReport,
  CivicIssueCategory,
  HouseholdRecord,
  WardMapCluster
} from '../types';
import { getWardMapConfig, CATEGORY_LABELS } from '../data/residentialData';
import {
  fetchLiveOsmPois,
  OSM_CATEGORY_META,
  OsmLivePoi,
  OsmLiveSnapshot,
  haversineDistanceKm,
  formatDistanceLabel
} from '../utils/osmLiveData';

export type BaseMapStyle = 'osm' | 'light' | 'satellite';

interface WardDigitalMapProps {
  ward: Ward;
  groups: ResidentialGroup[];
  reports?: CivicIssueReport[];
  households?: HouseholdRecord[];
  selectedPin?: { x: number; y: number } | null;
  selectedGroupId?: string | null;
  selectedClusterId?: string | null;
  selectedHouseholdId?: string | null;
  focusedReportId?: string | null;
  routeFromPoint?: { x: number; y: number; lat?: number; lng?: number; label?: string } | null;
  interactivePinMode?: boolean;
  showOsmLiveByDefault?: boolean;
  showClustersByDefault?: boolean;
  clusterDensityMode?: boolean;
  onSelectMapPoint?: (x: number, y: number, lat: number, lng: number) => void;
  onSelectGroup?: (group: ResidentialGroup) => void;
  onSelectCluster?: (cluster: WardMapCluster | null) => void;
  onSelectReport?: (report: CivicIssueReport) => void;
  onSelectHousehold?: (household: HouseholdRecord) => void;
  onOsmSnapshotChange?: (snapshot: OsmLiveSnapshot) => void;
  heightClass?: string;
}

const CATEGORY_COLORS: Record<CivicIssueCategory, string> = {
  dien: '#d97706', // amber-600
  duong: '#7c3aed', // violet-600
  rac: '#059669', // emerald-600
  an_ninh: '#1d4ed8', // blue-700
  khac: '#475569' // slate-600
};

const BASE_TILE_LAYERS: Record<
  BaseMapStyle,
  { label: string; url: string; attribution: string; maxZoom: number }
> = {
  osm: {
    label: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  },
  light: {
    label: 'GIS Sáng',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    maxZoom: 19
  },
  satellite: {
    label: 'Vệ tinh',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    maxZoom: 18
  }
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getDensityFillColor(densityPerKm2: number): string {
  if (densityPerKm2 >= 2000) return '#b45309'; // High urban density
  if (densityPerKm2 >= 900) return '#0284c7'; // Medium coastal/suburban density
  if (densityPerKm2 >= 300) return '#0f766e'; // Foothill density
  return '#15803d'; // Low mountainous density
}

function percentToLatLng(
  cfg: ReturnType<typeof getWardMapConfig>,
  x: number,
  y: number
): [number, number] {
  const lat = Number((cfg.centerLat + ((50 - y) / 100) * cfg.latSpan).toFixed(6));
  const lng = Number((cfg.centerLng + ((x - 50) / 100) * cfg.lngSpan).toFixed(6));
  return [lat, lng];
}

function latLngToPercent(
  cfg: ReturnType<typeof getWardMapConfig>,
  lat: number,
  lng: number
): { x: number; y: number } {
  const rawX = 50 + ((lng - cfg.centerLng) / cfg.lngSpan) * 100;
  const rawY = 50 - ((lat - cfg.centerLat) / cfg.latSpan) * 100;
  return {
    x: Math.max(4, Math.min(96, Math.round(rawX * 10) / 10)),
    y: Math.max(5, Math.min(95, Math.round(rawY * 10) / 10))
  };
}

export const WardDigitalMap: React.FC<WardDigitalMapProps> = ({
  ward,
  groups,
  reports = [],
  households = [],
  selectedPin,
  selectedGroupId,
  selectedClusterId = null,
  selectedHouseholdId,
  focusedReportId,
  routeFromPoint,
  interactivePinMode = false,
  showOsmLiveByDefault = false,
  showClustersByDefault = true,
  clusterDensityMode = false,
  onSelectMapPoint,
  onSelectGroup,
  onSelectCluster,
  onSelectReport,
  onSelectHousehold,
  onOsmSnapshotChange,
  heightClass = 'h-[360px] sm:h-[420px]'
}) => {
  const pinnedGroups = useMemo(() => groups.filter((g) => g.hasPin !== false), [groups]);
  const config = useMemo(() => getWardMapConfig(ward.id), [ward.id]);
  const clusters = config.clusters || [];

  const activeHousehold = households.find((h) => h.id === selectedHouseholdId);
  const activeGroup = pinnedGroups.find((g) => g.id === selectedGroupId);
  const activeCluster = clusters.find((c) => c.id === selectedClusterId) || null;
  const focusedReport = reports.find((r) => r.id === focusedReportId);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const clustersLayerRef = useRef<L.LayerGroup | null>(null);
  const landmarksLayerRef = useRef<L.LayerGroup | null>(null);
  const osmPoiLayerRef = useRef<L.LayerGroup | null>(null);
  const groupsLayerRef = useRef<L.LayerGroup | null>(null);
  const reportsLayerRef = useRef<L.LayerGroup | null>(null);
  const householdsLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const pinLayerRef = useRef<L.LayerGroup | null>(null);

  const [baseStyle, setBaseStyle] = useState<BaseMapStyle>('osm');
  const [currentZoom, setCurrentZoom] = useState<number>(config.defaultZoom || 14);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Layer toggles
  const [showClusters, setShowClusters] = useState<boolean>(showClustersByDefault);
  const [showBaseLandmarks, setShowBaseLandmarks] = useState<boolean>(true);
  const [showGroups, setShowGroups] = useState<boolean>(true);
  const [showHouseholds, setShowHouseholds] = useState<boolean>(true);
  const [onlySelectedHousehold, setOnlySelectedHousehold] = useState<boolean>(false);
  const [showReports, setShowReports] = useState<boolean>(true);
  const [showRoute, setShowRoute] = useState<boolean>(true);
  const [showOsmPois, setShowOsmPois] = useState<boolean>(showOsmLiveByDefault);
  const [hideSecondaryLabels, setHideSecondaryLabels] = useState<boolean>(false);
  const [tileNotice, setTileNotice] = useState<string | null>(null);

  // Live OpenStreetMap Overpass state
  const [osmSnapshot, setOsmSnapshot] = useState<OsmLiveSnapshot | null>(null);
  const [isLoadingOsm, setIsLoadingOsm] = useState<boolean>(false);

  // Keep latest callbacks in refs so Leaflet event handlers stay fresh without recreating map
  const interactivePinModeRef = useRef(interactivePinMode);
  interactivePinModeRef.current = interactivePinMode;
  const onSelectMapPointRef = useRef(onSelectMapPoint);
  onSelectMapPointRef.current = onSelectMapPoint;
  const configRef = useRef(config);
  configRef.current = config;
  const onSelectGroupRef = useRef(onSelectGroup);
  onSelectGroupRef.current = onSelectGroup;
  const onSelectClusterRef = useRef(onSelectCluster);
  onSelectClusterRef.current = onSelectCluster;
  const onSelectReportRef = useRef(onSelectReport);
  onSelectReportRef.current = onSelectReport;
  const onSelectHouseholdRef = useRef(onSelectHousehold);
  onSelectHouseholdRef.current = onSelectHousehold;
  const onOsmSnapshotChangeRef = useRef(onOsmSnapshotChange);
  onOsmSnapshotChangeRef.current = onOsmSnapshotChange;

  const wardBbox = useMemo<[number, number, number, number]>(() => {
    if (config.bbox) return config.bbox;
    return [
      Number((config.centerLat - config.latSpan / 2).toFixed(4)),
      Number((config.centerLng - config.lngSpan / 2).toFixed(4)),
      Number((config.centerLat + config.latSpan / 2).toFixed(4)),
      Number((config.centerLng + config.lngSpan / 2).toFixed(4))
    ];
  }, [config]);

  const loadOsmData = useCallback(
    async (forceRefresh = false) => {
      setIsLoadingOsm(true);
      const snap = await fetchLiveOsmPois(wardBbox, forceRefresh);
      setOsmSnapshot(snap);
      onOsmSnapshotChangeRef.current?.(snap);
      setIsLoadingOsm(false);
    },
    [wardBbox]
  );

  // Fetch live OSM POIs when toggled on or when ward changes while enabled
  useEffect(() => {
    if (showOsmPois) {
      void loadOsmData(false);
    }
  }, [showOsmPois, ward.id, loadOsmData]);

  // Reset OSM snapshot when ward changes
  useEffect(() => {
    setOsmSnapshot(null);
  }, [ward.id]);

  // Compute route coordinates & distance
  const routeInfo = useMemo(() => {
    if (!routeFromPoint || !activeHousehold) return null;
    const fromLatLng: [number, number] =
      typeof routeFromPoint.lat === 'number' && typeof routeFromPoint.lng === 'number'
        ? [routeFromPoint.lat, routeFromPoint.lng]
        : percentToLatLng(config, routeFromPoint.x, routeFromPoint.y);
    const toLatLng: [number, number] = [activeHousehold.lat, activeHousehold.lng];
    const distKm = haversineDistanceKm(fromLatLng[0], fromLatLng[1], toLatLng[0], toLatLng[1]);
    return { fromLatLng, toLatLng, distKm };
  }, [routeFromPoint, activeHousehold, config]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [config.centerLat, config.centerLng],
      zoom: config.defaultZoom || 14,
      minZoom: Math.max(9, (config.minZoom || 11) - 1),
      maxZoom: 19,
      zoomControl: false,
      attributionControl: true
    });

    clustersLayerRef.current = L.layerGroup().addTo(map);
    landmarksLayerRef.current = L.layerGroup().addTo(map);
    osmPoiLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    groupsLayerRef.current = L.layerGroup().addTo(map);
    reportsLayerRef.current = L.layerGroup().addTo(map);
    householdsLayerRef.current = L.layerGroup().addTo(map);
    pinLayerRef.current = L.layerGroup().addTo(map);

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!interactivePinModeRef.current || !onSelectMapPointRef.current) return;
      const lat = Number(e.latlng.lat.toFixed(5));
      const lng = Number(e.latlng.lng.toFixed(5));
      const { x, y } = latLngToPercent(configRef.current, lat, lng);
      onSelectMapPointRef.current(x, y, lat, lng);
    });

    mapInstanceRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(mapContainerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-sync container size when expanded modal toggles
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const t = setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 80);
    return () => clearTimeout(t);
  }, [isExpanded]);

  // Swap Base Tile Layer when baseStyle changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const spec = BASE_TILE_LAYERS[baseStyle];
    let errorCount = 0;
    const layer = L.tileLayer(spec.url, {
      attribution: spec.attribution,
      maxZoom: spec.maxZoom,
      crossOrigin: true
    });
    layer.on('tileload', () => {
      errorCount = 0;
      setTileNotice(null);
    });
    layer.on('tileerror', () => {
      errorCount += 1;
      if (errorCount >= 4) {
        setTileNotice('Mạng chậm hoặc hạn chế tải nền bản đồ — đang hiển thị lớp tọa độ GIS.');
      }
    });
    layer.addTo(map);
    layer.bringToBack();
    tileLayerRef.current = layer;
  }, [baseStyle]);

  // Re-center map when ward changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setView([config.centerLat, config.centerLng], config.defaultZoom || 14, { animate: true });
    setCurrentZoom(config.defaultZoom || 14);
    setTileNotice(null);
  }, [ward.id, config.centerLat, config.centerLng, config.defaultZoom]);

  // Fly to selected cluster when changed (skip auto-yank during interactive pin placement)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !activeCluster || interactivePinModeRef.current) return;
    const bounds = L.latLngBounds(activeCluster.polygon);
    map.flyToBounds(bounds, { padding: [28, 28], maxZoom: activeCluster.zoom, duration: 0.65 });
  }, [activeCluster]);

  // Fly gently to selected household when changed
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !activeHousehold) return;
    map.flyTo([activeHousehold.lat, activeHousehold.lng], Math.max(map.getZoom(), 16), {
      duration: 0.55
    });
  }, [activeHousehold?.id]);

  // Render Cluster Polygons (Cụm bản đồ theo Tổ)
  useEffect(() => {
    const layer = clustersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showClusters || clusters.length === 0) return;

    const showClusterLabelsOnly = currentZoom <= 12 && !activeCluster;

    clusters.forEach((cl) => {
      const isSelected = cl.id === selectedClusterId;
      const clusterGroupCount = pinnedGroups.filter((g) => g.clusterId === cl.id).length;
      const density =
        cl.estimatedPopulation && cl.estimatedAreaKm2
          ? Math.round(cl.estimatedPopulation / cl.estimatedAreaKm2)
          : 0;
      const strokeColor = clusterDensityMode ? getDensityFillColor(density) : cl.color;
      const fillColor = clusterDensityMode ? getDensityFillColor(density) : cl.fillColor;

      const poly = L.polygon(cl.polygon, {
        color: strokeColor,
        weight: isSelected ? 3.5 : 2,
        opacity: isSelected ? 0.95 : 0.72,
        dashArray: isSelected ? undefined : '6 4',
        fillColor,
        fillOpacity: isSelected ? 0.24 : clusterDensityMode ? 0.28 : 0.12
      });

      const popupHtml = `
        <div style="font-family:inherit;min-width:190px;line-height:1.45;">
          <div style="font-weight:800;font-size:13px;color:${strokeColor};margin-bottom:4px;">${escapeHtml(cl.name)}</div>
          <div style="font-size:11px;color:#334155;margin-bottom:6px;">${escapeHtml(cl.description)}</div>
          <div style="font-size:11px;color:#0f172a;font-weight:600;">
            Số tổ: <strong>${clusterGroupCount}</strong>${
              cl.estimatedHouseholds ? ` · ~${cl.estimatedHouseholds.toLocaleString('vi-VN')} hộ` : ''
            }
          </div>
          ${
            cl.estimatedPopulation
              ? `<div style="font-size:11px;color:#475569;">Dân số ước tính: ~${cl.estimatedPopulation.toLocaleString('vi-VN')} người (${density.toLocaleString('vi-VN')} ng/km²)</div>`
              : ''
          }
          <div style="font-size:10px;color:#64748b;margin-top:4px;font-style:italic;">Dữ liệu ranh giới & mật độ tham chiếu GIS</div>
        </div>
      `;
      poly.bindPopup(popupHtml);
      poly.on('click', (e) => {
        if (interactivePinModeRef.current) return;
        L.DomEvent.stopPropagation(e);
        onSelectClusterRef.current?.(cl);
      });
      poly.addTo(layer);

      if (!hideSecondaryLabels || isSelected || showClusterLabelsOnly) {
        const badgeIcon = L.divIcon({
          className: 'wca-leaflet-div-icon',
          html: `<div style="transform:translate(-50%,-50%);white-space:nowrap;display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;background:${
            isSelected ? strokeColor : 'rgba(255,255,255,0.94)'
          };color:${
            isSelected ? '#fff' : strokeColor
          };border:1.5px solid ${strokeColor};box-shadow:0 2px 6px rgba(15,23,42,0.18);font-size:11px;font-weight:800;cursor:pointer;">
            <span>${escapeHtml(cl.shortName)}</span>
            <span style="padding:0 5px;border-radius:999px;font-size:10px;background:${
              isSelected ? 'rgba(255,255,255,0.22)' : strokeColor
            };color:#fff;">${clusterGroupCount} tổ</span>
          </div>`,
          iconSize: [0, 0]
        });
        const badgeMarker = L.marker([cl.centerLat, cl.centerLng], {
          icon: badgeIcon,
          zIndexOffset: isSelected ? 400 : 120
        });
        badgeMarker.on('click', (e) => {
          if (interactivePinModeRef.current) return;
          L.DomEvent.stopPropagation(e);
          onSelectClusterRef.current?.(cl);
          mapInstanceRef.current?.flyToBounds(L.latLngBounds(cl.polygon), {
            padding: [28, 28],
            maxZoom: cl.zoom,
            duration: 0.65
          });
        });
        badgeMarker.addTo(layer);
      }
    });
  }, [
    showClusters,
    clusters,
    pinnedGroups,
    selectedClusterId,
    activeCluster,
    currentZoom,
    hideSecondaryLabels,
    clusterDensityMode
  ]);

  // Render HQ & Ward Landmarks
  useEffect(() => {
    const layer = landmarksLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showBaseLandmarks) return;

    config.landmarks.forEach((lm) => {
      const [lat, lng] = percentToLatLng(config, lm.x, lm.y);
      const isHq = lm.kind === 'hq';
      const icon = L.divIcon({
        className: 'wca-leaflet-div-icon',
        html: isHq
          ? `<div style="transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;pointer-events:auto;">
              <div style="width:34px;height:34px;border-radius:10px;background:#163a5f;color:#fde68a;border:2px solid #fff;box-shadow:0 3px 10px rgba(15,23,42,0.32);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:15px;">🏛</div>
              ${
                !hideSecondaryLabels
                  ? `<span style="margin-top:2px;padding:2px 7px;border-radius:6px;background:#152c44;color:#fff;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 2px 6px rgba(15,23,42,0.25);">${escapeHtml(
                      lm.label
                    )}</span>`
                  : ''
              }
            </div>`
          : !hideSecondaryLabels
            ? `<div style="transform:translate(-50%,-50%);padding:2px 7px;border-radius:6px;background:rgba(30,41,59,0.86);color:#fff;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 2px 4px rgba(0,0,0,0.2);">${escapeHtml(
                lm.label
              )}</div>`
            : `<div style="transform:translate(-50%,-50%);width:8px;height:8px;border-radius:999px;background:#334155;border:1.5px solid #fff;"></div>`,
        iconSize: [0, 0]
      });
      const marker = L.marker([lat, lng], { icon, zIndexOffset: isHq ? 500 : 150 });
      marker.bindTooltip(lm.label, { direction: 'top', offset: [0, -14] });
      marker.addTo(layer);
    });
  }, [showBaseLandmarks, config, hideSecondaryLabels]);

  // Render Live OpenStreetMap POIs (Overpass API)
  useEffect(() => {
    const layer = osmPoiLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showOsmPois || !osmSnapshot?.pois.length) return;

    const hq = config.landmarks.find((l) => l.kind === 'hq');
    const hqLatLng = hq ? percentToLatLng(config, hq.x, hq.y) : [config.centerLat, config.centerLng];

    osmSnapshot.pois.forEach((poi: OsmLivePoi) => {
      const meta = OSM_CATEGORY_META[poi.category];
      const dist = haversineDistanceKm(hqLatLng[0], hqLatLng[1], poi.lat, poi.lng);
      const circle = L.circleMarker([poi.lat, poi.lng], {
        radius: 6,
        color: '#ffffff',
        weight: 2,
        fillColor: meta.color,
        fillOpacity: 0.92
      });
      circle.bindPopup(`
        <div style="font-family:inherit;min-width:170px;line-height:1.4;">
          <div style="display:inline-block;padding:1px 6px;border-radius:6px;background:${meta.color};color:#fff;font-size:10px;font-weight:700;margin-bottom:4px;">${escapeHtml(
            meta.shortLabel
          )} · OSM</div>
          <div style="font-weight:800;font-size:12px;color:#0f172a;">${escapeHtml(poi.name)}</div>
          ${poi.address ? `<div style="font-size:11px;color:#475569;">${escapeHtml(poi.address)}</div>` : ''}
          <div style="font-size:10px;color:#64748b;margin-top:4px;">Cách trụ sở: <strong>${formatDistanceLabel(
            dist
          )}</strong></div>
        </div>
      `);
      circle.addTo(layer);
    });
  }, [showOsmPois, osmSnapshot, config]);

  // Render Residential Group Markers (Tổ dân phố)
  useEffect(() => {
    const layer = groupsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showGroups) return;

    const manyGroupsZoomedOut =
      clusters.length > 0 && pinnedGroups.length > 10 && currentZoom <= 12 && !activeCluster;

    pinnedGroups.forEach((grp) => {
      const isSelected = grp.id === selectedGroupId;
      // Hide non-selected individual pins when zoomed far out on multi-cluster ward (cluster badges represent them!)
      if (manyGroupsZoomedOut && !isSelected) return;
      // Dim groups outside selected cluster unless selected
      const outsideActiveCluster =
        Boolean(activeCluster) && grp.clusterId && grp.clusterId !== activeCluster?.id && !isSelected;

      const shortName = grp.name.replace(/^Tổ dân phố\s+/i, 'Tổ ').split(' - ')[0];
      const icon = L.divIcon({
        className: 'wca-leaflet-div-icon',
        html: `<div style="transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;opacity:${
          outsideActiveCluster ? 0.38 : 1
        };cursor:pointer;">
          <div style="width:${isSelected ? 32 : 26}px;height:${isSelected ? 32 : 26}px;border-radius:999px;background:${
            isSelected ? '#047857' : '#ffffff'
          };color:${isSelected ? '#ffffff' : '#065f46'};border:2.5px solid ${
            isSelected ? '#fcd34d' : '#047857'
          };box-shadow:0 2px 8px rgba(15,23,42,0.25);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;">
            T
          </div>
          ${
            !hideSecondaryLabels || isSelected
              ? `<span style="margin-top:2px;padding:1px 6px;border-radius:6px;background:${
                  isSelected ? '#065f46' : 'rgba(255,255,255,0.95)'
                };color:${isSelected ? '#fff' : '#0f172a'};border:1px solid ${
                  isSelected ? '#064e3b' : '#cbd5e1'
                };font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 1px 4px rgba(15,23,42,0.16);">${escapeHtml(
                  shortName
                )}</span>`
              : ''
          }
        </div>`,
        iconSize: [0, 0]
      });

      const marker = L.marker([grp.lat, grp.lng], {
        icon,
        zIndexOffset: isSelected ? 650 : 300
      });

      const popupHtml = `
        <div style="font-family:inherit;min-width:190px;line-height:1.4;">
          <div style="font-weight:800;font-size:13px;color:#065f46;">${escapeHtml(grp.name)}</div>
          <div style="font-size:11px;color:#334155;margin-top:2px;">${escapeHtml(grp.meetingPoint)}</div>
          <div style="font-size:11px;color:#0f172a;margin-top:4px;"><strong>${escapeHtml(
            grp.leaderRole || 'Tổ trưởng'
          )}:</strong> ${escapeHtml(grp.leaderName || 'Chưa xác minh')}</div>
          ${
            grp.leaderPhone
              ? `<div style="font-size:11px;font-family:monospace;color:#163a5f;font-weight:700;">ĐT: ${escapeHtml(
                  grp.leaderPhone
                )}</div>`
              : ''
          }
          ${
            grp.estimatedHouseholds
              ? `<div style="font-size:10px;color:#64748b;margin-top:3px;">Quy mô tham chiếu: ~${grp.estimatedHouseholds} hộ (${grp.estimatedPopulation || '—'} dân)</div>`
              : ''
          }
        </div>
      `;
      marker.bindPopup(popupHtml);
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectGroupRef.current?.(grp);
      });
      marker.addTo(layer);
    });
  }, [
    showGroups,
    pinnedGroups,
    selectedGroupId,
    activeCluster,
    clusters.length,
    currentZoom,
    hideSecondaryLabels
  ]);

  // Render Civic Reports
  useEffect(() => {
    const layer = reportsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showReports || reports.length === 0) return;

    reports.forEach((rep) => {
      const isFocused = rep.id === focusedReportId;
      const bg = CATEGORY_COLORS[rep.category] || CATEGORY_COLORS.khac;
      const coords: [number, number] =
        typeof rep.lat === 'number' && typeof rep.lng === 'number'
          ? [rep.lat, rep.lng]
          : percentToLatLng(config, rep.mapX, rep.mapY);
      const shortCat =
        rep.category === 'dien'
          ? 'Đ'
          : rep.category === 'duong'
            ? 'G'
            : rep.category === 'rac'
              ? 'R'
              : rep.category === 'an_ninh'
                ? 'A'
                : '!';
      const icon = L.divIcon({
        className: 'wca-leaflet-div-icon',
        html: `<div style="transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
          <div style="width:${isFocused ? 30 : 25}px;height:${isFocused ? 30 : 25}px;border-radius:999px;background:${bg};color:#fff;border:2px solid #fff;box-shadow:0 2px 8px rgba(15,23,42,0.3);${
            isFocused ? 'outline:3px solid rgba(15,23,42,0.35);' : ''
          }display:flex;align-items:center;justify-content:center;font-weight:900;font-size:11px;">${shortCat}</div>
          ${
            isFocused
              ? `<span style="margin-top:2px;padding:2px 7px;border-radius:6px;background:#0f172a;color:#fff;font-size:10px;font-weight:700;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(
                  rep.title
                )}</span>`
              : ''
          }
        </div>`,
        iconSize: [0, 0]
      });
      const marker = L.marker(coords, { icon, zIndexOffset: isFocused ? 700 : 420 });
      marker.bindPopup(`
        <div style="font-family:inherit;min-width:180px;line-height:1.4;">
          <div style="font-size:10px;font-weight:800;color:${bg};text-transform:uppercase;">${escapeHtml(
            CATEGORY_LABELS[rep.category]
          )}</div>
          <div style="font-weight:800;font-size:12px;color:#0f172a;margin-top:2px;">${escapeHtml(
            rep.title
          )}</div>
          <div style="font-size:11px;color:#475569;margin-top:3px;">${escapeHtml(rep.locationLabel)}</div>
        </div>
      `);
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectReportRef.current?.(rep);
      });
      marker.addTo(layer);
    });
  }, [showReports, reports, focusedReportId, config]);

  // Render Households (Cadre view only)
  useEffect(() => {
    const layer = householdsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showHouseholds || households.length === 0) return;

    const list = onlySelectedHousehold && activeHousehold ? [activeHousehold] : households;

    list.forEach((hh) => {
      const isSelectedHh = hh.id === selectedHouseholdId;
      const icon = L.divIcon({
        className: 'wca-leaflet-div-icon',
        html: `<div style="transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
          <div style="width:${isSelectedHh ? 32 : 26}px;height:${isSelectedHh ? 32 : 26}px;border-radius:9px;background:${
            isSelectedHh ? '#163a5f' : '#0369a1'
          };color:#fff;border:2px solid ${
            isSelectedHh ? '#fcd34d' : '#ffffff'
          };box-shadow:0 3px 8px rgba(15,23,42,0.3);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;">🏠</div>
          ${
            isSelectedHh
              ? `<span style="margin-top:2px;padding:2px 7px;border-radius:6px;background:#152c44;color:#fff;font-size:10px;font-weight:800;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(
                  hh.headOfHousehold
                )}</span>`
              : ''
          }
        </div>`,
        iconSize: [0, 0]
      });
      const marker = L.marker([hh.lat, hh.lng], {
        icon,
        zIndexOffset: isSelectedHh ? 800 : 480
      });
      marker.bindPopup(`
        <div style="font-family:inherit;min-width:180px;line-height:1.4;">
          <div style="font-weight:800;font-size:12px;color:#152c44;">${escapeHtml(hh.headOfHousehold)}</div>
          <div style="font-size:11px;color:#334155;">${escapeHtml(hh.address)}</div>
          <div style="font-size:10px;color:#64748b;margin-top:3px;">Mã hộ: ${escapeHtml(hh.houseCode)}</div>
        </div>
      `);
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectHouseholdRef.current?.(hh);
      });
      marker.addTo(layer);
    });
  }, [showHouseholds, households, onlySelectedHousehold, activeHousehold, selectedHouseholdId]);

  // Render Route Polyline between Tổ meeting point & Selected Household
  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showRoute || !routeInfo) return;

    L.polyline([routeInfo.fromLatLng, routeInfo.toLatLng], {
      color: '#0284c7',
      weight: 4,
      opacity: 0.9,
      dashArray: '8 7'
    }).addTo(layer);

    L.circleMarker(routeInfo.fromLatLng, {
      radius: 6,
      color: '#ffffff',
      weight: 2,
      fillColor: '#0284c7',
      fillOpacity: 1
    })
      .bindTooltip(routeFromPoint?.label || 'Điểm xuất phát', { permanent: false })
      .addTo(layer);

    const midLat = (routeInfo.fromLatLng[0] + routeInfo.toLatLng[0]) / 2;
    const midLng = (routeInfo.fromLatLng[1] + routeInfo.toLatLng[1]) / 2;
    L.marker([midLat, midLng], {
      icon: L.divIcon({
        className: 'wca-leaflet-div-icon',
        html: `<div style="transform:translate(-50%,-50%);padding:2px 7px;border-radius:999px;background:#0284c7;color:#fff;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 2px 6px rgba(2,132,199,0.35);border:1.5px solid #fff;">${formatDistanceLabel(
          routeInfo.distKm
        )}</div>`,
        iconSize: [0, 0]
      }),
      interactive: false,
      zIndexOffset: 550
    }).addTo(layer);
  }, [showRoute, routeInfo, routeFromPoint?.label]);

  // Render Selected Active Pin (for Report / Modal placement)
  useEffect(() => {
    const layer = pinLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!selectedPin) return;

    const [lat, lng] = percentToLatLng(config, selectedPin.x, selectedPin.y);
    const icon = L.divIcon({
      className: 'wca-leaflet-div-icon',
      html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;pointer-events:none;">
        <span style="margin-bottom:2px;padding:2px 7px;border-radius:6px;background:#163a5f;color:#fff;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 2px 6px rgba(15,23,42,0.3);">Vị trí đã ghim</span>
        <div style="width:24px;height:24px;border-radius:999px 999px 999px 0;transform:rotate(-45deg);background:#163a5f;border:2.5px solid #fde68a;box-shadow:0 3px 8px rgba(15,23,42,0.35);"></div>
      </div>`,
      iconSize: [0, 0]
    });
    L.marker([lat, lng], { icon, zIndexOffset: 900, interactive: false }).addTo(layer);
  }, [selectedPin, config]);

  // Controls handlers
  const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut();

  const handleResetView = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    onSelectClusterRef.current?.(null);
    map.flyTo([config.centerLat, config.centerLng], config.defaultZoom || 14, { duration: 0.55 });
  };

  const handleFocusTarget = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (activeHousehold) {
      map.flyTo([activeHousehold.lat, activeHousehold.lng], 17, { duration: 0.55 });
    } else if (focusedReport) {
      const target =
        typeof focusedReport.lat === 'number' && typeof focusedReport.lng === 'number'
          ? [focusedReport.lat, focusedReport.lng]
          : percentToLatLng(config, focusedReport.mapX, focusedReport.mapY);
      map.flyTo(target as [number, number], 16, { duration: 0.55 });
    } else if (selectedPin) {
      const target = percentToLatLng(config, selectedPin.x, selectedPin.y);
      map.flyTo(target, 16, { duration: 0.55 });
    } else if (activeGroup) {
      map.flyTo([activeGroup.lat, activeGroup.lng], 16, { duration: 0.55 });
    } else if (activeCluster) {
      map.flyToBounds(L.latLngBounds(activeCluster.polygon), {
        padding: [28, 28],
        maxZoom: activeCluster.zoom,
        duration: 0.55
      });
    } else {
      handleResetView();
    }
  };

  const externalLat =
    activeHousehold?.lat ?? focusedReport?.lat ?? activeGroup?.lat ?? activeCluster?.centerLat ?? config.centerLat;
  const externalLng =
    activeHousehold?.lng ?? focusedReport?.lng ?? activeGroup?.lng ?? activeCluster?.centerLng ?? config.centerLng;
  const osmExternalUrl = activeHousehold && routeInfo
    ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${routeInfo.fromLatLng[0]}%2C${routeInfo.fromLatLng[1]}%3B${externalLat}%2C${externalLng}`
    : `https://www.openstreetmap.org/?mlat=${externalLat}&mlon=${externalLng}#map=${Math.max(
        14,
        currentZoom
      )}/${externalLat}/${externalLng}`;

  const mapViewportContent = (
    <div className="space-y-2">
      {/* Top GIS Toolbar */}
      <div className="flex flex-col gap-2 bg-white rounded-2xl p-2.5 border border-slate-200 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Zoom & Focus */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={handleZoomOut}
              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              title="Thu nhỏ bản đồ GIS"
            >
              <ZoomOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Thu nhỏ</span>
            </button>
            <span className="px-2 py-1 rounded-lg bg-[#152c44] text-amber-200 font-mono text-[11px] font-bold min-w-[44px] text-center">
              Z{currentZoom}
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              title="Phóng to bản đồ GIS"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Phóng to</span>
            </button>
            <button
              type="button"
              onClick={handleFocusTarget}
              className="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#163a5f] border border-sky-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              title="Căn giữa vào đối tượng đang chọn"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tâm điểm</span>
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              title="Về toàn cảnh phường"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Toàn cảnh</span>
            </button>
          </div>

          {/* Base Map Switcher + Expand + OpenStreetMap link */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-[11px]">
              {(Object.keys(BASE_TILE_LAYERS) as BaseMapStyle[]).map((styleKey) => (
                <button
                  key={styleKey}
                  type="button"
                  onClick={() => setBaseStyle(styleKey)}
                  className={`px-2 py-0.5 rounded-md font-bold cursor-pointer transition-colors ${
                    baseStyle === styleKey
                      ? 'bg-[#163a5f] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {BASE_TILE_LAYERS[styleKey].label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setHideSecondaryLabels((v) => !v)}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer ${
                hideSecondaryLabels
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
              title="Ẩn/hiện nhãn phụ để bản đồ thoáng hơn"
            >
              {hideSecondaryLabels ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{hideSecondaryLabels ? 'Hiện nhãn' : 'Gọn nhãn'}</span>
            </button>

            <a
              href={osmExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold flex items-center gap-1 shadow-2xs"
              title="Mở vị trí / chỉ đường trên OpenStreetMap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">OSM</span>
            </a>

            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title={isExpanded ? 'Thu gọn bản đồ' : 'Mở rộng bản đồ toàn màn hình'}
            >
              {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isExpanded ? 'Thu gọn' : 'Mở rộng'}</span>
            </button>
          </div>
        </div>

        {/* Layer Visibility Toggle Row */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100 text-[11px]">
          <span className="font-black text-slate-500 uppercase tracking-wider mr-0.5 flex items-center gap-1">
            <Layers className="w-3 h-3" />
            Lớp GIS:
          </span>

          {clusters.length > 0 && (
            <button
              type="button"
              onClick={() => setShowClusters((v) => !v)}
              className={`px-2 py-0.5 rounded-lg font-bold border flex items-center gap-1 cursor-pointer ${
                showClusters
                  ? 'bg-[#163a5f] text-white border-[#163a5f]'
                  : 'bg-white text-slate-500 border-slate-300 line-through'
              }`}
            >
              <Compass className="w-3 h-3" />
              <span>Cụm tổ ({clusters.length})</span>
            </button>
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
            <span>Tổ dân phố ({pinnedGroups.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowOsmPois((v) => !v)}
            className={`px-2 py-0.5 rounded-lg font-bold border flex items-center gap-1 cursor-pointer ${
              showOsmPois
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-teal-50'
            }`}
            title="Tải dữ liệu thời gian thực Trường học, Y tế, Chợ, Cơ quan từ OpenStreetMap"
          >
            {isLoadingOsm ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <MapPin className="w-3 h-3" />
            )}
            <span>
              Hạ tầng OSM {osmSnapshot && showOsmPois ? `(${osmSnapshot.pois.length})` : ''}
            </span>
          </button>

          {showOsmPois && (
            <button
              type="button"
              disabled={isLoadingOsm}
              onClick={() => void loadOsmData(true)}
              className="px-1.5 py-0.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
              title="Làm mới dữ liệu OpenStreetMap thời gian thực"
            >
              <RefreshCw className={`w-3 h-3 ${isLoadingOsm ? 'animate-spin' : ''}`} />
            </button>
          )}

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
                  {onlySelectedHousehold ? '✓ Chỉ hộ đang chọn' : 'Chỉ hộ đang chọn'}
                </button>
              )}
            </>
          )}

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

          {routeInfo && (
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
              <span>Tuyến ({formatDistanceLabel(routeInfo.distKm)})</span>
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
            <span>UBND &amp; Mốc</span>
          </button>
        </div>

        {/* Quick Cluster Jump Strip when Ward has GIS Clusters (e.g. Phường Hải Vân) */}
        {clusters.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100 text-[11px]">
            <span className="font-bold text-slate-500 mr-0.5">Chọn nhanh cụm:</span>
            <button
              type="button"
              onClick={handleResetView}
              className={`px-2 py-0.5 rounded-md font-bold border cursor-pointer ${
                !selectedClusterId
                  ? 'bg-[#163a5f] text-white border-[#163a5f]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Toàn phường ({pinnedGroups.length} tổ)
            </button>
            {clusters.map((cl) => {
              const cnt = pinnedGroups.filter((g) => g.clusterId === cl.id).length;
              const isSel = cl.id === selectedClusterId;
              return (
                <button
                  key={cl.id}
                  type="button"
                  onClick={() => {
                    onSelectCluster?.(cl);
                    mapInstanceRef.current?.flyToBounds(L.latLngBounds(cl.polygon), {
                      padding: [28, 28],
                      maxZoom: cl.zoom,
                      duration: 0.65
                    });
                  }}
                  className={`px-2 py-0.5 rounded-md font-bold border flex items-center gap-1 cursor-pointer ${
                    isSel ? 'text-white shadow-2xs' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                  style={
                    isSel
                      ? { backgroundColor: cl.color, borderColor: cl.color }
                      : { borderLeftColor: cl.color, borderLeftWidth: 3 }
                  }
                >
                  <span>{cl.shortName}</span>
                  <span className={isSel ? 'text-white/90' : 'text-slate-500'}>({cnt})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive Leaflet Map Container */}
      <div
        className={`relative z-0 isolate w-full ${
          isExpanded ? 'h-[68vh] min-h-[460px]' : heightClass
        } rounded-2xl overflow-hidden border-2 border-slate-300 bg-[#e8eef3] shadow-inner ${
          interactivePinMode ? 'wca-map-crosshair' : ''
        }`}
      >
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {interactivePinMode && (
          <div className="pointer-events-none absolute top-2.5 left-2.5 z-[450]">
            <span className="px-3 py-1.5 rounded-xl bg-[#152c44]/90 text-white text-[11px] font-bold shadow-sm">
              Chạm lên bản đồ OpenStreetMap để ghim vị trí
            </span>
          </div>
        )}

        {tileNotice && (
          <div className="pointer-events-none absolute bottom-7 left-2.5 z-[450]">
            <span className="px-2.5 py-1 rounded-lg bg-amber-900/90 text-amber-100 text-[10px] font-bold shadow-sm">
              {tileNotice}
            </span>
          </div>
        )}

        {showOsmPois && osmSnapshot && (
          <div className="pointer-events-none absolute top-2.5 right-2.5 z-[450]">
            <span
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shadow-sm ${
                osmSnapshot.sourceStatus === 'offline'
                  ? 'bg-amber-800/90 text-amber-100'
                  : 'bg-teal-800/90 text-white'
              }`}
            >
              {osmSnapshot.sourceStatus === 'live'
                ? `OSM trực tiếp · ${osmSnapshot.pois.length} điểm`
                : osmSnapshot.sourceStatus === 'cached'
                  ? `OSM đã đồng bộ · ${osmSnapshot.pois.length} điểm`
                  : 'Chưa kết nối được Overpass API'}
            </span>
          </div>
        )}
      </div>

      {/* Compact Legend */}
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
            Tổ dân phố / Nhà văn hóa
          </span>
        )}
        {showHouseholds && households.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-sky-700 inline-block" />
            Hộ gia đình
          </span>
        )}
        {showClusters && clusters.length > 0 && clusterDensityMode && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
            Mật độ:
            <span className="w-2.5 h-2.5 rounded-sm bg-[#15803d] inline-block" /> thấp
            <span className="w-2.5 h-2.5 rounded-sm bg-[#0f766e] inline-block" /> TB
            <span className="w-2.5 h-2.5 rounded-sm bg-[#0284c7] inline-block" /> cao
            <span className="w-2.5 h-2.5 rounded-sm bg-[#b45309] inline-block" /> rất cao
          </span>
        )}
        {showOsmPois && osmSnapshot && osmSnapshot.pois.length > 0 && (
          <>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
              Trường học ({osmSnapshot.counts.school})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
              Y tế ({osmSnapshot.counts.health})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
              Chợ ({osmSnapshot.counts.market})
            </span>
          </>
        )}
        {showReports && reports.length > 0 && (
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
            Điện
            <span className="w-2.5 h-2.5 rounded-full bg-violet-600 inline-block" />
            Đường
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            Rác
            <span className="w-2.5 h-2.5 rounded-full bg-blue-700 inline-block" />
            ANTT
          </span>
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
