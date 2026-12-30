/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BANDAR_ABBAS_DIRECTORY_ENTRIES } from '../data/bandarAbbasDirectory.ts';
import {
  BANDAR_ABBAS_CAMERAS,
  BANDAR_ABBAS_CORRIDORS,
  BANDAR_ABBAS_TRAFFIC_BILL,
} from '../data/bandarAbbasTrafficPlan.ts';
import {
  BANDAR_LENGEH_CAMERAS,
  BANDAR_LENGEH_CORRIDORS,
  BANDAR_LENGEH_TRAFFIC_BILL,
} from '../data/bandarLengehTrafficPlan.ts';
import { HORMOZGAN_SPEED_CAMERAS } from '../data/hormozganSpeedCameras.ts';
import { BASE_HORMOZGAN_BUSINESSES } from './businessGeoRegistry.ts';
import type { GeoRecord } from '../types/geo.ts';

export interface CityTrafficSummaryDto {
  corridorCount: number;
  articleCount: number;
  cameraCount: number;
  totalLengthKm: number;
  restrictedCount: number;
  lastUpdatedAt: string;
}

export interface BandarAbbasDirectorySummaryDto {
  totalEntries: number;
  hospitalsCount: number;
  clinicsCount: number;
  doctorsCount: number;
  pharmaciesCount: number;
  dentalCount: number;
  medicalBuildingsCount: number;
  storesCount: number;
  bazaarsCount: number;
  hotelsCount: number;
  restaurantsCount: number;
  businessesCount: number;
  lastUpdatedAt: string;
}

export interface DatabaseStatusSnapshot {
  ok: boolean;
  checkedAt: string;
  sqlite: {
    engine: string;
    file: string;
    fileSizeBytes: number;
    journalMode: string;
    integrityCheck: string;
    lastOptimizedAt: string | null;
    indexCount: number;
    tables: Array<{ name: string; titleFa: string; rowCount: number; indexed: boolean }>;
    totalRows: number;
  };
  postgres: {
    connected: boolean;
    engine: string;
    tables: Array<{ name: string; titleFa: string; rowCount: number }>;
    totalRows: number;
    indexCount: number;
    bandarLengehPoiCount: number;
    bandarAbbasPoiCount: number;
    lastError: string | null;
  };
  bandarLengehSummary: CityTrafficSummaryDto;
  bandarAbbasSummary?: CityTrafficSummaryDto;
  bandarAbbasDirectorySummary?: BandarAbbasDirectorySummaryDto;
}

export interface FirestorePublicCounts {
  publicTrafficReports: number | null;
  publicVoiceReports: number | null;
}

export interface DashboardMetricsSummary {
  isLiveBackend: boolean;
  checkedAt: string | null;
  sqliteRows: number | null;
  sqliteTables: number;
  sqliteIndexes: number;
  sqliteIntegrity: string | null;
  sqliteSizeBytes: number | null;
  postgresConnected: boolean;
  postgresRows: number | null;
  postgresTables: number;
  postgresBandarAbbasPois: number;
  postgresBandarLengehPois: number;
  bandarAbbasDir: BandarAbbasDirectorySummaryDto;
  bandarAbbasTraffic: CityTrafficSummaryDto;
  bandarLengehTraffic: CityTrafficSummaryDto;
  provincialSpeedCameras: number;
  totalTrackedCameras: number;
  totalCorridors: number;
  totalCorridorLengthKm: number;
  totalBillArticles: number;
  totalBusinessesRegistry: number;
  totalGeoRecords: number;
  poisCount: number;
  marketsCount: number;
  schoolsCount: number;
  coveragePercent: number;
  firestoreTrafficReports: number | null;
  firestoreVoiceReports: number | null;
}

export function buildStaticBandarAbbasDirectorySummary(): BandarAbbasDirectorySummaryDto {
  const countBy = (cat: string) =>
    BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === cat).length;
  return {
    totalEntries: BANDAR_ABBAS_DIRECTORY_ENTRIES.length,
    hospitalsCount: countBy('hospital'),
    clinicsCount: countBy('clinic'),
    doctorsCount: countBy('doctor'),
    pharmaciesCount: countBy('pharmacy'),
    dentalCount: countBy('dental'),
    medicalBuildingsCount: countBy('medical_building'),
    storesCount: countBy('store'),
    bazaarsCount: countBy('bazaar'),
    hotelsCount: countBy('hotel'),
    restaurantsCount: countBy('restaurant'),
    businessesCount: countBy('business'),
    lastUpdatedAt: '',
  };
}

export function buildStaticBandarAbbasTrafficSummary(): CityTrafficSummaryDto {
  return {
    corridorCount: BANDAR_ABBAS_CORRIDORS.length,
    articleCount: BANDAR_ABBAS_TRAFFIC_BILL.length,
    cameraCount: BANDAR_ABBAS_CAMERAS.length,
    totalLengthKm: Number(
      BANDAR_ABBAS_CORRIDORS.reduce((sum, c) => sum + c.lengthKm, 0).toFixed(1)
    ),
    restrictedCount: BANDAR_ABBAS_CORRIDORS.filter((c) => !c.heavyVehicleAllowed || c.oneWay).length,
    lastUpdatedAt: '',
  };
}

export function buildStaticBandarLengehTrafficSummary(): CityTrafficSummaryDto {
  return {
    corridorCount: BANDAR_LENGEH_CORRIDORS.length,
    articleCount: BANDAR_LENGEH_TRAFFIC_BILL.length,
    cameraCount: BANDAR_LENGEH_CAMERAS.length,
    totalLengthKm: Number(
      BANDAR_LENGEH_CORRIDORS.reduce((sum, c) => sum + c.lengthKm, 0).toFixed(1)
    ),
    restrictedCount: BANDAR_LENGEH_CORRIDORS.filter((c) => !c.heavyVehicleAllowed || c.oneWay).length,
    lastUpdatedAt: '',
  };
}

export function computeDashboardMetrics(
  status: DatabaseStatusSnapshot | null,
  firestoreCounts: FirestorePublicCounts,
  records: GeoRecord[]
): DashboardMetricsSummary {
  const bandarAbbasDir =
    status?.bandarAbbasDirectorySummary ?? buildStaticBandarAbbasDirectorySummary();
  const bandarAbbasTraffic =
    status?.bandarAbbasSummary ?? buildStaticBandarAbbasTrafficSummary();
  const bandarLengehTraffic =
    status?.bandarLengehSummary ?? buildStaticBandarLengehTrafficSummary();

  const provincialSpeedCameras = HORMOZGAN_SPEED_CAMERAS.length;
  const totalTrackedCameras =
    provincialSpeedCameras + bandarAbbasTraffic.cameraCount + bandarLengehTraffic.cameraCount;
  const totalCorridors = bandarAbbasTraffic.corridorCount + bandarLengehTraffic.corridorCount;
  const totalCorridorLengthKm = Number(
    (bandarAbbasTraffic.totalLengthKm + bandarLengehTraffic.totalLengthKm).toFixed(1)
  );
  const totalBillArticles = bandarAbbasTraffic.articleCount + bandarLengehTraffic.articleCount;

  const poisCount = records.filter((r) => r.tableName === 'pois').length;
  const marketsCount = records.filter((r) => r.tableName === 'markets').length;
  const schoolsCount = records.filter((r) => r.tableName === 'schools').length;
  const enrichedCount = records.filter(
    (r) => r.status === 'enriched' || r.status === 'manual'
  ).length;
  const coveragePercent =
    records.length > 0 ? Math.round((enrichedCount / records.length) * 100) : 0;

  return {
    isLiveBackend: Boolean(status?.ok),
    checkedAt: status?.checkedAt ?? null,
    sqliteRows: status?.sqlite.totalRows ?? null,
    sqliteTables: status?.sqlite.tables.length ?? 0,
    sqliteIndexes: status?.sqlite.indexCount ?? 0,
    sqliteIntegrity: status?.sqlite.integrityCheck ?? null,
    sqliteSizeBytes: status?.sqlite.fileSizeBytes ?? null,
    postgresConnected: Boolean(status?.postgres.connected),
    postgresRows: status?.postgres.connected ? status.postgres.totalRows : null,
    postgresTables: status?.postgres.tables.length ?? 0,
    postgresBandarAbbasPois: status?.postgres.bandarAbbasPoiCount ?? 0,
    postgresBandarLengehPois: status?.postgres.bandarLengehPoiCount ?? 0,
    bandarAbbasDir,
    bandarAbbasTraffic,
    bandarLengehTraffic,
    provincialSpeedCameras,
    totalTrackedCameras,
    totalCorridors,
    totalCorridorLengthKm,
    totalBillArticles,
    totalBusinessesRegistry: BASE_HORMOZGAN_BUSINESSES.length,
    totalGeoRecords: records.length,
    poisCount,
    marketsCount,
    schoolsCount,
    coveragePercent,
    firestoreTrafficReports: firestoreCounts.publicTrafficReports,
    firestoreVoiceReports: firestoreCounts.publicVoiceReports,
  };
}
