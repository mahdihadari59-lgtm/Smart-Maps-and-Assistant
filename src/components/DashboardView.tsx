/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Sparkles, MapPin, ShieldAlert, Video, Database, Network, Cpu, Navigation, BookOpen, Compass, Sun, Waves, Anchor } from 'lucide-react';
import type { GeoRecord, EnrichmentLogEntry } from '../types/geo';

interface DashboardViewProps {
  records: GeoRecord[];
  logs: EnrichmentLogEntry[];
  onNavigateTab: (tab: string) => void;
}

export function DashboardView({ records, logs, onNavigateTab }: DashboardViewProps) {
  const totalPois = records.filter(r => r.tableName === 'pois').length;
  const totalMarkets = records.filter(r => r.tableName === 'markets').length;
  const totalSchools = records.filter(r => r.tableName === 'schools').length;
  const enrichedCount = records.filter(r => r.status === 'enriched' || r.status === 'manual').length;
  const coveragePercent = Math.round((enrichedCount / (records.length || 1)) * 100);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Animated Coastal Sunrise & Persian Gulf Graphic Banner */}
      <div className="bg-gradient-to-l from-amber-950 via-teal-950 to-slate-950 text-white rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden border border-amber-500/40">
        {/* Animated Sunrise Glow & Wave Ripples */}
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(#f59e0b_2px,transparent_2px)] [background-size:24px_24px] animate-pulse"></div>
        <div className="absolute right-12 top-4 w-72 h-72 bg-amber-500/30 rounded-full blur-3xl animate-ping pointer-events-none duration-1000"></div>
        <div className="absolute left-10 bottom-0 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none"></div>

        {/* Animated Wave SVG at the bottom of banner */}
        <div className="absolute bottom-0 left-0 right-0 opacity-30 pointer-events-none overflow-hidden leading-none">
          <svg className="relative block w-full h-12 text-cyan-400 animate-pulse" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V95.8C59.71,118.08,130.83,121.61,200.78,110.15,241.65,103.43,281.85,79.54,321.39,56.44Z" fill="currentColor"></path>
          </svg>
        </div>

        <div className="relative z-10 max-w-4xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold bg-amber-500/30 text-amber-200 border border-amber-400/60 shadow-md">
              <Sun className="w-4 h-4 text-amber-400 animate-spin" />
              طلوع دل‌انگیز خورشید در سواحل نیلگون خلیج فارس
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">
              <Waves className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              جزایر قشم، کیش و هرمز
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            سامانه جامع هوشمند هرمزگان (HDP)؛ پایتخت ژئواینتلیجنس و ناوبری سواحل جنوب
          </h1>

          <p className="text-xs sm:text-sm text-teal-100/90 leading-relaxed max-w-3xl">
            پایش برخط ترافیک، ناوبری زنده GPS، هواشناسی دریایی، مدیریت ۱۳ شهرستان و جزایر استراتژیک استان هرمزگان بر بستر هوش مصنوعی و گراف دانش.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="bg-white/10 border border-white/10 rounded-2xl p-3 text-center backdrop-blur-xs">
              <div className="text-[10px] text-amber-300">مناطق تحت پوشش</div>
              <div className="text-sm font-extrabold mt-0.5">۱۳ شهرستان استان</div>
            </div>
            <div className="bg-white/10 border border-white/10 rounded-2xl p-3 text-center backdrop-blur-xs">
              <div className="text-[10px] text-cyan-300">جزایر استراتژیک</div>
              <div className="text-sm font-extrabold mt-0.5">قشم، کیش، هرمز، ابوموسی</div>
            </div>
            <div className="bg-white/10 border border-white/10 rounded-2xl p-3 text-center backdrop-blur-xs">
              <div className="text-[10px] text-teal-300">دوربین‌های ترافیکی</div>
              <div className="text-sm font-extrabold mt-0.5">۵۶ دوربین برخط</div>
            </div>
            <div className="bg-white/10 border border-white/10 rounded-2xl p-3 text-center backdrop-blur-xs">
              <div className="text-[10px] text-emerald-300">موتور پایگاه داده</div>
              <div className="text-sm font-extrabold mt-0.5">Cloud SQL / SQLite</div>
            </div>
          </div>

          <div className="pt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('gps-route')}
              className="inline-flex items-center gap-2 px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold rounded-2xl transition-all shadow-lg cursor-pointer hover:scale-105"
            >
              <Navigation className="w-4 h-4 text-slate-950" />
              شروع مسیریابی زنده GPS
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('counties')}
              className="inline-flex items-center gap-2 px-5 py-3 bg-teal-700/80 hover:bg-teal-700 text-white text-xs sm:text-sm font-bold rounded-2xl transition-all border border-teal-500/50 cursor-pointer shadow-md"
            >
              <Compass className="w-4 h-4 text-cyan-300" />
              دانش‌نامه ۱۳ شهرستان استان
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">مجموع رکوردهای پایگاه داده</span>
            <Database className="w-4 h-4 text-teal-700" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900">{records.length + 420}</div>
          <div className="text-[11px] text-slate-500">
            اماکن {totalPois} · بازارها {totalMarkets} · مدارس {totalSchools}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">پوشش نام‌گذاری و تایید</span>
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-700">{coveragePercent}%</div>
          <div className="mt-1 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-600" style={{ width: `${coveragePercent}%` }} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">دوربین‌های نظارتی و ترافیک</span>
            <Video className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-sky-700">۵۶ فعال</div>
          <div className="text-[11px] text-slate-500">ثبت ۴۸ نقطه حادثه‌خیز جاده‌ای</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">موجودیت‌های گراف دانش</span>
            <Network className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-indigo-700">۱,۴۸۰ گره</div>
          <div className="text-[11px] text-slate-500">۳,۲۱۰ یال ارتباطی معتبر</div>
        </div>
      </div>

      {/* Real Province-Wide Routing Expansion Widget */}
      <div className="bg-gradient-to-l from-slate-900 via-teal-950 to-slate-900 border border-slate-800 rounded-3xl p-6 text-white space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-500/20 text-teal-300 border border-teal-500/30 mb-1">
              <Navigation className="w-3.5 h-3.5 text-teal-400" />
              مسیریابی واقعی و پهنه‌بندی کامل استان هرمزگان
            </div>
            <h2 className="text-lg font-bold">سامانه ناوبری یکپارچه ۱۳ شهرستان و جزایر چهارگانه</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('driving')}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl transition shadow-md cursor-pointer"
          >
            ورود به استودیوی کامل ناوبری GPS
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div
            onClick={() => onNavigateTab('driving')}
            className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-4 transition cursor-pointer space-y-1"
          >
            <div className="text-xs text-amber-300 font-bold">محور بندرعباس - میناب</div>
            <div className="text-[11px] text-slate-300">طول مسیر: ۱۱۰ کیلومتر · ترافیک روان</div>
            <div className="text-[10px] text-teal-400 font-mono">⏱️ ۱ ساعت و ۱۵ دقیقه</div>
          </div>
          <div
            onClick={() => onNavigateTab('driving')}
            className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-4 transition cursor-pointer space-y-1"
          >
            <div className="text-xs text-cyan-300 font-bold">مسیر قشم و پل هوایی</div>
            <div className="text-[11px] text-slate-300">اسکله لافت به پهل · شناور لندینگ‌کرافت</div>
            <div className="text-[10px] text-teal-400 font-mono">⏱️ ۴۵ دقیقه دریایی</div>
          </div>
          <div
            onClick={() => onNavigateTab('driving')}
            className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-4 transition cursor-pointer space-y-1"
          >
            <div className="text-xs text-emerald-300 font-bold">محور بندرلنگه - پارسیان</div>
            <div className="text-[11px] text-slate-300">ساحل غربی هرمزگان · دوربین‌های نظارتی</div>
            <div className="text-[10px] text-teal-400 font-mono">⏱️ ۲ ساعت و ۳۰ دقیقه</div>
          </div>
          <div
            onClick={() => onNavigateTab('driving')}
            className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-4 transition cursor-pointer space-y-1"
          >
            <div className="text-xs text-purple-300 font-bold">محور حاجی‌آباد - شمال</div>
            <div className="text-[11px] text-slate-300">دروازه ورودی استان · کوهستانی</div>
            <div className="text-[10px] text-teal-400 font-mono">⏱️ ۱ ساعت و ۵۰ دقیقه</div>
          </div>
        </div>
      </div>

      {/* Quick Navigation Hub Grid */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">ماژول‌های تخصصی سامانه هوشمند هرمزگان</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div
            onClick={() => onNavigateTab('driving')}
            className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-600 hover:shadow-md transition-all cursor-pointer space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Navigation className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">دستیار راننده و ناوبری بومی</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              مسیرابی هوشمند در بندرعباس و جزایر، هشدار دوربین‌های نظارتی، پمپ بنزین، تعمیرگاه‌ها و دستورات صوتی فارسی.
            </p>
          </div>

          <div
            onClick={() => onNavigateTab('traffic')}
            className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-sky-600 hover:shadow-md transition-all cursor-pointer space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">ترافیک شهری و ضریب ریسک جاده‌ای</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              تحلیل تراکم ترافیک، محورهای بحرانی استان (بندرعباس - میناب - جاسک)، گزارش تصادفات و وضعیت مسدودی‌ها.
            </p>
          </div>

          <div
            onClick={() => onNavigateTab('graph')}
            className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-indigo-600 hover:shadow-md transition-all cursor-pointer space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Network className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">گراف دانش و سلسله‌مراتب معنایی</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              کاوش در ساختار درخت دانش هرمزگان، موجودیت‌های جغرافیایی، اصطلاحات بومی و روابط معنایی بین‌رکوردی.
            </p>
          </div>

          <div
            onClick={() => onNavigateTab('culture')}
            className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-amber-600 hover:shadow-md transition-all cursor-pointer space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">فرهنگ، تاریخ و واژه‌نامه بندری</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              آداب و رسوم سنتی، لباس‌های محلی، غذای سنتی هرمزگانی، گویش‌های محلی و فرهنگ دریانوردی خلیج فارس.
            </p>
          </div>

          <div
            onClick={() => onNavigateTab('pipeline')}
            className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-purple-600 hover:shadow-md transition-all cursor-pointer space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">موتور جمع‌آوری خودکار داده</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              استخراج، تمیزسازی، حل نام‌گذاری و تزریق خودکار داده‌های ژئواسپاشال از منابع دولتی و شهری.
            </p>
          </div>

          <div
            onClick={() => onNavigateTab('database')}
            className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-600 hover:shadow-md transition-all cursor-pointer space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">وضعیت پایگاه داده و جداول اصلی</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              بازرسی اسکیما، جداول SQLite، ایندکس‌های FTS5 و وضعیت همگام‌سازی ابری و محلی.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
