import { AlertCircle, CheckCircle2, Download, Plus, Search } from 'lucide-react';
import { formatRecordsToCsv, isUnnamedRecord } from '../utils/geoRules.ts';
import type { GeoRecord, GeoTable } from '../types/geo.ts';

export type TableFilter = 'all' | GeoTable;
export type StatusFilter = 'all' | 'unnamed' | 'enriched';

interface PoiTableProps {
  records: GeoRecord[];
  selectedId: number | null;
  searchQuery: string;
  tableFilter: TableFilter;
  statusFilter: StatusFilter;
  onSearchChange: (q: string) => void;
  onTableFilterChange: (t: TableFilter) => void;
  onStatusFilterChange: (s: StatusFilter) => void;
  onSelectRecord: (record: GeoRecord) => void;
  onOpenAddModal: () => void;
}

export function PoiTable({
  records,
  selectedId,
  searchQuery,
  tableFilter,
  statusFilter,
  onSearchChange,
  onTableFilterChange,
  onStatusFilterChange,
  onSelectRecord,
  onOpenAddModal,
}: PoiTableProps) {
  const handleDownloadCsv = () => {
    if (records.length === 0) return;
    const csvContent = '\uFEFF' + formatRecordsToCsv(records);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hormozgan_filtered_${tableFilter}_${statusFilter}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Geospatial Records Table"
      className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
    >
      {/* Filter & Search Toolbar */}
      <div className="p-4 border-b border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <label htmlFor="poi-search-input" className="sr-only">
              Search by name, city, address, or ID
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="poi-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name, city, or source ID..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={records.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
              Download CSV
            </button>

            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Coordinate
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Table Segmented Control */}
          <div
            role="group"
            aria-label="Filter by source table"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {(
              [
                { id: 'all', label: 'All Tables' },
                { id: 'pois', label: 'POIs' },
                { id: 'markets', label: 'Markets' },
                { id: 'schools', label: 'Schools' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTableFilterChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tableFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Status Segmented Control */}
          <div
            role="group"
            aria-label="Filter by enrichment status"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {(
              [
                { id: 'all', label: 'All Status' },
                { id: 'unnamed', label: 'Unnamed Only' },
                { id: 'enriched', label: 'Enriched' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onStatusFilterChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Data Grid */}
      {records.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-medium text-slate-700">No matching geospatial records</p>
          <p className="text-xs text-slate-500 mt-1">
            Adjust your table or status filters, or add a new coordinate record.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
              <tr className="text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 px-4">Record / Name</th>
                <th className="py-2.5 px-3">Table</th>
                <th className="py-2.5 px-3">City</th>
                <th className="py-2.5 px-3 text-right">Coordinates</th>
                <th className="py-2.5 px-4 text-right">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {records.map((rec) => {
                const unnamed = isUnnamedRecord(rec.name) || rec.status === 'unnamed';
                const isSelected = rec.id === selectedId;
                return (
                  <tr
                    key={rec.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectRecord(rec)}
                        className="text-left w-full focus:outline-none cursor-pointer group"
                      >
                        <div
                          className={`font-medium truncate max-w-[230px] group-hover:text-teal-700 ${
                            unnamed ? 'text-amber-700' : 'text-slate-900'
                          }`}
                          dir="auto"
                        >
                          {rec.name}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-400">
                          {rec.sourceId}
                        </div>
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-xs font-mono text-slate-600 whitespace-nowrap">
                      {rec.tableName}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap" dir="auto">
                      {rec.city}
                    </td>
                    <td className="py-2.5 px-3 text-xs font-mono tabular-nums text-slate-600 text-right whitespace-nowrap">
                      {rec.lat.toFixed(4)}, {rec.lon.toFixed(4)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      {unnamed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Unnamed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Named
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
