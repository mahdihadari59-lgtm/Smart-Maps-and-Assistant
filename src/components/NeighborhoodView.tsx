/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Building2, Navigation, MapPin, ShieldAlert, Sparkles, Clock, Car, ParkingSquare } from 'lucide-react';

interface NeighborhoodViewProps {
  onOpenCityRouting?: () => void;
}

export function NeighborhoodView({ onOpenCityRouting }: NeighborhoodViewProps = {}) {
  const [selectedCity, setSelectedCity] = useState<'bandar-abbas' | 'payambar-azam' | 'qeshm' | 'kish' | 'minab' | 'lengeh'>('payambar-azam');

  const payambarAzamSites = [
    { name: 'سایت سپاه و ارگان‌ها', type: 'نظامی و سازمانی', desc: 'موقعیت در بلوار پیامبر اعظم — دسترسی سریع به خیابان ابراهیمی' },
    { name: 'سایت نیروی انتظامی (ناجی)', type: 'نظامی', desc: 'مجاورت تقاطع اصلی و پایگاه امداد و انتظامی' },
    { name: 'سایت آتش‌نشانی و خدمات ایمنی', type: 'خدماتی', desc: 'مستقر در بلوار اصلی جهت پوشش اضطراری شهرک' },
    { name: 'سایت چاپخانه‌داران و صنفی', type: 'صنفی و تجاری', desc: 'قطب تجاری و کارگاهی خدمات چاپ و تبلیغات' },
    { name: 'سایت تاکسیرانی و حمل‌ونقل', type: 'ترابری', desc: 'پایانه تاکسی و خطوط درون‌شهری مسکن مهر' },
    { name: 'سایت درخت سبز', type: 'مسکونی', desc: 'محله مسکونی پرتردد با بازارچه‌های محلی فعال' },
    { name: 'سایت‌های دریاپیشگان، هنگام، لاوان و هرمز', type: 'تعاونی مسکن ساحلی', desc: 'مجتمع‌های مسکونی تعاونی کارکنان دریایی و بندری' },
    { name: 'مجتمع تجاری-مسکونی گامبرون', type: 'تجاری', desc: 'مرکز تجاری شاخص و معروف در حاشیه بلوار اصلی' },
    { name: 'بوستان نخل', type: 'فضای سبز و تفریحی', desc: 'بزرگ‌ترین بوستان و فضای تفریحی شهرک پیامبر اعظم' },
  ];

  const districtsData = {
    'bandar-abbas': [
      { name: 'منطقه ۱ (مرکز، گلشهر، امام خمینی)', safety: '۹۲٪', traffic: 'متوسط', rushHours: '۱۱ الی ۱۳ و ۱۸ الی ۲۱', parking: 'پارکینگ طبقاتی ستاره جنوب و حاشیه بلوار امام' },
      { name: 'منطقه ۲ (غرب، سنگی، نخیلک، پناهگاه)', safety: '۸۵٪', traffic: 'روان', rushHours: '۷ الی ۸:۳۰ و ۱۹ الی ۲۰:۳۰', parking: 'محوطه‌های باز اسکله صیادی و خیابان سنگی' },
      { name: 'منطقه ۳ (شرق، سورو، گلستان، بلوار غدیر)', safety: '۸۸٪', traffic: 'روان', rushHours: '۱۷ الی ۲۱ (ساحل)', parking: 'پارکینگ‌های حاشیه پارک ساحلی غدیر و پلاژ بانوان' },
      { name: 'منطقه ۴ (شمال، شهرک پیامبر اعظم، فرودگاه)', safety: '۷۹٪', traffic: 'نیمه‌سنگین', rushHours: '۷ الی ۹ و ۱۶ الی ۱۹', parking: 'محوطه تجاری گامبرون و پارکینگ بازارچه‌های ابراهیمی' },
    ],
    'qeshm': [
      { name: 'مرکز شهر قشم (بازارها و اسکله)', safety: '۹۴٪', traffic: 'روان', rushHours: '۱۰ الی ۱۳ و ۱۷ الی ۲۱', parking: 'پارکینگ عمومی بازار ستاره و اسکله شهید ذاکری' },
      { name: 'درگهان (قطب تجاری و پاساژها)', safety: '۹۰٪', traffic: 'سنگین', rushHours: '۹ الی ۱۴ و ۱۸ الی ۲۲', parking: 'پارکینگ اختصاصی مجتمع‌های تجاری دوالف و دریا' },
      { name: 'محور طبل و حرا', safety: '۸۸٪', traffic: 'روان', rushHours: '۱۰ الی ۱۵', parking: 'محوطه اسکله گردشگری حرا' },
    ],
    'kish': [
      { name: 'بلوار ساحلی و اسکله تفریحی', safety: '۹۸٪', traffic: 'روان', rushHours: '۱۸ الی ۲۳', parking: 'پارکینگ عمومی اسکله تفریحی و بازار ونوس' },
      { name: 'شهر تاریخی حریره و سفین', safety: '۹۶٪', traffic: 'روان', rushHours: '۱۶ الی ۱۹', parking: 'محوطه ورودی مجموعه باستانی' },
    ],
    'minab': [
      { name: 'باغ‌های مرکبات و پنج‌شنبه بازار', safety: '۸۷٪', traffic: 'متوسط', rushHours: '۸ الی ۱۲ (پنج‌شنبه‌ها)', parking: 'محوطه اطراف بازار سنتی و بلوار ساحلی' },
      { name: 'بافت مرکزی و بلوار امام', safety: '۸۴٪', traffic: 'متوسط', rushHours: '۱۱ الی ۱۳ و ۱۸ الی ۲۰', parking: 'حاشیه بلوار امام خمینی' },
    ],
    'lengeh': [
      { name: 'بندر تاریخی لنگه و بافت قدیم', safety: '۹۱٪', traffic: 'روان', rushHours: '۱۰ الی ۱۲ و ۱۸ الی ۲۰', parking: 'محوطه گمرک و بازار قدیم' },
      { name: 'محور گمرک و بنادر صیادی', safety: '۸۹٪', traffic: 'روان', rushHours: '۷ الی ۹', parking: 'محوطه اسکله تجاری' },
    ],
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 mb-2">
            <Building2 className="w-3.5 h-3.5 text-teal-700" />
            پایش محله‌محور، ساعات اوج ترافیک و پارکینگ‌ها
          </div>
          <h2 className="text-xl font-bold text-slate-900">گزارش‌های بلادرنگ ترافیک شهری، پیک تردد و مکان‌های پارک خودرو</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            اطلاعات دقیق محلات بندرعباس، شهرک پیامبر اعظم و شهرستان‌های استان هرمزگان.
          </p>
          {onOpenCityRouting && (
            <button
              type="button"
              onClick={onOpenCityRouting}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" />
              مسیریابی درون‌شهری بندرعباس (محلات، بلوار و کوچه)
            </button>
          )}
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
              ساعات اوج ترافیک و پارکینگ‌های شهرک پیامبر اعظم (مسکن مهر)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
              <div className="bg-white/10 p-4 rounded-xl border border-white/10 space-y-1">
                <div className="font-bold text-teal-300 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-400" />
                  ساعات اوج تردد (Rush Hours)
                </div>
                <div className="text-slate-200">صبح‌ها ۷ الی ۹ (سرویس‌های مدارس و کارمندان) و عصرها ۱۷ الی ۲۱ (بازارچه‌های خیابان ابراهیمی و بوستان نخل).</div>
              </div>
              <div className="bg-white/10 p-4 rounded-xl border border-white/10 space-y-1">
                <div className="font-bold text-teal-300 flex items-center gap-1.5">
                  <ParkingSquare className="w-4 h-4 text-sky-400" />
                  مکان‌های مناسب پارک خودرو
                </div>
                <div className="text-slate-200">محوطه مجتمع تجاری گامبرون، حاشیه عریض بلوار پیامبر اعظم و پارکینگ‌های باز بوستان نخل.</div>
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

              <div className="space-y-2 text-xs text-slate-700 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span><strong>ساعات اوج ترافیک:</strong> {d.rushHours}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ParkingSquare className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                  <span><strong>پارکینگ‌های مناسب:</strong> {d.parking}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
