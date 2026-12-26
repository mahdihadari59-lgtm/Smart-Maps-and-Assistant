/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { HORMOZGAN_TOLL_CORRIDORS } from '../data/hormozganTolls.ts';
import {
  buildTollsCsv,
  calculateElectronicToll,
  computeSingleCorridorFeeToman,
  roundToNearest500,
} from './tollCalculator.ts';

test('roundToNearest500 rounds amounts cleanly', () => {
  assert.equal(roundToNearest500(0), 0);
  assert.equal(roundToNearest500(35200), 35000);
  assert.equal(roundToNearest500(35300), 35500);
});

test('computeSingleCorridorFeeToman scales fees by vehicle class multiplier', () => {
  const sirjan = HORMOZGAN_TOLL_CORRIDORS[0]; // base 35,000
  assert.equal(computeSingleCorridorFeeToman(sirjan, 'sedan'), 35000);
  assert.equal(computeSingleCorridorFeeToman(sirjan, 'pickup_van'), 52500);
  assert.equal(computeSingleCorridorFeeToman(sirjan, 'heavy_trailer'), 136500);
});

test('calculateElectronicToll applies round-trip multiplier and ETC tag discount', () => {
  const subset = HORMOZGAN_TOLL_CORRIDORS.slice(0, 2); // 35,000 + 18,000 = 53,000
  const oneWay = calculateElectronicToll({
    corridors: subset,
    vehicleClass: 'sedan',
    roundTrip: false,
    hasElectronicTag: false,
  });
  assert.equal(oneWay.totalToman, 53000);
  assert.equal(oneWay.tagDiscountToman, 0);

  const roundTripTag = calculateElectronicToll({
    corridors: subset,
    vehicleClass: 'sedan',
    roundTrip: true,
    hasElectronicTag: true,
  });
  assert.equal(roundTripTag.subtotalToman, 106000);
  assert.equal(roundTripTag.tagDiscountToman, 5500);
  assert.equal(roundTripTag.totalToman, 100500);
  assert.equal(roundTripTag.totalDistanceKm, (285 + 28) * 2);
});

test('buildTollsCsv outputs UTF-8 BOM CSV with all corridors', () => {
  const csv = buildTollsCsv(HORMOZGAN_TOLL_CORRIDORS, 'sedan');
  assert.ok(csv.startsWith('\uFEFFcode,name_fa,'));
  assert.ok(csv.includes('HZ-ETC-01'));
});
