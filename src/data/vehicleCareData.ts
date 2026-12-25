/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DiagnosticCategory =
  | 'all'
  | 'engine'
  | 'cooling'
  | 'brakes'
  | 'electrical'
  | 'ac'
  | 'suspension';

export interface VehicleFaultItem {
  id: string;
  category: Exclude<DiagnosticCategory, 'all'>;
  symptomFa: string;
  severity: 'critical' | 'warning' | 'info';
  possibleCausesFa: string[];
  immediateActionFa: string;
  hormozganTipFa: string;
}

export interface VehiclePartRecord {
  id: string;
  nameFa: string;
  categoryFa: string;
  intervalKm: number;
  intervalMonths: number;
  lastReplacedKm: number;
  lastReplacedDateIso: string;
  notes?: string;
}

export interface MonthlyServiceTask {
  id: string;
  titleFa: string;
  frequencyLabelFa: string;
  detailFa: string;
  doneForMonth: string | null; // YYYY-MM
}

export const DIAGNOSTIC_CATEGORY_META: Record<
  DiagnosticCategory,
  { labelFa: string }
> = {
  all: { labelFa: 'همه بخش‌ها' },
  engine: { labelFa: 'موتور و سوخت' },
  cooling: { labelFa: 'سیستم خنک‌کننده' },
  brakes: { labelFa: 'ترمز و ایمنی' },
  electrical: { labelFa: 'برق و باتری' },
  ac: { labelFa: 'کولر و تهویه' },
  suspension: { labelFa: 'جلوبندی و لاستیک' },
};

export const VEHICLE_FAULT_DIAGNOSTICS: VehicleFaultItem[] = [
  {
    id: 'diag-overheat',
    category: 'cooling',
    symptomFa: 'بالا رفتن آمپر آب و داغ کردن موتور (جوش آوردن)',
    severity: 'critical',
    possibleCausesFa: [
      'کمبود مایع خنک‌کننده یا نشتی شیلنگ‌ها',
      'خرابی ترموستات یا رله دور تند فن رادیاتور',
      'کثیفی پره‌های رادیاتور بر اثر گردوغبار جاده‌ای',
    ],
    immediateActionFa:
      'کولر را خاموش کنید، در شانه امن متوقف شوید و بدون باز کردن درب رادیاتور در حالت داغ، اجازه دهید دما پایین بیاید.',
    hormozganTipFa:
      'در تابستان بندرعباس و محور سیرجان، سلامت فن دو دور و ضدیخ باکیفیت ضروری است.',
  },
  {
    id: 'diag-brake-squeal',
    category: 'brakes',
    symptomFa: 'صدای سوت یا کشیدگی آهن هنگام ترمزگیری',
    severity: 'critical',
    possibleCausesFa: [
      'تمام شدن لنت ترمز جلو یا عقب',
      'تاب برداشتن دیسک چرخ در اثر گرما',
      'خشک شدن یا کاهش سطح روغن ترمز',
    ],
    immediateActionFa:
      'فاصله طولی را بیشتر کنید، با دنده سنگین سرعت بگیرید و در اولین تعمیرگاه ایمنی لنت‌ها را بررسی نمایید.',
    hormozganTipFa:
      'در سراشیبی گردنه‌های محور حاجی‌آباد و بستک از ترمز مداوم خودداری کنید.',
  },
  {
    id: 'diag-ac-warm',
    category: 'ac',
    symptomFa: 'پرتاب باد گرم یا کاهش سرمای کولر در گرمای ظهر',
    severity: 'warning',
    possibleCausesFa: [
      'کاهش گاز مبرد یا نشتی کندانسور',
      'گرفتگی فیلتر کابین و کندانسور با گردوغبار',
      'خرابی کلاچ کمپرسور یا تسمه کولر',
    ],
    immediateActionFa:
      'در لحظه روشن کردن، دو دقیقه گردش هوای بیرون را بزنید و سپس حالت چرخش داخلی را فعال کنید.',
    hormozganTipFa:
      'در رطوبت بالای سواحل قشم و لنگه، فیلتر کابین را زودتر از موعد (هر ۵ تا ۷ هزار کم) تعویض کنید.',
  },
  {
    id: 'diag-battery-weak',
    category: 'electrical',
    symptomFa: 'استارت ضعیف، کم‌نور شدن چراغ‌ها یا روشن شدن چراغ باتری',
    severity: 'warning',
    possibleCausesFa: [
      'ضعیف شدن باتری بر اثر گرمای شدید',
      'سولفاته شدن سر باتری‌ها در هوای مرطوب ساحلی',
      'ضعف شارژ دینام یا شلی تسمه دینام',
    ],
    immediateActionFa:
      'از خاموش کردن بی‌دلیل خودرو در مسیرهای خلوت خودداری کرده و ولتاژ باتری را کنترل کنید.',
    hormozganTipFa:
      'عمر مفید باتری در اقلیم گرمسیری هرمزگان معمولاً حدود ۱۸ تا ۲۴ ماه است.',
  },
  {
    id: 'diag-check-engine',
    category: 'engine',
    symptomFa: 'روشن شدن چراغ چک موتور همراه با لرزش یا مصرف بالا',
    severity: 'warning',
    possibleCausesFa: [
      'کیفیت پایین سوخت یا گرفتگی فیلتر بنزین',
      'فرسودگی شمع‌ها و وایر یا کوئل احتراق',
      'خطای سنسور اکسیژن یا دریچه گاز',
    ],
    immediateActionFa:
      'اگر چراغ چشمک نمی‌زند با سرعت مطمئنه حرکت کنید؛ در صورت چشمک‌زدن سریعاً خودرو را متوقف نمایید.',
    hormozganTipFa:
      'برای پیشگیری از رسوب، از جایگاه‌های سوخت معتبر در محورهای اصلی استفاده کنید.',
  },
  {
    id: 'diag-steering-vibration',
    category: 'suspension',
    symptomFa: 'لرزش فرمان در سرعت ۸۰ تا ۱۱۰ یا کشیده شدن خودرو به یک طرف',
    severity: 'warning',
    possibleCausesFa: [
      'نیاز به بالانس چرخ‌ها یا میزان فرمان',
      'کم‌باد بودن نامتقارن لاستیک‌ها',
      'لقی سیبک‌ها، بوش طبق یا کمک‌فنر',
    ],
    immediateActionFa:
      'سرعت را کاهش دهید و در اولین فرصت فشار باد لاستیک‌ها را در حالت سرد تنظیم کنید.',
    hormozganTipFa:
      'آسفالت بسیار داغ جنوب باعث افزایش سریع فشار باد در حرکت می‌شود؛ لاستیک‌های فرسوده را قبل از سفر بین‌شهری تعویض کنید.',
  },
  {
    id: 'diag-oil-light',
    category: 'engine',
    symptomFa: 'روشن شدن چراغ قرمز فشار روغن موتور',
    severity: 'critical',
    possibleCausesFa: [
      'کاهش شدید سطح روغن موتور یا نشتی کارتل',
      'خرابی اویل‌پمپ یا گرفتگی فیلتر روغن',
      'خرابی فشنگی فشار روغن',
    ],
    immediateActionFa:
      'بلافاصله موتور را خاموش کنید! ادامه حرکت ممکن است باعث آسیب جدی به یاتاقان و موتور شود.',
    hormozganTipFa:
      'پس از ۱۰ دقیقه توقف روی سطح صاف، گیج روغن را بررسی نمایید.',
  },
  {
    id: 'diag-tire-wear',
    category: 'suspension',
    symptomFa: 'سایش نامنظم آج لاستیک و صدای کوبش در دست‌اندازها',
    severity: 'info',
    possibleCausesFa: [
      'عدم جابه‌جایی دوره‌ای چرخ‌ها (ضربدری کردن)',
      'فشار باد بیش‌ازحد یا کمتر از استاندارد سازنده',
      'فرسودگی کمک‌فنرها یا لاستیک‌های چاک‌دار',
    ],
    immediateActionFa:
      'تاریخ تولید حک‌شده روی دیواره تایر و عمق آج را بازبینی کنید و تنظیم باد انجام دهید.',
    hormozganTipFa:
      'گردش تایرها هر ۱۰ هزار کیلومتر عمر مفید آن را در مسیرهای ساحلی و ترانزیتی افزایش می‌دهد.',
  },
];

export function createDefaultVehicleParts(currentOdometerKm: number): VehiclePartRecord[] {
  const todayIso = new Date().toISOString().slice(0, 10);
  const km = Math.max(0, Math.round(currentOdometerKm));
  return [
    {
      id: 'part-oil',
      nameFa: 'روغن موتور و فیلتر روغن',
      categoryFa: 'موتور',
      intervalKm: 5000,
      intervalMonths: 4,
      lastReplacedKm: Math.max(0, km - 4200),
      lastReplacedDateIso: todayIso,
      notes: 'در گرمای شدید هرمزگان حداکثر هر ۵۰۰۰ کم تعویض شود',
    },
    {
      id: 'part-air-filter',
      nameFa: 'فیلتر هوای موتور',
      categoryFa: 'موتور',
      intervalKm: 10000,
      intervalMonths: 6,
      lastReplacedKm: Math.max(0, km - 6500),
      lastReplacedDateIso: todayIso,
    },
    {
      id: 'part-cabin-filter',
      nameFa: 'فیلتر کابین و کولر',
      categoryFa: 'تهویه',
      intervalKm: 7000,
      intervalMonths: 4,
      lastReplacedKm: Math.max(0, km - 7300),
      lastReplacedDateIso: todayIso,
      notes: 'تعویض منظم باعث سرمای بهتر کولر می‌شود',
    },
    {
      id: 'part-brake-pads',
      nameFa: 'لنت ترمز جلو و عقب',
      categoryFa: 'ترمز',
      intervalKm: 25000,
      intervalMonths: 18,
      lastReplacedKm: Math.max(0, km - 18000),
      lastReplacedDateIso: todayIso,
    },
    {
      id: 'part-coolant',
      nameFa: 'مایع خنک‌کننده و ضدیخ رادیاتور',
      categoryFa: 'خنک‌کننده',
      intervalKm: 35000,
      intervalMonths: 12,
      lastReplacedKm: Math.max(0, km - 21000),
      lastReplacedDateIso: todayIso,
    },
    {
      id: 'part-spark-plugs',
      nameFa: 'شمع‌های موتور',
      categoryFa: 'برق و موتور',
      intervalKm: 30000,
      intervalMonths: 24,
      lastReplacedKm: Math.max(0, km - 15000),
      lastReplacedDateIso: todayIso,
    },
    {
      id: 'part-battery',
      nameFa: 'باتری خودرو',
      categoryFa: 'برق',
      intervalKm: 45000,
      intervalMonths: 20,
      lastReplacedKm: Math.max(0, km - 24000),
      lastReplacedDateIso: todayIso,
    },
    {
      id: 'part-timing-belt',
      nameFa: 'تسمه تایم و هرزگردها',
      categoryFa: 'موتور',
      intervalKm: 60000,
      intervalMonths: 48,
      lastReplacedKm: Math.max(0, km - 38000),
      lastReplacedDateIso: todayIso,
      notes: 'قطعه حیاتی — تعویض پیشگیرانه از خسارت موتور جلوگیری می‌کند',
    },
  ];
}

export const DEFAULT_MONTHLY_SERVICES: MonthlyServiceTask[] = [
  {
    id: 'srv-tire-pressure',
    titleFa: 'بازبینی فشار باد لاستیک‌ها (در حالت سرد) و زاپاس',
    frequencyLabelFa: 'ماهانه',
    detailFa: 'به‌دلیل گرمای سطح جاده در هرمزگان، فشار باد استاندارد جلو و عقب را کنترل کنید.',
    doneForMonth: null,
  },
  {
    id: 'srv-fluids',
    titleFa: 'کنترل سطح روغن موتور، آب رادیاتور و روغن ترمز',
    frequencyLabelFa: 'ماهانه',
    detailFa: 'مطمئن شوید نشتی در زیر خودرو و اطراف مخزن انبساط وجود ندارد.',
    doneForMonth: null,
  },
  {
    id: 'srv-ac-condenser',
    titleFa: 'شست‌وشوی آرام گردوغبار کندانسور کولر و فیلتر کابین',
    frequencyLabelFa: 'ماهانه (تابستان)',
    detailFa: 'گردوغبار جاده‌ای راندمان کولر را در ظهرهای گرم به‌شدت کاهش می‌دهد.',
    doneForMonth: null,
  },
  {
    id: 'srv-battery-terminals',
    titleFa: 'بررسی تمیزی سر باتری و اتصالات برقی در رطوبت ساحلی',
    frequencyLabelFa: 'ماهانه',
    detailFa: 'رسوب و سولفاته سر باتری را پاک کنید تا استارت خودرو تضعیف نشود.',
    doneForMonth: null,
  },
  {
    id: 'srv-lights-wipers',
    titleFa: 'تست چراغ‌های مه شکن، ترمز، راهنما و تیغه برف‌پاک‌کن',
    frequencyLabelFa: 'ماهانه',
    detailFa: 'برای مه صبحگاهی محورهای بندرعباس - بندرلنگه و رانندگی شبانه ضروری است.',
    doneForMonth: null,
  },
  {
    id: 'srv-safety-kit',
    titleFa: 'بررسی مثلث خطر، کپسول آتش‌نشانی، جعبه کمک‌های اولیه و آچار چرخ',
    frequencyLabelFa: 'فصلی / ماهانه',
    detailFa: 'تاریخ انقضای کپسول و سلامت اقلام امدادی را برای سفرهای بین‌شهری چک کنید.',
    doneForMonth: null,
  },
];
