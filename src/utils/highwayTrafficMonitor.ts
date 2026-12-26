/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  HORMOZGAN_HIGHWAYS,
  type HighwaySector,
  type HormozganHighway,
} from '../data/hormozganHighways.ts';
import {
  TRAFFIC_REPORT_TYPE_META,
  TRAFFIC_SEVERITY_META,
  type TrafficReport,
  type TrafficReportSeverity,
} from '../types/trafficReport.ts';
import { isUrgentTrafficReport } from './trafficVoiceAlerts.ts';

export const SEVERITY_RANK: Record<TrafficReportSeverity, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

export interface HighwayLiveStatus {
  highway: HormozganHighway;
  reports: TrafficReport[];
  count: number;
  urgentCount: number;
  totalConfirmations: number;
  worst: TrafficReport | null;
  level: 'smooth' | TrafficReportSeverity;
  statusLabelFa: string;
  strokeHex: string;
}

export interface TrafficMonitorSummary {
  totalHighways: number;
  smoothHighways: number;
  alertHighways: number;
  totalActiveReports: number;
  urgentReports: number;
  totalConfirmations: number;
  lastUpdatedMs: number | null;
}

const LEVEL_STROKE_HEX: Record<HighwayLiveStatus['level'], string> = {
  smooth: '#10b981',
  low: '#34d399',
  medium: '#f59e0b',
  high: '#f97316',
  critical: '#ef4444',
};

export const SECTOR_LABELS_FA: Record<'all' | HighwaySector, string> = {
  all: 'همه محورها',
  center: 'مرکز و بندرعباس',
  east: 'شرق و مکران',
  west: 'غرب ساحلی',
  north: 'شمال و ترانزیت',
  islands: 'جزایر',
};

export function doesReportMatchHighway(
  report: TrafficReport,
  highway: HormozganHighway
): boolean {
  if (report.city === highway.nameFa) return true;
  if (report.city.includes(highway.shortNameFa)) return true;
  return (
    Math.abs(report.lat - highway.lat) < 0.16 &&
    Math.abs(report.lon - highway.lon) < 0.16
  );
}

export function computeHighwayLiveStatuses(
  reports: TrafficReport[],
  highways: HormozganHighway[] = HORMOZGAN_HIGHWAYS
): HighwayLiveStatus[] {
  return highways.map((highway) => {
    const matched = reports.filter((r) => doesReportMatchHighway(r, highway));
    let worst: TrafficReport | null = null;
    let urgentCount = 0;
    let totalConfirmations = 0;

    for (const r of matched) {
      if (isUrgentTrafficReport(r)) urgentCount += 1;
      totalConfirmations += Math.max(0, r.confirmations || 0);
      if (!worst || SEVERITY_RANK[r.severity] > SEVERITY_RANK[worst.severity]) {
        worst = r;
      }
    }

    const level: HighwayLiveStatus['level'] = worst ? worst.severity : 'smooth';
    const statusLabelFa = worst
      ? TRAFFIC_SEVERITY_META[worst.severity].labelFa
      : 'روان';

    return {
      highway,
      reports: matched,
      count: matched.length,
      urgentCount,
      totalConfirmations,
      worst,
      level,
      statusLabelFa,
      strokeHex: LEVEL_STROKE_HEX[level],
    };
  });
}

export function filterHighwaysBySector(
  statuses: HighwayLiveStatus[],
  sector: 'all' | HighwaySector
): HighwayLiveStatus[] {
  if (sector === 'all') return statuses;
  return statuses.filter((s) => s.highway.sector === sector);
}

export function computeTrafficMonitorSummary(
  statuses: HighwayLiveStatus[],
  reports: TrafficReport[]
): TrafficMonitorSummary {
  let smoothHighways = 0;
  let alertHighways = 0;
  for (const s of statuses) {
    if (s.level === 'smooth' || s.level === 'low') {
      smoothHighways += 1;
    } else {
      alertHighways += 1;
    }
  }

  let urgentReports = 0;
  let totalConfirmations = 0;
  let lastUpdatedMs: number | null = null;

  for (const r of reports) {
    if (isUrgentTrafficReport(r)) urgentReports += 1;
    totalConfirmations += Math.max(0, r.confirmations || 0);
    const ts = Math.max(r.updatedAtMs || 0, r.createdAtMs || 0);
    if (ts > 0 && (lastUpdatedMs === null || ts > lastUpdatedMs)) {
      lastUpdatedMs = ts;
    }
  }

  return {
    totalHighways: statuses.length,
    smoothHighways,
    alertHighways,
    totalActiveReports: reports.length,
    urgentReports,
    totalConfirmations,
    lastUpdatedMs,
  };
}

export function sanitizeTrafficCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildLiveTrafficCsv(
  statuses: HighwayLiveStatus[],
  reports: TrafficReport[]
): string {
  const lines: string[] = [
    sanitizeTrafficCsvCell('گزارش پایش لحظه‌ای ترافیک جاده‌های مواصلاتی استان هرمزگان'),
    '',
    sanitizeTrafficCsvCell('بخش اول: وضعیت زنده محورهای مواصلاتی'),
    ['محور', 'منطقه', 'طول (کیلومتر)', 'وضعیت', 'تعداد گزارش فعال', 'گزارش فوری']
      .map(sanitizeTrafficCsvCell)
      .join(','),
  ];

  for (const s of statuses) {
    lines.push(
      [
        s.highway.nameFa,
        s.highway.sectorLabelFa,
        s.highway.lengthKm,
        s.statusLabelFa,
        s.count,
        s.urgentCount,
      ]
        .map(sanitizeTrafficCsvCell)
        .join(',')
    );
  }

  lines.push(
    '',
    sanitizeTrafficCsvCell('بخش دوم: گزارش‌های لحظه‌ای ثبت‌شده رانندگان'),
    ['شناسه', 'محور', 'نوع رویداد', 'شدت', 'عنوان', 'توضیحات', 'تأییدها', 'عرض جغرافیایی', 'طول جغرافیایی']
      .map(sanitizeTrafficCsvCell)
      .join(',')
  );

  for (const r of reports) {
    lines.push(
      [
        r.id,
        r.city,
        TRAFFIC_REPORT_TYPE_META[r.type]?.labelFa ?? r.type,
        TRAFFIC_SEVERITY_META[r.severity]?.labelFa ?? r.severity,
        r.title,
        r.description,
        r.confirmations,
        r.lat.toFixed(5),
        r.lon.toFixed(5),
      ]
        .map(sanitizeTrafficCsvCell)
        .join(',')
    );
  }

  return `\uFEFF${lines.join('\n')}`;
}
