import { useState, type FormEvent } from 'react';
import { Compass, ExternalLink, Loader2, Send } from 'lucide-react';
import { HORMOZGAN_ANCHORS } from '../data/hormozganSeed.ts';
import type { GeoRagResponse, GeoRecord } from '../types/geo.ts';

interface GeoRagViewProps {
  records: GeoRecord[];
}

const SAMPLE_PROMPTS = [
  'نزدیک‌ترین بازارهای سنتی و مراکز خرید به این مختصات کدام‌ها هستند؟',
  'مدارس و مراکز آموزشی مهم اطراف این موقعیت در هرمزگان را معرفی کن',
  'What landmarks, ports, and traditional markets are near this location?',
];

export function GeoRagView({ records }: GeoRagViewProps) {
  const [anchorId, setAnchorId] = useState(HORMOZGAN_ANCHORS[0].id);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeoRagResponse | null>(null);

  const selectedAnchor =
    HORMOZGAN_ANCHORS.find((a) => a.id === anchorId) ?? HORMOZGAN_ANCHORS[0];

  const runQuery = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/local-knowledge/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed,
          lat: selectedAnchor.lat,
          lon: selectedAnchor.lon,
          context_records: records.slice(0, 100),
          limit: 5,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || data.error || 'Failed to execute local knowledge query');
      }
      setResult(data as GeoRagResponse);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to complete Geo-RAG query.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await runQuery(query);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Anchor Coordinate & Query Form */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            دانش‌یار آفلاین هرمزگان
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            بازیابی شواهد از گراف دانش محلی؛ بدون نیاز به اینترنت یا مدل زبانی مولد.
          </p>
        </div>

        <div>
          <label htmlFor="rag-anchor-select" className="block text-xs font-medium text-slate-700 mb-1.5">
            موقعیت مرجع
          </label>
          <select
            id="rag-anchor-select"
            value={anchorId}
            onChange={(e) => setAnchorId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
          >
            {HORMOZGAN_ANCHORS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nameFa} ({a.lat.toFixed(4)}, {a.lon.toFixed(4)})
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="rag-query-input" className="block text-xs font-medium text-slate-700 mb-1.5">
              پرسش مکانی (فارسی یا انگلیسی)
            </label>
            <textarea
              id="rag-query-input"
              rows={3}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              dir="auto"
              placeholder="درباره مکان‌ها، بازارها، مدارس یا موقعیت‌های هرمزگان بپرسید..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>

          <button
            type="submit"
            disabled={loading || query.trim().length === 0}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                جست‌وجو در دانش محلی...
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                پرسش از دانش محلی
              </>
            )}
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 space-y-2">
          <div className="text-xs font-medium text-slate-600">پرسش‌های پیشنهادی</div>
          <div className="space-y-1.5">
            {SAMPLE_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQuery(sample);
                  runQuery(sample);
                }}
                dir="auto"
                className="w-full text-left px-3 py-2 text-xs text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* پاسخ بازیابی‌شده و شواهد محلی */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 min-h-[420px] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Compass className="w-4 h-4 text-teal-700" aria-hidden="true" />
            <span>
              {selectedAnchor.nameFa} ({selectedAnchor.lat.toFixed(4)}, {selectedAnchor.lon.toFixed(4)})
            </span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5"
          >
            {error}
          </div>
        )}

        {!result && !loading && !error && (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
            <p className="text-sm font-medium text-slate-700">
              آمادهٔ جست‌وجوی آفلاین
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              پرسش به‌صورت محلی در اسناد و داده‌های مکانی جست‌وجو می‌شود؛ پاسخ فقط شواهد بازیابی‌شده را بازگو می‌کند.
            </p>
          </div>
        )}

        {loading && (
          <div className="flex-1 flex flex-col items-center justify-center py-12 text-slate-500 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-teal-700" aria-hidden="true" />
            <span className="text-xs">در حال بازیابی از گراف دانش محلی...</span>
          </div>
        )}

        {result && !loading && (
          <div className="mt-4 space-y-5">
            <div className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              پاسخ آفلاین و استخراجی · {result.retrievedCount ?? result.evidence?.length ?? 0} شاهد بازیابی‌شده
            </div>
            <div
              className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap"
              dir="auto"
            >
              {result.answer}
            </div>

            {result.evidence && result.evidence.length > 0 && (
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-700">
                  اسناد و رکوردهای محلی ({result.evidence.length})
                </h3>
                <div className="space-y-2">
                  {result.evidence.map((item) => (
                    <article
                      key={item.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-800">
                        <span dir="auto">{item.title}</span>
                        <span className="shrink-0 text-[10px] text-slate-500">
                          {item.city || item.category}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600" dir="auto">
                        {item.content}
                      </p>
                      {item.sourceId && (
                        <p className="mt-1 text-[10px] text-slate-400" dir="auto">
                          شناسه رکورد: {item.sourceId}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )}

            {result.groundingSources.length > 0 && (
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-700">
                  Verified Google Maps Sources ({result.groundingSources.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {result.groundingSources.map((src, idx) => (
                    <a
                      key={`${src.uri}-${idx}`}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 rounded-lg border border-slate-200 hover:border-teal-700/50 hover:bg-teal-50/40 transition-colors flex flex-col justify-between gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-teal-800">
                        <span className="truncate" dir="auto">{src.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </div>
                      {src.snippet && (
                        <p className="text-[11px] text-slate-600 line-clamp-2" dir="auto">
                          {src.snippet}
                        </p>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
