/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Sparkles, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';

export function PremiumView() {
  const [subscribed, setSubscribed] = useState(false);

  return (
    <div className="space-y-6 max-w-4xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="bg-gradient-to-l from-indigo-950 via-teal-900 to-slate-900 text-white rounded-3xl p-8 sm:p-10 shadow-xl relative overflow-hidden text-center space-y-4">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Sparkles className="w-48 h-48" />
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold bg-teal-500/20 text-teal-200 border border-teal-500/30">
          <Sparkles className="w-3.5 h-3.5 text-teal-300" />
          نسخه اختصاصی پرمیوم جمینای (Gemini Pro HDP Subscription)
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          ارتقا به اشتراک ویژه پولی سامانه هوشمند هرمزگان
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
          دسترسی نامحدود به پیشرفته‌ترین مدل‌های هوش مصنوعی جمینای، نقشه‌های آفلاین ماهواره‌ای با دقت بالا، دستیار صوتی پیشرفته و تحلیل‌های فوق‌سریع ترافیکی.
        </p>
      </div>

      {subscribed ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h3 className="text-lg font-bold text-emerald-900">تبریک! اشتراک پرمیوم شما فعال است.</h3>
          <p className="text-xs text-emerald-700">شما به تمامی امکانات اختصاصی سطح جمینای پرو دسترسی کامل دارید.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Free Tier */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
            <div>
              <span className="text-xs font-bold text-slate-500">نسخه پایه (استاندارد)</span>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">رایگان</div>
              <div className="text-xs text-slate-500 mt-1">مناسب استفاده عمومی و شهروندی</div>
            </div>

            <ul className="space-y-3 text-xs text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                <span>دسترسی به نقشه و معابر اصلی هرمزگان</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                <span>دستیار صوتی و چت پایه (Flash Lite)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                <span>مترجم آفلاین واژگان بندری</span>
              </li>
            </ul>

            <div className="pt-2">
              <button
                type="button"
                disabled
                className="w-full py-2.5 bg-slate-100 text-slate-400 text-xs font-bold rounded-xl cursor-not-allowed"
              >
                ط طرح فعلی شما
              </button>
            </div>
          </div>

          {/* Premium Tier */}
          <div className="bg-white border-2 border-teal-600 rounded-2xl p-6 space-y-5 shadow-lg relative">
            <div className="absolute -top-3 left-6 px-3 py-0.5 bg-teal-700 text-white text-[10px] font-bold rounded-full">
              پیشنهاد ویژه جمینای
            </div>

            <div>
              <span className="text-xs font-bold text-teal-700">پرمیوم حرفه‌ای (Gemini Pro)</span>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">۱۴۹,۰۰۰ تومان <span className="text-xs font-normal text-slate-500">/ ماهانه</span></div>
              <div className="text-xs text-teal-700 mt-1">قدرت‌گرفته از پیشرفته‌ترین مدل‌های هوش مصنوعی</div>
            </div>

            <ul className="space-y-3 text-xs text-slate-800">
              <li className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-teal-600 shrink-0" />
                <span>دسترسی اختصاصی به مدل‌های فوق‌العاده هوشمند جمینای</span>
              </li>
              <li className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-teal-600 shrink-0" />
                <span>مسیریابی پیشرفته هوش مصنوعی با بهینه‌سازی بلادرنگ</span>
              </li>
              <li className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-teal-600 shrink-0" />
                <span>دانلود آفلاین کامل نقشه‌ها و داده‌های ژئواسپاشال استان</span>
              </li>
              <li className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-teal-600 shrink-0" />
                <span>هشدار لحظه‌ای سرعت و دوربین‌های ترافیکی با هوش مصنوعی</span>
              </li>
            </ul>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setSubscribed(true)}
                className="w-full py-3 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl transition-colors shadow-md cursor-pointer"
              >
                خرید اشتراک پرمیوم و فعال‌سازی فوری
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
