/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Network, Database, Layers } from 'lucide-react';

export function GraphView() {
  const domains = [
    { title: 'جغرافیا و تقسیمات کشوری (Geography)', count: '۱۳ شهرستان و ۱۴ جزیره', color: 'bg-teal-50 text-teal-800 border-teal-200' },
    { title: 'زیرساخت شهری و معابر (Urban Infrastructure)', count: '۴۵۰+ معبر و تقاطع', color: 'bg-sky-50 text-sky-800 border-sky-200' },
    { title: 'حمل‌ونقل و بندرها (Transportation)', count: 'پایانه مسافربری، اسکله‌های دریایی', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
    { title: 'فرهنگ و تاریخ (Culture & History)', count: 'گویش‌ها، آیین‌ها، صنایع دستی', color: 'bg-amber-50 text-amber-800 border-amber-200' },
    { title: 'گردشگری و مکان‌ها (Tourism)', count: 'معبد هندوها، دره ستارگان، جزیره هرمز', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    { title: 'اقتصاد و کسب‌وکارها (Economy)', count: 'بازارهای سنتی، ماهی‌فروشان، اسکله صیادی', color: 'bg-purple-50 text-purple-800 border-purple-200' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 mb-2">
            <Network className="w-3.5 h-3.5 text-indigo-600" />
            گراف دانش و سلسله‌مراتب معنایی (Knowledge Graph & Hierarchy)
          </div>
          <h2 className="text-xl font-bold text-slate-900">ساختار یکپارچه موجودیت‌ها و روابط معنایی استان هرمزگان</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            برگرفته از پایگاه داده اصلی HDP شامل گره‌ها، یال‌های ارتباطی، شناسه‌های پایدار و شواهد استناد.
          </p>
        </div>
      </div>

      {/* Hierarchy Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {domains.map((dom, i) => (
          <div key={i} className={`border rounded-2xl p-5 space-y-3 ${dom.color} shadow-xs`}>
            <div className="text-sm font-extrabold">{dom.title}</div>
            <div className="text-xs font-mono opacity-80">{dom.count}</div>
            <div className="pt-2 flex items-center justify-between text-[11px] font-semibold">
              <span>وضعیت ساختار: متصل</span>
              <span className="font-mono">ID: DOM-{i+100}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
