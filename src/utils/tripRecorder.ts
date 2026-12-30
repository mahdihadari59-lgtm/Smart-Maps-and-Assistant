/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { haversineDistanceKm } from './routingEngine.ts';

export interface TripPoint {
  lat: number;
  lon: number;
  timestampMs: number;
  speedKmh: number;
  accuracyM: number | null;
}

export interface RecordedTrip {
  id: string;
  titleFa: string;
  startedAtIso: string;
  endedAtIso: string;
  durationSec: number;
  distanceKm: number;
  maxSpeedKmh: number;
  avgSpeedKmh: number;
  fuelConsumptionLPer100: number;
  estimatedFuelLiters: number;
  pointCount: number;
  points: TripPoint[];
}

export interface ActiveTripDraft {
  id: string;
  titleFa: string;
  startedAtMs: number;
  fuelConsumptionLPer100: number;
  distanceKm: number;
  maxSpeedKmh: number;
  movingDurationSec: number;
  points: TripPoint[];
}

export const TRIP_STORAGE_KEY = 'hdp_hormozgan_recorded_trips_v1';
const MAX_STORED_POINTS_PER_TRIP = 600;
const MAX_SAVED_TRIPS = 30;

function sanitizeCsvCell(raw: string | number): string {
  const s = String(raw);
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function startTripDraft(
  titleFa = 'سفر جدید هرمزگان',
  fuelConsumptionLPer100 = 8.0,
  nowMs = Date.now()
): ActiveTripDraft {
  return {
    id: `trip-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
    titleFa: titleFa.trim() || 'سفر جدید هرمزگان',
    startedAtMs: nowMs,
    fuelConsumptionLPer100: Math.max(2, Math.min(40, fuelConsumptionLPer100)),
    distanceKm: 0,
    maxSpeedKmh: 0,
    movingDurationSec: 0,
    points: [],
  };
}

/**
 * Appends a genuine GPS fix to the active trip draft.
 * Ignores tiny jitter below GPS noise floor and rejects impossible jumps.
 */
export function appendRealGpsPointToTrip(
  draft: ActiveTripDraft,
  point: TripPoint
): { draft: ActiveTripDraft; accepted: boolean } {
  if (
    !Number.isFinite(point.lat) ||
    !Number.isFinite(point.lon) ||
    !Number.isFinite(point.timestampMs)
  ) {
    return { draft, accepted: false };
  }

  const prev = draft.points[draft.points.length - 1];
  if (!prev) {
    return {
      accepted: true,
      draft: {
        ...draft,
        maxSpeedKmh: Math.max(draft.maxSpeedKmh, Math.max(0, Math.round(point.speedKmh))),
        points: [point],
      },
    };
  }

  const dtSec = (point.timestampMs - prev.timestampMs) / 1000;
  if (dtSec < 1) {
    return { draft, accepted: false };
  }

  const deltaKm = haversineDistanceKm(prev.lat, prev.lon, point.lat, point.lon);
  const deltaM = deltaKm * 1000;
  const noiseFloorM = Math.max(4, Math.min(28, (point.accuracyM ?? 8) * 0.65));

  if (deltaM < noiseFloorM) {
    return { draft, accepted: false };
  }

  const impliedSpeedKmh = (deltaKm / dtSec) * 3600;
  if (impliedSpeedKmh > 220) {
    return { draft, accepted: false };
  }

  const speedKmh = Math.max(0, Math.min(220, Math.round(point.speedKmh || impliedSpeedKmh)));
  const nextPoints =
    draft.points.length >= MAX_STORED_POINTS_PER_TRIP
      ? [...draft.points.filter((_, i) => i % 2 === 0), point]
      : [...draft.points, point];

  return {
    accepted: true,
    draft: {
      ...draft,
      distanceKm: Number((draft.distanceKm + deltaKm).toFixed(3)),
      maxSpeedKmh: Math.max(draft.maxSpeedKmh, speedKmh),
      movingDurationSec: draft.movingDurationSec + Math.min(dtSec, 60),
      points: nextPoints,
    },
  };
}

export function finalizeTrip(draft: ActiveTripDraft, endedAtMs = Date.now()): RecordedTrip {
  const durationSec = Math.max(1, Math.round((endedAtMs - draft.startedAtMs) / 1000));
  const distanceKm = Number(draft.distanceKm.toFixed(2));
  const avgSpeedKmh =
    draft.movingDurationSec > 0
      ? Math.min(draft.maxSpeedKmh || 220, Math.round((distanceKm / draft.movingDurationSec) * 3600))
      : distanceKm > 0
        ? Math.round((distanceKm / durationSec) * 3600)
        : 0;
  const estimatedFuelLiters = Number(
    ((distanceKm * draft.fuelConsumptionLPer100) / 100).toFixed(2)
  );

  return {
    id: draft.id,
    titleFa: draft.titleFa,
    startedAtIso: new Date(draft.startedAtMs).toISOString(),
    endedAtIso: new Date(endedAtMs).toISOString(),
    durationSec,
    distanceKm,
    maxSpeedKmh: Math.round(draft.maxSpeedKmh),
    avgSpeedKmh,
    fuelConsumptionLPer100: draft.fuelConsumptionLPer100,
    estimatedFuelLiters,
    pointCount: draft.points.length,
    points: draft.points,
  };
}

export function loadSavedTrips(): RecordedTrip[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(TRIP_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_SAVED_TRIPS) : [];
  } catch {
    return [];
  }
}

export function saveTrips(trips: RecordedTrip[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TRIP_STORAGE_KEY, JSON.stringify(trips.slice(0, MAX_SAVED_TRIPS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatTripDurationFa(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildTripGpx(trip: RecordedTrip): string {
  const trkpts = trip.points
    .map(
      (pt) =>
        `      <trkpt lat="${pt.lat.toFixed(6)}" lon="${pt.lon.toFixed(6)}"><time>${new Date(
          pt.timestampMs
        ).toISOString()}</time><speed>${(Math.max(0, pt.speedKmh) / 3.6).toFixed(2)}</speed></trkpt>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="HDP Hormozgan Intelligent Platform" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${escapeXml(trip.titleFa)}</name>
    <time>${escapeXml(trip.startedAtIso)}</time>
  </metadata>
  <trk>
    <name>${escapeXml(trip.titleFa)}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>`;
}

export function buildTripsCsv(trips: RecordedTrip[]): string {
  const header = [
    'عنوان سفر',
    'شروع (ISO)',
    'پایان (ISO)',
    'مدت (ثانیه)',
    'مسافت (کیلومتر)',
    'سرعت میانگین (کم/س)',
    'بیشینه سرعت (کم/س)',
    'مصرف سوخت (لیتر)',
    'تعداد نقاط GPS',
  ]
    .map(sanitizeCsvCell)
    .join(',');

  const rows = trips.map((t) =>
    [
      t.titleFa,
      t.startedAtIso,
      t.endedAtIso,
      t.durationSec,
      t.distanceKm,
      t.avgSpeedKmh,
      t.maxSpeedKmh,
      t.estimatedFuelLiters,
      t.pointCount,
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );

  return `\uFEFF${[header, ...rows].join('\r\n')}`;
}

interface RouteSegmentCoords {
  fromNode: { lat: number; lon: number };
  toNode: { lat: number; lon: number };
}

/**
 * Local equirectangular perpendicular distance from point P to segment A-B (in meters).
 */
export function distanceToSegmentMeters(
  lat: number,
  lon: number,
  aLat: number,
  aLon: number,
  bLat: number,
  bLon: number
): number {
  const cosLat = Math.cos(((aLat + bLat) / 2) * (Math.PI / 180));
  const mPerDegLat = 111132;
  const mPerDegLon = 111320 * cosLat;

  const px = (lon - aLon) * mPerDegLon;
  const py = (lat - aLat) * mPerDegLat;
  const bx = (bLon - aLon) * mPerDegLon;
  const by = (bLat - aLat) * mPerDegLat;
  const lenSq = bx * bx + by * by;

  if (lenSq <= 0.0001) return Math.hypot(px, py);
  const t = Math.max(0, Math.min(1, (px * bx + py * by) / lenSq));
  return Math.hypot(px - t * bx, py - t * by);
}

/**
 * Determines whether a vehicle coordinate has drifted off the active route segments.
 */
export function detectOffRoute(
  lat: number,
  lon: number,
  segments: RouteSegmentCoords[],
  thresholdMeters = 650
): { offRoute: boolean; minDistanceMeters: number } {
  if (segments.length === 0) return { offRoute: false, minDistanceMeters: 0 };
  let minDistanceMeters = Number.POSITIVE_INFINITY;
  for (const s of segments) {
    const d = distanceToSegmentMeters(
      lat,
      lon,
      s.fromNode.lat,
      s.fromNode.lon,
      s.toNode.lat,
      s.toNode.lon
    );
    if (d < minDistanceMeters) minDistanceMeters = d;
  }
  const rounded = Math.round(minDistanceMeters);
  return {
    offRoute: rounded > thresholdMeters,
    minDistanceMeters: rounded,
  };
}
