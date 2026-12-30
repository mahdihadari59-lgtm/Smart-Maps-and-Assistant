/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Search,
  Download,
  FileJson,
  Scale,
  Video,
  Truck,
  ArrowLeftRight,
  Compass,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import type {
  BandarLengehBillArticle,
  BandarLengehCamera,
  BandarLengehCorridor,
  LengehZoneType,
} from '../data/bandarLengehTrafficPlan.ts';

interface BandarLengehApiResponse {
  source: 'sqlite';
  schemaTable: string;
  center: { lat: number; lon: number; zoom: number; labelFa: string };
  corridors: BandarLengehCorridor[];
  billArticles: BandarLengehBillArticle[];
  cameras: BandarLengehCamera[];
  summary: {
    corridorCount: number;
    articleCount: number;
    cameraCount: number;
    totalLengthKm: number;
    restrictedCount: number;
    lastUpdatedAt: string;
  };
}

const ZONE_FILTERS: Array<{ id: 'all' | LengehZoneType; label: string }> = [
  { id: 'all', label: 'همه محورها' },
  { id: 'arterial', label: 'شریان اصلی' },
  { id: 'coastal', label: 'ساحلی' },
  { id: 'historic_restricted', label: 'بافت تاریخی' },
  { id: 'port_terminal', label: 'بندری و اسکله' },
  { id: 'heavy_corridor', label: 'کمربندی سنگین' },
  { id: 'intercity', label: 'برون‌شهری' },
];

const PRIORITY_STYLE: Record<BandarLengehBillArticle['priority'], { label: string; cls: string }> = {
  critical: { label: 'اولویت بحرانی', cls: 'text-red-700 bg-red-50 border-red-200' },
  high: { label: 'اولویت بالا', cls: 'text-amber-800 bg-amber-50 border-amber-200' },
  medium: { label: 'اولویت متوسط', cls: 'text-teal-800 bg-teal-50 border-teal-200' },
};

const STATUS_LABEL: Record<BandarLengehBillArticle['status'], string> = {
  active: 'اجرایی و فعال',
  phased: 'اجرای مرحله‌ای',
  seasonal: 'پایش جوی و فصلی',
};

const CONGESTION_COLOR: Record<BandarLengehCorridor['congestionLevel'], string> = {
  fluid: '#0d9488',
  moderate: '#d97706',
  heavy: '#dc2626',
  restricted: '#7c3aed',
};

const CONGESTION_LABEL: Record<BandarLengehCorridor['congestionLevel'], string> = {
  fluid: 'روان',
  moderate: 'نیمه‌سنگین',
  heavy: 'سنگین',
  restricted: 'کنترل‌شده',
};

function sanitizeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function BandarLengehTrafficPanel({
  compact = false,
  city = 'bandar-lengeh',
}: {
  compact?: boolean;
  city?: 'bandar-lengeh' | 'bandar-abbas';
}) {
  const isAbbas = city === 'bandar-abbas';
  const cityLabelFa = isAbbas ? 'بندرعباس' : 'بندرلنگه';
  const endpointBase = isAbbas ? '/api/traffic/bandar-abbas' : '/api/traffic/bandar-lengeh';
  const defaultCorridorId = isAbbas ? 'BA-COR-01' : 'BL-COR-01';

  const [data, setData] = useState<BandarLengehApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zone, setZone] = useState<'all' | LengehZoneType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mapScope, setMapScope] = useState<'city' | 'region'>('city');
  const [selectedCorridorId, setSelectedCorridorId] = useState<string | null>(defaultCorridorId);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedCorridorId(defaultCorridorId);
    setZone('all');
    setSearchQuery('');
  }, [defaultCorridorId]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (zone !== 'all') params.set('zone', zone);
      const trimmed = searchQuery.trim();
      if (trimmed) params.set('q', trimmed);

      const url = `${endpointBase}${params.toString() ? `?${params.toString()}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`دریافت اطلاعات لایحه ترافیکی ${cityLabelFa} ناموفق بود.`);
      }
      const json = (await res.json()) as BandarLengehApiResponse;
      setData(json);
      if (json.corridors.length > 0 && !json.corridors.some((c) => c.id === selectedCorridorId)) {
        setSelectedCorridorId(json.corridors[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ارتباط با پایگاه داده ترافیک.');
    } finally {
      setLoading(false);
    }
  }, [zone, searchQuery, selectedCorridorId, endpointBase, cityLabelFa]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const selectedCorridor = useMemo(
    () => data?.corridors.find((c) => c.id === selectedCorridorId) ?? data?.corridors[0] ?? null,
    [data, selectedCorridorId]
  );

  // Project lat/lon into SVG viewport coordinates
  const mapBounds = useMemo(() => {
    if (isAbbas) {
      if (mapScope === 'region') {
        return { minLat: 27.10, maxLat: 27.27, minLon: 56.05, maxLon: 56.43 };
      }
      return { minLat: 27.155, maxLat: 27.215, minLon: 56.20, maxLon: 56.37 };
    }
    if (mapScope === 'region') {
      return { minLat: 26.52, maxLat: 26.75, minLon: 54.24, maxLon: 54.96 };
    }
    return { minLat: 26.544, maxLat: 26.594, minLon: 54.840, maxLon: 54.942 };
  }, [mapScope, isAbbas]);

  const SVG_W = 680;
  const SVG_H = 300;
  const PAD = 24;

  const project = useCallback(
    (lat: number, lon: number): [number, number] => {
      const x =
        PAD +
        ((lon - mapBounds.minLon) / (mapBounds.maxLon - mapBounds.minLon)) * (SVG_W - PAD * 2);
      const y =
        SVG_H -
        PAD -
        ((lat - mapBounds.minLat) / (mapBounds.maxLat - mapBounds.minLat)) * (SVG_H - PAD * 2);
      return [x, y];
    },
    [mapBounds]
  );

  const mapCorridors = useMemo(() => {
    if (!data) return [];
    if (mapScope === 'region') return data.corridors;
    return data.corridors.filter((c) => c.zoneType !== 'intercity');
  }, [data, mapScope]);

  const mapCameras = useMemo(() => {
    if (!data) return [];
    if (mapScope === 'region') return data.cameras;
    return data.cameras.filter(
      (cam) =>
        cam.lat >= mapBounds.minLat &&
        cam.lat <= mapBounds.maxLat &&
        cam.lon >= mapBounds.minLon &&
        cam.lon <= mapBounds.maxLon
    );
  }, [data, mapScope, mapBounds]);

  const handleExportCsv = () => {
    if (!data) return;
    let csv = `\uFEFF"لایحه و لایه ترافیکی شهرستان ${cityLabelFa} (خروجی مستقیم SQLite)"\n\n`;
    csv += '"بخش اول: محورهای ترافیکی"\n';
    csv += '"کد","نام محور","نوع محدوده","تعداد خط","یک‌طرفه","سرعت مجاز","طول (km)","ناوگان سنگین","وضعیت","ضابطه"\n';
    for (const c of data.corridors) {
      csv += [
        sanitizeCsvCell(c.code),
        sanitizeCsvCell(c.nameFa),
        sanitizeCsvCell(c.zoneLabelFa),
        sanitizeCsvCell(c.lanes),
        sanitizeCsvCell(c.oneWay ? 'بله' : 'خیر'),
        sanitizeCsvCell(c.speedLimitKmh),
        sanitizeCsvCell(c.lengthKm),
        sanitizeCsvCell(c.heavyVehicleAllowed ? 'مجاز' : 'ممنوع در اوج'),
        sanitizeCsvCell(CONGESTION_LABEL[c.congestionLevel]),
        sanitizeCsvCell(c.regulationNoteFa),
      ].join(',') + '\n';
    }
    csv += '\n"بخش دوم: مواد لایحه ترافیکی"\n';
    csv += '"شماره ماده","عنوان","دسته‌بندی","محدوده","ساعت اجرا","وضعیت","شرح"\n';
    for (const a of data.billArticles) {
      csv += [
        sanitizeCsvCell(a.articleNumber),
        sanitizeCsvCell(a.titleFa),
        sanitizeCsvCell(a.categoryFa),
        sanitizeCsvCell(a.scopeFa),
        sanitizeCsvCell(a.enforcementHoursFa),
        sanitizeCsvCell(STATUS_LABEL[a.status]),
        sanitizeCsvCell(a.summaryFa),
      ].join(',') + '\n';
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${city}-traffic-bill-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportMsg(`فایل اکسل (CSV) لایحه و محورهای ترافیکی ${cityLabelFa} دریافت شد.`);
    window.setTimeout(() => setExportMsg(null), 3500);
  };

  const handleExportJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${city}-traffic-plan-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportMsg(`فایل ساختاریافته JSON لایحه ترافیکی ${cityLabelFa} دریافت شد.`);
    window.setTimeout(() => setExportMsg(null), 3500);
  };

  return (
    <section
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
      dir="rtl"
    >
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800">
            <Scale className="w-4 h-4 text-teal-700" />
            {isAbbas
              ? 'لایحه و لایه ترافیکی کلانشهر و شهرستان بندرعباس'
              : 'لایحه و لایه ترافیکی شهرستان بندرلنگه و بندر کنگ'}
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            {`سامانه یکپارچه محورها، ضوابط عبورومرور و دوربین‌های هوشمند ${cityLabelFa}`}
          </h3>
          <p className="text-xs text-slate-600">
            مستقیم از پایگاه داده SQLite همراه با نقشه برداری تعاملی، فیلتر محدوده و خروجی رسمی CSV/JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            خروجی CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={!data}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition cursor-pointer disabled:opacity-50"
          >
            <FileJson className="w-3.5 h-3.5 text-teal-700" />
            خروجی JSON
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            title="بروزرسانی"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {exportMsg && (
        <div className="mx-5 mt-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
          <span>{exportMsg}</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        </div>
      )}

      {error && (
        <div className="mx-5 mt-4 bg-red-50 border border-red-200 text-red-900 rounded-xl px-4 py-3 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="p-5 sm:p-6 space-y-6">
        {/* Compact Summary Strip */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-500">محورهای ثبت‌شده</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                {data.summary.corridorCount.toLocaleString('fa-IR')}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-500">مجموع طول شبکه</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                {data.summary.totalLengthKm.toLocaleString('fa-IR')} <span className="text-[11px] font-medium">km</span>
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-500">مواد لایحه ترافیکی</div>
              <div className="text-lg font-bold text-teal-800 tabular-nums mt-0.5">
                {data.summary.articleCount.toLocaleString('fa-IR')} ماده
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-500">دوربین‌های پایش</div>
              <div className="text-lg font-bold text-sky-800 tabular-nums mt-0.5">
                {data.summary.cameraCount.toLocaleString('fa-IR')} دستگاه
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 col-span-2 sm:col-span-1">
              <div className="text-slate-500">محدوده کنترل‌شده</div>
              <div className="text-lg font-bold text-violet-800 tabular-nums mt-0.5">
                {data.summary.restrictedCount.toLocaleString('fa-IR')} محور
              </div>
            </div>
          </div>
        )}

        {/* Filters + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {ZONE_FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setZone(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  zone === item.id
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`جست‌وجوی محور یا کد (${isAbbas ? 'BA-101' : 'BL-101'})...`}
              className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:outline-none text-xs text-slate-900"
            />
          </div>
        </div>

        {/* Interactive SVG Vector Map + Inspector */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 flex flex-col">
            <div className="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Compass className="w-4 h-4 text-teal-400" />
                {`نقشه برداری لایه ترافیکی ${cityLabelFa}`}
              </span>
              <div className="flex items-center bg-slate-900 rounded-lg p-0.5 border border-slate-700">
                <button
                  type="button"
                  onClick={() => setMapScope('city')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                    mapScope === 'city' ? 'bg-teal-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {isAbbas ? 'بافت شهری بندرعباس' : 'بافت شهری و کنگ'}
                </button>
                <button
                  type="button"
                  onClick={() => setMapScope('region')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                    mapScope === 'region' ? 'bg-teal-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {isAbbas ? 'بندر رجایی تا سه‌راه ایسین' : 'کل محور تا چارک و مقام'}
                </button>
              </div>
            </div>

            <div className="relative flex-1 min-h-[260px]">
              <svg
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className="w-full h-full block select-none"
                role="img"
                aria-label={`نقشه محورهای ترافیکی ${cityLabelFa}`}
              >
                {/* Coastal grid & water gradient hint */}
                <defs>
                  <linearGradient id="blSeaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0f172a" />
                    <stop offset="72%" stopColor="#0b2533" />
                    <stop offset="100%" stopColor="#0e3a4c" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width={SVG_W} height={SVG_H} fill="url(#blSeaGrad)" />

                {/* Faint lat/lon grid */}
                {[0.2, 0.4, 0.6, 0.8].map((f) => (
                  <line
                    key={`h-${f}`}
                    x1="0"
                    x2={SVG_W}
                    y1={SVG_H * f}
                    y2={SVG_H * f}
                    stroke="#1e293b"
                    strokeDasharray="3 5"
                  />
                ))}
                {[0.2, 0.4, 0.6, 0.8].map((f) => (
                  <line
                    key={`v-${f}`}
                    y1="0"
                    y2={SVG_H}
                    x1={SVG_W * f}
                    x2={SVG_W * f}
                    stroke="#1e293b"
                    strokeDasharray="3 5"
                  />
                ))}

                {/* Water label */}
                <text
                  x={SVG_W - 18}
                  y={SVG_H - 12}
                  textAnchor="end"
                  fill="#38bdf8"
                  fillOpacity="0.45"
                  fontSize="11"
                  fontWeight="700"
                >
                  خلیج فارس
                </text>

                {/* Corridors */}
                {mapCorridors.map((cor) => {
                  const pts = cor.coords
                    .map(([lat, lon]) => project(lat, lon).join(','))
                    .join(' ');
                  const isSelected = selectedCorridor?.id === cor.id;
                  const stroke = CONGESTION_COLOR[cor.congestionLevel];
                  const midIdx = Math.floor(cor.coords.length / 2);
                  const [lx, ly] = project(cor.coords[midIdx][0], cor.coords[midIdx][1]);

                  return (
                    <g
                      key={cor.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedCorridorId(cor.id)}
                    >
                      <polyline
                        points={pts}
                        fill="none"
                        stroke={isSelected ? '#ffffff' : stroke}
                        strokeWidth={isSelected ? 8 : 5}
                        strokeOpacity={isSelected ? 0.35 : 0.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points={pts}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={isSelected ? 4.5 : 3}
                        strokeDasharray={cor.oneWay ? '7 4' : undefined}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx={lx} cy={ly} r={isSelected ? 5.5 : 4} fill={stroke} stroke="#0f172a" strokeWidth="1.5" />
                      <text
                        x={lx}
                        y={ly - 9}
                        textAnchor="middle"
                        fill={isSelected ? '#f8fafc' : '#cbd5e1'}
                        fontSize={isSelected ? '11' : '9.5'}
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        {cor.code}
                      </text>
                    </g>
                  );
                })}

                {/* Smart Cameras */}
                {mapCameras.map((cam) => {
                  const [cx, cy] = project(cam.lat, cam.lon);
                  return (
                    <g key={cam.id}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={6.5}
                        fill={cam.status === 'online' ? '#10b981' : '#f59e0b'}
                        fillOpacity="0.28"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={3.5}
                        fill={cam.status === 'online' ? '#34d399' : '#fbbf24'}
                        stroke="#020617"
                        strokeWidth="1.2"
                      />
                      <title>{`${cam.nameFa} — ${cam.cameraTypeFa}`}</title>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="px-4 py-2 border-t border-slate-800 flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500" /> روان
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> نیمه‌سنگین
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> سنگین
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-500" /> یک‌طرفه / کنترل‌شده
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" /> دوربین هوشمند
              </span>
            </div>
          </div>

          {/* Selected Corridor Inspector */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4">
            {selectedCorridor ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] font-bold text-teal-800">
                      {selectedCorridor.code} • {selectedCorridor.zoneLabelFa}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 mt-0.5 leading-snug">
                      {selectedCorridor.nameFa}
                    </h4>
                  </div>
                  <span
                    className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white shrink-0"
                    style={{ backgroundColor: CONGESTION_COLOR[selectedCorridor.congestionLevel] }}
                  >
                    {CONGESTION_LABEL[selectedCorridor.congestionLevel]}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white border border-slate-200 rounded-xl p-2.5">
                    <div className="text-slate-500 text-[10px]">سرعت مجاز</div>
                    <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                      {selectedCorridor.speedLimitKmh.toLocaleString('fa-IR')} km/h
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-2.5">
                    <div className="text-slate-500 text-[10px]">طول محور</div>
                    <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                      {selectedCorridor.lengthKm.toLocaleString('fa-IR')} km
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center gap-1.5">
                    <ArrowLeftRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="font-semibold text-slate-800">
                      {selectedCorridor.oneWay ? 'یک‌طرفه' : `دو‌طرفه (${selectedCorridor.lanes} خط)`}
                    </span>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center gap-1.5">
                    <Truck
                      className={`w-3.5 h-3.5 shrink-0 ${
                        selectedCorridor.heavyVehicleAllowed ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    />
                    <span className="font-semibold text-slate-800">
                      {selectedCorridor.heavyVehicleAllowed ? 'عبور سنگین مجاز' : 'ممنوع در اوج'}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    ساعات اوج: {selectedCorridor.peakWindowFa}
                  </div>
                  <p className="leading-relaxed text-slate-700">{selectedCorridor.regulationNoteFa}</p>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 py-8 text-center">
                محوری برای نمایش انتخاب نشده است.
              </div>
            )}

            <div className="space-y-1.5 max-h-44 overflow-y-auto pl-1">
              {(data?.corridors ?? []).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCorridorId(c.id)}
                  className={`w-full text-right px-3 py-2 rounded-xl border text-xs transition flex items-center justify-between gap-2 cursor-pointer ${
                    selectedCorridor?.id === c.id
                      ? 'bg-teal-700 text-white border-teal-700 font-bold'
                      : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{c.nameFa}</span>
                  <span className="font-mono text-[10px] opacity-80 shrink-0">{c.code}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Municipal Traffic Bill Articles */}
        {!compact && data && (
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Scale className="w-4 h-4 text-teal-700" />
              مواد لایحه ترافیکی بندرلنگه (ماده ۱ تا {data.billArticles.length.toLocaleString('fa-IR')})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.billArticles.map((article) => {
                const prio = PRIORITY_STYLE[article.priority];
                return (
                  <article
                    key={article.id}
                    className="border border-slate-200 rounded-2xl p-4 bg-slate-50/60 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-slate-900 leading-snug">
                          <span className="text-teal-800 ml-1">
                            ماده {article.articleNumber.toLocaleString('fa-IR')}:
                          </span>
                          {article.titleFa}
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${prio.cls}`}
                        >
                          {prio.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{article.summaryFa}</p>
                    </div>
                    <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {article.scopeFa}
                      </span>
                      <span className="font-semibold text-teal-800">
                        {STATUS_LABEL[article.status]} • {article.enforcementHoursFa}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* Smart Cameras List */}
        {data && (
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Video className="w-4 h-4 text-sky-700" />
              دوربین‌های هوشمند پایش ترافیک بندرلنگه
            </h4>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5">دوربین</th>
                    <th className="px-4 py-2.5">محور</th>
                    <th className="px-4 py-2.5">کاربری</th>
                    <th className="px-4 py-2.5">سقف سرعت</th>
                    <th className="px-4 py-2.5">وضعیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {data.cameras.map((cam) => (
                    <tr key={cam.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-bold text-slate-900">{cam.nameFa}</td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-teal-800">{cam.axisCode}</td>
                      <td className="px-4 py-2.5">{cam.cameraTypeFa}</td>
                      <td className="px-4 py-2.5 tabular-nums font-bold">
                        {cam.speedLimitKmh.toLocaleString('fa-IR')} km/h
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`text-[11px] font-bold ${
                            cam.status === 'online' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {cam.status === 'online' ? 'برخط' : 'پایش احتیاطی'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
