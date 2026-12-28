/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_HORMOZGAN_BUSINESSES } from './businessGeoRegistry.ts';
import { buildGlobalSearchIndex, searchGlobalIndex } from './globalSearch.ts';
import { ALL_WORKSPACE_TABS, WORKSPACE_HUBS, getHubForTab } from '../data/workspaceNavigation.ts';

test('WORKSPACE_HUBS groups all 24 tabs cleanly into 6 hubs without duplicates', () => {
  assert.equal(WORKSPACE_HUBS.length, 6);
  const ids = ALL_WORKSPACE_TABS.map((t) => t.id);
  assert.equal(ids.length, new Set(ids).size);
  assert.equal(ids.length, 24);
  assert.equal(getHubForTab('tourism').id, 'explore');
  assert.equal(getHubForTab('gps-route').id, 'mobility');
  assert.equal(getHubForTab('traffic').id, 'mobility');
  assert.equal(getHubForTab('settings').id, 'account');
});

test('global search finds hotels, islands, destinations, highways, and sections with coordinates', () => {
  const index = buildGlobalSearchIndex(BASE_HORMOZGAN_BUSINESSES);

  const larak = searchGlobalIndex(index, 'لارک', 'island');
  assert.equal(larak.length, 1);
  assert.equal(larak[0].tab, 'counties');
  assert.ok(larak[0].lat && larak[0].lon);

  const kongStay = searchGlobalIndex(index, 'بادگیر و ناخدا', 'stay');
  assert.equal(kongStay.length, 1);
  assert.equal(kongStay[0].city, 'بندر کنگ');
  assert.equal(kongStay[0].businessId, 'stay-kong-boomgardi');

  const trafficTab = searchGlobalIndex(index, 'ترافیک', 'section');
  assert.ok(trafficTab.some((item) => item.tab === 'traffic'));

  const minabHw = searchGlobalIndex(index, 'میناب', 'highway');
  assert.ok(minabHw.length >= 1);
});
