/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Building2, Utensils, Coffee, Landmark, Sparkles, ShoppingBag, Wrench, Scissors, Flower2, Dog, Car } from 'lucide-react';

export function BusinessView() {
  const allBusinesses = [
    { name: 'رستوران سنتی شب‌های بندر', category: 'رستوران و غذاخوری', city: 'بندرعباس', desc: 'قلیه ماهی، میگو و غذاهای محلی خلیج فارس', icon: Utensils, color: 'text-amber-600 bg-amber-50' },
    { name: 'کافه و قهوه‌خانه ساحلی قشم', category: 'کافه و کافی‌شاپ', city: 'قشم', desc: 'چای کرک بندری، قهوه عربی و دسر سنتی', icon: Coffee, color: 'text-orange-600 bg-orange-50' },
    { name: 'بانک ملی مرکزی میناب', category: 'بانک و امور مالی', city: 'میناب', desc: 'خدمات بانکی، ارزی و تسهیلات تجاری', icon: Landmark, color: 'text-sky-600 bg-sky-50' },
    { name: 'مسجد جامع و تاریخی جزیره هرمز', category: 'مسجد و اماکن مذهبی', city: 'جزیره هرمز', desc: 'مسجد تاریخی با معماری اصیل اسلامی و بومی', icon: Building2, color: 'text-emerald-600 bg-emerald-50' },
    { name: 'سالن زیبایی و آرایشگاه صدف', category: 'سالن زیبایی', city: 'بندرعباس', desc: 'خدمات تخصصی آرایش، پیرایش و زیبایی بانوان', icon: Scissors, color: 'text-pink-600 bg-pink-50' },
    { name: 'پت‌شاپ و کلینیک دامپزشکی جاسک', category: 'پت‌شاپ و حیوانات', city: 'جاسک', desc: 'غذای حیوانات خانگی، لوازم و خدمات دامپزشکی', icon: Dog, color: 'text-violet-600 bg-violet-50' },
    { name: 'پارک و شهربازی گلستان', category: 'پارک و فضای سبز', city: 'بندرعباس', desc: 'بوستان تفریحی مجهز به وسایل بازی کودکان و پیست', icon: Sparkles, color: 'text-teal-600 bg-teal-50' },
    { name: 'گل‌فروشی و گیاهان تزیینی قشم', category: 'گل‌فروشی', city: 'قشم', desc: 'عرضه گل‌های طبیعی، گیاهان آپارتمانی و گل‌آرایی', icon: Flower2, color: 'text-rose-600 bg-rose-50' },
    { name: 'مرکز تعمیرات تخصصی موبایل خلیج فارس', category: 'تعمیرات موبایل', city: 'بندرعباس', desc: 'تعمیرات سخت‌افزاری و نرم‌افزاری انواع گوشی و تبلت', icon: Wrench, color: 'text-blue-600 bg-blue-50' },
    { name: 'تعمیرگاه تخصصی خودرو و تعویض روغنی', category: 'تعمیرات خودرو و تعویض روغن', city: 'بندر لنگه', desc: 'مکانیکی، تعویض روغن موتور و فیلتر، تنظیم موتور', icon: Car, color: 'text-indigo-600 bg-indigo-50' },
    { name: 'مجتمع طلا و جواهر کیش', category: 'طلا و جواهر', city: 'کیش', desc: 'بورس طلا، زیورآلات لوکس، سکه و جواهرات', icon: ShoppingBag, color: 'text-yellow-600 bg-yellow-50' },
    { name: 'بازار سنتی اوزی‌ها', category: 'بازار سنتی و صنایع دستی', city: 'بندرعباس', desc: 'ادویه‌جات اصیل، پارچه و صنایع دستی هرمزگان', icon: Building2, color: 'text-teal-700 bg-teal-50' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-800 mb-2">
          <Building2 className="w-3.5 h-3.5 text-sky-700" />
          کسب‌وکارها، اصناف و خدمات نام‌دار هرمزگان (Verified Businesses & Services)
        </div>
        <h2 className="text-xl font-bold text-slate-900">فهرست جامع رستوران‌ها، کافه‌ها، بانک‌ها، مساجد، سالن‌های زیبایی، پت‌شاپ‌ها و اصناف</h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          دسترسی به تمام مراکز تجاری، تفریحی، خدماتی و اصناف ثبت‌شده بدون هیچ‌گونه مقصود بدون نام.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {allBusinesses.map((b, i) => {
          const IconComponent = b.icon;
          return (
            <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 truncate max-w-[200px]">{b.name}</span>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">{b.city}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${b.color}`}>
                  <IconComponent className="w-4 h-4" />
                </div>
                <div className="text-xs font-semibold text-teal-700">{b.category}</div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{b.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
