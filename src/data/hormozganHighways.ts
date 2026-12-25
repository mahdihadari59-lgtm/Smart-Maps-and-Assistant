/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type HighwaySector = 'center' | 'east' | 'west' | 'north' | 'islands';

export interface HormozganHighway {
  id: string;
  nameFa: string;
  shortNameFa: string;
  sector: HighwaySector;
  sectorLabelFa: string;
  lat: number;
  lon: number;
  lengthKm: number;
  typicalHazardFa: string;
}

export const HORMOZGAN_HIGHWAYS: HormozganHighway[] = [
  {
    id: 'hw-bnd-minab',
    nameFa: 'بندرعباس - میناب',
    shortNameFa: 'بندر - میناب',
    sector: 'east',
    sectorLabelFa: 'شرق استان',
    lat: 27.1495,
    lon: 56.6952,
    lengthKm: 98,
    typicalHazardFa: 'تردد سنگین کامیون و تقاطع‌های پرتردد',
  },
  {
    id: 'hw-bnd-sirjan',
    nameFa: 'بندرعباس - سیرجان',
    shortNameFa: 'بندر - سیرجان',
    sector: 'north',
    sectorLabelFa: 'شمال (ترانزیتی)',
    lat: 27.7850,
    lon: 56.0850,
    lengthKm: 285,
    typicalHazardFa: 'شیب تند گردنه و ترافیک تریلی‌های ترانزیتی',
  },
  {
    id: 'hw-bnd-lar',
    nameFa: 'بندرعباس - لار - شیراز',
    shortNameFa: 'بندر - لار',
    sector: 'north',
    sectorLabelFa: 'شمال‌غربی',
    lat: 27.3812,
    lon: 55.6914,
    lengthKm: 230,
    typicalHazardFa: 'سبقت غیرمجاز و طوفان شن فصلی',
  },
  {
    id: 'hw-bnd-khamir-lengeh',
    nameFa: 'بندرعباس - بندرخمیر - بندرلنگه',
    shortNameFa: 'بندر - لنگه',
    sector: 'west',
    sectorLabelFa: 'غرب ساحلی',
    lat: 26.8620,
    lon: 55.4320,
    lengthKm: 192,
    typicalHazardFa: 'مه ساحلی و باد جانبی',
  },
  {
    id: 'hw-lengeh-kong',
    nameFa: 'بندرلنگه - بندر کنگ',
    shortNameFa: 'لنگه - کنگ',
    sector: 'west',
    sectorLabelFa: 'غرب ساحلی',
    lat: 26.5785,
    lon: 54.9182,
    lengthKm: 7.4,
    typicalHazardFa: 'تردد ناوگان بندری و بافت تاریخی کنگ',
  },
  {
    id: 'hw-lengeh-charak-maqam',
    nameFa: 'بندرلنگه - چارک - مقام',
    shortNameFa: 'لنگه - چارک',
    sector: 'west',
    sectorLabelFa: 'غرب ساحلی',
    lat: 26.6245,
    lon: 54.5120,
    lengthKm: 78.5,
    typicalHazardFa: 'پیچ‌های ساحلی و کاهش دید در مه صبحگاهی',
  },
  {
    id: 'hw-minab-jask',
    nameFa: 'میناب - سیریک - جاسک',
    shortNameFa: 'میناب - جاسک',
    sector: 'east',
    sectorLabelFa: 'شرق (مکران)',
    lat: 26.3510,
    lon: 57.2840,
    lengthKm: 215,
    typicalHazardFa: 'مسیر طولانی ساحلی و آبگرفتگی فصلی',
  },
  {
    id: 'hw-rajai-belt',
    nameFa: 'اسکله شهید رجایی - پیامبر اعظم',
    shortNameFa: 'رجایی - کمربندی',
    sector: 'center',
    sectorLabelFa: 'مرکز بندرعباس',
    lat: 27.1432,
    lon: 56.1180,
    lengthKm: 28,
    typicalHazardFa: 'صف کامیون‌های کانتینری و ساعت اوج عصر',
  },
  {
    id: 'hw-bnd-hajiabad',
    nameFa: 'بندرعباس - حاجی‌آباد',
    shortNameFa: 'بندر - حاجی‌آباد',
    sector: 'north',
    sectorLabelFa: 'شمال استان',
    lat: 28.1100,
    lon: 55.9300,
    lengthKm: 168,
    typicalHazardFa: 'محور کوهستانی و سرعت غیرمجاز',
  },
  {
    id: 'hw-bastak-lengeh',
    nameFa: 'بستک - بندرلنگه',
    shortNameFa: 'بستک - لنگه',
    sector: 'west',
    sectorLabelFa: 'غرب استان',
    lat: 26.9420,
    lon: 54.5980,
    lengthKm: 105,
    typicalHazardFa: 'پیچ‌های کوهستانی و تردد شبانه',
  },
  {
    id: 'hw-parsian-lengeh',
    nameFa: 'پارسیان - مقام - بندرلنگه',
    shortNameFa: 'پارسیان - لنگه',
    sector: 'west',
    sectorLabelFa: 'غربی‌ترین محور',
    lat: 27.0150,
    lon: 53.7820,
    lengthKm: 175,
    typicalHazardFa: 'گردنه‌های ساحلی و فاصله ایستگاه‌های امدادی',
  },
  {
    id: 'hw-qeshm-laft',
    nameFa: 'قشم - درگهان - لافت',
    shortNameFa: 'قشم - لافت',
    sector: 'islands',
    sectorLabelFa: 'جزیره قشم',
    lat: 26.9581,
    lon: 55.9610,
    lengthKm: 56,
    typicalHazardFa: 'صف اسکله لافت و ترافیک گردشگری درگهان',
  },
];

export const QUICK_REPORT_TEMPLATES = [
  {
    labelFa: 'ترافیک سنگین',
    type: 'congestion' as const,
    severity: 'high' as const,
    titleFa: 'ترافیک سنگین و کندی شدید حرکت',
  },
  {
    labelFa: 'تصادف جاده‌ای',
    type: 'accident' as const,
    severity: 'critical' as const,
    titleFa: 'تصادف جاده‌ای و کاهش ظرفیت لاین عبور',
  },
  {
    labelFa: 'مسدودی مسیر',
    type: 'road_closure' as const,
    severity: 'critical' as const,
    titleFa: 'مسدودی موقت محور — نیاز به مسیر جایگزین',
  },
  {
    labelFa: 'مه / خطر دید',
    type: 'hazard' as const,
    severity: 'high' as const,
    titleFa: 'مه غلیظ یا گردوغبار و کاهش دید افقی',
  },
  {
    labelFa: 'دوربین / کنترل سرعت',
    type: 'speed_trap' as const,
    severity: 'low' as const,
    titleFa: 'استقرار کنترل سرعت و پلیس راه در محور',
  },
  {
    labelFa: 'تردد روان (عادی)',
    type: 'congestion' as const,
    severity: 'low' as const,
    titleFa: 'وضعیت محور عادی و تردد روان است',
  },
] as const;

export function findNearestHighway(lat: number, lon: number): HormozganHighway {
  let best = HORMOZGAN_HIGHWAYS[0];
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (const hw of HORMOZGAN_HIGHWAYS) {
    const dLat = hw.lat - lat;
    const dLon = hw.lon - lon;
    const distSq = dLat * dLat + dLon * dLon;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = hw;
    }
  }
  return best;
}
