/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLiveTrafficCsv,
  computeHighwayLiveStatuses,
  computeTrafficMonitorSummary,
  filterHighwaysBySector,
  sanitizeTrafficCsvCell,
} from './highwayTrafficMonitor.ts';
import type { TrafficReport } from '../types/trafficReport.ts';

const SAMPLE_REPORTS: TrafficReport[] = [
  {
    id: 'r1',
    type: 'accident',
    severity: 'critical',
    title: '=تصادف زنجیره‌ای',
    description: 'مسدودی یک لاین',
    city: 'بندرعباس - میناب',
    lat: 27.15,
    lon: 56.7,
    reporterId: 'u1',
    reporterName: 'علی',
    status: 'active',
    visibility: 'public',
    confirmations: 4,
    createdAtMs: 1700000000000,
    updatedAtMs: 1700000060000,
  },
  {
    id: 'r2',
    type: 'hazard',
    severity: 'medium',
    title: 'مه ساحلی',
    description: 'کاهش دید افقی',
    city: 'بندرلنگه - چارک - مقام',
    lat: 26.6245,
    lon: 54.512,
    reporterId: 'u2',
    reporterName: 'مهدی',
    status: 'active',
    visibility: 'public',
    confirmations: 2,
    createdAtMs: 1700000100000,
    updatedAtMs: 1700000100000,
  },
];

test('computeHighwayLiveStatuses aggregates worst severity, counts, and confirmations per corridor', () => {
  const statuses = computeHighwayLiveStatuses(SAMPLE_REPORTS);
  const minab = statuses.find((s) => s.highway.id === 'hw-bnd-minab');
  const charak = statuses.find((s) => s.highway.id === 'hw-lengeh-charak-maqam');
  const hajiabad = statuses.find((s) => s.highway.id === 'hw-bnd-hajiabad');

  assert.ok(minab);
  assert.equal(minab.level, 'critical');
  assert.equal(minab.count, 1);
  assert.equal(minab.urgentCount, 1);
  assert.equal(minab.totalConfirmations, 4);

  assert.ok(charak);
  assert.equal(charak.level, 'medium');
  assert.equal(charak.count, 1);
  assert.equal(charak.urgentCount, 0);

  assert.ok(hajiabad);
  assert.equal(hajiabad.level, 'smooth');
  assert.equal(hajiabad.statusLabelFa, 'روان');
});

test('filterHighwaysBySector and computeTrafficMonitorSummary calculate KPIs accurately', () => {
  const statuses = computeHighwayLiveStatuses(SAMPLE_REPORTS);
  const westOnly = filterHighwaysBySector(statuses, 'west');
  assert.ok(westOnly.length >= 4);
  assert.ok(westOnly.every((s) => s.highway.sector === 'west'));

  const summary = computeTrafficMonitorSummary(statuses, SAMPLE_REPORTS);
  assert.equal(summary.totalActiveReports, 2);
  assert.equal(summary.urgentReports, 1);
  assert.equal(summary.alertHighways, 2);
  assert.equal(summary.totalConfirmations, 6);
  assert.equal(summary.lastUpdatedMs, 1700000100000);
});

test('sanitizeTrafficCsvCell and buildLiveTrafficCsv neutralize spreadsheet formulas with UTF-8 BOM', () => {
  assert.equal(sanitizeTrafficCsvCell('=SUM(A1:A2)'), '"\'=SUM(A1:A2)"');
  assert.equal(sanitizeTrafficCsvCell('+123'), '"\'+123"');
  const statuses = computeHighwayLiveStatuses(SAMPLE_REPORTS);
  const csv = buildLiveTrafficCsv(statuses, SAMPLE_REPORTS);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"\'=تصادف زنجیره‌ای"'));
  assert.ok(csv.includes('بندرعباس - میناب'));
});
