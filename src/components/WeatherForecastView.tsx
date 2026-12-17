/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { CloudSun, Wind, Droplets, Compass, Calendar, Sun, AlertTriangle, Waves, ShieldAlert, Anchor } from 'lucide-react';
import { HORMOZGAN_ANCHORS } from '../data/hormozganSeed';

export function WeatherForecastView() {
  const [selectedAnchorId, setSelectedAnchorId] = useState(HORMOZGAN_ANCHORS[0].id);

  const anchor = HORMOZGAN_ANCHORS.find((a) => a.id === selectedAnchorId) ?? HORMOZGAN_ANCHORS[0];

  const currentWeather = {
    temp: '۳۳°C',
    condition: 'آفتابی همراه با رطوبت ساحلی و وزش باد شرقی',
    humidity: '۶۸٪',
    windSpeed: '۲۸ کیلومتر بر ساعت',
    windDirection: 'شمال‌شرقی (مواوج در تنگه هرمز)',
    uvIndex: '۷ (زیاد)',
    pressure: '۱۰۱۱ hPa',
    marineWaveHeight: '۱.۸ تا ۲.۴ متر',
    stormWarning: 'هشدار سطح نارنجی دریایی',
  };

  const marineAlerts = [
    {
      id: 1,
      title: 'هشدار طوفان و مواوج شدن خلیج فارس و تنگه هرمز',
      severity: 'نارنجی (هشدار جدی)',
      region: 'تنگه هرمز، جزایر قشم، هرمز، کیش و قشم',
      description: 'وزش باد شدید شرقی با سرعت بیش از ۴۵ کیلومتر بر ساعت و ارتفاع امواج دریا به ۲.۵ متر رسید. تردد شناورهای سبک و قایق‌های صیادی تا اطلاع ثانوی ممنوع است.',
      recommendation: 'خودداری از تردد شناورهای سبک، تفریحی و صیادی؛ بسته‌شدن موقت اسکله‌های مسافربری در صورت تشدید باد.',
    },
    {
      id: 2,
      title: 'پدیده شرجی شدید و کاهش دید افقی',
      severity: 'زرد (احتیاط)',
      region: 'ساحل بندرعباس، بندرلنگه و پارسیان',
      description: 'افزایش رطوبت نسبی تا بیش از ۸۵ درصد در ساعات بامداد و صبحگاهی همراه با غبار محلی و کاهش دید افقی در محورهای ساحلی.',
      recommendation: 'رعایت فاصله طولی و احتیاط در رانندگی صبحگاهی در محورهای ساحلی هرمزگان.',
    },
  ];

  const weeklyForecast = [
    { day: 'شنبه', tempMax: '۳۴°C', tempMin: '۲۶°C', condition: 'مواوج', wind: '۳۲ km/h', warning: 'نارنجی' },
    { day: 'یکشنبه', tempMax: '۳۳°C', tempMin: '۲۵°C', condition: 'باد شدید', wind: '۳۸ km/h', warning: 'نارنجی' },
    { day: 'دوشنبه', tempMax: '۳۲°C', tempMin: '۲۴°C', condition: 'نیمه‌ابری', wind: '۲۲ km/h', warning: 'زرد' },
    { day: 'سه‌شنبه', tempMax: '۳۵°C', tempMin: '۲۷°C', condition: 'آفتابی', wind: '۱۶ km/h', warning: 'عادی' },
    { day: 'چهارشنبه', tempMax: '۳۴°C', tempMin: '۲۶°C', condition: 'باد ملایم', wind: '۱۸ km/h', warning: 'عادی' },
    { day: 'پنج‌شنبه', tempMax: '۳۲°C', tempMin: '۲۵°C', condition: 'کمی ابری', wind: '۱۹ km/h', warning: 'عادی' },
    { day: 'جمعه', tempMax: '۳۳°C', tempMin: '۲۶°C', condition: 'آفتابی', wind: '۱۵ km/h', warning: 'عادی' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-800 mb-2">
            <CloudSun className="w-3.5 h-3.5 text-sky-600" />
            هواشناسی تخصصی و هشدارهای طوفان‌های دریایی خلیج فارس
          </div>
          <h2 className="text-xl font-bold text-slate-900">وضعیت لحظه‌ای آب‌وهوا، ارتفاع امواج و هشدار طوفان‌های دریایی استان هرمزگان</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            سامانه هوشمند پایش جوی و دریایی ویژه دریانوردان، صیادان، مسافران دریایی و رانندگان محورهای ساحلی.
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

      {/* Smart Marine Storm Warning Banner */}
      <div className="bg-gradient-to-l from-amber-900 via-orange-950 to-slate-900 text-white rounded-3xl p-6 shadow-xl space-y-4 border border-amber-500/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-amber-400 animate-pulse" />
            <span className="text-sm font-bold text-amber-200">هشدار هوشمند هواشناسی دریایی (موقعیت: {anchor.nameFa})</span>
          </div>
          <span className="px-3 py-1 bg-amber-500/30 text-amber-300 border border-amber-400/40 rounded-full text-xs font-bold font-mono">
            {currentWeather.stormWarning}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="bg-white/10 border border-white/10 rounded-2xl p-4 space-y-1">
            <div className="text-[11px] text-amber-200 flex items-center gap-1">
              <Waves className="w-4 h-4 text-amber-400" />
              <span>ارتفاع امواج دریا</span>
            </div>
            <div className="text-base font-bold font-mono">{currentWeather.marineWaveHeight}</div>
          </div>

          <div className="bg-white/10 border border-white/10 rounded-2xl p-4 space-y-1">
            <div className="text-[11px] text-amber-200 flex items-center gap-1">
              <Wind className="w-4 h-4 text-amber-400" />
              <span>سرعت و جهت باد</span>
            </div>
            <div className="text-sm font-bold font-mono">{currentWeather.windSpeed}</div>
          </div>

          <div className="bg-white/10 border border-white/10 rounded-2xl p-4 space-y-1">
            <div className="text-[11px] text-amber-200 flex items-center gap-1">
              <Anchor className="w-4 h-4 text-amber-400" />
              <span>وضعیت تردد شناورها</span>
            </div>
            <div className="text-xs font-semibold">محدودیت تردد شناورهای سبک</div>
          </div>
        </div>
      </div>

      {/* Active Marine Weather Warnings Feed */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          بولتن رسمی هشدارهای طوفان دریایی و ناپایداری جوی هرمزگان
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {marineAlerts.map((alert) => (
            <div key={alert.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">{alert.title}</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                  {alert.severity}
                </span>
              </div>
              <div className="text-xs font-semibold text-teal-800 flex items-center gap-1">
                <span>مناطق تحت تأثیر:</span>
                <span>{alert.region}</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{alert.description}</p>
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-600">
                <span className="font-bold text-slate-900">توصیه ایمنی: </span>
                {alert.recommendation}
              </div>
            </div>
          ))}
        </div>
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
                <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold ${
                  f.warning === 'نارنجی' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  هشدار: {f.warning}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
