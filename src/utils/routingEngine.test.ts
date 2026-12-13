import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOptimalRoute,
  estimateLegMinutes,
  haversineDistanceKm,
  retrieveRelevantStops,
} from './routingEngine.ts';
import type { GeoRecord } from '../types/geo.ts';

const SAMPLE_RECORDS: GeoRecord[] = [
  {
    id: 1,
    sourceId: 'POI-101',
    tableName: 'pois',
    name: 'معبد هندوها',
    address: 'بندرعباس',
    description: 'بنای تاریخی',
    lat: 27.1879,
    lon: 56.2764,
    city: 'بندرعباس',
    status: 'enriched',
    mapsUri: '',
  },
  {
    id: 2,
    sourceId: 'MKT-201',
    tableName: 'markets',
    name: 'بازار سنتی اوزی‌ها',
    address: 'بندرعباس',
    description: 'بازار ادویه و صنایع دستی',
    lat: 27.1856,
    lon: 56.2715,
    city: 'بندرعباس',
    status: 'enriched',
    mapsUri: '',
  },
  {
    id: 3,
    sourceId: 'MKT-202',
    tableName: 'markets',
    name: 'بازار میناب',
    address: 'میناب',
    description: 'بازار پنجشنبه میناب',
    lat: 27.1292,
    lon: 57.0844,
    city: 'میناب',
    status: 'enriched',
    mapsUri: '',
  },
  {
    id: 4,
    sourceId: 'SCH-301',
    tableName: 'schools',
    name: 'دبیرستان ابن سینا',
    address: 'بندرعباس',
    description: 'مرکز آموزشی',
    lat: 27.1912,
    lon: 56.2801,
    city: 'بندرعباس',
    status: 'enriched',
    mapsUri: '',
  },
];

test('haversineDistanceKm computes realistic Hormozgan distances', () => {
  const same = haversineDistanceKm(27.1832, 56.2666, 27.1832, 56.2666);
  assert.equal(same, 0);

  // Bandar Abbas to Minab (~81 km straight line)
  const baToMinab = haversineDistanceKm(27.1832, 56.2666, 27.1311, 57.0872);
  assert.ok(baToMinab > 75 && baToMinab < 90);
});

test('estimateLegMinutes scales urban vs inter-city legs sensibly', () => {
  assert.equal(estimateLegMinutes(0), 0);
  assert.ok(estimateLegMinutes(5) >= 5);
  assert.ok(estimateLegMinutes(62) === 60);
});

test('retrieveRelevantStops filters by table and boosts keyword matches', () => {
  const marketsOnly = retrieveRelevantStops(SAMPLE_RECORDS, {
    originLat: 27.1832,
    originLon: 56.2666,
    tableFilter: 'markets',
    maxStops: 5,
  });
  assert.equal(marketsOnly.length, 2);
  assert.ok(marketsOnly.every((r) => r.tableName === 'markets'));

  const minabQuery = retrieveRelevantStops(SAMPLE_RECORDS, {
    originLat: 27.1832,
    originLon: 56.2666,
    queryText: 'میناب ادویه',
    maxStops: 2,
  });
  assert.equal(minabQuery.length, 2);
  assert.ok(minabQuery.some((r) => r.sourceId === 'MKT-202'));
});

test('computeOptimalRoute orders stops nearest-first and produces valid polyline', () => {
  const plan = computeOptimalRoute(27.1832, 56.2666, [
    SAMPLE_RECORDS[2], // Minab (far)
    SAMPLE_RECORDS[1], // Bazaar (very close)
    SAMPLE_RECORDS[0], // Temple (close)
  ]);

  assert.equal(plan.stops.length, 3);
  assert.equal(plan.polyline.length, 4);
  // Nearest stop must come before distant Minab
  assert.notEqual(plan.stops[0].record.sourceId, 'MKT-202');
  assert.equal(plan.stops[2].record.sourceId, 'MKT-202');
  assert.ok(plan.totalDistanceKm > 75);
  assert.ok(plan.totalDurationMin > 70);
});
