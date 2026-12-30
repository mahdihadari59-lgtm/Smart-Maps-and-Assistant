/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Network, Truck, RefreshCw } from 'lucide-react';
import type { BandarLengehCorridor } from '../data/bandarLengehTrafficPlan.ts';
import { BandarLengehTrafficPanel } from './BandarLengehTrafficPanel.tsx';
import { RoadTollsPanel } from './RoadTollsPanel.tsx';

interface RoadRow {
  id: string;
  name: string;
  city: string;
  type: string;
  lanes: number;
  oneWay: boolean;
  speedLimit: number;
  lengthKm: number;
  heavyAllowed: boolean;
  source: 'sqlite' | 'baseline';
}

const PROVINCIAL_BASELINE: RoadRow[] = [
  { id: 'RD-101', name: 'بلوار امام خمینی (بندرعباس)', city: 'بندرعباس', type: 'شریان اصلی', lanes: 4, oneWay: false, speedLimit: 60, lengthKm: 12.4, heavyAllowed: false, source: 'baseline' },
  { id: 'RD-102', name: 'بلوار ساحلی غدیر', city: 'بندرعباس', type: 'ساحلی', lanes: 6, oneWay: false, speedLimit: 50, lengthKm: 18.2, heavyAllowed: false, source: 'baseline' },
  { id: 'RD-103', name: 'محور ترانزیتی بندرعباس - میناب', city: 'بندرعباس / میناب', type: 'برون‌شهری', lanes: 2, oneWay: false, speedLimit: 90, lengthKm: 85.0, heavyAllowed: true, source: 'baseline' },
  { id: 'RD-104', name: 'خیابان حافظ (بافت قدیم بندرعباس)', city: 'بندرعباس', type: 'محلی', lanes: 2, oneWay: true, speedLimit: 30, lengthKm: 3.1, heavyAllowed: false, source: 'baseline' },
  { id: 'RD-105', name: 'کمربندی جدید قشم', city: 'قشم', type: 'کمربندی', lanes: 4, oneWay: false, speedLimit: 80, lengthKm: 24.5, heavyAllowed: true, source: 'baseline' },
];

export function RoadsView() {
  const [sqliteRoads, setSqliteRoads] = useState<RoadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [mapCity, setMapCity] = useState<'bandar-abbas' | 'bandar-lengeh'>('bandar-abbas');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [lengehRes, abbasRes] = await Promise.all([
          fetch('/api/traffic/bandar-lengeh'),
          fetch('/api/traffic/bandar-abbas'),
        ]);
        const next: RoadRow[] = [];
        if (abbasRes.ok) {
          const json = (await abbasRes.json()) as { corridors?: BandarLengehCorridor[] };
          if (Array.isArray(json.corridors)) {
            next.push(
              ...json.corridors.map((c) => ({
                id: c.code,
                name: c.nameFa,
                city: 'بندرعباس',
                type: c.zoneLabelFa,
                lanes: c.lanes,
                oneWay: c.oneWay,
                speedLimit: c.speedLimitKmh,
                lengthKm: c.lengthKm,
                heavyAllowed: c.heavyVehicleAllowed,
                source: 'sqlite' as const,
              }))
            );
          }
        }
        if (lengehRes.ok) {
          const json = (await lengehRes.json()) as { corridors?: BandarLengehCorridor[] };
          if (Array.isArray(json.corridors)) {
            next.push(
              ...json.corridors.map((c) => ({
                id: c.code,
                name: c.nameFa,
                city: 'بندر لنگه',
                type: c.zoneLabelFa,
                lanes: c.lanes,
                oneWay: c.oneWay,
                speedLimit: c.speedLimitKmh,
                lengthKm: c.lengthKm,
                heavyAllowed: c.heavyVehicleAllowed,
                source: 'sqlite' as const,
              }))
            );
          }
        }
        if (active) setSqliteRoads(next);
      } catch {
        // Keep baseline provincial corridors visible
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const allRoads = [...sqliteRoads, ...PROVINCIAL_BASELINE];

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 mb-2">
            <Network className="w-3.5 h-3.5 text-indigo-600" />
            شبکه خیابان‌ها و معابر (Urban Road Network Graph)
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            مدیریت گراف فضایی معابر، تقاطع‌ها و محورهای ترافیکی بندرلنگه
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            فهرست یکپارچه پیوندهای جاده‌ای استان هرمزگان هماهنگ‌شده با جدول محورهای بندرلنگه در SQLite.
          </p>
        </div>
        <div className="text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-2 rounded-xl tabular-nums shrink-0 flex items-center gap-1.5">
          {loading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
          {allRoads.length.toLocaleString('fa-IR')} محور فعال
        </div>
      </div>

      {/* Roads Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 font-bold text-xs text-slate-900 flex items-center justify-between">
          <span>مجموعه معابر و شریان‌های اصلی (هماهنگ با SQLite بندرعباس و بندرلنگه)</span>
          <span className="text-xs font-semibold text-indigo-700 tabular-nums">
            {sqliteRoads.length.toLocaleString('fa-IR')} محور از SQLite
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">شناسه و نام معبر</th>
                <th className="px-5 py-3">شهر / محدوده</th>
                <th className="px-5 py-3">نوع معبر</th>
                <th className="px-5 py-3">جهت و خطوط</th>
                <th className="px-5 py-3">ناوگان سنگین</th>
                <th className="px-5 py-3">سرعت مجاز</th>
                <th className="px-5 py-3">طول (km)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {allRoads.map((road) => (
                <tr key={road.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3.5 font-bold text-slate-900">
                    <div className="flex items-center gap-2">
                      <span>{road.name}</span>
                      {road.source === 'sqlite' && (
                        <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
                          SQLite
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">{road.id}</div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700 font-semibold">{road.city}</td>
                  <td className="px-5 py-3.5">
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-800 rounded-md font-semibold">
                      {road.type}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        road.oneWay ? 'bg-amber-100 text-amber-800' : 'bg-teal-50 text-teal-800'
                      }`}
                    >
                      {road.oneWay ? 'یک‌طرفه' : `دو‌طرفه (${road.lanes.toLocaleString('fa-IR')} خط)`}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                        road.heavyAllowed ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      <Truck className="w-3.5 h-3.5" />
                      {road.heavyAllowed ? 'مجاز' : 'محدود در اوج'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono tabular-nums">{road.speedLimit} km/h</td>
                  <td className="px-5 py-3.5 font-mono tabular-nums">{road.lengthKm} km</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Electronic Road Tolls & Tariff Module */}
      <RoadTollsPanel />

      {/* Compact Bandar Abbas / Bandar Lengeh Map Layer */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMapCity('bandar-abbas')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              mapCity === 'bandar-abbas'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            لایه ترافیکی شهرستان بندرعباس
          </button>
          <button
            type="button"
            onClick={() => setMapCity('bandar-lengeh')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              mapCity === 'bandar-lengeh'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            لایه ترافیکی شهرستان بندرلنگه
          </button>
        </div>
        <BandarLengehTrafficPanel compact city={mapCity} />
      </div>
    </div>
  );
}
