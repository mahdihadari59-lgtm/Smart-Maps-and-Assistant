/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  Award,
  BarChart3,
  BedDouble,
  Building2,
  Calendar,
  Check,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  Headphones,
  Home,
  Landmark,
  Layers,
  MapPin,
  Navigation,
  ShoppingBag,
  Sparkles,
  Square,
  Users,
  Utensils,
  Waves,
} from 'lucide-react';
import { HORMOZGAN_ISLANDS_CAPACITY, type IslandTourismCapacity } from '../data/hormozganIslandsCapacity';
import {
  HORMOZGAN_STAYS_CATALOG,
  WESTERN_AND_KISH_GUIDES,
  type StayProperty,
} from '../data/hormozganWestAndStays';
import { speakPersianFluently, stopPersianSpeech } from '../utils/persianSpeech';
import { toPersianDigits } from '../utils/shamsiCalendar';
import { BandarAbbasDirectoryPanel } from './BandarAbbasDirectoryPanel';

import type { GpsTarget } from '../utils/globalSearch';

interface CountiesKnowledgeViewProps {
  onOpenBusinessMap?: (focus?: { city?: string; businessId?: string }) => void;
  onNavigateGps?: (target: Omit<GpsTarget, 'nonce'>) => void;
}

interface CountyData {
  id: string;
  name: string;
  center: string;
  population: string;
  populationValue: number;
  tourismIndex: number;
  economicIndex: number;
  infrastructureIndex: number;
  attractionsCount: number;
  districts: string[];
  villages: string[];
  handicrafts: string[];
  bazaars: string[];
  dialect: string;
  ceremonies: string[];
  tourism: string[];
  routes: string[];
  administration: string;
  isFeaturedSubHub?: boolean;
  guideCityKey?: string;
}

const COUNTIES_DATA: CountyData[] = [
  {
    id: 'bandar-abbas',
    name: 'شهرستان بندرعباس',
    center: 'شهر بندرعباس',
    population: 'حدود ۷۰۰,۰۰۰ نفر',
    populationValue: 700,
    tourismIndex: 92,
    economicIndex: 95,
    infrastructureIndex: 90,
    attractionsCount: 35,
    districts: ['مرکزی', 'فین', 'تخت', 'قلعه قاضی'],
    villages: ['سرزه', 'گچین', 'تخت', 'فین', 'دق فین', 'آورنگ'],
    handicrafts: ['گلابتون‌دوزی', 'خوس‌دوزی', 'حصیربافی', 'گره‌چینی', 'لنج‌سازی سنتی'],
    bazaars: ['بازار سنتی اوزی‌ها', 'بازار بزرگ هرمزگان', 'بازار ماهی‌فروشان بندرعباس', 'مجتمع ستاره جنوب'],
    dialect: 'بندری (شعبه‌ای از فارسی با واژگان بندری، بلوچی، عربی و وام‌واژه‌های کهن دریایی)',
    ceremonies: ['مراسم زار و هوا', 'جشن مولودی‌خوانی حضرت رسول (ص)', 'مراسم نیمه شعبان در ساحل', 'سنج و دمامه‌زنی عاشورا'],
    tourism: ['حمام گله‌داری', 'معبد هندوها', 'چشمه آبگرم گنو', 'پارک ساحلی غدیر', 'عمارت کلاه‌فرنگی و اسکله شهید حقانی'],
    routes: ['بلوار امام خمینی (ره)', 'بلوار ساحلی غدیر', 'محور بندرعباس - سیرجان', 'جاده ترانزیتی بندرعباس - میناب'],
    administration: 'فرمانداری بندرعباس، استانداری هرمزگان، اداره کل راه و شهرسازی، سازمان بنادر و دریانوردی',
    guideCityKey: 'بندرعباس',
  },
  {
    id: 'qeshm',
    name: 'شهرستان قشم',
    center: 'شهر قشم',
    population: 'حدود ۱۸۰,۰۰۰ نفر',
    populationValue: 180,
    tourismIndex: 98,
    economicIndex: 92,
    infrastructureIndex: 89,
    attractionsCount: 45,
    districts: ['مرکزی', 'شهاب', 'هرمز', 'حرا'],
    villages: ['طبل', 'لافت', 'سوزا', 'سلخ', 'برکه‌سفلین', 'سهیلی', 'گوران'],
    handicrafts: ['گلابتون‌دوزی', 'صنایع دستی صدفی', 'توربافی', 'رودوزی‌های سنتی', 'لنج‌سازی چوبی گوران'],
    bazaars: ['بازار قدیم قشم', 'بازار ستاره', 'بازار فردوسی', 'بازار سنتی درگهان', 'بازار دودلفین درگهان'],
    dialect: 'بندری قشمی (با وام‌واژه‌های کهن بندری و دریانوردی)',
    ceremonies: ['جشن نوروز صیاد', 'مراسم زار و نغمه‌های دریایی جفتی', 'مراسم مولودی‌خوانی مذهبی'],
    tourism: ['دره ستارگان', 'جنگل حرا (حرای قشم)', 'جزایر ناز و هنگام', 'تنگه چاهکوه', 'قلعه پرتغالی‌ها', 'غار نمکدان و لارک'],
    routes: ['بزرگراه خلیج فارس قشم', 'جاده ساحلی جنوبی', 'اسکله پهل به لافت (لندینگ‌کرافت)', 'خط دریایی حقانی – قشم/هرمز/لارک'],
    administration: 'فرمانداری قشم، سازمان منطقه آزاد قشم، بخشداری‌های تابعه',
  },
  {
    id: 'kish',
    name: 'جزیره کیش (بخش کیش)',
    center: 'شهر کیش',
    population: 'حدود ۴۵,۰۰۰ نفر (ساکن)',
    populationValue: 45,
    tourismIndex: 97,
    economicIndex: 94,
    infrastructureIndex: 96,
    attractionsCount: 28,
    districts: ['بخش کیش (منطقه آزاد کیش)', 'لاوان', 'هندورابی'],
    villages: ['محله بومی صفین', 'محله باغو', 'جزیره هندورابی', 'روستای جزیره لاوان'],
    handicrafts: ['صنایع دستی صدفی', 'توربافی و گرگوربافی', 'ماکت لنج سنتی', 'نقش حنا و رودوزی ساحلی'],
    bazaars: ['بازار پردیس ۱ و ۲', 'مرکز تجاری کیش', 'بازار عرب‌ها (صفین)', 'بازار مرجان و دامون'],
    dialect: 'بندری و عربی ساحلی در بافت بومی صفین؛ میزبان لهجه‌ها و گردشگران سراسر کشور',
    ceremonies: ['آیین‌های صید مروارید و دریانوردی', 'جشنواره‌های تابستانی و زمستانی کیش', 'موسیقی سنتی ساحلی'],
    tourism: ['شهر باستانی حریره', 'شهر زیرزمینی کاریز (۲۵۰۰ ساله)', 'کشتی یونانی', 'آب‌انبار پنج بادگیر', 'سواحل مرجانی و پارک دلفین‌ها'],
    routes: ['فرودگاه بین‌المللی کیش', 'خط دریایی بندر چارک – کیش', 'خط دریایی بندر آفتاب – کیش', 'خط دریایی بندرلنگه – کیش'],
    administration: 'سازمان منطقه آزاد کیش، بخشداری کیش (تابع شهرستان بندرلنگه)',
    isFeaturedSubHub: true,
    guideCityKey: 'جزیره کیش',
  },
  {
    id: 'lengeh',
    name: 'شهرستان بندرلنگه',
    center: 'شهر بندرلنگه',
    population: 'حدود ۱۶۰,۰۰۰ نفر',
    populationValue: 160,
    tourismIndex: 88,
    economicIndex: 86,
    infrastructureIndex: 80,
    attractionsCount: 34,
    districts: ['مرکزی', 'شیبکوه', 'مهران', 'کیش'],
    villages: ['مقام', 'شناس', 'مهران', 'بستانه', 'حسینه', 'مغویه', 'چارک', 'آفتاب'],
    handicrafts: ['لنج‌سازی سنتی (ثبت جهانی یونسکو)', 'خوس‌دوزی', 'گلابتون‌دوزی', 'بادگیرسازی سنتی'],
    bazaars: ['بازار مساح بندرلنگه', 'بازار سنتی لنگه', 'بازار مرزی بندرچارک', 'بازار ماهی و ادویه قدیم'],
    dialect: 'بندرلنگه‌ای (ترکیب دلنشین بندری، اچمی و اصطلاحات کهن دریانوردی و تجارت مروارید)',
    ceremonies: ['مراسم لیوا، عود و جفتی', 'آیین‌های ناخدایی و صیادان خلیج فارس', 'شب‌نشینی‌های سنتی ماه رمضان'],
    tourism: ['عمارت تاریخی فکری', 'مسجد ملک‌ابن‌عباس', 'خانه سعیدی و گلبتان', 'بندر تاریخی کنگ و چارک', 'ساحل صخره‌ای مقام'],
    routes: ['محور ساحلی بندرعباس – بندرخمیر – بندرلنگه', 'جاده بندرلنگه – پارسیان', 'محور بندرلنگه – بستک – لار', 'فرودگاه بین‌المللی بندرلنگه'],
    administration: 'فرمانداری بندرلنگه، گمرک و اداره بنادر و دریانوردی بندرلنگه',
    guideCityKey: 'بندرلنگه',
  },
  {
    id: 'kong',
    name: 'بندر تاریخی کنگ',
    center: 'شهر بندر کنگ',
    population: 'حدود ۲۰,۰۰۰ نفر',
    populationValue: 20,
    tourismIndex: 91,
    economicIndex: 79,
    infrastructureIndex: 77,
    attractionsCount: 22,
    districts: ['بخش مرکزی شهرستان بندرلنگه'],
    villages: ['بافت تاریخی ساحلی کنگ', 'محدوده کارگاه‌های لنج‌سازی', 'مغویه (پیرامون)'],
    handicrafts: ['لنج‌سازی چوبی سنتی (میراث ناملموس یونسکو)', 'ساخت ادوات دریانوردی و طناب‌بافی', 'خوس‌دوزی و گلابتون‌دوزی'],
    bazaars: ['بازارچه سنتی ساحلی کنگ', 'فروشگاه‌های ادویه و صنایع دریایی بافت قدیم'],
    dialect: 'گویش ساحلی بندری کنگ سرشار از اصطلاحات اصیل ملوانی، جاشویی و ستاره‌شناسی دریایی',
    ceremonies: ['آیین به آب انداختن لنج (تشنه‌بندی و دمام‌زنی)', 'نغمه‌های دریایی نیمه و هیمه', 'جشن‌های سنتی ناخدایان'],
    tourism: ['کارگاه‌های فعال لنج‌سازی سنتی', 'بقایای قلعه پرتغالی‌ها', 'موزه مردم‌شناسی کنگ و خانه ناخدایان', 'برکه دریا دولت و ساحل غروب'],
    routes: ['محور ساحلی بندرلنگه – کنگ (۷.۴ کم)', 'دسترسی دریایی اسکله کنگ', 'نزدیک فرودگاه بندرلنگه'],
    administration: 'شهرداری بندر کنگ، پایگاه میراث فرهنگی بافت تاریخی کنگ (تابع شهرستان بندرلنگه)',
    isFeaturedSubHub: true,
    guideCityKey: 'بندر کنگ',
  },
  {
    id: 'bastak',
    name: 'شهرستان بستک',
    center: 'شهر بستک',
    population: 'حدود ۸۲,۰۰۰ نفر',
    populationValue: 82,
    tourismIndex: 84,
    economicIndex: 78,
    infrastructureIndex: 75,
    attractionsCount: 30,
    districts: ['مرکزی', 'کوخرد و هرنگ', 'جناح'],
    villages: ['کوخرد', 'هرنگ', 'تدرویه', 'فتویه', 'دهتل', 'گوده', 'کمشک'],
    handicrafts: ['خوس‌دوزی بستکی', 'گلابتون‌دوزی', 'معماری سنگی و گچ‌بری هندسی', 'ساخت برکه و بادگیر سنتی'],
    bazaars: ['بازار تاریخی بستک', 'بازارچه سنتی و شیرینی‌پزی محلی', 'بازار جناح'],
    dialect: 'اچمی / بستکی (از کهن‌ترین شاخه‌های زبان‌های ایرانی با سنت غنی ادبی و موسیقی)',
    ceremonies: ['موسیقی کلاسیک بستکی (عود و کمانچه)', 'آیین‌های مولودی‌خوانی و وقف فرهنگی', 'جشن‌های سنتی عید فطر و قربان'],
    tourism: ['حمام خانی بستک', 'کاروانسرای بستک', 'برکه‌های گنبدی شیخ یوسف و کریکی', 'مدرسه مصطفویه و دشت تدرویه'],
    routes: ['محور بندرعباس – کهورستان – بستک (۲۳۰ کم)', 'محور بستک – بندرلنگه (۱۰۵ کم)', 'جاده بستک – لار'],
    administration: 'فرمانداری بستک، شهرداری بستک، بخشداری‌های جناح و کوخرد',
    guideCityKey: 'بستک',
  },
  {
    id: 'jenah',
    name: 'شهر جناح (بخش جناح)',
    center: 'شهر جناح',
    population: 'حدود ۲۴,۰۰۰ نفر (بخش جناح)',
    populationValue: 24,
    tourismIndex: 80,
    economicIndex: 76,
    infrastructureIndex: 74,
    attractionsCount: 19,
    districts: ['بخش جناح (شهرستان بستک)'],
    villages: ['کمشک', 'هرنگ', 'فرامرزان', 'چاه‌دزدان', 'داربست', 'هنگویه'],
    handicrafts: ['گلابتون‌دوزی و خوس‌دوزی بانوان جناح', 'شیرینی‌پزی و نان محلی سنتی', 'حصیربافی و صنایع نخل'],
    bazaars: ['بازارچه محلی جناح', 'مراکز عرضه سوغات، خرما و شیرینی سنتی جناح'],
    dialect: 'گویش شیرین اچمی (بخش جناح) با واژگان اصیل بومی و سنت ادبی و شعر محلی',
    ceremonies: ['سنت ریشه‌دار وقف علمی و خیریه مردمی', 'مولودی‌خوانی و آیین‌های مذهبی و عید فطر', 'مهمان‌نوازی سنتی نخلستان‌ها'],
    tourism: ['مسجد جامع تاریخی جناح', 'برکه‌های گنبدی و قنات‌های کهن', 'باغ‌های نخل و مرکبات دشت جناح', 'روستاهای تاریخی کمشک و هرنگ'],
    routes: ['محور بستک – جناح (۲۶ کم)', 'محور بندرلنگه – جناح – لامرد'],
    administration: 'بخشداری جناح و شهرداری جناح (تابع شهرستان بستک)',
    isFeaturedSubHub: true,
    guideCityKey: 'جناح',
  },
  {
    id: 'minab',
    name: 'شهرستان میناب',
    center: 'شهر میناب',
    population: 'حدود ۲۶۰,۰۰۰ نفر',
    populationValue: 260,
    tourismIndex: 85,
    economicIndex: 78,
    infrastructureIndex: 75,
    attractionsCount: 28,
    districts: ['مرکزی', 'توکهور', 'سندرک', 'بیکاه', 'تیرور'],
    villages: ['تیرور', 'تمبک', 'سندرک', 'نوبند', 'زهرو', 'حاجی‌آباد میناب'],
    handicrafts: ['سفال‌گری میناب (جهله)', 'حصیربافی (کپر و سواس)', 'چنته‌بافی', 'خوس‌دوزی'],
    bazaars: ['پنج‌شنبه بازار تاریخی میناب', 'بازار سنتی میناب', 'بازار مرکزی شهر'],
    dialect: 'مینابی (شاخه اصیل گویش‌های هرمزگانی با آواهای کهن)',
    ceremonies: ['آیین پنج‌شنبه بازار سنتی', 'مراسم علم‌گردانی محرم', 'مراسم عروسی‌های سنتی هفت‌روزه'],
    tourism: ['قلعه هزاره میناب (بی‌بی نصرت)', 'باغات سرسبز انار و مرکبات میناب', 'سد استقلال میناب', 'ساحل بندیک'],
    routes: ['محور ترانزیتی بندرعباس - میناب - جاسک', 'جاده میناب به بشاگرد'],
    administration: 'فرمانداری میناب، شهرداری میناب، بخشداری‌های تابعه',
  },
  {
    id: 'jask',
    name: 'شهرستان جاسک',
    center: 'شهر بندر جاسک',
    population: 'حدود ۶۰,۰۰۰ نفر',
    populationValue: 60,
    tourismIndex: 70,
    economicIndex: 72,
    infrastructureIndex: 68,
    attractionsCount: 18,
    districts: ['مرکزی', 'لیردف', 'گافر و پارام'],
    villages: ['لیردف', 'کواتی', 'سدیج', 'شگیم', 'پرکان'],
    handicrafts: ['سوزن‌دوزی بلوچی', 'حصیربافی با برگ داز', 'توربافی صیادی'],
    bazaars: ['بازار سنتی جاسک', 'بازار ماهی‌فروشان جاسک'],
    dialect: 'بندری شرقی و بلوچی مکرانی',
    ceremonies: ['مراسم سنتی بلوچی و بندری مکران', 'مراسم عروسی سنتی مکرانی'],
    tourism: ['کوه‌های گلی مینیاتوری (مریخی) جاسک', 'سواحل بکر مکران', 'فانوس دریایی تاریخی جاسک'],
    routes: ['جاده راهبردی جاسک - چابهار', 'محور میناب - جاسک'],
    administration: 'فرمانداری جاسک، منطقه دوم دریایی ولایت نداجا، بخشداری لیردف',
  },
  {
    id: 'hajiabad',
    name: 'شهرستان حاجی‌آباد',
    center: 'شهر حاجی‌آباد',
    population: 'حدود ۷۰,۰۰۰ نفر',
    populationValue: 70,
    tourismIndex: 74,
    economicIndex: 70,
    infrastructureIndex: 72,
    attractionsCount: 20,
    districts: ['مرکزی', 'فارغان', 'احمدی'],
    villages: ['فارغان', 'سرچاهان', 'تطعونی', 'احمدی', 'برآب', 'طارم'],
    handicrafts: ['قالی‌بافی', 'گلیم‌بافی', 'صنایع دستی حصیری', 'فرش دستباف'],
    bazaars: ['بازار بزرگ حاجی‌آباد', 'بازار سنتی میوه و تره‌بار'],
    dialect: 'فارسی جنوبی با لحن کوهستانی و نزدیک به کرمانی',
    ceremonies: ['مراسم برداشت مرکبات و خرما', 'آیین‌های سنتی باران‌خواهی (باران‌بارانی)'],
    tourism: ['چشمه‌های آبگرم معدنی حاجی‌آباد', 'قلعه تاریخی حاجی‌آباد', 'باغات وسیع نارنگی فارغان', 'روستای پلکانی فارغان'],
    routes: ['محور ترانزیتی بندرعباس - سیرجان - شیراز'],
    administration: 'فرمانداری حاجی‌آباد، جهاد کشاورزی، شهرداری حاجی‌آباد',
  },
  {
    id: 'roodan',
    name: 'شهرستان رودان (بهشت جنوب)',
    center: 'شهر رودان (دهبارز)',
    population: 'حدود ۱۳۰,۰۰۰ نفر',
    populationValue: 130,
    tourismIndex: 78,
    economicIndex: 75,
    infrastructureIndex: 73,
    attractionsCount: 22,
    districts: ['مرکزی', 'رودخانه', 'برکه‌سفلین', 'بیدستان'],
    villages: ['زیارتعلی', 'برکه', 'مسافرآباد', 'خیرآباد', 'جغین'],
    handicrafts: ['سوزن‌دوزی', 'حصیربافی پیشرفته', 'ساخت ادوات کشاورزی سنتی', 'سفال‌گری'],
    bazaars: ['بازار سنتی دهبارز', 'بازار روز رودان'],
    dialect: 'رودانی (شاخه شیرین گویش هرمزگانی با واژگان باغی و کشاورزی)',
    ceremonies: ['آیین‌های شکرگزاری برداشت مرکبات و لیمو', 'مولودی‌خوانی فصل بهار'],
    tourism: ['آبشار فصلی تذرج', 'قلعه کمیز رودان', 'باغات سرسبز لیمو و مرکبات رودان', 'زیارتگاه امامزاده شاه قطب‌الدین'],
    routes: ['محور ارتباطی بندرعباس - رودان - کهنوج'],
    administration: 'فرمانداری رودان، بخشداری‌های تابعه',
  },
  {
    id: 'parsian',
    name: 'شهرستان پارسیان (گاوبندی)',
    center: 'شهر پارسیان',
    population: 'حدود ۵۵,۰۰۰ نفر',
    populationValue: 55,
    tourismIndex: 80,
    economicIndex: 79,
    infrastructureIndex: 76,
    attractionsCount: 24,
    districts: ['مرکزی', 'کوشکنار'],
    villages: ['کوشکنار', 'بیدو', 'تمبو', 'بندر شیوء', 'مهرگان'],
    handicrafts: ['صنایع دریایی', 'حصیربافی', 'خوس‌دوزی'],
    bazaars: ['بازار مرکزی پارسیان', 'بازار مرزی کوشکنار'],
    dialect: 'اچمی و بندری جنوبی',
    ceremonies: ['آیین‌های ساحلی و صیادی خلیج فارس'],
    tourism: ['ساحل مابین کوه و دریا (بنود)', 'گردنه عشاق پارسیان', 'ساحل ملو', 'دسترسی به جزیره مرجانی لاوان'],
    routes: ['جاده ساحلی بوشهر - پارسیان - بندرلنگه'],
    administration: 'فرمانداری پارسیان، گمرک و بندر شیوء',
  },
  {
    id: 'bashagard',
    name: 'شهرستان بشاگرد',
    center: 'شهر سردشت',
    population: 'حدود ۴۵,۰۰۰ نفر',
    populationValue: 45,
    tourismIndex: 62,
    economicIndex: 55,
    infrastructureIndex: 60,
    attractionsCount: 15,
    districts: ['مرکزی', 'گافر و پارام', 'گوهران'],
    villages: ['گوهران', 'سردشت', 'درپهن', 'اهون', 'ساهمند', 'کاور'],
    handicrafts: ['حصیربافی پیشرفته با داز', 'سوزن‌دوزی بلوچی بشاگردی', 'بافندگی پادری و خورجین'],
    bazaars: ['بازار محلی سردشت بشاگرد'],
    dialect: 'بشاگردی (گویش کهن ایران باستان با ریشه‌های پهلوی)',
    ceremonies: ['آیین‌های سنتی کوهستانی بشاگرد', 'مراسم سنتی عروسی‌های محلی'],
    tourism: ['منطقه کوهستانی و بکر بشاگرد', 'رودخانه‌های خروشان و آبشارهای محلی', 'چشم‌اندازهای طبیعی کوه شاه'],
    routes: ['محور میناب - سردشت بشاگرد'],
    administration: 'فرمانداری بشاگرد، بخشداری گوهران',
  },
  {
    id: 'sirik',
    name: 'شهرستان سیریک',
    center: 'شهر بندر سیریک',
    population: 'حدود ۵۰,۰۰۰ نفر',
    populationValue: 50,
    tourismIndex: 75,
    economicIndex: 72,
    infrastructureIndex: 70,
    attractionsCount: 19,
    districts: ['مرکزی', 'بمستان', 'کوهستک'],
    villages: ['کوهستک', 'گگ‌پر', 'گرگان', 'بمستان', 'تشی', 'سرزه سیریک'],
    handicrafts: ['توربافی صیادی', 'گلابتون‌دوزی', 'حصیربافی'],
    bazaars: ['بازار میگو و ماهی سیریک', 'بازار سنتی بندر کوهستک'],
    dialect: 'بندری ساحلی مکران',
    ceremonies: ['مراسم صیادان ساحل سیریک', 'آیین‌های ماه رمضان'],
    tourism: ['تالاب بین‌المللی آذینی (سیریک)', 'بندر تاریخی کوهستک', 'ساحل ماسه‌ای و بکر سیریک'],
    routes: ['محور میناب - سیریک - جاسک'],
    administration: 'فرمانداری سیریک، گمرک کوهستک',
  },
  {
    id: 'abumusa',
    name: 'شهرستان ابوموسی',
    center: 'شهر ابوموسی',
    population: 'حدود ۷,۰۰۰ نفر',
    populationValue: 7,
    tourismIndex: 68,
    economicIndex: 70,
    infrastructureIndex: 75,
    attractionsCount: 12,
    districts: ['مرکزی', 'تنب بزرگ', 'سیری'],
    villages: ['جزیره تنب بزرگ', 'جزیره تنب کوچک', 'جزیره ابوموسی'],
    handicrafts: ['صنایع دستی صدفی', 'ماکت لنج و صنایع دریایی'],
    bazaars: ['بازار خلیج فارس ابوموسی'],
    dialect: 'بندری خلیج فارس',
    ceremonies: ['آیین‌های پاسداشت خلیج فارس و روز ملی خلیج فارس'],
    tourism: ['سواحل نیلگون خلیج فارس در ابوموسی', 'پارک‌های ساحلی و سایت‌های غواصی جزیره ابوموسی'],
    routes: ['خطوط هوایی و دریایی بندرعباس به ابوموسی'],
    administration: 'فرمانداری ابوموسی، فرمانداری ویژه جزایر ایرانی خلیج فارس',
  },
  {
    id: 'khamir',
    name: 'شهرستان بندرخمیر',
    center: 'شهر بندرخمیر',
    population: 'حدود ۶۰,۰۰۰ نفر',
    populationValue: 60,
    tourismIndex: 77,
    economicIndex: 76,
    infrastructureIndex: 74,
    attractionsCount: 21,
    districts: ['مرکزی', 'رویدر'],
    villages: ['رویدر', 'پل', 'لشتان', 'نیمس', 'کهورستان', 'نیمه‌کار'],
    handicrafts: ['لنج‌سازی', 'حصیربافی', 'کوزه‌گری و سفال‌گری'],
    bazaars: ['بازار سنتی بندرخمیر', 'بازار مرزی پل'],
    dialect: 'بندری و لاری خمیری',
    ceremonies: ['مراسم سنتی جنگل‌های حرا', 'مراسم مذهبی و مولودی‌خوانی'],
    tourism: ['جنگل‌های حرا (تالاب خوروربیان)', 'چشمه‌های آبگرم خمیر', 'قلعه لشتان', 'بندر پل'],
    routes: ['جاده ترانزیتی بندرعباس - بندرلنگه (گذرگاه بندر پل)'],
    administration: 'فرمانداری بندرخمیر، بخشداری رویدر',
  },
];

type ViewMode = 'detail' | 'islands' | 'comparison';

export function CountiesKnowledgeView({
  onOpenBusinessMap,
  onNavigateGps,
}: CountiesKnowledgeViewProps = {}) {
  const [selectedCountyId, setSelectedCountyId] = useState<string>('lengeh');
  const [selectedIslandId, setSelectedIslandId] = useState<IslandTourismCapacity['id']>('qeshm');
  const [viewMode, setViewMode] = useState<ViewMode>('detail');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopPersianSpeech();
    };
  }, []);

  const selectedCounty = useMemo(
    () => COUNTIES_DATA.find((c) => c.id === selectedCountyId) ?? COUNTIES_DATA[0],
    [selectedCountyId]
  );

  const matchedGuide = useMemo(() => {
    if (!selectedCounty.guideCityKey) return null;
    return WESTERN_AND_KISH_GUIDES.find((g) => g.cityFa === selectedCounty.guideCityKey) ?? null;
  }, [selectedCounty.guideCityKey]);

  const matchedStays: StayProperty[] = useMemo(() => {
    if (!selectedCounty.guideCityKey) return [];
    return HORMOZGAN_STAYS_CATALOG.filter((s) => s.cityFa === selectedCounty.guideCityKey);
  }, [selectedCounty.guideCityKey]);

  const selectedIsland = useMemo(
    () =>
      HORMOZGAN_ISLANDS_CAPACITY.find((i) => i.id === selectedIslandId) ??
      HORMOZGAN_ISLANDS_CAPACITY[0],
    [selectedIslandId]
  );

  const islandLinkedStays: StayProperty[] = useMemo(() => {
    if (selectedIsland.id === 'kish') {
      return HORMOZGAN_STAYS_CATALOG.filter((s) => s.cityFa === 'جزیره کیش');
    }
    return [];
  }, [selectedIsland.id]);

  const handleCopyCoords = async (id: string, lat: number, lon: number) => {
    try {
      await navigator.clipboard.writeText(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard may be restricted
    }
  };

  const handleToggleSpeech = async (id: string, text: string) => {
    if (speakingId === id) {
      stopPersianSpeech();
      setSpeakingId(null);
      return;
    }
    stopPersianSpeech();
    setSpeakingId(id);
    await speakPersianFluently(text, {
      style: 'tour_guide',
      language: 'fa-IR',
      onEnd: () => setSpeakingId((prev) => (prev === id ? null : prev)),
      onError: () => setSpeakingId((prev) => (prev === id ? null : prev)),
    });
  };

  const renderStayCard = (stay: StayProperty) => {
    const isHotel = stay.kind === 'hotel';
    return (
      <article
        key={stay.id}
        className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                isHotel
                  ? 'border-sky-200 bg-sky-50 text-sky-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {isHotel ? <BedDouble className="h-3 w-3" /> : <Home className="h-3 w-3" />}
              {stay.ratingLabelFa}
            </span>
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
              {stay.priceTierFa}
            </span>
          </div>
          <div>
            <h5 className="text-sm font-extrabold text-slate-900">{stay.nameFa}</h5>
            <div className="mt-0.5 text-[11px] text-slate-500">{stay.districtFa}</div>
          </div>
          <p className="text-xs leading-relaxed text-slate-700">{stay.summaryFa}</p>
          <div className="flex flex-wrap gap-1.5">
            {stay.amenitiesFa.map((amenity, idx) => (
              <span
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700"
              >
                {amenity}
              </span>
            ))}
          </div>
          <div className="text-[11px] text-slate-600">
            <strong className="font-bold text-slate-800">مناسب برای:</strong> {stay.bestForFa}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopyCoords(stay.id, stay.lat, stay.lon)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {copiedId === stay.id ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  کپی شد
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span dir="ltr" className="font-mono">
                    {stay.lat.toFixed(4)}, {stay.lon.toFixed(4)}
                  </span>
                </>
              )}
            </button>
            <a
              href={`https://www.openstreetmap.org/?mlat=${stay.lat}&mlon=${stay.lon}#map=14/${stay.lat}/${stay.lon}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-800 hover:bg-sky-100"
            >
              <ExternalLink className="h-3 w-3" />
              OSM
            </a>
          </div>
          <div className="flex items-center gap-1.5">
            {onNavigateGps && (
              <button
                type="button"
                onClick={() =>
                  onNavigateGps({
                    id: stay.id,
                    label: stay.nameFa,
                    city: stay.cityFa,
                    lat: stay.lat,
                    lon: stay.lon,
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Navigation className="h-3 w-3" />
                مسیریابی
              </button>
            )}
            {onOpenBusinessMap && (
              <button
                type="button"
                onClick={() => onOpenBusinessMap({ city: stay.cityFa, businessId: stay.id })}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-sky-700 cursor-pointer"
              >
                <MapPin className="h-3 w-3" />
                پین نقشه
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 xl:flex-row xl:items-center">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <Compass className="h-3.5 w-3.5 text-teal-600" />
            دانش‌نامه جامع شهرستان‌ها، غرب هرمزگان، اقامتگاه‌ها و ظرفیت جزایر
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            معرفی شهرستان‌ها، هتل‌ها و بوم‌گردی‌ها و ظرفیت گردشگری جزایر خلیج فارس
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            شامل اطلاعات تخصصی ۱۳ شهرستان به‌همراه پرونده ویژه بندرلنگه، بندر کنگ، بستک، جناح و کیش،
            کاتالوگ اقامتگاه‌ها و بررسی جامع جزایر قشم، کیش، لارک و لاوان.
          </p>
        </div>

        {/* View Mode Toggle */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('detail')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition-colors cursor-pointer ${
              viewMode === 'detail'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            شهرستان‌ها و شهرهای منتخب
          </button>
          <button
            type="button"
            onClick={() => setViewMode('islands')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition-colors cursor-pointer ${
              viewMode === 'islands'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Waves className="h-3.5 w-3.5" />
            ظرفیت گردشگری جزایر
          </button>
          <button
            type="button"
            onClick={() => setViewMode('comparison')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition-colors cursor-pointer ${
              viewMode === 'comparison'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            مقایسه آماری
          </button>
        </div>
      </div>

      {viewMode === 'islands' ? (
        /* Islands Tourism Capacity View: Qeshm, Kish, Larak, Lavan */
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 sm:text-lg">
                  <Anchor className="h-5 w-5 text-sky-600" />
                  ظرفیت گردشگری جزایر قشم، کیش، لارک و لاوان
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  مقایسه شاخص‌های گردشگری دریایی، بوم‌گردی، زیرساخت اقامتی و فرصت‌های سرمایه‌گذاری
                  در ۴ جزیره راهبردی استان هرمزگان.
                </p>
              </div>
              {onOpenBusinessMap && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenBusinessMap(
                      selectedIsland.id === 'kish' ? { city: 'جزیره کیش' } : undefined
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
                >
                  <MapPin className="h-4 w-4" />
                  نقشه موقعیت جزایر و اقامتگاه‌ها
                </button>
              )}
            </div>

            {/* 4 Island Selector Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {HORMOZGAN_ISLANDS_CAPACITY.map((island) => {
                const isSelected = island.id === selectedIsland.id;
                return (
                  <button
                    key={island.id}
                    type="button"
                    onClick={() => setSelectedIslandId(island.id)}
                    className={`rounded-2xl border p-4 text-right transition cursor-pointer ${
                      isSelected
                        ? 'border-sky-600 bg-sky-600 text-white shadow-md'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-sky-300 hover:bg-sky-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold">{island.nameFa}</span>
                      <Waves
                        className={`h-4 w-4 shrink-0 ${
                          isSelected ? 'text-sky-100' : 'text-sky-600'
                        }`}
                      />
                    </div>
                    <div
                      className={`mt-1 text-[11px] ${
                        isSelected ? 'text-sky-100' : 'text-slate-500'
                      }`}
                    >
                      مساحت: {island.areaKm2}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold">
                      <span>گردشگری: {toPersianDigits(island.tourismScore)}%</span>
                      <span>بوم‌زیستی: {toPersianDigits(island.ecoScore)}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Island Deep Profile */}
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                    {selectedIsland.nameFa}
                  </h3>
                  <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
                    {selectedIsland.countyFa}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    <Calendar className="h-3 w-3" />
                    بهترین فصل: {selectedIsland.bestSeasonFa}
                  </span>
                </div>
                <p className="text-xs font-semibold text-sky-800 sm:text-sm">
                  {selectedIsland.subtitleFa}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600">
                  <span>
                    <strong className="font-bold text-slate-800">مساحت:</strong>{' '}
                    {selectedIsland.areaKm2}
                  </span>
                  <span>
                    <strong className="font-bold text-slate-800">تیپ ظرفیت:</strong>{' '}
                    {selectedIsland.capacityTierFa}
                  </span>
                  <span>
                    <strong className="font-bold text-slate-800">پتانسیل گردشگر:</strong>{' '}
                    {selectedIsland.annualVisitorPotentialFa}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void handleToggleSpeech(
                      `island-${selectedIsland.id}`,
                      `${selectedIsland.nameFa}. ${selectedIsland.subtitleFa}. ${selectedIsland.capacityTierFa}. ظرفیت پذیرش: ${selectedIsland.annualVisitorPotentialFa}. ${selectedIsland.stayOptionsFa} بهترین فصل سفر: ${selectedIsland.bestSeasonFa}.`
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    speakingId === `island-${selectedIsland.id}`
                      ? 'bg-rose-600 text-white hover:bg-rose-700'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  {speakingId === `island-${selectedIsland.id}` ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" />
                      توقف خوانش
                    </>
                  ) : (
                    <>
                      <Headphones className="h-3.5 w-3.5" />
                      خوانش صوتی جزیره
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyCoords(
                      `island-${selectedIsland.id}`,
                      selectedIsland.lat,
                      selectedIsland.lon
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {copiedId === `island-${selectedIsland.id}` ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      کپی شد
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span dir="ltr" className="font-mono text-[11px]">
                        {selectedIsland.lat.toFixed(4)}, {selectedIsland.lon.toFixed(4)}
                      </span>
                    </>
                  )}
                </button>
                {onNavigateGps && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateGps({
                        id: `island-${selectedIsland.id}`,
                        label: selectedIsland.nameFa,
                        city: selectedIsland.countyFa,
                        lat: selectedIsland.lat,
                        lon: selectedIsland.lon,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    مسیریابی GPS
                  </button>
                )}
                <a
                  href={`https://www.openstreetmap.org/?mlat=${selectedIsland.lat}&mlon=${selectedIsland.lon}#map=11/${selectedIsland.lat}/${selectedIsland.lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  نقشه جزیره
                </a>
              </div>
            </div>

            {/* Island Capacity Score Bars */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                { label: 'ظرفیت کلی گردشگری', val: selectedIsland.tourismScore, bar: 'bg-sky-600' },
                { label: 'ارزش اکوتوریستی و زیست‌محیطی', val: selectedIsland.ecoScore, bar: 'bg-emerald-600' },
                { label: 'زیرساخت اقامت و دسترسی', val: selectedIsland.infrastructureScore, bar: 'bg-indigo-600' },
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700">{metric.label}</span>
                    <span className="font-mono text-slate-900">{toPersianDigits(metric.val)}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${metric.bar}`}
                      style={{ width: `${metric.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Detailed Island Sections */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <Waves className="h-4 w-4 text-sky-600" />
                  ظرفیت گردشگری دریایی و تفریحات آبی
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {selectedIsland.marineTourismFa.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <Landmark className="h-4 w-4 text-emerald-700" />
                  میراث تاریخی و جاذبه‌های طبیعی
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {selectedIsland.heritageAndNatureFa.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <BedDouble className="h-4 w-4 text-teal-700" />
                  وضعیت اقامت، هتل‌ها و بوم‌گردی‌ها
                </h4>
                <p className="text-xs leading-relaxed text-slate-700">
                  {selectedIsland.stayOptionsFa}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <Sparkles className="h-4 w-4 text-indigo-700" />
                  ظرفیت سرمایه‌گذاری و توسعه پایدار
                </h4>
                <p className="text-xs leading-relaxed text-slate-700">
                  {selectedIsland.investmentCapacityFa}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <Users className="h-4 w-4 text-amber-700" />
                  فرهنگ و جامعه بومی جزیره
                </h4>
                <p className="text-xs leading-relaxed text-slate-700">
                  {selectedIsland.localCultureFa}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <Navigation className="h-4 w-4 text-sky-700" />
                  مسیرهای دسترسی هوایی و دریایی
                </h4>
                <p className="text-xs leading-relaxed text-slate-700">{selectedIsland.accessFa}</p>
              </div>
            </div>

            {/* Linked Stays for Kish Island */}
            {islandLinkedStays.length > 0 && (
              <div className="space-y-3 border-t border-slate-200 pt-5">
                <h4 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <BedDouble className="h-4 w-4 text-sky-700" />
                  هتل‌ها و اقامتگاه بوم‌گردی منتخب در {selectedIsland.nameFa}
                </h4>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {islandLinkedStays.map(renderStayCard)}
                </div>
              </div>
            )}
          </div>

          {/* 4-Island Comparative Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                <tr>
                  <th className="px-4 py-3">جزیره</th>
                  <th className="px-4 py-3">مساحت</th>
                  <th className="px-4 py-3">ظرفیت غالب</th>
                  <th className="px-4 py-3 text-center">گردشگری</th>
                  <th className="px-4 py-3 text-center">بوم‌زیستی</th>
                  <th className="px-4 py-3 text-center">زیرساخت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {HORMOZGAN_ISLANDS_CAPACITY.map((island) => (
                  <tr
                    key={island.id}
                    onClick={() => setSelectedIslandId(island.id)}
                    className={`cursor-pointer transition hover:bg-sky-50/50 ${
                      island.id === selectedIsland.id ? 'bg-sky-50/80 font-semibold' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-extrabold text-slate-900">{island.nameFa}</td>
                    <td className="px-4 py-3">{island.areaKm2}</td>
                    <td className="px-4 py-3">{island.capacityTierFa}</td>
                    <td className="px-4 py-3 text-center font-mono text-sky-700 font-bold">
                      {toPersianDigits(island.tourismScore)}%
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-emerald-700 font-bold">
                      {toPersianDigits(island.ecoScore)}%
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-indigo-700 font-bold">
                      {toPersianDigits(island.infrastructureScore)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : viewMode === 'comparison' ? (
        /* Statistical & Economic Comparison Charts View */
        <div className="space-y-6">
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BarChart3 className="h-4 w-4 text-teal-700" />
              <span>مقایسه شاخص توسعه گردشگری و اقتصادی بین شهرستان‌ها و شهرهای منتخب (%)</span>
            </h3>
            <p className="text-xs text-slate-500">
              امتیاز برآورد شده از ۱۰۰ بر اساس زیرساخت‌ها، گردشگران ورودی، بازارهای سنتی و فعالیت
              تجاری.
            </p>

            <div className="space-y-4 pt-2">
              {COUNTIES_DATA.map((c) => (
                <div
                  key={c.id}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-900">
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
                      {c.name} ({c.center})
                    </span>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                      <span className="rounded border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-teal-800">
                        گردشگری: {toPersianDigits(c.tourismIndex)}%
                      </span>
                      <span className="rounded border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-indigo-800">
                        اقتصادی: {toPersianDigits(c.economicIndex)}%
                      </span>
                      <span className="rounded bg-slate-200 px-2.5 py-0.5 text-slate-700">
                        جاذبه‌ها: {toPersianDigits(c.attractionsCount)} مورد
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-medium text-slate-500">
                        <span>شاخص گردشگری</span>
                        <span className="font-mono font-bold text-teal-700">
                          {toPersianDigits(c.tourismIndex)}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-teal-600 transition-all duration-500"
                          style={{ width: `${c.tourismIndex}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-medium text-slate-500">
                        <span>شاخص اقتصاد و بازارهای محلی</span>
                        <span className="font-mono font-bold text-indigo-700">
                          {toPersianDigits(c.economicIndex)}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                          style={{ width: `${c.economicIndex}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Individual Detail View */
        <>
          {/* County Selector Pills */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <MapPin className="h-4 w-4 text-teal-600" />
                <span>انتخاب شهرستان یا شهر منتخب جهت مشاهده اطلاعات تخصصی:</span>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('islands')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-800 hover:bg-sky-100 cursor-pointer"
              >
                <Waves className="h-3.5 w-3.5" />
                مشاهده ظرفیت جزایر لاوان، لارک، کیش و قشم
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {COUNTIES_DATA.map((c) => {
                const isSelected = c.id === selectedCountyId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCountyId(c.id)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'scale-105 border-teal-600 bg-teal-700 text-white shadow-md'
                        : c.isFeaturedSubHub
                        ? 'border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected County Detailed Dashboard */}
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-8">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 md:flex-row md:items-center">
              <div>
                <div className="font-mono text-xs font-bold text-teal-700">
                  مرکز: {selectedCounty.center}
                </div>
                <h3 className="mt-1 text-2xl font-extrabold text-slate-900">
                  {selectedCounty.name}
                </h3>
                <div className="mt-1 text-xs text-slate-500">
                  جمعیت تخمینی: {selectedCounty.population}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedCounty.id === 'qeshm' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIslandId('qeshm');
                      setViewMode('islands');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
                  >
                    <Waves className="h-3.5 w-3.5" />
                    ظرفیت جزیره قشم و لارک
                  </button>
                )}
                {selectedCounty.id === 'kish' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIslandId('kish');
                      setViewMode('islands');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
                  >
                    <Waves className="h-3.5 w-3.5" />
                    ظرفیت جزیره کیش و لاوان
                  </button>
                )}
                <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-900">
                  {selectedCounty.administration}
                </div>
              </div>
            </div>

            {/* Specialized Western/Kish Guide Card (reused from single source of truth) */}
            {matchedGuide && (
              <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                      <Landmark className="h-3.5 w-3.5" />
                      پرونده تخصصی گردشگری، معماری و میراث بومی
                    </div>
                    <h4 className="text-base font-extrabold text-slate-900">
                      {matchedGuide.subtitleFa}
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void handleToggleSpeech(
                          matchedGuide.id,
                          `${matchedGuide.cityFa}. ${matchedGuide.overviewFa} معماری: ${matchedGuide.architectureFa} بهترین فصل سفر: ${matchedGuide.bestSeasonFa}.`
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        speakingId === matchedGuide.id
                          ? 'bg-rose-600 text-white hover:bg-rose-700'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      {speakingId === matchedGuide.id ? (
                        <>
                          <Square className="h-3.5 w-3.5 fill-current" />
                          توقف
                        </>
                      ) : (
                        <>
                          <Headphones className="h-3.5 w-3.5" />
                          خوانش صوتی
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyCoords(matchedGuide.id, matchedGuide.lat, matchedGuide.lon)
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedId === matchedGuide.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          کپی شد
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span dir="ltr" className="font-mono">
                            {matchedGuide.lat.toFixed(4)}, {matchedGuide.lon.toFixed(4)}
                          </span>
                        </>
                      )}
                    </button>

                    {onNavigateGps && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateGps({
                            id: matchedGuide.id,
                            label: matchedGuide.cityFa,
                            city: matchedGuide.cityFa,
                            lat: matchedGuide.lat,
                            lon: matchedGuide.lon,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <Navigation className="h-3 w-3" />
                        مسیریابی GPS
                      </button>
                    )}

                    <a
                      href={`https://www.openstreetmap.org/?mlat=${matchedGuide.lat}&mlon=${matchedGuide.lon}#map=12/${matchedGuide.lat}/${matchedGuide.lon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-sky-800 hover:bg-sky-100"
                    >
                      <ExternalLink className="h-3 w-3" />
                      نقشه
                    </a>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-800 sm:text-sm">
                  {matchedGuide.overviewFa}
                </p>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs space-y-1">
                    <div className="font-extrabold text-teal-900">معماری شاخص بومی</div>
                    <p className="leading-relaxed text-slate-700">{matchedGuide.architectureFa}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs space-y-1.5">
                    <div className="flex items-center gap-1.5 font-extrabold text-amber-900">
                      <Utensils className="h-3.5 w-3.5" />
                      خوراکی‌های محلی و بهترین فصل ({matchedGuide.bestSeasonFa})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {matchedGuide.localCuisineFa.map((food, idx) => (
                        <span
                          key={idx}
                          className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900"
                        >
                          {food}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Grid Details */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {/* Districts & Villages */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Building2 className="h-4 w-4 text-teal-700" />
                  <span>بخش‌ها، دهستان‌ها و روستاهای تابع</span>
                </h4>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-700">بخش‌های تابعه:</span>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {selectedCounty.districts.map((d, i) => (
                        <span
                          key={i}
                          className="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-800"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="pt-1">
                    <span className="font-semibold text-slate-700">روستاها و مناطق مهم:</span>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {selectedCounty.villages.map((v, i) => (
                        <span key={i} className="rounded bg-teal-100 px-2 py-0.5 text-teal-900">
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Handicrafts & Bazaars */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <ShoppingBag className="h-4 w-4 text-amber-600" />
                  <span>صنایع دستی و بازارهای سنتی</span>
                </h4>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-700">صنایع دستی اصیل:</span>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {selectedCounty.handicrafts.map((h, i) => (
                        <span
                          key={i}
                          className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-900"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="pt-1">
                    <span className="font-semibold text-slate-700">بازارهای سنتی و تجاری:</span>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {selectedCounty.bazaars.map((b, i) => (
                        <span
                          key={i}
                          className="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-800"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Dialect & Ceremonies */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Users className="h-4 w-4 text-sky-600" />
                  <span>گویش و آیین‌های مذهبی/فرهنگی</span>
                </h4>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-700">گویش محلی:</span>
                    <p className="mt-0.5 rounded border border-slate-200 bg-white p-2 text-slate-800">
                      {selectedCounty.dialect}
                    </p>
                  </div>
                  <div className="pt-1">
                    <span className="font-semibold text-slate-700">آیین‌ها و مراسمات:</span>
                    <ul className="mt-1 list-inside list-disc space-y-0.5 text-slate-700">
                      {selectedCounty.ceremonies.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Tourism & Heritage */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Award className="h-4 w-4 text-rose-600" />
                  <span>گردشگری و میراث فرهنگی</span>
                </h4>
                <ul className="list-inside list-disc space-y-1 text-xs text-slate-700">
                  {selectedCounty.tourism.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>

              {/* Routes */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Compass className="h-4 w-4 text-emerald-600" />
                  <span>مسیرهای اصلی مواصلاتی</span>
                </h4>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedCounty.routes.map((r, i) => (
                    <span
                      key={i}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>

              {/* Administration & Pillars */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <FileText className="h-4 w-4 text-indigo-600" />
                  <span>ارکان اداری و فرمانداری</span>
                </h4>
                <p className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
                  {selectedCounty.administration}
                </p>
              </div>
            </div>

            {/* Hotels & Eco-lodges Section for Bandar Lengeh, Kong, Bastak, Jenah & Kish */}
            {matchedStays.length > 0 && (
              <div className="space-y-3 border-t border-slate-200 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                      <BedDouble className="h-5 w-5 text-sky-700" />
                      هتل‌ها و اقامتگاه‌های بوم‌گردی ثبت‌شده در {selectedCounty.name}
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {toPersianDigits(matchedStays.length)} اقامتگاه دارای موقعیت جغرافیایی ثبت‌شده
                      در نقشه کسب‌وکارهای استان.
                    </p>
                  </div>
                  {onOpenBusinessMap && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenBusinessMap(
                          selectedCounty.guideCityKey
                            ? { city: selectedCounty.guideCityKey }
                            : undefined
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
                    >
                      <MapPin className="h-4 w-4" />
                      ثبت یا مشاهده روی نقشه استان
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {matchedStays.map(renderStayCard)}
                </div>
              </div>
            )}

            {/* Full SQLite-backed Bandar Abbas Directory (Hospitals, Clinics, Doctors, Pharmacies, Stores, Businesses) */}
            {selectedCounty.id === 'bandar-abbas' && (
              <BandarAbbasDirectoryPanel
                onOpenBusinessMap={onOpenBusinessMap}
                onNavigateGps={onNavigateGps}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
