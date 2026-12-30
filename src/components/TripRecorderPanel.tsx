/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import {
  Disc,
  Download,
  FileSpreadsheet,
  Fuel,
  Gauge,
  History,
  MapPin,
  Square,
  Trash2,
} from 'lucide-react';
import {
  buildTripGpx,
  buildTripsCsv,
  formatTripDurationFa,
  type ActiveTripDraft,
  type RecordedTrip,
} from '../utils/tripRecorder.ts';
import { formatIsoToShamsi, toPersianDigits } from '../utils/shamsiCalendar.ts';

interface TripRecorderPanelProps {
  activeTrip: ActiveTripDraft | null;
  elapsedSec: number;
  fuelRate: number;
  onChangeFuelRate: (rate: number) => void;
  savedTrips: RecordedTrip[];
  onStartTrip: (titleFa: string) => void;
  onStopTrip: () => void;
  onDeleteTrip: (id: string) => void;
}

const FUEL_PRESETS = [6.5, 8.0, 10.0, 12.5];

function downloadBlobFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function TripRecorderPanel({
  activeTrip,
  elapsedSec,
  fuelRate,
  onChangeFuelRate,
  savedTrips,
  onStartTrip,
  onStopTrip,
  onDeleteTrip,
}: TripRecorderPanelProps) {
  const [tripTitle, setTripTitle] = useState('مسیر بندرعباس');

  const liveAvgKmh =
    activeTrip && activeTrip.movingDurationSec > 0
      ? Math.round((activeTrip.distanceKm / activeTrip.movingDurationSec) * 3600)
      : 0;
  const liveFuelL = activeTrip
    ? Number(((activeTrip.distanceKm * activeTrip.fuelConsumptionLPer100) / 100).toFixed(2))
    : 0;

  return (
    <section
      dir="rtl"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5 shadow-xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Disc
              className={`w-4 h-4 ${
                activeTrip ? 'text-rose-600 animate-pulse' : 'text-teal-600 dark:text-teal-400'
              }`}
            />
            ثبت سفر واقعی (Trip Recorder) و تاریخچه رانندگی
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            تنها نقاط واقعی GPS خودرو ثبت می‌شوند (حرکت شبیه‌سازی‌شده دمو ضبط نمی‌شود) و خروجی GPX و CSV در دسترس است.
          </p>
        </div>

        {savedTrips.length > 0 && (
          <button
            type="button"
            onClick={() =>
              downloadBlobFile(
                buildTripsCsv(savedTrips),
                'hormozgan-trips.csv',
                'text/csv;charset=utf-8;'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 text-xs font-bold shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            خروجی CSV همه سفرها
          </button>
        )}
      </div>

      {/* Start / Live Recording Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3">
        {!activeTrip ? (
          <div className="flex flex-col lg:flex-row lg:items-end gap-3">
            <div className="flex-1 space-y-1">
              <label
                htmlFor="trip-title-input"
                className="block text-[11px] font-bold text-slate-700 dark:text-slate-300"
              >
                نام سفر جدید
              </label>
              <input
                id="trip-title-input"
                type="text"
                value={tripTitle}
                onChange={(e) => setTripTitle(e.target.value)}
                placeholder="مثلاً: بندرعباس به بندرلنگه"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                مصرف سوخت (لیتر / ۱۰۰ کم)
              </span>
              <div className="flex items-center gap-1">
                {FUEL_PRESETS.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => onChangeFuelRate(rate)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold tabular-nums cursor-pointer ${
                      fuelRate === rate
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {toPersianDigits(rate)}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartTrip(tripTitle)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white px-4 py-2.5 text-xs font-bold shrink-0 cursor-pointer"
            >
              <Disc className="w-4 h-4" />
              شروع ضبط سفر واقعی
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-rose-700 dark:text-rose-300">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
                <span>در حال ضبط: {activeTrip.titleFa}</span>
              </div>
              <button
                type="button"
                onClick={onStopTrip}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                پایان و ذخیره سفر
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center tabular-nums">
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5">
                <div className="text-[10px] text-slate-500">زمان</div>
                <div className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                  {toPersianDigits(formatTripDurationFa(elapsedSec))}
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5">
                <div className="text-[10px] text-slate-500">مسافت واقعی</div>
                <div className="text-sm font-black text-teal-700 dark:text-teal-300 mt-0.5">
                  {toPersianDigits(activeTrip.distanceKm.toFixed(2))} کم
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5">
                <div className="text-[10px] text-slate-500">میانگین سرعت</div>
                <div className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                  {toPersianDigits(liveAvgKmh)} کم/س
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5">
                <div className="text-[10px] text-slate-500">بیشینه سرعت</div>
                <div className="text-sm font-black text-amber-700 dark:text-amber-300 mt-0.5">
                  {toPersianDigits(activeTrip.maxSpeedKmh)} کم/س
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5">
                <div className="text-[10px] text-slate-500">نقاط GPS / سوخت</div>
                <div className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                  {toPersianDigits(activeTrip.points.length)} · {toPersianDigits(liveFuelL)} ل
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* History List */}
      <div className="space-y-2.5">
        <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <History className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          تاریخچه سفرهای ثبت‌شده ({toPersianDigits(savedTrips.length)})
        </div>

        {savedTrips.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
            هنوز سفری ذخیره نشده است. برای ثبت مسافت و سرعت واقعی، «شروع ضبط سفر واقعی» را بزنید.
          </div>
        ) : (
          <div className="space-y-2 max-h-[320px] overflow-y-auto pl-1">
            {savedTrips.map((trip) => (
              <article
                key={trip.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span>{trip.titleFa}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formatIsoToShamsi(trip.startedAtIso).fullDateFa} · مدت: {toPersianDigits(formatTripDurationFa(trip.durationSec))} ·{' '}
                    {toPersianDigits(trip.pointCount)} نقطه GPS
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    <span>مسافت: {toPersianDigits(trip.distanceKm.toFixed(2))} کم</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Gauge className="w-3 h-3 text-teal-600" />
                      میانگین {toPersianDigits(trip.avgSpeedKmh)} / بیشینه {toPersianDigits(trip.maxSpeedKmh)} کم/س
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <Fuel className="w-3 h-3 text-amber-600" />
                      {toPersianDigits(trip.estimatedFuelLiters)} لیتر
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      downloadBlobFile(
                        buildTripGpx(trip),
                        `${trip.id}.gpx`,
                        'application/gpx+xml;charset=utf-8;'
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    GPX
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadBlobFile(
                        buildTripsCsv([trip]),
                        `${trip.id}.csv`,
                        'text/csv;charset=utf-8;'
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTrip(trip.id)}
                    aria-label="حذف سفر"
                    className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
