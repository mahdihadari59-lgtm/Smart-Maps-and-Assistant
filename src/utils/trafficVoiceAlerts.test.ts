/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTrafficAlertSpeechText,
  isUrgentTrafficReport,
  shouldTriggerVoiceAlert,
} from './trafficVoiceAlerts.ts';
import { findNearestHighway, HORMOZGAN_HIGHWAYS } from '../data/hormozganHighways.ts';

test('isUrgentTrafficReport flags accidents, crises, road closures, and critical severity', () => {
  assert.equal(isUrgentTrafficReport({ type: 'accident', severity: 'low' }), true);
  assert.equal(isUrgentTrafficReport({ type: 'road_closure', severity: 'medium' }), true);
  assert.equal(isUrgentTrafficReport({ type: 'crisis', severity: 'medium' }), true);
  assert.equal(isUrgentTrafficReport({ type: 'congestion', severity: 'critical' }), true);
  assert.equal(isUrgentTrafficReport({ type: 'congestion', severity: 'low' }), false);
  assert.equal(isUrgentTrafficReport({ type: 'speed_trap', severity: 'medium' }), false);
});

test('shouldTriggerVoiceAlert honors sensitivity tiers', () => {
  const lowCongestion = { type: 'congestion' as const, severity: 'low' as const };
  const highHazard = { type: 'hazard' as const, severity: 'high' as const };
  const accident = { type: 'accident' as const, severity: 'medium' as const };

  assert.equal(shouldTriggerVoiceAlert(lowCongestion, 'all'), true);
  assert.equal(shouldTriggerVoiceAlert(lowCongestion, 'high_critical'), false);
  assert.equal(shouldTriggerVoiceAlert(highHazard, 'high_critical'), true);
  assert.equal(shouldTriggerVoiceAlert(highHazard, 'urgent_only'), false);
  assert.equal(shouldTriggerVoiceAlert(accident, 'urgent_only'), true);
});

test('buildTrafficAlertSpeechText creates fluent Persian alert sentence', () => {
  const text = buildTrafficAlertSpeechText({
    type: 'accident',
    severity: 'critical',
    title: 'برخورد دو خودرو در کیلومتر ۱۲',
    city: 'بندرعباس - میناب',
    description: 'یک لاین مسدود است',
  });
  assert.match(text, /هشدار فوری جاده‌ای/);
  assert.match(text, /تصادف جاده‌ای/);
  assert.match(text, /بندرعباس - میناب/);
  assert.match(text, /سرعت مطمئنه/);
});

test('findNearestHighway maps coordinates inside Hormozgan accurately', () => {
  const nearLengehKong = findNearestHighway(26.57, 54.91);
  assert.equal(nearLengehKong.id, 'hw-lengeh-kong');

  const nearQeshm = findNearestHighway(26.96, 55.97);
  assert.equal(nearQeshm.id, 'hw-qeshm-laft');

  for (const hw of HORMOZGAN_HIGHWAYS) {
    assert.ok(hw.nameFa.length >= 2 && hw.nameFa.length <= 60);
    assert.ok(hw.lat >= 25.0 && hw.lat <= 28.6);
    assert.ok(hw.lon >= 52.5 && hw.lon <= 59.5);
  }
});
