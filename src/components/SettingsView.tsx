/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Settings, CheckCircle2 } from 'lucide-react';

export function SettingsView() {
  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 mb-2">
          <Settings className="w-3.5 h-3.5 text-slate-700" />
          تنظیمات سیستم و پیکربندی (System Settings)
        </div>
        <h2 className="text-xl font-bold text-slate-900">پیکربندی هوش مصنوعی، مدل‌ها و دسترسی‌های سامانه</h2>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="text-sm font-bold text-slate-900">مدل استدلال و تولید متن (Gemini)</div>
            <div className="text-xs text-slate-500 mt-0.5">مدل فعال پیش‌فرض: Gemini Flash Lite</div>
          </div>
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            متصل و فعال
          </span>
        </div>

        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="text-sm font-bold text-slate-900">موتور مسیریابی و گراف</div>
            <div className="text-xs text-slate-500 mt-0.5">الگوریتم بهینه‌سازی 2-opt و OSRM محلی</div>
          </div>
          <span className="text-xs font-mono bg-teal-50 text-teal-800 px-3 py-1 rounded-full font-semibold">فعال</span>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-slate-900">زبان و جهت نمایش</div>
            <div className="text-xs text-slate-500 mt-0.5">فارسی راست‌به‌چربی (RTL) با پشتیبانی انگلیسی</div>
          </div>
          <span className="text-xs font-mono bg-slate-100 text-slate-800 px-3 py-1 rounded-full font-semibold">فارسی (IR)</span>
        </div>
      </div>
    </div>
  );
}
