/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  BookOpen,
  Calculator,
  CheckCircle2,
  Factory,
  Headphones,
  Navigation,
  Search,
  Ship,
  Square,
  Truck,
} from 'lucide-react';
import {
  HORMOZGAN_COMMERCIAL_PORTS,
  HORMOZGAN_INDUSTRIAL_HUBS,
  HORMOZGAN_TRANSPORT_SECTORS,
  TRANSIT_RESEARCH_BRIEFS,
} from '../data/hormozganTransitLogistics.ts';
import { PortTariffCalculatorPanel } from './PortTariffCalculatorPanel.tsx';
import { speakPersianFluently, stopPersianSpeech } from '../utils/persianSpeech.ts';
import { toPersianDigits } from '../utils/shamsiCalendar.ts';
import type { GpsTarget } from '../utils/globalSearch.ts';

interface TransitPortsIndustryPanelProps {
  onNavigateGps?: (target: Omit<GpsTarget, 'nonce'>) => void;
}

type TransitSubTab = 'ports' | 'tariffs' | 'factories' | 'transport' | 'research';

const SUB_TABS: Array<{ id: TransitSubTab; labelFa: string; icon: typeof Anchor }> = [
  { id: 'ports', labelFa: 'بنادر تجاری', icon: Anchor },
  { id: 'tariffs', labelFa: 'عوارض بندری و گمرک', icon: Calculator },
  { id: 'factories', labelFa: 'کارخانه‌ها و صنایع', icon: Factory },
  { id: 'transport', labelFa: 'شرکت‌ها و حمل‌ونقل', icon: Truck },
  { id: 'research', labelFa: 'تحقیقات ترانزیتی', icon: BookOpen },
];

export function TransitPortsIndustryPanel({ onNavigateGps }: TransitPortsIndustryPanelProps) {
  const [subTab, setSubTab] = useState<TransitSubTab>('ports');
  const [query, setQuery] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopPersianSpeech();
    };
  }, []);

  const toggleSpeech = async (id: string, text: string) => {
    if (speakingId === id) {
      stopPersianSpeech();
      setSpeakingId(null);
      return;
    }
    stopPersianSpeech();
    setSpeakingId(id);
    await speakPersianFluently(text, {
      style: 'tour_guide',
      language: 'fa-IR',
      onEnd: () => setSpeakingId((prev) => (prev === id ? null : prev)),
      onError: () => setSpeakingId((prev) => (prev === id ? null : prev)),
    });
  };

  const q = query.trim().toLowerCase();

  const filteredPorts = useMemo(
    () =>
      HORMOZGAN_COMMERCIAL_PORTS.filter(
        (p) =>
          !q ||
          p.nameFa.toLowerCase().includes(q) ||
          p.cityFa.toLowerCase().includes(q) ||
          p.roleFa.toLowerCase().includes(q) ||
          p.exportGoodsFa.some((g) => g.toLowerCase().includes(q))
      ),
    [q]
  );

  const filteredFactories = useMemo(
    () =>
      HORMOZGAN_INDUSTRIAL_HUBS.filter(
        (f) =>
          !q ||
          f.nameFa.toLowerCase().includes(q) ||
          f.sectorFa.toLowerCase().includes(q) ||
          f.zoneFa.toLowerCase().includes(q) ||
          f.keyOutputsFa.some((o) => o.toLowerCase().includes(q))
      ),
    [q]
  );

  const filteredTransport = useMemo(
    () =>
      HORMOZGAN_TRANSPORT_SECTORS.filter(
        (t) =>
          !q ||
          t.titleFa.toLowerCase().includes(q) ||
          t.hubLocationFa.toLowerCase().includes(q) ||
          t.descriptionFa.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredResearch = useMemo(
    () =>
      TRANSIT_RESEARCH_BRIEFS.filter(
        (r) =>
          !q ||
          r.titleFa.toLowerCase().includes(q) ||
          r.tagFa.toLowerCase().includes(q) ||
          r.summaryFa.toLowerCase().includes(q)
      ),
    [q]
  );

  return (
    <section
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5 shadow-xs"
      dir="rtl"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-3 py-1 text-[11px] font-bold text-indigo-800 dark:text-indigo-200">
            <Ship className="w-3.5 h-3.5" />
            پرونده تخصصی لجستیک، زنجیره تأمین و کریدورهای ترانزیتی هرمزگان
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            بنادر تجاری، کارخانه‌ها و صنایع راهبردی، شرکت‌های حمل‌ونقل و تحقیقات ترانزیتی
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            بررسی نقش بندر شهید رجایی، باهنر، لنگه، جاسک، قشم و لاوان در کریدور شمال–جنوب (INSTC)، سواحل مکران و رینگ ترافیکی غرب بندرعباس.
          </p>
        </div>

        {subTab !== 'tariffs' && (
          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجو در بنادر، صنایع و حمل‌ونقل..."
              className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-indigo-700 text-white border-indigo-700 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.labelFa}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {subTab === 'tariffs' && <PortTariffCalculatorPanel />}

      {subTab === 'ports' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredPorts.map((port) => {
            const tierLabel =
              port.tier === 'international_hub'
                ? 'هاب بین‌المللی'
                : port.tier === 'strategic'
                  ? 'بندر راهبردی'
                  : 'بندر منطقه‌ای';
            const tierClass =
              port.tier === 'international_hub'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800'
                : port.tier === 'strategic'
                  ? 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800'
                  : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800';
            return (
              <article
                key={port.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${tierClass}`}>
                      {tierLabel}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {port.cityFa}
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    {port.nameFa}
                  </h4>
                  <p className="text-xs font-semibold text-indigo-800 dark:text-indigo-300">
                    {port.roleFa}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {port.capacitySummaryFa}
                  </p>
                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5 text-[11px] text-slate-700 dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-white">مزیت ترانزیتی:</strong>{' '}
                    {port.transitAdvantageFa}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {port.modesFa.map((mode) => (
                      <span
                        key={mode}
                        className="rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-2 py-0.5 text-[10px] font-bold text-indigo-800 dark:text-indigo-200"
                      >
                        {mode}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() =>
                      void toggleSpeech(
                        port.id,
                        `${port.nameFa}. ${port.roleFa}. ${port.capacitySummaryFa} مزیت ترانزیتی: ${port.transitAdvantageFa}`
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer ${
                      speakingId === port.id ? 'bg-rose-600' : 'bg-indigo-600 hover:bg-indigo-700'
                    }`}
                  >
                    {speakingId === port.id ? <Square className="w-3 h-3 fill-current" /> : <Headphones className="w-3.5 h-3.5" />}
                    {speakingId === port.id ? 'توقف' : 'خوانش'}
                  </button>
                  {onNavigateGps && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateGps({
                          id: port.id,
                          label: port.nameFa,
                          city: port.cityFa,
                          lat: port.lat,
                          lon: port.lon,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                    >
                      <Navigation className="w-3 h-3" />
                      مسیریابی GPS
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {subTab === 'factories' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFactories.map((hub) => (
            <article
              key={hub.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-0.5 text-[10px] font-bold text-teal-800 dark:text-teal-200">
                    {hub.sectorFa}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{hub.zoneFa}</span>
                </div>
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  {hub.nameFa}
                </h4>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {hub.transitRoleFa}
                </p>
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5 text-[11px] text-slate-700 dark:text-slate-300">
                  <strong className="text-slate-900 dark:text-white">اتصال لجستیکی:</strong>{' '}
                  {hub.logisticsConnectionFa}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {hub.keyOutputsFa.map((out) => (
                    <span
                      key={out}
                      className="rounded-lg bg-slate-200/70 dark:bg-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-800 dark:text-slate-200"
                    >
                      {out}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() =>
                    void toggleSpeech(
                      hub.id,
                      `${hub.nameFa} در ${hub.zoneFa}. ${hub.transitRoleFa} اتصال لجستیکی: ${hub.logisticsConnectionFa}`
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer ${
                    speakingId === hub.id ? 'bg-rose-600' : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {speakingId === hub.id ? <Square className="w-3 h-3 fill-current" /> : <Headphones className="w-3.5 h-3.5" />}
                  {speakingId === hub.id ? 'توقف' : 'خوانش'}
                </button>
                {onNavigateGps && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateGps({
                        id: hub.id,
                        label: hub.nameFa,
                        city: 'بندرعباس',
                        lat: hub.lat,
                        lon: hub.lon,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                  >
                    <Navigation className="w-3 h-3" />
                    مسیریابی GPS
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {subTab === 'transport' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTransport.map((sector) => (
            <article
              key={sector.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                <Truck className="w-4 h-4 shrink-0" />
                <span>{sector.hubLocationFa}</span>
              </div>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {sector.titleFa}
              </h4>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {sector.descriptionFa}
              </p>
              <div className="space-y-1.5 text-[11px]">
                <div className="font-bold text-slate-800 dark:text-slate-200">ناوگان فعال:</div>
                <div className="flex flex-wrap gap-1">
                  {sector.fleetTypesFa.map((fl) => (
                    <span
                      key={fl}
                      className="rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 px-2 py-0.5 text-[10px] font-bold text-sky-800 dark:text-sky-200"
                    >
                      {fl}
                    </span>
                  ))}
                </div>
              </div>
              <div className="space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                <div className="font-bold text-slate-800 dark:text-slate-200">کریدورهای اصلی:</div>
                <ul className="list-inside list-disc space-y-0.5">
                  {sector.corridorsFa.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-2.5 text-[11px] text-amber-900 dark:text-amber-200">
                <strong>چالش ترانزیتی:</strong> {sector.challengeNoteFa}
              </div>
            </article>
          ))}
        </div>
      )}

      {subTab === 'research' && (
        <div className="space-y-4">
          {filteredResearch.map((brief) => (
            <article
              key={brief.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div className="space-y-1">
                  <span className="inline-flex rounded-full border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:text-indigo-200">
                    {brief.tagFa}
                  </span>
                  <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {brief.titleFa}
                  </h4>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-200 tabular-nums">
                    آمادگی: {toPersianDigits(brief.readinessScore)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void toggleSpeech(
                        brief.id,
                        `${brief.titleFa}. ${brief.summaryFa} یافته‌های کلیدی: ${brief.findingsFa.join(' ')}`
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-white cursor-pointer ${
                      speakingId === brief.id ? 'bg-rose-600' : 'bg-indigo-600 hover:bg-indigo-700'
                    }`}
                  >
                    {speakingId === brief.id ? <Square className="w-3 h-3 fill-current" /> : <Headphones className="w-3.5 h-3.5" />}
                    {speakingId === brief.id ? 'توقف' : 'خوانش تحقیق'}
                  </button>
                </div>
              </div>

              <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {brief.summaryFa}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 space-y-1.5">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    یافته‌های کلیدی پژوهش
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    {brief.findingsFa.map((f) => (
                      <li key={f} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 space-y-1.5">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    پیشنهادهای اجرایی و ترانزیتی
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    {brief.recommendationsFa.map((r) => (
                      <li key={r} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
