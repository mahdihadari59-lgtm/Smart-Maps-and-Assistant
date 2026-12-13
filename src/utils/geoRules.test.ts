import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDatasetMetrics,
  formatRecordsToCsv,
  isUnnamedRecord,
  parseGroundedReverseGeocode,
  projectHormozgan,
  validateCoordinates,
} from './geoRules.ts';
import type { GeoRecord } from '../types/geo.ts';

test('isUnnamedRecord detects empty, null, and Persian unnamed placeholders', () => {
  assert.equal(isUnnamedRecord(null), true);
  assert.equal(isUnnamedRecord(undefined), true);
  assert.equal(isUnnamedRecord(''), true);
  assert.equal(isUnnamedRecord('   '), true);
  assert.equal(isUnnamedRecord('بدون نام'), true);
  assert.equal(isUnnamedRecord('بازار سنتی اوزی‌ها'), false);
});

test('validateCoordinates rejects zero and out-of-range coordinates and detects Hormozgan bounds', () => {
  assert.equal(validateCoordinates(0, 56.2).valid, false);
  assert.equal(validateCoordinates(27.18, 0).valid, false);
  assert.equal(validateCoordinates(95, 56.2).valid, false);
  assert.equal(validateCoordinates(Number.NaN, 56.2).valid, false);

  const bandarAbbas = validateCoordinates(27.1832, 56.2666);
  assert.equal(bandarAbbas.valid, true);
  assert.equal(bandarAbbas.inHormozgan, true);

  const tehran = validateCoordinates(35.6892, 51.389);
  assert.equal(tehran.valid, true);
  assert.equal(tehran.inHormozgan, false);
});

test('projectHormozgan maps bounds cleanly within viewport dimensions', () => {
  const topLeft = projectHormozgan(28.6, 52.5, 800, 400);
  assert.equal(topLeft.x, 0);
  assert.equal(topLeft.y, 0);

  const bottomRight = projectHormozgan(25.0, 59.5, 800, 400);
  assert.equal(bottomRight.x, 800);
  assert.equal(bottomRight.y, 400);

  const center = projectHormozgan(27.1832, 56.2666, 800, 400);
  assert.ok(center.x > 300 && center.x < 600);
  assert.ok(center.y > 100 && center.y < 300);
});

test('computeDatasetMetrics computes per-table and overall coverage accurately', () => {
  const sample: GeoRecord[] = [
    {
      id: 1,
      sourceId: 'P1',
      tableName: 'pois',
      name: 'بدون نام',
      address: '',
      description: '',
      lat: 27.18,
      lon: 56.26,
      city: 'بندرعباس',
      status: 'unnamed',
      mapsUri: '',
    },
    {
      id: 2,
      sourceId: 'M1',
      tableName: 'markets',
      name: 'بازار قدیم',
      address: 'قشم',
      description: 'desc',
      lat: 26.95,
      lon: 56.27,
      city: 'قشم',
      status: 'enriched',
      mapsUri: '',
    },
    {
      id: 3,
      sourceId: 'S1',
      tableName: 'schools',
      name: 'مدرسه ماندگار',
      address: 'بندرعباس',
      description: 'desc',
      lat: 27.19,
      lon: 56.28,
      city: 'بندرعباس',
      status: 'enriched',
      mapsUri: '',
    },
  ];

  const metrics = computeDatasetMetrics(sample);
  assert.equal(metrics.total, 3);
  assert.equal(metrics.unnamed, 1);
  assert.equal(metrics.enriched, 2);
  assert.equal(metrics.coveragePercent, 67);
  assert.equal(metrics.byTable.pois.unnamed, 1);
  assert.equal(metrics.byTable.markets.enriched, 1);
  assert.equal(metrics.byTable.schools.enriched, 1);
});

test('parseGroundedReverseGeocode extracts structured Persian fields cleanly', () => {
  const raw = `**نام مکان:** مسجد جامع بندرعباس
**آدرس:** استان هرمزگان، بندرعباس، بلوار ساحلی
**توضیحات:** بنای مذهبی و تاریخی در بافت ساحلی`;

  const parsed = parseGroundedReverseGeocode(raw);
  assert.equal(parsed.name, 'مسجد جامع بندرعباس');
  assert.equal(parsed.address, 'استان هرمزگان، بندرعباس، بلوار ساحلی');
  assert.ok(parsed.description.includes('تکمیل شده از گوگل مپ'));
  assert.ok(parsed.description.includes('بنای مذهبی'));
});

test('formatRecordsToCsv produces valid escaped CSV rows', () => {
  const sample: GeoRecord[] = [
    {
      id: 10,
      sourceId: 'MKT-201',
      tableName: 'markets',
      name: 'بازار, سنتی',
      address: 'بندرعباس',
      description: '',
      lat: 27.1856,
      lon: 56.2715,
      city: 'بندرعباس',
      status: 'enriched',
      mapsUri: 'https://maps.google.com/?cid=1',
    },
  ];

  const csv = formatRecordsToCsv(sample);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes('"بازار, سنتی"'));
  assert.ok(lines[1].includes('27.185600'));
});
