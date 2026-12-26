/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { HORMOZGAN_ISLANDS_CAPACITY } from '../data/hormozganIslandsCapacity.ts';
import {
  HORMOZGAN_STAYS_CATALOG,
  WESTERN_AND_KISH_GUIDES,
} from '../data/hormozganWestAndStays.ts';

test('HORMOZGAN_ISLANDS_CAPACITY covers Qeshm, Kish, Larak, and Lavan with valid bounds and scores', () => {
  const ids = HORMOZGAN_ISLANDS_CAPACITY.map((i) => i.id).sort();
  assert.deepEqual(ids, ['kish', 'larak', 'lavan', 'qeshm']);
  for (const island of HORMOZGAN_ISLANDS_CAPACITY) {
    assert.ok(island.lat >= 25.0 && island.lat <= 28.6);
    assert.ok(island.lon >= 52.5 && island.lon <= 59.5);
    assert.ok(island.tourismScore >= 0 && island.tourismScore <= 100);
    assert.ok(island.ecoScore >= 0 && island.ecoScore <= 100);
    assert.ok(island.infrastructureScore >= 0 && island.infrastructureScore <= 100);
    assert.ok(island.marineTourismFa.length >= 2);
    assert.ok(island.heritageAndNatureFa.length >= 2);
  }
});

test('WESTERN_AND_KISH_GUIDES and HORMOZGAN_STAYS_CATALOG cover Bandar Lengeh, Kong, Bastak, Jenah, and Kish', () => {
  const guideCities = new Set(WESTERN_AND_KISH_GUIDES.map((g) => g.cityFa));
  for (const city of ['بندرلنگه', 'بندر کنگ', 'بستک', 'جناح', 'جزیره کیش']) {
    assert.ok(guideCities.has(city), `Missing guide for ${city}`);
    assert.ok(
      HORMOZGAN_STAYS_CATALOG.some((stay) => stay.cityFa === city),
      `Missing stay property for ${city}`
    );
  }
});
