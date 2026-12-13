/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { Compass, Minus, Plus, RotateCcw, Layers, CloudSun, Wind } from 'lucide-react';
import { HORMOZGAN_ANCHORS } from '../data/hormozganSeed.ts';
import { isUnnamedRecord, projectHormozgan } from '../utils/geoRules.ts';
import type { ComputedRoutePlan, GeoRecord } from '../types/geo.ts';

interface HormozganMapProps {
  records: GeoRecord[];
  selectedId: number | null;
  onSelectRecord: (record: GeoRecord) => void;
  onPickCoordinate?: (lat: number, lon: number) => void;
  activeRoute?: ComputedRoutePlan | null;
}

const SVG_W = 840;
const SVG_H = 440;

const COASTLINE_POLYS: Array<Array<[number, number]>> = [
  [
    [28.6, 52.5],
    [28.6, 59.5],
    [25.35, 59.5],
    [25.62, 58.65],
    [25.64, 57.77],
    [25.95, 57.32],
    [26.55, 57.08],
    [27.08, 56.92],
    [27.18, 56.27],
    [26.98, 55.75],
    [26.62, 55.22],
    [26.55, 54.88],
    [26.68, 54.22],
    [26.98, 53.45],
    [27.22, 52.85],
    [27.45, 52.5],
  ],
  [
    [26.96, 56.28],
    [26.86, 56.14],
    [26.69, 55.72],
    [26.56, 55.28],
    [26.74, 55.34],
    [26.89, 55.66],
    [26.99, 56.02],
  ],
  [
    [26.56, 53.94],
    [26.57, 54.02],
    [26.52, 54.05],
    [26.50, 53.96],
  ],
  [
    [27.09, 56.45],
    [27.07, 56.49],
    [27.04, 56.47],
    [27.06, 56.43],
  ],
  [
    [26.88, 56.34],
    [26.87, 56.39],
    [26.83, 56.37],
    [26.84, 56.32],
  ],
  [
    [26.82, 53.26],
    [26.82, 53.39],
    [26.78, 53.38],
    [26.79, 53.27],
  ],
];

function polyToPath(coords: Array<[number, number]>): string {
  return (
    coords
      .map(([lat, lon], idx) => {
        const { x, y } = projectHormozgan(lat, lon, SVG_W, SVG_H);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

const MAP_THEMES = {
  standard: {
    bg: '#E6F1F5',
    sea: '#E6F1F5',
    mainland: '#F8F7F4',
    island: '#F3F1EC',
    grid: '#CBD5E1',
    coast: '#94A3B8',
    text: '#334155',
  },
  satellite: {
    bg: '#080d16',
    sea: '#080d16',
    mainland: '#172033',
    island: '#1e293b',
    grid: '#334155',
    coast: '#38bdf8',
    text: '#94a3b8',
  },
  terrain: {
    bg: '#e0f2fe',
    sea: '#e0f2fe',
    mainland: '#ecfdf5',
    island: '#d1fae5',
    grid: '#6ee7b7',
    coast: '#059669',
    text: '#065f46',
  },
};

const WEATHER_METRICS: Record<string, { temp: string; wind: string; wave: string }> = {
  'bandar-abbas': { temp: '۳۲°C', wind: '۱۸ km/h (شمال‌شرقی)', wave: '۰.۸ متر (متوسط)' },
  'qeshm': { temp: '۳۱°C', wind: '۲۲ km/h (غربی)', wave: '۱.۲ متر (موج‌دار)' },
  'kish': { temp: '۳۰°C', wind: '۱۵ km/h (جنوب‌شرقی)', wave: '۰.۶ متر (آرام)' },
  'minab': { temp: '۳۵°C', wind: '۱۲ km/h (ملایم)', wave: 'فاقد ساحل دریایی' },
  'bandar-lengeh': { temp: '۳۱°C', wind: '۲۰ km/h (غربی)', wave: '۱.۰ متر (موج ملایم)' },
  'hormuz': { temp: '۲۹°C', wind: '۲۵ km/h (شمال‌غربی)', wave: '۱.۴ متر (تلاطم متوسط)' },
  'jask': { temp: '۳۳°C', wind: '۱۴ km/h (شرقی)', wave: '۰.۹ متر (عادی)' },
};

export function HormozganMap({
  records,
  selectedId,
  onSelectRecord,
  activeRoute = null,
}: HormozganMapProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredRecord, setHoveredRecord] = useState<GeoRecord | null>(null);
  const [mapStyle, setMapStyle] = useState<'standard' | 'satellite' | 'terrain'>('standard');
  const [showWeatherOverlay, setShowWeatherOverlay] = useState(false);

  const theme = MAP_THEMES[mapStyle];
  const coastPaths = useMemo(() => COASTLINE_POLYS.map(polyToPath), []);

  const routeSvg = useMemo(() => {
    if (!activeRoute || activeRoute.polyline.length < 2) return null;
    const points = activeRoute.polyline
      .map(([lat, lon]) => {
        const { x, y } = projectHormozgan(lat, lon, SVG_W, SVG_H);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const originPos = projectHormozgan(
      activeRoute.originLat,
      activeRoute.originLon,
      SVG_W,
      SVG_H
    );
    const stopOrderById = new Map<number, number>();
    activeRoute.stops.forEach((s) => stopOrderById.set(s.record.id, s.order));
    return { points, originPos, stopOrderById };
  }, [activeRoute]);

  const gridLines = useMemo(() => {
    const lats = [25.5, 26.0, 26.5, 27.0, 27.5, 28.0];
    const lons = [53, 54, 55, 56, 57, 58, 59];
    return {
      horizontals: lats.map((lat) => ({
        label: `${lat.toFixed(1)}°N`,
        y: projectHormozgan(lat, 52.5, SVG_W, SVG_H).y,
      })),
      verticals: lons.map((lon) => ({
        label: `${lon}°E`,
        x: projectHormozgan(25.0, lon, SVG_W, SVG_H).x,
      })),
    };
  }, []);

  const focusBandarAbbas = () => {
    setZoom(2.1);
    setPan({ x: -34, y: 65 });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <section
      aria-label="Hormozgan Geospatial Coordinate Map"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
    >
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-950 flex items-center gap-2">
            <Layers className="w-4 h-4 text-teal-700" />
            نقشه و مختصات هرمزگان (Hormozgan Coordinate Canvas)
          </h2>
          <p className="text-xs text-slate-500">
            خلیج فارس و تنگه هرمز · {records.length} رکورد ثبت شده
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Weather & Wind Overlay Toggle */}
          <button
            type="button"
            onClick={() => setShowWeatherOverlay(!showWeatherOverlay)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              showWeatherOverlay ? 'bg-sky-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            {showWeatherOverlay ? 'پنهان‌سازی لایه باد و هوا' : 'پایش آب‌وهوا و باد'}
          </button>

          {/* Map Style Visual Toggle Component */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setMapStyle('standard')}
              className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                mapStyle === 'standard' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              استاندارد
            </button>
            <button
              type="button"
              onClick={() => setMapStyle('satellite')}
              className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                mapStyle === 'satellite' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ماهواره
            </button>
            <button
              type="button"
              onClick={() => setMapStyle('terrain')}
              className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                mapStyle === 'terrain' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              توپوگرافی
            </button>
          </div>

          <button
            type="button"
            onClick={focusBandarAbbas}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
            بندرعباس
          </button>
          <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
            <button
              type="button"
              aria-label="کوچک‌نمایی"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))}
              className="p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono tabular-nums text-slate-700">
              {zoom.toFixed(1)}x
            </span>
            <button
              type="button"
              aria-label="بزرگ‌نمایی"
              onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.35).toFixed(2))))}
              className="p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            aria-label="بازنشانی نما"
            onClick={resetView}
            className="p-1.5 text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        className="relative aspect-[840/440] w-full overflow-hidden select-none transition-colors duration-300"
        style={{ backgroundColor: theme.bg }}
      >
        <svg
          data-testid="hormozgan-map-svg"
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full block"
          role="img"
          aria-label="Interactive map of Hormozgan Province showing POIs, markets, and schools"
        >
          <g
            transform={`translate(${SVG_W / 2 + pan.x}, ${SVG_H / 2 + pan.y}) scale(${zoom}) translate(${-SVG_W / 2}, ${-SVG_H / 2})`}
          >
            {/* Sea backdrop */}
            <rect x={0} y={0} width={SVG_W} height={SVG_H} fill={theme.sea} />

            {/* Lat/Lon graticule */}
            {gridLines.horizontals.map((g) => (
              <g key={g.label}>
                <line
                  x1={0}
                  y1={g.y}
                  x2={SVG_W}
                  y2={g.y}
                  stroke={theme.grid}
                  strokeWidth={0.6 / zoom}
                  strokeDasharray="3 3"
                />
                <text
                  x={8}
                  y={g.y - 4}
                  fontSize={9 / zoom}
                  fill={theme.text}
                  fontFamily="JetBrains Mono, monospace"
                  opacity={0.8}
                >
                  {g.label}
                </text>
              </g>
            ))}

            {gridLines.verticals.map((g) => (
              <g key={g.label}>
                <line
                  x1={g.x}
                  y1={0}
                  x2={g.x}
                  y2={SVG_H}
                  stroke={theme.grid}
                  strokeWidth={0.6 / zoom}
                  strokeDasharray="3 3"
                />
                <text
                  x={g.x + 4}
                  y={SVG_H - 8}
                  fontSize={9 / zoom}
                  fill={theme.text}
                  fontFamily="JetBrains Mono, monospace"
                  opacity={0.8}
                >
                  {g.label}
                </text>
              </g>
            ))}

            {/* Mainland & Islands */}
            {coastPaths.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill={idx === 0 ? theme.mainland : theme.island}
                stroke={theme.coast}
                strokeWidth={1.1 / zoom}
              />
            ))}

            {/* City Anchor Labels & Weather Badges */}
            {HORMOZGAN_ANCHORS.map((anchor) => {
              const { x, y } = projectHormozgan(anchor.lat, anchor.lon, SVG_W, SVG_H);
              const weather = WEATHER_METRICS[anchor.id];
              return (
                <g key={anchor.id}>
                  <circle cx={x} cy={y} r={2.5 / zoom} fill={theme.coast} />
                  <text
                    x={x + 6 / zoom}
                    y={y - 6 / zoom}
                    fontSize={10 / zoom}
                    fontWeight={600}
                    fill={mapStyle === 'satellite' ? '#e2e8f0' : '#1e293b'}
                  >
                    {anchor.nameFa}
                  </text>
                  {showWeatherOverlay && weather && (
                    <g transform={`translate(${x + 6 / zoom}, ${y + 8 / zoom})`}>
                      <rect
                        x={0}
                        y={0}
                        width={90 / zoom}
                        height={32 / zoom}
                        rx={4 / zoom}
                        fill="#0f172a"
                        fillOpacity={0.85}
                        stroke="#38bdf8"
                        strokeWidth={0.8 / zoom}
                      />
                      <text
                        x={6 / zoom}
                        y={12 / zoom}
                        fontSize={8 / zoom}
                        fill="#38bdf8"
                        fontWeight="bold"
                        fontFamily="sans-serif"
                      >
                        {weather.temp} · باد {weather.wind.split(' ')[0]}
                      </text>
                      <text
                        x={6 / zoom}
                        y={23 / zoom}
                        fontSize={7 / zoom}
                        fill="#cbd5e1"
                        fontFamily="sans-serif"
                      >
                        {weather.wave}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Active Computed Route Polyline & Origin Marker */}
            {routeSvg && (
              <g data-testid="active-route-layer" pointerEvents="none">
                <polyline
                  points={routeSvg.points}
                  fill="none"
                  stroke={mapStyle === 'satellite' ? '#0f172a' : '#FFFFFF'}
                  strokeWidth={4 / zoom}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.9}
                />
                <polyline
                  points={routeSvg.points}
                  fill="none"
                  stroke="#0F766E"
                  strokeWidth={2.2 / zoom}
                  strokeDasharray={`${5 / zoom} ${3.5 / zoom}`}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <g transform={`translate(${routeSvg.originPos.x}, ${routeSvg.originPos.y})`}>
                  <circle
                    r={6.5 / zoom}
                    fill="#0F172A"
                    stroke="#FFFFFF"
                    strokeWidth={1.6 / zoom}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={7.5 / zoom}
                    fontWeight={700}
                    fill="#FFFFFF"
                  >
                    S
                  </text>
                </g>
              </g>
            )}

            {/* Plotted Geo Records */}
            {records.map((rec) => {
              const { x, y } = projectHormozgan(rec.lat, rec.lon, SVG_W, SVG_H);
              const unnamed = isUnnamedRecord(rec.name) || rec.status === 'unnamed';
              const isSelected = rec.id === selectedId;
              const routeOrder = routeSvg?.stopOrderById.get(rec.id);
              const fill = routeOrder ? '#0F766E' : unnamed ? '#D97706' : '#0F766E';
              const r = (routeOrder ? 8.5 : isSelected ? 7 : 5) / zoom;

              return (
                <g
                  key={rec.id}
                  transform={`translate(${x}, ${y})`}
                  className="cursor-pointer"
                  onClick={() => onSelectRecord(rec)}
                  onMouseEnter={() => setHoveredRecord(rec)}
                  onMouseLeave={() => setHoveredRecord(null)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${rec.tableName} ${rec.sourceId}: ${rec.name}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectRecord(rec);
                    }
                  }}
                >
                  {isSelected && (
                    <circle
                      r={12 / zoom}
                      fill="none"
                      stroke="#0F766E"
                      strokeWidth={1.8 / zoom}
                      opacity={0.75}
                    />
                  )}
                  <circle
                    r={r}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth={1.6 / zoom}
                  />
                  {routeOrder && (
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={8 / zoom}
                      fontWeight={700}
                      fill="#FFFFFF"
                      pointerEvents="none"
                    >
                      {routeOrder}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Subtle Hover Tooltip */}
        {hoveredRecord && (
          <div className="absolute top-3 right-3 bg-white/95 border border-slate-200 rounded-lg px-3 py-2 shadow-sm pointer-events-none max-w-[260px]" dir="auto">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {hoveredRecord.name}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
              {hoveredRecord.tableName} · {hoveredRecord.lat.toFixed(4)}, {hoveredRecord.lon.toFixed(4)}
            </div>
          </div>
        )}

        {/* Map Legend Footer */}
        <div className="absolute bottom-2 left-2 right-2 sm:right-auto sm:bottom-3 sm:left-3 bg-white/95 border border-slate-200 rounded-lg px-2.5 sm:px-3 py-1 sm:py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] sm:text-xs text-slate-700" dir="rtl">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-600 inline-block" aria-hidden="true" />
            بدون نام
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-teal-700 inline-block" aria-hidden="true" />
            تایید شده
          </span>
          <span className="text-slate-400">|</span>
          <span className="capitalize text-slate-600 font-medium">لایه باد: {showWeatherOverlay ? 'فعال (خلیج فارس)' : 'غیرفعال'}</span>
          {activeRoute && activeRoute.stops.length > 0 && (
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-teal-800 font-medium">
              <span className="w-3 sm:w-4 h-0.5 bg-teal-700 inline-block" aria-hidden="true" />
              {activeRoute.stops.length} توقف · {activeRoute.totalDistanceKm} کیلومتر
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
