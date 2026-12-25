/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import {
  Anchor,
  Calendar,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Compass,
  Droplets,
  RefreshCw,
  ShieldAlert,
  Sun,
  Waves,
  Wind,
} from 'lucide-react';
import { HORMOZGAN_ANCHORS } from '../data/hormozganSeed.ts';
import {
  formatIsoToShamsi,
  formatShamsiFullDate,
  toPersianDigits,
} from '../utils/shamsiCalendar.ts';
import {
  fetchLiveWeather,
  severityLabelFa,
  type LiveWeatherCurrent,
  type LiveWeatherResponse,
} from '../utils/weatherClient.ts';

function WeatherGlyph({
  iconKey,
  className = 'w-5 h-5',
}: {
  iconKey: LiveWeatherCurrent['iconKey'];
  className?: string;
}) {
  if (iconKey === 'sun') return <Sun className={className} />;
  if (iconKey === 'cloud') return <Cloud className={className} />;
  if (iconKey === 'fog') return <CloudFog className={className} />;
  if (iconKey === 'rain') return <CloudRain className={className} />;
  if (iconKey === 'storm') return <CloudLightning className={className} />;
  if (iconKey === 'wind') return <Wind className={className} />;
  return <CloudSun className={className} />;
}

export function WeatherForecastView() {
  const [selectedAnchorId, setSelectedAnchorId] = useState(HORMOZGAN_ANCHORS[0].id);
  const [weather, setWeather] = useState<LiveWeatherResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const anchor =
    HORMOZGAN_ANCHORS.find((a) => a.id === selectedAnchorId) ?? HORMOZGAN_ANCHORS[0];

  const loadForecast = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLiveWeather(anchor.lat, anchor.lon, anchor.nameFa);
      setWeather(data);
    } catch {
      setError('دریافت اطلاعات جوی انجام نشد. اتصال شبکه را بررسی کنید.');
    } finally {
      setLoading(false);
    }
  }, [anchor.lat, anchor.lon, anchor.nameFa]);

  useEffect(() => {
    void loadForecast();
  }, [loadForecast]);

  const todayShamsi = formatShamsiFullDate(new Date());

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-sky-800 flex items-center gap-1.5">
            <CloudSun className="w-4 h-4 text-sky-600" />
            <span>هواشناسی زنده و دریایی هرمزگان</span>
            <span className="text-slate-300">·</span>
            <span>{todayShamsi}</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            وضعیت جوی فعلی و پیش‌بینی ۷ روزه مطابق تقویم هجری شمسی ایران
          </h2>
          <p className="text-xs text-slate-600">
            پایش دما، رطوبت، باد، فشار هوا و هشدارهای دریایی برای بنادر، جزایر و محورهای ساحلی استان.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
          <select
            value={selectedAnchorId}
            onChange={(e) => setSelectedAnchorId(e.target.value)}
            className="flex-1 md:flex-none px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          >
            {HORMOZGAN_ANCHORS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nameFa} ({a.nameEn})
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadForecast()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            بروزرسانی
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3"
        >
          {error}
        </div>
      )}

      {loading && !weather && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          در حال دریافت وضعیت آب‌وهوایی {anchor.nameFa}...
        </div>
      )}

      {weather && (
        <>
          {/* Current Weather Card */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-5 border border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-sky-300">
                  {anchor.nameFa} · {todayShamsi} ·{' '}
                  {weather.source === 'live' ? 'داده زنده جوی' : 'داده جایگزین آفلاین'}
                </div>
                <div className="text-4xl sm:text-5xl font-bold tabular-nums mt-2">
                  {toPersianDigits(weather.current.temperatureC)}°C
                </div>
                <div className="text-sm text-slate-200 mt-1">
                  {weather.current.conditionFa} · احساس دما:{' '}
                  <span className="tabular-nums">
                    {toPersianDigits(weather.current.apparentTemperatureC)}°C
                  </span>
                </div>
              </div>

              <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                <WeatherGlyph iconKey={weather.current.iconKey} className="w-9 h-9 text-sky-300" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 space-y-1">
                <div className="text-[11px] text-slate-300 flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-sky-400" />
                  رطوبت نسبی
                </div>
                <div className="text-lg font-bold tabular-nums">
                  {toPersianDigits(weather.current.humidityPercent)}٪
                </div>
              </div>

              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 space-y-1">
                <div className="text-[11px] text-slate-300 flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-teal-400" />
                  سرعت باد
                </div>
                <div className="text-base font-bold tabular-nums">
                  {toPersianDigits(weather.current.windSpeedKmh)} کم/س
                </div>
              </div>

              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 space-y-1">
                <div className="text-[11px] text-slate-300 flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-sky-400" />
                  جهت باد
                </div>
                <div className="text-sm font-bold">{weather.current.windDirectionFa}</div>
              </div>

              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 space-y-1">
                <div className="text-[11px] text-slate-300">فشار سطح دریا</div>
                <div className="text-base font-bold tabular-nums">
                  {toPersianDigits(weather.current.pressureHpa)} hPa
                </div>
              </div>
            </div>
          </div>

          {/* Marine Advisory Banner */}
          <div
            className={`rounded-2xl border p-5 space-y-3 ${
              weather.marineAdvisory.level === 'warning'
                ? 'bg-rose-50 border-rose-200 text-rose-950'
                : weather.marineAdvisory.level === 'caution'
                  ? 'bg-amber-50 border-amber-200 text-amber-950'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <ShieldAlert className="w-4 h-4" />
                <span>{weather.marineAdvisory.labelFa} ({anchor.nameFa})</span>
              </div>
              <span className="text-xs font-semibold">
                سطح: {severityLabelFa(weather.marineAdvisory.level)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Waves className="w-4 h-4 shrink-0" />
                <span>برآورد ارتفاع امواج: </span>
                <strong className="tabular-nums">{weather.marineAdvisory.waveEstimateM}</strong>
              </div>
              <div className="flex items-center gap-2">
                <Anchor className="w-4 h-4 shrink-0" />
                <span>{weather.marineAdvisory.adviceFa}</span>
              </div>
            </div>
          </div>

          {/* 7-Day Jalali (Shamsi) Forecast */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-600" />
              پیش‌بینی ۷ روزه {anchor.nameFa} (تاریخ هجری شمسی ایران)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              {weather.daily.map((day, i) => {
                const shamsi = formatIsoToShamsi(day.dateIso);
                return (
                  <div
                    key={day.dateIso}
                    className={`rounded-2xl border p-4 text-center space-y-2.5 ${
                      i === 0 ? 'bg-sky-50/70 border-sky-200' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {i === 0 ? 'امروز' : shamsi.weekdayFa}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{shamsi.shortDateFa}</div>
                    </div>

                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-sky-700 flex items-center justify-center mx-auto">
                      <WeatherGlyph iconKey={day.iconKey} className="w-5 h-5" />
                    </div>

                    <div className="space-y-1">
                      <div className="text-sm font-bold tabular-nums text-slate-900">
                        {toPersianDigits(day.tempMaxC)}°{' '}
                        <span className="text-xs font-normal text-slate-400">
                          / {toPersianDigits(day.tempMinC)}°
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600">{day.conditionFa}</div>
                      <div className="text-[10px] text-slate-500 tabular-nums">
                        باد {toPersianDigits(day.windMaxKmh)} کم/س · بارش {toPersianDigits(day.precipitationProb)}٪
                      </div>
                      <div
                        className={`text-[10px] font-bold ${
                          day.severity === 'warning'
                            ? 'text-rose-700'
                            : day.severity === 'caution'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {severityLabelFa(day.severity)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
