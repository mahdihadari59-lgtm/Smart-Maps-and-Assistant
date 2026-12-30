/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BANDAR_ABBAS_DIRECTORY_ENTRIES,
  BANDAR_ABBAS_DIRECTORY_CATEGORY_META,
  BANDAR_ABBAS_SPECIALTIES,
  type BandarAbbasDirectoryCategory,
} from '../data/bandarAbbasDirectory.ts';
import {
  BANDAR_ABBAS_CENTER,
  BANDAR_ABBAS_CORRIDORS,
  BANDAR_ABBAS_TRAFFIC_BILL,
  BANDAR_ABBAS_CAMERAS,
  BANDAR_ABBAS_SEED_POIS,
} from '../data/bandarAbbasTrafficPlan.ts';
import { BASE_HORMOZGAN_BUSINESSES, filterBusinesses } from './businessGeoRegistry.ts';

test('BANDAR_ABBAS_DIRECTORY_ENTRIES covers all required county categories with valid unique data', () => {
  const requiredCategories: BandarAbbasDirectoryCategory[] = [
    'hospital',
    'clinic',
    'doctor',
    'medical_building',
    'pharmacy',
    'dental',
    'store',
    'bazaar',
    'hotel',
    'restaurant',
    'business',
  ];

  const seenIds = new Set<string>();
  const presentCategories = new Set<BandarAbbasDirectoryCategory>();

  for (const entry of BANDAR_ABBAS_DIRECTORY_ENTRIES) {
    assert.ok(entry.id.trim().length > 0, 'Entry ID must be non-empty');
    assert.ok(!seenIds.has(entry.id), `Duplicate Bandar Abbas directory ID: ${entry.id}`);
    seenIds.add(entry.id);

    assert.ok(entry.nameFa.trim().length > 0, `Empty name for ${entry.id}`);
    assert.equal(entry.city, 'بندرعباس', `Unexpected city for ${entry.id}: ${entry.city}`);
    assert.ok(entry.lat >= 26.8 && entry.lat <= 27.6, `Out-of-bounds lat for ${entry.id}: ${entry.lat}`);
    assert.ok(entry.lon >= 55.8 && entry.lon <= 56.8, `Out-of-bounds lon for ${entry.id}: ${entry.lon}`);
    assert.ok(BANDAR_ABBAS_DIRECTORY_CATEGORY_META[entry.category], `Missing category meta for ${entry.category}`);

    presentCategories.add(entry.category);
  }

  for (const cat of requiredCategories) {
    assert.ok(presentCategories.has(cat), `Missing required Bandar Abbas category: ${cat}`);
  }

  const doctors = BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'doctor');
  assert.ok(doctors.length >= 20, `Expected at least 20 specialist doctors, got ${doctors.length}`);
  assert.ok(BANDAR_ABBAS_SPECIALTIES.length >= 5, 'Expected multiple doctor specialties');
});

test('BANDAR_ABBAS traffic plan mirrors Bandar Lengeh structure with valid coordinates', () => {
  assert.ok(BANDAR_ABBAS_CENTER.lat >= 27.0 && BANDAR_ABBAS_CENTER.lat <= 27.4);
  assert.ok(BANDAR_ABBAS_CENTER.lon >= 56.0 && BANDAR_ABBAS_CENTER.lon <= 56.5);
  assert.ok(BANDAR_ABBAS_CORRIDORS.length >= 6);
  assert.ok(BANDAR_ABBAS_TRAFFIC_BILL.length >= 5);
  assert.ok(BANDAR_ABBAS_CAMERAS.length >= 6);
  assert.ok(BANDAR_ABBAS_SEED_POIS.length >= 6);

  const corridorIds = new Set(BANDAR_ABBAS_CORRIDORS.map((c) => c.id));
  assert.equal(corridorIds.size, BANDAR_ABBAS_CORRIDORS.length, 'Duplicate Bandar Abbas corridor IDs');

  const camIds = new Set(BANDAR_ABBAS_CAMERAS.map((c) => c.id));
  assert.equal(camIds.size, BANDAR_ABBAS_CAMERAS.length, 'Duplicate Bandar Abbas camera IDs');
});

test('BASE_HORMOZGAN_BUSINESSES has unique IDs and includes Bandar Abbas hospitals, doctors, pharmacies, stores, and hotels', () => {
  const seen = new Set<string>();
  for (const b of BASE_HORMOZGAN_BUSINESSES) {
    assert.ok(!seen.has(b.id), `Duplicate business ID in BASE_HORMOZGAN_BUSINESSES: ${b.id}`);
    seen.add(b.id);
  }

  assert.ok(filterBusinesses(BASE_HORMOZGAN_BUSINESSES, 'hospital', 'بندرعباس', '').length >= 5);
  assert.ok(filterBusinesses(BASE_HORMOZGAN_BUSINESSES, 'doctor', 'بندرعباس', '').length >= 20);
  assert.ok(filterBusinesses(BASE_HORMOZGAN_BUSINESSES, 'pharmacy', 'بندرعباس', '').length >= 2);
  assert.ok(filterBusinesses(BASE_HORMOZGAN_BUSINESSES, 'hotel', 'بندرعباس', '').length >= 5);
  assert.ok(filterBusinesses(BASE_HORMOZGAN_BUSINESSES, 'market', 'بندرعباس', '').length >= 10);
  assert.ok(filterBusinesses(BASE_HORMOZGAN_BUSINESSES, 'restaurant', 'بندرعباس', '').length >= 5);
  assert.ok(filterBusinesses(BASE_HORMOZGAN_BUSINESSES, 'service', 'بندرعباس', '').length >= 4);
});
