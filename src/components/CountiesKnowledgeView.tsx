/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { MapPin, Building2, ShoppingBag, Users, Compass, Award, FileText, BarChart3, Layers } from 'lucide-react';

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
}

export function CountiesKnowledgeView() {
  const [selectedCountyId, setSelectedCountyId] = useState<string>('bandar-abbas');
  const [viewMode, setViewMode] = useState<'detail' | 'comparison'>('detail');

  const counties: CountyData[] = [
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
      handicrafts: ['گلابتون‌دوزی', 'خوس‌دوزی', 'حصیربافی', 'گره چینی', 'لنج‌سازی سنتی'],
      bazaars: ['بازار سنتی اوزی‌ها', 'بازار بزرگ هرمزگان', 'بازار ماهی‌فروشان بندرعباس', 'مجتمع ستاره جنوب'],
      dialect: 'بندری (شعبه‌ای از فارسی با واژگان بلوچی، بندری، عربی و انگلیسی کهن)',
      ceremonies: ['مراسم زار و هوا', 'جشن مولودی‌خوانی حضرت رسول (ص)', 'مراسم نیمه شعبان در ساحل', 'سنج و دمامه‌زنی عاشورا'],
      tourism: ['عمارت فکری', 'معبد هندوها', 'چشمه آبگرم گنو', 'پارک ساحلی غدیر', 'جزیره هرمز (وابسته)'],
      routes: ['بلوار امام خمینی (ره)', 'بلوار ساحلی غدیر', 'محور بندرعباس - سیرجان', 'جاده ترانزیتی بندرعباس - میناب'],
      administration: 'فرمانداری بندرعباس، استانداری هرمزگان، اداره کل راه و شهرسازی، سازمان بنادر و دریانوردی',
    },
    {
      id: 'qeshm',
      name: 'شهرستان قشم',
      center: 'شهر قشم',
      population: 'حدود ۱۸۰,۰۰۰ نفر',
      populationValue: 180,
      tourismIndex: 98,
      economicIndex: 92,
      infrastructureIndex: 88,
      attractionsCount: 45,
      districts: ['مرکزی', 'شهاب', 'هرمز'],
      villages: ['طبل', 'لافت', 'سوزا', 'سلخ', 'برکه‌سلطان', 'سهیلی'],
      handicrafts: ['گلابتون‌دوزی', 'صنایع دستی صدفی', 'توربافی', 'رودوزی‌های سنتی', 'مفتاحبافی'],
      bazaars: ['بازار قدیم قشم', 'بازار ستاره', 'بازار فردوسی', 'بازار سنتی درگهان', 'بازار دودلفین درگهان'],
      dialect: 'بندری قشمی (با وام‌واژه‌های کهن بندری و بندرلنگه‌ای)',
      ceremonies: ['جشن نوروز باستان (نوروز صیاد)', 'مراسم زار و نغمه‌های دریایی جفتی', 'مراسم مولودی‌خوانی مذهبی'],
      tourism: ['دره ستارگان', 'جنگل حرا (حرای قشم)', 'جزایر ناز', 'تنگه چاهکوه', 'قلعه پرتغالی‌ها', 'غار خربس'],
      routes: ['بزرگراه خلیج فارس قشم', 'جاده ساحلی جنوبی', 'اسکله پهل به لافت (لندینگ‌کرافت)'],
      administration: 'فرمانداری قشم، سازمان منطقه آزاد قشم، بخشداری شهاب',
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
      districts: ['مرکزی', 'توالت', 'سندرک', 'بیکاه', 'تیرور'],
      villages: ['تیرور', 'تمبک', 'زرتشتی', 'حجی‌آباد میناب', 'سندرک', 'نوبند', 'زهرو'],
      handicrafts: ['سفال‌گری میناب (جهله)', 'حصیربافی (کپر و سواس)', 'چنته‌بافی', 'خوس‌دوزی'],
      bazaars: ['پنج‌شنبه بازار تاریخی میناب', 'بازار سنتی میناب', 'بازار مرکزی شهر'],
      dialect: 'مینابی (شاخه اصیل گویش‌های هرمزگانی با آواهای کهن)',
      ceremonies: ['آیین پنج‌شنبه بازار سنتی', 'مراسم علم‌گردانی محرم', 'مراسم عروسی‌های سنتی هفت‌روزه'],
      tourism: ['قلعه هزاره میناب (بی‌بی نصرت)', 'باغات سرسبز انار و مرکبات میناب', 'سد استقلال میناب', 'ساحل بندیک'],
      routes: ['محور ترانزیتی بندرعباس - میناب - جاسک', 'جاده میناب به بشاگرد'],
      administration: 'فرمانداری میناب، شهرداری میناب، بخشداری‌های تابعه',
    },
    {
      id: 'lengeh',
      name: 'شهرستان بندرلنگه',
      center: 'شهر بندرلنگه',
      population: 'حدود ۱۶۰,۰۰۰ نفر',
      populationValue: 160,
      tourismIndex: 82,
      economicIndex: 84,
      infrastructureIndex: 78,
      attractionsCount: 30,
      districts: ['مرکزی', 'مهران', 'کی کیش (کیش)'],
      villages: ['مقام', 'شناس', 'مهران', 'بستانه', 'حسینه', 'مغویه', 'چارک'],
      handicrafts: ['لنج‌سازی سنتی (ثبت جهانی یونسکو)', 'خوس‌دوزی', 'گلابتون‌دوزی', 'صنایع حصیری'],
      bazaars: ['بازار مساح بندرلنگه', 'بازار سنتی لنگه', 'بازار مرزی بندرچارک'],
      dialect: 'بندرلنگه‌ای (با واژگان اصیل دریانوردی و لاری)',
      ceremonies: ['مراسم لیوا و جفتی', 'جشن صیادان خلیج فارس', 'مراسم ماه مبارک رمضان و شب‌زنده‌داری'],
      tourism: ['عمارت فکری بندرلنگه', 'مسجد ملک بن عباس', 'بندر تاریخی چارک', 'ساحل صخره‌ای مقام و گردنه عشاق'],
      routes: ['جاده ساحلی بندرلنگه - پارسیان', 'محور بندرلنگه - بستک - لار'],
      administration: 'فرمانداری بندرلنگه، گمرک لنگه، اداره بندر و دریانوردی',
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
      villages: ['لیردف', 'کواتی', 'سدیج', 'شگیم', 'گافر', 'پرکان'],
      handicrafts: ['سوزن‌دوزی بلوچی', 'حصیربافی با برگ داز', 'توربافی صیادی'],
      bazaars: ['بازار سنتی جاسک', 'بازار ماهی‌فروشان جاسک'],
      dialect: 'بندری شرقی و بلوچی مکرانی',
      ceremonies: ['مراسم سنتی بلوچی و بندری مکران', 'مراسم عروسی سنتی مکرانی'],
      tourism: ['کوه های گلی مینیاتوری (مریخی) جاسک', 'سواحل بکر مکران', 'فانوس دریایی تاریخی جاسک'],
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
      routes: ['محور ترانزیتی بندرعباس - سیرجان - شیراز (جاده شهید حقانی)'],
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
      districts: ['مرکزی', 'رودخانه', 'برکه سفلین', 'بیدستان'],
      villages: ['زیارتعلی', 'بركة', 'مسافرآباد', 'خیرآباد', 'جغین'],
      handicrafts: ['سوزن‌دوزی', 'حصیربافی پیشرفته', 'ساخت ادوات کشاورزی سنتی', 'سفال‌گری'],
      bazaars: ['بازار سنتی دهبارز', 'بازار روز رودان'],
      dialect: 'رودانی (شاخه شیرین گویش هرمزگانی با واژگان باغی و کشاورزی)',
      ceremonies: ['آیین‌های شکرگزاری برداشت مرکبات و لیمو', 'مولودی‌خوانی فصل بهار'],
      tourism: ['آبشار فصلی تذرج', 'قلعه کمیز رودان', 'باغات سرسبز لیمو و مرکبات رودان', 'زیارتگاه امامزاده شاه قطب‌الدین'],
      routes: ['محور ارتباطی بندرعباس - رودان - کهنوج'],
      administration: 'فرمانداری رودان، بخشداری‌های تابعه',
    },
    {
      id: 'bastak',
      name: 'شهرستان بستک',
      center: 'شهر بستک',
      population: 'حدود ۷۰,۰۰۰ نفر',
      populationValue: 70,
      tourismIndex: 76,
      economicIndex: 73,
      infrastructureIndex: 71,
      attractionsCount: 25,
      districts: ['مرکزی', 'کوخرد همگران', 'جناح'],
      villages: ['کوخرد', 'جناح', 'تدرویه', 'فتویه', 'هرنگ', 'دهتل'],
      handicrafts: ['خوس‌دوزی بستکی', 'گلابتون‌دوزی', 'صنایع دستی چرمی', 'بادگیرسازی سنتی'],
      bazaars: ['بازار تاریخی بستک', 'بازار سنتی جناح'],
      dialect: 'اچمی (بستکی) - شاخه زبان‌های باستانی ایرانی',
      ceremonies: ['جشن‌های سنتی عید فطر و قربان با آیین‌های اچمی', 'مراسم مولودی‌خوانی خانقاهی'],
      tourism: ['مجموعه معماری بادگیرهای بستک', 'کاروانسرای قوام‌الملک', 'سد تاریخی کوخرد', 'منناطق کوهستانی هنگام'],
      routes: ['محور بستک - لار', 'جاده بستک - بندرلنگه'],
      administration: 'فرمانداری بستک، شهرداری بستک',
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
      villages: ['کوشکنار', 'بیدو', 'تمبو', 'برکه سفلین', 'مهرگان'],
      handicrafts: ['صنایع دریایی', 'حصیربافی', 'خوس‌دوزی'],
      bazaars: ['بازار مرکزی پارسیان', 'بازار مرزی کوشکنار'],
      dialect: 'اچمی و بندری جنوبی',
      ceremonies: ['آیین‌های ساحلی و صیادی خلیج فارس'],
      tourism: ['ساحل مابین کوه و دریا (بنود)', 'گردنه عشاق پارسیان', 'ساحل ملو', 'جزیره مرجانی لاوان (نزدیک)'],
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
      tourism: ['تالاب بین‌المللی آذین (سیریک)', 'بندر تاریخی کوهستک', 'ساحل ماسه‌ای و بکر سیریک'],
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
      tourism: ['جنگل‌های حرا (منطقه حفاظت‌شده تالاب خوروربیان)', 'چشمه‌های آبگرم خمیر', 'قلعه لشتان', 'بندر پل'],
      routes: ['جاده ترانزیتی بندرعباس - بندرلنگه (گذرگاه بندر پل)'],
      administration: 'فرمانداری بندرخمیر، بخشداری رویدر',
    },
  ];

  const selectedCounty = counties.find((c) => c.id === selectedCountyId) ?? counties[0];

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 mb-2">
            <Compass className="w-3.5 h-3.5 text-teal-600" />
            دانش‌نامه جامع و مقایسه آماری ۱۳ شهرستان استان هرمزگان
          </div>
          <h2 className="text-xl font-bold text-slate-900">معرفی شهرستان‌ها و تحلیل مقایسه‌ای شاخص‌های توسعه گردشگری و اقتصادی</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            مقایسه آماری و ساختار سلسله‌مراتبی مناطق ۱۳گانه استان هرمزگان برای تصمیم‌گیری مدیران استانی و فرمانداری‌ها.
          </p>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('detail')}
            className={`px-4 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'detail' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            معرفی تفکیکی شهرستان‌ها
          </button>
          <button
            type="button"
            onClick={() => setViewMode('comparison')}
            className={`px-4 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'comparison' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            مقایسه آماری و شاخص‌ها
          </button>
        </div>
      </div>

      {viewMode === 'comparison' ? (
        /* Statistical & Economic Comparison Charts View */
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-teal-700" />
              <span>مقایسه شاخص توسعه گردشگری و اقتصادی بین ۱۳ شهرستان استان هرمزگان (%)</span>
            </h3>
            <p className="text-xs text-slate-500">امتیاز برآورد شده از 100 بر اساس زیرساخت‌ها، گردشگران ورودی، بازارهای سنتی و فعالیت تجاری.</p>

            <div className="space-y-4 pt-2">
              {counties.map((c) => (
                <div key={c.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between text-xs font-bold text-slate-900">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-600"></span>
                      {c.name} ({c.center})
                    </span>
                    <div className="flex items-center gap-4 font-mono text-[11px]">
                      <span className="text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded border border-teal-200">گردشگری: {c.tourismIndex}%</span>
                      <span className="text-indigo-800 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200">اقتصادی: {c.economicIndex}%</span>
                      <span className="text-slate-700 bg-slate-200 px-2.5 py-0.5 rounded">جاذبه‌ها: {c.attractionsCount} مورد</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Tourism Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                        <span>شاخص گردشگری</span>
                        <span className="font-mono font-bold text-teal-700">{c.tourismIndex}%</span>
                      </div>
                      <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                        <div className="bg-teal-600 h-full rounded-full transition-all duration-500" style={{ width: `${c.tourismIndex}%` }}></div>
                      </div>
                    </div>

                    {/* Economic Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                        <span>شاخص اقتصاد و بازارهای محلی</span>
                        <span className="font-mono font-bold text-indigo-700">{c.economicIndex}%</span>
                      </div>
                      <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                        <div className="bg-indigo-600 h-full rounded-full transition-all duration-500" style={{ width: `${c.economicIndex}%` }}></div>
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
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <div className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-teal-600" />
              <span>انتخاب شهرستان جهت مشاهده اطلاعات تخصصی:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {counties.map((c) => {
                const isSelected = c.id === selectedCountyId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCountyId(c.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-teal-700 text-white border-teal-600 shadow-md scale-105'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected County Detailed Dashboard */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <div className="text-xs font-mono text-teal-700 font-bold">مرکز شهرستان: {selectedCounty.center}</div>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{selectedCounty.name}</h3>
                <div className="text-xs text-slate-500 mt-1">جمعیت تخمینی: {selectedCounty.population}</div>
              </div>
              <div className="px-4 py-2 bg-teal-50 border border-teal-200 rounded-xl text-teal-900 text-xs font-semibold">
                {selectedCounty.administration}
              </div>
            </div>

            {/* Grid Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Districts & Villages */}
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-teal-700" />
                  <span>بخش‌ها، دهستان‌ها و روستاهای تابع</span>
                </h4>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-700">بخش‌های تابعه:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedCounty.districts.map((d, i) => (
                        <span key={i} className="px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-800 font-mono">{d}</span>
                      ))}
                    </div>
                  </div>
                  <div className="pt-1">
                    <span className="font-semibold text-slate-700">روستاهای مهم:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedCounty.villages.map((v, i) => (
                        <span key={i} className="px-2 py-0.5 bg-teal-100 text-teal-900 rounded font-mono">{v}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Handicrafts & Bazaars */}
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-amber-600" />
                  <span>صنایع دستی و بازارهای سنتی</span>
                </h4>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-700">صنایع دستی اصیل:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedCounty.handicrafts.map((h, i) => (
                        <span key={i} className="px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-900 rounded">{h}</span>
                      ))}
                    </div>
                  </div>
                  <div className="pt-1">
                    <span className="font-semibold text-slate-700">بازارهای سنتی و تجاری:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedCounty.bazaars.map((b, i) => (
                        <span key={i} className="px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-800">{b}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Dialect & Ceremonies */}
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-600" />
                  <span>گویش و آیین‌های مذهبی/فرهنگی</span>
                </h4>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-700">گویش محلی:</span>
                    <p className="text-slate-800 mt-0.5 bg-white p-2 rounded border border-slate-200">{selectedCounty.dialect}</p>
                  </div>
                  <div className="pt-1">
                    <span className="font-semibold text-slate-700">آیین‌ها و مراسمات:</span>
                    <ul className="list-disc list-inside text-slate-700 mt-1 space-y-0.5">
                      {selectedCounty.ceremonies.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Tourism & Heritage */}
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <Award className="w-4 h-4 text-rose-600" />
                  <span>گردشگری و میراث فرهنگی</span>
                </h4>
                <ul className="list-disc list-inside text-xs text-slate-700 space-y-1">
                  {selectedCounty.tourism.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>

              {/* Routes */}
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-emerald-600" />
                  <span>مسیرهای اصلی مواصلاتی</span>
                </h4>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedCounty.routes.map((r, i) => (
                    <span key={i} className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800">{r}</span>
                  ))}
                </div>
              </div>

              {/* Administration & Pillars */}
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span>ارکان اداری و فرمانداری</span>
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-xl border border-slate-200">
                  {selectedCounty.administration}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
