/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

const shamsiFullFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  timeZone: 'Asia/Tehran',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const shamsiShortFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  timeZone: 'Asia/Tehran',
  day: 'numeric',
  month: 'long',
});

const shamsiWeekdayFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  timeZone: 'Asia/Tehran',
  weekday: 'long',
});

const tehranTimePartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Tehran',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export interface TehranClockParts {
  hours: number;
  minutes: number;
  seconds: number;
  hourAngle: number;
  minuteAngle: number;
  secondAngle: number;
  timeFa: string;
  weekdayFa: string;
  shamsiFullFa: string;
  shamsiShortFa: string;
}

export function getTehranClockParts(date: Date = new Date()): TehranClockParts {
  const parts = tehranTimePartsFormatter.formatToParts(date);
  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const hours = rawHour === 24 ? 0 : rawHour;
  const minutes = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const seconds = Number(parts.find((p) => p.type === 'second')?.value ?? '0');

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = (hours % 12) * 30 + minutes * 0.5;

  const pad = (n: number) => String(n).padStart(2, '0');
  const timeFa = toPersianDigits(`${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);

  return {
    hours,
    minutes,
    seconds,
    hourAngle,
    minuteAngle,
    secondAngle,
    timeFa,
    weekdayFa: shamsiWeekdayFormatter.format(date),
    shamsiFullFa: shamsiFullFormatter.format(date),
    shamsiShortFa: shamsiShortFormatter.format(date),
  };
}

export function formatShamsiFullDate(date: Date = new Date()): string {
  return shamsiFullFormatter.format(date);
}

/**
 * Formats an ISO YYYY-MM-DD date string (in Tehran noon to avoid DST/midnight edge shifts)
 * into Iranian Hijri Shamsi weekday + short date.
 */
export function formatIsoToShamsi(dateIso: string): {
  weekdayFa: string;
  shortDateFa: string;
  fullDateFa: string;
} {
  const safeIso = /^\d{4}-\d{2}-\d{2}$/.test(dateIso) ? `${dateIso}T12:00:00+03:30` : dateIso;
  const parsed = new Date(safeIso);
  if (Number.isNaN(parsed.getTime())) {
    return { weekdayFa: 'امروز', shortDateFa: 'نامشخص', fullDateFa: 'نامشخص' };
  }
  return {
    weekdayFa: shamsiWeekdayFormatter.format(parsed),
    shortDateFa: shamsiShortFormatter.format(parsed),
    fullDateFa: shamsiFullFormatter.format(parsed),
  };
}

/**
 * Computes compass bearing in degrees [0..360) from point A to point B.
 */
export function computeBearingDeg(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function bearingToDirectionFa(deg: number): string {
  const n = ((deg % 360) + 360) % 360;
  if (n >= 337.5 || n < 22.5) return 'شمال';
  if (n < 67.5) return 'شمال‌شرق';
  if (n < 112.5) return 'شرق';
  if (n < 157.5) return 'جنوب‌شرق';
  if (n < 202.5) return 'جنوب';
  if (n < 247.5) return 'جنوب‌غرب';
  if (n < 292.5) return 'غرب';
  return 'شمال‌غرب';
}
