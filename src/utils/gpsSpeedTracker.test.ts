/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRealGpsSpeed,
  findNearestSegmentIndex,
  resolveSpeedAfterStaleness,
  speedSourceLabelFa,
} from './gpsSpeedTracker.ts';

test('computeRealGpsSpeed prefers hardware GPS sensor speed and converts m/s to km/h', () => {
  const res = computeRealGpsSpeed(null, {
    lat: 27.1832,
    lon: 56.2666,
    timestampMs: 10000,
    accuracyM: 6,
    sensorSpeedMs: 15, // 54 km/h
    headingDeg: 92.4,
  });
  assert.equal(res.speedKmh, 54);
  assert.equal(res.headingDeg, 92);
  assert.equal(res.source, 'gps_sensor');
});

test('computeRealGpsSpeed falls back to Haversine displacement/time when sensor speed is null', () => {
  const prev = {
    lat: 27.1832,
    lon: 56.2666,
    timestampMs: 10000,
    accuracyM: 5,
    sensorSpeedMs: null,
    headingDeg: null,
  };
  // ~111m north in 10 seconds -> ~40 km/h
  const moving = computeRealGpsSpeed(prev, {
    lat: 27.1842,
    lon: 56.2666,
    timestampMs: 20000,
    accuracyM: 5,
    sensorSpeedMs: null,
    headingDeg: null,
  });
  assert.equal(moving.source, 'gps_computed');
  assert.ok(moving.speedKmh >= 35 && moving.speedKmh <= 45);
  assert.ok(moving.headingDeg !== null);

  // Tiny jitter (< noise floor) should report 0 km/h
  const stationary = computeRealGpsSpeed(prev, {
    lat: 27.18321,
    lon: 56.26661,
    timestampMs: 15000,
    accuracyM: 12,
    sensorSpeedMs: null,
    headingDeg: null,
  });
  assert.equal(stationary.speedKmh, 0);
  assert.equal(stationary.source, 'gps_computed');
});

test('resolveSpeedAfterStaleness decays stale speed to zero and findNearestSegmentIndex snaps accurately', () => {
  assert.equal(resolveSpeedAfterStaleness(68, 10000, 15000, 8000), 68);
  assert.equal(resolveSpeedAfterStaleness(68, 10000, 20000, 8000), 0);
  assert.equal(resolveSpeedAfterStaleness(68, null, 20000, 8000), 0);

  assert.equal(speedSourceLabelFa('gps_sensor').includes('واقعی'), true);
  assert.equal(speedSourceLabelFa('demo').includes('غیرواقعی'), true);

  const idx = findNearestSegmentIndex(27.191, 56.31, [
    { fromNode: { lat: 27.18, lon: 56.25 }, toNode: { lat: 27.182, lon: 56.26 } },
    { fromNode: { lat: 27.19, lon: 56.3 }, toNode: { lat: 27.192, lon: 56.32 } },
    { fromNode: { lat: 27.2, lon: 56.35 }, toNode: { lat: 27.205, lon: 56.38 } },
  ]);
  assert.equal(idx, 1);
});
