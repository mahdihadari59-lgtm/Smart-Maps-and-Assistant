/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import womenAttireImg from '../assets/images/hormozgan_women_attire_1797940013977.jpg';
import menAttireImg from '../assets/images/hormozgan_men_attire_1797940016325.jpg';
import nowruzSayyadImg from '../assets/images/hormozgan_nowruz_sayyad_1797940017940.jpg';
import musicRitualImg from '../assets/images/hormozgan_music_ritual_1797940018581.jpg';
import hennaWeddingImg from '../assets/images/hormozgan_henna_wedding_1797940016201.jpg';
import palmHarvestImg from '../assets/images/hormozgan_palm_harvest_1797940017741.jpg';
import lenjCraftImg from '../assets/images/hormozgan_lenj_craft_1797940018140.jpg';
import culinaryMarketImg from '../assets/images/hormozgan_culinary_market_1797940018641.jpg';
import minabMarketImg from '../assets/images/minab_palm_market_1797938687526.jpg';
import bastakHeritageImg from '../assets/images/bastak_caravanserai_1797938707621.jpg';
import bashagardImg from '../assets/images/bashagard_canyon_1797938704738.jpg';
import hormuzImg from '../assets/images/hormuz_rainbow_valley_1797938686706.jpg';
import bandarLengehImg from '../assets/images/bandar_lengeh_heritage_1797938704597.jpg';

export type MotionVariant = 'a' | 'b' | 'c';
export type AttireGroup = 'women' | 'men';
export type CalendarEventType = 'indigenous' | 'ritual' | 'official' | 'market';

export interface CultureShowcaseItem {
  id: string;
  titleFa: string;
  subtitleFa: string;
  categoryFa: string;
  regionFa: string;
  imageUrl: string;
  motionVariant: MotionVariant;
  descriptionFa: string;
  detailsFa: string[];
  badgeFa?: string;
}

export interface AttireGarment {
  name: string;
  role: string;
}

export interface AttireColorSwatch {
  nameFa: string;
  hex: string;
}

export interface AttireItem extends CultureShowcaseItem {
  group: AttireGroup;
  fabricsFa: string;
  occasionsFa: string;
  garmentsFa: AttireGarment[];
  colorPalette: AttireColorSwatch[];
  craftTagsFa: string[];
  climateNoteFa: string;
  ornamentsFa?: string;
}

export interface AttireGroupHighlight {
  group: AttireGroup;
  titleFa: string;
  subtitleFa: string;
  signaturePiecesFa: string[];
  craftsFa: string[];
  palette: AttireColorSwatch[];
}

export interface RitualItem extends CultureShowcaseItem {
  seasonOrDateFa: string;
  heritageStatusFa: string;
  symbolsFa: string[];
}

export interface CalendarEventItem {
  id: string;
  titleFa: string;
  month: number; // 1..12 (Solar Hijri: Farvardin=1 .. Esfand=12)
  day: number;
  type: CalendarEventType;
  locationFa: string;
  imageUrl: string;
  motionVariant: MotionVariant;
  summaryFa: string;
  customsFa: string;
  officialNoteFa?: string;
}

export interface GlossaryEntry {
  termFa: string;
  pronunciationFa: string;
  categoryFa: string;
  meaningFa: string;
}

export const PERSIAN_MONTHS = [
  { id: 1, nameFa: 'فروردین', days: 31, seasonFa: 'بهار', startWeekday: 5 },
  { id: 2, nameFa: 'اردیبهشت', days: 31, seasonFa: 'بهار', startWeekday: 1 },
  { id: 3, nameFa: 'خرداد', days: 31, seasonFa: 'بهار', startWeekday: 4 },
  { id: 4, nameFa: 'تیر', days: 31, seasonFa: 'تابستان', startWeekday: 0 },
  { id: 5, nameFa: 'مرداد', days: 31, seasonFa: 'تابستان', startWeekday: 3 },
  { id: 6, nameFa: 'شهریور', days: 31, seasonFa: 'تابستان', startWeekday: 6 },
  { id: 7, nameFa: 'مهر', days: 30, seasonFa: 'پاییز', startWeekday: 2 },
  { id: 8, nameFa: 'آبان', days: 30, seasonFa: 'پاییز', startWeekday: 4 },
  { id: 9, nameFa: 'آذر', days: 30, seasonFa: 'پاییز', startWeekday: 6 },
  { id: 10, nameFa: 'دی', days: 30, seasonFa: 'زمستان', startWeekday: 1 },
  { id: 11, nameFa: 'بهمن', days: 30, seasonFa: 'زمستان', startWeekday: 3 },
  { id: 12, nameFa: 'اسفند', days: 29, seasonFa: 'زمستان', startWeekday: 5 },
] as const;

export const EVENT_TYPE_META: Record<
  CalendarEventType,
  { labelFa: string; dotClass: string; badgeClass: string; dayBgClass: string }
> = {
  indigenous: {
    labelFa: 'آیین بومی',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dayBgClass: 'bg-emerald-50 border-emerald-300 text-emerald-950 hover:bg-emerald-100',
  },
  ritual: {
    labelFa: 'مناسبتی و جشن',
    dotClass: 'bg-amber-500',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    dayBgClass: 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100',
  },
  official: {
    labelFa: 'مناسبت رسمی',
    dotClass: 'bg-sky-500',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-200',
    dayBgClass: 'bg-sky-50 border-sky-300 text-sky-950 hover:bg-sky-100',
  },
  market: {
    labelFa: 'بازار و معیشت',
    dotClass: 'bg-rose-500',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-200',
    dayBgClass: 'bg-rose-50 border-rose-300 text-rose-950 hover:bg-rose-100',
  },
};

export const HORMOZGAN_ATTIRE: AttireItem[] = [
  {
    id: 'attire-women-golabatoon',
    group: 'women',
    titleFa: 'کندوره، پیراهن و شلوار بندری با گلابتون‌دوزی',
    subtitleFa: 'رنگارنگ‌ترین پوشش سنتی زنان خلیج فارس با هنر دست‌دوز زری و نقره',
    categoryFa: 'پوشش خانم‌ها',
    regionFa: 'بندرعباس، بندرلنگه، قشم و هرمز',
    imageUrl: womenAttireImg,
    motionVariant: 'a',
    fabricsFa: 'ابریشم، مخمل سبک، حریر و نخ‌های طلایی/نقره‌ای گلابتون و خوس',
    occasionsFa: 'جشن‌های عروسی، اعیاد، حنابندان و مراسم رسمی محلی',
    badgeFa: 'ثبت میراث ناملموس',
    descriptionFa:
      'لباس سنتی بانوان هرمزگان شامل پیراهن یا کندوره گشاد و بلند، شلوار پاچه‌تنگ مزین به گلابتون‌دوزی و تلی‌بافی (کمبوس) و چادرهای سبک توری (چادر بندری) است که با اقلیم گرم و مرطوب جنوب و روحیه شاد ساحلی هماهنگی کامل دارد.',
    detailsFa: [
      'نقوش گیاهی، خورشیدی و دریایی بر حاشیه یقه، آستین و دم‌پای شلوار',
      'ترکیب رنگ‌های فیروزه‌ای، سرخ، زمردی و لاجوردی با درخشش نخ زری',
      'تکمیل پوشش با خوس‌دوزی دستی روی شال و روسری (شِیلِه)',
    ],
    garmentsFa: [
      { name: 'کندوره بندری', role: 'پیراهن بلند، آزاد و خنک با حاشیه گلابتون روی یقه و سینه' },
      { name: 'شلوار پاچه‌تنگ', role: 'مزین به تلی‌بافی (کمبوس)، گلابتون و نوارهای زری تا مچ پا' },
      { name: 'شِیلِه (روسری خوس‌دوز)', role: 'شال نازک توری یا نخی با ستاره‌های درخشان خوس طلایی و نقره‌ای' },
      { name: 'چادر بندری', role: 'پوشش سبک و گل‌دار رنگارنگ هماهنگ با گرما و رطوبت ساحل' },
    ],
    colorPalette: [
      { nameFa: 'فیروزه‌ای خلیج', hex: '#0e7490' },
      { nameFa: 'سرخ اناری', hex: '#be123c' },
      { nameFa: 'زمردی', hex: '#047857' },
      { nameFa: 'طلایی گلابتون', hex: '#d97706' },
      { nameFa: 'لاجوردی', hex: '#1d4ed8' },
    ],
    craftTagsFa: ['گلابتون‌دوزی', 'خوس‌دوزی', 'تلی‌بافی (کمبوس)', 'زری‌دوزی'],
    climateNoteFa: 'برش گشاد و پارچه‌های سبک تنفس‌پذیر برای تهویه هوا در شرجی سواحل هرمزگان.',
    ornamentsFa: 'مُهَرّه، چَلی، گل‌بند، النگوهای طلای جنوب و عطر گلاب و عود.',
  },
  {
    id: 'attire-women-borqeh',
    group: 'women',
    titleFa: 'برقع سنتی و چادرهای گل‌دار بانوان شرق هرمزگان',
    subtitleFa: 'نشانه‌شناسی هویت بومی، سن، وضعیت تأهل و هنر سوزن‌دوزی میناب و قشم',
    categoryFa: 'پوشش خانم‌ها',
    regionFa: 'میناب، سیریک، جاسک، قشم و بشاگرد',
    imageUrl: minabMarketImg,
    motionVariant: 'b',
    fabricsFa: 'پارچه‌های نخی رنگارنگ، چلوار، تور گل‌دار و نوارهای طلایی/سرخ',
    occasionsFa: 'پوشش روزمره، حضور در پنجشنبه‌بازار میناب و دیدارهای رسمی',
    badgeFa: 'هویت بومی جنوب',
    descriptionFa:
      'برقع در استان هرمزگان تنها یک پوشش محافظ در برابر آفتاب ساحلی نیست، بلکه زبان تصویری فرهنگ بومی است؛ رنگ، طرح، شکل دهانه و تزیینات آن نشان‌دهنده شهر، روستا و حتی موقعیت اجتماعی هر بانو است.',
    detailsFa: [
      'برقع سرخ‌رنگ و طلایی در میناب و قشم؛ طرح‌های مستطیلی یا سبیل‌دار در غرب',
      'نقوش منجوق‌دوزی و شک‌دوزی ظریف در جشن‌های محلی',
      'هماهنگی ویژه با چادرهای سبک و رنگی بندری در برابر گرمای هوا',
    ],
    garmentsFa: [
      { name: 'برقع (بُتوله)', role: 'روپوش تزئینی صورت با طرح متمایز برای هر شهر و روستا' },
      { name: 'چادر گل‌دار نخی', role: 'پوشش بلند و خنک با نقش‌های پرگل گرمسیری و حاشیه رنگی' },
      { name: 'پیراهن نخی گشاد', role: 'لباس روزمره راحت با آستین‌های گشاد مناسب کار و بازار' },
      { name: 'شلوار بندری ساده', role: 'شلوار خنک با دم‌پای باریک و نوار‌دوزی ظریف' },
    ],
    colorPalette: [
      { nameFa: 'سرخ مینابی', hex: '#b91c1c' },
      { nameFa: 'نارنجی گرم', hex: '#ea580c' },
      { nameFa: 'طلایی شک‌دوز', hex: '#ca8a04' },
      { nameFa: 'نیلی تیره', hex: '#312e81' },
      { nameFa: 'سبز چمنی', hex: '#15803d' },
    ],
    craftTagsFa: ['برقع‌دوزی', 'شک‌دوزی', 'منجوق‌دوزی', 'سوزن‌دوزی'],
    climateNoteFa: 'سایه‌بان مؤثر بر پوست در برابر تابش مستقیم خورشید و بادهای گرم شرق استان.',
    ornamentsFa: 'تزئینات منجوق و نوارهای طلایی روی برقع و النگوهای شیشه‌ای و طلایی.',
  },
  {
    id: 'attire-women-ceremonial',
    group: 'women',
    titleFa: 'آرایش لباس مجلسی و حنابندان بانوان هرمزگان',
    subtitleFa: 'شکوه پارچه‌های گل‌دوزی‌شده، گل‌های یاس و زیورآلات سنتی',
    categoryFa: 'پوشش خانم‌ها',
    regionFa: 'سراسر استان هرمزگان',
    imageUrl: hennaWeddingImg,
    motionVariant: 'c',
    fabricsFa: 'زربفت، توری‌دوزی‌شده، ساتن ابریشمی همراه با زیورآلات طلایی محلی',
    occasionsFa: 'شب حنابندان، جشن عقد و مراسم رسمی خانوادگی',
    badgeFa: 'مناسبتی و رسمی',
    descriptionFa:
      'در آیین‌های عروسی و حنابندان هرمزگان، بانوان از زیباترین دست‌دوزهای گلابتون، زری، شال‌های خوس‌دوز و حلقه‌های گل یاس سفید (گل یاسمین و گُل‌گُلک) استفاده می‌کنند.',
    detailsFa: [
      'زیورآلات اصیل بندری نظیر مُهَرّه، چَلی، تالِک، گل‌بند و خَزَم',
      'عطرافشانی لباس با مشک، گلاب و عود عربی در جشن‌ها',
      'دوخت سفارشی کندوره‌های قرمز و سبز برای عروس در شب حنابندان',
    ],
    garmentsFa: [
      { name: 'کندوره زربفت مجلسی', role: 'پیراهن رسمی عروس با گل‌دوزی پرکار طلا و نقره' },
      { name: 'شلوار گلابتون پرکار', role: 'مزین به چندین ردیف نوار تلی و زری‌دوزی سنگین' },
      { name: 'شال حریر خوس‌دوز', role: 'پوشش سبک سر و شانه با درخشش نور در شب‌های جشن' },
      { name: 'تاج و حلقه گل یاس', role: 'زینت معطر دست‌چین موها در آیین حنابندان و عقد' },
    ],
    colorPalette: [
      { nameFa: 'قرمز عروس', hex: '#9f1239' },
      { nameFa: 'سبز حنایی', hex: '#065f46' },
      { nameFa: 'طلایی زربفت', hex: '#b45309' },
      { nameFa: 'سفید یاس', hex: '#f8fafc' },
      { nameFa: 'ارغوانی شاهانه', hex: '#7e22ce' },
    ],
    craftTagsFa: ['زربفت', 'گلابتون پرکار', 'خوس‌دوزی شب‌تاب', 'گل‌آرایی یاس'],
    climateNoteFa: 'به‌رغم شکوه و تزئینات فراوان، لایه‌های پارچه سبک انتخاب می‌شوند تا در جشن‌های گرمسیری راحت بمانند.',
    ornamentsFa: 'خَزَم، تالِک، گوشواره‌های طلای سنتی، پابند و آویزهای پیشانی.',
  },
  {
    id: 'attire-men-deshdashah',
    group: 'men',
    titleFa: 'دشداشه / کندوره سفید و لُنگ سنتی ساحلی آقایان',
    subtitleFa: 'پوشش کلاسیک، خنک و باوقار مردان سواحل و جزایر خلیج فارس',
    categoryFa: 'پوشش آقایان',
    regionFa: 'بندرعباس، بندرلنگه، کنگ، قشم و کیش',
    imageUrl: menAttireImg,
    motionVariant: 'a',
    fabricsFa: 'کتان یا نخی سفید تنفس‌پذیر و لُنگ چهارخانه یا راه‌راه دستبافت',
    occasionsFa: 'پوشش روزمره، نماز جمعه، جشن‌ها و دیدارهای رسمی',
    badgeFa: 'سنت دریایی اصیل',
    descriptionFa:
      'لباس اصلی آقایان هرمزگان ترکیبی از پیراهن بلند و سفید (دشداشه یا کندوره)، لُنگ سنتی خوش‌رنگ روی شلوار یا به دور کمر، کلاه دست‌دوز (عرقچین یا کلاه بندری) و صندل چرمی دستی است.',
    detailsFa: [
      'رنگ سفید دشداشه برای بازتاب نور خورشید در اقلیم ساحلی',
      'لُنگ‌های رنگی در رنگ‌های لاجوردی، قهوه‌ای و حنایی برای صیادی و ساحل',
      'عرقچین‌های سوزن‌دوزی‌شده و چفیه (غُتره) در مراسم رسمی و اعیاد',
    ],
    garmentsFa: [
      { name: 'دشداشه / کندوره سفید', role: 'پیراهن بلند و آزاد نخی با یقه ساده یا منگوله‌دار سنتی' },
      { name: 'لُنگ (فوطه) چهارخانه', role: 'پارچه نخی رنگین پیچیده‌شده به دور کمر یا روی شلوار' },
      { name: 'عرقچین یا غُتره', role: 'کلاه سفید سوزن‌دوزی‌شده و دستمال سر برای حفاظت از آفتاب' },
      { name: 'صندل چرمی دستی', role: 'پاپوش سبک، باز و مقاوم برای راه رفتن روی ساحل و گرما' },
    ],
    colorPalette: [
      { nameFa: 'سفید کتان', hex: '#f1f5f9' },
      { nameFa: 'آبی لاجوردی', hex: '#1e40af' },
      { nameFa: 'قهوه‌ای ساحلی', hex: '#78350f' },
      { nameFa: 'حنایی گرم', hex: '#9a3412' },
      { nameFa: 'خاکستری صدفی', hex: '#64748b' },
    ],
    craftTagsFa: ['دستباف لُنگ', 'سوزن‌دوزی عرقچین', 'دوخت دشداشه', 'چرم‌دوزی صندل'],
    climateNoteFa: 'سفیدی کتان بیشترین بازتاب نور آفتاب و بهترین گردش هوا را در گرمای بالای ۴۰ درجه فراهم می‌کند.',
    ornamentsFa: 'تسبیح کهربا یا چوبی، ساعت کلاسیک و عطر مشک در نماز جمعه و اعیاد.',
  },
  {
    id: 'attire-men-maritime',
    group: 'men',
    titleFa: 'پوشش رسمی ناخدایان، استادکاران لنج و بزرگان بندر',
    subtitleFa: 'نماد وقار دریانوردی، کارگاه‌های چوب‌تراشی و مجالس سنتی',
    categoryFa: 'پوشش آقایان',
    regionFa: 'بندر کنگ، لافت، بندرخمیر و جاسک',
    imageUrl: lenjCraftImg,
    motionVariant: 'b',
    fabricsFa: 'نخی مقاوم کارگاهی، چفیه سبک، عبا و ردای رسمی در مراسم',
    occasionsFa: 'به آب انداختن لنج، روز ملی خلیج فارس و آیین‌های بندری',
    badgeFa: 'میراث دریانوردی',
    descriptionFa:
      'استادکاران گلاف (سازندگان لنج) و ناخدایان در فعالیت روزانه از لباس‌های نخی سبک و لُنگ مقاوم بهره می‌برند و در آیین‌های رسمی مانند به آب انداختن شناور با دشداشه آراسته، کلاه سنتی و عبا حاضر می‌شوند.',
    detailsFa: [
      'استفاده از دستمال سر و چفیه برای محافظت در برابر آفتاب و رطوبت دریا',
      'هماهنگی پوشش با سنت‌های دریانوردی مشترک خلیج فارس و دریای عمان',
      'پوشش رسمی مشایخ و ریش‌سفیدان با عبا و عصای چوبی دست‌ساز',
    ],
    garmentsFa: [
      { name: 'عبا (بِشت) رسمی', role: 'ردای سبک با حاشیه‌دوزی طلایی ویژه مراسم و بزرگان بندر' },
      { name: 'دشداشه رسمی آراسته', role: 'پیراهن بلند سفید یا کرم زیر عبا برای آیین‌های دریایی' },
      { name: 'غُتره و عقال', role: 'پوشش سنتی سر ناخدایان در جشن‌ها و استقبال‌های رسمی' },
      { name: 'لُنگ مقاوم کارگاهی', role: 'پوشش عملی استادکاران گلاف هنگام ساخت و رنگ‌آمیزی لنج' },
    ],
    colorPalette: [
      { nameFa: 'مشکی عبایی', hex: '#1e293b' },
      { nameFa: 'کرم صدفی', hex: '#e7e5e4' },
      { nameFa: 'طلایی حاشیه', hex: '#b45309' },
      { nameFa: 'آبی دریایی', hex: '#0369a1' },
      { nameFa: 'چوب ساج', hex: '#713f12' },
    ],
    craftTagsFa: ['بِشت‌دوزی (عبا)', 'حاشیه طلایی', 'کلاهبافی سنتی', 'چوب‌تراشی عصا'],
    climateNoteFa: 'عباهای تابستانی بسیار نازک و توری‌بافت هستند تا در عین وقار رسمی، جریان هوا را حفظ کنند.',
    ornamentsFa: 'عصای چوبی دست‌ساز، انگشتر عقیق و دستمال جیبی معطر.',
  },
  {
    id: 'attire-men-highland',
    group: 'men',
    titleFa: 'پوشش سنتی مردان مناطق کوهستانی و شرقی هرمزگان',
    subtitleFa: 'آمیزه فرهنگ بستک، حاجی‌آباد، رودان و بشاگرد با اقلیم کوهستان',
    categoryFa: 'پوشش آقایان',
    regionFa: 'بستک، بشاگرد، حاجی‌آباد و رودان',
    imageUrl: bashagardImg,
    motionVariant: 'c',
    fabricsFa: 'پارچه‌های نخی خنک، شلوار گشاد محلی، جلیقه یا شال پشمی در زمستان',
    occasionsFa: 'زندگی روزمره روستایی، جشن‌های برداشت محصول و عروسی‌ها',
    badgeFa: 'تنوع اقلیمی استان',
    descriptionFa:
      'در مناطق داخلی و کوهستانی استان مانند بشاگرد، بستک و حاجی‌آباد، پوشش مردان با الهام از اقلیم معتدل‌تر شامل پیراهن و شلوار راحت محلی، دستار، کلاه و در فصل سرد شال یا عبای گرم است.',
    detailsFa: [
      'تفاوت‌های ظریف در دوخت یقه و برش پیراهن میان شرق و غرب استان',
      'بهره‌گیری از بافته‌های محلی و کفش‌های دستی مقاوم برای مسیرهای کوهستانی',
      'پیوند تاریخی پوشش بستک با فرهنگ لارستان و تجارت کاروانی قدیم',
    ],
    garmentsFa: [
      { name: 'پیراهن بلند محلی', role: 'دوخت آزاد با یقه برگردان یا گرد ویژه اقلیم کوهپایه‌ای' },
      { name: 'شلوار گشاد سنتی', role: 'راحت برای کشاورزی، نخل‌داری و پیمایش مسیرهای کوهستانی' },
      { name: 'دستار یا شال سر', role: 'محافظ در برابر آفتاب روز و باد خنک غروب در ارتفاعات' },
      { name: 'جلیقه یا شال پشمی', role: 'لایه گرمایشی سنتی در شب‌های سرد زمستان بشاگرد و حاجی‌آباد' },
    ],
    colorPalette: [
      { nameFa: 'خاکی کوهستان', hex: '#a16207' },
      { nameFa: 'زیتونی نخل', hex: '#3f6212' },
      { nameFa: 'سرمه‌ای کاروانی', hex: '#1e3a8a' },
      { nameFa: 'سفید شیری', hex: '#f5f5f4' },
      { nameFa: 'سفال گرم', hex: '#9a3412' },
    ],
    craftTagsFa: ['دستباف روستایی', 'شال‌بافی پشمی', 'کفش‌دوزی مقاوم', 'برش محلی یقه'],
    climateNoteFa: 'ساختار چندلایه با امکان افزودن جلیقه و شال برای اختلاف دمای روز و شب در نواحی کوهستانی.',
    ornamentsFa: 'شال کمر بافته‌شده، کلاه نمدی یا نخی و دستمال‌های طرح‌دار محلی.',
  },
];

export const ATTIRE_GROUP_HIGHLIGHTS: AttireGroupHighlight[] = [
  {
    group: 'women',
    titleFa: 'هویت پوشش بانوان هرمزگان',
    subtitleFa: 'شکوه رنگ‌های گرمسیری، درخشش نخ زری و نشانه‌شناسی محلی',
    signaturePiecesFa: ['کندوره', 'شلوار گلابتون', 'برقع', 'شِیلِه خوس‌دوز', 'چادر بندری'],
    craftsFa: ['گلابتون‌دوزی', 'خوس‌دوزی', 'تلی‌بافی', 'برقع‌دوزی'],
    palette: [
      { nameFa: 'سرخ', hex: '#be123c' },
      { nameFa: 'فیروزه‌ای', hex: '#0e7490' },
      { nameFa: 'طلایی', hex: '#d97706' },
      { nameFa: 'زمردی', hex: '#047857' },
    ],
  },
  {
    group: 'men',
    titleFa: 'هویت پوشش آقایان هرمزگان',
    subtitleFa: 'سادگی باوقار، بازتاب نور آفتاب و سازگاری با سنت دریانوردی',
    signaturePiecesFa: ['دشداشه سفید', 'لُنگ (فوطه)', 'عرقچین', 'غُتره و عقال', 'عبا (بِشت)'],
    craftsFa: ['دستباف لُنگ', 'سوزن‌دوزی عرقچین', 'بِشت‌دوزی', 'چرم‌دوزی صندل'],
    palette: [
      { nameFa: 'سفید کتان', hex: '#f1f5f9' },
      { nameFa: 'لاجوردی', hex: '#1e40af' },
      { nameFa: 'قهوه‌ای', hex: '#78350f' },
      { nameFa: 'طلایی عبا', hex: '#b45309' },
    ],
  },
];

export const HORMOZGAN_RITUALS: RitualItem[] = [
  {
    id: 'ritual-nowruz-sayyad',
    titleFa: 'آیین سنتی نوروز صیاد',
    subtitleFa: 'جشن احترام به دریا، آغاز سال نو صیادی و تعطیلی یک‌روزه صید',
    categoryFa: 'آیین بومی و دریایی',
    regionFa: 'جزیره قشم (سلخ)، هرمز و بندرعباس',
    imageUrl: nowruzSayyadImg,
    motionVariant: 'a',
    seasonOrDateFa: '۳۱ تیرماه (گاهشماری بومی دریایی)',
    heritageStatusFa: 'ثبت در فهرست میراث ناملموس ملی',
    descriptionFa:
      'نوروز صیاد یکی از کهن‌ترین جشن‌های زیست‌محیطی ایران است. در این روز صیادان تمام فعالیت‌های صیادی را متوقف می‌کنند تا دریا نفس بکشد، لباس نو می‌پوشند، لنج‌ها را با روبان‌های رنگی می‌آرایند و با آواز و دهل در ساحل شادی می‌کنند.',
    detailsFa: [
      'تزئین دکل لنج‌ها با پارچه‌های رنگین سرخ، سبز و فیروزه‌ای',
      'پخت غذای مشترک محلی و توزیع میان مهمانان و خانواده‌ها',
      'خواندن آوازهای دریانوردی و دعا برای برکت و امنیت دریانوردان',
    ],
    symbolsFa: ['لنج‌های تزیین‌شده', 'خاک سرخ و گل یاس', 'آوازهای دریایی'],
  },
  {
    id: 'ritual-music-jofti',
    titleFa: 'موسیقی آیینی، جفتی‌نوازی، شروه و سازهای بومی',
    subtitleFa: 'تپش قلب فرهنگی هرمزگان در شب‌نشینی‌های ساحلی و جشن‌ها',
    categoryFa: 'موسیقی و آیین',
    regionFa: 'بندرعباس، میناب، بستک، لنگه و قشم',
    imageUrl: musicRitualImg,
    motionVariant: 'b',
    seasonOrDateFa: 'طول سال؛ اوج اجرا در شب‌های پاییز و زمستان',
    heritageStatusFa: 'میراث موسیقایی زنده جنوب ایران',
    descriptionFa:
      'موسیقی هرمزگان با سازهای اصیلی همچون جفتی (نی دوتایی)، عود (بربط)، دهل، کسر، پیپه و لیوا پیوندی عمیق با زندگی دریانوردان، شادی‌های عروسی و آیین‌های شبانه دارد.',
    detailsFa: [
      'ریتم‌های پرانرژی بندری در جشن‌ها و عروسی‌ها با همراهی دهل و کسر',
      'آوازهای سوزناک و شاعرانه شروه و دوبیتی‌خوانی در غرب هرمزگان',
      'نگهداری و آموزش شفاهی نغمه‌ها در میان استادان پیشکسوت ساحل',
    ],
    symbolsFa: ['ساز جفتی', 'عود (بربط)', 'دهل و کسر'],
  },
  {
    id: 'ritual-henna-wedding',
    titleFa: 'آیین حنابندان، جهله‌بری و عروسی سنتی هرمزگان',
    subtitleFa: 'سه روز شادمانی با لباس‌های گلابتون، گل یاس و رقص چوب‌بازی',
    categoryFa: 'آیین مناسبتی',
    regionFa: 'سراسر شهرستان‌های استان',
    imageUrl: hennaWeddingImg,
    motionVariant: 'c',
    seasonOrDateFa: 'پاییز و زمستان (مناسبت‌های خانوادگی)',
    heritageStatusFa: 'سنت زنده اجتماعی',
    descriptionFa:
      'مراسم عروسی در هرمزگان با آیین‌های پرشکوهی مانند «رخت‌بَران»، «حِجلِه‌بندان»، «حنابندان» و «جهله‌بری» همراه است. سینی‌های مسی حنا با گل یاس، عودسوزی و نغمه‌های سنتی فضایی جادویی پدید می‌آورد.',
    detailsFa: [
      'آماده‌سازی حنای تازه در سینی‌های مسی مزین به شمع و گل یاس',
      'اجرای سرودهای محلی بانوان و آیین رخت‌بران در میان همسایه‌ها',
      'همدلی جمعی محله در پخت غذاهای سنتی عروسی مثل هواری و چلوگوشت',
    ],
    symbolsFa: ['سینی حنا و گل یاس', 'عود و گلاب', 'پارچه‌های گلابتون'],
  },
  {
    id: 'ritual-lenj-building',
    titleFa: 'آیین لنج‌سازی سنتی و دانش بومی دریانوردی',
    subtitleFa: 'مهندسی چوب بدون نقشه کاغذی ثبت‌شده در فهرست یونسکو',
    categoryFa: 'آیین رسمی و میراث جهانی',
    regionFa: 'بندر کنگ، بندرلنگه، لافت قشم و بندرخمیر',
    imageUrl: lenjCraftImg,
    motionVariant: 'a',
    seasonOrDateFa: 'تمام فصول؛ آیین به آب انداختن در مناسبت‌ها',
    heritageStatusFa: 'میراث ناملموس جهانی یونسکو (UNESCO)',
    descriptionFa:
      'ساخت لنج‌های چوبی در سواحل هرمزگان بدون نقشه‌های مهندسی مکتوب و صرفاً با تکیه بر تجربه نسل‌به‌نسل استادکاران (گلاف‌ها) انجام می‌شود و به آب انداختن آن همراه با جشن و دعا برگزار می‌گردد.',
    detailsFa: [
      'انتخاب چوب ساج و کنار با محاسبات ذهنی هندسی بدنه کشتی',
      'خواندن ترانه‌های هماهنگی کار (یامال و کاردریانوردی) هنگام جابه‌جایی چوب',
      'آیین دُعا و جشن مردمی هنگام نخستین ورود لنج جدید به آب‌های خلیج فارس',
    ],
    symbolsFa: ['چوب ساج', 'چکش و طناب کنفی', 'ترانه‌های دریانوردی'],
  },
  {
    id: 'ritual-palm-harvest',
    titleFa: 'جشن خرماپزان و آیین شکرگزاری نخلستان',
    subtitleFa: 'آغاز برداشت طلای سیاه و قهوه‌ای شرق و شمال هرمزگان',
    categoryFa: 'آیین کشاورزی و بومی',
    regionFa: 'میناب، رودان، حاجی‌آباد و بشاگرد',
    imageUrl: palmHarvestImg,
    motionVariant: 'b',
    seasonOrDateFa: 'مرداد و شهریور',
    heritageStatusFa: 'فرهنگ معیشتی زنده استان',
    descriptionFa:
      'با گرمای تابستان و رسیدن خوشه‌های خرما، خانواده‌های باغدار در میناب، رودان و حاجی‌آباد گرد هم می‌آیند تا در کنار حصیربافی با برگ نخل، جشن شکرگزاری برداشت رطب و خرمای صادراتی پیارم را برپا کنند.',
    detailsFa: [
      'استفاده از سبدهای حصیری دست‌باف برای جمع‌آوری و تفکیک خرما',
      'همیاری همسایه‌ها و آیین هدیه نخستین نوبرانه به بزرگان محل',
      'تولید فرآورده‌های سنتی نظیر شیره خرما، رنگینک و نان‌های محلی',
    ],
    symbolsFa: ['نخلستان', 'سبدهای حصیری', 'خرمای پیارم و رطب'],
  },
  {
    id: 'ritual-culinary-market',
    titleFa: 'فرهنگ پنجشنبه‌بازار میناب و سفره اصیل هرمزگان',
    subtitleFa: 'تلاقی ادویه‌های معطر اقیانوس هند با صید تازه خلیج فارس',
    categoryFa: 'بازار بومی و خوراک',
    regionFa: 'میناب، بندرعباس، قشم و جاسک',
    imageUrl: culinaryMarketImg,
    motionVariant: 'c',
    seasonOrDateFa: 'هر پنجشنبه (اوج رونق آبان تا اسفند)',
    heritageStatusFa: 'میراث ناملموس و اقتصاد محلی',
    descriptionFa:
      'پنجشنبه‌بازار میناب یکی از رنگارنگ‌ترین بازارهای هفتگی ایران است و در کنار فرهنگ غذایی هرمزگان — شامل قلیه‌ماهی، هواری، مهیاوه، سوراغ، نان تمشی و برنج دیشو — هویت حسی و تاریخی استان را زنده نگه می‌دارد.',
    detailsFa: [
      'عرضه مستقیم صنایع دستی حصیری، سفال شهوار، ادویه و ماهی تازه',
      'چاشنی‌های اصیل بندری: سس مهیاوه، سوراغ با خاک گلک هرمز و لیموعمانی',
      'فضای تعامل اجتماعی میان روستاهای میناب، سیریک و بشاگرد',
    ],
    symbolsFa: ['قلیه‌ماهی و هواری', 'مهیاوه و سوراغ', 'ادویه و حصیر'],
  },
];

export const HORMOZGAN_CALENDAR_EVENTS: CalendarEventItem[] = [
  {
    id: 'evt-nowruz-bandari',
    titleFa: 'جشن بهار و دیدوبازدید نوروزی ساحلی',
    month: 1,
    day: 1,
    type: 'official',
    locationFa: 'سراسر استان هرمزگان',
    imageUrl: bandarLengehImg,
    motionVariant: 'a',
    summaryFa: 'آغاز سال نو خورشیدی با لباس‌های نو سنتی، سفره هفت‌سین دریایی و دورهمی در کنار سواحل خلیج فارس.',
    customsFa: 'دیدار با بزرگان خانواده، پذیرایی با شیرینی‌های محلی و خرما، و آغاز پیک گردشگری بهاری جزایر هرمز و قشم.',
    officialNoteFa: 'تعطیل رسمی ملی',
  },
  {
    id: 'evt-persian-gulf-day',
    titleFa: 'روز ملی خلیج فارس',
    month: 2,
    day: 10,
    type: 'official',
    locationFa: 'بندرعباس، قشم، کیش، بندرلنگه و ابوموسی',
    imageUrl: lenjCraftImg,
    motionVariant: 'b',
    summaryFa: 'بزرگ‌ترین آیین رسمی و فرهنگی دریایی استان برای پاسداشت نام و هویت تاریخی خلیج فارس.',
    customsFa: 'رژه شناورهای سنتی و لنج‌های تزیین‌شده، اجرای موسیقی بومی بندری، نمایشگاه اسناد تاریخی و همایش‌های پژوهشی دریایی.',
    officialNoteFa: 'مناسبت رسمی ثبت‌شده در تقویم ملی ایران',
  },
  {
    id: 'evt-fishing-season',
    titleFa: 'آیین گشایش فصل سنتی دریانوردی و صید',
    month: 3,
    day: 12,
    type: 'indigenous',
    locationFa: 'بندرعباس، بندرخمیر، سیریک و جاسک',
    imageUrl: menAttireImg,
    motionVariant: 'c',
    summaryFa: 'گردهمایی ناخدایان و صیادان برای بررسی وضعیت دریا، مرمت تورها و دعا برای صید پر برکت.',
    customsFa: 'آیین همیاری در تعمیر قایق‌ها و تورهای صیادی، مشورت با پیشکسوتان هواشناسی سنتی و پذیرایی صبحانه محلی.',
  },
  {
    id: 'evt-nowruz-sayyad',
    titleFa: 'جشن باستانی نوروز صیاد',
    month: 4,
    day: 31,
    type: 'indigenous',
    locationFa: 'سلخ قشم، جزیره هرمز و بنادر هرمزگان',
    imageUrl: nowruzSayyadImg,
    motionVariant: 'a',
    summaryFa: 'نمادین‌ترین آیین بومی دریایی استان؛ تعطیلی یک‌روزه صید برای احترام به دریا و آغاز سال جدید صیادی.',
    customsFa: 'لباس نو پوشیدن، تزیین لنج‌ها با پارچه‌های رنگارنگ، نواختن دهل و جفتی، توزیع غذای نذری و رقص‌های ساحلی.',
  },
  {
    id: 'evt-palm-harvest',
    titleFa: 'جشن خرماپزان و برداشت رطب و پیارم',
    month: 5,
    day: 15,
    type: 'ritual',
    locationFa: 'میناب، رودان، حاجی‌آباد و بشاگرد',
    imageUrl: palmHarvestImg,
    motionVariant: 'b',
    summaryFa: 'جشن شکرگزاری باغداران نخلستان هم‌زمان با رسیدن مرغوب‌ترین خرماهای صادراتی هرمزگان.',
    customsFa: 'جمع‌آوری گروهی خرما در سبدهای حصیری، تهیه شیره و رنگینک، موسیقی روستایی و بازارچه فرآورده‌های نخل.',
  },
  {
    id: 'evt-garden-thanks',
    titleFa: 'آیین شکرگزاری نخلستان و گردهمایی صنایع حصیری',
    month: 6,
    day: 20,
    type: 'market',
    locationFa: 'میناب و روستاهای بخش مرکزی',
    imageUrl: minabMarketImg,
    motionVariant: 'c',
    summaryFa: 'تجلیل از باغداران پیشکسوت و نمایشگاه دست‌بافته‌های برگ نخل (سوند، کَتَپ و سفره حصیری).',
    customsFa: 'کارگاه زنده حصیربافی بانوان، عرضه مستقیم محصولات ارگانیک و معرفی شیوه‌های آبیاری سنتی باغ‌ها.',
  },
  {
    id: 'evt-handicraft-day',
    titleFa: 'روز بزرگداشت صنایع دستی و لباس بومی هرمزگان',
    month: 7,
    day: 15,
    type: 'ritual',
    locationFa: 'بندرعباس، بستک، بندرلنگه و قشم',
    imageUrl: womenAttireImg,
    motionVariant: 'a',
    summaryFa: 'نمایشگاه زنده هنرهای گلابتون‌دوزی، خوس‌دوزی، برقع‌دوزی، شک‌بافی و پوشش‌های اصیل خانم‌ها و آقایان.',
    customsFa: 'رژه پوشش سنتی شهرستان‌های ۱۳گانه، معرفی کارگاه‌های بانوان هنرمند و آموزش رایگان گره‌ها و نقوش سنتی.',
  },
  {
    id: 'evt-autumn-bazaar',
    titleFa: 'آغاز فصل رونق پنجشنبه‌بازار بزرگ میناب',
    month: 8,
    day: 1,
    type: 'market',
    locationFa: 'شهرستان میناب',
    imageUrl: culinaryMarketImg,
    motionVariant: 'b',
    summaryFa: 'با خنک‌شدن هوا، پنجشنبه‌بازار سنتی میناب رنگارنگ‌ترین فصل خرید، تعامل فرهنگی و گردشگری خود را آغاز می‌کند.',
    customsFa: 'حضور بانوان با برقع‌های رنگین، عرضه سفال شهوار، ادویه‌های محلی، ماهی تازه، مهیاوه و سوراغ.',
  },
  {
    id: 'evt-music-lenj',
    titleFa: 'شب‌های موسیقی جفتی‌نوازی و آیین لنج‌سازی',
    month: 9,
    day: 15,
    type: 'ritual',
    locationFa: 'بندر کنگ و بندرلنگه',
    imageUrl: musicRitualImg,
    motionVariant: 'c',
    summaryFa: 'گردهمایی استادان جفتی، عود، دهل و شروه در کنار کارگاه‌های تاریخی ساخت لنج چوبی.',
    customsFa: 'اجرای زنده آوازهای دریانوردی یامال، رونمایی از پژوهش‌های موسیقی بومی و بازدید شبانه از بافت تاریخی کنگ.',
  },
  {
    id: 'evt-yalda-bandari',
    titleFa: 'آیین شب چله (یلدای بندری)',
    month: 9,
    day: 30,
    type: 'ritual',
    locationFa: 'بندرعباس، بستک، حاجی‌آباد و جزایر',
    imageUrl: bastakHeritageImg,
    motionVariant: 'a',
    summaryFa: 'بلندترین شب سال با حال‌وهوای گرم جنوبی، شعرخوانی محلی، حافظ‌خوانی و سفره‌های میوه و خرما.',
    customsFa: 'پخت شیرینی‌ها و نان‌های محلی رگاگ، سرو انار، هندوانه و خرمای پیارم همراه با دوبیتی‌خوانی بستکی و بندری.',
  },
  {
    id: 'evt-hormuz-festival',
    titleFa: 'جشنواره فرهنگ، هنر و خاک سرخ جزیره هرمز',
    month: 10,
    day: 20,
    type: 'indigenous',
    locationFa: 'جزیره هرمز (ساحل سرخ و قلعه پرتغالی‌ها)',
    imageUrl: hormuzImg,
    motionVariant: 'b',
    summaryFa: 'پاسداشت هنر محیطی، حفاظت از خاک‌های کمیاب گلک و معرفی فرهنگ مهمان‌نواز مردم هرمز.',
    customsFa: 'پایش آگاهانه طبیعت، معرفی خوراک سنتی سوراغ، نشست‌های زمین‌شناسی و نمایشگاه هنرهای ساحلی.',
  },
  {
    id: 'evt-tourism-culinary',
    titleFa: 'نمایشگاه استانی لباس، غذاهای بومی و گردشگری',
    month: 11,
    day: 18,
    type: 'official',
    locationFa: 'مرکز استان — بندرعباس',
    imageUrl: culinaryMarketImg,
    motionVariant: 'c',
    summaryFa: 'معرفی جاذبه‌ها، آیین‌ها و تنوع غذایی تمام ۱۳ شهرستان استان هرمزگان برای گردشگران و پژوهشگران.',
    customsFa: 'غرفه‌های زنده پخت قلیه‌ماهی و هواری، معرفی پوشش‌های سنتی، نشست‌های پژوهشی و تورهای آشنایی.',
  },
  {
    id: 'evt-bahman-22',
    titleFa: 'آیین‌های رسمی و نمایشگاه میراث دریایی هرمزگان',
    month: 11,
    day: 22,
    type: 'official',
    locationFa: 'سراسر شهرستان‌های استان',
    imageUrl: bandarLengehImg,
    motionVariant: 'a',
    summaryFa: 'برگزاری مراسم رسمی با حضور اقشار مختلف و نمایش دستاوردهای فرهنگی و دریایی استان.',
    customsFa: 'غرفه‌های معرفی تاریخ، صنایع دریایی، پوشش‌های سنتی و اجرای سرودهای محلی.',
    officialNoteFa: 'تعطیل رسمی ملی',
  },
  {
    id: 'evt-pre-nowruz',
    titleFa: 'بازار شب عید و آیین پاک‌سازی سواحل و برکه‌ها',
    month: 12,
    day: 10,
    type: 'indigenous',
    locationFa: 'بندرعباس، بندرخمیر، قشم و پارسیان',
    imageUrl: hennaWeddingImg,
    motionVariant: 'b',
    summaryFa: 'پیشواز بهار با خانه‌تکانی، خرید لباس گلابتون، پاک‌سازی داوطلبانه سواحل و آماده شدن برای میزبانی از مسافران نوروزی.',
    customsFa: 'پخت شیرینی‌های سنتی، حنابندان بهاری و همکاری جوانان و NGOهای محلی در حفظ تمیزی خلیج فارس.',
  },
];

export const HORMOZGAN_GLOSSARY: GlossaryEntry[] = [
  {
    termFa: 'گلابتون‌دوزی',
    pronunciationFa: 'golābtoon-doozi',
    categoryFa: 'هنر و پوشش',
    meaningFa: 'هنر دوخت سنتی با نخ‌های فلزی طلایی و نقره‌ای بر روی پارچه‌های لباس و شلوار بانوان هرمزگان.',
  },
  {
    termFa: 'کندوره',
    pronunciationFa: 'kandoorah',
    categoryFa: 'پوشش',
    meaningFa: 'پیراهن بلند، آزاد و خنک سنتی بانوان و آقایان در سواحل خلیج فارس با تزیینات ظریف روی یقه و سینه.',
  },
  {
    termFa: 'برقع',
    pronunciationFa: 'borqeh',
    categoryFa: 'پوشش بانوان',
    meaningFa: 'روپوش سنتی و تزئینی صورت در میان بانوان هرمزگان که رنگ و شکل آن نشانه شهر و هویت محلی است.',
  },
  {
    termFa: 'لُنگ',
    pronunciationFa: 'long',
    categoryFa: 'پوشش آقایان',
    meaningFa: 'پارچه نخی رنگین و چهارخانه که مردان ساحلی برای خنکی و راحتی در فعالیت‌های دریایی و روزمره می‌بندند.',
  },
  {
    termFa: 'خوس‌دوزی',
    pronunciationFa: 'khoos-doozi',
    categoryFa: 'صنایع دستی',
    meaningFa: 'تزیین شال و پارچه با نوارهای بسیار باریک و درخشان نقره‌ای یا طلایی (خوس) به‌صورت ستاره‌شکل.',
  },
  {
    termFa: 'جفتی',
    pronunciationFa: 'jofti',
    categoryFa: 'موسیقی بومی',
    meaningFa: 'ساز بادی اصیل جنوب ایران متشکل از دو نی جفت‌شده با صدایی شاد و پرطنین در آیین‌ها و عروسی‌ها.',
  },
  {
    termFa: 'گَلاف',
    pronunciationFa: 'gallāf',
    categoryFa: 'دریانوردی',
    meaningFa: 'استادکار ماهر و باتجربه ساخت لنج‌های چوبی که بدون نقشه کاغذی سازه‌های دریایی را می‌سازد.',
  },
  {
    termFa: 'سوراغ',
    pronunciationFa: 'soorāgh',
    categoryFa: 'خوراک بومی',
    meaningFa: 'سس و چاشنی سنتی تهیه شده از ماهی مومغ، پوست نارنج و خاک سرخ خوراکی (گلک) جزیره هرمز.',
  },
  {
    termFa: 'مهیاوه',
    pronunciationFa: 'mahyāveh',
    categoryFa: 'خوراک بومی',
    meaningFa: 'چاشنی باستانی و مقوی جنوب ایران حاصل از تخمیر ماهی ریز، خردل، رازیانه و ادویه‌های معطر.',
  },
  {
    termFa: 'هواری',
    pronunciationFa: 'havāri',
    categoryFa: 'خوراک بومی',
    meaningFa: 'پلو مخلوط مجلسی هرمزگانی با ماهی یا میگو، سبزی معطر، سیر، پیاز و ادویه‌های گرم جنوبی.',
  },
  {
    termFa: 'بِرکه',
    pronunciationFa: 'berkeh',
    categoryFa: 'معماری بومی',
    meaningFa: 'آب‌انبار سنتی با سقف گنبدی سفید در غرب و مرکز هرمزگان برای ذخیره آب باران در طول سال.',
  },
  {
    termFa: 'کَپَر',
    pronunciationFa: 'kapar',
    categoryFa: 'معماری بومی',
    meaningFa: 'خانه زیست‌پذیر و سازگار با اقلیم ساخته شده از شاخه و برگ درخت نخل در بشاگرد و نواحی روستایی.',
  },
];
