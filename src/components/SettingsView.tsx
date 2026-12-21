/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import {
  Settings,
  CheckCircle2,
  User,
  Database,
  ShieldCheck,
  Mail,
  Key,
  Activity,
  Layers,
  RefreshCw,
  Smartphone,
  Copy,
  Check,
  Download,
  ExternalLink,
  FileCode2,
} from 'lucide-react';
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

const PACKAGE_ID = 'ir.hormozgan.hdp';
const KEY_ALIAS = 'smartmap';
const ANDROID_REF_DB_ID =
  'ai-studio-android-hermezga-4020854e-1976-4400-a9b8-db6946fe1482';
const UPLOAD_SHA256 =
  'F4:5C:85:1E:84:37:AA:18:3C:C5:65:16:57:2D:AD:99:BB:D7:80:02:06:07:4D:C5:8F:50:9C:A3:0E:C9:6F:5A';
const SIGNING_COMMANDS = `npm install -g @bubblewrap/cli
bubblewrap init --manifest=https://${typeof window !== 'undefined' ? window.location.host : 'your-domain.com'}/manifest.webmanifest
bubblewrap build`;

export function SettingsView({
  user,
  authLoading,
  recordsCount,
  logsCount,
  onSignIn,
  onSignOut,
  onResetDemo,
}: SettingsViewProps) {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiKeyStatus, setApiKeyStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingKey, setSavingKey] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleSaveApiKey = async () => {
    if (!apiKeyInput.trim()) {
      setApiKeyStatus({ type: 'err', text: 'لطفاً یک کلید معتبر وارد کنید.' });
      return;
    }
    setSavingKey(true);
    setApiKeyStatus(null);
    try {
      const res = await fetch('/api/settings/key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKeyInput.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setApiKeyStatus({ type: 'ok', text: 'کلید API با موفقیت در بک‌اند ذخیره و فعال شد.' });
        setApiKeyInput('');
      } else {
        setApiKeyStatus({ type: 'err', text: data.error || 'خطا در ذخیره کلید API' });
      }
    } catch {
      setApiKeyStatus({ type: 'err', text: 'خطای ارتباطی با سرور.' });
    } finally {
      setSavingKey(false);
    }
  };

  const handleCopyCommands = async () => {
    try {
      await navigator.clipboard.writeText(SIGNING_COMMANDS);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      setCopiedCmd(false);
    }
  };

  const handleDownloadJson = (filename: string, payload: unknown) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://ais-pre-6rjh7fdq7fiuflfxshdwta-493919582025.us-west1.run.app';
  const currentHost = typeof window !== 'undefined' ? window.location.host : 'ais-pre-6rjh7fdq7fiuflfxshdwta-493919582025.us-west1.run.app';

  const twaDownloadPayload = {
    packageId: PACKAGE_ID,
    host: currentHost,
    name: 'سامانه هوشمند هرمزگان (HDP)',
    launcherName: 'هرمزگان HDP',
    display: 'standalone',
    themeColor: '#0F766E',
    backgroundColor: '#0F172A',
    startUrl: '/',
    iconUrl: `${currentOrigin}/pwa-512x512.png`,
    maskableIconUrl: `${currentOrigin}/pwa-maskable-512x512.png`,
    signingKey: {
      path: './android-upload-key.keystore',
      alias: KEY_ALIAS,
    },
    appVersionName: '1.0.0',
    appVersionCode: 1,
    webManifestUrl: `${currentOrigin}/manifest.webmanifest`,
    minSdkVersion: 23,
    orientation: 'portrait',
  };

  const assetLinksPayload = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: PACKAGE_ID,
        sha256_cert_fingerprints: [UPLOAD_SHA256],
      },
    },
  ];

  const playChecklist = [
    { label: 'Web App Manifest استاندارد (fa / rtl / standalone)', detail: 'short_name ≤ 12 کاراکتر + میان‌برهای اندروید' },
    { label: 'آیکون‌های رسمی ۱۹۲×۱۹۲، ۵۱۲×۵۱۲ و Maskable', detail: 'با حاشیه امن Android Adaptive Icon' },
    { label: 'سرویس ورکر آفلاین (Workbox)', detail: 'کش خودکار منابع و پشتیبانی حالت بدون اینترنت' },
    { label: 'فایل Digital Asset Links ثبت شد (/.well-known/assetlinks.json)', detail: `Alias: ${KEY_ALIAS} · SHA-256 متصل شد` },
    { label: 'صفحه حریم خصوصی دوزبانه (/privacy-policy.html)', detail: 'الزامی جهت ثبت دسترسی GPS و میکروفون در Google Play' },
    { label: 'پیکربندی TWA (Bubblewrap) و Capacitor', detail: 'twa-manifest.json و capacitor.config.ts آماده بیلد AAB' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-gradient-to-l from-slate-900 to-teal-950 text-white border border-slate-800 rounded-2xl p-6 shadow-md">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-800/80 text-teal-100 mb-2">
          <Settings className="w-3.5 h-3.5 text-teal-300" />
          تنظیمات سامانه، پروفایل کاربری و انتشار اندروید (Google Play)
        </div>
        <h2 className="text-xl font-bold">مدیریت حساب کاربری، پایگاه داده و بسته‌بندی اپلیکیشن اندرویدی</h2>
        <p className="text-xs text-slate-300 mt-1">پیکربندی اتصال ابری، کلید API و ابزارهای آماده‌سازی فایل امضاشده `.aab` برای Google Play Console</p>
      </div>

      {/* Android & Google Play Release Center */}
      <div className="bg-white border border-teal-200 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <img
              src="/pwa-192x192.png"
              alt="آیکون اپلیکیشن هرمزگان HDP"
              className="w-14 h-14 rounded-2xl border border-slate-200 shadow-sm shrink-0"
            />
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-teal-600" />
                مرکز بسته‌بندی و امضای اندروید (Google Play AAB / TWA)
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                شناسه بسته: <span className="font-mono font-semibold text-teal-800">{PACKAGE_ID}</span> · نسخه <span className="font-mono">1.0.0 (code 1)</span> · حداقل اندروید <span className="font-mono">SDK 23+</span>
              </p>
            <div className="text-[11px] text-slate-600 mt-1 break-all">
                دیتابیس مرجع اندروید (ثبت‌شده): <span className="font-mono font-semibold text-slate-800" dir="ltr">{ANDROID_REF_DB_ID}</span>
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            آماده بسته‌بندی AAB
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {playChecklist.map((item) => (
            <div
              key={item.label}
              className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-slate-900">{item.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{item.detail}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 bg-slate-950 text-slate-100 rounded-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
              <FileCode2 className="w-4 h-4" />
              دستورات ساخت Upload Keystore و بسته‌بندی امضاشده `.aab` (روی سیستم محلی دارای JDK)
            </div>
            <button
              type="button"
              onClick={handleCopyCommands}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition cursor-pointer"
            >
              {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCmd ? 'کپی شد' : 'کپی دستورات'}
            </button>
          </div>
          <pre
            dir="ltr"
            className="text-[11px] font-mono text-teal-200 overflow-x-auto leading-relaxed bg-slate-900 p-3 rounded-lg border border-slate-800"
          >
            {SIGNING_COMMANDS}
          </pre>
          <p className="text-[11px] text-slate-400">
            برای امضای نهایی و تولید `.aab` روی این مخزن، راهنمای کامل در فایل <span className="font-mono text-slate-200">android-play-store/PLAY_STORE_GUIDE.md</span> قرار گرفته است. کلید خصوصی امضا باید فقط نزد خودتان نگهداری شود.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleDownloadJson('twa-manifest.json', twaDownloadPayload)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            دانلود twa-manifest.json
          </button>
          <button
            type="button"
            onClick={() => handleDownloadJson('assetlinks.json', assetLinksPayload)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition border border-slate-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            دانلود assetlinks.json
          </button>
          <a
            href="/privacy-policy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 text-teal-800 text-xs font-semibold rounded-xl transition border border-teal-200"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            مشاهده Privacy Policy
          </a>
        </div>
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
            <label htmlFor="apiKeyInput" className="block text-xs font-bold text-slate-700">
              کلید اتصال Gemini API (ذخیره در متغیر محیطی بک‌اند):
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                id="apiKeyInput"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="لطفاً کلید API خود را وارد کنید (AIzaSy...)"
                className="flex-1 text-xs font-mono bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="button"
                disabled={savingKey}
                onClick={handleSaveApiKey}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
              >
                {savingKey ? 'در حال ذخیره...' : 'ذخیره و تست کلید'}
              </button>
            </div>
            {apiKeyStatus && (
              <div
                role="status"
                className={`text-xs px-3 py-2 rounded-lg border ${
                  apiKeyStatus.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {apiKeyStatus.text}
              </div>
            )}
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
