/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { HORMOZGAN_SPEED_CAMERAS } from '../data/hormozganSpeedCameras.ts';
import {
  HORMOZGAN_COMMERCIAL_PORTS,
  HORMOZGAN_INDUSTRIAL_HUBS,
  HORMOZGAN_TRANSPORT_SECTORS,
  TRANSIT_RESEARCH_BRIEFS,
} from '../data/hormozganTransitLogistics.ts';

test('HORMOZGAN_SPEED_CAMERAS classifies Bandar Abbas urban and provincial entry corridor cameras', () => {
  const bndCams = HORMOZGAN_SPEED_CAMERAS.filter((c) => c.zone === 'bandar_abbas');
  const entryCams = HORMOZGAN_SPEED_CAMERAS.filter((c) => c.zone === 'entry_corridor');
  assert.ok(bndCams.length >= 5);
  assert.ok(entryCams.length >= 6);
  const ids = new Set(HORMOZGAN_SPEED_CAMERAS.map((c) => c.id));
  assert.equal(ids.size, HORMOZGAN_SPEED_CAMERAS.length);
  for (const cam of entryCams) {
    assert.ok(cam.entryGateFa && cam.entryGateFa.length > 0);
  }
});

test('Hormozgan transit logistics data covers ports, industrial hubs, transport sectors, and research briefs', () => {
  assert.ok(HORMOZGAN_COMMERCIAL_PORTS.length >= 6);
  assert.ok(HORMOZGAN_INDUSTRIAL_HUBS.length >= 5);
  assert.ok(HORMOZGAN_TRANSPORT_SECTORS.length >= 4);
  assert.ok(TRANSIT_RESEARCH_BRIEFS.length >= 3);
  for (const port of HORMOZGAN_COMMERCIAL_PORTS) {
    assert.ok(port.lat >= 25 && port.lat <= 28.6);
    assert.ok(port.lon >= 52.5 && port.lon <= 59.5);
  }
  for (const brief of TRANSIT_RESEARCH_BRIEFS) {
    assert.ok(brief.readinessScore >= 0 && brief.readinessScore <= 100);
    assert.ok(brief.findingsFa.length >= 2);
  }
});
