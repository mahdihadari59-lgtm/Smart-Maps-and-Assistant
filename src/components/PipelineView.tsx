/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Cpu, CheckCircle2, RefreshCw, Layers } from 'lucide-react';

export function PipelineView() {
  const stages = [
    { num: 1, title: 'RAW DATA INGESTION', desc: 'دریفت و دریافت داده‌های خام (متن، اسناد، JSON، CSV، مختصات)', status: 'تکمیل شده' },
    { num: 2, title: 'DATA EXTRACTION', desc: 'استخراج موجودیت‌ها، نام‌ها، اشخاص، مکان‌ها و سازمان‌ها', status: 'تکمیل شده' },
    { num: 3, title: 'ENTITY RECOGNITION', desc: 'شناسایی و طبقه‌بندی موجودیت‌ها (PERSON, LOCATION, POI, ROAD)', status: 'تکمیل شده' },
    { num: 4, title: 'ENTITY RESOLUTION', desc: 'تشخیص نام‌های مستعار و جلوگیری از ادغام اشتباه', status: 'تکمیل شده' },
    { num: 5, title: 'RELATION EXTRACTION', desc: 'استخراج روابط (LOCATED_IN, CONNECTS_TO, NEAR, ROAD_CONNECTS_TO)', status: 'تکمیل شده' },
    { num: 6, title: 'KNOWLEDGE HIERARCHY', desc: 'سازمان‌دهی سلسله‌مراتبی دانش (Domain -> Category -> Entity)', status: 'تکمیل شده' },
    { num: 7, title: 'GRAPH CONSTRUCTION', desc: 'ساخت گره‌ها، یال‌ها و اعتبارسنجی پیوندهای داخلی', status: 'تکمیل شده' },
    { num: 8, title: 'SEMANTIC ENRICHMENT', desc: 'تحلیل معنایی، اصطلاحات بومی هرمزگان و استنباط', status: 'تکمیل شده' },
    { num: 9, title: 'VALIDATION', desc: 'کنترل کیفیت خودکار، صحت JSON و بررسی یال‌های قطع‌شده', status: 'تکمیل شده' },
    { num: 10, title: 'DATABASE READY OUTPUT', desc: 'سازگاری کامل با اسکیمای پایگاه داده SQLite', status: 'تکمیل شده' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-800 mb-2">
            <Cpu className="w-3.5 h-3.5 text-purple-600" />
            موتور جمع‌آوری خودکار و پایپ‌لاین دانش (Autonomous Ingestion Pipeline)
          </div>
          <h2 className="text-xl font-bold text-slate-900">مراحل پردازش خودکار داده‌های خام به گراف دانش</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            اجرای خودکار ۱۲ مرحله‌ای پردازش داده‌ها، اعتبارسنجی و تزریق به پایگاه داده مرکزی هرمزگان.
          </p>
        </div>
      </div>

      {/* Stages List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 font-bold text-xs text-slate-900 flex items-center justify-between">
          <span>مراحل اجرایی پایپ‌لاین HDP</span>
          <span className="text-xs font-mono text-purple-700">وضعیت: فعال و پایدار</span>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {stages.map((st) => (
            <div key={st.num} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center font-mono font-bold text-xs">
                  {st.num}
                </span>
                <div>
                  <div className="font-bold text-slate-900">{st.title}</div>
                  <div className="text-slate-500 mt-0.5">{st.desc}</div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full text-[11px] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                {st.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
