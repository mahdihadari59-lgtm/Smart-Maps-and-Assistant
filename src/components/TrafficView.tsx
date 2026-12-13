/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ShieldAlert, Video, AlertTriangle, Activity, MapPin } from 'lucide-react';

export function TrafficView() {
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

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-800 mb-2">
            <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
            سامانه پایش ترافیک و نقاط حادثه‌خیز (Urban Traffic Intelligence)
          </div>
          <h2 className="text-xl font-bold text-slate-900">وضعیت زنده ترافیک، دوربین‌های نظارتی و ضریب ریسک جاده‌ای</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            داده‌های برخط ۵۶ دوربین نظارتی و تحلیل‌های هوشمند تصادفات و تراکم معابر در استان هرمزگان.
          </p>
        </div>
      </div>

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
