/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useRef, type MouseEvent } from 'react';
import { Crosshair, Radio } from 'lucide-react';
import {
  HORMOZGAN_COASTLINE_POLYS,
  HORMOZGAN_CORRIDORS,
  HORMOZGAN_MAP_CITIES,
} from '../data/hormozganGeo.ts';
import { HORMOZGAN_BOUNDS, projectHormozgan } from '../utils/geoRules.ts';
import type { HighwayLiveStatus } from '../utils/highwayTrafficMonitor.ts';
import {
  TRAFFIC_SEVERITY_META,
  type TrafficReport,
} from '../types/trafficReport.ts';
import type { HormozganSpeedCamera } from '../data/hormozganSpeedCameras.ts';

interface LiveHighwayTrafficMapProps {
  statuses: HighwayLiveStatus[];
  reports: TrafficReport[];
  selectedHighwayId: string;
  pendingCoords: { lat: number; lon: number } | null;
  pickMode: boolean;
  onTogglePickMode: () => void;
  onSelectHighway: (highwayId: string) => void;
  onSelectReport: (report: TrafficReport) => void;
  onPickLocation: (lat: number, lon: number) => void;
  speedCameras?: HormozganSpeedCamera[];
  onSelectCamera?: (camera: HormozganSpeedCamera) => void;
}

const MAP_W = 860;
const MAP_H = 400;

function polygonPath(coords: Array<[number, number]>): string {
  if (coords.length === 0) return '';
  return (
    coords
      .map(([lat, lon], idx) => {
        const { x, y } = projectHormozgan(lat, lon, MAP_W, MAP_H);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

function polylinePath(points: Array<[number, number]>): string {
  return points
    .map(([lat, lon], idx) => {
      const { x, y } = projectHormozgan(lat, lon, MAP_W, MAP_H);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function LiveHighwayTrafficMap({
  statuses,
  reports,
  selectedHighwayId,
  pendingCoords,
  pickMode,
  onTogglePickMode,
  onSelectHighway,
  onSelectReport,
  onPickLocation,
  speedCameras = [],
  onSelectCamera,
}: LiveHighwayTrafficMapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleSvgClick = (event: MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const svgX = ((event.clientX - rect.left) / rect.width) * MAP_W;
    const svgY = ((event.clientY - rect.top) / rect.height) * MAP_H;

    const lon =
      HORMOZGAN_BOUNDS.minLon +
      (svgX / MAP_W) * (HORMOZGAN_BOUNDS.maxLon - HORMOZGAN_BOUNDS.minLon);
    const lat =
      HORMOZGAN_BOUNDS.maxLat -
      (svgY / MAP_H) * (HORMOZGAN_BOUNDS.maxLat - HORMOZGAN_BOUNDS.minLat);

    const clampedLat = Math.min(Math.max(lat, HORMOZGAN_BOUNDS.minLat), HORMOZGAN_BOUNDS.maxLat);
    const clampedLon = Math.min(Math.max(lon, HORMOZGAN_BOUNDS.minLon), HORMOZGAN_BOUNDS.maxLon);

    onPickLocation(clampedLat, clampedLon);
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
          <Radio className="h-4 w-4 text-emerald-600 animate-pulse" />
          نقشه زنده وضعیت محورهای مواصلاتی استان هرمزگان
        </div>

        <button
          type="button"
          onClick={onTogglePickMode}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
            pickMode
              ? 'border-red-600 bg-red-600 text-white shadow-xs'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Crosshair className="h-3.5 w-3.5" />
          {pickMode ? 'حالت انتخاب روی نقشه فعال است — کلیک کنید' : 'گزارش با کلیک روی نقشه'}
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800/30 bg-slate-950">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          onClick={handleSvgClick}
          className={`block h-auto w-full select-none ${
            pickMode ? 'cursor-crosshair' : 'cursor-pointer'
          }`}
          role="img"
          aria-label="نقشه زنده وضعیت ترافیک جاده‌های مواصلاتی استان هرمزگان"
        >
          <defs>
            <linearGradient id="trafficSeaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0b2238" />
              <stop offset="100%" stopColor="#071728" />
            </linearGradient>
          </defs>
          <rect width={MAP_W} height={MAP_H} fill="url(#trafficSeaGrad)" />

          {/* Coastline & Islands */}
          {HORMOZGAN_COASTLINE_POLYS.map((poly) => (
            <path
              key={poly.id}
              d={polygonPath(poly.coords)}
              fill={poly.kind === 'mainland' ? '#162f33' : '#1d3e40'}
              stroke="#5eead4"
              strokeOpacity={poly.kind === 'mainland' ? 0.38 : 0.65}
              strokeWidth={poly.kind === 'mainland' ? 1.4 : 1.1}
            />
          ))}

          {/* Arterial corridors & ferry lines */}
          {HORMOZGAN_CORRIDORS.map((corridor) => (
            <path
              key={corridor.id}
              d={polylinePath(corridor.points)}
              fill="none"
              stroke={corridor.kind === 'ferry' ? '#38bdf8' : '#64748b'}
              strokeOpacity={corridor.kind === 'ferry' ? 0.5 : 0.65}
              strokeWidth={corridor.kind === 'ferry' ? 1.4 : 2.6}
              strokeDasharray={corridor.kind === 'ferry' ? '4 4' : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* City labels */}
          {HORMOZGAN_MAP_CITIES.map((city) => {
            const { x, y } = projectHormozgan(city.lat, city.lon, MAP_W, MAP_H);
            return (
              <g key={city.id} className="pointer-events-none">
                <circle cx={x} cy={y} r={city.major ? 2.6 : 1.8} fill="#cbd5e1" opacity={0.7} />
                <text
                  x={x}
                  y={y + 12}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize={city.major ? '10' : '8.5'}
                  fontWeight={city.major ? '700' : '500'}
                >
                  {city.nameFa}
                </text>
              </g>
            );
          })}

          {/* Highway live status beacons */}
          {statuses.map((st) => {
            const { x, y } = projectHormozgan(st.highway.lat, st.highway.lon, MAP_W, MAP_H);
            const isSelected = selectedHighwayId === st.highway.id;
            const isHot = st.level === 'high' || st.level === 'critical';
            return (
              <g
                key={st.highway.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectHighway(st.highway.id);
                }}
                className="cursor-pointer"
              >
                {isHot && (
                  <circle
                    cx={x}
                    cy={y}
                    r={14}
                    fill={st.strokeHex}
                    fillOpacity={0.28}
                  >
                    <animate
                      attributeName="r"
                      values="9;18;9"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.85;0.15;0.85"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 8 : 6}
                  fill={st.strokeHex}
                  stroke={isSelected ? '#fde047' : '#ffffff'}
                  strokeWidth={isSelected ? 2.4 : 1.5}
                />
                <text
                  x={x}
                  y={y - 10}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {st.highway.shortNameFa}
                </text>
              </g>
            );
          })}

          {/* Active citizen report pins */}
          {reports.map((report) => {
            const { x, y } = projectHormozgan(report.lat, report.lon, MAP_W, MAP_H);
            const color = TRAFFIC_SEVERITY_META[report.severity].color;
            return (
              <g
                key={`rpt-${report.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectReport(report);
                }}
                className="cursor-pointer"
              >
                <rect
                  x={x - 4.5}
                  y={y - 4.5}
                  width={9}
                  height={9}
                  rx={2}
                  transform={`rotate(45 ${x} ${y})`}
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth={1.3}
                />
              </g>
            );
          })}

          {/* Speed camera pins (Bandar Abbas & entry corridors) */}
          {speedCameras.map((cam) => {
            const { x, y } = projectHormozgan(cam.lat, cam.lon, MAP_W, MAP_H);
            const isGate = cam.zone === 'entry_corridor';
            const fill = cam.zone === 'bandar_abbas' ? '#0284c7' : isGate ? '#d97706' : '#dc2626';
            return (
              <g
                key={`cam-${cam.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCamera?.(cam);
                }}
                className="cursor-pointer"
              >
                <title>{`${cam.nameFa} — سقف مجاز ${cam.speedLimitKmh} کم/س`}</title>
                <circle
                  cx={x}
                  cy={y}
                  r={5.8}
                  fill={fill}
                  stroke="#ffffff"
                  strokeWidth={1.3}
                />
                <text
                  x={x}
                  y={y + 2.6}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="6.8"
                  fontWeight="900"
                  className="pointer-events-none"
                >
                  د
                </text>
              </g>
            );
          })}

          {/* Pending clicked coordinate pin */}
          {pendingCoords && (() => {
            const { x, y } = projectHormozgan(pendingCoords.lat, pendingCoords.lon, MAP_W, MAP_H);
            return (
              <g className="pointer-events-none">
                <circle
                  cx={x}
                  cy={y}
                  r={12}
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth={2}
                  strokeDasharray="3 2"
                />
                <circle cx={x} cy={y} r={4} fill="#f43f5e" stroke="#ffffff" strokeWidth={1.5} />
              </g>
            );
          })()}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 border border-slate-200">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            روان
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 border border-slate-200">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            متوسط
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 border border-slate-200">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
            سنگین
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 border border-slate-200">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            بحرانی
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 border border-slate-200">
            <span className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-slate-700" />
            گزارش مردمی
          </span>
          {speedCameras.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 border border-slate-200">
              <span className="h-3 w-3 rounded-full bg-amber-600 text-white text-[8px] font-bold inline-flex items-center justify-center">
                د
              </span>
              سرعت‌سنج (کلیک برای خوانش)
            </span>
          )}
        </div>
        <span className="text-[11px] text-slate-500">
          برای فیلتر روی نام محور، یا برای ثبت گزارش لحظه‌ای روی نقطه دلخواه جاده کلیک کنید.
        </span>
      </div>
    </div>
  );
}
