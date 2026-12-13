import type { GeoRecord, GeoTable, RouteStop } from '../types/geo.ts';

const EARTH_RADIUS_KM = 6371;

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

export function estimateLegMinutes(distanceKm: number): number {
  if (distanceKm <= 0) return 0;
  // Urban Hormozgan (~32 km/h) for short hops, coastal highway (~62 km/h) for inter-city legs
  const speedKmh = distanceKm > 25 ? 62 : 32;
  return Math.max(2, Math.round((distanceKm / speedKmh) * 60));
}

export interface RetrievalOptions {
  originLat: number;
  originLon: number;
  tableFilter?: 'all' | GeoTable;
  cityFilter?: string;
  queryText?: string;
  maxStops?: number;
}

export function retrieveRelevantStops(
  records: GeoRecord[],
  options: RetrievalOptions
): GeoRecord[] {
  const {
    originLat,
    originLon,
    tableFilter = 'all',
    cityFilter = '',
    queryText = '',
    maxStops = 5,
  } = options;

  const tokens = queryText
    .toLowerCase()
    .split(/[\s,،.؛]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const cityClean = cityFilter.trim().toLowerCase();

  const candidates = records.filter((rec) => {
    if (rec.lat === 0 || rec.lon === 0) return false;
    if (tableFilter !== 'all' && rec.tableName !== tableFilter) return false;
    if (cityClean && !rec.city.toLowerCase().includes(cityClean)) return false;
    return true;
  });

  const scored = candidates.map((rec) => {
    const distKm = haversineDistanceKm(originLat, originLon, rec.lat, rec.lon);
    const haystack = `${rec.name} ${rec.city} ${rec.address} ${rec.description} ${rec.tableName} ${rec.sourceId}`.toLowerCase();

    let textHits = 0;
    for (const tok of tokens) {
      if (haystack.includes(tok)) textHits += 1;
    }

    // Higher score = better match; text relevance prioritized, then proximity
    const proximityScore = 1 / (1 + distKm / 15);
    const namedBonus = rec.status !== 'unnamed' ? 0.25 : 0;
    const score = textHits * 3 + proximityScore + namedBonus;

    return { rec, score, distKm };
  });

  scored.sort((a, b) => b.score - a.score || a.distKm - b.distKm);
  return scored.slice(0, Math.max(1, maxStops)).map((item) => item.rec);
}

function routePathLength(
  originLat: number,
  originLon: number,
  ordered: GeoRecord[]
): number {
  let total = 0;
  let curLat = originLat;
  let curLon = originLon;
  for (const stop of ordered) {
    total += haversineDistanceKm(curLat, curLon, stop.lat, stop.lon);
    curLat = stop.lat;
    curLon = stop.lon;
  }
  return total;
}

export function computeOptimalRoute(
  originLat: number,
  originLon: number,
  stopsInput: GeoRecord[]
): {
  stops: RouteStop[];
  totalDistanceKm: number;
  totalDurationMin: number;
  polyline: Array<[number, number]>;
} {
  if (stopsInput.length === 0) {
    return {
      stops: [],
      totalDistanceKm: 0,
      totalDurationMin: 0,
      polyline: [[originLat, originLon]],
    };
  }

  // 1. Greedy nearest-neighbor initialization from origin
  const remaining = [...stopsInput];
  const ordered: GeoRecord[] = [];
  let curLat = originLat;
  let curLon = originLon;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i += 1) {
      const d = haversineDistanceKm(curLat, curLon, remaining[i].lat, remaining[i].lon);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const [picked] = remaining.splice(bestIdx, 1);
    ordered.push(picked);
    curLat = picked.lat;
    curLon = picked.lon;
  }

  // 2. 2-opt local refinement for open path from fixed origin
  let improved = true;
  while (improved && ordered.length >= 3) {
    improved = false;
    let currentBest = routePathLength(originLat, originLon, ordered);
    for (let i = 0; i < ordered.length - 1; i += 1) {
      for (let j = i + 1; j < ordered.length; j += 1) {
        const candidate = [
          ...ordered.slice(0, i),
          ...ordered.slice(i, j + 1).reverse(),
          ...ordered.slice(j + 1),
        ];
        const candidateDist = routePathLength(originLat, originLon, candidate);
        if (candidateDist + 0.01 < currentBest) {
          ordered.splice(0, ordered.length, ...candidate);
          currentBest = candidateDist;
          improved = true;
        }
      }
    }
  }

  // 3. Build leg-by-leg metrics & polyline
  const stops: RouteStop[] = [];
  const polyline: Array<[number, number]> = [[originLat, originLon]];
  let cumulativeDistanceKm = 0;
  let totalDurationMin = 0;
  let prevLat = originLat;
  let prevLon = originLon;

  ordered.forEach((rec, idx) => {
    const legDistanceKm = haversineDistanceKm(prevLat, prevLon, rec.lat, rec.lon);
    const legDurationMin = estimateLegMinutes(legDistanceKm);
    cumulativeDistanceKm = Number((cumulativeDistanceKm + legDistanceKm).toFixed(2));
    totalDurationMin += legDurationMin;

    stops.push({
      order: idx + 1,
      record: rec,
      legDistanceKm,
      legDurationMin,
      cumulativeDistanceKm,
    });
    polyline.push([rec.lat, rec.lon]);
    prevLat = rec.lat;
    prevLon = rec.lon;
  });

  return {
    stops,
    totalDistanceKm: cumulativeDistanceKm,
    totalDurationMin,
    polyline,
  };
}
