import { Download, ExternalLink, Loader2, Play, RotateCcw } from 'lucide-react';
import { computeDatasetMetrics, formatRecordsToCsv, isUnnamedRecord } from '../utils/geoRules.ts';
import type { EnrichmentLogEntry, GeoRecord, GeoTable } from '../types/geo.ts';

interface BatchEnrichViewProps {
  records: GeoRecord[];
  logs: EnrichmentLogEntry[];
  batchRunning: boolean;
  batchProgress: { current: number; total: number };
  isAuthenticated: boolean;
  onRunBatch: () => Promise<void>;
  onResetDemo: () => Promise<void>;
}

const TABLES: Array<{ id: GeoTable; label: string }> = [
  { id: 'pois', label: 'pois' },
  { id: 'markets', label: 'markets' },
  { id: 'schools', label: 'schools' },
];

export function BatchEnrichView({
  records,
  logs,
  batchRunning,
  batchProgress,
  isAuthenticated,
  onRunBatch,
  onResetDemo,
}: BatchEnrichViewProps) {
  const metrics = computeDatasetMetrics(records);
  const unnamedQueue = records.filter(
    (r) => (isUnnamedRecord(r.name) || r.status === 'unnamed') && r.lat !== 0 && r.lon !== 0
  );

  const handleExportCsv = () => {
    const csv = formatRecordsToCsv(records);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hormozgan_geo_enriched.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Batch Enrichment Pipeline (pois · markets · schools)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Filters records where name is null, empty, or &ldquo;بدون نام&rdquo; with non-zero coordinates and resolves them sequentially using Gemini Maps Grounding.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>

          {isAuthenticated && (
            <button
              type="button"
              onClick={onResetDemo}
              disabled={batchRunning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Seed Data
            </button>
          )}

          <button
            type="button"
            onClick={onRunBatch}
            disabled={batchRunning || unnamedQueue.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {batchRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                Enriching {batchProgress.current}/{batchProgress.total}...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Run Batch ({Math.min(unnamedQueue.length, 5)} Next Unnamed)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Table Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {TABLES.map((t) => {
          const stats = metrics.byTable[t.id];
          const pct = stats.total === 0 ? 0 : Math.round((stats.enriched / stats.total) * 100);
          return (
            <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-slate-800">
                  table: {t.label}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {pct}% named
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {stats.unnamed}
                  <span className="text-xs font-sans font-normal text-slate-500 ml-1.5">
                    pending
                  </span>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-600">
                  {stats.enriched} / {stats.total} total
                </div>
              </div>
              <div className="mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-700 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Two-Column Queue & Enrichment Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Unnamed Queue */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Pending Unnamed Queue
            </h3>
            <span className="text-xs font-mono tabular-nums text-amber-700 font-medium">
              {unnamedQueue.length} remaining
            </span>
          </div>

          {unnamedQueue.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              All records with valid coordinates now have names.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
              {unnamedQueue.map((item) => (
                <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900">
                      {item.tableName} · {item.sourceId}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span dir="auto">{item.city}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        current: <span dir="auto">{item.name}</span>
                      </span>
                    </div>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
                    {item.lat.toFixed(4)}, {item.lon.toFixed(4)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Enrichment History Log */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Enrichment Audit Trail
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {logs.length} updates
            </span>
          </div>

          {logs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Run single or batch enrichment to see resolved place updates here.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
              {logs.map((entry) => (
                <div key={entry.id} className="px-4 py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900" dir="auto">
                      {entry.resolvedName}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 shrink-0">
                      {entry.tableName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 truncate" dir="auto">
                    {entry.resolvedAddress}
                  </p>
                  {entry.mapsUri && (
                    <a
                      href={entry.mapsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:underline"
                    >
                      Verified Maps Source
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
