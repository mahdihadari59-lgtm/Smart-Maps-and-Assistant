/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSpeedAlert,
  findNearestSpeedCamera,
  findUpcomingSpeedCameras,
  resolveActiveSpeedLimitKmh,
  shouldSpeakSpeedAlert,
} from './speedCameraAlerts.ts';

test('findNearestSpeedCamera locates the closest Hormozgan camera accurately', () => {
  const nearCoastal = findNearestSpeedCamera(27.1816, 56.2865);
  assert.ok(nearCoastal);
  assert.equal(nearCoastal.camera.id, 'cam-bnd-boulevard');
  assert.equal(nearCoastal.insideWarningZone, true);
  assert.ok(nearCoastal.distanceM < 100);
});

test('findUpcomingSpeedCameras returns cameras sorted by distance within radius', () => {
  const upcoming = findUpcomingSpeedCameras(27.1832, 56.2666, 25);
  assert.ok(upcoming.length >= 2);
  for (let i = 1; i < upcoming.length; i += 1) {
    assert.ok(upcoming[i].distanceM >= upcoming[i - 1].distanceM);
  }
});

test('resolveActiveSpeedLimitKmh prefers nearby camera limit and falls back by route distance', () => {
  const near = findNearestSpeedCamera(27.1816, 56.2865);
  assert.equal(resolveActiveSpeedLimitKmh(90, near), 60);
  assert.equal(resolveActiveSpeedLimitKmh(120, null), 100);
  assert.equal(resolveActiveSpeedLimitKmh(35, null), 85);
  assert.equal(resolveActiveSpeedLimitKmh(10, null), 60);
});

test('evaluateSpeedAlert detects approach, over-limit, and combined urgent camera overspeed', () => {
  const near = findNearestSpeedCamera(27.1816, 56.2865)!;

  const approach = evaluateSpeedAlert({
    currentSpeedKmh: 55,
    activeLimitKmh: 60,
    nearestCamera: near,
  });
  assert.equal(approach.kind, 'camera_approach');
  assert.equal(approach.isUrgent, false);
  assert.ok(approach.spokenText?.includes('60'));

  const combo = evaluateSpeedAlert({
    currentSpeedKmh: 82,
    activeLimitKmh: 60,
    nearestCamera: near,
  });
  assert.equal(combo.kind, 'camera_over_limit');
  assert.equal(combo.isUrgent, true);
  assert.equal(combo.excessKmh, 22);
  assert.ok(combo.spokenText?.includes('کاهش دهید'));

  const overWithTolerance = evaluateSpeedAlert({
    currentSpeedKmh: 64,
    activeLimitKmh: 60,
    nearestCamera: null,
    toleranceKmh: 5,
  });
  assert.equal(overWithTolerance.kind, 'none');
});

test('shouldSpeakSpeedAlert enforces cooldown window to prevent repetitive voice spam', () => {
  const map = { 'cam-1': 10_000 };
  assert.equal(shouldSpeakSpeedAlert('cam-1', map, 20_000, 25_000), false);
  assert.equal(shouldSpeakSpeedAlert('cam-1', map, 35_000, 25_000), true);
  assert.equal(shouldSpeakSpeedAlert('cam-2', map, 20_000, 25_000), true);
});
