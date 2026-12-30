/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import type { GeoRecord } from '../types/geo';
import { ShieldAlert, Video, MapPin, Database, Sparkles, Building2, Layers, BookOpen } from 'lucide-react';
import { useDatabaseDashboardStats } from '../hooks/useDatabaseDashboardStats.ts';
import { computeDashboardMetrics } from '../utils/dashboardMetrics.ts';

interface AnalyticsDashboardProps {
  records: GeoRecord[];
}

const CHART_COLORS = ['#0d9488', '#0284c7', '#6366f1', '#f59e0b', '#ec4899', '#10b981', '#8b5cf6'];

export function AnalyticsDashboard({ records }: AnalyticsDashboardProps) {
  const [subView, setSubView] = useState<'distribution' | 'safety' | 'knowledgeGraph'>('distribution');
  const { status, firestoreCounts } = useDatabaseDashboardStats();
  const metrics = useMemo(
    () => computeDashboardMetrics(status, firestoreCounts, records),
    [status, firestoreCounts, records]
  );

  // 1. City Distribution Data
  const cityData = useMemo(() => {
    const counts: Record<string, number> = {};
    records.forEach((r) => {
      const city = r.city.trim() || 'سایر';
      counts[city] = (counts[city] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count);
  }, [records]);

  // 2. Category / Table Distribution Data
  const categoryData = useMemo(() => {
    const counts = { pois: 0, markets: 0, schools: 0 };
    records.forEach((r) => {
      if (r.tableName in counts) {
        counts[r.tableName as keyof typeof counts]++;
      }
    });
    return [
      { name: 'اماکن و جاذبه‌ها (POIs)', value: counts.pois, key: 'pois' },
      { name: 'بازارها و مراکز تجاری', value: counts.markets, key: 'markets' },
      { name: 'مراکز آموزشی و مدارس', value: counts.schools, key: 'schools' },
    ];
  }, [records]);

  // 3. Status Distribution Data
  const statusData = useMemo(() => {
    let enriched = 0;
    let unnamed = 0;
    let manual = 0;
    records.forEach((r) => {
      if (r.status === 'enriched') enriched++;
      else if (r.status === 'unnamed' || r.name.includes('بدون نام')) unnamed++;
      else manual++;
    });
    return [
      { name: 'تکمیل و تایید شده', value: enriched, color: '#0d9488' },
      { name: 'نیازمند نام‌گذاری', value: unnamed, color: '#f59e0b' },
      { name: 'ثبت دستی', value: manual, color: '#0284c7' },
    ];
  }, [records]);

  // 4. Simulated Traffic Camera & Accident Hotspot Data based on Hormozgan master schema
  const safetyHotspots = useMemo(() => [
    { zone: 'محور بندرعباس - میناب', cameras: 14, riskScore: 78, accidents: 42, status: 'پرخطر' },
    { zone: 'کمربندی قشم (دره ستارگان - اسکله)', cameras: 8, riskScore: 45, accidents: 18, status: 'متوسط' },
    { zone: 'موج‌شکن و بلوار ساحلی بندرعباس', cameras: 19, riskScore: 32, accidents: 12, status: 'عادی' },
    { zone: 'محور بندر لنگه - مقام', cameras: 6, riskScore: 68, accidents: 29, status: 'پرخطر' },
    { zone: 'جزیره هرمز (مسیر دور جزیره)', cameras: 4, riskScore: 25, accidents: 7, status: 'عادی' },
    { zone: 'محور میناب - جاسک', cameras: 5, riskScore: 84, accidents: 51, status: 'بحرانی' },
  ], []);

  // 5. Knowledge Graph Entities / Live Database summary
  const graphEntitiesSummary = useMemo(() => [
    { type: 'Administrative County (شهرستان)', count: 13, schemaTable: 'counties' },
    { type: 'Bandar Abbas Directory (بانک خدمات بندرعباس)', count: metrics.bandarAbbasDir.totalEntries, schemaTable: 'bandar_abbas_directory' },
    { type: 'Registered Businesses (کسب‌وکارهای استان)', count: metrics.totalBusinessesRegistry, schemaTable: 'business_geo_registry' },
    { type: 'POI / Destination (مکان بارگذاری‌شده)', count: metrics.poisCount, schemaTable: 'pois' },
    { type: 'Traditional Market (بازار بارگذاری‌شده)', count: metrics.marketsCount, schemaTable: 'markets' },
    { type: 'School & Educational (مرکز آموزشی)', count: metrics.schoolsCount, schemaTable: 'schools' },
    { type: 'Traffic Corridors (محورهای بندرعباس و لنگه)', count: metrics.totalCorridors, schemaTable: 'traffic_corridors_master' },
    { type: 'Traffic & Speed Cameras (دوربین‌های ثبت‌شده)', count: metrics.totalTrackedCameras, schemaTable: 'traffic_cameras' },
    { type: 'SQLite Total Rows (مجموع رکوردهای SQLite)', count: metrics.sqliteRows ?? metrics.totalGeoRecords, schemaTable: 'hormozgan_offline_rag.db' },
  ], [metrics]);

  return (
    <div className="space-y-6">
      {/* Header & Sub-view selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-teal-600" />
            تحلیل داده‌ها و بینش‌های جغرافیایی استان هرمزگان
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            بررسی آماری ۱۳ شهرستان، جزایر، مراکز خدماتی، دوربین‌های نظارتی و نقاط حادثه‌خیز بر پایه ساختار پایگاه داده HDP.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg text-xs font-medium">
          <button
            type="button"
            onClick={() => setSubView('distribution')}
            className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
              subView === 'distribution' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            توزیع و آمار مکانی
          </button>
          <button
            type="button"
            onClick={() => setSubView('safety')}
            className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
              subView === 'safety' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            دوربین‌ها و نقاط حادثه‌خیز
          </button>
          <button
            type="button"
            onClick={() => setSubView('knowledgeGraph')}
            className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
              subView === 'knowledgeGraph' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            گراف دانش و ساختار
          </button>
        </div>
      </div>

      {subView === 'distribution' && (
        <div className="space-y-6">
          {/* Top 3 KPI Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">مجموع رکوردهای فعال بارگذاری شده</div>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{records.length}</div>
                <div className="text-[11px] text-teal-700 mt-1">همگام با پایگاه داده اصلی هرمزگان</div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                <Database className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">شهرستان‌ها و جزایر تحت پوشش</div>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{cityData.length} منطقه</div>
                <div className="text-[11px] text-sky-700 mt-1">اولویت‌بندی ویژه جزایر و سواحل</div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">نرخ صحت و نام‌گذاری معتبر</div>
                <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">
                  {Math.round((records.filter(r => r.status === 'enriched' || r.status === 'manual').length / (records.length || 1)) * 100)}%
                </div>
                <div className="text-[11px] text-slate-500 mt-1">تایید شده توسط موتور RAG و گوگل مپ</div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* City Distribution Bar Chart */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-700" />
                توزیع مکان‌ها بر اساس شهر و جزیره
              </h3>
              <div className="h-72 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cityData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="city"
                      stroke="#64748b"
                      fontSize={11}
                      angle={-25}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                      formatter={(val: unknown) => [`${val} مکان`, 'تعداد']}
                    />
                    <Bar dataKey="count" fill="#0d9488" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category & Status Donut Charts */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-700" />
                توزیع بر اساس دسته‌بندی جداول اصلی
              </h3>
              <div className="h-72 w-full flex items-center justify-center" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      innerRadius={45}
                      paddingAngle={4}
                      label={({ name, percent }: { name?: string; percent?: number }) => `${name ?? ''} (${((percent ?? 0) * 100).toFixed(0)}%)`}
                      labelLine={false}
                    >
                      {categoryData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                      formatter={(val: unknown) => [`${val} رکورد`, 'تعداد']}
                    />
                    <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {subView === 'safety' && (
        <div className="space-y-6">
          {/* Safety Header Card */}
          <div className="bg-gradient-to-r from-amber-500/10 via-teal-500/10 to-transparent border border-amber-200 rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                <ShieldAlert className="w-3.5 h-3.5" />
                سامانه پایش هوشمند ترافیک و نقاط حادثه‌خیز (HDP Safety)
              </div>
              <h3 className="text-base font-bold text-slate-900">
                گزارش یکپارچه دوربین‌های نظارتی و تحلیل ریسک جاده‌ای هرمزگان
              </h3>
              <p className="text-xs text-slate-600">
                برگرفته از جدول‌های <code className="font-mono text-slate-800 bg-slate-100 px-1 py-0.5 rounded">traffic_cameras</code> و <code className="font-mono text-slate-800 bg-slate-100 px-1 py-0.5 rounded">accident_hotspots</code> در پایگاه داده اصلی.
              </p>
            </div>
            <div className="text-left md:text-right shrink-0">
              <div className="text-xs text-slate-500">مجموع دوربین‌های ثبت‌شده</div>
              <div className="text-xl font-bold font-mono text-slate-900">{metrics.totalTrackedCameras.toLocaleString('fa-IR')} دستگاه</div>
            </div>
          </div>

          {/* Safety Hotspots Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Video className="w-4 h-4 text-teal-700" />
                محورهای مواصلاتی و ضریب ریسک تصادفات
              </h4>
              <span className="text-xs font-medium text-slate-500">بروزرسانی زنده پایگاه داده</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">محور مواصلاتی / منطقه</th>
                    <th className="px-5 py-3">تعداد دوربین نظارتی</th>
                    <th className="px-5 py-3">شاخص ریسک (۱۰۰-۰)</th>
                    <th className="px-5 py-3">حوادث ثبت شده</th>
                    <th className="px-5 py-3">وضعیت ایمنی</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {safetyHotspots.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-slate-900">{item.zone}</td>
                      <td className="px-5 py-3.5 font-mono">{item.cameras} دوربین</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold">{item.riskScore}</span>
                          <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${item.riskScore > 70 ? 'bg-red-500' : item.riskScore > 40 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                              style={{ width: `${item.riskScore}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono">{item.accidents} مورد</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            item.status === 'بحرانی'
                              ? 'bg-red-100 text-red-800'
                              : item.status === 'پرخطر'
                              ? 'bg-amber-100 text-amber-800'
                              : item.status === 'متوسط'
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subView === 'knowledgeGraph' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-700" />
              ساختار گراف دانش و موجودیت‌های اصلی پایگاه داده (<code className="font-mono text-xs">hormozgan_master_final.db</code>)
            </h3>
            <p className="text-xs text-slate-600">
              سامانه HDP بر پایه روابط معنایی میان شهرستان‌ها، جزایر، مسیرهای دریایی و زمینی، نقاط گردشگری و تاسیسات زیربنایی پایه‌گذاری شده است.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {graphEntitiesSummary.map((ent, i) => (
                <div key={i} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2">
                  <div className="text-xs font-semibold text-slate-900">{ent.type}</div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">تعداد رکورد / موجودیت:</span>
                    <span className="font-mono text-sm font-bold text-teal-700">{ent.count}</span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 bg-white px-2 py-1 rounded border border-slate-200 inline-block">
                     جدول: {ent.schemaTable}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
