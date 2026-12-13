/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { CloudSun, Wind, Droplets, Compass, Calendar, Sun, CloudRain } from 'lucide-react';
import { HORMOZGAN_ANCHORS } from '../data/hormozganSeed';

export function WeatherForecastView() {
  const [selectedAnchorId, setSelectedAnchorId] = useState(HORMOZGAN_ANCHORS[0].id);

  const anchor = HORMOZGAN_ANCHORS.find((a) => a.id === selectedAnchorId) ?? HORMOZGAN_ANCHORS[0];

  const currentWeather = {
    temp: '۳۳°C',
    condition: 'آفتابی همراه با رطوبت ساحلی',
    humidity: '۶۸٪',
    windSpeed: '۱۹ کیلومتر بر ساعت',
    windDirection: 'شمال‌شرقی (مناسب برای تردد شناورها)',
    uvIndex: '۷ (زیاد)',
    pressure: '۱۰۱۱ hPa',
  };

  const weeklyForecast = [
    { day: 'شنبه', tempMax: '۳۴°C', tempMin: '۲۶°C', condition: 'آفتابی', wind: '۱۶ km/h' },
    { day: 'یکشنبه', tempMax: '۳۳°C', tempMin: '۲۵°C', condition: 'نیمه‌ابری', wind: '۲۲ km/h' },
    { day: 'دوشنبه', tempMax: '۳۲°C', tempMin: '۲۴°C', condition: 'صاف', wind: '۱۸ km/h' },
    { day: 'سه‌شنبه', tempMax: '۳۵°C', tempMin: '۲۷°C', condition: 'آفتابی', wind: '۱۴ km/h' },
    { day: 'چهارشنبه', tempMax: '۳۴°C', tempMin: '۲۶°C', condition: 'باد ملایم', wind: '۲۵ km/h' },
    { day: 'پنج‌شنبه', tempMax: '۳۲°C', tempMin: '۲۵°C', condition: 'کمی ابری', wind: '۱۹ km/h' },
    { day: 'جمعه', tempMax: '۳۳°C', tempMin: '۲۶°C', condition: 'آفتابی', wind: '۱۵ km/h' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-800 mb-2">
            <CloudSun className="w-3.5 h-3.5 text-sky-600" />
            هواشناسی و شرایط جوی خلیج فارس (Real-Time Weather & Forecast)
          </div>
          <h2 className="text-xl font-bold text-slate-900">وضعیت لحظه‌ای آب‌وهوا و پیش‌بینی ۷ روزه استان هرمزگان</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            اطلاعات تخصصی باد، رطوبت، وضعیت دریایی و پیش‌بینی هفتگی برای مسافران، دریانوردان و رانندگان.
          </p>
        </div>

        {/* City Selector */}
        <select
          value={selectedAnchorId}
          onChange={(e) => setSelectedAnchorId(e.target.value)}
          className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
        >
          {HORMOZGAN_ANCHORS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nameFa} ({a.nameEn})
            </option>
          ))}
        </select>
      </div>

      {/* Real-time Weather Card */}
      <div className="bg-gradient-to-l from-sky-950 via-teal-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-sky-300 font-medium">منطقه پایش: {anchor.nameFa} ({anchor.nameEn})</div>
            <div className="text-4xl sm:text-5xl font-extrabold font-mono mt-2">{currentWeather.temp}</div>
            <div className="text-xs sm:text-sm text-slate-200 mt-1">{currentWeather.condition}</div>
          </div>
          <div className="w-20 h-20 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center">
            <CloudSun className="w-10 h-10 text-sky-300" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="bg-white/10 border border-white/10 rounded-2xl p-4 space-y-1">
            <div className="text-[11px] text-slate-300 flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-sky-400" />
              رطوبت نسبی هوا
            </div>
            <div className="text-lg font-bold font-mono">{currentWeather.humidity}</div>
          </div>

          <div className="bg-white/10 border border-white/10 rounded-2xl p-4 space-y-1">
            <div className="text-[11px] text-slate-300 flex items-center gap-1">
              <Wind className="w-3.5 h-3.5 text-sky-400" />
              سرعت و جهت باد
            </div>
            <div className="text-sm font-bold font-mono truncate">{currentWeather.windSpeed}</div>
          </div>

          <div className="bg-white/10 border border-white/10 rounded-2xl p-4 space-y-1">
            <div className="text-[11px] text-slate-300 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-sky-400" />
              وضعیت دریایی
            </div>
            <div className="text-xs font-semibold truncate">{currentWeather.windDirection}</div>
          </div>

          <div className="bg-white/10 border border-white/10 rounded-2xl p-4 space-y-1">
            <div className="text-[11px] text-slate-300 flex items-center gap-1">
              <Sun className="w-3.5 h-3.5 text-sky-400" />
              شاخص پرتو فرابنفش
            </div>
            <div className="text-sm font-bold font-mono">{currentWeather.uvIndex}</div>
          </div>
        </div>
      </div>

      {/* Weekly Forecast */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-sky-600" />
          پیش‌بینی ۷ روزه شرایط جوی و باد {anchor.nameFa}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {weeklyForecast.map((f, i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-2xl p-4 text-center space-y-3 shadow-xs">
              <div className="text-xs font-bold text-slate-900">{f.day}</div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center mx-auto">
                <Sun className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="text-sm font-bold font-mono text-slate-900">{f.tempMax} <span className="text-xs font-normal text-slate-400">/ {f.tempMin}</span></div>
                <div className="text-[11px] text-slate-600">{f.condition}</div>
                <div className="text-[10px] font-mono text-sky-700 bg-sky-50 py-0.5 rounded">باد: {f.wind}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
