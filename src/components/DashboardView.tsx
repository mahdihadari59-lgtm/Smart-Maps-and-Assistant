/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import {
  Sparkles,
  ShieldAlert,
  Video,
  Database,
  Network,
  Cpu,
  Navigation,
  BookOpen,
  Compass,
  Sun,
  Waves,
  RefreshCw,
  Stethoscope,
  Building2,
  Store,
  Hospital,
  Pill,
  Utensils,
  Hotel,
  Briefcase,
  Cloud,
} from 'lucide-react';
import type { GeoRecord, EnrichmentLogEntry } from '../types/geo';
import { useDatabaseDashboardStats } from '../hooks/useDatabaseDashboardStats.ts';
import { computeDashboardMetrics } from '../utils/dashboardMetrics.ts';
import { HomeTourismGuidePanel } from './HomeTourismGuidePanel.tsx';

interface DashboardViewProps {
  records: GeoRecord[];
  logs: EnrichmentLogEntry[];
  onNavigateTab: (tab: string) => void;
}

const fa = (n: number) => n.toLocaleString('fa-IR');

export function DashboardView({ records, logs, onNavigateTab }: DashboardViewProps) {
  const { status, firestoreCounts, loading, refresh } = useDatabaseDashboardStats();

  const metrics = useMemo(
    () => computeDashboardMetrics(status, firestoreCounts, records),
    [status, firestoreCounts, records]
  );

  const lastCheckedLabel = useMemo(() => {
    if (!metrics.checkedAt) return null;
    const d = new Date(metrics.checkedAt);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
  }, [metrics.checkedAt]);

  const serviceCategories = [
    {
      label: 'بیمارستان',
      count: metrics.bandarAbbasDir.hospitalsCount,
      icon: Hospital,
      tone: 'bg-rose-50 text-rose-700 border-rose-200',
      tab: 'counties',
    },
    {
      label: 'درمانگاه شبانه‌روزی',
      count: metrics.bandarAbbasDir.clinicsCount,
      icon: Building2,
      tone: 'bg-pink-50 text-pink-700 border-pink-200',
      tab: 'counties',
    },
    {
      label: 'پزشک متخصص',
      count: metrics.bandarAbbasDir.doctorsCount,
      icon: Stethoscope,
      tone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      tab: 'counties',
    },
    {
      label: 'ساختمان پزشکان',
      count: metrics.bandarAbbasDir.medicalBuildingsCount,
      icon: Building2,
      tone: 'bg-violet-50 text-violet-700 border-violet-200',
      tab: 'counties',
    },
    {
      label: 'داروخانه و دندانپزشکی',
      count: metrics.bandarAbbasDir.pharmaciesCount + metrics.bandarAbbasDir.dentalCount,
      icon: Pill,
      tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      tab: 'counties',
    },
    {
      label: 'فروشگاه و مال مدرن',
      count: metrics.bandarAbbasDir.storesCount,
      icon: Store,
      tone: 'bg-sky-50 text-sky-700 border-sky-200',
      tab: 'business',
    },
    {
      label: 'بازار سنتی و تخصصی',
      count: metrics.bandarAbbasDir.bazaarsCount,
      icon: Store,
      tone: 'bg-amber-50 text-amber-800 border-amber-200',
      tab: 'business',
    },
    {
      label: 'هتل و اقامتگاه',
      count: metrics.bandarAbbasDir.hotelsCount,
      icon: Hotel,
      tone: 'bg-cyan-50 text-cyan-800 border-cyan-200',
      tab: 'business',
    },
    {
      label: 'رستوران و غذاخوری',
      count: metrics.bandarAbbasDir.restaurantsCount,
      icon: Utensils,
      tone: 'bg-orange-50 text-orange-800 border-orange-200',
      tab: 'business',
    },
    {
      label: 'کسب‌وکار و خدمات کلیدی',
      count: metrics.bandarAbbasDir.businessesCount,
      icon: Briefcase,
      tone: 'bg-teal-50 text-teal-800 border-teal-200',
      tab: 'business',
    },
  ];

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
              <div className="text-[10px] text-amber-300">بانک جامع بندرعباس</div>
              <div className="text-sm font-extrabold mt-0.5">{fa(metrics.bandarAbbasDir.totalEntries)} مرکز و خدمت</div>
            </div>
            <div className="bg-white/10 border border-white/10 rounded-2xl p-3 text-center backdrop-blur-xs">
              <div className="text-[10px] text-cyan-300">کسب‌وکارهای ثبت‌شده</div>
              <div className="text-sm font-extrabold mt-0.5">{fa(metrics.totalBusinessesRegistry)} صنف و مکان</div>
            </div>
            <div className="bg-white/10 border border-white/10 rounded-2xl p-3 text-center backdrop-blur-xs">
              <div className="text-[10px] text-teal-300">دوربین‌های پایش ترافیک</div>
              <div className="text-sm font-extrabold mt-0.5">{fa(metrics.totalTrackedCameras)} دوربین ثبت‌شده</div>
            </div>
            <div className="bg-white/10 border border-white/10 rounded-2xl p-3 text-center backdrop-blur-xs">
              <div className="text-[10px] text-emerald-300">رکوردهای SQLite</div>
              <div className="text-sm font-extrabold mt-0.5">
                {metrics.sqliteRows !== null ? `${fa(metrics.sqliteRows)} رکورد` : 'در حال دریافت...'}
              </div>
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
              دانش‌نامه ۱۳ شهرستان و بندرعباس
            </button>
          </div>
        </div>
      </div>

      {/* Live KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('database')}
          className="hdp-card-lift hdp-card-reveal hdp-delay-1 group text-right bg-white border border-slate-200 hover:border-teal-500 rounded-2xl p-5 shadow-xs space-y-2 cursor-pointer"
        >
          <span className="hdp-sheen-layer" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">مجموع رکوردهای SQLite</span>
            <Database className="hdp-icon-nudge w-4 h-4 text-teal-700" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900">
            {metrics.sqliteRows !== null ? fa(metrics.sqliteRows) : fa(metrics.totalGeoRecords)}
          </div>
          <div className="text-[11px] text-slate-500">
            {metrics.sqliteTables > 0
              ? `${fa(metrics.sqliteTables)} جدول · ${fa(metrics.sqliteIndexes)} ایندکس`
              : `اماکن ${fa(metrics.poisCount)} · بازارها ${fa(metrics.marketsCount)} · مدارس ${fa(metrics.schoolsCount)}`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('counties')}
          className="hdp-card-lift hdp-card-reveal hdp-delay-2 group text-right bg-white border border-slate-200 hover:border-rose-400 rounded-2xl p-5 shadow-xs space-y-2 cursor-pointer"
        >
          <span className="hdp-sheen-layer" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">بانک خدمات بندرعباس</span>
            <Hospital className="hdp-icon-nudge w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-rose-700">
            {fa(metrics.bandarAbbasDir.totalEntries)} مرکز
          </div>
          <div className="text-[11px] text-slate-500">
            {fa(metrics.bandarAbbasDir.hospitalsCount)} بیمارستان · {fa(metrics.bandarAbbasDir.doctorsCount)} پزشک · {fa(metrics.bandarAbbasDir.storesCount + metrics.bandarAbbasDir.bazaarsCount)} بازار و مال
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('traffic')}
          className="hdp-card-lift hdp-card-reveal hdp-delay-3 group text-right bg-white border border-slate-200 hover:border-sky-500 rounded-2xl p-5 shadow-xs space-y-2 cursor-pointer"
        >
          <span className="hdp-sheen-layer" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">دوربین‌ها و محورهای ترافیکی</span>
            <Video className="hdp-icon-nudge w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-sky-700">
            {fa(metrics.totalTrackedCameras)} دوربین
          </div>
          <div className="text-[11px] text-slate-500">
            {fa(metrics.totalCorridors)} محور ({fa(metrics.totalCorridorLengthKm)} کم) · {fa(metrics.totalBillArticles)} بند مصوبه
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('business')}
          className="hdp-card-lift hdp-card-reveal hdp-delay-4 group text-right bg-white border border-slate-200 hover:border-emerald-500 rounded-2xl p-5 shadow-xs space-y-2 cursor-pointer"
        >
          <span className="hdp-sheen-layer" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">کسب‌وکارها و پوشش مکانی</span>
            <Sparkles className="hdp-icon-nudge w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-700">
            {fa(metrics.totalBusinessesRegistry)} صنف
          </div>
          <div className="text-[11px] text-slate-500">
            تایید شده: {fa(metrics.coveragePercent)}٪ · {fa(logs.length)} گزارش پردازش
          </div>
          <div className="mt-1 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-600 transition-all duration-700" style={{ width: `${metrics.coveragePercent}%` }} />
          </div>
        </button>
      </div>

      {/* Live Services Database Breakdown & Bandar Abbas / Bandar Lengeh Sync */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1 rounded-lg mb-1.5">
              <Database className="w-3.5 h-3.5" />
              خلاصه زنده خدمات و پایگاه داده استان هرمزگان
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              آمار تفکیکی شهرستان بندرعباس و همگام‌سازی بندر لنگه
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              برگرفته از جداول SQLite{metrics.postgresConnected ? ' و PostgreSQL' : ''}{lastCheckedLabel ? ` · آخرین به‌روزرسانی: ${lastCheckedLabel}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 text-slate-800 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              به‌روزرسانی آمار
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('database')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              مدیریت پایگاه داده
            </button>
          </div>
        </div>

        {/* Bandar Abbas Directory Category Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {serviceCategories.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigateTab(item.tab)}
                className={`hdp-card-lift hdp-card-reveal hdp-delay-${(idx % 6) + 1} group flex items-center justify-between gap-2 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-teal-400 cursor-pointer text-right`}
              >
                <span className="hdp-sheen-layer" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-600 font-medium truncate">{item.label}</div>
                  <div className="text-lg font-extrabold font-mono text-slate-900 mt-0.5">{fa(item.count)}</div>
                </div>
                <div className={`hdp-icon-nudge w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.tone}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Bandar Abbas vs Bandar Lengeh Traffic Layers & Cloud Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <button
            type="button"
            onClick={() => onNavigateTab('roads')}
            className="hdp-card-lift hdp-card-reveal hdp-delay-1 group relative overflow-hidden text-right rounded-2xl border border-teal-200 bg-teal-50/40 hover:bg-teal-50 hover:border-teal-300 p-4 cursor-pointer space-y-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-teal-900">لایه ترافیکی بندرعباس</span>
              <span className="text-[11px] font-mono font-bold text-teal-700">{fa(metrics.bandarAbbasTraffic.totalLengthKm)} کم</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="bg-white rounded-xl py-2 border border-teal-100">
                <div className="text-sm font-bold font-mono text-slate-900">{fa(metrics.bandarAbbasTraffic.corridorCount)}</div>
                <div className="text-[10px] text-slate-500">محور</div>
              </div>
              <div className="bg-white rounded-xl py-2 border border-teal-100">
                <div className="text-sm font-bold font-mono text-slate-900">{fa(metrics.bandarAbbasTraffic.cameraCount)}</div>
                <div className="text-[10px] text-slate-500">دوربین</div>
              </div>
              <div className="bg-white rounded-xl py-2 border border-teal-100">
                <div className="text-sm font-bold font-mono text-slate-900">{fa(metrics.bandarAbbasTraffic.articleCount)}</div>
                <div className="text-[10px] text-slate-500">بند مصوبه</div>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('roads')}
            className="hdp-card-lift hdp-card-reveal hdp-delay-2 group relative overflow-hidden text-right rounded-2xl border border-sky-200 bg-sky-50/40 hover:bg-sky-50 hover:border-sky-300 p-4 cursor-pointer space-y-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-sky-900">لایه ترافیکی بندر لنگه</span>
              <span className="text-[11px] font-mono font-bold text-sky-700">{fa(metrics.bandarLengehTraffic.totalLengthKm)} کم</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="bg-white rounded-xl py-2 border border-sky-100">
                <div className="text-sm font-bold font-mono text-slate-900">{fa(metrics.bandarLengehTraffic.corridorCount)}</div>
                <div className="text-[10px] text-slate-500">محور</div>
              </div>
              <div className="bg-white rounded-xl py-2 border border-sky-100">
                <div className="text-sm font-bold font-mono text-slate-900">{fa(metrics.bandarLengehTraffic.cameraCount)}</div>
                <div className="text-[10px] text-slate-500">دوربین</div>
              </div>
              <div className="bg-white rounded-xl py-2 border border-sky-100">
                <div className="text-sm font-bold font-mono text-slate-900">{fa(metrics.bandarLengehTraffic.articleCount)}</div>
                <div className="text-[10px] text-slate-500">بند مصوبه</div>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('database')}
            className="hdp-card-lift hdp-card-reveal hdp-delay-3 group relative overflow-hidden text-right rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100/80 hover:border-indigo-300 p-4 cursor-pointer space-y-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <Cloud className="hdp-icon-nudge w-3.5 h-3.5 text-indigo-600" />
                گزارش‌های عمومی و فضای ابری
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                {metrics.postgresConnected ? 'PG فعال' : 'SQLite'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="bg-white rounded-xl py-2 border border-slate-200">
                <div className="text-sm font-bold font-mono text-slate-900">
                  {metrics.firestoreTrafficReports !== null ? fa(metrics.firestoreTrafficReports) : '—'}
                </div>
                <div className="text-[10px] text-slate-500">گزارش جاده</div>
              </div>
              <div className="bg-white rounded-xl py-2 border border-slate-200">
                <div className="text-sm font-bold font-mono text-slate-900">
                  {metrics.firestoreVoiceReports !== null ? fa(metrics.firestoreVoiceReports) : '—'}
                </div>
                <div className="text-[10px] text-slate-500">گزارش صوتی</div>
              </div>
              <div className="bg-white rounded-xl py-2 border border-slate-200">
                <div className="text-sm font-bold font-mono text-slate-900">
                  {metrics.postgresRows !== null ? fa(metrics.postgresRows) : fa(metrics.totalGeoRecords)}
                </div>
                <div className="text-[10px] text-slate-500">
                  {metrics.postgresRows !== null ? 'رکورد PG' : 'مکان نقشه'}
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Interactive Home Tourism Guide Panel with Local Bandari Dialect Audio */}
      <HomeTourismGuidePanel onOpenTourism={() => onNavigateTab('tourism')} />

      {/* Real Province-Wide Routing Expansion Widget */}
      <div className="hdp-card-reveal hdp-delay-4 bg-gradient-to-l from-slate-900 via-teal-950 to-slate-900 border border-slate-800 rounded-3xl p-6 text-white space-y-4 shadow-xl">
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
            className="hdp-card-lift bg-white/5 hover:bg-white/10 border border-white/10 hover:border-amber-400/50 rounded-2xl p-4 cursor-pointer space-y-1"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="text-xs text-amber-300 font-bold">محور بندرعباس - میناب</div>
            <div className="text-[11px] text-slate-300">طول مسیر: ۱۱۰ کیلومتر · ترافیک روان</div>
            <div className="text-[10px] text-teal-400 font-mono">۱ ساعت و ۱۵ دقیقه</div>
          </div>
          <div
            onClick={() => onNavigateTab('driving')}
            className="hdp-card-lift bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-400/50 rounded-2xl p-4 cursor-pointer space-y-1"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="text-xs text-cyan-300 font-bold">مسیر قشم و پل هوایی</div>
            <div className="text-[11px] text-slate-300">اسکله لافت به پهل · شناور لندینگ‌کرافت</div>
            <div className="text-[10px] text-teal-400 font-mono">۴۵ دقیقه دریایی</div>
          </div>
          <div
            onClick={() => onNavigateTab('driving')}
            className="hdp-card-lift bg-white/5 hover:bg-white/10 border border-white/10 hover:border-emerald-400/50 rounded-2xl p-4 cursor-pointer space-y-1"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="text-xs text-emerald-300 font-bold">محور بندرلنگه - پارسیان</div>
            <div className="text-[11px] text-slate-300">ساحل غربی هرمزگان · دوربین‌های نظارتی</div>
            <div className="text-[10px] text-teal-400 font-mono">۲ ساعت و ۳۰ دقیقه</div>
          </div>
          <div
            onClick={() => onNavigateTab('driving')}
            className="hdp-card-lift bg-white/5 hover:bg-white/10 border border-white/10 hover:border-purple-400/50 rounded-2xl p-4 cursor-pointer space-y-1"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="text-xs text-purple-300 font-bold">محور حاجی‌آباد - شمال</div>
            <div className="text-[11px] text-slate-300">دروازه ورودی استان · کوهستانی</div>
            <div className="text-[10px] text-teal-400 font-mono">۱ ساعت و ۵۰ دقیقه</div>
          </div>
        </div>
      </div>

      {/* Quick Navigation Hub Grid */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">ماژول‌های تخصصی سامانه هوشمند هرمزگان</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div
            onClick={() => onNavigateTab('driving')}
            className="hdp-card-lift hdp-card-reveal hdp-delay-1 group bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-600 cursor-pointer space-y-3"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="hdp-icon-nudge w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Navigation className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">دستیار راننده و ناوبری بومی</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              مسیرابی هوشمند در بندرعباس و جزایر، هشدار دوربین‌های نظارتی، پمپ بنزین، تعمیرگاه‌ها و دستورات صوتی فارسی.
            </p>
          </div>

          <div
            onClick={() => onNavigateTab('traffic')}
            className="hdp-card-lift hdp-card-reveal hdp-delay-2 group bg-white border border-slate-200 rounded-2xl p-5 hover:border-sky-600 cursor-pointer space-y-3"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="hdp-icon-nudge w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">ترافیک شهری و ضریب ریسک جاده‌ای</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              تحلیل تراکم ترافیک، محورهای بحرانی استان (بندرعباس - میناب - جاسک)، گزارش تصادفات و وضعیت مسدودی‌ها.
            </p>
          </div>

          <div
            onClick={() => onNavigateTab('graph')}
            className="hdp-card-lift hdp-card-reveal hdp-delay-3 group bg-white border border-slate-200 rounded-2xl p-5 hover:border-indigo-600 cursor-pointer space-y-3"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="hdp-icon-nudge w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Network className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">گراف دانش و سلسله‌مراتب معنایی</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              کاوش در ساختار درخت دانش هرمزگان، موجودیت‌های جغرافیایی، اصطلاحات بومی و روابط معنایی بین‌رکوردی.
            </p>
          </div>

          <div
            onClick={() => onNavigateTab('culture')}
            className="hdp-card-lift hdp-card-reveal hdp-delay-4 group bg-white border border-slate-200 rounded-2xl p-5 hover:border-amber-600 cursor-pointer space-y-3"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="hdp-icon-nudge w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">فرهنگ، تاریخ و واژه‌نامه بندری</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              آداب و رسوم سنتی، لباس‌های محلی، غذای سنتی هرمزگانی، گویش‌های محلی و فرهنگ دریانوردی خلیج فارس.
            </p>
          </div>

          <div
            onClick={() => onNavigateTab('pipeline')}
            className="hdp-card-lift hdp-card-reveal hdp-delay-5 group bg-white border border-slate-200 rounded-2xl p-5 hover:border-purple-600 cursor-pointer space-y-3"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="hdp-icon-nudge w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">موتور جمع‌آوری خودکار داده</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              استخراج، تمیزسازی، حل نام‌گذاری و تزریق خودکار داده‌های ژئواسپاشال از منابع دولتی و شهری.
            </p>
          </div>

          <div
            onClick={() => onNavigateTab('database')}
            className="hdp-card-lift hdp-card-reveal hdp-delay-6 group bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-600 cursor-pointer space-y-3"
          >
            <span className="hdp-sheen-layer" aria-hidden="true" />
            <div className="hdp-icon-nudge w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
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
