/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PhoneCall, ShieldAlert, LifeBuoy, Flame, BellRing } from 'lucide-react';

export function EmergencyView() {
  const contacts = [
    { title: 'فوریت‌های پلیس (Police)', number: '110', icon: ShieldAlert, desc: 'رسیدگی به حوادث انتظامی، امنیت جاده‌ای و گزارش سرقت' },
    { title: 'اورژانس پزشکی (Ambulance)', number: '115', icon: PhoneCall, desc: 'اعزام آمبولانس، خدمات اورژانس و ترومای جاده‌ای' },
    { title: 'سازمان آتش‌نشانی (Fire Dept)', number: '125', icon: Flame, desc: 'اطفاء حریق، سوانح رانندگی و امداد و نجات شهری' },
    { title: 'امداد و نجات دریایی (Maritime Rescue)', number: '1550', icon: LifeBuoy, desc: 'حوادث دریایی در خلیج فارس، شناورها و اسکله‌های مسافربری' },
    { title: 'پلیس راه استان هرمزگان', number: '076-2182', icon: BellRing, desc: 'گزارش تصادفات جاده‌ای و وضعیت راه‌های مواصلاتی' },
  ];

  const handleCall = (num: string) => {
    window.location.href = `tel:${num}`;
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-800 mb-2">
          <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
          تماس اضطراری سریع (Emergency Dispatch Hub)
        </div>
        <h2 className="text-xl font-bold text-slate-900">دسترسی سریع به مراکز امدادی، پلیس و نجات دریایی هرمزگان</h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          شماره‌های حیاتی امداد و نجات برای مسافران، رانندگان و ساکنان ساحلی خلیج فارس.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {contacts.map((c, i) => {
          const Icon = c.icon;
          return (
            <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs flex flex-col justify-between">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-sm font-bold text-slate-900">{c.title}</div>
                <div className="text-2xl font-mono font-extrabold text-red-700">{c.number}</div>
                <p className="text-xs text-slate-600">{c.desc}</p>
              </div>

              <button
                type="button"
                onClick={() => handleCall(c.number)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                <PhoneCall className="w-4 h-4" />
                تماس فوری ({c.number})
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
