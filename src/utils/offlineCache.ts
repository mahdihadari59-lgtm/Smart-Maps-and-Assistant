/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { GeoRecord } from '../types/geo';

const OFFLINE_CACHE_KEY = 'hdp_hormozgan_offline_sqlite_cache_v1';
const OFFLINE_TIMESTAMP_KEY = 'hdp_hormozgan_offline_timestamp';

export interface OfflineCachePayload {
  records: GeoRecord[];
  timestamp: string;
  version: string;
}

export function saveOfflineDatabaseCache(records: GeoRecord[]): void {
  try {
    const payload: OfflineCachePayload = {
      records,
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    };
    localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(payload));
    localStorage.setItem(OFFLINE_TIMESTAMP_KEY, payload.timestamp);
  } catch (err) {
    console.warn('Failed to save offline browser cache to localStorage:', err);
  }
}

export function loadOfflineDatabaseCache(): GeoRecord[] | null {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OfflineCachePayload;
    return parsed.records || null;
  } catch (err) {
    console.warn('Failed to load offline browser cache:', err);
    return null;
  }
}

export function getOfflineCacheTimestamp(): string | null {
  try {
    return localStorage.getItem(OFFLINE_TIMESTAMP_KEY);
  } catch {
    return null;
  }
}
