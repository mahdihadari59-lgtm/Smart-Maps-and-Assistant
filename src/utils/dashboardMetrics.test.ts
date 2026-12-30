/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardMetrics,
  buildStaticBandarAbbasDirectorySummary,
  type DatabaseStatusSnapshot,
} from './dashboardMetrics.ts';
import type { GeoRecord } from '../types/geo.ts';

const SAMPLE_RECORDS: GeoRecord[] = [
  {
    id: 1,
    sourceId: 'src-p1',
    tableName: 'pois',
    name: 'پارک ساحلی',
    address: 'بلوار ساحلی بندرعباس',
    city: 'بندرعباس',
    lat: 27.18,
    lon: 56.27,
    status: 'enriched',
    description: 'ساحلی',
    mapsUri: 'https://maps.google.com/?q=27.18,56.27',
  },
  {
    id: 2,
    sourceId: 'src-m1',
    tableName: 'markets',
    name: 'بازار اوزی‌ها',
    address: 'مرکز شهر بندرعباس',
    city: 'بندرعباس',
    lat: 27.186,
    lon: 56.271,
    status: 'manual',
    description: 'بازار سنتی',
    mapsUri: 'https://maps.google.com/?q=27.186,56.271',
  },
  {
    id: 3,
    sourceId: 'src-s1',
    tableName: 'schools',
    name: 'مدرسه بدون نام',
    address: 'بندر لنگه',
    city: 'بندر لنگه',
    lat: 26.557,
    lon: 54.88,
    status: 'unnamed',
    description: 'مدرسه',
    mapsUri: 'https://maps.google.com/?q=26.557,54.88',
  },
];

test('computeDashboardMetrics falls back to accurate static registries when backend status is null', () => {
  const staticDir = buildStaticBandarAbbasDirectorySummary();
  const metrics = computeDashboardMetrics(
    null,
    { publicTrafficReports: null, publicVoiceReports: null },
    SAMPLE_RECORDS
  );

  assert.equal(metrics.isLiveBackend, false);
  assert.equal(metrics.sqliteRows, null);
  assert.equal(metrics.bandarAbbasDir.totalEntries, staticDir.totalEntries);
  assert.ok(metrics.bandarAbbasDir.hospitalsCount >= 5);
  assert.ok(metrics.bandarAbbasDir.doctorsCount >= 20);
  assert.ok(metrics.totalBusinessesRegistry >= 90);
  assert.ok(metrics.totalTrackedCameras >= 30);
  assert.ok(metrics.totalCorridors >= 14);
  assert.equal(metrics.poisCount, 1);
  assert.equal(metrics.marketsCount, 1);
  assert.equal(metrics.schoolsCount, 1);
  assert.equal(metrics.coveragePercent, 67);
});

test('computeDashboardMetrics prioritizes live SQLite, PostgreSQL, and Firestore counts when available', () => {
  const mockStatus: DatabaseStatusSnapshot = {
    ok: true,
    checkedAt: '2026-12-30T21:00:00.000Z',
    sqlite: {
      engine: 'node:sqlite',
      file: 'hormozgan_offline_rag.db',
      fileSizeBytes: 512000,
      journalMode: 'wal',
      integrityCheck: 'ok',
      lastOptimizedAt: '2026-12-30T21:00:00.000Z',
      indexCount: 15,
      tables: [{ name: 'bandar_abbas_directory', titleFa: 'بانک بندرعباس', rowCount: 78, indexed: true }],
      totalRows: 1081,
    },
    postgres: {
      connected: true,
      engine: 'PostgreSQL',
      tables: [{ name: 'geo_records', titleFa: 'مکان‌ها', rowCount: 25 }],
      totalRows: 25,
      indexCount: 4,
      bandarLengehPoiCount: 8,
      bandarAbbasPoiCount: 8,
      lastError: null,
    },
    bandarLengehSummary: {
      corridorCount: 8,
      articleCount: 8,
      cameraCount: 5,
      totalLengthKm: 116.9,
      restrictedCount: 3,
      lastUpdatedAt: '2026-12-30T21:00:00.000Z',
    },
    bandarAbbasSummary: {
      corridorCount: 8,
      articleCount: 6,
      cameraCount: 8,
      totalLengthKm: 67.8,
      restrictedCount: 5,
      lastUpdatedAt: '2026-12-30T21:00:00.000Z',
    },
    bandarAbbasDirectorySummary: {
      totalEntries: 78,
      hospitalsCount: 6,
      clinicsCount: 5,
      doctorsCount: 29,
      pharmaciesCount: 2,
      dentalCount: 1,
      medicalBuildingsCount: 6,
      storesCount: 6,
      bazaarsCount: 7,
      hotelsCount: 6,
      restaurantsCount: 6,
      businessesCount: 4,
      lastUpdatedAt: '2026-12-30T21:00:00.000Z',
    },
  };

  const metrics = computeDashboardMetrics(
    mockStatus,
    { publicTrafficReports: 12, publicVoiceReports: 4 },
    SAMPLE_RECORDS
  );

  assert.equal(metrics.isLiveBackend, true);
  assert.equal(metrics.sqliteRows, 1081);
  assert.equal(metrics.sqliteIndexes, 15);
  assert.equal(metrics.postgresConnected, true);
  assert.equal(metrics.postgresRows, 25);
  assert.equal(metrics.firestoreTrafficReports, 12);
  assert.equal(metrics.firestoreVoiceReports, 4);
  assert.equal(metrics.totalCorridors, 16);
  assert.equal(metrics.totalCorridorLengthKm, 184.7);
  assert.equal(metrics.totalBillArticles, 14);
  assert.equal(metrics.bandarAbbasDir.totalEntries, 78);
});
