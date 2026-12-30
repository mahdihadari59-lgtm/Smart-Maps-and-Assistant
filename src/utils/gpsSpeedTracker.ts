/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { haversineDistanceKm } from './routingEngine.ts';
import { computeBearingDeg } from './shamsiCalendar.ts';

export type SpeedSource = 'gps_sensor' | 'gps_computed' | 'demo' | 'manual' | 'none';

export interface GpsFixSample {
  lat: number;
  lon: number;
  timestampMs: number;
  accuracyM: number | null;
  sensorSpeedMs: number | null;
  headingDeg: number | null;
}

export interface ComputedGpsSpeed {
  speedKmh: number;
  headingDeg: number | null;
  source: Exclude<SpeedSource, 'demo' | 'manual'>;
}

/**
 * Computes vehicle speed strictly from real GPS fixes.
 * Prefers the device's hardware Doppler speed (`coords.speed`), and falls back
 * to Haversine displacement / elapsed time when browsers omit `coords.speed`.
 */
export function computeRealGpsSpeed(
  prev: GpsFixSample | null,
  curr: GpsFixSample
): ComputedGpsSpeed {
  const validSensor =
    curr.sensorSpeedMs !== null &&
    Number.isFinite(curr.sensorSpeedMs) &&
    curr.sensorSpeedMs >= 0;

  const validHeading =
    curr.headingDeg !== null && Number.isFinite(curr.headingDeg)
      ? Math.round(((curr.headingDeg % 360) + 360) % 360)
      : null;

  if (validSensor) {
    return {
      speedKmh: Math.min(240, Math.round(curr.sensorSpeedMs! * 3.6)),
      headingDeg: validHeading,
      source: 'gps_sensor',
    };
  }

  if (prev) {
    const dtSec = (curr.timestampMs - prev.timestampMs) / 1000;
    if (dtSec >= 0.5 && dtSec <= 30) {
      const distKm = haversineDistanceKm(prev.lat, prev.lon, curr.lat, curr.lon);
      const distM = distKm * 1000;
      const noiseFloorM = Math.max(4, Math.min(25, (curr.accuracyM ?? 8) * 0.6));

      if (distM < noiseFloorM) {
        return {
          speedKmh: 0,
          headingDeg: validHeading ?? prev.headingDeg,
          source: 'gps_computed',
        };
      }

      const rawKmh = (distKm / dtSec) * 3600;
      if (rawKmh <= 220 && Number.isFinite(rawKmh)) {
        const computedBearing =
          validHeading ??
          Math.round(computeBearingDeg(prev.lat, prev.lon, curr.lat, curr.lon));
        return {
          speedKmh: Math.round(rawKmh),
          headingDeg: computedBearing,
          source: 'gps_computed',
        };
      }
    }
  }

  return {
    speedKmh: 0,
    headingDeg: validHeading,
    source: 'none',
  };
}

/**
 * Decays speed to 0 km/h if no fresh GPS fix has arrived within `maxStaleMs`.
 */
export function resolveSpeedAfterStaleness(
  speedKmh: number,
  lastFixMs: number | null,
  nowMs: number,
  maxStaleMs = 8000
): number {
  if (lastFixMs === null || nowMs - lastFixMs > maxStaleMs) return 0;
  return Math.max(0, Math.round(speedKmh));
}

export function speedSourceLabelFa(source: SpeedSource): string {
  switch (source) {
    case 'gps_sensor':
      return 'سرعت‌سنج واقعی GPS (سنسور)';
    case 'gps_computed':
      return 'سرعت واقعی (جابه‌جایی GPS)';
    case 'demo':
      return 'شبیه‌سازی آزمایشی (غیرواقعی)';
    case 'manual':
      return 'مقدار دستی آزمایشی';
    default:
      return 'در انتظار سیگنال GPS';
  }
}

interface SegmentLike {
  fromNode: { lat: number; lon: number };
  toNode: { lat: number; lon: number };
}

/**
 * Finds the route segment index closest to a real vehicle coordinate.
 */
export function findNearestSegmentIndex(
  lat: number,
  lon: number,
  segments: SegmentLike[]
): number {
  if (segments.length === 0) return 0;
  let bestIdx = 0;
  let bestDist = Number.POSITIVE_INFINITY;

  for (let i = 0; i < segments.length; i += 1) {
    const s = segments[i];
    const midLat = (s.fromNode.lat + s.toNode.lat) / 2;
    const midLon = (s.fromNode.lon + s.toNode.lon) / 2;
    const d = Math.min(
      haversineDistanceKm(lat, lon, s.fromNode.lat, s.fromNode.lon),
      haversineDistanceKm(lat, lon, midLat, midLon),
      haversineDistanceKm(lat, lon, s.toNode.lat, s.toNode.lon)
    );
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}
