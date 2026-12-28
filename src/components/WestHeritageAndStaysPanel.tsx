/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  BedDouble,
  Building2,
  Calendar,
  Check,
  Compass,
  Copy,
  ExternalLink,
  Headphones,
  Home,
  Landmark,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  Square,
  Utensils,
} from 'lucide-react';
import {
  HORMOZGAN_STAYS_CATALOG,
  WESTERN_AND_KISH_GUIDES,
  type StayProperty,
  type WesternDestinationGuide,
} from '../data/hormozganWestAndStays';
import { speakPersianFluently, stopPersianSpeech } from '../utils/persianSpeech';
import { toPersianDigits } from '../utils/shamsiCalendar';

import type { GpsTarget } from '../utils/globalSearch';

interface WestHeritageAndStaysPanelProps {
  onOpenBusinessMap?: (focus?: { city?: string; businessId?: string }) => void;
  onNavigateGps?: (target: Omit<GpsTarget, 'nonce'>) => void;
}

type StayKindFilter = 'all' | 'hotel' | 'ecolodge';

const STAY_CITIES = ['all', 'جزیره کیش', 'بندرلنگه', 'بندر کنگ', 'بستک', 'جناح'] as const;

export function WestHeritageAndStaysPanel({
  onOpenBusinessMap,
  onNavigateGps,
}: WestHeritageAndStaysPanelProps) {
  const [activeGuideId, setActiveGuideId] = useState<string>(WESTERN_AND_KISH_GUIDES[0].id);
  const [stayKind, setStayKind] = useState<StayKindFilter>('all');
  const [stayCity, setStayCity] = useState<string>('all');
  const [staySearch, setStaySearch] = useState('');
  const [speakingGuideId, setSpeakingGuideId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeGuide: WesternDestinationGuide = useMemo(
    () =>
      WESTERN_AND_KISH_GUIDES.find((g) => g.id === activeGuideId) ?? WESTERN_AND_KISH_GUIDES[0],
    [activeGuideId]
  );

  const filteredStays: StayProperty[] = useMemo(() => {
    const q = staySearch.trim().toLowerCase();
    return HORMOZGAN_STAYS_CATALOG.filter((stay) => {
      if (stayKind !== 'all' && stay.kind !== stayKind) return false;
      if (stayCity !== 'all' && stay.cityFa !== stayCity) return false;
      if (!q) return true;
      return (
        stay.nameFa.toLowerCase().includes(q) ||
        stay.cityFa.toLowerCase().includes(q) ||
        stay.districtFa.toLowerCase().includes(q) ||
        stay.summaryFa.toLowerCase().includes(q) ||
        stay.amenitiesFa.some((a) => a.toLowerCase().includes(q)) ||
        stay.bestForFa.toLowerCase().includes(q)
      );
    });
  }, [stayKind, stayCity, staySearch]);

  useEffect(() => {
    return () => {
      stopPersianSpeech();
    };
  }, []);

  const handleCopyCoords = async (id: string, lat: number, lon: number) => {
    const text = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleToggleGuideSpeech = async (guide: WesternDestinationGuide) => {
    if (speakingGuideId === guide.id) {
      stopPersianSpeech();
      setSpeakingGuideId(null);
      return;
    }

    stopPersianSpeech();
    setSpeakingGuideId(guide.id);

    const speechText = [
      `راهنمای گردشگری ${guide.cityFa}.`,
      guide.subtitleFa,
      guide.overviewFa,
      `معماری شاخص: ${guide.architectureFa}`,
      `دیدنی‌های مهم: ${guide.topSitesFa.slice(0, 3).join('، ')}.`,
      `بهترین فصل سفر: ${guide.bestSeasonFa}.`,
    ].join(' ');

    await speakPersianFluently(speechText, {
      style: 'tour_guide',
      language: 'fa-IR',
      onEnd: () => setSpeakingGuideId((prev) => (prev === guide.id ? null : prev)),
      onError: () => setSpeakingGuideId((prev) => (prev === guide.id ? null : prev)),
    });
  };

  const handleSelectGuide = (guide: WesternDestinationGuide) => {
    setActiveGuideId(guide.id);
    if (stayCity !== 'all' && stayCity !== guide.cityFa) {
      setStayCity(guide.cityFa);
    }
  };

  const totalHotels = useMemo(
    () => HORMOZGAN_STAYS_CATALOG.filter((s) => s.kind === 'hotel').length,
    []
  );
  const totalEcolodges = useMemo(
    () => HORMOZGAN_STAYS_CATALOG.filter((s) => s.kind === 'ecolodge').length,
    []
  );

  return (
    <section
      className="space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7"
      dir="rtl"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <Compass className="h-3.5 w-3.5 text-emerald-700" />
            پرونده تخصصی غرب هرمزگان، جزیره کیش و اقامتگاه‌ها
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            راهنمای جامع بندرلنگه، بندر کنگ، بستک، جناح و کیش
          </h2>
          <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
            معرفی معماری بومی، دیدنی‌های تاریخی، فرهنگ و گویش، غذاهای محلی و فهرست هتل‌ها و
            اقامتگاه‌های بوم‌گردی با موقعیت جغرافیایی دقیق روی نقشه استان.
          </p>
        </div>

        {onOpenBusinessMap && (
          <button
            type="button"
            onClick={() => onOpenBusinessMap({ city: activeGuide.cityFa })}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 cursor-pointer sm:text-sm"
          >
            <MapPin className="h-4 w-4" />
            مشاهده و ثبت روی نقشه کسب‌وکارها
          </button>
        )}
      </div>

      {/* 5-City Selector Tabs */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {WESTERN_AND_KISH_GUIDES.map((guide) => {
          const isActive = guide.id === activeGuide.id;
          return (
            <button
              key={guide.id}
              type="button"
              onClick={() => handleSelectGuide(guide)}
              className={`rounded-2xl border px-3 py-3 text-right transition cursor-pointer ${
                isActive
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold">{guide.cityFa}</span>
                <Landmark
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-emerald-100' : 'text-emerald-700'}`}
                />
              </div>
              <div
                className={`mt-1 line-clamp-1 text-[11px] ${
                  isActive ? 'text-emerald-100' : 'text-slate-500'
                }`}
              >
                {guide.countyFa}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Guide Detail Card */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                {activeGuide.cityFa}
              </h3>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-700 border border-slate-200">
                {activeGuide.countyFa}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                <Calendar className="h-3 w-3" />
                بهترین فصل: {activeGuide.bestSeasonFa}
              </span>
            </div>
            <p className="text-xs font-semibold text-emerald-800 sm:text-sm">
              {activeGuide.subtitleFa}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleToggleGuideSpeech(activeGuide)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                speakingGuideId === activeGuide.id
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              {speakingGuideId === activeGuide.id ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  توقف خوانش
                </>
              ) : (
                <>
                  <Headphones className="h-3.5 w-3.5" />
                  خوانش صوتی راهنما
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleCopyCoords(activeGuide.id, activeGuide.lat, activeGuide.lon)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
            >
              {copiedId === activeGuide.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  کپی شد
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span dir="ltr" className="font-mono text-[11px]">
                    {activeGuide.lat.toFixed(4)}, {activeGuide.lon.toFixed(4)}
                  </span>
                </>
              )}
            </button>

            {onNavigateGps && (
              <button
                type="button"
                onClick={() =>
                  onNavigateGps({
                    id: activeGuide.id,
                    label: activeGuide.cityFa,
                    city: activeGuide.cityFa,
                    lat: activeGuide.lat,
                    lon: activeGuide.lon,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
              >
                <Navigation className="h-3.5 w-3.5" />
                مسیریابی GPS
              </button>
            )}

            <a
              href={`https://www.openstreetmap.org/?mlat=${activeGuide.lat}&mlon=${activeGuide.lon}#map=12/${activeGuide.lat}/${activeGuide.lon}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 transition hover:bg-sky-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              نقشه
            </a>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-700 sm:text-sm">
          {activeGuide.overviewFa}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Architecture & Access */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-extrabold text-slate-900">
                <Building2 className="h-4 w-4 text-teal-700" />
                معماری و بافت تاریخی
              </div>
              <p className="text-xs leading-relaxed text-slate-700">{activeGuide.architectureFa}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-extrabold text-slate-900">
                <Sparkles className="h-4 w-4 text-indigo-700" />
                گویش، فرهنگ و آیین‌ها
              </div>
              <p className="text-xs leading-relaxed text-slate-700">
                {activeGuide.dialectAndCultureFa}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-extrabold text-slate-900">
                <Navigation className="h-4 w-4 text-sky-700" />
                مسیر دسترسی
              </div>
              <p className="text-xs leading-relaxed text-slate-700">{activeGuide.accessFa}</p>
            </div>
          </div>

          {/* Top Sites & Cuisine */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold text-slate-900">
                <Landmark className="h-4 w-4 text-emerald-700" />
                شاخص‌ترین دیدنی‌ها و آثار
              </div>
              <ul className="space-y-2">
                {activeGuide.topSitesFa.map((site, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-extrabold text-emerald-800">
                      {toPersianDigits(idx + 1)}
                    </span>
                    <span>{site}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold text-slate-900">
                <Utensils className="h-4 w-4 text-amber-700" />
                غذاها و خوراکی‌های محلی
              </div>
              <div className="flex flex-wrap gap-2">
                {activeGuide.localCuisineFa.map((food, idx) => (
                  <span
                    key={idx}
                    className="rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
                  >
                    {food}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hotels & Eco-lodges Directory */}
      <div className="space-y-4 border-t border-slate-200 pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 sm:text-lg">
              <BedDouble className="h-5 w-5 text-sky-700" />
              هتل‌ها و اقامتگاه‌های بوم‌گردی منتخب
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              مجموعاً {toPersianDigits(HORMOZGAN_STAYS_CATALOG.length)} اقامتگاه ثبت‌شده (
              {toPersianDigits(totalHotels)} هتل و {toPersianDigits(totalEcolodges)} بوم‌گردی) در
              جزیره کیش، بندرلنگه، بندر کنگ، بستک و جناح.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'همه اقامتگاه‌ها' },
                { id: 'hotel', label: 'هتل‌ها' },
                { id: 'ecolodge', label: 'بوم‌گردی‌ها' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStayKind(opt.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  stayKind === opt.id
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search & City Filters */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={staySearch}
              onChange={(e) => setStaySearch(e.target.value)}
              placeholder="جست‌وجوی نام هتل، بوم‌گردی، شهر یا امکانات (مثلاً ساحل، لنج‌سازی، استخر)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {STAY_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setStayCity(city)}
                className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  stayCity === city
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {city === 'all' ? 'همه شهرها' : city}
              </button>
            ))}
          </div>
        </div>

        {filteredStays.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-600">
            اقامتگاهی با این فیلتر پیدا نشد. فیلتر شهر یا عبارت جست‌وجو را تغییر دهید.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredStays.map((stay) => {
              const isHotel = stay.kind === 'hotel';
              return (
                <article
                  key={stay.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-sky-300 hover:shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          isHotel
                            ? 'border-sky-200 bg-sky-50 text-sky-800'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        {isHotel ? (
                          <BedDouble className="h-3 w-3" />
                        ) : (
                          <Home className="h-3 w-3" />
                        )}
                        {stay.ratingLabelFa}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                        {stay.cityFa}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">{stay.nameFa}</h4>
                      <div className="mt-0.5 text-[11px] text-slate-500">{stay.districtFa}</div>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-700">{stay.summaryFa}</p>

                    <div className="flex flex-wrap gap-1.5">
                      {stay.amenitiesFa.map((amenity, idx) => (
                        <span
                          key={idx}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {amenity}
                        </span>
                      ))}
                    </div>

                    <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px]">
                      <div className="text-slate-700">
                        <strong className="font-bold text-slate-900">رده قیمتی:</strong>{' '}
                        {stay.priceTierFa}
                      </div>
                      <div className="text-slate-700">
                        <strong className="font-bold text-slate-900">مناسب برای:</strong>{' '}
                        {stay.bestForFa}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyCoords(stay.id, stay.lat, stay.lon)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
                      >
                        {copiedId === stay.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            کپی شد
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span dir="ltr" className="font-mono text-[10px]">
                              {stay.lat.toFixed(4)}, {stay.lon.toFixed(4)}
                            </span>
                          </>
                        )}
                      </button>

                      <a
                        href={`https://www.openstreetmap.org/?mlat=${stay.lat}&mlon=${stay.lon}#map=14/${stay.lat}/${stay.lon}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-800 transition hover:bg-sky-100"
                      >
                        <ExternalLink className="h-3 w-3" />
                        OSM
                      </a>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {onNavigateGps && (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigateGps({
                              id: stay.id,
                              label: stay.nameFa,
                              city: stay.cityFa,
                              lat: stay.lat,
                              lon: stay.lon,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
                        >
                          <Navigation className="h-3 w-3" />
                          مسیریابی
                        </button>
                      )}
                      {onOpenBusinessMap && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenBusinessMap({ city: stay.cityFa, businessId: stay.id })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-sky-700 cursor-pointer"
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
    </section>
  );
}
