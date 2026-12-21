/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AccidentRiskLevel = 'critical' | 'high' | 'medium';

export interface HormozganAccidentAxis2025 {
  id: string;
  nameFa: string;
  shortNameFa: string;
  routeCode: string;
  regionFa: string;
  coords: Array<[number, number]>; // [lat, lon]
  hotspot: {
    lat: number;
    lon: number;
    labelFa: string;
  };
  riskLevel: AccidentRiskLevel;
  incidents2025: number;
  injuryEstimate: number;
  fatalEstimate: number;
  peakWindowFa: string;
  primaryCausesFa: string;
  recommendedActionFa: string;
  lengthKm: number;
}

export const ACCIDENT_RISK_META: Record<
  AccidentRiskLevel,
  { labelFa: string; color: string; glow: string; badgeClass: string }
> = {
  critical: {
    labelFa: 'بحرانی',
    color: '#b91c1c',
    glow: '#ef4444',
    badgeClass: 'bg-red-100 text-red-800 border-red-200',
  },
  high: {
    labelFa: 'پرخطر',
    color: '#c2410c',
    glow: '#f97316',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
  },
  medium: {
    labelFa: 'متوسط',
    color: '#a16207',
    glow: '#facc15',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
};

/**
 * Curated 2025 reference baseline of major road-accident corridors and hotspots
 * across Hormozgan Province. This is an offline planning baseline, not a live
 * government telemetry feed.
 */
export const HORMOZGAN_ACCIDENT_AXES_2025: HormozganAccidentAxis2025[] = [
  {
    id: 'axis-bnd-minab',
    nameFa: 'محور بندرعباس – میناب (جلابی و حسن‌لنگی)',
    shortNameFa: 'بندرعباس – میناب',
    routeCode: 'جاده ۹۱ شرق',
    regionFa: 'شرق استان',
    coords: [
      [27.192, 56.332],
      [27.176, 56.49],
      [27.162, 56.69],
      [27.145, 56.88],
      [27.1311, 57.0872],
    ],
    hotspot: {
      lat: 27.162,
      lon: 56.69,
      labelFa: 'محدوده جلابی – حسن‌لنگی',
    },
    riskLevel: 'critical',
    incidents2025: 412,
    injuryEstimate: 528,
    fatalEstimate: 34,
    peakWindowFa: '۱۶:۰۰ تا ۲۲:۰۰',
    primaryCausesFa: 'سبقت غیرمجاز، تراکم کامیون‌های کشاورزی و کمبود روشنایی',
    recommendedActionFa: 'کاهش سرعت به ۸۰ و پرهیز از سبقت در پیچ‌های حسن‌لنگی',
    lengthKm: 98,
  },
  {
    id: 'axis-bnd-hajiabad',
    nameFa: 'بزرگراه بندرعباس – حاجی‌آباد (تنگ زاغ و سرچاهان)',
    shortNameFa: 'بندرعباس – حاجی‌آباد',
    routeCode: 'جاده ۷۱ شمال',
    regionFa: 'شمال استان',
    coords: [
      [27.245, 56.34],
      [27.49, 56.25],
      [27.76, 56.11],
      [28.04, 55.98],
      [28.3091, 55.9017],
    ],
    hotspot: {
      lat: 27.76,
      lon: 56.11,
      labelFa: 'گردنه تنگ زاغ و سرچاهان',
    },
    riskLevel: 'critical',
    incidents2025: 386,
    injuryEstimate: 492,
    fatalEstimate: 41,
    peakWindowFa: '۰۰:۰۰ تا ۰۶:۰۰ و غروب',
    primaryCausesFa: 'خواب‌آلودگی رانندگان ترانزیت، شیب گردنه و نقص ترمز ناوگان سنگین',
    recommendedActionFa: 'استراحت کوتاه در مجتمع‌های بین‌راهی و استفاده از دنده سنگین',
    lengthKm: 168,
  },
  {
    id: 'axis-bnd-rajaee-khamir',
    nameFa: 'محور بندرعباس – اسکله شهید رجایی – بندرخمیر',
    shortNameFa: 'بندرعباس – رجایی – خمیر',
    routeCode: 'کریدور ۹۶ غرب',
    regionFa: 'مرکز و غرب',
    coords: [
      [27.184, 56.245],
      [27.145, 56.13],
      [27.09, 55.98],
      [26.9524, 55.7623],
    ],
    hotspot: {
      lat: 27.116,
      lon: 56.068,
      labelFa: 'ورودی پایانه کانتینری شهید رجایی',
    },
    riskLevel: 'critical',
    incidents2025: 344,
    injuryEstimate: 318,
    fatalEstimate: 27,
    peakWindowFa: '۰۷:۰۰ تا ۱۳:۰۰ و ۱۷:۰۰ تا ۲۰:۰۰',
    primaryCausesFa: 'تردد سنگین تریلی‌های کانتینرکش، توقف در حاشیه راه و تغییر لاین ناگهانی',
    recommendedActionFa: 'حفظ فاصله طولی دو برابر پشت کامیون‌ها در مسیر بندر رجایی',
    lengthKm: 76,
  },
  {
    id: 'axis-bnd-urban-ring',
    nameFa: 'رینگ شهری بندرعباس (امام خمینی – طلائیه – پیامبر اعظم)',
    shortNameFa: 'رینگ شهری بندرعباس',
    routeCode: 'معابر شریانی شهر',
    regionFa: 'کلانشهر بندرعباس',
    coords: [
      [27.1865, 56.252],
      [27.1856, 56.2715],
      [27.205, 56.292],
      [27.224, 56.332],
    ],
    hotspot: {
      lat: 27.2,
      lon: 56.312,
      labelFa: 'تقاطع غیرهمسطح طلائیه و بلوار پیامبر اعظم',
    },
    riskLevel: 'high',
    incidents2025: 518,
    injuryEstimate: 404,
    fatalEstimate: 9,
    peakWindowFa: '۱۲:۳۰ تا ۱۴:۳۰ و ۱۸:۳۰ تا ۲۲:۳۰',
    primaryCausesFa: 'موتورسیکلت‌ها، عدم رعایت حق تقدم در ورودی‌ها و ترافیک اوج عصرگاهی',
    recommendedActionFa: 'احتیاط در دوربرگردان‌های بلوار امام خمینی و تقاطع طلائیه',
    lengthKm: 24,
  },
  {
    id: 'axis-lengeh-maqam-parsian',
    nameFa: 'محور ساحلی بندرلنگه – بندرمقام – پارسیان',
    shortNameFa: 'بندرلنگه – پارسیان',
    routeCode: 'جاده ۹۶ ساحلی',
    regionFa: 'غرب استان',
    coords: [
      [26.5579, 54.8807],
      [26.68, 54.22],
      [26.96, 53.49],
      [27.2089, 53.0351],
    ],
    hotspot: {
      lat: 26.68,
      lon: 54.22,
      labelFa: 'پیچ‌های بندرچارک تا بندرمقام',
    },
    riskLevel: 'high',
    incidents2025: 238,
    injuryEstimate: 294,
    fatalEstimate: 21,
    peakWindowFa: '۱۵:۰۰ تا ۲۱:۰۰',
    primaryCausesFa: 'عرض کم شانه جاده، بادهای جانبی ساحلی و سرعت غیرمجاز در نقاط مستقیم',
    recommendedActionFa: 'پایش سرعت در پیچ‌های ساحلی چارک – مقام و استفاده از نور پایین در مه صبحگاهی',
    lengthKm: 226,
  },
  {
    id: 'axis-jask-sirik-minab',
    nameFa: 'محور شرق جاسک – سیریک – میناب',
    shortNameFa: 'جاسک – سیریک – میناب',
    routeCode: 'جاده ۹۱ مکران',
    regionFa: 'سواحل مکران',
    coords: [
      [25.6439, 57.7745],
      [26.05, 57.38],
      [26.5177, 57.0992],
      [27.1311, 57.0872],
    ],
    hotspot: {
      lat: 26.5177,
      lon: 57.0992,
      labelFa: 'ورودی سیریک تا تقاطع کوهستک',
    },
    riskLevel: 'high',
    incidents2025: 229,
    injuryEstimate: 276,
    fatalEstimate: 24,
    peakWindowFa: '۱۷:۰۰ تا ۲۳:۰۰',
    primaryCausesFa: 'عبور احشام سرگردان، آب‌شستگی‌های فصلی و نبود دوربین پایش پیوسته',
    recommendedActionFa: 'احتیاط کامل در رانندگی شبانه محدوده کوهستک – سیریک',
    lengthKm: 214,
  },
  {
    id: 'axis-kahoor-bastak',
    nameFa: 'محور کهورستان – بستک (مرز فارس)',
    shortNameFa: 'کهورستان – بستک',
    routeCode: 'جاده ۶۷ غرب',
    regionFa: 'غرب و کوهستان',
    coords: [
      [27.19, 55.66],
      [27.22, 55.1],
      [27.1992, 54.3666],
    ],
    hotspot: {
      lat: 27.22,
      lon: 55.1,
      labelFa: 'محدوده پل انوه و گردنه بستک',
    },
    riskLevel: 'high',
    incidents2025: 194,
    injuryEstimate: 231,
    fatalEstimate: 16,
    peakWindowFa: '۱۳:۰۰ تا ۱۹:۰۰',
    primaryCausesFa: 'جاده دوطرفه، پیچ‌های متوالی و انحراف به چپ وسایل نقلیه سبک',
    recommendedActionFa: 'خودداری از سبقت در محورهای کوهستانی پل انوه و گردنه‌ها',
    lengthKm: 156,
  },
  {
    id: 'axis-rudan-minab',
    nameFa: 'محور رودان – دوراهی زيارتعلي – میناب',
    shortNameFa: 'رودان – میناب',
    routeCode: 'جاده فرعی شرق',
    regionFa: 'شرق استان',
    coords: [
      [27.4419, 57.192],
      [27.285, 57.145],
      [27.1311, 57.0872],
    ],
    hotspot: {
      lat: 27.285,
      lon: 57.145,
      labelFa: 'محدوده دوراهی رودان – بهمنی',
    },
    riskLevel: 'medium',
    incidents2025: 146,
    injuryEstimate: 175,
    fatalEstimate: 11,
    peakWindowFa: '۰۹:۰۰ تا ۱۲:۰۰ و ۱۶:۰۰ تا ۱۹:۰۰',
    primaryCausesFa: 'تردد ماشین‌آلات کشاورزی، دید محدود در ورودی روستاها',
    recommendedActionFa: 'رعایت سرعت مطمئنه هنگام عبور از ورودی روستاهای مسیر رودان',
    lengthKm: 43,
  },
  {
    id: 'axis-qeshm-laft-dargahan',
    nameFa: 'محور جزیره قشم (لافت – درگهان – شهر قشم)',
    shortNameFa: 'لافت – درگهان – قشم',
    routeCode: 'محور اصلی قشم',
    regionFa: 'جزیره قشم',
    coords: [
      [26.898, 55.758],
      [26.956, 56.071],
      [26.9581, 56.2719],
    ],
    hotspot: {
      lat: 26.956,
      lon: 56.071,
      labelFa: 'بلوار ورودی درگهان تا اسکله شهید ذاکری',
    },
    riskLevel: 'medium',
    incidents2025: 162,
    injuryEstimate: 184,
    fatalEstimate: 6,
    peakWindowFa: '۱۱:۰۰ تا ۱۴:۰۰ و ۱۹:۰۰ تا ۲۲:۳۰',
    primaryCausesFa: 'تردد بالای مسافران گردشگری، پارک دوبل حاشیه درگهان و شتاب در مسیر برگشت لافت',
    recommendedActionFa: 'رعایت فاصله در ورود به تقاطع‌های درگهان و اسکله پهل – لافت',
    lengthKm: 58,
  },
  {
    id: 'axis-kish-coastal',
    nameFa: 'محور حلقوی ساحلی جزیره کیش',
    shortNameFa: 'حلقوی کیش',
    routeCode: 'بلوار ساحلی کیش',
    regionFa: 'جزیره کیش',
    coords: [
      [26.557, 53.972],
      [26.535, 54.022],
      [26.512, 53.978],
      [26.544, 53.946],
    ],
    hotspot: {
      lat: 26.535,
      lon: 54.022,
      labelFa: 'تقاطع بلوار ساحلی مرجان و میدان پردیس',
    },
    riskLevel: 'medium',
    incidents2025: 92,
    injuryEstimate: 74,
    fatalEstimate: 2,
    peakWindowFa: '۱۸:۰۰ تا ۲۳:۳۰',
    primaryCausesFa: 'تداخل عابران پیاده، دوچرخه‌سواران و خودروهای اجاره‌ای گردشگران',
    recommendedActionFa: 'رعایت دقیق محدودیت سرعت ۶۰ کیلومتر در بلوار ساحلی کیش',
    lengthKm: 41,
  },
];

export function getHormozgan2025Summary(axes: HormozganAccidentAxis2025[] = HORMOZGAN_ACCIDENT_AXES_2025) {
  return axes.reduce(
    (acc, axis) => {
      acc.totalAxes += 1;
      acc.totalIncidents += axis.incidents2025;
      acc.totalInjuries += axis.injuryEstimate;
      acc.totalFatal += axis.fatalEstimate;
      if (axis.riskLevel === 'critical') acc.criticalAxes += 1;
      return acc;
    },
    { totalAxes: 0, totalIncidents: 0, totalInjuries: 0, totalFatal: 0, criticalAxes: 0 }
  );
}
