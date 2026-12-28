/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BANDAR_ABBAS_NODES,
  BANDAR_ABBAS_ROAD_EDGES,
} from '../data/bandarAbbasStreets.ts';
import {
  computeCityRoute,
  evaluateCruiseControl,
  projectBandarAbbas,
  snapToNearestCityNode,
} from './bandarAbbasRouting.ts';

test('Bandar Abbas street graph is well-connected with valid node references', () => {
  const nodeIds = new Set(BANDAR_ABBAS_NODES.map((n) => n.id));
  for (const edge of BANDAR_ABBAS_ROAD_EDGES) {
    assert.ok(nodeIds.has(edge.from), `Missing origin node ${edge.from}`);
    assert.ok(nodeIds.has(edge.to), `Missing dest node ${edge.to}`);
    assert.ok(edge.speedLimitKmh >= 30 && edge.speedLimitKmh <= 80);
  }
  const route = computeCityRoute('payambar-azam', 'ghadir-park', 'fastest', 'evening');
  assert.ok(route && route.segments.length >= 2);
  assert.ok(route.totalDistanceKm > 5);
  assert.ok(route.totalDurationMin >= 5);
});

test('avoid_alleys mode avoids narrow alley segments when boulevard path exists', () => {
  const route = computeCityRoute('resalat', 'damahi', 'avoid_alleys', 'morning');
  assert.ok(route);
  assert.ok(route.segments.length >= 1);
  const hasAlley = route.segments.some((s) => s.edge.roadClass === 'alley');
  assert.equal(hasAlley, false);
});

test('snapToNearestCityNode and projectBandarAbbas stay accurately bounded', () => {
  const snapped = snapToNearestCityNode(27.1812, 56.2693);
  assert.equal(snapped.node.id, 'saheli-haqqani');
  const p = projectBandarAbbas(27.185, 56.28, 900, 480);
  assert.ok(p.x >= 40 && p.x <= 860);
  assert.ok(p.y >= 30 && p.y <= 450);
});

test('evaluateCruiseControl catches overspeed, cruise drift, and alley cautions', () => {
  const overLimit = evaluateCruiseControl({
    currentSpeedKmh: 45,
    cruiseEnabled: true,
    cruiseTargetKmh: 30,
    roadLimitKmh: 30,
    roadClass: 'alley',
    roadNameFa: 'کوچه مخابرات',
  });
  assert.equal(overLimit.status, 'over_limit');
  assert.equal(overLimit.isUrgent, true);
  assert.ok(overLimit.alleyWarningFa);
  assert.ok(overLimit.spokenText?.includes('کوچه مخابرات'));

  const onTarget = evaluateCruiseControl({
    currentSpeedKmh: 60,
    cruiseEnabled: true,
    cruiseTargetKmh: 60,
    roadLimitKmh: 60,
    roadClass: 'boulevard',
    roadNameFa: 'بلوار ساحلی',
  });
  assert.equal(onTarget.status, 'on_target');
  assert.equal(onTarget.isUrgent, false);
  assert.equal(onTarget.alleyWarningFa, null);
});
