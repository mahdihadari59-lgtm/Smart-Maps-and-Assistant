/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_HORMOZGAN_BUSINESSES,
  buildBusinessesCsv,
  filterBusinesses,
  mergeAllBusinesses,
} from './businessGeoRegistry.ts';

test('BASE_HORMOZGAN_BUSINESSES includes Kish hotels and Western eco-lodges with valid coords', () => {
  assert.ok(BASE_HORMOZGAN_BUSINESSES.some((b) => b.city === 'جزیره کیش' && b.category === 'hotel'));
  assert.ok(BASE_HORMOZGAN_BUSINESSES.some((b) => b.city === 'بندر کنگ' && b.category === 'ecolodge'));
  assert.ok(BASE_HORMOZGAN_BUSINESSES.some((b) => b.city === 'بستک' && b.category === 'ecolodge'));
  assert.ok(BASE_HORMOZGAN_BUSINESSES.some((b) => b.city === 'جناح' && b.category === 'ecolodge'));
  for (const b of BASE_HORMOZGAN_BUSINESSES) {
    assert.ok(b.lat >= 25 && b.lat <= 28.6);
    assert.ok(b.lon >= 52.5 && b.lon <= 59.5);
  }
});

test('filterBusinesses filters by category, city, and Persian keyword', () => {
  const kishHotels = filterBusinesses(BASE_HORMOZGAN_BUSINESSES, 'hotel', 'جزیره کیش', '');
  assert.ok(kishHotels.length >= 3);
  const kongEco = filterBusinesses(BASE_HORMOZGAN_BUSINESSES, 'ecolodge', 'all', 'لنج');
  assert.equal(kongEco.length, 1);
  assert.equal(kongEco[0].city, 'بندر کنگ');
});

test('mergeAllBusinesses and buildBusinessesCsv work cleanly', () => {
  const merged = mergeAllBusinesses([
    {
      id: 'usr-1',
      name: '=Test Café',
      category: 'cafe',
      categoryLabelFa: 'کافه و کافی‌شاپ',
      city: 'جناح',
      description: 'کافه جدید',
      lat: 27.028,
      lon: 54.274,
      source: 'user',
    },
  ]);
  assert.equal(merged.length, BASE_HORMOZGAN_BUSINESSES.length + 1);
  const csv = buildBusinessesCsv(merged);
  assert.ok(csv.startsWith('\uFEFFid,name,'));
  assert.ok(csv.includes('"\'=Test Café"'));
});
