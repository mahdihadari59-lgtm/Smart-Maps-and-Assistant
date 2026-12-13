/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Network, MapPin, Compass } from 'lucide-react';

export function RoadsView() {
  const roadSegments = [
    { id: 'RD-101', name: 'بلوار امام خمینی (بندرعباس)', type: 'شریان اصلی', lanes: 4, oneWay: false, speedLimit: 60, lengthKm: 12.4 },
    { id: 'RD-102', name: 'بلوار ساحلی غدیر', type: 'ساحلی', lanes: 6, oneWay: false, speedLimit: 50, lengthKm: 18.2 },
    { id: 'RD-103', name: 'محور ترانزیتی بندرعباس - میناب', type: 'برون‌شهری', lanes: 2, oneWay: false, speedLimit: 90, lengthKm: 85.0 },
    { id: 'RD-104', name: 'خیابان حافظ (بافت قدیم بندرعباس)', type: 'محلی', lanes: 2, oneWay: true, speedLimit: 30, lengthKm: 3.1 },
    { id: 'RD-105', name: 'کمربندی جدید قشم', type: 'کمربندی', lanes: 4, oneWay: false, speedLimit: 80, lengthKm: 24.5 },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 mb-2">
            <Network className="w-3.5 h-3.5 text-indigo-600" />
            شبکه خیابان‌ها و معابر (Urban Road Network Graph)
          </div>
          <h2 className="text-xl font-bold text-slate-900">مدیریت گراف فضایی معابر، تقاطع‌ها و جهت حرکت</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            فهرست کامل پیوندهای جاده‌ای، محدودیت‌های ترافیکی، تعداد خطوط و سرعت مجاز در استان هرمزگان.
          </p>
        </div>
      </div>

      {/* Roads Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 font-bold text-xs text-slate-900 flex items-center justify-between">
          <span>مجموعه‌های معابر و شریان‌های اصلی (Directed Spatial Graph Segments)</span>
          <span className="text-xs font-mono text-indigo-700">۵ بخش فعال</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">شناسه و نام معبر</th>
                <th className="px-5 py-3">نوع معبر</th>
                <th className="px-5 py-3">تعداد خطوط</th>
                <th className="px-5 py-3">جهت حرکت</th>
                <th className="px-5 py-3">سرعت مجاز</th>
                <th className="px-5 py-3">طول (کیلومتر)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {roadSegments.map((road) => (
                <tr key={road.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3.5 font-bold text-slate-900">
                    <div>{road.name}</div>
                    <div className="text-[10px] font-mono text-slate-400">{road.id}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-800 rounded-md font-semibold">{road.type}</span>
                  </td>
                  <td className="px-5 py-3.5 font-mono">{road.lanes} خط</td>
                  <td className="px-5 py-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      road.oneWay ? 'bg-amber-100 text-amber-800' : 'bg-teal-100 text-teal-800'
                    }`}>
                      {road.oneWay ? 'یک‌طرفه' : 'دو‌طرفه'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono">{road.speedLimit} km/h</td>
                  <td className="px-5 py-3.5 font-mono">{road.lengthKm} km</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
