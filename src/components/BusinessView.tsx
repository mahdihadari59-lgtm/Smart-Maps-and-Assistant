/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Building2 } from 'lucide-react';

export function BusinessView() {
  const businesses = [
    { name: 'بازار سنتی اوزی‌ها', type: 'بازار و مرکز تجاری', city: 'بندرعباس', desc: 'مرکز خرید پارچه و ادویه‌های سنتی' },
    { name: 'بازار ماهی‌فروشان پشت شهر', type: 'بازار عرضه آبزیان', city: 'بندرعباس', desc: 'عرضه مستقیم صید روز خلیج فارس' },
    { name: 'بازار قدیم قشم', type: 'تجاری', city: 'قشم', desc: 'مراکز تجاری سنتی و ساحلی' },
    { name: 'مجتمع تجاری ستاره جنوب', type: 'مرکز خرید مدرن', city: 'بندرعباس', desc: 'پوشاک، لوازم خانگی و سرگرمی' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-800 mb-2">
          <Building2 className="w-3.5 h-3.5 text-sky-700" />
          کسب‌وکارها و خدمات محلی (Local Businesses)
        </div>
        <h2 className="text-xl font-bold text-slate-900">بازارهای سنتی، مراکز تجاری، اصناف و خدمات عمومی هرمزگان</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {businesses.map((b, i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">{b.name}</span>
              <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">{b.city}</span>
            </div>
            <div className="text-xs text-teal-700 font-semibold">{b.type}</div>
            <p className="text-xs text-slate-600">{b.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
