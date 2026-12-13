/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapPin, Compass } from 'lucide-react';

export function TourismView() {
  const attractions = [
    { name: 'معبد هندوها (نیایشگاه گورانی)', city: 'بندرعباس', desc: 'بنای تاریخی منحصربه‌فرد با گنبد مخروطی در بافت مرکزی بندرعباس' },
    { name: 'دره ستارگان قشم', city: 'قشم', desc: 'شاهکار فرسایش زمین‌شناسی با صخره‌های شگفت‌انگیز' },
    { name: 'جزیره رنگین‌کمان هرمز', city: 'جزیره هرمز', desc: 'خاک‌های سرخ و رنگارنگ، کوه نمکی و قلعه پرتغالی‌ها' },
    { name: 'چشمه‌های آبگرم گنو', city: 'بندرعباس', desc: 'منطقه ییلاقی و آبگرم معدنی در شمال بندرعباس' },
    { name: 'جزیره کیش و شهر زیرزمینی کاریز', city: 'جزیره کیش', desc: 'مرکز تفریحی و گردشگری مدرن خلیج فارس' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 mb-2">
          <MapPin className="w-3.5 h-3.5 text-emerald-600" />
          گردشگری و جاذبه‌های هرمزگان (Tourism & Attractions)
        </div>
        <h2 className="text-xl font-bold text-slate-900">راهنمای جامع جاذبه‌های گردشگری، جزایر و سواحل خلیج فارس</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {attractions.map((item, i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">{item.name}</span>
              <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[11px] font-semibold">{item.city}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
