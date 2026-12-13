/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Building2, Navigation, MapPin, ShieldAlert, Sparkles } from 'lucide-react';

export function NeighborhoodView() {
  const [selectedCity, setSelectedCity] = useState<'bandar-abbas' | 'payambar-azam' | 'qeshm' | 'kish' | 'minab' | 'lengeh'>('payambar-azam');

  const payambarAzamSites = [
    { name: 'سایت سپاه و ارگان‌ها', type: 'نظامی و سازمانی', desc: 'موقعیت در بلوار پیامبر اعظم — دسترسی سریع به خیابان ابراهیمی' },
    { name: 'سایت نیروی انتظامی (ناجی)', type: 'نظامی', desc: 'مجاورت تقاطع اصلی و پایگاه امداد و انتظامی' },
    { name: 'سایت آتش‌نشانی و خدمات ایمنی', type: 'خدماتی', desc: 'مستقر در بلوار اصلی جهت پوشش اضطراری شهرک' },
    { name: 'سایت چاپخانه‌داران و صنفی', type: 'صنفی و تجاری', desc: 'قطب تجاری و کارگاهی خدمات چاپ و تبلیغات' },
    { name: 'سایت تاکسیرانی و حمل‌ونقل', type: 'ترابری', desc: 'پایانه تاکسی و خطوط درون‌شهری مسکن مهر' },
    { name: 'سایت درخت سبز', type: 'مسکونی', desc: 'محله مسکونی پرتردد با بازارچه‌های محلی فعال' },
    { name: 'سایت‌های دریاپیشگان، هنگام، لاوان و هرمز', type: 'تعاونی مسکن ساحلی', desc: 'مجتمع‌های مسکونی تعاونی کارکنان دریایی و بندری' },
    { name: 'مجتمع تجاری-مسکونی گامبرون', type: 'تجاری', desc: 'م مرکز تجاری شاخص و معروف در حاشیه بلوار اصلی' },
    { name: 'بوستان نخل', type: 'فضای سبز و تفریحی', desc: 'بزرگ‌ترین بوستان و فضای تفریحی شهرک پیامبر اعظم' },
  ];

  const districtsData = {
    'bandar-abbas': [
      { name: 'منطقه ۱ (مرکز، گلشهر، امام خمینی)', safety: '۹۲٪', traffic: 'متوسط', cameras: 18, risk: 'عادی', patrols: 4 },
      { name: 'منطقه ۲ (غرب، سنگی، نخیلک، پناهگاه)', safety: '۸۵٪', traffic: 'روان', cameras: 14, risk: 'عادی', patrols: 3 },
      { name: 'منطقه ۳ (شرق، سورو، گلستان، بلوار غدیر)', safety: '۸۸٪', traffic: 'روان', cameras: 16, risk: 'عادی', patrols: 5 },
      { name: 'منطقه ۴ (شمال، شهرک پیامبر اعظم، فرودگاه)', safety: '۷۹٪', traffic: 'نیمه‌سنگین', cameras: 12, risk: 'پرتردد', patrols: 3 },
    ],
    'qeshm': [
      { name: 'مرکز شهر قشم (بازارها و اسکله)', safety: '۹۴٪', traffic: 'روان', cameras: 10, risk: 'عادی', patrols: 3 },
      { name: 'درگهان (قطب تجاری و پاساژها)', safety: '۹۰٪', traffic: 'سنگین', cameras: 12, risk: 'پرتردد', patrols: 4 },
      { name: 'محور طبل و حرا', safety: '۸۸٪', traffic: 'روان', cameras: 6, risk: 'عادی', patrols: 2 },
    ],
    'kish': [
      { name: 'بلوار ساحلی و اسکله تفریحی', safety: '۹۸٪', traffic: 'روان', cameras: 20, risk: 'عادی', patrols: 6 },
      { name: 'شهر تاریخی حریره و سفین', safety: '۹۶٪', traffic: 'روان', cameras: 8, risk: 'عادی', patrols: 2 },
    ],
    'minab': [
      { name: 'باغ‌های مرکبات و پنج‌شنبه بازار', safety: '۸۷٪', traffic: 'متوسط', cameras: 8, risk: 'عادی', patrols: 2 },
      { name: 'بافت مرکزی و بلوار امام', safety: '۸۴٪', traffic: 'متوسط', cameras: 7, risk: 'عادی', patrols: 2 },
    ],
    'lengeh': [
      { name: 'بندر تاریخی لنگه و بافت قدیم', safety: '۹۱٪', traffic: 'روان', cameras: 9, risk: 'عادی', patrols: 3 },
      { name: 'محور گمرک و بنادر صیادی', safety: '۸۹٪', traffic: 'روان', cameras: 6, risk: 'عادی', patrols: 2 },
    ],
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 mb-2">
            <Building2 className="w-3.5 h-3.5 text-teal-700" />
            پایش محله‌محور و شهرک پیامبر اعظم (مسکن مهر)
          </div>
          <h2 className="text-xl font-bold text-slate-900">مدیریت و شناخت دقیق معابر، سایت‌ها و تعاونی‌های مسکن بندرعباس</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            اطلاعات جامع شریان‌های اصلی (بلوار پیامبر اعظم، خیابان ابراهیمی و غیبی) و سایت‌های تخصصی مسکن مهر.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1 rounded-xl text-xs font-medium">
          <button
            type="button"
            onClick={() => setSelectedCity('payambar-azam')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              selectedCity === 'payambar-azam' ? 'bg-teal-700 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            شهرک پیامبر اعظم (ویژه)
          </button>
          <button
            type="button"
            onClick={() => setSelectedCity('bandar-abbas')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              selectedCity === 'bandar-abbas' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            مناطق ۴گانه بندرعباس
          </button>
          <button
            type="button"
            onClick={() => setSelectedCity('qeshm')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              selectedCity === 'qeshm' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            قشم
          </button>
          <button
            type="button"
            onClick={() => setSelectedCity('kish')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              selectedCity === 'kish' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            کیش
          </button>
        </div>
      </div>

      {selectedCity === 'payambar-azam' ? (
        <div className="space-y-6">
          {/* Arteries Banner */}
          <div className="bg-gradient-to-l from-teal-900 to-slate-900 text-white rounded-2xl p-6 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-800 text-teal-200">
              <Sparkles className="w-3.5 h-3.5" />
              شریان‌های اصلی مواصلاتی شهرک پیامبر اعظم
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 text-xs">
              <div className="bg-white/10 p-3 rounded-xl border border-white/10">
                <div className="font-bold text-teal-300">بلوار پیامبر اعظم (ص)</div>
                <div className="text-[11px] text-slate-300 mt-1">بزرگراه اصلی مواصلاتی کل منطقه</div>
              </div>
              <div className="bg-white/10 p-3 rounded-xl border border-white/10">
                <div className="font-bold text-teal-300">خیابان ابراهیمی</div>
                <div className="text-[11px] text-slate-300 mt-1">اصلی‌ترین مرکز بازارچه‌ها و مغازه‌ها</div>
              </div>
              <div className="bg-white/10 p-3 rounded-xl border border-white/10">
                <div className="font-bold text-teal-300">خیابان غیبی (محمد غیبی)</div>
                <div className="text-[11px] text-slate-300 mt-1">معبر عریض و متقاطع کلیدی شهرک</div>
              </div>
              <div className="bg-white/10 p-3 rounded-xl border border-white/10">
                <div className="font-bold text-teal-300">بلوار هرمز</div>
                <div className="text-[11px] text-slate-300 mt-1">شاهراه شرقی و جنوب‌شرقی مسکن مهر</div>
              </div>
            </div>
          </div>

          {/* Sites Grid */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">سایت‌های تعاونی مسکن و مراکز خدماتی شاخص</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {payambarAzamSites.map((site, idx) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{site.name}</span>
                    <span className="px-2 py-0.5 bg-teal-50 text-teal-800 rounded text-[10px] font-semibold">{site.type}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{site.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {districtsData[selectedCity as keyof typeof districtsData]?.map((d, i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900">{d.name}</span>
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-xs font-semibold">
                  شاخص ایمنی: {d.safety}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div className="text-slate-500 text-[11px]">وضعیت ترافیک</div>
                  <div className="font-bold text-slate-900 mt-1">{d.traffic}</div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div className="text-slate-500 text-[11px]">دوربین‌های فعال</div>
                  <div className="font-bold font-mono text-teal-700 mt-1">{d.cameras} دستگاه</div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div className="text-slate-500 text-[11px]">تیم‌های گشت</div>
                  <div className="font-bold font-mono text-indigo-700 mt-1">{d.patrols} تیم</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
