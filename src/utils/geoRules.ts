import type { GeoRecord, GeoTable } from '../types/geo.ts';

export const HORMOZGAN_BOUNDS = {
  minLat: 25.0,
  maxLat: 28.6,
  minLon: 52.5,
  maxLon: 59.5,
};

export function isUnnamedRecord(name: string | null | undefined): boolean {
  if (!name) return true;
  const trimmed = name.trim();
  return trimmed.length === 0 || trimmed === 'بدون نام';
}

export interface CoordinateValidationResult {
  valid: boolean;
  inHormozgan: boolean;
  error?: string;
}

export function validateCoordinates(lat: number, lon: number): CoordinateValidationResult {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { valid: false, inHormozgan: false, error: 'Latitude and longitude must be valid numbers.' };
  }
  if (lat === 0 || lon === 0) {
    return { valid: false, inHormozgan: false, error: 'Coordinates cannot be zero (0, 0).' };
  }
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { valid: false, inHormozgan: false, error: 'Coordinates are outside valid WGS84 bounds.' };
  }
  const inHormozgan =
    lat >= HORMOZGAN_BOUNDS.minLat &&
    lat <= HORMOZGAN_BOUNDS.maxLat &&
    lon >= HORMOZGAN_BOUNDS.minLon &&
    lon <= HORMOZGAN_BOUNDS.maxLon;

  return { valid: true, inHormozgan };
}

export function projectHormozgan(
  lat: number,
  lon: number,
  width: number,
  height: number
): { x: number; y: number } {
  const { minLat, maxLat, minLon, maxLon } = HORMOZGAN_BOUNDS;
  const clampedLon = Math.min(Math.max(lon, minLon), maxLon);
  const clampedLat = Math.min(Math.max(lat, minLat), maxLat);

  const x = ((clampedLon - minLon) / (maxLon - minLon)) * width;
  const y = ((maxLat - clampedLat) / (maxLat - minLat)) * height;
  return { x, y };
}

export interface DatasetMetrics {
  total: number;
  unnamed: number;
  enriched: number;
  coveragePercent: number;
  byTable: Record<GeoTable, { total: number; unnamed: number; enriched: number }>;
}

export function computeDatasetMetrics(records: GeoRecord[]): DatasetMetrics {
  const byTable: DatasetMetrics['byTable'] = {
    pois: { total: 0, unnamed: 0, enriched: 0 },
    markets: { total: 0, unnamed: 0, enriched: 0 },
    schools: { total: 0, unnamed: 0, enriched: 0 },
  };

  let unnamed = 0;
  let enriched = 0;

  for (const r of records) {
    const bucket = byTable[r.tableName];
    if (bucket) {
      bucket.total += 1;
    }
    if (isUnnamedRecord(r.name) || r.status === 'unnamed') {
      unnamed += 1;
      if (bucket) bucket.unnamed += 1;
    } else {
      enriched += 1;
      if (bucket) bucket.enriched += 1;
    }
  }

  const total = records.length;
  const coveragePercent = total === 0 ? 0 : Math.round((enriched / total) * 100);

  return { total, unnamed, enriched, coveragePercent, byTable };
}

export function parseGroundedReverseGeocode(
  text: string,
  fallbackTitle?: string
): { name: string; address: string; description: string } {
  const cleaned = text.replace(/\*\*/g, '').trim();
  const lines = cleaned
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let name = '';
  let address = '';
  let summary = '';

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (!name && (lower.startsWith('name:') || line.startsWith('نام:') || line.startsWith('نام مکان:'))) {
      name = line.split(/[:：]/).slice(1).join(':').trim();
    } else if (
      !address &&
      (lower.startsWith('address:') || line.startsWith('آدرس:') || line.startsWith('نشانی:'))
    ) {
      address = line.split(/[:：]/).slice(1).join(':').trim();
    } else if (
      !summary &&
      (lower.startsWith('description:') || line.startsWith('توضیحات:'))
    ) {
      summary = line.split(/[:：]/).slice(1).join(':').trim();
    }
  }

  if (!name) {
    name = fallbackTitle?.trim() || lines[0]?.slice(0, 80) || 'مکان ثبت‌شده هرمزگان';
  }
  if (!address) {
    address = lines.find((l) => l !== name && l.length > 8) || 'استان هرمزگان، ایران';
  }
  const description = summary
    ? `تکمیل شده از گوگل مپ - آدرس: ${address} (${summary})`
    : `تکمیل شده از گوگل مپ - آدرس: ${address}`;

  return { name, address, description };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatRecordsToCsv(records: GeoRecord[]): string {
  const headers = ['id', 'source_id', 'table_name', 'name', 'city', 'lat', 'lon', 'status', 'address', 'maps_uri'];
  const rows = records.map((r) =>
    [
      r.id,
      r.sourceId,
      r.tableName,
      r.name,
      r.city,
      r.lat.toFixed(6),
      r.lon.toFixed(6),
      r.status,
      r.address,
      r.mapsUri,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}
