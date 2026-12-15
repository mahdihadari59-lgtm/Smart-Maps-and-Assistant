/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ShieldAlert, Video, AlertTriangle, Bell, Radio, MapPin, CheckCircle2, AlertOctagon } from 'lucide-react';

export function TrafficView() {
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [dismissedAlerts, setDismissedAlerts] = useState<number[]>([]);

  const realTimeAlerts = [
    {
      id: 1,
      highway: 'محور مواصلاتی بندرعباس - میناب (کیلومتر ۱۲)',
      type: 'تراکم شدید و ترافیک سنگین',
      severity: 'بحرانی',
      time: '۳ دقیقه پیش',
      message: 'تراکم بالای خودروها به دلیل تردد خودروهای سنگین و کاهش سرعت میانگین به ۱۵ کیلومتر بر ساعت.',
    },
    {
      id: 2,
      highway: 'بلوار پیامبر اعظم (مسکن مهر)',
      type: 'هشدار خطر و احتیاط',
      severity: 'متوسط',
      time: '۸ دقیقه پیش',
      message: 'تزریق بار ترافیکی ساعت اوج عصرگاهی در تقاطع خیابان ابراهیمی و بلوار اصلی.',
    },
    {
      id: 3,
      highway: 'محور ساحلی بندر لنگه - مقام',
      type: 'پدیده مه‌گرفتگی و کاهش دید افقی',
      severity: 'پرخطر',
      time: '۱۵ دقیقه پیش',
      message: 'کاهش دید افقی در حاشیه سواحل غربی استان؛ رعایت فاصله طولی و سرعت مطمئنه الزامی است.',
    },
    {
      id: 4,
      highway: 'پایانه مسافربری دریایی اسکله شهید حقانی',
      type: 'وضعیت تردد شناورها',
      severity: 'عادی',
      time: '۲۵ دقیقه پیش',
      message: 'شناورهای مسافربری به مقصد قشم و هرمز با شرایط جوی پایدار در حال تردد هستند.',
    },
  ];

  const trafficCameras = [
    { id: 1, name: 'دوربین میدان انقلاب بندرعباس', status: 'آنلاین', speedAvg: 42, congestion: 'عادی', lat: 27.1832, lon: 56.2666 },
    { id: 2, name: 'دوربین بلوار ساحلی (اسکله حقانی)', status: 'آنلاین', speedAvg: 55, congestion: 'روان', lat: 27.1767, lon: 56.2793 },
    { id: 3, name: 'دوربین کمربندی میناب - بندرعباس', status: 'احتیاط', speedAvg: 28, congestion: 'نیمه‌سنگین', lat: 27.1311, lon: 57.0872 },
    { id: 4, name: 'دوربین ورودی جزیره قشم (درگهان)', status: 'آنلاین', speedAvg: 48, congestion: 'عادی', lat: 26.9581, lon: 56.2718 },
    { id: 5, name: 'دوربین بلوار امام خمینی (بازار اوزی‌ها)', status: 'تراکم بالا', speedAvg: 15, congestion: 'سنگین', lat: 27.1856, lon: 56.2715 },
  ];

  const accidentHotspots = [
    { zone: 'محور مواصلاتی بندرعباس - میناب (کیلومتر ۱۵)', risk: 'بحرانی', accidentsCount: 42, cameras: 6 },
    { zone: 'پیچ خطرناک محور بندر لنگه - مقام', risk: 'پرخطر', accidentsCount: 29, cameras: 4 },
    { zone: 'تقاطع غیرهمسطح طلائیه بندرعباس', risk: 'متوسط', accidentsCount: 18, cameras: 8 },
    { zone: 'محور ساحلی جاسک - سیریک', risk: 'پرخطر', accidentsCount: 31, cameras: 3 },
  ];

  const activeAlerts = realTimeAlerts.filter(a => !dismissedAlerts.includes(a.id));

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-800 mb-2">
            <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
            سامانه هوشمند پایش ترافیک، هشدار بلادرنگ و مخاطرات جاده‌ای هرمزگان
          </div>
          <h2 className="text-xl font-bold text-slate-900">هشدارهای فوری تراکم معابر و دوربین‌های نظارتی بزرگراه‌های استان</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            سیستم اعلان بلادرنگ ترافیکی، پایش ۵۶ دوربین نظارتی و تحلیل ضریب ریسک محورهای مواصلاتی.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAlertsEnabled(!alertsEnabled)}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            alertsEnabled ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'
          }`}
        >
          <Bell className={`w-4 h-4 ${alertsEnabled ? 'text-emerald-600 animate-bounce' : 'text-slate-400'}`} />
          {alertsEnabled ? 'هشدار فشاری ترافیک (فعال)' : 'هشدار فشاری (غیرفعال)'}
        </button>
      </div>

      {/* Real-Time Push Alerts Feed */}
      {alertsEnabled && activeAlerts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Radio className="w-4 h-4 text-red-600 animate-pulse" />
              هشدارهای برخط ترافیک و مخاطرات جاده‌ای (Live Push Alerts)
            </h3>
            <span className="text-[11px] font-mono bg-red-100 text-red-800 px-2.5 py-0.5 rounded-full font-bold">
              {activeAlerts.length} هشدار فعال
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`border rounded-2xl p-4 space-y-3 shadow-xs transition-all ${
                  alert.severity === 'بحرانی'
                    ? 'bg-red-50/70 border-red-200 text-red-950'
                    : alert.severity === 'پرخطر'
                    ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertOctagon className={`w-4 h-4 ${alert.severity === 'بحرانی' ? 'text-red-600' : 'text-amber-600'}`} />
                    <span className="text-xs font-bold">{alert.type}</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/80 border border-slate-200/60 text-slate-600">
                    {alert.time}
                  </span>
                </div>

                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-teal-700" />
                  {alert.highway}
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{alert.message}</p>

                <div className="flex items-center justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setDismissedAlerts([...dismissedAlerts, alert.id])}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 px-2 py-1 rounded bg-white/80 border border-slate-200 cursor-pointer"
                  >
                    تایید و بستن هشدار
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Traffic Cameras Grid */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Video className="w-4 h-4 text-sky-600" />
          دوربین‌های نظارت تصویری و پایش ترافیک
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {trafficCameras.map((cam) => (
            <div key={cam.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">{cam.name}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  cam.status === 'آنلاین' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {cam.status}
                </span>
              </div>
              <div className="bg-slate-900 text-slate-200 rounded-xl p-3 flex items-center justify-between text-xs font-mono">
                <span>سرعت متوسط: {cam.speedAvg} km/h</span>
                <span className="text-teal-400">{cam.congestion}</span>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                مختصات: {cam.lat}, {cam.lon}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Accident Hotspots Table */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          نقاط حادثه‌خیز ثبت‌شده و ضریب ریسک محورهای مواصلاتی
        </h3>
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">محور و محدوده جغرافیایی</th>
                <th className="px-5 py-3">سطح ریسک</th>
                <th className="px-5 py-3">حوادث ثبت‌شده</th>
                <th className="px-5 py-3">دوربین‌های فعال</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {accidentHotspots.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3.5 font-bold text-slate-900">{item.zone}</td>
                  <td className="px-5 py-3.5">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      item.risk === 'بحرانی' ? 'bg-red-100 text-red-800' : item.risk === 'پرخطر' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'
                    }`}>
                      {item.risk}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono">{item.accidentsCount} مورد سالانه</td>
                  <td className="px-5 py-3.5 font-mono">{item.cameras} دستگاه</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
