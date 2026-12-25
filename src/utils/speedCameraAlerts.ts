/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  HORMOZGAN_SPEED_CAMERAS,
  SPEED_CAMERA_TYPE_META,
  type HormozganSpeedCamera,
} from '../data/hormozganSpeedCameras.ts';
import { haversineDistanceKm } from './routingEngine.ts';
import { toPersianDigits } from './shamsiCalendar.ts';

export interface CameraProximity {
  camera: HormozganSpeedCamera;
  distanceM: number;
  insideWarningZone: boolean;
}

export type SpeedAlertKind = 'none' | 'camera_approach' | 'over_limit' | 'camera_over_limit';

export interface SpeedAlertEvaluation {
  kind: SpeedAlertKind;
  activeLimitKmh: number;
  excessKmh: number;
  isUrgent: boolean;
  spokenText: string | null;
  bannerText: string | null;
}

export function findNearestSpeedCamera(
  lat: number,
  lon: number,
  cameras: HormozganSpeedCamera[] = HORMOZGAN_SPEED_CAMERAS
): CameraProximity | null {
  if (cameras.length === 0) return null;
  let best: HormozganSpeedCamera = cameras[0];
  let bestKm = Number.POSITIVE_INFINITY;
  for (const cam of cameras) {
    const dKm = haversineDistanceKm(lat, lon, cam.lat, cam.lon);
    if (dKm < bestKm) {
      bestKm = dKm;
      best = cam;
    }
  }
  const distanceM = Math.max(0, Math.round(bestKm * 1000));
  return {
    camera: best,
    distanceM,
    insideWarningZone: distanceM <= best.warningRadiusM,
  };
}

export function findUpcomingSpeedCameras(
  lat: number,
  lon: number,
  radiusKm = 35,
  cameras: HormozganSpeedCamera[] = HORMOZGAN_SPEED_CAMERAS
): CameraProximity[] {
  return cameras
    .map((camera) => {
      const distanceM = Math.max(0, Math.round(haversineDistanceKm(lat, lon, camera.lat, camera.lon) * 1000));
      return {
        camera,
        distanceM,
        insideWarningZone: distanceM <= camera.warningRadiusM,
      };
    })
    .filter((item) => item.distanceM <= radiusKm * 1000)
    .sort((a, b) => a.distanceM - b.distanceM);
}

export function resolveActiveSpeedLimitKmh(
  routeDistanceKm: number,
  nearestCamera: CameraProximity | null,
  wideZoneMeters = 4000
): number {
  if (nearestCamera && nearestCamera.distanceM <= wideZoneMeters) {
    return nearestCamera.camera.speedLimitKmh;
  }
  if (routeDistanceKm > 60) return 100;
  if (routeDistanceKm > 20) return 85;
  return 60;
}

export function evaluateSpeedAlert(params: {
  currentSpeedKmh: number;
  activeLimitKmh: number;
  nearestCamera: CameraProximity | null;
  toleranceKmh?: number;
  approachRadiusM?: number;
}): SpeedAlertEvaluation {
  const speed = Math.max(0, Math.round(params.currentSpeedKmh));
  const limit = Math.max(20, Math.round(params.activeLimitKmh));
  const tolerance = Math.max(0, Math.round(params.toleranceKmh ?? 0));
  const nearest = params.nearestCamera;
  const effectiveRadius = params.approachRadiusM ?? nearest?.camera.warningRadiusM ?? 900;
  const approachingCamera = Boolean(nearest && nearest.distanceM <= effectiveRadius);
  const excessKmh = speed - limit;
  const isOverLimit = speed > limit + tolerance;

  if (approachingCamera && isOverLimit && nearest) {
    const camType = SPEED_CAMERA_TYPE_META[nearest.camera.cameraType].labelFa;
    const distFa = toPersianDigits(Math.max(50, Math.round(nearest.distanceM / 10) * 10));
    return {
      kind: 'camera_over_limit',
      activeLimitKmh: limit,
      excessKmh,
      isUrgent: true,
      bannerText: `هشدار! سرعت ${toPersianDigits(speed)} کم/س بیش از حد مجاز (${toPersianDigits(limit)}) نزدیک ${nearest.camera.nameFa}`,
      spokenText: `هشدار فوری. ${camType} در ${distFa} متری. سرعت شما ${speed} کیلومتر بر ساعت و بیش از حد مجاز ${limit} است. لطفاً سرعت را کاهش دهید.`,
    };
  }

  if (isOverLimit) {
    return {
      kind: 'over_limit',
      activeLimitKmh: limit,
      excessKmh,
      isUrgent: excessKmh >= 15,
      bannerText: `عبور از سرعت مجاز: ${toPersianDigits(speed)} کم/س (سقف مجاز ${toPersianDigits(limit)} کم/س)`,
      spokenText: `توجه. سرعت شما ${speed} کیلومتر بر ساعت است و از سرعت مجاز ${limit} عبور کرده‌اید. لطفاً با سرعت مطمئنه برانید.`,
    };
  }

  if (approachingCamera && nearest) {
    const camType = SPEED_CAMERA_TYPE_META[nearest.camera.cameraType].labelFa;
    const distFa = toPersianDigits(Math.max(50, Math.round(nearest.distanceM / 10) * 10));
    return {
      kind: 'camera_approach',
      activeLimitKmh: limit,
      excessKmh: 0,
      isUrgent: false,
      bannerText: `${camType} در ${distFa} متری — سرعت مجاز ${toPersianDigits(limit)} کم/س`,
      spokenText: `توجه. ${camType} در ${distFa} متری، محدوده ${nearest.camera.nameFa}. سرعت مجاز ${limit} کیلومتر بر ساعت است.`,
    };
  }

  return {
    kind: 'none',
    activeLimitKmh: limit,
    excessKmh: 0,
    isUrgent: false,
    bannerText: null,
    spokenText: null,
  };
}

export function shouldSpeakSpeedAlert(
  alertKey: string,
  lastSpokenMap: Record<string, number>,
  nowMs: number,
  cooldownMs = 25000
): boolean {
  if (!alertKey) return false;
  if (!(alertKey in lastSpokenMap)) return true;
  return nowMs - lastSpokenMap[alertKey] >= cooldownMs;
}
