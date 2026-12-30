/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { compareHormozganPorts, DEFAULT_BROKER_PRESETS } from './portQuoteStorage.ts';

test('compareHormozganPorts compares Shahid Rajaee and Shahid Bahonar accurately with rail discount', () => {
  const summary = compareHormozganPorts({
    operation: 'import',
    containerType: '40ft_dry',
    quantity: 1,
    storageDays: 8,
    tariffGroupId: 'industrial_raw',
    declaredValueUsd: 20000,
    usdToTomanRate: 70000,
    useRailConnection: true,
  });

  assert.equal(summary.rajaee.portCode, 'BND-SRPC');
  assert.equal(summary.bahonar.portCode, 'BND-SBPC');
  assert.ok(summary.rajaee.railDiscountToman > 0);
  assert.equal(summary.bahonar.railDiscountToman, 0);
  assert.ok(summary.savingsToman >= 0);
  assert.ok(summary.differencePercent >= 0);
  assert.ok(DEFAULT_BROKER_PRESETS.length >= 4);
});
