/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import type { VoiceReport } from '../types/voiceReport.ts';
import {
  buildVoiceReportsCsv,
  buildVoiceReportsJson,
  computeVoiceModuleMetrics,
  filterVoiceReports,
  formatBytesKb,
  formatDurationCompact,
  sanitizeCsvCell,
  stripDataUrlPrefix,
} from './voiceReportDataModule.ts';

const SAMPLE_REPORTS: VoiceReport[] = [
  {
    id: 'vce_1',
    type: 'accident',
    severity: 'critical',
    title: 'برخورد دو خودرو در محور سیرجان',
    transcript: 'لاین کندرو مسدود شده و آمبولانس در راه است',
    city: 'بندرعباس - سیرجان',
    lat: 27.785,
    lon: 56.085,
    durationSec: 18,
    mimeType: 'audio/webm',
    audioSizeBytes: 54000,
    reporterId: 'u1',
    reporterName: 'راننده ۱',
    status: 'active',
    visibility: 'public',
    confirmations: 4,
    createdAtMs: 1735000000000,
    updatedAtMs: 1735000000000,
  },
  {
    id: 'vce_2',
    type: 'congestion',
    severity: 'medium',
    title: 'تراکم در مسیر درگهان',
    transcript: '',
    city: 'قشم - درگهان - لافت',
    lat: 26.9581,
    lon: 55.961,
    durationSec: 12,
    mimeType: 'audio/webm',
    audioSizeBytes: 36000,
    reporterId: 'u2',
    reporterName: 'راننده ۲',
    status: 'active',
    visibility: 'public',
    confirmations: 2,
    createdAtMs: 1735000060000,
    updatedAtMs: 1735000060000,
  },
  {
    id: 'vce_3',
    type: 'road_closure',
    severity: 'high',
    title: '=SUM(A1:A5) مسدودی مسیر',
    transcript: 'بسته شدن موقت به علت آبگرفتگی',
    city: 'بندرعباس - سیرجان',
    lat: 27.75,
    lon: 56.1,
    durationSec: 25,
    mimeType: 'audio/ogg',
    audioSizeBytes: 72000,
    reporterId: 'u3',
    reporterName: 'راننده ۳',
    status: 'active',
    visibility: 'public',
    confirmations: 5,
    createdAtMs: 1735000120000,
    updatedAtMs: 1735000120000,
  },
];

test('formatDurationCompact and formatBytesKb format values cleanly', () => {
  assert.equal(formatDurationCompact(0), '0:00');
  assert.equal(formatDurationCompact(9), '0:09');
  assert.equal(formatDurationCompact(75), '1:15');
  assert.equal(formatBytesKb(512), '512 B');
  assert.equal(formatBytesKb(2048), '2.0 KB');
});

test('stripDataUrlPrefix strips codec parameters and whitespace', () => {
  const result = stripDataUrlPrefix('data:audio/webm;codecs=opus;base64,QUJD RA==');
  assert.equal(result.mimeType, 'audio/webm');
  assert.equal(result.base64, 'QUJDRA==');
});

test('filterVoiceReports filters by category, highway, and search query', () => {
  const urgent = filterVoiceReports(SAMPLE_REPORTS, {
    category: 'urgent',
    highway: 'all',
    search: '',
  });
  assert.deepEqual(
    urgent.map((r) => r.id),
    ['vce_1']
  );

  const byHighway = filterVoiceReports(SAMPLE_REPORTS, {
    category: 'all',
    highway: 'بندرعباس - سیرجان',
    search: 'آبگرفتگی',
  });
  assert.deepEqual(
    byHighway.map((r) => r.id),
    ['vce_3']
  );
});

test('computeVoiceModuleMetrics aggregates KPIs accurately', () => {
  const metrics = computeVoiceModuleMetrics(SAMPLE_REPORTS);
  assert.equal(metrics.totalActive, 3);
  assert.equal(metrics.urgentCount, 2); // accident + road_closure
  assert.equal(metrics.totalDurationSec, 55);
  assert.equal(metrics.totalSizeBytes, 162000);
  assert.equal(metrics.totalConfirmations, 11);
  assert.equal(metrics.withTranscriptCount, 2);
  assert.equal(metrics.topHighway?.name, 'بندرعباس - سیرجان');
  assert.equal(metrics.topHighway?.count, 2);
});

test('sanitizeCsvCell and buildVoiceReportsCsv neutralize spreadsheet formulas', () => {
  assert.equal(sanitizeCsvCell('=cmd|"/C calc"!A0'), '"\'=cmd|""/C calc""!A0"');
  assert.equal(sanitizeCsvCell('+123'), '"\'+123"');
  assert.equal(sanitizeCsvCell('متن\nدوخطی'), '"متن دوخطی"');

  const csv = buildVoiceReportsCsv(SAMPLE_REPORTS);
  assert.ok(csv.startsWith('\uFEFFid,type,'));
  assert.ok(csv.includes('"\'=SUM(A1:A5) مسدودی مسیر"'));
});

test('buildVoiceReportsJson produces valid structured JSON', () => {
  const parsed = JSON.parse(buildVoiceReportsJson(SAMPLE_REPORTS)) as {
    module: string;
    count: number;
    records: Array<{ id: string; typeFa: string }>;
  };
  assert.equal(parsed.module, 'HORMOZGAN_ROAD_VOICE_REPORTS');
  assert.equal(parsed.count, 3);
  assert.equal(parsed.records[0].id, 'vce_1');
  assert.equal(parsed.records[0].typeFa, 'تصادف جاده‌ای');
});
