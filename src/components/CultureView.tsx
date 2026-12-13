/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BookOpen } from 'lucide-react';

export function CultureView() {
  const traditions = [
    { title: 'موسیقی و جفتی‌نوازی', desc: 'موسیقی بومی هرمزگان با سازهای سنتی جفتی، عود (بربط) و دهل' },
    { title: 'لباس سنتی زنان (گلابتون‌دوزی)', desc: 'شلوارها و پوشش‌های سنتی با طرح‌های زری‌بافی و گلابتون' },
    { title: 'غذاهای سنتی بندری', desc: 'قلیه‌ماهی، هواری، مهیاوه، سوراغ و برنج دیشو با ادویه‌های اصیل جنوبی' },
    { title: 'آیین لنج‌سازی سنتی', desc: 'هنر ثبت‌شده جهانی ساخت لنج‌های چوبی در سواحل قشم، کنگ و بندر لنگه' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 mb-2">
          <BookOpen className="w-3.5 h-3.5 text-amber-700" />
          فرهنگ، تاریخ و واژه‌نامه بومی (Culture & Heritage)
        </div>
        <h2 className="text-xl font-bold text-slate-900">میراث فرهنگی، آداب‌ورسوم، صنایع دستی و فرهنگ دریانوردی هرمزگان</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {traditions.map((t, i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 shadow-xs">
            <div className="text-sm font-bold text-slate-900">{t.title}</div>
            <p className="text-xs text-slate-600 leading-relaxed">{t.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
