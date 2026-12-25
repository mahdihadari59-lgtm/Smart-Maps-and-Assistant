/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  TRAFFIC_REPORT_TYPE_META,
  TRAFFIC_SEVERITY_META,
  type TrafficReport,
} from '../types/trafficReport.ts';
import { speakPersianFluently, stopPersianSpeech } from './persianSpeech.ts';

export type VoiceAlertSensitivity = 'all' | 'high_critical' | 'urgent_only';

export function isUrgentTrafficReport(report: Pick<TrafficReport, 'type' | 'severity'>): boolean {
  return (
    report.severity === 'critical' ||
    report.type === 'accident' ||
    report.type === 'crisis' ||
    report.type === 'road_closure'
  );
}

export function shouldTriggerVoiceAlert(
  report: Pick<TrafficReport, 'type' | 'severity'>,
  sensitivity: VoiceAlertSensitivity
): boolean {
  if (sensitivity === 'all') return true;
  if (sensitivity === 'high_critical') {
    return report.severity === 'high' || report.severity === 'critical' || isUrgentTrafficReport(report);
  }
  return isUrgentTrafficReport(report);
}

export function buildTrafficAlertSpeechText(
  report: Pick<TrafficReport, 'type' | 'severity' | 'title' | 'city' | 'description'>
): string {
  const typeLabel = TRAFFIC_REPORT_TYPE_META[report.type]?.labelFa ?? 'هشدار ترافیکی';
  const sevLabel = TRAFFIC_SEVERITY_META[report.severity]?.labelFa ?? '';
  const urgentPrefix = isUrgentTrafficReport(report) ? 'هشدار فوری جاده‌ای. ' : 'گزارش جدید ترافیک. ';
  const cleanTitle = report.title.trim();
  const cleanCity = report.city.trim();
  const cleanDesc = report.description.trim().slice(0, 140);

  const parts = [
    `${urgentPrefix}${typeLabel} با شدت ${sevLabel} در محور ${cleanCity}.`,
    cleanTitle ? `${cleanTitle}.` : '',
    cleanDesc ? `${cleanDesc}.` : '',
    isUrgentTrafficReport(report) ? 'لطفاً با سرعت مطمئنه و احتیاط کامل حرکت کنید.' : '',
  ].filter(Boolean);

  return parts.join(' ');
}

/**
 * Plays a gentle two-tone attention chime via Web Audio API before speaking a traffic alert.
 * Silently no-ops if Web Audio is unavailable or blocked by autoplay policy.
 */
export function playTrafficAlertChime(urgent: boolean): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve();
      return;
    }
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      resolve();
      return;
    }

    try {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const tones = urgent ? [880, 1174.66, 880] : [587.33, 783.99];
      tones.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = urgent ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(urgent ? 0.14 : 0.08, now + idx * 0.14 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.13);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.14);
      });
      const totalMs = tones.length * 145 + 60;
      window.setTimeout(() => {
        void ctx.close().catch(() => {});
        resolve();
      }, totalMs);
    } catch {
      resolve();
    }
  });
}

export async function speakTrafficAlert(
  report: Pick<TrafficReport, 'type' | 'severity' | 'title' | 'city' | 'description'>,
  options: {
    playChime?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (msg: string) => void;
  } = {}
): Promise<void> {
  const urgent = isUrgentTrafficReport(report);
  if (options.playChime !== false) {
    await playTrafficAlertChime(urgent);
  }
  const text = buildTrafficAlertSpeechText(report);
  await speakPersianFluently(text, {
    style: 'navigation',
    rate: urgent ? 1.02 : 0.96,
    onStart: () => options.onStart?.(),
    onEnd: () => options.onEnd?.(),
    onError: (msg) => options.onError?.(msg),
  });
}

export function stopTrafficAlertSpeech(): void {
  stopPersianSpeech();
}
