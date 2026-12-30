/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendRealGpsPointToTrip,
  buildTripGpx,
  buildTripsCsv,
  detectOffRoute,
  distanceToSegmentMeters,
  finalizeTrip,
  startTripDraft,
} from './tripRecorder.ts';

test('tripRecorder accumulates genuine GPS distance, filters jitter, and calculates fuel/speed metrics', () => {
  const start = startTripDraft('=TestTrip', 8.0, 1000);
  const p1 = appendRealGpsPointToTrip(start, {
    lat: 27.1832,
    lon: 56.2666,
    timestampMs: 1000,
    speedKmh: 0,
    accuracyM: 6,
  });
  assert.equal(p1.accepted, true);

  // Jitter (< noise floor) should be rejected
  const jitter = appendRealGpsPointToTrip(p1.draft, {
    lat: 27.18321,
    lon: 56.26661,
    timestampMs: 5000,
    speedKmh: 0,
    accuracyM: 12,
  });
  assert.equal(jitter.accepted, false);

  // Genuine move ~1.11km north over 90s -> ~44 km/h
  const p2 = appendRealGpsPointToTrip(p1.draft, {
    lat: 27.1932,
    lon: 56.2666,
    timestampMs: 91000,
    speedKmh: 52,
    accuracyM: 6,
  });
  assert.equal(p2.accepted, true);

  // Teleport jump should be rejected
  const spike = appendRealGpsPointToTrip(p2.draft, {
    lat: 27.5,
    lon: 56.8,
    timestampMs: 95000,
    speedKmh: 100,
    accuracyM: 6,
  });
  assert.equal(spike.accepted, false);

  const done = finalizeTrip(p2.draft, 91000);
  assert.ok(done.distanceKm >= 1.0 && done.distanceKm <= 1.25);
  assert.equal(done.maxSpeedKmh, 52);
  assert.ok(done.avgSpeedKmh >= 38 && done.avgSpeedKmh <= 52);
  assert.ok(done.estimatedFuelLiters > 0.05);

  const gpx = buildTripGpx(done);
  assert.ok(gpx.includes('<gpx'));
  assert.ok(gpx.includes('<trkpt'));

  const csv = buildTripsCsv([done]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes("'=TestTrip")); // Formula neutralized
});

test('distanceToSegmentMeters and detectOffRoute identify on-route vs off-route vehicles', () => {
  const segments = [
    { fromNode: { lat: 27.183, lon: 56.26 }, toNode: { lat: 27.183, lon: 56.3 } },
  ];
  const onRouteDist = distanceToSegmentMeters(27.1832, 56.28, 27.183, 56.26, 27.183, 56.3);
  assert.ok(onRouteDist < 50);

  const onRoute = detectOffRoute(27.1832, 56.28, segments, 650);
  assert.equal(onRoute.offRoute, false);

  const offRoute = detectOffRoute(27.205, 56.28, segments, 650);
  assert.equal(offRoute.offRoute, true);
  assert.ok(offRoute.minDistanceMeters > 2000);
});
