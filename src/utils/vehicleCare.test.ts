/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { VEHICLE_FAULT_DIAGNOSTICS } from '../data/vehicleCareData.ts';
import {
  evaluatePartStatus,
  filterDiagnostics,
  getCurrentYearMonthKey,
} from './vehicleCare.ts';

test('evaluatePartStatus classifies ok, due_soon, and overdue parts accurately', () => {
  const ok = evaluatePartStatus({ lastReplacedKm: 50000, intervalKm: 10000 }, 55000);
  assert.equal(ok.status, 'ok');
  assert.equal(ok.remainingKm, 5000);
  assert.equal(ok.usagePct, 50);

  const dueSoon = evaluatePartStatus({ lastReplacedKm: 50000, intervalKm: 10000 }, 58500);
  assert.equal(dueSoon.status, 'due_soon');
  assert.equal(dueSoon.remainingKm, 1500);

  const overdue = evaluatePartStatus({ lastReplacedKm: 50000, intervalKm: 5000 }, 56200);
  assert.equal(overdue.status, 'overdue');
  assert.equal(overdue.remainingKm, -1200);
  assert.equal(overdue.usagePct, 100);
});

test('filterDiagnostics filters by category and Persian keyword', () => {
  const cooling = filterDiagnostics(VEHICLE_FAULT_DIAGNOSTICS, 'cooling', '');
  assert.equal(cooling.length, 1);
  assert.equal(cooling[0].id, 'diag-overheat');

  const search = filterDiagnostics(VEHICLE_FAULT_DIAGNOSTICS, 'all', 'لنت');
  assert.equal(search.length, 1);
  assert.equal(search[0].id, 'diag-brake-squeal');
});

test('getCurrentYearMonthKey formats YYYY-MM cleanly', () => {
  assert.equal(getCurrentYearMonthKey(new Date('2026-03-09T12:00:00Z')), '2026-03');
});
