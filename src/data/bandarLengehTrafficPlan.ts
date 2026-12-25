/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type LengehZoneType =
  | 'arterial'
  | 'coastal'
  | 'historic_restricted'
  | 'heavy_corridor'
  | 'intercity'
  | 'port_terminal';

export type LengehCongestionLevel = 'fluid' | 'moderate' | 'heavy' | 'restricted';

export interface BandarLengehCorridor {
  id: string;
  code: string;
  nameFa: string;
  zoneType: LengehZoneType;
  zoneLabelFa: string;
  lanes: number;
  oneWay: boolean;
  speedLimitKmh: number;
  lengthKm: number;
  peakWindowFa: string;
  heavyVehicleAllowed: boolean;
  congestionLevel: LengehCongestionLevel;
  coords: Array<[number, number]>; // [lat, lon]
  regulationNoteFa: string;
}

export interface BandarLengehBillArticle {
  id: string;
  articleNumber: number;
  titleFa: string;
  categoryFa: string;
  summaryFa: string;
  enforcementHoursFa: string;
  scopeFa: string;
  priority: 'critical' | 'high' | 'medium';
  status: 'active' | 'phased' | 'seasonal';
}

export interface BandarLengehCamera {
  id: string;
  nameFa: string;
  lat: number;
  lon: number;
  cameraTypeFa: string;
  speedLimitKmh: number;
  status: 'online' | 'caution';
  axisCode: string;
}

export const BANDAR_LENGEH_CENTER = {
  lat: 26.5579,
  lon: 54.8807,
  zoom: 13,
  labelFa: 'بندرلنگه (مرکز شهرستان)',
} as const;

/**
 * Curated planning baseline for the Bandar Lengeh municipal traffic bill & layer
 * (لایحه و لایه ترافیکی شهرستان بندرلنگه و بندر کنگ).
 */
export const BANDAR_LENGEH_CORRIDORS: BandarLengehCorridor[] = [
  {
    id: 'BL-COR-01',
    code: 'BL-101',
    nameFa: 'بلوار امام خمینی (شریان مرکزی بندرلنگه)',
    zoneType: 'arterial',
    zoneLabelFa: 'شریان اصلی شهری',
    lanes: 4,
    oneWay: false,
    speedLimitKmh: 50,
    lengthKm: 4.8,
    peakWindowFa: '۰۷:۳۰–۰۹:۳۰ و ۱۸:۰۰–۲۱:۳۰',
    heavyVehicleAllowed: false,
    congestionLevel: 'heavy',
    coords: [
      [26.5648, 54.8662],
      [26.5608, 54.8758],
      [26.5582, 54.8819],
      [26.5565, 54.8894],
    ],
    regulationNoteFa: 'تردد کامیون‌های بالای ۶ تن در ساعات اوج ممنوع؛ پارک دوبل در مجاورت بازار مساح مشمول اعمال قانون است.',
  },
  {
    id: 'BL-COR-02',
    code: 'BL-102',
    nameFa: 'بلوار ساحلی خلیج فارس (پارک دولت تا اسکله شهید مدنی)',
    zoneType: 'coastal',
    zoneLabelFa: 'محور ساحلی و گردشگری',
    lanes: 4,
    oneWay: false,
    speedLimitKmh: 45,
    lengthKm: 5.2,
    peakWindowFa: '۱۷:۳۰–۲۳:۰۰',
    heavyVehicleAllowed: false,
    congestionLevel: 'moderate',
    coords: [
      [26.5495, 54.8675],
      [26.5518, 54.8768],
      [26.5542, 54.8842],
      [26.5568, 54.8928],
    ],
    regulationNoteFa: 'اولویت تردد با عابران پیاده و دوچرخه‌سواران در حاشیه پارک ساحلی؛ کنترل سرعت هوشمند شبانه فعال است.',
  },
  {
    id: 'BL-COR-03',
    code: 'BL-103',
    nameFa: 'بلوار انقلاب اسلامی (ورودی شرقی تا میدان پاسداران)',
    zoneType: 'arterial',
    zoneLabelFa: 'ورودی و توزیع‌کننده شرق',
    lanes: 4,
    oneWay: false,
    speedLimitKmh: 60,
    lengthKm: 3.9,
    peakWindowFa: '۰۷:۰۰–۰۹:۰۰ و ۱۷:۳۰–۲۰:۳۰',
    heavyVehicleAllowed: true,
    congestionLevel: 'moderate',
    coords: [
      [26.5665, 54.8995],
      [26.5624, 54.8902],
      [26.5594, 54.8825],
    ],
    regulationNoteFa: 'مسیر اتصال شرق به مرکز شهر و دسترسی جایگاه سوخت؛ ناوگان سنگین موظف به حرکت از خط سمت راست است.',
  },
  {
    id: 'BL-COR-04',
    code: 'BL-104',
    nameFa: 'بافت تاریخی بازار مساح – عمارت فکری – مسجد ملک بن عباس',
    zoneType: 'historic_restricted',
    zoneLabelFa: 'محدوده کنترل‌شده و یک‌طرفه',
    lanes: 2,
    oneWay: true,
    speedLimitKmh: 30,
    lengthKm: 2.1,
    peakWindowFa: '۱۰:۰۰–۱۳:۰۰ و ۱۷:۳۰–۲۲:۰۰',
    heavyVehicleAllowed: false,
    congestionLevel: 'restricted',
    coords: [
      [26.5581, 54.8801],
      [26.5568, 54.8818],
      [26.5554, 54.8831],
      [26.5546, 54.8812],
    ],
    regulationNoteFa: 'حلقه یک‌طرفه جهت حفاظت از بافت تاریخی و کاهش گره ترافیکی؛ تخلیه بار مغازه‌ها صرفاً از ۲۳:۰۰ تا ۰۶:۳۰ مجاز است.',
  },
  {
    id: 'BL-COR-05',
    code: 'BL-105',
    nameFa: 'محور دسترسی گمرک، انبارها و اسکله شهید مدنی بندرلنگه',
    zoneType: 'port_terminal',
    zoneLabelFa: 'کریدور بندری و دریایی',
    lanes: 4,
    oneWay: false,
    speedLimitKmh: 40,
    lengthKm: 3.4,
    peakWindowFa: '۰۶:۳۰–۱۴:۰۰ و ۱۶:۰۰–۱۹:۰۰',
    heavyVehicleAllowed: true,
    congestionLevel: 'heavy',
    coords: [
      [26.5515, 54.8842],
      [26.5545, 54.8884],
      [26.5584, 54.8942],
      [26.5648, 54.9016],
    ],
    regulationNoteFa: 'صف‌بندی کامیون‌های صادراتی و خودروهای مسافران دریایی جزایر در پارکینگ انتظار پایانه الزامی است.',
  },
  {
    id: 'BL-COR-06',
    code: 'BL-106',
    nameFa: 'محور بندرلنگه – بندر تاریخی کنگ',
    zoneType: 'coastal',
    zoneLabelFa: 'محور ساحلی بین‌شهری',
    lanes: 4,
    oneWay: false,
    speedLimitKmh: 80,
    lengthKm: 7.4,
    peakWindowFa: '۰۸:۰۰–۱۰:۰۰ و ۱۶:۳۰–۲۱:۰۰',
    heavyVehicleAllowed: true,
    congestionLevel: 'fluid',
    coords: [
      [26.5648, 54.9016],
      [26.5785, 54.9182],
      [26.5889, 54.9362],
    ],
    regulationNoteFa: 'تردد شناورها و لنج‌داران کنگ؛ کاهش سرعت در ورودی بافت تاریخی کنگ به ۵۰ کیلومتر بر ساعت.',
  },
  {
    id: 'BL-COR-07',
    code: 'BL-107',
    nameFa: 'کمربندی شمالی و کریدور ترانزیت ناوگان سنگین بندرلنگه',
    zoneType: 'heavy_corridor',
    zoneLabelFa: 'کمربندی و مسیر ترانزیت',
    lanes: 4,
    oneWay: false,
    speedLimitKmh: 85,
    lengthKm: 11.6,
    peakWindowFa: 'تمام ساعات شبانه‌روز',
    heavyVehicleAllowed: true,
    congestionLevel: 'fluid',
    coords: [
      [26.5724, 54.8442],
      [26.5821, 54.8655],
      [26.5844, 54.8895],
      [26.5785, 54.9182],
    ],
    regulationNoteFa: 'مسیر اجباری تمام تریلی‌ها و کشنده‌های ترانزیتی برای جلوگیری از ورود به معابر مرکزی شهر.',
  },
  {
    id: 'BL-COR-08',
    code: 'BL-108',
    nameFa: 'محور ساحلی بندرلنگه – بندر چارک – مقام (جاده ۹۶)',
    zoneType: 'intercity',
    zoneLabelFa: 'محور برون‌شهری ساحلی',
    lanes: 2,
    oneWay: false,
    speedLimitKmh: 90,
    lengthKm: 78.5,
    peakWindowFa: '۱۵:۰۰–۲۱:۰۰ (به‌ویژه در زمان مه ساحلی)',
    heavyVehicleAllowed: true,
    congestionLevel: 'moderate',
    coords: [
      [26.5579, 54.8807],
      [26.5812, 54.7310],
      [26.6245, 54.5120],
      [26.7310, 54.2740],
    ],
    regulationNoteFa: 'در شرایط مه‌گرفتگی و باد جانبی سواحل غربی، حداکثر سرعت مجاز ۶۰ کیلومتر و روشن بودن چراغ‌های مه‌شکن الزامی است.',
  },
];

export const BANDAR_LENGEH_TRAFFIC_BILL: BandarLengehBillArticle[] = [
  {
    id: 'BL-BILL-01',
    articleNumber: 1,
    titleFa: 'منع تردد ناوگان سنگین در هسته مرکزی و هدایت به کمربندی شمالی',
    categoryFa: 'مدیریت ناوگان سنگین',
    summaryFa: 'تردد کامیون‌های بالای ۶ تن، کمپرسی‌ها و تریلی‌ها در بلوار امام خمینی، بلوار ساحلی و خیابان‌های مرکزی بندرلنگه در ساعات اوج ممنوع بوده و هدایت کامل از طریق کمربندی شمالی (BL-107) انجام می‌شود.',
    enforcementHoursFa: '۰۶:۳۰ تا ۲۲:۳۰ هر روز',
    scopeFa: 'بلوار امام خمینی، ساحلی خلیج فارس و بافت مرکزی',
    priority: 'critical',
    status: 'active',
  },
  {
    id: 'BL-BILL-02',
    articleNumber: 2,
    titleFa: 'حلقه یک‌طرفه و محدوده آرام‌سازی ترافیک بافت تاریخی و بازار مساح',
    categoryFa: 'طرح بافت تاریخی',
    summaryFa: 'برای صیانت از بافت تاریخی عمارت فکری، مسجد ملک بن عباس و بازار سنتی مساح، مسیرهای داخلی به‌صورت یک‌طرفه با سرعت حداکثر ۳۰ کیلومتر بر ساعت و منع پارک حاشیه‌ای دوطرفه تنظیم شده‌اند.',
    enforcementHoursFa: 'شبانه‌روزی (تخلیه بار ۲۳:۰۰–۰۶:۳۰)',
    scopeFa: 'محدوده بازار مساح تا عمارت فکری (BL-104)',
    priority: 'high',
    status: 'active',
  },
  {
    id: 'BL-BILL-03',
    articleNumber: 3,
    titleFa: 'ساماندهی صف تردد گمرک، لنج‌داران و پایانه دریایی اسکله شهید مدنی',
    categoryFa: 'ترافیک بندری و دریایی',
    summaryFa: 'توقف و انتظار خودروهای ترانزیتی و مسافران شناورها به مقصد جزایر (کیش، ابوموسی و سیری) صرفاً در پارکینگ انتظار پایانه شهید مدنی مجاز است و انسداد رمپ ورودی اسکله تخلف محسوب می‌شود.',
    enforcementHoursFa: '۰۶:۰۰ تا ۲۱:۰۰',
    scopeFa: 'اسکله شهید مدنی، گمرک و محور دسترسی بندر (BL-105)',
    priority: 'critical',
    status: 'active',
  },
  {
    id: 'BL-BILL-04',
    articleNumber: 4,
    titleFa: 'ایمنی پیاده‌روی و سرعت مطمئنه در بلوار ساحلی خلیج فارس',
    categoryFa: 'ایمنی عابران و گردشگری',
    summaryFa: 'در تمام طول بلوار ساحلی و مقابل پارک دولت بندرلنگه، سرعت مجاز ۴۵ کیلومتر بر ساعت تعیین شده و گذرگاه‌های هم‌سطح عابر پیاده با خط‌کشی برجسته و دوربین پایش می‌شوند.',
    enforcementHoursFa: 'تمام ساعات (تشدید نظارت ۱۷:۳۰–۲۳:۳۰)',
    scopeFa: 'بلوار ساحلی خلیج فارس (BL-102)',
    priority: 'high',
    status: 'active',
  },
  {
    id: 'BL-BILL-05',
    articleNumber: 5,
    titleFa: 'محدودیت سرعت هوشمند و ایمنی مه ساحلی در محور بندرلنگه – چارک – مقام',
    categoryFa: 'ایمنی برون‌شهری و جوی',
    summaryFa: 'در بازه‌های مه‌گرفتگی، گردوغبار یا وزش باد جانبی بالای ۴۰ کیلومتر بر ساعت، سقف سرعت در جاده ساحلی ۹۶ به‌صورت خودکار به ۶۰ کیلومتر بر ساعت کاهش یافته و هشدار صوتی به رانندگان اعلام می‌شود.',
    enforcementHoursFa: 'وابسته به پایش جوی زنده (به‌ویژه بامداد و غروب)',
    scopeFa: 'محور بندرلنگه – چارک – مقام (BL-108)',
    priority: 'critical',
    status: 'seasonal',
  },
  {
    id: 'BL-BILL-06',
    articleNumber: 6,
    titleFa: 'تنظیم ساعات اوج مدارس و مراکز آموزشی شهر بندرلنگه و کنگ',
    categoryFa: 'مدیریت ساعات اوج',
    summaryFa: 'ایجاد محدودیت توقف طولانی مقابل مدارس و هنرستان فنی و حرفه‌ای خلیج فارس در بلوار انقلاب و استقرار پارک حاشیه‌ای کوتاه‌مدت (حداکثر ۵ دقیقه) برای سرویس مدارس.',
    enforcementHoursFa: '۰۷:۰۰–۰۸:۱۵ و ۱۲:۳۰–۱۳:۴۵ (روزهای تحصیلی)',
    scopeFa: 'بلوار انقلاب اسلامی و معابر پیرامون مدارس',
    priority: 'medium',
    status: 'active',
  },
  {
    id: 'BL-BILL-07',
    articleNumber: 7,
    titleFa: 'مدیریت پارکینگ‌های هوشمند حاشیه‌ای و پارک‌سوارهای مرکزی',
    categoryFa: 'ساماندهی توقفگاه',
    summaryFa: 'تأمین دو پارک‌سوار رایگان در حاشیه ورودی شرقی و نزدیک پارک دولت برای هدایت خودروهای مسافران نوروزی و خریداران بازار مساح به‌منظور جلوگیری از قفل شدن مرکز شهر.',
    enforcementHoursFa: 'فاز اول فعال؛ توسعه هوشمندسازی در حال اجرا',
    scopeFa: 'ورودی شرقی، میدان پاسداران و پارک دولت',
    priority: 'medium',
    status: 'phased',
  },
  {
    id: 'BL-BILL-08',
    articleNumber: 8,
    titleFa: 'کریدور اضطراری امداد و دسترسی سریع ۱۱۵، ۱۱۰ و آتش‌نشانی',
    categoryFa: 'ایمنی و امداد',
    summaryFa: 'باز نگه داشتن خط سمت چپ در بلوار امام خمینی و بلوار انقلاب برای تردد آمبولانس و خودروهای امدادی و اتصال دوربین‌های تقاطع‌های کلیدی به سامانه هوشمند پایش ترافیک هرمزگان.',
    enforcementHoursFa: 'شبانه‌روزی (اولویت مطلق)',
    scopeFa: 'تمام شریان‌های اصلی بندرلنگه و مسیر بندر کنگ',
    priority: 'critical',
    status: 'active',
  },
];

export const BANDAR_LENGEH_CAMERAS: BandarLengehCamera[] = [
  {
    id: 'BL-CAM-01',
    nameFa: 'دوربین میدان انقلاب – بلوار امام خمینی',
    lat: 26.5594,
    lon: 54.8825,
    cameraTypeFa: 'نظارت تصویری و پلاک‌خوان',
    speedLimitKmh: 50,
    status: 'online',
    axisCode: 'BL-101',
  },
  {
    id: 'BL-CAM-02',
    nameFa: 'دوربین بلوار ساحلی (پارک دولت بندرلنگه)',
    lat: 26.5521,
    lon: 54.8772,
    cameraTypeFa: 'کنترل سرعت هوشمند',
    speedLimitKmh: 45,
    status: 'online',
    axisCode: 'BL-102',
  },
  {
    id: 'BL-CAM-03',
    nameFa: 'دوربین ورودی اسکله شهید مدنی و گمرک',
    lat: 26.5546,
    lon: 54.8886,
    cameraTypeFa: 'پایش صف ناوگان سنگین',
    speedLimitKmh: 40,
    status: 'caution',
    axisCode: 'BL-105',
  },
  {
    id: 'BL-CAM-04',
    nameFa: 'دوربین ورودی کمربندی شمالی – محور بندر کنگ',
    lat: 26.5785,
    lon: 54.9182,
    cameraTypeFa: 'پلاک‌خوان و کنترل وزن/تردد سنگین',
    speedLimitKmh: 80,
    status: 'online',
    axisCode: 'BL-107',
  },
  {
    id: 'BL-CAM-05',
    nameFa: 'دوربین محور ساحلی بندرلنگه – چارک (پایش مه)',
    lat: 26.6245,
    lon: 54.5120,
    cameraTypeFa: 'کنترل سرعت و سنجش دید افقی',
    speedLimitKmh: 90,
    status: 'caution',
    axisCode: 'BL-108',
  },
];

export const BANDAR_LENGEH_SEED_POIS = [
  {
    sourceId: 'BL-POI-501',
    tableName: 'pois' as const,
    name: 'اسکله مسافربری شهید مدنی بندرلنگه',
    address: 'بندرلنگه، بلوار ساحلی خلیج فارس، پایانه دریایی',
    description: 'پایانه اصلی تردد دریایی بندرلنگه به جزایر کیش، ابوموسی و سیری (مشمول ماده ۳ لایحه ترافیکی)',
    lat: 26.5515,
    lon: 54.8842,
    city: 'بندر لنگه',
    status: 'enriched' as const,
    mapsUri: '',
  },
  {
    sourceId: 'BL-POI-502',
    tableName: 'pois' as const,
    name: 'عمارت تاریخی فکری بندرلنگه',
    address: 'بندرلنگه، خیابان آزادی، محدوده بافت تاریخی',
    description: 'بنای تاریخی با بادگیرهای شاخص خلیج فارس در حلقه یک‌طرفه طرح ترافیک بافت قدیم',
    lat: 26.5562,
    lon: 54.8814,
    city: 'بندر لنگه',
    status: 'enriched' as const,
    mapsUri: '',
  },
  {
    sourceId: 'BL-MKT-503',
    tableName: 'markets' as const,
    name: 'بازار سنتی مساح بندرلنگه',
    address: 'بندرلنگه، بلوار امام خمینی، بافت قدیم بازار',
    description: 'مرکز تجاری سنتی در محدوده آرام‌سازی ترافیکی و تخلیه بار شبانه',
    lat: 26.5581,
    lon: 54.8803,
    city: 'بندر لنگه',
    status: 'enriched' as const,
    mapsUri: '',
  },
  {
    sourceId: 'BL-POI-504',
    tableName: 'pois' as const,
    name: 'بندر تاریخی کنگ (لنگرگاه لنج‌های چوبی)',
    address: 'شهرستان بندرلنگه، شرق شهر، بلوار ساحلی کنگ',
    description: 'بافت تاریخی و اسکله سنتی در محور ساحلی BL-106',
    lat: 26.5889,
    lon: 54.9362,
    city: 'بندر لنگه',
    status: 'enriched' as const,
    mapsUri: '',
  },
  {
    sourceId: 'BL-POI-505',
    tableName: 'pois' as const,
    name: 'گمرک و پایانه صادراتی بندرلنگه',
    address: 'بندرلنگه، بلوار ساحلی شرقی، محدوده اسکله شهید مدنی',
    description: 'هاب گمرکی و صف‌بندی کامیون‌های ترانزیتی متصل به کمربندی شمالی',
    lat: 26.5568,
    lon: 54.8928,
    city: 'بندر لنگه',
    status: 'enriched' as const,
    mapsUri: '',
  },
];
