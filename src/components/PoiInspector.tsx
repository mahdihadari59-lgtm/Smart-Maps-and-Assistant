/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { isUnnamedRecord } from '../utils/geoRules.ts';
import type { GeoRecord } from '../types/geo.ts';

interface PoiInspectorProps {
  record: GeoRecord | null;
  enrichingId: number | null;
  savingId: number | null;
  errorMessage: string | null;
  isAuthenticated: boolean;
  onEnrichRecord: (record: GeoRecord) => Promise<void>;
  onSaveManual: (
    recordId: number,
    updates: { name: string; address: string; description: string; city: string }
  ) => Promise<void>;
  onDeleteRecord: (recordId: number) => Promise<void>;
}

export function PoiInspector({
  record,
  enrichingId,
  savingId,
  errorMessage,
  isAuthenticated,
  onEnrichRecord,
  onSaveManual,
  onDeleteRecord,
}: PoiInspectorProps) {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('');
  const [isEntering, setIsEntering] = useState(false);

  useEffect(() => {
    if (record) {
      setName(record.name);
      setAddress(record.address);
      setDescription(record.description);
      setCity(record.city);
      setIsEntering(true);
      const timer = setTimeout(() => setIsEntering(false), 300);
      return () => clearTimeout(timer);
    }
  }, [record]);

  if (!record) {
    return (
      <aside
        aria-label="POI Record Inspector"
        className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center text-center min-h-[380px] transition-all duration-300 ease-out opacity-100 hover:scale-[1.01]"
      >
        <MapPin className="w-8 h-8 text-slate-300 mb-3 animate-pulse" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-slate-900">Select a coordinate record</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-[260px]">
          Click any marker on the Hormozgan map or any row in the table to inspect coordinates or enrich missing Persian metadata.
        </p>
      </aside>
    );
  }

  const unnamed = isUnnamedRecord(record.name) || record.status === 'unnamed';
  const isEnriching = enrichingId === record.id;
  const isSaving = savingId === record.id;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSaveManual(record.id, { name, address, description, city });
  };

  return (
    <aside
      aria-label="POI Record Inspector"
      className={`bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4 shadow-xs hover:shadow-lg transition-all duration-300 ease-out transform hover:scale-[1.01] ${
        isEntering ? 'opacity-0 translate-y-2 scale-95' : 'opacity-100 translate-y-0 scale-100'
      }`}
    >
      {/* Header Summary */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <span>{record.sourceId}</span>
            <span aria-hidden="true">·</span>
            <span>{record.tableName}</span>
            <span aria-hidden="true">·</span>
            {unnamed ? (
              <span className="inline-flex items-center gap-1 text-amber-700 font-sans font-medium">
                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Unnamed
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-sans font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Enriched
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-slate-900 mt-1 truncate text-left">
            {record.name}
          </h3>
          <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
            {record.lat.toFixed(6)}, {record.lon.toFixed(6)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onDeleteRecord(record.id)}
          aria-label={`Delete record ${record.sourceId}`}
          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Action: Gemini Maps Grounding Reverse Geocode */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-900">
              Maps Grounding Reverse Geocode
            </div>
            <div className="text-[11px] text-slate-500">
              Resolves Persian place name &amp; address via Gemini 4 Hydrogen
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onEnrichRecord(record)}
          disabled={isEnriching}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
        >
          {isEnriching ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              Resolving via Maps Grounding...
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Enrich with Maps Grounding
            </>
          )}
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
        >
          {errorMessage}
        </div>
      )}

      {/* Editable Metadata Form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="inspector-name" className="block text-xs font-medium text-slate-700 mb-1">
            Place Name (Persian / English)
          </label>
          <input
            id="inspector-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            dir="auto"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-all"
          />
        </div>

        <div>
          <label htmlFor="inspector-city" className="block text-xs font-medium text-slate-700 mb-1">
            City / Island
          </label>
          <input
            id="inspector-city"
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            dir="auto"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-all"
          />
        </div>

        <div>
          <label htmlFor="inspector-address" className="block text-xs font-medium text-slate-700 mb-1">
            Formatted Address
          </label>
          <input
            id="inspector-address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            dir="auto"
            placeholder="Pending reverse geocoding..."
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-all"
          />
        </div>

        <div>
          <label htmlFor="inspector-desc" className="block text-xs font-medium text-slate-700 mb-1">
            Description
          </label>
          <textarea
            id="inspector-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            dir="auto"
            placeholder="تکمیل شده از گوگل مپ..."
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 resize-none transition-all"
          />
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-slate-500">
            {isAuthenticated ? 'Synced to your account' : 'Session preview · Sign in to persist'}
          </span>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Save Changes
          </button>
        </div>
      </form>

      {/* Google Maps Grounding Sources (Mandatory clickable links when present) */}
      {(record.mapsUri || (record.groundingSources && record.groundingSources.length > 0)) && (
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="text-xs font-semibold text-slate-700">Google Maps Grounding Sources</div>
          <div className="space-y-1.5">
            {record.groundingSources && record.groundingSources.length > 0 ? (
              record.groundingSources.map((src, idx) => (
                <a
                  key={`${src.uri}-${idx}`}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs text-teal-700 hover:text-teal-800 hover:underline truncate"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{src.title}</span>
                </a>
              ))
            ) : (
              <a
                href={record.mapsUri}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs text-teal-700 hover:text-teal-800 hover:underline truncate"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">View on Google Maps</span>
              </a>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
