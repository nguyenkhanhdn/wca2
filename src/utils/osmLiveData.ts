export type OsmPoiCategory = 'school' | 'health' | 'market' | 'community' | 'government' | 'worship';

export interface OsmLivePoi {
  id: string;
  name: string;
  category: OsmPoiCategory;
  categoryLabel: string;
  lat: number;
  lng: number;
  address?: string;
  source: 'overpass';
}

export interface OsmLiveSnapshot {
  pois: OsmLivePoi[];
  fetchedAt: string;
  sourceStatus: 'live' | 'cached' | 'offline';
  counts: Record<OsmPoiCategory, number>;
}

export const OSM_CATEGORY_META: Record<
  OsmPoiCategory,
  { label: string; color: string; shortLabel: string }
> = {
  government: { label: 'Cơ quan hành chính / CA', color: '#163a5f', shortLabel: 'Hành chính' },
  health: { label: 'Y tế · Trạm y tế / Nhà thuốc', color: '#dc2626', shortLabel: 'Y tế' },
  school: { label: 'Trường học · Giáo dục', color: '#2563eb', shortLabel: 'Trường học' },
  market: { label: 'Chợ · Tiện ích dân sinh', color: '#d97706', shortLabel: 'Chợ / Tiện ích' },
  community: { label: 'Nhà văn hóa · Công viên', color: '#059669', shortLabel: 'Cộng đồng' },
  worship: { label: 'Tín ngưỡng · Di tích', color: '#7c3aed', shortLabel: 'Tín ngưỡng' }
};

export function createEmptyOsmCounts(): Record<OsmPoiCategory, number> {
  return {
    government: 0,
    health: 0,
    school: 0,
    market: 0,
    community: 0,
    worship: 0
  };
}

/**
 * Great-circle Haversine distance in kilometers between two WGS-84 coordinates.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistanceLabel(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(2)} km`;
}

function classifyOsmElement(tags: Record<string, string | undefined>): OsmPoiCategory | null {
  const amenity = tags.amenity || '';
  const shop = tags.shop || '';
  const leisure = tags.leisure || '';
  const office = tags.office || '';
  const historic = tags.historic || '';

  if (amenity === 'townhall' || amenity === 'police' || amenity === 'fire_station' || office === 'government') {
    return 'government';
  }
  if (amenity === 'hospital' || amenity === 'clinic' || amenity === 'pharmacy' || amenity === 'doctors') {
    return 'health';
  }
  if (amenity === 'school' || amenity === 'kindergarten' || amenity === 'college' || amenity === 'university') {
    return 'school';
  }
  if (amenity === 'marketplace' || shop === 'supermarket' || shop === 'convenience') {
    return 'market';
  }
  if (amenity === 'community_centre' || leisure === 'park' || leisure === 'playground') {
    return 'community';
  }
  if (amenity === 'place_of_worship' || historic) {
    return 'worship';
  }
  return null;
}

const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutes
const memoryCache = new Map<string, { ts: number; data: OsmLiveSnapshot }>();

function getStorageKey(bboxKey: string) {
  return `wca_osm_poi_cache_v1_${bboxKey}`;
}

export async function fetchLiveOsmPois(
  bbox: [number, number, number, number],
  forceRefresh = false
): Promise<OsmLiveSnapshot> {
  const [south, west, north, east] = bbox;
  const bboxKey = bbox.map((n) => n.toFixed(3)).join(',');

  if (!forceRefresh) {
    const mem = memoryCache.get(bboxKey);
    if (mem && Date.now() - mem.ts < CACHE_TTL_MS) {
      return { ...mem.data, sourceStatus: 'cached' };
    }
    try {
      const raw = sessionStorage.getItem(getStorageKey(bboxKey));
      if (raw) {
        const parsed = JSON.parse(raw) as { ts: number; data: OsmLiveSnapshot };
        if (parsed?.data && Date.now() - parsed.ts < CACHE_TTL_MS) {
          memoryCache.set(bboxKey, parsed);
          return { ...parsed.data, sourceStatus: 'cached' };
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  const query = `
[out:json][timeout:12];
(
  node["amenity"~"^(townhall|police|fire_station|hospital|clinic|pharmacy|doctors|school|kindergarten|college|marketplace|community_centre|place_of_worship)$"](${south},${west},${north},${east});
  way["amenity"~"^(townhall|police|hospital|clinic|school|kindergarten|marketplace|community_centre|place_of_worship)$"](${south},${west},${north},${east});
  node["office"="government"](${south},${west},${north},${east});
  node["shop"~"^(supermarket|convenience)$"](${south},${west},${north},${east});
  way["leisure"="park"](${south},${west},${north},${east});
);
out center 180;
`.trim();

  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter'
  ];

  for (const endpoint of endpoints) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(`${endpoint}?data=${encodeURIComponent(query)}`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      });
      clearTimeout(timeoutId);
      if (!res.ok) continue;

      const json = (await res.json()) as {
        elements?: Array<{
          id: number;
          type: string;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string | undefined>;
        }>;
      };

      const counts = createEmptyOsmCounts();
      const pois: OsmLivePoi[] = [];
      const seenNames = new Set<string>();

      for (const el of json.elements || []) {
        const tags = el.tags || {};
        const cat = classifyOsmElement(tags);
        if (!cat) continue;
        const lat = el.lat ?? el.center?.lat;
        const lng = el.lon ?? el.center?.lon;
        if (typeof lat !== 'number' || typeof lng !== 'number') continue;

        const name = (tags['name:vi'] || tags.name || '').trim();
        if (!name) continue; // Keep map clean with real named POIs only

        const dedupeKey = `${cat}:${name.toLowerCase()}`;
        if (seenNames.has(dedupeKey)) continue;
        seenNames.add(dedupeKey);

        const addrParts = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean);
        pois.push({
          id: `osm-${el.type}-${el.id}`,
          name,
          category: cat,
          categoryLabel: OSM_CATEGORY_META[cat].label,
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          address: addrParts.length > 0 ? addrParts.join(' ') : undefined,
          source: 'overpass'
        });
        counts[cat] += 1;
      }

      const snapshot: OsmLiveSnapshot = {
        pois: pois.slice(0, 120),
        fetchedAt: new Date().toISOString(),
        sourceStatus: 'live',
        counts
      };

      const cacheEntry = { ts: Date.now(), data: snapshot };
      memoryCache.set(bboxKey, cacheEntry);
      try {
        sessionStorage.setItem(getStorageKey(bboxKey), JSON.stringify(cacheEntry));
      } catch {
        // ignore quota errors
      }
      return snapshot;
    } catch {
      // try next mirror
    }
  }

  return {
    pois: [],
    fetchedAt: new Date().toISOString(),
    sourceStatus: 'offline',
    counts: createEmptyOsmCounts()
  };
}
