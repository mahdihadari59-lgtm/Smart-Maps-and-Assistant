/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Settings, CheckCircle2, User, Database, ShieldCheck, Mail, Key, Activity, Layers, RefreshCw } from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';

interface SettingsViewProps {
  user: FirebaseUser | null;
  authLoading: boolean;
  recordsCount: number;
  logsCount: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onResetDemo: () => void;
}

export function SettingsView({
  user,
  authLoading,
  recordsCount,
  logsCount,
  onSignIn,
  onSignOut,
  onResetDemo,
}: SettingsViewProps) {
  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-gradient-to-l from-slate-900 to-teal-950 text-white border border-slate-800 rounded-2xl p-6 shadow-md">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-800/80 text-teal-100 mb-2">
          <Settings className="w-3.5 h-3.5 text-teal-300" />
          تنظیمات سامانه و پروفایل کاربری (User Account & Database Profile)
        </div>
        <h2 className="text-xl font-bold">اطلاعات واقعی حساب کاربری و پایگاه داده هرمزگان هوشمند</h2>
        <p className="text-xs text-slate-300 mt-1">مدیریت اتصال به پایگاه داده ابری (Cloud SQL / PostgreSQL) و حساب کاربری امن فایربیس</p>
      </div>

      {/* User Account Card with Real DB Information */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-lg shadow-inner">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="User Avatar" className="w-12 h-12 rounded-full object-cover" />
              ) : (
                <User className="w-6 h-6 text-teal-700" />
              )}
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                {user?.displayName || user?.email || 'کاربر مهمان (Guest Preview)'}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {user ? `شناسه یکتا (UID): ${user.uid.slice(0, 12)}...` : 'حالت پیش‌نمایش محلی (Local Offline Preview)'}
              </div>
            </div>
          </div>
          <div>
            {user ? (
              <button
                onClick={onSignOut}
                className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl transition border border-rose-200 cursor-pointer"
              >
                خروج از حساب
              </button>
            ) : (
              <button
                onClick={onSignIn}
                disabled={authLoading}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-xl transition shadow-sm cursor-pointer disabled:opacity-50"
              >
                {authLoading ? 'در حال اتصال...' : 'ورود با گوگل (Google Sign-In)'}
              </button>
            )}
          </div>
        </div>

        {/* Real DB & Account Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <Mail className="w-4 h-4 text-teal-600" />
              <span>پست الکترونیک حساب:</span>
            </div>
            <div className="text-sm font-mono text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 truncate">
              {user?.email || 'وارد نشده (بدون احراز هویت ابری)'}
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>وضعیت احراز هویت ابری:</span>
            </div>
            <div className="text-sm font-semibold text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 flex items-center justify-between">
              <span>{user ? 'متصل و تأییدشده (Authenticated)' : 'حالت آفلاین / مهمان'}</span>
              <span className={`w-2.5 h-2.5 rounded-full ${user ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`}></span>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <Database className="w-4 h-4 text-teal-600" />
              <span>پایگاه داده ابری (Cloud SQL / PostgreSQL):</span>
            </div>
            <div className="text-sm font-semibold text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 flex items-center justify-between">
              <span>{recordsCount} رکورد فعال همگام‌سازی شده</span>
              <span className="text-xs font-mono text-teal-700 bg-teal-50 px-2 py-0.5 rounded">همگام</span>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <Activity className="w-4 h-4 text-teal-600" />
              <span>گزارش‌های انطباق و ایزولاسیون (Enrichment Logs):</span>
            </div>
            <div className="text-sm font-semibold text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 flex items-center justify-between">
              <span>{logsCount} رویداد ثبت‌شده</span>
              <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">فعال</span>
            </div>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between border-t border-slate-100">
          <div className="text-xs text-slate-500">
            بازنشانی داده‌ها به حالت پیش‌فرض هرمزگان (در صورت نیاز به پاکسازی و لود مجدد)
          </div>
          <button
            onClick={onResetDemo}
            className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold rounded-xl transition border border-amber-200 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            بازنشانی داده‌های پیش‌فرض
          </button>
        </div>
      </div>

      {/* Backend API Key & Cloud Database Configuration Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Key className="w-4 h-4 text-teal-600" />
          <span>پیکربندی کلید API و اتصال پایگاه داده ابری (Backend Env & API Key)</span>
        </h3>
        <p className="text-xs text-slate-500">
          کلید اتصال هوش مصنوعی Gemini و مشخصات اتصال پایگاه داده ابری (PostgreSQL/Cloud SQL) را در محیط بک‌اند مدیریت کنید.
        </p>

        <div className="space-y-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
            <label className="block text-xs font-bold text-slate-700">کلید اتصال Gemini API (ذخیره در متغیر محیطی بک‌اند):</label>
            <div className="flex gap-2">
              <input
                type="password"
                id="apiKeyInput"
                placeholder="لطفاً کلید API خود را وارد کنید (AIzaSy...)"
                className="flex-1 text-xs font-mono bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                onClick={async () => {
                  const input = document.getElementById('apiKeyInput') as HTMLInputElement;
                  if (!input || !input.value.trim()) {
                    alert('لطفاً یک کلید معتبر وارد کنید.');
                    return;
                  }
                  try {
                    const res = await fetch('/api/settings/key', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ apiKey: input.value.trim() }),
                    });
                    const data = await res.json();
                    if (res.ok) {
                      alert('کلید API با موفقیت در بک‌اند ذخیره و فعال شد.');
                      input.value = '';
                    } else {
                      alert(data.error || 'خطا در ذخیره کلید API');
                    }
                  } catch (err) {
                    alert('خطای ارتباطی با سرور.');
                  }
                }}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
              >
                ذخیره و تست کلید
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
              <div className="text-xs font-bold text-slate-700">هاست پایگاه داده ابری (Cloud SQL Host):</div>
              <div className="text-xs font-mono text-slate-800 bg-white px-3 py-2 rounded-lg border border-slate-200">
                127.0.0.1 (PostgreSQL / SQLite Cloud Mode)
              </div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
              <div className="text-xs font-bold text-slate-700">نام دیتابیس ابری (Database Name):</div>
              <div className="text-xs font-mono text-slate-800 bg-white px-3 py-2 rounded-lg border border-slate-200">
                hormozgan_offline_rag.db / hormozgan_master_final.db
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* System Settings Cards */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Layers className="w-4 h-4 text-teal-600" />
          <span>پیکربندی هوش مصنوعی و موتورهای پردازشی</span>
        </h3>

        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="text-sm font-bold text-slate-900">مدل استدلال و تولید متن (Gemini)</div>
            <div className="text-xs text-slate-500 mt-0.5">مدل فعال پیش‌فرض: Gemini Flash Lite / 4 Hydrogen</div>
          </div>
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            متصل و فعال
          </span>
        </div>

        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="text-sm font-bold text-slate-900">موتور مسیریابی و گراف</div>
            <div className="text-xs text-slate-500 mt-0.5">الگوریتم بهینه‌سازی 2-opt و گراف دانش محلی</div>
          </div>
          <span className="text-xs font-mono bg-teal-50 text-teal-800 px-3 py-1 rounded-full font-semibold">فعال (بندرعباس)</span>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-slate-900">زبان و جهت نمایش</div>
            <div className="text-xs text-slate-500 mt-0.5">فارسی راست‌به‌چپ (RTL) با اتمسفر ساحلی جنوب</div>
          </div>
          <span className="text-xs font-mono bg-slate-100 text-slate-800 px-3 py-1 rounded-full font-semibold">فارسی (IR)</span>
        </div>
      </div>
    </div>
  );
}
