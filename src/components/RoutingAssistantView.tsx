/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Compass,
  Loader2,
  MapPin,
  Navigation,
  Route as RouteIcon,
  Trash2,
  WifiOff,
  Wifi,
} from 'lucide-react';
import { HORMOZGAN_ANCHORS } from '../data/hormozganSeed.ts';
import { retrieveRelevantStops, computeOptimalRoute } from '../utils/routingEngine.ts';
import { HormozganMap } from './HormozganMap.tsx';
import { GeoRagView } from './GeoRagView.tsx';
import { GeminiChatPanel } from './GeminiChatPanel.tsx';
import type {
  ChatMessage,
  ChatModelChoice,
  ComputedRoutePlan,
  GeoRecord,
  GeoTable,
} from '../types/geo.ts';

interface RoutingAssistantViewProps {
  records: GeoRecord[];
  activeRoute: ComputedRoutePlan | null;
  onRouteComputed: (plan: ComputedRoutePlan | null) => void;
  onInspectRecord: (record: GeoRecord) => void;
  getFreshToken: () => Promise<string | null>;
  isAuthenticated: boolean;
  chatMessages: ChatMessage[];
  onChatMessagesChange: (next: ChatMessage[]) => void;
  chatDraft: string;
  onChatDraftChange: (val: string) => void;
  initialGoal?: string;
  onConsumeInitialGoal?: () => void;
}

const ROUTE_PRESETS = [
  'بازارهای سنتی و مراکز تاریخی نزدیک بندرعباس',
  'Schools and coastal landmarks route in Hormozgan',
  'Tour top named POIs and markets across Qeshm and Bandar Abbas',
];

export function RoutingAssistantView({
  records,
  activeRoute,
  onRouteComputed,
  onInspectRecord,
  getFreshToken,
  isAuthenticated,
  chatMessages,
  onChatMessagesChange,
  chatDraft,
  onChatDraftChange,
  initialGoal,
  onConsumeInitialGoal,
}: RoutingAssistantViewProps) {
  const [subMode, setSubMode] = useState<'native' | 'maps'>('native');
  const [offlineMode, setOfflineMode] = useState(false);

  const [originId, setOriginId] = useState(HORMOZGAN_ANCHORS[0].id);
  const [tableFilter, setTableFilter] = useState<'all' | GeoTable>('all');
  const [cityFilter, setCityFilter] = useState('');
  const [maxStops, setMaxStops] = useState(4);
  const [model, setModel] = useState<ChatModelChoice>('gemini-4-hydrogen');
  const [goalText, setGoalText] = useState('');
  const [selectedStopId, setSelectedStopId] = useState<number | null>(null);

  const [computing, setComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialGoal && initialGoal.trim()) {
      setSubMode('native');
      setGoalText(initialGoal);
      onConsumeInitialGoal?.();
    }
  }, [initialGoal, onConsumeInitialGoal]);

  const selectedOrigin = useMemo(
    () => HORMOZGAN_ANCHORS.find((a) => a.id === originId) ?? HORMOZGAN_ANCHORS[0],
    [originId]
  );

  const uniqueCities = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.city.trim()) set.add(r.city.trim());
    });
    return Array.from(set);
  }, [records]);

  const computeRoute = async (customGoal?: string) => {
    const effectiveGoal = (customGoal ?? goalText).trim();
    setComputing(true);
    setError(null);

    // If offline mode is enabled, compute locally using local database engine without network fetch
    if (offlineMode) {
      try {
        const chosenStops = retrieveRelevantStops(records, {
          originLat: selectedOrigin.lat,
          originLon: selectedOrigin.lon,
          tableFilter,
          cityFilter,
          queryText: effectiveGoal,
          maxStops,
        });
        const solved = computeOptimalRoute(selectedOrigin.lat, selectedOrigin.lon, chosenStops);
        const plan: ComputedRoutePlan = {
          originLabel: `${selectedOrigin.nameEn} (${selectedOrigin.nameFa})`,
          originLat: selectedOrigin.lat,
          originLon: selectedOrigin.lon,
          stops: solved.stops,
          totalDistanceKm: solved.totalDistanceKm,
          totalDurationMin: solved.totalDurationMin,
          polyline: solved.polyline,
          modelUsed: 'offline-local-rag',
          narrativeNotice: 'حالت آفلاین فعال است: مسیرابی و بازیابی دانش از پایگاه داده محلی SQLite انجام شد.',
        };
        onRouteComputed(plan);
        if (plan.stops.length > 0) {
          setSelectedStopId(plan.stops[0].record.id);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'خطا در محاسبه آفلاین مسیر.');
      } finally {
        setComputing(false);
      }
      return;
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (isAuthenticated) {
        const token = await getFreshToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      }

      const res = await fetch('/api/routing/plan', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          originLat: selectedOrigin.lat,
          originLon: selectedOrigin.lon,
          originLabel: `${selectedOrigin.nameEn} (${selectedOrigin.nameFa})`,
          tableFilter,
          cityFilter,
          queryText: effectiveGoal,
          maxStops,
          model,
          previewRecords: isAuthenticated ? undefined : records,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to compute route plan.');
      }
      const plan = data.plan as ComputedRoutePlan;
      onRouteComputed(plan);
      if (plan.stops.length > 0) {
        setSelectedStopId(plan.stops[0].record.id);
      }
    } catch (err: unknown) {
      // Automatic fallback to offline local RAG if network fails
      console.warn('Network routing failed, falling back to offline local DB retrieval:', err);
      try {
        const chosenStops = retrieveRelevantStops(records, {
          originLat: selectedOrigin.lat,
          originLon: selectedOrigin.lon,
          tableFilter,
          cityFilter,
          queryText: effectiveGoal,
          maxStops,
        });
        const solved = computeOptimalRoute(selectedOrigin.lat, selectedOrigin.lon, chosenStops);
        const plan: ComputedRoutePlan = {
          originLabel: `${selectedOrigin.nameEn} (${selectedOrigin.nameFa})`,
          originLat: selectedOrigin.lat,
          originLon: selectedOrigin.lon,
          stops: solved.stops,
          totalDistanceKm: solved.totalDistanceKm,
          totalDurationMin: solved.totalDurationMin,
          polyline: solved.polyline,
          modelUsed: 'offline-fallback',
          narrativeNotice: 'ارتباط اینترنت قطع یا نامطئن بود؛ پاسخ از طریق پایگاه داده محلی SQLite (Offline Fallback RAG) محاسبه شد.',
        };
        onRouteComputed(plan);
        if (plan.stops.length > 0) {
          setSelectedStopId(plan.stops[0].record.id);
        }
      } catch (localErr: unknown) {
        setError(localErr instanceof Error ? localErr.message : 'Unable to compute route.');
      }
    } finally {
      setComputing(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await computeRoute();
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Sub-mode & Offline Fallback Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-xs">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            دستیار هوشمند مسیریابی و بازیابی دانش (Routing RAG &amp; Offline Fallback)
          </h2>
          <p className="text-xs text-slate-500">
            بازیابی توقف‌ها از پایگاه داده هرمزگان، بهینه‌سازی مسیر با الگوریتم 2-opt و پشتیبانی کامل در شرایط نامطلوب اینترنت.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Offline Mode Toggle Button */}
          <button
            type="button"
            onClick={() => setOfflineMode(!offlineMode)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
              offlineMode ? 'bg-amber-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {offlineMode ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
            {offlineMode ? 'حالت آفلاین (محلی)' : 'حالت آنلاین'}
          </button>

          <div
            role="group"
            aria-label="Routing RAG mode"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0 text-xs"
          >
            <button
              type="button"
              onClick={() => setSubMode('native')}
              className={`px-3 py-1.5 font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subMode === 'native'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              مسیریاب بومی
            </button>
            <button
              type="button"
              onClick={() => setSubMode('maps')}
              className={`px-3 py-1.5 font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subMode === 'maps'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              پرسش و پاسخ RAG
            </button>
          </div>
        </div>
      </div>

      {offlineMode && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl text-xs flex items-center justify-between">
          <span className="font-medium">⚠️ حالت آفلاین فعال است: تمامی جستجوها و مسیریابی‌ها مستقیماً از حافظه محلی و پایگاه داده SQLite انجام می‌شوند و نیازی به اینترنت نیست.</span>
          <button type="button" onClick={() => setOfflineMode(false)} className="text-amber-800 font-bold hover:underline shrink-0">غیرفعال‌سازی</button>
        </div>
      )}

      {subMode === 'maps' ? (
        <GeoRagView records={records} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Route Planner Form + Multi-Turn Chatbot */}
          <div className="lg:col-span-5 space-y-6">
            <section
              aria-label="Route Solver Parameters"
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-slate-900">
                    پیکربندی مسیر پایگاه داده
                  </h3>
                </div>
                {activeRoute && (
                  <button
                    type="button"
                    onClick={() => onRouteComputed(null)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    پاک کردن
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="route-origin-select"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    مبدا شروع حرکت
                  </label>
                  <select
                    id="route-origin-select"
                    value={originId}
                    onChange={(e) => setOriginId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                  >
                    {HORMOZGAN_ANCHORS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nameFa} ({a.nameEn}) — {a.lat.toFixed(3)}, {a.lon.toFixed(3)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="route-table-select"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      جدول منبع
                    </label>
                    <select
                      id="route-table-select"
                      value={tableFilter}
                      onChange={(e) => setTableFilter(e.target.value as 'all' | GeoTable)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                    >
                      <option value="all">همه جداول</option>
                      <option value="pois">مکان‌ها (POIs)</option>
                      <option value="markets">بازارها</option>
                      <option value="schools">مراکز آموزشی</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="route-city-select"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      شهر / جزیره
                    </label>
                    <select
                      id="route-city-select"
                      value={cityFilter}
                      onChange={(e) => setCityFilter(e.target.value)}
                      dir="auto"
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                    >
                      <option value="">همه مناطق</option>
                      {uniqueCities.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="route-stops-select"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      تعداد توقف
                    </label>
                    <select
                      id="route-stops-select"
                      value={maxStops}
                      onChange={(e) => setMaxStops(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                    >
                      {[2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} توقف
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="route-goal-input"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    هدف مسیریابی یا کلمات کلیدی (فارسی / انگلیسی)
                  </label>
                  <textarea
                    id="route-goal-input"
                    rows={2}
                    value={goalText}
                    onChange={(e) => setGoalText(e.target.value)}
                    dir="auto"
                    placeholder="مثال: بازارهای سنتی بندرعباس یا اسکله شهید حقانی..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={computing}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-xl transition-colors cursor-pointer shadow-xs"
                >
                  {computing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      در حال محاسبه مسیر بهینه...
                    </>
                  ) : (
                    <>
                      <RouteIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      محاسبه مسیر بهینه (2-opt)
                    </>
                  )}
                </button>
              </form>

              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500">پیش‌فرض‌های آماده مسیر</div>
                {ROUTE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setGoalText(preset);
                      void computeRoute(preset);
                    }}
                    dir="auto"
                    className="w-full text-right px-3 py-2 text-xs text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </section>

            <GeminiChatPanel
              records={records}
              activeRoute={activeRoute}
              messages={chatMessages}
              onMessagesChange={onChatMessagesChange}
              draftInput={chatDraft}
              onDraftInputChange={onChatDraftChange}
            />
          </div>

          {/* Right Column: Live Map Visualization + Computed Itinerary */}
          <div className="lg:col-span-7 space-y-6">
            <HormozganMap
              records={records}
              selectedId={selectedStopId}
              onSelectRecord={(rec) => setSelectedStopId(rec.id)}
              activeRoute={activeRoute}
            />

            <section
              aria-label="Computed Route Itinerary"
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
            >
              {!activeRoute ? (
                <div className="py-10 text-center space-y-2">
                  <Compass className="w-7 h-7 text-slate-300 mx-auto" aria-hidden="true" />
                  <p className="text-sm font-bold text-slate-700">
                    هنوز مسیری محاسبه نشده است
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    مبدا را انتخاب کرده و روی «محاسبه مسیر بهینه» کلیک کنید تا ایستگاه‌ها از پایگاه داده بازیابی و مرتب شوند.
                  </p>
                </div>
              ) : activeRoute.stops.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm font-bold text-slate-700">
                    هیچ رکوردی با فیلترهای فعلی مطابقت نداشت
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    لطفاً فیلتر شهر یا جدول را تغییر دهید.
                  </p>
                </div>
              ) : (
                <>
                  {/* Route KPI Summary */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-[11px] font-medium text-slate-500">مبدا</div>
                      <div className="text-xs font-semibold text-slate-900 mt-1 truncate" dir="auto">
                        {activeRoute.originLabel}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-[11px] font-medium text-slate-500">تعداد توقف‌ها</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {activeRoute.stops.length}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-[11px] font-medium text-slate-500">مسافت کل</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-teal-800 mt-0.5">
                        {activeRoute.totalDistanceKm} کیلومتر
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-[11px] font-medium text-slate-500">زمان تخمینی رانندگی</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {activeRoute.totalDurationMin} دقیقه
                      </div>
                    </div>
                  </div>

                  {/* Ordered Leg-by-Leg Itinerary Table */}
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-right border-collapse">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr className="text-[11px] font-semibold text-slate-500">
                          <th className="py-2.5 px-3">#</th>
                          <th className="py-2.5 px-3">ایستگاه مقصد</th>
                          <th className="py-2.5 px-3">شهر</th>
                          <th className="py-2.5 px-3 text-left">مسافت مرحله</th>
                          <th className="py-2.5 px-3 text-left">مجموع مسافت</th>
                          <th className="py-2.5 px-3 text-left">عملیات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {activeRoute.stops.map((stop) => (
                          <tr
                            key={stop.record.id}
                            className={`transition-colors ${
                              selectedStopId === stop.record.id ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="py-2.5 px-3 font-mono font-bold text-teal-800">
                              {stop.order}
                            </td>
                            <td className="py-2.5 px-3">
                              <button
                                type="button"
                                onClick={() => setSelectedStopId(stop.record.id)}
                                className="text-right hover:text-teal-700 cursor-pointer"
                              >
                                <div className="font-bold text-slate-900" dir="auto">
                                  {stop.record.name}
                                </div>
                                <div className="text-[11px] font-mono text-slate-400">
                                  {stop.record.sourceId} · {stop.record.tableName}
                                </div>
                              </button>
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap" dir="auto">
                              {stop.record.city}
                            </td>
                            <td className="py-2.5 px-3 text-left font-mono tabular-nums text-slate-700 whitespace-nowrap">
                              {stop.legDistanceKm} km · {stop.legDurationMin}m
                            </td>
                            <td className="py-2.5 px-3 text-left font-mono tabular-nums text-slate-900 font-bold whitespace-nowrap">
                              {stop.cumulativeDistanceKm} km
                            </td>
                            <td className="py-2.5 px-3 text-left whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => onInspectRecord(stop.record)}
                                className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 font-semibold cursor-pointer"
                              >
                                <MapPin className="w-3 h-3" aria-hidden="true" />
                                بازرسی
                                <ArrowRight className="w-3 h-3 rotate-180" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* AI Narrative or Clean Fallback Notice */}
                  {activeRoute.narrative && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                      <div className="text-xs font-bold text-slate-700">
                        تحلیل مسیر و توصیه هوشمند · {activeRoute.modelUsed || 'gemini-4-hydrogen'}
                      </div>
                      <div
                        className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap"
                        dir="auto"
                      >
                        {activeRoute.narrative}
                      </div>
                    </div>
                  )}

                  {!activeRoute.narrative && activeRoute.narrativeNotice && (
                    <div
                      role="status"
                      className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 font-medium"
                    >
                      {activeRoute.narrativeNotice}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
