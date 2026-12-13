import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { validateCoordinates } from '../utils/geoRules.ts';
import type { GeoTable } from '../types/geo.ts';

interface AddPoiModalProps {
  open: boolean;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    tableName: GeoTable;
    lat: number;
    lon: number;
    city: string;
    name: string;
  }) => Promise<void>;
}

export function AddPoiModal({
  open,
  submitting,
  onClose,
  onSubmit,
}: AddPoiModalProps) {
  const [tableName, setTableName] = useState<GeoTable>('pois');
  const [latStr, setLatStr] = useState('27.1845');
  const [lonStr, setLonStr] = useState('56.2710');
  const [city, setCity] = useState('بندرعباس');
  const [name, setName] = useState('بدون نام');
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const lat = Number(latStr);
    const lon = Number(lonStr);
    const check = validateCoordinates(lat, lon);
    if (!check.valid) {
      setValidationError(check.error || 'Invalid coordinates.');
      return;
    }
    setValidationError(null);
    await onSubmit({
      tableName,
      lat,
      lon,
      city: city.trim() || 'بندرعباس',
      name: name.trim() || 'بدون نام',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-poi-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="add-poi-title" className="text-sm font-bold text-slate-900">
            Add Geospatial Coordinate Record
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label htmlFor="add-table" className="block text-xs font-medium text-slate-700 mb-1">
              Target Table
            </label>
            <select
              id="add-table"
              value={tableName}
              onChange={(e) => setTableName(e.target.value as GeoTable)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900"
            >
              <option value="pois">pois (Points of Interest)</option>
              <option value="markets">markets (Bazaars &amp; Markets)</option>
              <option value="schools">schools (Schools &amp; Campuses)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="add-lat" className="block text-xs font-medium text-slate-700 mb-1">
                Latitude (lat)
              </label>
              <input
                id="add-lat"
                type="number"
                step="any"
                required
                value={latStr}
                onChange={(e) => setLatStr(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="add-lon" className="block text-xs font-medium text-slate-700 mb-1">
                Longitude (lon)
              </label>
              <input
                id="add-lon"
                type="number"
                step="any"
                required
                value={lonStr}
                onChange={(e) => setLonStr(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="add-city" className="block text-xs font-medium text-slate-700 mb-1">
                City / Island
              </label>
              <input
                id="add-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                dir="auto"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="add-name" className="block text-xs font-medium text-slate-700 mb-1">
                Initial Name
              </label>
              <input
                id="add-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                dir="auto"
                placeholder="بدون نام"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900"
              />
            </div>
          </div>

          {validationError && (
            <div
              role="alert"
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
            >
              {validationError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg cursor-pointer"
            >
              {submitting ? 'Adding...' : 'Add Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
