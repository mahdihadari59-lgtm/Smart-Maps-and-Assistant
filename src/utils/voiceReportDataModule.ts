/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  TRAFFIC_REPORT_TYPE_META,
  TRAFFIC_SEVERITY_META,
  type TrafficReportType,
} from '../types/trafficReport.ts';
import type { VoiceReport } from '../types/voiceReport.ts';
import { isUrgentTrafficReport } from './trafficVoiceAlerts.ts';

export type VoiceCategoryFilter =
  | 'all'
  | 'urgent'
  | 'road_closure'
  | 'congestion'
  | 'hazard'
  | 'speed_trap';

export interface VoiceFilterOptions {
  category: VoiceCategoryFilter;
  highway: string;
  search: string;
}

export interface VoiceModuleMetrics {
  totalActive: number;
  urgentCount: number;
  totalDurationSec: number;
  totalSizeBytes: number;
  totalConfirmations: number;
  withTranscriptCount: number;
  topHighway: { name: string; count: number } | null;
  byType: Array<{ type: TrafficReportType; labelFa: string; count: number; color: string }>;
  byHighway: Array<{ name: string; count: number }>;
}

export function formatDurationCompact(seconds: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function formatBytesKb(bytes: number): string {
  const safe = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  if (safe < 1024) return `${Math.round(safe)} B`;
  return `${(safe / 1024).toFixed(1)} KB`;
}

export function stripDataUrlPrefix(dataUrl: string): { base64: string; mimeType: string } {
  const trimmed = dataUrl.trim();
  const match = trimmed.match(/^data:([^;,]+)(?:;[^,]*)?;base64,([\s\S]+)$/i);
  if (!match) {
    return { base64: trimmed, mimeType: 'audio/webm' };
  }
  const rawMime = (match[1] || 'audio/webm').toLowerCase();
  return {
    mimeType: rawMime.startsWith('audio/') ? rawMime : 'audio/webm',
    base64: match[2].replace(/\s+/g, ''),
  };
}

export function filterVoiceReports(
  reports: VoiceReport[],
  options: VoiceFilterOptions
): VoiceReport[] {
  const q = options.search.trim().toLowerCase();
  const hw = options.highway.trim();

  return reports.filter((r) => {
    if (options.category === 'urgent') {
      if (r.type !== 'accident' && r.type !== 'crisis' && r.severity !== 'critical') return false;
    } else if (options.category !== 'all' && r.type !== options.category) {
      return false;
    }

    if (hw && hw !== 'all' && r.city !== hw) {
      return false;
    }

    if (!q) return true;
    const typeFa = TRAFFIC_REPORT_TYPE_META[r.type]?.labelFa ?? '';
    return (
      r.title.toLowerCase().includes(q) ||
      r.transcript.toLowerCase().includes(q) ||
      r.city.toLowerCase().includes(q) ||
      r.reporterName.toLowerCase().includes(q) ||
      typeFa.toLowerCase().includes(q)
    );
  });
}

export function computeVoiceModuleMetrics(reports: VoiceReport[]): VoiceModuleMetrics {
  let urgentCount = 0;
  let totalDurationSec = 0;
  let totalSizeBytes = 0;
  let totalConfirmations = 0;
  let withTranscriptCount = 0;

  const typeCounts = new Map<TrafficReportType, number>();
  const highwayCounts = new Map<string, number>();

  for (const r of reports) {
    if (isUrgentTrafficReport(r)) urgentCount += 1;
    totalDurationSec += Math.max(0, r.durationSec || 0);
    totalSizeBytes += Math.max(0, r.audioSizeBytes || 0);
    totalConfirmations += Math.max(0, r.confirmations || 0);
    if (r.transcript.trim().length > 0) withTranscriptCount += 1;

    typeCounts.set(r.type, (typeCounts.get(r.type) ?? 0) + 1);
    const cityKey = r.city.trim() || 'نامشخص';
    highwayCounts.set(cityKey, (highwayCounts.get(cityKey) ?? 0) + 1);
  }

  const byHighway = Array.from(highwayCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const byType = (Object.keys(TRAFFIC_REPORT_TYPE_META) as TrafficReportType[]).map((type) => ({
    type,
    labelFa: TRAFFIC_REPORT_TYPE_META[type].shortFa,
    count: typeCounts.get(type) ?? 0,
    color: TRAFFIC_REPORT_TYPE_META[type].color,
  }));

  return {
    totalActive: reports.length,
    urgentCount,
    totalDurationSec,
    totalSizeBytes,
    totalConfirmations,
    withTranscriptCount,
    topHighway: byHighway[0] ?? null,
    byType,
    byHighway,
  };
}

/**
 * Neutralizes spreadsheet formula injection prefixes (=, +, -, @, tab, CR)
 * and escapes quotes per RFC 4180.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const normalized = raw.replace(/\r?\n/g, ' ').trim();
  const safe = /^[=+\-@\t\r]/.test(normalized) ? `'${normalized}` : normalized;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildVoiceReportsCsv(reports: VoiceReport[]): string {
  const header = [
    'id',
    'type',
    'type_fa',
    'severity',
    'severity_fa',
    'highway_or_city',
    'title',
    'transcript',
    'duration_sec',
    'audio_size_bytes',
    'confirmations',
    'lat',
    'lon',
    'reporter_name',
    'status',
    'created_at_iso',
  ].join(',');

  const rows = reports.map((r) =>
    [
      sanitizeCsvCell(r.id),
      sanitizeCsvCell(r.type),
      sanitizeCsvCell(TRAFFIC_REPORT_TYPE_META[r.type]?.labelFa ?? r.type),
      sanitizeCsvCell(r.severity),
      sanitizeCsvCell(TRAFFIC_SEVERITY_META[r.severity]?.labelFa ?? r.severity),
      sanitizeCsvCell(r.city),
      sanitizeCsvCell(r.title),
      sanitizeCsvCell(r.transcript),
      sanitizeCsvCell(r.durationSec),
      sanitizeCsvCell(r.audioSizeBytes),
      sanitizeCsvCell(r.confirmations),
      sanitizeCsvCell(r.lat),
      sanitizeCsvCell(r.lon),
      sanitizeCsvCell(r.reporterName),
      sanitizeCsvCell(r.status),
      sanitizeCsvCell(new Date(r.createdAtMs).toISOString()),
    ].join(',')
  );

  // Prefix UTF-8 BOM so Persian characters open cleanly in Microsoft Excel
  return `\uFEFF${[header, ...rows].join('\n')}`;
}

export function buildVoiceReportsJson(reports: VoiceReport[]): string {
  const payload = {
    module: 'HORMOZGAN_ROAD_VOICE_REPORTS',
    exportedAt: new Date().toISOString(),
    count: reports.length,
    records: reports.map((r) => ({
      id: r.id,
      type: r.type,
      typeFa: TRAFFIC_REPORT_TYPE_META[r.type]?.labelFa ?? r.type,
      severity: r.severity,
      severityFa: TRAFFIC_SEVERITY_META[r.severity]?.labelFa ?? r.severity,
      highwayOrCity: r.city,
      title: r.title,
      transcript: r.transcript,
      durationSec: r.durationSec,
      audioSizeBytes: r.audioSizeBytes,
      mimeType: r.mimeType,
      confirmations: r.confirmations,
      lat: r.lat,
      lon: r.lon,
      reporterName: r.reporterName,
      status: r.status,
      createdAtIso: new Date(r.createdAtMs).toISOString(),
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export function suggestReportTitle(highwayName: string, type: TrafficReportType): string {
  const typeLabel = TRAFFIC_REPORT_TYPE_META[type]?.labelFa ?? 'گزارش ترافیکی';
  return `${typeLabel} در محور ${highwayName}`.slice(0, 120);
}
