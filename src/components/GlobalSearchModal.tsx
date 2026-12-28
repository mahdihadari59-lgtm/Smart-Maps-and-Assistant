/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Compass,
  Hotel,
  Layers,
  MapPin,
  Navigation,
  Route,
  Search,
  Waves,
  X,
} from 'lucide-react';
import { loadUserBusinesses, mergeAllBusinesses } from '../utils/businessGeoRegistry';
import {
  buildGlobalSearchIndex,
  SEARCH_KIND_LABELS_FA,
  searchGlobalIndex,
  type GlobalSearchItem,
  type SearchResultKind,
} from '../utils/globalSearch';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectResult: (item: GlobalSearchItem) => void;
  onNavigateGps: (item: GlobalSearchItem) => void;
}

const KIND_KEYS: Array<'all' | SearchResultKind> = [
  'all',
  'section',
  'destination',
  'stay',
  'island',
  'business',
  'highway',
];

function KindIcon({ kind }: { kind: SearchResultKind }) {
  switch (kind) {
    case 'section':
      return <Layers className="h-4 w-4 text-teal-600 dark:text-teal-400" />;
    case 'destination':
      return <Compass className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
    case 'stay':
      return <Hotel className="h-4 w-4 text-sky-600 dark:text-sky-400" />;
    case 'island':
      return <Waves className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />;
    case 'business':
      return <Building2 className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    case 'highway':
      return <Route className="h-4 w-4 text-rose-600 dark:text-rose-400" />;
  }
}

export function GlobalSearchModal({
  open,
  onClose,
  onSelectResult,
  onNavigateGps,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | SearchResultKind>('all');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const index = useMemo(() => {
    if (!open) return [];
    const businesses = mergeAllBusinesses(loadUserBusinesses());
    return buildGlobalSearchIndex(businesses);
  }, [open]);

  const results = useMemo(
    () => searchGlobalIndex(index, query, kindFilter, 30),
    [index, query, kindFilter]
  );

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setKindFilter('all');
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/65 p-3 pt-16 backdrop-blur-xs sm:p-6 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="جست‌وجوی سراسری سامانه هرمزگان هوشمند"
      onClick={onClose}
      dir="rtl"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
          <Search className="h-5 w-5 shrink-0 text-teal-600 dark:text-cyan-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجوی بخش، شهر، جزیره (لاوان، لارک، کیش، قشم)، هتل، بوم‌گردی یا جاده..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جست‌وجو"
            className="rounded-xl p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
          {KIND_KEYS.map((key) => {
            const active = kindFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setKindFilter(key)}
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-cyan-500 dark:bg-cyan-500 dark:text-slate-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {SEARCH_KIND_LABELS_FA[key]}
              </button>
            );
          })}
        </div>

        {/* Results */}
        <div className="max-h-[58vh] overflow-y-auto p-3 space-y-1.5">
          {results.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              نتیجه‌ای برای «{query}» پیدا نشد. عبارت دیگری مانند بندر کنگ، ترنج، لاوان یا ترافیک را
              امتحان کنید.
            </div>
          ) : (
            results.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  onSelectResult(item);
                  onClose();
                }}
                className="flex items-center justify-between gap-3 rounded-2xl border border-transparent px-3 py-2.5 transition hover:border-slate-200 hover:bg-slate-50 cursor-pointer dark:hover:border-slate-700 dark:hover:bg-slate-800/80"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                    <KindIcon kind={item.kind} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </span>
                      <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {item.kindLabelFa}
                      </span>
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {item.subtitle}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {typeof item.lat === 'number' && typeof item.lon === 'number' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigateGps(item);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
                      title="مسیریابی مستقیم GPS"
                    >
                      <Navigation className="h-3 w-3" />
                      <span className="hidden sm:inline">مسیریابی</span>
                    </button>
                  )}
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <MapPin className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Hint */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
          <span>میانبر سریع: Ctrl + K</span>
          <span>برای خروج کلید Esc را بزنید</span>
        </div>
      </div>
    </div>
  );
}
