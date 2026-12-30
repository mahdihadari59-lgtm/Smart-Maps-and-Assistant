/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export interface GoogleAdsConfig {
  adsId: string | null;
  conversionLabel: string | null;
  enabled: boolean;
}

const VALID_ADS_ID_RE = /^AW-\d{6,15}$/;

export function isValidGoogleAdsId(raw: string | undefined | null): boolean {
  if (!raw) return false;
  return VALID_ADS_ID_RE.test(raw.trim());
}

export function getGoogleAdsConfig(env?: Record<string, string | undefined>): GoogleAdsConfig {
  const source =
    env ??
    (typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | undefined>)
      : {});
  const rawId = (source.VITE_GOOGLE_ADS_ID ?? '').trim();
  const rawLabel = (source.VITE_GOOGLE_ADS_CONVERSION_LABEL ?? '').trim();
  const valid = isValidGoogleAdsId(rawId);
  return {
    adsId: valid ? rawId : null,
    conversionLabel: valid && rawLabel.length > 0 ? rawLabel : null,
    enabled: valid,
  };
}

let initialized = false;

export function initGoogleAds(): boolean {
  if (typeof window === 'undefined' || initialized) return false;
  const cfg = getGoogleAdsConfig();
  if (!cfg.enabled || !cfg.adsId) return false;

  try {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer!.push(args);
      };
      window.gtag('js', new Date());
    }
    window.gtag('config', cfg.adsId, { send_page_view: false });

    const existing = document.querySelector(
      'script[src^="https://www.googletagmanager.com/gtag/js"]'
    );
    if (!existing) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.adsId)}`;
      script.dataset.googleAdsId = cfg.adsId;
      document.head.appendChild(script);
    }

    initialized = true;
    return true;
  } catch {
    return false;
  }
}

export function trackGoogleAdsPageView(tabName: string): void {
  if (typeof window === 'undefined') return;
  const cfg = getGoogleAdsConfig();
  if (!cfg.enabled || !cfg.adsId || typeof window.gtag !== 'function') return;
  try {
    window.gtag('event', 'page_view', {
      page_title: `HDP Hormozgan - ${tabName}`,
      page_location: `${window.location.origin}/?tab=${encodeURIComponent(tabName)}`,
    });
  } catch {
    // Ignore analytics errors offline
  }
}

export function trackGoogleAdsEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === 'undefined') return;
  const cfg = getGoogleAdsConfig();
  if (!cfg.enabled || !cfg.adsId || typeof window.gtag !== 'function') return;
  try {
    window.gtag('event', eventName, params ?? {});
    if (cfg.conversionLabel && eventName === 'conversion') {
      window.gtag('event', 'conversion', {
        send_to: `${cfg.adsId}/${cfg.conversionLabel}`,
        ...(params ?? {}),
      });
    }
  } catch {
    // Ignore analytics errors offline
  }
}
