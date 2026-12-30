/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HORMOZGAN_STAYS_CATALOG } from '../data/hormozganWestAndStays.ts';
import { BANDAR_ABBAS_DIRECTORY_ENTRIES } from '../data/bandarAbbasDirectory.ts';

export type BusinessCategory =
  | 'hotel'
  | 'ecolodge'
  | 'hospital'
  | 'doctor'
  | 'pharmacy'
  | 'restaurant'
  | 'cafe'
  | 'market'
  | 'bank'
  | 'religious'
  | 'auto'
  | 'service';

export interface RegisteredBusiness {
  id: string;
  name: string;
  category: BusinessCategory;
  categoryLabelFa: string;
  city: string;
  description: string;
  address?: string;
  phone?: string;
  lat: number;
  lon: number;
  amenities?: string[];
  source: 'verified' | 'user';
}

export const BUSINESS_CATEGORY_META: Record<
  BusinessCategory,
  { labelFa: string; colorHex: string; badgeClass: string }
> = {
  hotel: { labelFa: 'هتل و اقامتگاه', colorHex: '#0284c7', badgeClass: 'bg-sky-50 text-sky-800 border-sky-200' },
  ecolodge: { labelFa: 'بوم‌گردی سنتی', colorHex: '#059669', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  hospital: { labelFa: 'بیمارستان و درمانگاه', colorHex: '#e11d48', badgeClass: 'bg-rose-50 text-rose-800 border-rose-200' },
  doctor: { labelFa: 'پزشکان و مراکز تخصصی', colorHex: '#4338ca', badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  pharmacy: { labelFa: 'داروخانه و دندانپزشکی', colorHex: '#059669', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  restaurant: { labelFa: 'رستوران و غذاخوری', colorHex: '#ea580c', badgeClass: 'bg-orange-50 text-orange-800 border-orange-200' },
  cafe: { labelFa: 'کافه و کافی‌شاپ', colorHex: '#b45309', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  market: { labelFa: 'بازار، طلا و صنایع دستی', colorHex: '#ca8a04', badgeClass: 'bg-yellow-50 text-yellow-900 border-yellow-200' },
  bank: { labelFa: 'بانک و امور مالی', colorHex: '#1d4ed8', badgeClass: 'bg-blue-50 text-blue-800 border-blue-200' },
  religious: { labelFa: 'مسجد و اماکن مذهبی', colorHex: '#047857', badgeClass: 'bg-teal-50 text-teal-800 border-teal-200' },
  auto: { labelFa: 'خدمات خودرو و امداد', colorHex: '#4f46e5', badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  service: { labelFa: 'اصناف و خدمات دیگر', colorHex: '#7c3aed', badgeClass: 'bg-violet-50 text-violet-800 border-violet-200' },
};

function mapBandarAbbasCategory(cat: string): BusinessCategory {
  if (cat === 'hospital' || cat === 'clinic') return 'hospital';
  if (cat === 'doctor' || cat === 'medical_building') return 'doctor';
  if (cat === 'pharmacy' || cat === 'dental') return 'pharmacy';
  if (cat === 'store' || cat === 'bazaar') return 'market';
  if (cat === 'restaurant') return 'restaurant';
  if (cat === 'hotel') return 'hotel';
  return 'service';
}

const BANDAR_ABBAS_MAPPED_BUSINESSES: RegisteredBusiness[] = BANDAR_ABBAS_DIRECTORY_ENTRIES.filter(
  (entry) => entry.category !== 'hotel'
).map((entry) => {
  const mappedCategory = mapBandarAbbasCategory(entry.category);
  return {
    id: entry.id,
    name: entry.nameFa,
    category: mappedCategory,
    categoryLabelFa: entry.categoryLabelFa,
    city: entry.city,
    description: `${entry.specialtyFa} — ${entry.descriptionFa}`,
    address: entry.addressFa,
    phone: entry.phone || undefined,
    lat: entry.lat,
    lon: entry.lon,
    amenities: entry.amenitiesFa,
    source: 'verified' as const,
  };
});

export const BASE_HORMOZGAN_BUSINESSES: RegisteredBusiness[] = [
  ...HORMOZGAN_STAYS_CATALOG.map((stay) => ({
    id: stay.id,
    name: stay.nameFa,
    category: (stay.kind === 'hotel' ? 'hotel' : 'ecolodge') as BusinessCategory,
    categoryLabelFa: stay.kind === 'hotel' ? 'هتل و اقامتگاه' : 'بوم‌گردی سنتی',
    city: stay.cityFa,
    description: stay.summaryFa,
    address: stay.districtFa,
    lat: stay.lat,
    lon: stay.lon,
    amenities: stay.amenitiesFa,
    source: 'verified' as const,
  })),
  ...BANDAR_ABBAS_MAPPED_BUSINESSES,
  {
    id: 'biz-bnd-shabhaye-bandar',
    name: 'رستوران سنتی شب‌های بندر',
    category: 'restaurant',
    categoryLabelFa: 'رستوران و غذاخوری',
    city: 'بندرعباس',
    description: 'قلیه‌ماهی، میگو و غذاهای محلی اصیل خلیج فارس',
    address: 'بلوار ساحلی بندرعباس',
    lat: 27.1812,
    lon: 56.2785,
    source: 'verified',
  },
  {
    id: 'biz-qeshm-cafe',
    name: 'کافه و قهوه‌خانه ساحلی قشم',
    category: 'cafe',
    categoryLabelFa: 'کافه و کافی‌شاپ',
    city: 'قشم',
    description: 'چای کرک بندری، قهوه عربی و دسر سنتی',
    address: 'پارک زیتون جزیره قشم',
    lat: 26.9384,
    lon: 56.2651,
    source: 'verified',
  },
  {
    id: 'biz-minab-bank',
    name: 'بانک ملی مرکزی میناب',
    category: 'bank',
    categoryLabelFa: 'بانک و امور مالی',
    city: 'میناب',
    description: 'خدمات بانکی، ارزی و تسهیلات تجاری شرق استان',
    address: 'میدان شهدا، مرکز میناب',
    lat: 27.1319,
    lon: 57.0842,
    source: 'verified',
  },
  {
    id: 'biz-hormuz-mosque',
    name: 'مسجد جامع و تاریخی جزیره هرمز',
    category: 'religious',
    categoryLabelFa: 'مسجد و اماکن مذهبی',
    city: 'جزیره هرمز',
    description: 'مسجد تاریخی با معماری اصیل اسلامی و بومی',
    address: 'بافت قدیم جزیره هرمز',
    lat: 27.0928,
    lon: 56.4581,
    source: 'verified',
  },
  {
    id: 'biz-lengeh-auto',
    name: 'تعمیرگاه تخصصی خودرو و تعویض روغنی',
    category: 'auto',
    categoryLabelFa: 'خدمات خودرو و امداد',
    city: 'بندرلنگه',
    description: 'مکانیکی، تعویض روغن موتور و فیلتر، تنظیم موتور',
    address: 'بلوار ورودی بندرلنگه',
    lat: 26.5642,
    lon: 54.8891,
    source: 'verified',
  },
  {
    id: 'biz-kish-gold',
    name: 'مجتمع طلا و جواهر کیش',
    category: 'market',
    categoryLabelFa: 'بازار، طلا و صنایع دستی',
    city: 'جزیره کیش',
    description: 'بورس طلا، زیورآلات، سکه و جواهرات',
    address: 'مرکز تجاری کیش',
    lat: 26.5372,
    lon: 54.0114,
    source: 'verified',
  },
  {
    id: 'biz-bnd-oziha',
    name: 'بازار سنتی اوزی‌ها',
    category: 'market',
    categoryLabelFa: 'بازار، طلا و صنایع دستی',
    city: 'بندرعباس',
    description: 'ادویه‌جات اصیل، پارچه و صنایع دستی هرمزگان',
    address: 'مرکز شهر بندرعباس',
    lat: 27.1865,
    lon: 56.2712,
    source: 'verified',
  },
  {
    id: 'biz-bastak-sweets',
    name: 'بازارچه سنتی و شیرینی‌پزی محلی بستک',
    category: 'market',
    categoryLabelFa: 'بازار، طلا و صنایع دستی',
    city: 'بستک',
    description: 'مهیاوه اصیل، نان رگاگ، ادویه و صنایع دستی اچمی',
    address: 'مجاورت کاروانسرای بستک',
    lat: 27.1986,
    lon: 54.3679,
    source: 'verified',
  },
  {
    id: 'biz-jenah-handicrafts',
    name: 'مرکز گلابتون‌دوزی و سوغات سنتی جناح',
    category: 'service',
    categoryLabelFa: 'اصناف و خدمات دیگر',
    city: 'جناح',
    description: 'عرضه صنایع دستی بانوان جناح، خوس‌دوزی و کلوچه محلی',
    address: 'مرکز شهر جناح',
    lat: 27.0261,
    lon: 54.2752,
    source: 'verified',
  },
  {
    id: 'biz-kong-cafe',
    name: 'کافه ساحلی ناخدا و موزه دریایی کنگ',
    category: 'cafe',
    categoryLabelFa: 'کافه و کافی‌شاپ',
    city: 'بندر کنگ',
    description: 'قهوه عربی، چای کرک و چشم‌انداز مستقیم لنج‌های چوبی',
    address: 'اسکله قدیم بندر کنگ',
    lat: 26.5879,
    lon: 54.9401,
    source: 'verified',
  },
  {
    id: 'biz-jask-vet',
    name: 'پت‌شاپ و کلینیک دامپزشکی جاسک',
    category: 'service',
    categoryLabelFa: 'اصناف و خدمات دیگر',
    city: 'جاسک',
    description: 'غذای حیوانات خانگی، لوازم و خدمات دامپزشکی شرق استان',
    address: 'بلوار ساحلی بندر جاسک',
    lat: 25.6472,
    lon: 57.7721,
    source: 'verified',
  },
];

export const BUSINESS_STORAGE_KEY = 'hdp_user_businesses_v1';

export function loadUserBusinesses(): RegisteredBusiness[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BUSINESS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RegisteredBusiness =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.lat === 'number' &&
        typeof item.lon === 'number' &&
        item.lat >= 25.0 &&
        item.lat <= 28.6 &&
        item.lon >= 52.5 &&
        item.lon <= 59.5
    );
  } catch {
    return [];
  }
}

export function saveUserBusinesses(items: RegisteredBusiness[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BUSINESS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeAllBusinesses(userItems: RegisteredBusiness[]): RegisteredBusiness[] {
  return [...userItems, ...BASE_HORMOZGAN_BUSINESSES];
}

export function filterBusinesses(
  items: RegisteredBusiness[],
  category: BusinessCategory | 'all',
  city: string,
  searchQuery: string
): RegisteredBusiness[] {
  const q = searchQuery.trim().toLowerCase();
  return items.filter((b) => {
    if (category !== 'all' && b.category !== category) return false;
    if (city !== 'all' && b.city !== city) return false;
    if (!q) return true;
    return (
      b.name.toLowerCase().includes(q) ||
      b.city.toLowerCase().includes(q) ||
      b.categoryLabelFa.toLowerCase().includes(q) ||
      b.description.toLowerCase().includes(q) ||
      (b.address ?? '').toLowerCase().includes(q)
    );
  });
}

export function buildBusinessesCsv(items: RegisteredBusiness[]): string {
  const safeCell = (val: string | number | undefined) => {
    const raw = String(val ?? '').replace(/\r?\n/g, ' ').trim();
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = ['id', 'name', 'category', 'city', 'lat', 'lon', 'address', 'phone', 'source'].join(',');
  const rows = items.map((b) =>
    [
      safeCell(b.id),
      safeCell(b.name),
      safeCell(b.categoryLabelFa),
      safeCell(b.city),
      safeCell(b.lat),
      safeCell(b.lon),
      safeCell(b.address),
      safeCell(b.phone),
      safeCell(b.source),
    ].join(',')
  );
  return `\uFEFF${[header, ...rows].join('\n')}`;
}
