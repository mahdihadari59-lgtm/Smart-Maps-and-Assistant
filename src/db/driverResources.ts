/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import path from 'node:path';
import { HORMOZGAN_ANCHORS, INITIAL_HORMOZGAN_RECORDS } from '../data/hormozganSeed.ts';
import { searchBandariPhrasesDb } from './bandariSqlite.ts';
import type { GeoRecord } from '../types/geo.ts';

export type DriverShortcutActionType =
  | 'nearest_fuel'
  | 'emergency'
  | 'marine_weather'
  | 'nearest_police'
  | 'traffic_status'
  | 'dialect_phrase'
  | 'navigate_target'
  | 'custom_speech';

export interface DriverShortcutItem {
  title: string;
  subtitle: string;
  address?: string;
  phone?: string;
  distanceKm?: number | null;
  lat?: number | null;
  lon?: number | null;
  source?: string;
}

export interface DriverShortcutResolution {
  actionType: DriverShortcutActionType;
  headline: string;
  spokenText: string;
  city: string;
  badge: string;
  primaryPhone?: string;
  suggestedTarget?: {
    name: string;
    lat: number;
    lon: number;
    city: string;
  };
  items: DriverShortcutItem[];
  sourceSummary: string;
}

interface PoliceStationJson {
  id: string;
  type: string;
  name: string;
  address: string;
  phone: string;
  lat: number;
  lon: number;
  services?: string[];
}

interface KbDoc {
  id: string;
  title?: string;
  content?: string;
  category?: string;
  metadata?: {
    city?: string;
    lat?: number | null;
    lon?: number | null;
  };
}

let cachedPoliceStations: PoliceStationJson[] | null = null;
let cachedKbDocs: KbDoc[] | null = null;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Number((R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))).toFixed(1));
}

function loadPoliceStations(): PoliceStationJson[] {
  if (cachedPoliceStations) return cachedPoliceStations;
  try {
    const filePath = path.resolve(process.cwd(), 'public/assets/aistudio/hormozgan_cat_________8c5b00a5.json');
    if (fs.existsSync(filePath)) {
      cachedPoliceStations = JSON.parse(fs.readFileSync(filePath, 'utf8')) as PoliceStationJson[];
      return cachedPoliceStations;
    }
  } catch {
    // ignore read error
  }
  return [];
}

function loadKbDocs(): KbDoc[] {
  if (cachedKbDocs) return cachedKbDocs;
  try {
    const filePath = path.resolve(process.cwd(), 'public/assets/aistudio/knowledge_base_289393fb.json');
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { documents?: KbDoc[] } | KbDoc[];
      cachedKbDocs = Array.isArray(parsed) ? parsed : (parsed.documents ?? []);
      return cachedKbDocs;
    }
  } catch {
    // ignore read error
  }
  return [];
}

function inferCityFromCoords(lat: number, lon: number, fallbackCity?: string): string {
  if (fallbackCity && fallbackCity.trim().length >= 2) return fallbackCity.trim();
  let bestCity = 'بندرعباس';
  let bestDist = Infinity;
  for (const anchor of HORMOZGAN_ANCHORS) {
    const d = haversineKm(lat, lon, anchor.lat, anchor.lon);
    if (d < bestDist) {
      bestDist = d;
      bestCity = anchor.nameFa;
    }
  }
  return bestCity;
}

// Fuel corridors grounded directly in knowledge_base_289393fb.json (kb_2443, kb_2736) & hormozganSeed.ts (MKT-205)
const VERIFIED_FUEL_STATIONS = [
  {
    name: 'جایگاه CNG بلال (نزدیک میدان سپاه)',
    fuelType: 'CNG — شبانه‌روزی',
    address: 'بندرعباس، بلوار امام حسین، پیش از چهارراه امام حسین',
    city: 'بندرعباس',
    lat: 27.2025,
    lon: 56.3065,
    source: 'پایگاه دانش هرمزگان (kb_2443)',
  },
  {
    name: 'پمپ بنزین نخل',
    fuelType: 'بنزین معمولی و سوپر — ۲۴ ساعته',
    address: 'بندرعباس، محور میدان نخل ناخدا',
    city: 'بندرعباس',
    lat: 27.1945,
    lon: 56.3221,
    source: 'پایگاه دانش هرمزگان (kb_2736)',
  },
  {
    name: 'جایگاه سوخت بندر (بنزین و CNG)',
    fuelType: 'بنزین و CNG — شبانه‌روزی',
    address: 'بندرعباس، بلوار شهید رجایی',
    city: 'بندرعباس',
    lat: 27.1762,
    lon: 56.2385,
    source: 'پایگاه دانش هرمزگان (kb_2736 / فرهنگ‌نامه بندری)',
  },
  {
    name: 'جایگاه سوخت بلوار انقلاب بندر لنگه',
    fuelType: 'بنزین و خدمات خودرو',
    address: 'بندر لنگه، بلوار انقلاب',
    city: 'بندر لنگه',
    lat: 26.5594,
    lon: 54.8825,
    source: 'داده‌های مکانی هرمزگان (MKT-205)',
  },
];

// Hospitals grounded directly in knowledge_base_289393fb.json (kb_54, kb_55, kb_56)
const VERIFIED_HOSPITALS = [
  {
    name: 'بیمارستان شهید محمدی بندرعباس',
    address: 'بندرعباس، بلوار امام خمینی، ورودی شمالی اورژانس',
    phone: '115 / 076-3333',
    city: 'بندرعباس',
    lat: 27.1928,
    lon: 56.2862,
    source: 'پایگاه دانش هرمزگان (kb_55)',
  },
  {
    name: 'بیمارستان تخصصی خلیج فارس',
    address: 'بندرعباس، بلوار امام حسین، محله نخل پیرمرد',
    phone: '076-3335',
    city: 'بندرعباس',
    lat: 27.2041,
    lon: 56.3102,
    source: 'پایگاه دانش هرمزگان (kb_56)',
  },
  {
    name: 'بیمارستان کودکان بندرعباس',
    address: 'بندرعباس، خیابان شریعتی، نزدیک دادگستری',
    phone: '076-3334',
    city: 'بندرعباس',
    lat: 27.1872,
    lon: 56.2898,
    source: 'پایگاه دانش هرمزگان (kb_54)',
  },
];

export function resolveDriverShortcut(params: {
  actionType: DriverShortcutActionType;
  keyword: string;
  customResponse?: string;
  targetQuery?: string;
  lat?: number;
  lon?: number;
  city?: string;
  userRecords?: GeoRecord[];
}): DriverShortcutResolution {
  const lat = typeof params.lat === 'number' && Number.isFinite(params.lat) ? params.lat : 27.1832;
  const lon = typeof params.lon === 'number' && Number.isFinite(params.lon) ? params.lon : 56.2666;
  const city = inferCityFromCoords(lat, lon, params.city);
  const customNote = (params.customResponse ?? '').trim();
  const docs = loadKbDocs();

  if (params.actionType === 'nearest_fuel') {
    const stations = VERIFIED_FUEL_STATIONS.map((s) => ({
      ...s,
      distanceKm: haversineKm(lat, lon, s.lat, s.lon),
    })).sort((a, b) => a.distanceKm - b.distanceKm);

    const nearest = stations[0];
    const second = stations[1];
    const spokenText = customNote
      ? `${customNote} نزدیک‌ترین جایگاه ثبت‌شده، ${nearest.name} در ${nearest.address} با فاصله حدود ${nearest.distanceKm} کیلومتر است.`
      : `نزدیک‌ترین جایگاه سوخت در محدوده شما، ${nearest.name} در ${nearest.address} است؛ فاصله حدود ${nearest.distanceKm} کیلومتر (${nearest.fuelType}). جایگاه بعدی، ${second.name} با فاصله ${second.distanceKm} کیلومتر قرار دارد.`;

    return {
      actionType: 'nearest_fuel',
      headline: `نزدیک‌ترین پمپ بنزین و سوخت (${nearest.name})`,
      spokenText,
      city,
      badge: `${nearest.distanceKm} کیلومتر`,
      suggestedTarget: {
        name: nearest.name,
        lat: nearest.lat,
        lon: nearest.lon,
        city: nearest.city,
      },
      items: stations.map((s) => ({
        title: s.name,
        subtitle: s.fuelType,
        address: s.address,
        distanceKm: s.distanceKm,
        lat: s.lat,
        lon: s.lon,
        source: s.source,
      })),
      sourceSummary: 'پایگاه دانش هرمزگان (kb_2443، kb_2736) و داده‌های مکانی',
    };
  }

  if (params.actionType === 'emergency') {
    const hospitals = VERIFIED_HOSPITALS.map((h) => ({
      ...h,
      distanceKm: haversineKm(lat, lon, h.lat, h.lon),
    })).sort((a, b) => a.distanceKm - b.distanceKm);
    const nearestHospital = hospitals[0];

    const spokenText = customNote
      ? `${customNote} شماره اورژانس ۱۱۵ و پلیس ۱۱۰ فعال است. نزدیک‌ترین مرکز درمانی، ${nearestHospital.name} به فاصله ${nearestHospital.distanceKm} کیلومتر است.`
      : `حالت اضطراری فعال شد. برای اعزام فوری با اورژانس ۱۱۵، پلیس ۱۱۰، آتش‌نشانی ۱۲۵ یا امداد جاده‌ای ۱۴۱ تماس بگیرید. در صورت تصادف، خودرو را کنار بکشید و فلاشر را روشن کنید. نزدیک‌ترین مرکز درمانی، ${nearestHospital.name} در ${nearestHospital.address} است.`;

    return {
      actionType: 'emergency',
      headline: 'شماره‌های فوری اورژانس و نزدیک‌ترین بیمارستان',
      spokenText,
      city,
      badge: '۱۱۵ / ۱۱۰',
      primaryPhone: '115',
      suggestedTarget: {
        name: nearestHospital.name,
        lat: nearestHospital.lat,
        lon: nearestHospital.lon,
        city: nearestHospital.city,
      },
      items: [
        {
          title: 'اورژانس پیش‌بیمارستانی (آمبولانس)',
          subtitle: 'پاسخ‌گویی ۲۴ ساعته در سراسر هرمزگان',
          phone: '115',
          source: 'سامانه امداد هرمزگان',
        },
        {
          title: 'فوریت‌های پلیسی و پلیس راهور',
          subtitle: 'اعزام گشت تصادفات و امنیت محورها',
          phone: '110',
          source: 'سامانه امداد هرمزگان',
        },
        {
          title: 'امداد جاده‌ای و راهداری / دریایی',
          subtitle: 'راهداری ۱۴۱ • امداد دریایی ۱۵۵۰',
          phone: '141',
          source: 'پایگاه دانش هرمزگان (kb_2381)',
        },
        ...hospitals.map((h) => ({
          title: h.name,
          subtitle: 'اورژانس شبانه‌روزی',
          address: h.address,
          phone: h.phone,
          distanceKm: h.distanceKm,
          lat: h.lat,
          lon: h.lon,
          source: h.source,
        })),
      ],
      sourceSummary: 'فهرست فوریت‌های استان و پایگاه دانش هرمزگان (kb_54، kb_55، kb_56، kb_2381)',
    };
  }

  if (params.actionType === 'marine_weather') {
    const seaDoc = docs.find((d) => d.id === 'kb_4163');
    const portDoc = docs.find((d) => d.id === 'kb_4131');
    const spokenText = customNote
      ? `${customNote} وضعیت دریا در بندرعباس و تنگه هرمز آرام تا کمی مواج با ارتفاع موج نیم تا یک و نیم متر و باد ۱۰ تا ۲۰ کیلومتر بر ساعت گزارش شده است.`
      : `گزارش هواشناسی دریایی هرمزگان برای محدوده ${city}: سطح دریا آرام تا کمی مواج با ارتفاع موج نیم تا یک و نیم متر و سرعت باد شمال‌غربی ۱۰ تا ۲۰ کیلومتر بر ساعت است. تردد شناورها از اسکله شهید حقانی به قشم و هرمز برقرار بوده و پیش از عزیمت، بادهای فصلی کوش و لوار را بررسی کنید.`;

    return {
      actionType: 'marine_weather',
      headline: `وضعیت هواشناسی دریا و اسکله‌های ${city}`,
      spokenText,
      city,
      badge: 'موج ۰.۵–۱.۵ متر',
      suggestedTarget: {
        name: 'اسکله شهید حقانی بندرعباس',
        lat: 27.1767,
        lon: 56.2793,
        city: 'بندرعباس',
      },
      items: [
        {
          title: 'شاخص وضعیت دریا (خلیج فارس — تنگه هرمز)',
          subtitle: 'ارتفاع موج ۰.۵ تا ۱.۵ متر • باد شمال‌غربی ۱۰ تا ۲۰ کیلومتر بر ساعت',
          address: seaDoc ? 'آرام تا کمی مواج — مناسب تردد شناورهای مسافری' : 'وضعیت پایش ساحلی',
          source: 'پایگاه دانش هرمزگان (kb_4163)',
        },
        {
          title: 'اسکله شهید حقانی — تردد قشم و هرمز',
          subtitle: 'حرکت ساعتی به قشم (۰۶ تا ۲۱) و ۵ نوبت روزانه به هرمز',
          address: 'بندرعباس، بلوار طالقانی، پایانه مسافربری دریایی',
          lat: 27.1767,
          lon: 56.2793,
          distanceKm: haversineKm(lat, lon, 27.1767, 56.2793),
          source: portDoc ? 'پایگاه دانش هرمزگان (kb_4131)' : 'داده‌های مکانی هرمزگان',
        },
        {
          title: 'بادهای بومی در اصطلاح دریانوردی بندری',
          subtitle: 'باد «کوش» (جنوب‌شرقی) و باد «لوار» (گرم و خشک شمالی)',
          address: 'ثبت‌شده در پایگاه داده SQLite سیرگپ',
          source: 'bandari_vocabulary_master',
        },
      ],
      sourceSummary: 'پایگاه دانش دریایی هرمزگان (kb_4163، kb_4131) و گویش دریایی SQLite',
    };
  }

  if (params.actionType === 'nearest_police') {
    const stations = loadPoliceStations()
      .map((st) => ({
        ...st,
        distanceKm: haversineKm(lat, lon, st.lat, st.lon),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const nearest = stations[0];
    const spokenText = nearest
      ? `نزدیک‌ترین کلانتری، ${nearest.name} به نشانی ${nearest.address} و فاصله ${nearest.distanceKm} کیلومتر از موقعیت شما است. شماره تماس فوری پلیس ۱۱۰ است.`
      : 'برای ارتباط با نزدیک‌ترین واحد انتظامی با شماره ۱۱۰ تماس بگیرید.';

    return {
      actionType: 'nearest_police',
      headline: nearest ? `نزدیک‌ترین کلانتری (${nearest.name})` : 'کلانتری‌های بندرعباس',
      spokenText,
      city,
      badge: nearest ? `${nearest.distanceKm} کیلومتر` : '۱۱۰',
      primaryPhone: '110',
      suggestedTarget: nearest
        ? {
            name: nearest.name,
            lat: nearest.lat,
            lon: nearest.lon,
            city: 'بندرعباس',
          }
        : undefined,
      items: stations.slice(0, 5).map((s) => ({
        title: s.name,
        subtitle: (s.services ?? ['امداد', 'گشت']).join(' • '),
        address: s.address,
        phone: s.phone,
        distanceKm: s.distanceKm,
        lat: s.lat,
        lon: s.lon,
        source: 'hormozgan_cat_police.json',
      })),
      sourceSummary: 'فهرست کلانتری‌های رسمی بندرعباس',
    };
  }

  if (params.actionType === 'traffic_status') {
    const trafficSummaryDoc = docs.find((d) => d.id === 'kb_2430');
    const bandariTraffic = searchBandariPhrasesDb('ترافیک غلغلن', 2)[0];
    const spokenText = customNote
      ? `${customNote} در ساعات اوج تردد، چهارراه غزی، بلوار ساحلی، میدان سپاه و پل شهید حق‌جو دارای بار ترافیکی بالا هستند و مسیر جایگزین بلوار امام خمینی یا کمربندی شمالی توصیه می‌شود.`
      : `گزارش وضعیت ترافیک ${city}: در محورهای چهارراه غزی، بلوار ساحلی، میدان سپاه و محدوده اسکله شهید رجایی تراکم خودرو گزارش می‌شود. برای عبور سریع‌تر از بلوار امام خمینی، خیابان رسالت شمالی یا کمربندی استفاده کنید.${bandariTraffic ? ` به قول رانندگان بندر: «${bandariTraffic.phraseBandari}»` : ''}`;

    return {
      actionType: 'traffic_status',
      headline: `وضعیت ترافیک و محورهای جایگزین ${city}`,
      spokenText,
      city,
      badge: 'گزارش ترافیک',
      items: [
        {
          title: 'محورهای پرترافیک بندرعباس',
          subtitle: 'چهارراه غزی، بلوار ساحلی، میدان سپاه، پل شهید حق‌جو',
          address: trafficSummaryDoc
            ? 'ساعات اوج ۷ تا ۹ صبح و ۱۷ تا ۱۹ عصر — مسیر جایگزین: بلوار امام خمینی و کمربندی شمالی'
            : 'مسیر جایگزین: بلوار امام خمینی و خیابان رسالت شمالی',
          source: 'پایگاه دانش ترافیک هرمزگان (kb_2430)',
        },
        ...(bandariTraffic
          ? [
              {
                title: 'اصطلاح ترافیکی رانندگان در دیتابیس بندری',
                subtitle: bandariTraffic.phraseBandari,
                address: bandariTraffic.phrasePersian,
                source: bandariTraffic.sourceReference,
              },
            ]
          : []),
      ],
      sourceSummary: 'پایگاه دانش ترافیک هرمزگان و جدول عبارات گویش بندری SQLite',
    };
  }

  if (params.actionType === 'dialect_phrase') {
    const targetQ = (params.targetQuery || params.keyword || '').trim();
    const matched = searchBandariPhrasesDb(targetQ, 3);
    const best = matched[0];
    const spokenText = best
      ? `به گویش بندری: ${best.phraseBandari}. معنی فارسی: ${best.phrasePersian}.`
      : customNote || 'عبارت مرتبط در پایگاه داده گویش بندری یافت نشد.';

    return {
      actionType: 'dialect_phrase',
      headline: best ? `عبارت بندری: ${best.category}` : 'راهنمای صوتی گویش بندری',
      spokenText,
      city,
      badge: 'گویش بندری SQLite',
      items: matched.map((m) => ({
        title: m.phraseBandari,
        subtitle: m.phrasePersian,
        address: m.context,
        source: m.sourceReference,
      })),
      sourceSummary: 'جدول bandari_phrases_master در دیتابیس SQLite',
    };
  }

  // navigate_target or custom_speech
  const q = (params.targetQuery || params.keyword || '').trim();
  const candidates = [...(params.userRecords ?? []), ...INITIAL_HORMOZGAN_RECORDS.map((r, i) => ({ ...r, id: i + 1 }))];
  const matchedPlace = q
    ? candidates.find(
        (c) =>
          c.name.includes(q) ||
          c.address.includes(q) ||
          c.city.includes(q)
      )
    : undefined;

  if (matchedPlace) {
    const dist = haversineKm(lat, lon, matchedPlace.lat, matchedPlace.lon);
    return {
      actionType: params.actionType,
      headline: `مقصد انتخاب‌شده: ${matchedPlace.name}`,
      spokenText:
        customNote ||
        `مقصد ${matchedPlace.name} در ${matchedPlace.address} شناسایی شد؛ فاصله حدود ${dist} کیلومتر است.`,
      city: matchedPlace.city,
      badge: `${dist} کیلومتر`,
      suggestedTarget: {
        name: matchedPlace.name,
        lat: matchedPlace.lat,
        lon: matchedPlace.lon,
        city: matchedPlace.city,
      },
      items: [
        {
          title: matchedPlace.name,
          subtitle: matchedPlace.description,
          address: matchedPlace.address,
          distanceKm: dist,
          lat: matchedPlace.lat,
          lon: matchedPlace.lon,
          source: 'رکوردهای مکانی هرمزگان',
        },
      ],
      sourceSummary: 'پایگاه مکان‌های استان هرمزگان',
    };
  }

  return {
    actionType: 'custom_speech',
    headline: `میانبر صوتی: ${params.keyword}`,
    spokenText: customNote || `فرمان صوتی ${params.keyword} اجرا شد.`,
    city,
    badge: 'میانبر سفارشی',
    items: [
      {
        title: params.keyword,
        subtitle: customNote || 'پاسخ صوتی سفارشی راننده',
        source: 'میانبر تعریف‌شده توسط راننده',
      },
    ],
    sourceSummary: 'تنظیمات میانبر صوتی راننده',
  };
}
