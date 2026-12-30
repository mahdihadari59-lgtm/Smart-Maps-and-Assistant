/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileJson,
  Hospital,
  MapPin,
  Navigation,
  Phone,
  Pill,
  RefreshCw,
  Search,
  ShoppingBag,
  Stethoscope,
  Store,
  Utensils,
} from 'lucide-react';
import {
  BANDAR_ABBAS_DIRECTORY_CATEGORY_META,
  BANDAR_ABBAS_DIRECTORY_ENTRIES,
  BANDAR_ABBAS_SPECIALTIES,
  type BandarAbbasDirectoryCategory,
  type BandarAbbasDirectoryEntry,
} from '../data/bandarAbbasDirectory.ts';
import type { GpsTarget } from '../utils/globalSearch';
import { toPersianDigits } from '../utils/shamsiCalendar';

interface BandarAbbasDirectorySummary {
  totalEntries: number;
  hospitalsCount: number;
  clinicsCount: number;
  doctorsCount: number;
  pharmaciesCount: number;
  dentalCount: number;
  medicalBuildingsCount: number;
  storesCount: number;
  bazaarsCount: number;
  hotelsCount: number;
  restaurantsCount: number;
  businessesCount: number;
  lastUpdatedAt: string;
}

interface BandarAbbasDirectoryResponse {
  source: 'sqlite';
  schemaTable: string;
  entries: BandarAbbasDirectoryEntry[];
  specialties: string[];
  summary: BandarAbbasDirectorySummary;
}

interface BandarAbbasDirectoryPanelProps {
  onOpenBusinessMap?: (focus?: { city?: string; businessId?: string }) => void;
  onNavigateGps?: (target: Omit<GpsTarget, 'nonce'>) => void;
}

const FILTER_TABS: Array<{ id: 'all' | BandarAbbasDirectoryCategory; label: string }> = [
  { id: 'all', label: 'همه موارد' },
  { id: 'hospital', label: 'بیمارستان‌ها' },
  { id: 'clinic', label: 'درمانگاه‌ها' },
  { id: 'doctor', label: 'پزشکان متخصص' },
  { id: 'medical_building', label: 'ساختمان پزشکان' },
  { id: 'pharmacy', label: 'داروخانه‌ها' },
  { id: 'dental', label: 'دندانپزشکی' },
  { id: 'store', label: 'مراکز خرید و فروشگاه' },
  { id: 'bazaar', label: 'بازارها' },
  { id: 'restaurant', label: 'رستوران‌ها' },
  { id: 'business', label: 'کسب‌وکار و خدمات' },
];

function sanitizeCsvCell(value: string | number | boolean): string {
  const str = String(value).replace(/\r?\n/g, ' ').trim();
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function getCategoryIcon(category: BandarAbbasDirectoryCategory) {
  switch (category) {
    case 'hospital':
    case 'clinic':
      return <Hospital className="h-3.5 w-3.5" />;
    case 'doctor':
    case 'medical_building':
      return <Stethoscope className="h-3.5 w-3.5" />;
    case 'pharmacy':
    case 'dental':
      return <Pill className="h-3.5 w-3.5" />;
    case 'store':
      return <Store className="h-3.5 w-3.5" />;
    case 'bazaar':
      return <ShoppingBag className="h-3.5 w-3.5" />;
    case 'restaurant':
      return <Utensils className="h-3.5 w-3.5" />;
    default:
      return <Building2 className="h-3.5 w-3.5" />;
  }
}

export function BandarAbbasDirectoryPanel({
  onOpenBusinessMap,
  onNavigateGps,
}: BandarAbbasDirectoryPanelProps) {
  const [category, setCategory] = useState<'all' | BandarAbbasDirectoryCategory>('all');
  const [specialty, setSpecialty] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [payload, setPayload] = useState<BandarAbbasDirectoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [usedFallback, setUsedFallback] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'all') params.set('category', category);
      if (category === 'doctor' && specialty !== 'all') params.set('specialty', specialty);
      const q = searchQuery.trim();
      if (q) params.set('q', q);

      const res = await fetch(
        `/api/counties/bandar-abbas/directory${params.toString() ? `?${params.toString()}` : ''}`
      );
      if (!res.ok) throw new Error('API unavailable');
      const data = (await res.json()) as BandarAbbasDirectoryResponse;
      setPayload(data);
      setUsedFallback(false);
    } catch {
      const q = searchQuery.trim().toLowerCase();
      const filtered = BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((item) => {
        if (category !== 'all' && item.category !== category) return false;
        if (category === 'doctor' && specialty !== 'all' && item.specialtyFa !== specialty) {
          return false;
        }
        if (!q) return true;
        return `${item.nameFa} ${item.specialtyFa} ${item.districtFa} ${item.addressFa} ${item.descriptionFa}`
          .toLowerCase()
          .includes(q);
      });
      setPayload({
        source: 'sqlite',
        schemaTable: 'bandar_abbas_directory',
        entries: filtered,
        specialties: BANDAR_ABBAS_SPECIALTIES,
        summary: {
          totalEntries: BANDAR_ABBAS_DIRECTORY_ENTRIES.length,
          hospitalsCount: BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'hospital').length,
          clinicsCount: BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'clinic').length,
          doctorsCount: BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'doctor').length,
          pharmaciesCount: BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'pharmacy').length,
          dentalCount: BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'dental').length,
          medicalBuildingsCount: BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'medical_building').length,
          storesCount: BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'store').length,
          bazaarsCount: BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'bazaar').length,
          hotelsCount: BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'hotel').length,
          restaurantsCount: BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'restaurant').length,
          businessesCount: BANDAR_ABBAS_DIRECTORY_ENTRIES.filter((e) => e.category === 'business').length,
          lastUpdatedAt: new Date().toISOString(),
        },
      });
      setUsedFallback(true);
    } finally {
      setLoading(false);
    }
  }, [category, specialty, searchQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDirectory();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadDirectory]);

  const entries = payload?.entries ?? [];
  const summary = payload?.summary;
  const specialties = payload?.specialties ?? BANDAR_ABBAS_SPECIALTIES;

  const kpiCards = useMemo(
    () => [
      {
        label: 'بیمارستان و درمانگاه',
        value: summary ? summary.hospitalsCount + summary.clinicsCount : 0,
        tone: 'text-rose-800 bg-rose-50 border-rose-200',
      },
      {
        label: 'پزشکان متخصص',
        value: summary?.doctorsCount ?? 0,
        tone: 'text-indigo-800 bg-indigo-50 border-indigo-200',
      },
      {
        label: 'داروخانه، دندان و مجتمع پزشکی',
        value: summary
          ? summary.pharmaciesCount + summary.dentalCount + summary.medicalBuildingsCount
          : 0,
        tone: 'text-emerald-800 bg-emerald-50 border-emerald-200',
      },
      {
        label: 'فروشگاه، بازار و کسب‌وکار',
        value: summary
          ? summary.storesCount +
            summary.bazaarsCount +
            summary.restaurantsCount +
            summary.businessesCount
          : 0,
        tone: 'text-amber-900 bg-amber-50 border-amber-200',
      },
    ],
    [summary]
  );

  const handleCopyCoords = async (id: string, lat: number, lon: number) => {
    try {
      await navigator.clipboard.writeText(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // Clipboard may be blocked in sandboxed frames
    }
  };

  const handleExportCsv = () => {
    const header = [
      'شناسه',
      'نام',
      'دسته‌بندی',
      'تخصص / کاربری',
      'محدوده',
      'نشانی',
      'تلفن',
      'ساعات کاری',
      'عرض جغرافیایی',
      'طول جغرافیایی',
    ].join(',');
    const rows = entries.map((e) =>
      [
        sanitizeCsvCell(e.id),
        sanitizeCsvCell(e.nameFa),
        sanitizeCsvCell(e.categoryLabelFa),
        sanitizeCsvCell(e.specialtyFa),
        sanitizeCsvCell(e.districtFa),
        sanitizeCsvCell(e.addressFa),
        sanitizeCsvCell(e.phone),
        sanitizeCsvCell(e.hoursFa),
        sanitizeCsvCell(e.lat),
        sanitizeCsvCell(e.lon),
      ].join(',')
    );
    const csv = `\uFEFF${[header, ...rows].join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bandar-abbas-directory-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportMsg('فایل اکسل (CSV) دایرکتوری شهرستان بندرعباس دریافت شد.');
    window.setTimeout(() => setExportMsg(null), 3200);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ summary, entries }, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bandar-abbas-directory-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportMsg('فایل JSON دایرکتوری شهرستان بندرعباس دریافت شد.');
    window.setTimeout(() => setExportMsg(null), 3200);
  };

  return (
    <div className="space-y-4 border-t border-slate-200 pt-6" dir="rtl">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800">
            <Database className="h-4 w-4 text-teal-700" />
            <span>دایرکتوری رسمی پایگاه داده شهرستان بندرعباس (SQLite)</span>
            {usedFallback && (
              <span className="text-[11px] font-medium text-amber-700">(نمایش آفلاین)</span>
            )}
          </div>
          <h4 className="mt-1 text-base font-extrabold text-slate-900 sm:text-lg">
            بیمارستان‌ها، پزشکان متخصص، داروخانه‌ها، فروشگاه‌ها، بازارها و کسب‌وکارهای بندرعباس
          </h4>
          <p className="mt-0.5 text-xs text-slate-600">
            متصل به جدول <span className="font-mono">bandar_abbas_directory</span> در SQLite و همگام با جستجوی سراسر سامانه و نقشه کسب‌وکارها.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            خروجی CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <FileJson className="h-3.5 w-3.5 text-teal-700" />
            خروجی JSON
          </button>
          <button
            type="button"
            onClick={() => void loadDirectory()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            بروزرسانی
          </button>
        </div>
      </div>

      {exportMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-900">
          {exportMsg}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${kpi.tone}`}
          >
            <span className="text-[11px] font-bold">{kpi.label}</span>
            <span className="text-lg font-extrabold tabular-nums">
              {toPersianDigits(kpi.value)}
            </span>
          </div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCategory(tab.id);
                  if (tab.id !== 'doctor') setSpecialty('all');
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-teal-50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در نام پزشک، بیمارستان، فروشگاه، بازار، تخصص یا خیابان..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-9 pl-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          {category === 'doctor' && (
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-teal-600 focus:outline-none"
            >
              <option value="all">همه تخصص‌های پزشکی</option>
              {specialties.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          )}

          <div className="text-xs font-bold text-slate-700 tabular-nums shrink-0">
            {toPersianDigits(entries.length)} رکورد نمایش‌داده‌شده
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {entries.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
          موردی با فیلتر فعلی در پایگاه داده بندرعباس پیدا نشد.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {entries.map((item) => {
            const meta = BANDAR_ABBAS_DIRECTORY_CATEGORY_META[item.category];
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                    >
                      {getCategoryIcon(item.category)}
                      {meta.shortLabelFa}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      {item.scaleFa}
                    </span>
                  </div>

                  <div>
                    <h5 className="text-sm font-extrabold text-slate-900">{item.nameFa}</h5>
                    <div className="mt-0.5 text-[11px] font-semibold text-teal-800">
                      {item.specialtyFa}
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">{item.descriptionFa}</p>

                  <div className="space-y-1 pt-1 text-[11px] text-slate-700">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{item.addressFa}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{item.hoursFa}</span>
                    </div>
                    {item.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <a
                          href={`tel:${item.phone.replace(/[^0-9+]/g, '')}`}
                          dir="ltr"
                          className="font-mono font-bold text-emerald-800 hover:underline"
                        >
                          {item.phone}
                        </a>
                      </div>
                    )}
                  </div>

                  {item.amenitiesFa.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {item.amenitiesFa.slice(0, 5).map((am, idx) => (
                        <span
                          key={idx}
                          className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-700"
                        >
                          {am}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-100 pt-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopyCoords(item.id, item.lat, item.lon)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          کپی شد
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span dir="ltr" className="font-mono">
                            {item.lat.toFixed(4)}, {item.lon.toFixed(4)}
                          </span>
                        </>
                      )}
                    </button>
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lon}#map=15/${item.lat}/${item.lon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-800 hover:bg-sky-100"
                    >
                      <ExternalLink className="h-3 w-3" />
                      OSM
                    </a>
                  </div>
                  <div className="flex items-center gap-1">
                    {onNavigateGps && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateGps({
                            id: item.id,
                            label: item.nameFa,
                            city: item.city,
                            lat: item.lat,
                            lon: item.lon,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <Navigation className="h-3 w-3" />
                        مسیریابی
                      </button>
                    )}
                    {onOpenBusinessMap && (
                      <button
                        type="button"
                        onClick={() => onOpenBusinessMap({ city: item.city, businessId: item.id })}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-[10px] font-bold text-white hover:bg-sky-700 cursor-pointer"
                      >
                        <MapPin className="h-3 w-3" />
                        پین نقشه
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
