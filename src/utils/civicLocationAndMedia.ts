import { ResidentialGroup, Ward } from '../types';
import { findNearestGroup, getWardMapConfig } from '../data/residentialData';

export function normalizeVietnameseText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function compressImageFileToDataUrl(
  file: File,
  maxDimension = 960,
  quality = 0.74
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh đã chọn.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Định dạng ảnh không hợp lệ.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Không thể tải xem trước ảnh.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function mapLatLngToWardPin(
  wardId: string,
  lat: number,
  lng: number
): { x: number; y: number; inWardBounds: boolean } {
  const cfg = getWardMapConfig(wardId);
  const rawX = 50 + ((lng - cfg.centerLng) / cfg.lngSpan) * 100;
  const rawY = 50 - ((lat - cfg.centerLat) / cfg.latSpan) * 100;
  const inWardBounds = rawX >= 2 && rawX <= 98 && rawY >= 2 && rawY <= 98;
  const x = Math.max(8, Math.min(92, Math.round(rawX * 10) / 10));
  const y = Math.max(10, Math.min(90, Math.round(rawY * 10) / 10));
  return { x, y, inWardBounds };
}

export interface AddressGeocodeResult {
  found: boolean;
  x: number;
  y: number;
  lat: number;
  lng: number;
  matchedLabel: string;
  matchedGroup?: ResidentialGroup;
  source: 'ward_index' | 'osm_nominatim' | 'fallback';
}

export async function geocodeAddressInWard(
  rawAddress: string,
  ward: Ward,
  groups: ResidentialGroup[]
): Promise<AddressGeocodeResult> {
  const query = rawAddress.trim();
  const cfg = getWardMapConfig(ward.id);
  const normQuery = normalizeVietnameseText(query);

  if (!normQuery) {
    const fallbackGroup = groups[0];
    return {
      found: false,
      x: fallbackGroup?.mapX ?? 50,
      y: fallbackGroup?.mapY ?? 50,
      lat: fallbackGroup?.lat ?? cfg.centerLat,
      lng: fallbackGroup?.lng ?? cfg.centerLng,
      matchedLabel: ward.name,
      matchedGroup: fallbackGroup,
      source: 'fallback'
    };
  }

  // Extract any street/alley number for deterministic interpolation along matched road
  const numMatch = normQuery.match(/\b(\d{1,4})\b/);
  const houseOrAlleyNum = numMatch ? Number(numMatch[1]) : null;

  // 1A. Match specific Tổ dân phố / Khối phố / Kiệt / Nhà văn hóa
  let bestGroup: ResidentialGroup | undefined;
  let bestGroupScore = 0;

  for (const grp of groups) {
    let score = 0;
    const normName = normalizeVietnameseText(grp.name);
    const normArea = normalizeVietnameseText(grp.areaDescription);
    const normPoint = normalizeVietnameseText(grp.meetingPoint);

    // Direct match on TDP number (e.g. "to 12", "to dan pho 12", "khoi pho an ha tay")
    const groupShort = normName.split(' - ')[0].trim();
    if (groupShort && normQuery.includes(groupShort)) {
      score += 10;
    }
    const groupSuffix = normName.split(' - ')[1]?.trim();
    if (groupSuffix && normQuery.includes(groupSuffix)) {
      score += 7;
    }

    // Check specific kiet / street segments inside areaDescription
    const areaTokens = normArea
      .split(/\s+|,|khu vuc|tuyen duong|duong|va/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3);

    for (const token of areaTokens) {
      if (normQuery.includes(token)) {
        score += 3;
      }
    }

    // Direct kiet number match (e.g. "kiet 14" in areaDescription)
    const kietInQuery = normQuery.match(/kiet\s+(\d+)/);
    if (kietInQuery && normArea.includes(`kiet ${kietInQuery[1]}`)) {
      score += 12;
    }

    if (normPoint && (normQuery.includes(normPoint) || (normQuery.length >= 6 && normPoint.includes(normQuery)))) {
      score += 12;
    }
    if (normArea && normQuery.length >= 6 && normArea.includes(normQuery)) {
      score += 10;
    }

    if (score > bestGroupScore) {
      bestGroupScore = score;
      bestGroup = grp;
    }
  }

  // 1B. Match Ward Map Landmarks (Chợ Mai, Chợ Tam Kỳ, Chợ An Cựu, UBND...)
  for (const lm of cfg.landmarks) {
    const normLm = normalizeVietnameseText(lm.label);
    const keyPart = normLm.split('(')[0].replace(/^khu vuc\s+/, '').trim();
    const keywords = keyPart.split('&').map((s) => s.trim()).filter((s) => s.length >= 4);
    if (keywords.some((kw) => normQuery.includes(kw))) {
      const lat = Number((cfg.centerLat + ((50 - lm.y) / 100) * cfg.latSpan).toFixed(5));
      const lng = Number((cfg.centerLng + ((lm.x - 50) / 100) * cfg.lngSpan).toFixed(5));
      const nearest = findNearestGroup(groups, lm.x, lm.y);
      return {
        found: true,
        x: lm.x,
        y: lm.y,
        lat,
        lng,
        matchedLabel: lm.label,
        matchedGroup: nearest,
        source: 'ward_index'
      };
    }
  }

  // 1C. Match Road Name in WardMapConfig & interpolate position along road
  for (const road of cfg.roads) {
    const cleanRoad = normalizeVietnameseText(road.label).replace(/^duong\s+/, '').trim();
    if (cleanRoad.length >= 4 && normQuery.includes(cleanRoad)) {
      const roadMatchedGroup =
        groups.find((g) =>
          normalizeVietnameseText(`${g.areaDescription} ${g.meetingPoint}`).includes(cleanRoad)
        ) || (bestGroup && bestGroupScore >= 8 ? bestGroup : undefined);

      // Deterministic t in [0.18 .. 0.82] along the road based on matched group or house/alley number
      let t = 0.5;
      if (roadMatchedGroup) {
        const dx = road.x2 - road.x1;
        const dy = road.y2 - road.y1;
        const lenSq = dx * dx + dy * dy || 1;
        t = Math.max(
          0.15,
          Math.min(
            0.85,
            ((roadMatchedGroup.mapX - road.x1) * dx + (roadMatchedGroup.mapY - road.y1) * dy) /
              lenSq
          )
        );
      } else if (houseOrAlleyNum !== null) {
        t = 0.2 + ((houseOrAlleyNum % 120) / 120) * 0.6;
      }

      const x = Math.max(8, Math.min(92, Math.round((road.x1 + (road.x2 - road.x1) * t) * 10) / 10));
      const y = Math.max(10, Math.min(90, Math.round((road.y1 + (road.y2 - road.y1) * t) * 10) / 10));
      const lat = Number((cfg.centerLat + ((50 - y) / 100) * cfg.latSpan).toFixed(5));
      const lng = Number((cfg.centerLng + ((x - 50) / 100) * cfg.lngSpan).toFixed(5));
      const nearest = roadMatchedGroup || findNearestGroup(groups, x, y);

      return {
        found: true,
        x,
        y,
        lat,
        lng,
        matchedLabel: `${query} (${road.label})`,
        matchedGroup: nearest,
        source: 'ward_index'
      };
    }
  }

  // If strong group match without road match
  if (bestGroup && bestGroupScore >= 6) {
    return {
      found: true,
      x: bestGroup.mapX,
      y: bestGroup.mapY,
      lat: bestGroup.lat,
      lng: bestGroup.lng,
      matchedLabel: `${query} (${bestGroup.name})`,
      matchedGroup: bestGroup,
      source: 'ward_index'
    };
  }

  // 2. Fallback online geocoding via OpenStreetMap Nominatim (if online)
  try {
    const fullQuery = `${query}, ${ward.name}, ${ward.city}, Việt Nam`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q=${encodeURIComponent(fullQuery)}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const items = (await res.json()) as Array<{ lat?: string; lon?: string; display_name?: string }>;
      if (Array.isArray(items) && items.length > 0 && items[0].lat && items[0].lon) {
        const lat = Number(parseFloat(items[0].lat).toFixed(5));
        const lng = Number(parseFloat(items[0].lon).toFixed(5));
        const mapped = mapLatLngToWardPin(ward.id, lat, lng);
        const nearest = findNearestGroup(groups, mapped.x, mapped.y);
        return {
          found: true,
          x: mapped.x,
          y: mapped.y,
          lat,
          lng,
          matchedLabel: query,
          matchedGroup: nearest,
          source: 'osm_nominatim'
        };
      }
    }
  } catch {
    // Offline or Nominatim timeout — fall through gracefully
  }

  // Deterministic fallback inside ward so user still gets immediate feedback
  const fallback = bestGroup || groups[0];
  return {
    found: Boolean(bestGroup),
    x: fallback?.mapX ?? 50,
    y: fallback?.mapY ?? 50,
    lat: fallback?.lat ?? cfg.centerLat,
    lng: fallback?.lng ?? cfg.centerLng,
    matchedLabel: query,
    matchedGroup: fallback,
    source: 'fallback'
  };
}
