/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Sparkles, MapPin, ShieldAlert, Video, Database, Network, Cpu, Navigation, Building2, BookOpen } from 'lucide-react';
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
  const unnamedCount = records.filter(r => r.status === 'unnamed' || r.name.includes('بدون نام')).length;
  const enrichedCount = records.filter(r => r.status === 'enriched' || r.status === 'manual').length;
  const coveragePercent = Math.round((enrichedCount / (records.length || 1)) * 100);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Hero Welcome Banner */}
      <div className="bg-gradient-to-l from-teal-900 via-teal-800 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute left-0 bottom-0 opacity-10 translate-x-12 translate-y-12">
          <Database className="w-64 h-64" />
        </div>
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-teal-700/60 text-teal-100 border border-teal-600">
            <Sparkles className="w-3.5 h-3.5 text-teal-300" />
            سامانه جامع هوشمند هرمزگان (HDP Autonomous Platform)
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            موتور جامع دانش‌گراف، ژئواینتلیجنس و ناوبری بومی هرمزگان
          </h1>
          <p className="text-xs sm:text-sm text-teal-100/90 leading-relaxed">
            مدیریت یکپارچه ۵۵+ دوربین ترافیکی، ۴۸ نقطه حادثه‌خیز، ۱۳ شهرستان و جزیره، شبکه معابر، تحلیل‌های ترافیکی و دستیار هوشمند رانندگی مبتنی بر پایگاه داده مرکزی.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('driving')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-teal-900 text-xs sm:text-sm font-bold rounded-xl hover:bg-teal-50 transition-colors shadow-md cursor-pointer"
            >
              <Navigation className="w-4 h-4 text-teal-700" />
              ورود به دستیار راننده
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('map')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-700/80 text-white text-xs sm:text-sm font-semibold rounded-xl hover:bg-teal-700 transition-colors border border-teal-600 cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-teal-300" />
              نقشه و ژئواینتلیجنس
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
