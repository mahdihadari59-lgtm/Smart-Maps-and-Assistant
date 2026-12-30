/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPortTariffCsv,
  calculatePortTransitCost,
} from './portTariffCalculator.ts';
import { getGoogleAdsConfig, isValidGoogleAdsId } from './googleAds.ts';
import {
  getGoogleAnalyticsConfig,
  isValidGaMeasurementId,
  isValidSearchConsoleToken,
} from './googleAnalytics.ts';

test('calculatePortTransitCost computes import, transit exemption, rail discount, and reefer power accurately', () => {
  const imp = calculatePortTransitCost({
    portId: 'shahid_rajaee',
    operation: 'import',
    containerType: '40ft_dry',
    quantity: 1,
    storageDays: 10,
    tariffGroupId: 'industrial_raw',
    declaredValueUsd: 10000,
    usdToTomanRate: 70000,
    useRailConnection: true,
  });
  assert.equal(imp.billableStorageDays, 5);
  assert.ok(imp.railDiscountToman > 0);
  assert.ok(imp.customsDutyToman > 0);
  assert.equal(imp.grandTotalToman, imp.portSubtotalToman + imp.customsSubtotalToman);

  const transit = calculatePortTransitCost({
    portId: 'shahid_bahonar',
    operation: 'transit_external',
    containerType: '20ft_reefer',
    quantity: 2,
    storageDays: 4,
    tariffGroupId: 'transit_exempt',
    declaredValueUsd: 25000,
    usdToTomanRate: 70000,
    useRailConnection: true, // Bahonar does not support rail
  });
  assert.equal(transit.customsSubtotalToman, 0);
  assert.equal(transit.railDiscountToman, 0);
  assert.ok(transit.reeferPowerToman > 0);

  const csv = buildPortTariffCsv(imp);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('BND-SRPC'));
});

test('Google Ads helper validates AW IDs safely and rejects placeholders', () => {
  assert.equal(isValidGoogleAdsId('AW-1234567890'), true);
  assert.equal(isValidGoogleAdsId('AW-XXXXXXXXXX'), false);
  assert.equal(isValidGoogleAdsId(''), false);
  assert.equal(isValidGoogleAdsId('javascript:alert(1)'), false);

  const disabled = getGoogleAdsConfig({ VITE_GOOGLE_ADS_ID: 'AW-XXXXXXXXXX' });
  assert.equal(disabled.enabled, false);
  assert.equal(disabled.adsId, null);

  const enabled = getGoogleAdsConfig({
    VITE_GOOGLE_ADS_ID: 'AW-9876543210',
    VITE_GOOGLE_ADS_CONVERSION_LABEL: 'AbC123Def',
  });
  assert.equal(enabled.enabled, true);
  assert.equal(enabled.adsId, 'AW-9876543210');
  assert.equal(enabled.conversionLabel, 'AbC123Def');
});

test('Google Analytics 4 (G-...) and Search Console token validators work safely', () => {
  assert.equal(isValidGaMeasurementId('G-AB12CD34EF'), true);
  assert.equal(isValidGaMeasurementId('G-XXXXXXXXXX'), true);
  assert.equal(isValidGaMeasurementId('AW-1234567890'), false);
  assert.equal(isValidGaMeasurementId(''), false);

  assert.equal(isValidSearchConsoleToken('a1b2c3d4e5f6g7h8i9j0_-AZ'), true);
  assert.equal(isValidSearchConsoleToken('short'), false);
  assert.equal(isValidSearchConsoleToken('<script>alert(1)</script>'), false);

  const cfg = getGoogleAnalyticsConfig({
    VITE_GA_MEASUREMENT_ID: 'g-1a2b3c4d5e',
    VITE_GOOGLE_SITE_VERIFICATION: 'verify_token_1234567890',
  });
  assert.equal(cfg.gaEnabled, true);
  assert.equal(cfg.gaMeasurementId, 'G-1A2B3C4D5E');
  assert.equal(cfg.searchConsoleVerificationEnabled, true);
  assert.equal(cfg.siteVerificationToken, 'verify_token_1234567890');
});
