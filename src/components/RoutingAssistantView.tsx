import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Compass,
  Loader2,
  MapPin,
  Navigation,
  Route as RouteIcon,
  Trash2,
} from 'lucide-react';
import { HORMOZGAN_ANCHORS } from '../data/hormozganSeed.ts';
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
      setError(err instanceof Error ? err.message : 'Unable to compute route.');
    } finally {
      setComputing(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await computeRoute();
  };

  return (
    <div className="space-y-6">
      {/* Sub-mode Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            Intelligent Routing RAG &amp; Geospatial Co-Pilot
          </h2>
          <p className="text-xs text-slate-500">
            Retrieve stops from your Hormozgan database, optimize multi-stop order (2-opt), and discuss itineraries.
          </p>
        </div>

        <div
          role="group"
          aria-label="Routing RAG mode"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0"
        >
          <button
            type="button"
            onClick={() => setSubMode('native')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subMode === 'native'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Native Route Solver
          </button>
          <button
            type="button"
            onClick={() => setSubMode('maps')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subMode === 'maps'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Maps Grounding Q&amp;A
          </button>
        </div>
      </div>

      {subMode === 'maps' ? (
        <GeoRagView records={records} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Route Planner Form + Multi-Turn Chatbot */}
          <div className="lg:col-span-5 space-y-6">
            <section
              aria-label="Route Solver Parameters"
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Database Route Configuration
                  </h3>
                </div>
                {activeRoute && (
                  <button
                    type="button"
                    onClick={() => onRouteComputed(null)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Clear
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="route-origin-select"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Origin Anchor
                  </label>
                  <select
                    id="route-origin-select"
                    value={originId}
                    onChange={(e) => setOriginId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                  >
                    {HORMOZGAN_ANCHORS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nameEn} ({a.lat.toFixed(3)}, {a.lon.toFixed(3)}) — {a.nameFa}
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
                      Source Table
                    </label>
                    <select
                      id="route-table-select"
                      value={tableFilter}
                      onChange={(e) => setTableFilter(e.target.value as 'all' | GeoTable)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                    >
                      <option value="all">All Tables</option>
                      <option value="pois">POIs</option>
                      <option value="markets">Markets</option>
                      <option value="schools">Schools</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="route-city-select"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      City Filter
                    </label>
                    <select
                      id="route-city-select"
                      value={cityFilter}
                      onChange={(e) => setCityFilter(e.target.value)}
                      dir="auto"
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                    >
                      <option value="">All Cities</option>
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
                      Max Stops
                    </label>
                    <select
                      id="route-stops-select"
                      value={maxStops}
                      onChange={(e) => setMaxStops(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                    >
                      {[2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} stops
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
                    Routing Intent / Retrieval Keywords (Persian or English)
                  </label>
                  <textarea
                    id="route-goal-input"
                    rows={2}
                    value={goalText}
                    onChange={(e) => setGoalText(e.target.value)}
                    dir="auto"
                    placeholder="e.g., بازارهای سنتی بندرعباس or historic landmarks and parks..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600">Narrative Model</span>
                  <div
                    role="group"
                    aria-label="Route narrative model"
                    className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                  >
                    <button
                      type="button"
                      onClick={() => setModel('gemini-4-hydrogen')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                        model === 'gemini-4-hydrogen'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Hydrogen
                    </button>
                    <button
                      type="button"
                      onClick={() => setModel('gemini-3.1-flash-lite')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                        model === 'gemini-3.1-flash-lite'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Flash-Lite
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={computing}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  {computing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      Computing Optimal Route...
                    </>
                  ) : (
                    <>
                      <RouteIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      Compute Optimal Route
                    </>
                  )}
                </button>
              </form>

              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <div className="text-[11px] font-medium text-slate-500">Quick Route Presets</div>
                {ROUTE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setGoalText(preset);
                      void computeRoute(preset);
                    }}
                    dir="auto"
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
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
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            >
              {!activeRoute ? (
                <div className="py-10 text-center space-y-2">
                  <Compass className="w-7 h-7 text-slate-300 mx-auto" aria-hidden="true" />
                  <p className="text-sm font-medium text-slate-700">
                    No route computed yet
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Select an origin anchor and click Compute Optimal Route to retrieve matching Hormozgan database records and solve the shortest multi-stop path.
                  </p>
                </div>
              ) : activeRoute.stops.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    No database stops matched the current filters
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Try clearing the city filter or switching to All Tables.
                  </p>
                </div>
              ) : (
                <>
                  {/* Route KPI Summary */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <div className="text-[11px] font-medium text-slate-500">Origin</div>
                      <div className="text-xs font-semibold text-slate-900 mt-1 truncate" dir="auto">
                        {activeRoute.originLabel}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <div className="text-[11px] font-medium text-slate-500">Retrieved Stops</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {activeRoute.stops.length}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <div className="text-[11px] font-medium text-slate-500">Total Distance</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-teal-800 mt-0.5">
                        {activeRoute.totalDistanceKm} km
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <div className="text-[11px] font-medium text-slate-500">Est. Drive Time</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {activeRoute.totalDurationMin} min
                      </div>
                    </div>
                  </div>

                  {/* Ordered Leg-by-Leg Itinerary Table */}
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr className="text-[11px] font-semibold text-slate-500">
                          <th className="py-2.5 px-3">#</th>
                          <th className="py-2.5 px-3">Stop Record</th>
                          <th className="py-2.5 px-3">City</th>
                          <th className="py-2.5 px-3 text-right">Leg</th>
                          <th className="py-2.5 px-3 text-right">Cumulative</th>
                          <th className="py-2.5 px-3 text-right">Action</th>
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
                                className="text-left hover:text-teal-700 cursor-pointer"
                              >
                                <div className="font-semibold text-slate-900" dir="auto">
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
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                              {stop.legDistanceKm} km · {stop.legDurationMin}m
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 font-medium whitespace-nowrap">
                              {stop.cumulativeDistanceKm} km
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => onInspectRecord(stop.record)}
                                className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 font-semibold cursor-pointer"
                              >
                                <MapPin className="w-3 h-3" aria-hidden="true" />
                                Inspect
                                <ArrowRight className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* AI Narrative or Clean Fallback Notice */}
                  {activeRoute.narrative && (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
                      <div className="text-xs font-semibold text-slate-700">
                        Route Synthesis · {activeRoute.modelUsed || 'gemini-4-hydrogen'}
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
                      className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5"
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
