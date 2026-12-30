/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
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
  Mic,
  Save,
  Volume2,
  Globe,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import { useAuth } from '../context/AuthContext.tsx';
import { getGoogleAdsConfig } from '../utils/googleAds.ts';
import { getGoogleAnalyticsConfig } from '../utils/googleAnalytics.ts';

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
  const { getFreshToken } = useAuth();
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Voice Assistants Environment Configuration
  const [voiceCfg, setVoiceCfg] = useState({
    liveEnabled: true,
    liveModel: 'gemini-3.8-live',
    transcribeModel: 'gemini-3.5-transcribe',
    defaultVoice: 'Zephyr',
    systemLanguage: 'fa-IR',
    timeoutMs: 12000,
    maxAudioMb: 10,
    wsPath: '/api/live-ws',
    geminiConfigured: false,
    allowedVoices: ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'],
    allowedLiveModels: ['gemini-3.8-live', 'gemini-3.5-live'],
    allowedTranscribeModels: ['gemini-3.5-transcribe', 'gemini-3.1-flash-lite'],
    allowedLanguages: ['fa-IR', 'en-US', 'ar-SA', 'de-DE', 'fr-FR'],
  });
  const [savingVoice, setSavingVoice] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedVoiceEnv, setCopiedVoiceEnv] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/settings/voice')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setVoiceCfg((prev) => ({ ...prev, ...data }));
      })
      .catch(() => {
        // Keep defaults when backend is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveVoiceConfig = async () => {
    setSavingVoice(true);
    setVoiceStatus(null);
    try {
      const token = await getFreshToken();
      if (!token) {
        setVoiceStatus({
          type: 'err',
          text: 'برای ذخیره تنظیمات سرور، ابتدا با حساب گوگل تأییدشده وارد شوید.',
        });
        setSavingVoice(false);
        return;
      }
      const res = await fetch('/api/settings/voice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          liveEnabled: voiceCfg.liveEnabled,
          liveModel: voiceCfg.liveModel,
          transcribeModel: voiceCfg.transcribeModel,
          defaultVoice: voiceCfg.defaultVoice,
          systemLanguage: voiceCfg.systemLanguage,
          timeoutMs: Number(voiceCfg.timeoutMs),
          maxAudioMb: Number(voiceCfg.maxAudioMb),
        }),
      });
      const data = await res.json();
      if (res.ok && data?.config) {
        setVoiceCfg((prev) => ({ ...prev, ...data.config }));
        setVoiceStatus({
          type: 'ok',
          text: 'متغیرهای محیطی دستیارهای صوتی با موفقیت در بک‌اند اعمال شد.',
        });
      } else {
        setVoiceStatus({
          type: 'err',
          text: data?.error || 'خطا در ذخیره تنظیمات دستیارهای صوتی.',
        });
      }
    } catch {
      setVoiceStatus({ type: 'err', text: 'خطای ارتباط با سرور برای ذخیره تنظیمات صوتی.' });
    } finally {
      setSavingVoice(false);
    }
  };

  const voiceEnvSnippet = `VOICE_LIVE_ENABLED=${voiceCfg.liveEnabled}
GEMINI_LIVE_MODEL=${voiceCfg.liveModel}
GEMINI_TRANSCRIBE_MODEL=${voiceCfg.transcribeModel}
VOICE_DEFAULT_NAME=${voiceCfg.defaultVoice}
VOICE_SYSTEM_LANGUAGE=${voiceCfg.systemLanguage}
VOICE_AUDIO_TIMEOUT_MS=${voiceCfg.timeoutMs}
VOICE_MAX_AUDIO_MB=${voiceCfg.maxAudioMb}
VOICE_LIVE_WS_PATH=${voiceCfg.wsPath}
VITE_VOICE_DEFAULT_LANG=${voiceCfg.systemLanguage}
VITE_VOICE_DEFAULT_PRESET=${voiceCfg.defaultVoice}
VITE_VOICE_DEFAULT_RATE=1.0
VITE_VOICE_LIVE_WS_PATH=${voiceCfg.wsPath}`;

  const handleCopyVoiceEnv = async () => {
    try {
      await navigator.clipboard.writeText(voiceEnvSnippet);
      setCopiedVoiceEnv(true);
      setTimeout(() => setCopiedVoiceEnv(false), 2000);
    } catch {
      setCopiedVoiceEnv(false);
    }
  };

  // ElevenLabs Neural TTS (API key lives strictly server-side in process.env)
  const [elevenCfg, setElevenCfg] = useState({
    configured: false,
    voiceId: 'JBFqnCBsd6RMkjVDRZzb',
    modelId: 'eleven_multilingual_v2',
    stability: 0.5,
    similarityBoost: 0.75,
    timeoutMs: 15000,
    allowedModels: ['eleven_multilingual_v2', 'eleven_flash_v2_5', 'eleven_turbo_v2_5'],
  });
  const [elevenVoices, setElevenVoices] = useState<
    Array<{ voiceId: string; name: string; category: string }>
  >([]);
  const [loadingVoices, setLoadingVoices] = useState(false);
  const [savingEleven, setSavingEleven] = useState(false);
  const [testingEleven, setTestingEleven] = useState(false);
  const [elevenStatus, setElevenStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [copiedElevenEnv, setCopiedElevenEnv] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/settings/elevenlabs')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setElevenCfg((prev) => ({ ...prev, ...data }));
      })
      .catch(() => {
        // Ignore offline errors
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLoadElevenVoices = async () => {
    setLoadingVoices(true);
    setElevenStatus(null);
    try {
      const res = await fetch('/api/elevenlabs/voices');
      const data = await res.json();
      if (res.ok && Array.isArray(data.voices)) {
        setElevenVoices(data.voices);
        setElevenStatus({
          type: 'ok',
          text: `${data.voices.length} صدا از حساب ElevenLabs بارگذاری شد.`,
        });
      } else {
        setElevenStatus({
          type: 'err',
          text: data?.error || 'دریافت فهرست صداها ناموفق بود.',
        });
      }
    } catch {
      setElevenStatus({ type: 'err', text: 'خطای ارتباط با سرور برای دریافت صداها.' });
    } finally {
      setLoadingVoices(false);
    }
  };

  const handleSaveElevenConfig = async () => {
    setSavingEleven(true);
    setElevenStatus(null);
    try {
      const token = await getFreshToken();
      if (!token) {
        setElevenStatus({
          type: 'err',
          text: 'برای ذخیره تنظیمات ElevenLabs، ابتدا با حساب گوگل تأییدشده وارد شوید.',
        });
        setSavingEleven(false);
        return;
      }
      const res = await fetch('/api/settings/elevenlabs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          voiceId: elevenCfg.voiceId.trim(),
          modelId: elevenCfg.modelId,
          stability: Number(elevenCfg.stability),
          similarityBoost: Number(elevenCfg.similarityBoost),
          timeoutMs: Number(elevenCfg.timeoutMs),
        }),
      });
      const data = await res.json();
      if (res.ok && data?.config) {
        setElevenCfg((prev) => ({ ...prev, ...data.config }));
        setElevenStatus({
          type: 'ok',
          text: 'تنظیمات ElevenLabs با موفقیت در سرور ذخیره شد.',
        });
      } else {
        setElevenStatus({
          type: 'err',
          text: data?.error || 'ذخیره تنظیمات ElevenLabs ناموفق بود.',
        });
      }
    } catch {
      setElevenStatus({ type: 'err', text: 'خطای ارتباط با سرور.' });
    } finally {
      setSavingEleven(false);
    }
  };

  const handleTestElevenTts = async () => {
    setTestingEleven(true);
    setElevenStatus(null);
    try {
      const res = await fetch('/api/tts/elevenlabs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: 'به سامانه هوشمند هرمزگان خوش آمدید. ارتباط صوتی ElevenLabs با موفقیت برقرار است.',
          voiceId: elevenCfg.voiceId.trim(),
          modelId: elevenCfg.modelId,
          stability: Number(elevenCfg.stability),
          similarityBoost: Number(elevenCfg.similarityBoost),
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setElevenStatus({
          type: 'err',
          text: errData?.error || 'پخش آزمایشی ElevenLabs ناموفق بود.',
        });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      await audio.play();
      setElevenStatus({
        type: 'ok',
        text: 'نمونه صوتی فارسی با موفقیت از طریق ElevenLabs پخش شد.',
      });
    } catch {
      setElevenStatus({
        type: 'err',
        text: 'خطا در پخش آزمایشی صوتی ElevenLabs.',
      });
    } finally {
      setTestingEleven(false);
    }
  };

  const elevenEnvSnippet = `ELEVENLABS_API_KEY=replace_with_your_ElevenLabs_API_key
ELEVENLABS_VOICE_ID=${elevenCfg.voiceId}
ELEVENLABS_MODEL_ID=${elevenCfg.modelId}
ELEVENLABS_STABILITY=${elevenCfg.stability}
ELEVENLABS_SIMILARITY_BOOST=${elevenCfg.similarityBoost}
ELEVENLABS_TIMEOUT_MS=${elevenCfg.timeoutMs}`;

  const handleCopyElevenEnv = async () => {
    try {
      await navigator.clipboard.writeText(elevenEnvSnippet);
      setCopiedElevenEnv(true);
      setTimeout(() => setCopiedElevenEnv(false), 2000);
    } catch {
      setCopiedElevenEnv(false);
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
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-700">
                مدیریت امن کلید اتصال هوش مصنوعی (Server-Side Secrets)
              </div>
              <span
                className={`text-xs font-semibold ${
                  voiceCfg.geminiConfigured ? 'text-emerald-700' : 'text-amber-800'
                }`}
              >
                {voiceCfg.geminiConfigured ? 'فعال روی سرور' : 'تنظیم‌نشده روی سرور'}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              برای حفظ امنیت، ورود کلید API در مرورگر غیرفعال است. کلیدهای محرمانه تنها از طریق متغیرهای محیطی امن سرور (<span className="font-mono">Secrets / .env</span>) مدیریت می‌شوند و هرگز به کلاینت ارسال نمی‌شوند.
            </p>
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

      {/* Voice Assistants Environment Variables Card */}
      <div className="bg-white border border-indigo-200 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Mic className="w-4 h-4 text-indigo-600" />
              <span>تنظیمات متغیرهای محیطی دستیارهای صوتی (Voice Env Settings)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              مدل صوتی زنده، تبدیل صدا به متن (STT)، صدای پیش‌فرض، زبان و محدودیت‌های فایل صوتی بدون نمایش کلیدهای محرمانه
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              voiceCfg.geminiConfigured
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {voiceCfg.geminiConfigured ? 'کلید Gemini فعال است' : 'کلید Gemini نیاز به تنظیم دارد'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <label className="block text-[11px] font-bold text-slate-700">
              وضعیت دستیار صوتی زنده (<span className="font-mono">VOICE_LIVE_ENABLED</span>)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={voiceCfg.liveEnabled}
                onChange={(e) => setVoiceCfg((prev) => ({ ...prev, liveEnabled: e.target.checked }))}
                className="w-4 h-4 accent-indigo-600 rounded"
              />
              {voiceCfg.liveEnabled ? 'فعال (متصل به WebSocket)' : 'غیرفعال'}
            </label>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <label htmlFor="voiceLiveModel" className="block text-[11px] font-bold text-slate-700">
              مدل صوتی زنده (<span className="font-mono">GEMINI_LIVE_MODEL</span>)
            </label>
            <select
              id="voiceLiveModel"
              value={voiceCfg.liveModel}
              onChange={(e) => setVoiceCfg((prev) => ({ ...prev, liveModel: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {voiceCfg.allowedLiveModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <label htmlFor="voiceTranscribeModel" className="block text-[11px] font-bold text-slate-700">
              مدل تبدیل صدا به متن (<span className="font-mono">GEMINI_TRANSCRIBE_MODEL</span>)
            </label>
            <select
              id="voiceTranscribeModel"
              value={voiceCfg.transcribeModel}
              onChange={(e) => setVoiceCfg((prev) => ({ ...prev, transcribeModel: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {voiceCfg.allowedTranscribeModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <label htmlFor="voiceDefaultName" className="block text-[11px] font-bold text-slate-700">
              صدای پیش‌فرض (<span className="font-mono">VOICE_DEFAULT_NAME</span>)
            </label>
            <select
              id="voiceDefaultName"
              value={voiceCfg.defaultVoice}
              onChange={(e) => setVoiceCfg((prev) => ({ ...prev, defaultVoice: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {voiceCfg.allowedVoices.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <label htmlFor="voiceSystemLang" className="block text-[11px] font-bold text-slate-700">
              زبان پیش‌فرض (<span className="font-mono">VOICE_SYSTEM_LANGUAGE</span>)
            </label>
            <select
              id="voiceSystemLang"
              value={voiceCfg.systemLanguage}
              onChange={(e) => setVoiceCfg((prev) => ({ ...prev, systemLanguage: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {voiceCfg.allowedLanguages.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <label htmlFor="voiceTimeoutMs" className="block text-[11px] font-bold text-slate-700">
              مهلت پاسخ صوتی میلی‌ثانیه (<span className="font-mono">VOICE_AUDIO_TIMEOUT_MS</span>)
            </label>
            <input
              id="voiceTimeoutMs"
              type="number"
              min={3000}
              max={60000}
              step={1000}
              value={voiceCfg.timeoutMs}
              onChange={(e) =>
                setVoiceCfg((prev) => ({ ...prev, timeoutMs: Number(e.target.value) || 12000 }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <label htmlFor="voiceMaxAudioMb" className="block text-[11px] font-bold text-slate-700">
              سقف حجم فایل صوتی مگابایت (<span className="font-mono">VOICE_MAX_AUDIO_MB</span>)
            </label>
            <input
              id="voiceMaxAudioMb"
              type="number"
              min={1}
              max={25}
              value={voiceCfg.maxAudioMb}
              onChange={(e) =>
                setVoiceCfg((prev) => ({ ...prev, maxAudioMb: Number(e.target.value) || 10 }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 md:col-span-2">
            <div className="text-[11px] font-bold text-slate-700">
              مسیر WebSocket دستیار زنده (<span className="font-mono">VOICE_LIVE_WS_PATH</span>)
            </div>
            <div
              dir="ltr"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-800"
            >
              {voiceCfg.wsPath}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={savingVoice}
            onClick={handleSaveVoiceConfig}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {savingVoice ? 'در حال ذخیره...' : 'ذخیره و اعمال تنظیمات صوتی'}
          </button>

          <button
            type="button"
            onClick={handleCopyVoiceEnv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-200 cursor-pointer"
          >
            {copiedVoiceEnv ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedVoiceEnv ? 'متغیرها کپی شدند' : 'کپی بلوک .env صوتی'}
          </button>
        </div>

        {voiceStatus && (
          <div
            role="status"
            className={`text-xs px-3 py-2 rounded-lg border ${
              voiceStatus.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {voiceStatus.text}
          </div>
        )}

        <pre
          dir="ltr"
          className="text-[11px] font-mono text-indigo-100 bg-slate-950 p-3.5 rounded-xl overflow-x-auto leading-relaxed border border-slate-800"
        >
          {voiceEnvSnippet}
        </pre>
      </div>

      {/* ElevenLabs Neural Multilingual TTS Card */}
      <div className="bg-white border border-purple-200 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-purple-600" />
              <span>تنظیمات موتور صوتی عصبی ElevenLabs (Server-Side TTS)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              پخش صدای طبیعی فارسی و چندزبانه برای تور لیدر مجازی از طریق پراکسی امن بک‌اند. کلید <span className="font-mono">ELEVENLABS_API_KEY</span> فقط در متغیر محیطی سرور (Secrets / .env) تنظیم می‌شود.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              elevenCfg.configured
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {elevenCfg.configured ? 'متصل به سرور ElevenLabs' : 'کلید در Secrets تنظیم نشده'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <label htmlFor="elevenModelId" className="block text-[11px] font-bold text-slate-700">
              مدل چندزبانه (<span className="font-mono">ELEVENLABS_MODEL_ID</span>)
            </label>
            <select
              id="elevenModelId"
              value={elevenCfg.modelId}
              onChange={(e) => setElevenCfg((prev) => ({ ...prev, modelId: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              {elevenCfg.allowedModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 md:col-span-2">
            <label htmlFor="elevenVoiceId" className="block text-[11px] font-bold text-slate-700">
              شناسه صدای پیش‌فرض (<span className="font-mono">ELEVENLABS_VOICE_ID</span>)
            </label>
            <div className="flex flex-wrap gap-2">
              {elevenVoices.length > 0 ? (
                <select
                  value={elevenCfg.voiceId}
                  onChange={(e) => setElevenCfg((prev) => ({ ...prev, voiceId: e.target.value }))}
                  className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {elevenVoices.map((v) => (
                    <option key={v.voiceId} value={v.voiceId}>
                      {v.name} ({v.voiceId})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="elevenVoiceId"
                  type="text"
                  dir="ltr"
                  value={elevenCfg.voiceId}
                  onChange={(e) => setElevenCfg((prev) => ({ ...prev, voiceId: e.target.value }))}
                  className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              )}
              <button
                type="button"
                disabled={loadingVoices || !elevenCfg.configured}
                onClick={handleLoadElevenVoices}
                className="rounded-lg border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-900 transition hover:bg-purple-100 disabled:opacity-50 cursor-pointer"
              >
                {loadingVoices ? 'در حال دریافت...' : 'دریافت فهرست صداها'}
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <label htmlFor="elevenStability" className="block text-[11px] font-bold text-slate-700">
              پایداری صدا (<span className="font-mono">STABILITY</span>):{' '}
              <span className="font-mono">{elevenCfg.stability}</span>
            </label>
            <input
              id="elevenStability"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={elevenCfg.stability}
              onChange={(e) =>
                setElevenCfg((prev) => ({ ...prev, stability: Number(e.target.value) }))
              }
              className="w-full accent-purple-600"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <label htmlFor="elevenSimilarity" className="block text-[11px] font-bold text-slate-700">
              شباهت به صدا (<span className="font-mono">SIMILARITY</span>):{' '}
              <span className="font-mono">{elevenCfg.similarityBoost}</span>
            </label>
            <input
              id="elevenSimilarity"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={elevenCfg.similarityBoost}
              onChange={(e) =>
                setElevenCfg((prev) => ({ ...prev, similarityBoost: Number(e.target.value) }))
              }
              className="w-full accent-purple-600"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <label htmlFor="elevenTimeout" className="block text-[11px] font-bold text-slate-700">
              مهلت پاسخ میلی‌ثانیه (<span className="font-mono">TIMEOUT_MS</span>)
            </label>
            <input
              id="elevenTimeout"
              type="number"
              min={3000}
              max={45000}
              step={1000}
              value={elevenCfg.timeoutMs}
              onChange={(e) =>
                setElevenCfg((prev) => ({ ...prev, timeoutMs: Number(e.target.value) || 15000 }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={savingEleven}
            onClick={handleSaveElevenConfig}
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-purple-800 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {savingEleven ? 'در حال ذخیره...' : 'ذخیره تنظیمات ElevenLabs'}
          </button>

          <button
            type="button"
            disabled={testingEleven || !elevenCfg.configured}
            onClick={handleTestElevenTts}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2 text-xs font-bold text-purple-900 transition hover:bg-purple-100 disabled:opacity-50 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            {testingEleven ? 'در حال تولید صدا...' : 'تست پخش صوتی فارسی'}
          </button>

          <button
            type="button"
            onClick={handleCopyElevenEnv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-200 cursor-pointer"
          >
            {copiedElevenEnv ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedElevenEnv ? 'کپی شد' : 'کپی بلوک .env ElevenLabs'}
          </button>
        </div>

        {elevenStatus && (
          <div
            role="status"
            className={`text-xs px-3 py-2 rounded-lg border ${
              elevenStatus.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {elevenStatus.text}
          </div>
        )}

        <pre
          dir="ltr"
          className="text-[11px] font-mono text-purple-100 bg-slate-950 p-3.5 rounded-xl overflow-x-auto leading-relaxed border border-slate-800"
        >
          {elevenEnvSnippet}
        </pre>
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

      {/* Read-only Google Search Console, GA4 & Google Ads status card (no secret/ID inputs in UI) */}
      {(() => {
        const adsConfig = getGoogleAdsConfig();
        const webTools = getGoogleAnalyticsConfig();
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>کنسول جست‌وجوی گوگل، آمارگیر GA4 و گوگل ادز</span>
              </h3>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                سئو و فایل‌های ایندکس فعال
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/30 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">Google Search Console</span>
                  <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                    رایگان و آماده
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  فایل‌های <code dir="ltr" className="font-mono text-[11px]">robots.txt</code> و{' '}
                  <code dir="ltr" className="font-mono text-[11px]">sitemap.xml</code>، متاتگ‌های{' '}
                  <code dir="ltr" className="font-mono text-[11px]">index, follow</code> و URL کانونی فعال هستند.
                </p>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  کد تأیید متاتگ ({' '}
                  <code dir="ltr" className="font-mono">VITE_GOOGLE_SITE_VERIFICATION</code>):{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {webTools.searchConsoleVerificationEnabled ? 'متصل' : 'اختیاری'}
                  </strong>
                </div>
              </div>

              <div className="rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/60 dark:bg-sky-950/30 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">Google Analytics 4</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      webTools.gaEnabled
                        ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                        : 'bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200'
                    }`}
                  >
                    {webTools.gaEnabled ? 'متصل' : 'رایگان (G-...)'}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  ثبت آمار بازدید رایگان و رویدادها با تنظیم{' '}
                  <code dir="ltr" className="font-mono text-[11px]">VITE_GA_MEASUREMENT_ID</code>.
                </p>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  شناسه فعلی:{' '}
                  <span dir="ltr" className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {webTools.gaMeasurementId ?? 'تنظیم نشده'}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">Google Ads</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      adsConfig.enabled
                        ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                        : 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    {adsConfig.enabled ? 'متصل' : 'اختیاری (AW-...)'}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  ویژه تبلیغات پولی با{' '}
                  <code dir="ltr" className="font-mono text-[11px]">VITE_GOOGLE_ADS_ID</code> (مشترک روی{' '}
                  <code dir="ltr" className="font-mono text-[11px]">gtag.js</code>).
                </p>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  شناسه فعلی:{' '}
                  <span dir="ltr" className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {adsConfig.adsId ?? 'تنظیم نشده'}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3 text-xs">
              <div className="font-bold text-slate-800 dark:text-slate-100 mb-1">
                رویدادهای متصل‌شده برای GA4 و Google Ads
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                <span className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-mono">
                  page_view
                </span>
                <span className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-mono">
                  calculate_port_tariff
                </span>
                <span className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-mono">
                  export_port_tariff_csv
                </span>
                <span className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-mono">
                  start_gps_route
                </span>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
