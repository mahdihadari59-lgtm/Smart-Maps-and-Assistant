/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getGoogleAdsConfig, initGoogleAds } from './googleAds.ts';

export interface GoogleWebToolsConfig {
  gaMeasurementId: string | null;
  gaEnabled: boolean;
  siteVerificationToken: string | null;
  searchConsoleVerificationEnabled: boolean;
}

const VALID_GA_MEASUREMENT_ID_RE = /^G-[A-Z0-9]{6,14}$/i;
const VALID_VERIFICATION_TOKEN_RE = /^[A-Za-z0-9_-]{16,128}$/;

export function isValidGaMeasurementId(raw: string | undefined | null): boolean {
  if (!raw) return false;
  return VALID_GA_MEASUREMENT_ID_RE.test(raw.trim());
}

export function isValidSearchConsoleToken(raw: string | undefined | null): boolean {
  if (!raw) return false;
  return VALID_VERIFICATION_TOKEN_RE.test(raw.trim());
}

export function getGoogleAnalyticsConfig(
  env?: Record<string, string | undefined>
): GoogleWebToolsConfig {
  const source =
    env ??
    (typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | undefined>)
      : {});
  const rawGaId = (source.VITE_GA_MEASUREMENT_ID ?? '').trim().toUpperCase();
  const rawToken = (source.VITE_GOOGLE_SITE_VERIFICATION ?? '').trim();
  const gaValid = isValidGaMeasurementId(rawGaId);
  const tokenValid = isValidSearchConsoleToken(rawToken);

  return {
    gaMeasurementId: gaValid ? rawGaId : null,
    gaEnabled: gaValid,
    siteVerificationToken: tokenValid ? rawToken : null,
    searchConsoleVerificationEnabled: tokenValid,
  };
}

let gaInitialized = false;

export function syncCanonicalUrl(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = canonicalUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;
  } catch {
    // Ignore DOM errors in restricted contexts
  }
}

export function initGoogleWebTools(): { gaLoaded: boolean; adsLoaded: boolean; verificationMetaAdded: boolean } {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { gaLoaded: false, adsLoaded: false, verificationMetaAdded: false };
  }

  syncCanonicalUrl();

  const cfg = getGoogleAnalyticsConfig();
  let verificationMetaAdded = false;

  if (cfg.searchConsoleVerificationEnabled && cfg.siteVerificationToken) {
    try {
      let meta = document.querySelector<HTMLMetaElement>('meta[name="google-site-verification"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'google-site-verification';
        document.head.appendChild(meta);
        verificationMetaAdded = true;
      }
      meta.content = cfg.siteVerificationToken;
    } catch {
      // Ignore DOM errors
    }
  }

  let gaLoaded = false;
  if (cfg.gaEnabled && cfg.gaMeasurementId && !gaInitialized) {
    try {
      window.dataLayer = window.dataLayer || [];
      if (typeof window.gtag !== 'function') {
        window.gtag = function gtag(...args: unknown[]) {
          window.dataLayer!.push(args);
        };
        window.gtag('js', new Date());
      }
      window.gtag('config', cfg.gaMeasurementId, { send_page_view: false });

      const existingScript = document.querySelector(
        'script[src^="https://www.googletagmanager.com/gtag/js"]'
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.gaMeasurementId)}`;
        script.dataset.gaMeasurementId = cfg.gaMeasurementId;
        document.head.appendChild(script);
      }

      gaInitialized = true;
      gaLoaded = true;
    } catch {
      gaLoaded = false;
    }
  }

  const adsLoaded = initGoogleAds();

  return { gaLoaded, adsLoaded, verificationMetaAdded };
}

export function trackAnalyticsPageView(tabName: string): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  const gaCfg = getGoogleAnalyticsConfig();
  const adsCfg = getGoogleAdsConfig();
  if (!gaCfg.gaEnabled && !adsCfg.enabled) return;

  try {
    window.gtag('event', 'page_view', {
      page_title: `HDP Hormozgan - ${tabName}`,
      page_location: `${window.location.origin}/?tab=${encodeURIComponent(tabName)}`,
    });
  } catch {
    // Ignore analytics errors offline
  }
}

export function trackAnalyticsEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  const gaCfg = getGoogleAnalyticsConfig();
  const adsCfg = getGoogleAdsConfig();
  if (!gaCfg.gaEnabled && !adsCfg.enabled) return;

  try {
    window.gtag('event', eventName, params ?? {});
    if (adsCfg.enabled && adsCfg.adsId && adsCfg.conversionLabel && eventName === 'conversion') {
      window.gtag('event', 'conversion', {
        send_to: `${adsCfg.adsId}/${adsCfg.conversionLabel}`,
        ...(params ?? {}),
      });
    }
  } catch {
    // Ignore analytics errors offline
  }
}
