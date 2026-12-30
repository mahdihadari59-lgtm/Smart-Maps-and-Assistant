/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import {
  Database,
  CheckCircle2,
  RefreshCw,
  HardDrive,
  Server,
  Cloud,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  LogIn,
  Clock,
  Layers,
} from 'lucide-react';
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import { useAuth } from '../context/AuthContext.tsx';

interface SqliteTableInfo {
  name: string;
  titleFa: string;
  rowCount: number;
  indexed: boolean;
}

interface SqliteDiagnosticsDto {
  engine: string;
  file: string;
  fileSizeBytes: number;
  journalMode: string;
  integrityCheck: string;
  lastOptimizedAt: string | null;
  indexCount: number;
  indexes: string[];
  tables: SqliteTableInfo[];
  totalRows: number;
}

interface PostgresDiagnosticsDto {
  connected: boolean;
  engine: string;
  tables: Array<{ name: string; titleFa: string; rowCount: number }>;
  totalRows: number;
  indexCount: number;
  indexes: string[];
  bandarLengehPoiCount: number;
  bandarAbbasPoiCount: number;
  lastError: string | null;
}

interface BandarLengehSummaryDto {
  corridorCount: number;
  articleCount: number;
  cameraCount: number;
  totalLengthKm: number;
  restrictedCount: number;
  lastUpdatedAt: string;
}

interface BandarAbbasDirectorySummaryDto {
  totalEntries: number;
  hospitalsCount: number;
  clinicsCount: number;
  doctorsCount: number;
  pharmaciesCount: number;
  dentalCount: number;
  medicalBuildingsCount: number;
  storesCount: number;
  bazaarsCount: number;
  hotelsCount: number;
  restaurantsCount: number;
  businessesCount: number;
  lastUpdatedAt: string;
}

interface DatabaseStatusResponse {
  ok: boolean;
  checkedAt: string;
  sqlite: SqliteDiagnosticsDto;
  postgres: PostgresDiagnosticsDto;
  bandarLengehSummary: BandarLengehSummaryDto;
  bandarAbbasSummary?: BandarLengehSummaryDto;
  bandarAbbasDirectorySummary?: BandarAbbasDirectorySummaryDto;
}

interface SyncOptimizeResponse extends DatabaseStatusResponse {
  optimizedAt: string;
  insertedBandarLengehPois: number;
  insertedBandarAbbasPois?: number;
  createdPostgresIndexes: number;
}

interface FirestoreStats {
  loading: boolean;
  publicTrafficReports: number | null;
  publicVoiceReports: number | null;
  userShortcuts: number | null;
  userLearnedWords: number | null;
  error: string | null;
}

function formatBytesFa(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '۰ بایت';
  if (bytes < 1024) return `${bytes.toLocaleString('fa-IR')} بایت`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} کیلوبایت`;
  return `${(kb / 1024).toFixed(2)} مگابایت`;
}

function formatShamsiDateTime(iso: string | null | undefined): string {
  if (!iso) return 'ثبت نشده';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'ثبت نشده';
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d);
  } catch {
    return d.toLocaleString('fa-IR');
  }
}

export function DatabaseView() {
  const { user, signInWithGoogle, getFreshToken } = useAuth();
  const [status, setStatus] = useState<DatabaseStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [firestoreStats, setFirestoreStats] = useState<FirestoreStats>({
    loading: true,
    publicTrafficReports: null,
    publicVoiceReports: null,
    userShortcuts: null,
    userLearnedWords: null,
    error: null,
  });

  const loadBackendStatus = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/database/status', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error('پاسخ نامعتبر از سرویس وضعیت پایگاه داده دریافت شد.');
      }
      const data = (await res.json()) as DatabaseStatusResponse;
      setStatus(data);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'برقراری ارتباط با سرویس پایگاه داده انجام نشد.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFirestoreStats = useCallback(async () => {
    setFirestoreStats((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const trafficQuery = query(
        collection(db, 'traffic_reports'),
        where('visibility', '==', 'public'),
        where('status', '==', 'active')
      );
      const voiceQuery = query(
        collection(db, 'voice_reports'),
        where('visibility', '==', 'public'),
        where('status', '==', 'active')
      );

      const [trafficCountSnap, voiceCountSnap] = await Promise.all([
        getCountFromServer(trafficQuery),
        getCountFromServer(voiceQuery),
      ]);

      let userShortcuts: number | null = null;
      let userLearnedWords: number | null = null;

      if (user) {
        const shortcutsQuery = query(
          collection(db, 'driver_voice_shortcuts'),
          where('ownerId', '==', user.uid)
        );
        const progressRef = doc(db, 'dialect_learning_progress', user.uid);
        const [shortcutsSnap, progressSnap] = await Promise.all([
          getCountFromServer(shortcutsQuery),
          getDoc(progressRef),
        ]);
        userShortcuts = shortcutsSnap.data().count;
        if (progressSnap.exists()) {
          const pData = progressSnap.data() as {
            masteredWordIds?: unknown;
            learnedWordsCount?: unknown;
          };
          if (typeof pData.learnedWordsCount === 'number') {
            userLearnedWords = pData.learnedWordsCount;
          } else if (Array.isArray(pData.masteredWordIds)) {
            userLearnedWords = pData.masteredWordIds.length;
          } else {
            userLearnedWords = 0;
          }
        } else {
          userLearnedWords = 0;
        }
      }

      setFirestoreStats({
        loading: false,
        publicTrafficReports: trafficCountSnap.data().count,
        publicVoiceReports: voiceCountSnap.data().count,
        userShortcuts,
        userLearnedWords,
        error: null,
      });
    } catch {
      setFirestoreStats({
        loading: false,
        publicTrafficReports: null,
        publicVoiceReports: null,
        userShortcuts: null,
        userLearnedWords: null,
        error: 'دریافت آمار زنده فضای ابری در حال حاضر امکان‌پذیر نیست.',
      });
    }
  }, [user]);

  useEffect(() => {
    void loadBackendStatus();
  }, [loadBackendStatus]);

  useEffect(() => {
    void loadFirestoreStats();
  }, [loadFirestoreStats]);

  const handleSyncAndOptimize = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }

    setOptimizing(true);
    setNotice(null);
    try {
      const token = await getFreshToken();
      if (!token) {
        setNotice({ type: 'error', text: 'برای اجرای بهینه‌سازی باید مجدداً وارد حساب خود شوید.' });
        return;
      }

      const res = await fetch('/api/database/sync-optimize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const payload = (await res.json()) as Partial<SyncOptimizeResponse> & { error?: string };
      if (!res.ok) {
        throw new Error(payload.error || 'اجرای همگام‌سازی و بهینه‌سازی ناموفق بود.');
      }

      setStatus({
        ok: true,
        checkedAt: payload.optimizedAt ?? new Date().toISOString(),
        sqlite: payload.sqlite!,
        postgres: payload.postgres!,
        bandarLengehSummary: payload.bandarLengehSummary!,
        bandarAbbasSummary: payload.bandarAbbasSummary,
        bandarAbbasDirectorySummary: payload.bandarAbbasDirectorySummary,
      });

      void loadFirestoreStats();

      const parts: string[] = ['بهینه‌سازی پایگاه داده محلی و مرکزی با موفقیت انجام شد'];
      if ((payload.createdPostgresIndexes ?? 0) > 0) {
        parts.push(`${payload.createdPostgresIndexes} ایندکس جدید ساخته شد`);
      }
      if ((payload.insertedBandarLengehPois ?? 0) > 0) {
        parts.push(`${payload.insertedBandarLengehPois} نقطه بندرلنگه همگام شد`);
      }
      if ((payload.insertedBandarAbbasPois ?? 0) > 0) {
        parts.push(`${payload.insertedBandarAbbasPois} نقطه بندرعباس همگام شد`);
      }
      if (
        (payload.insertedBandarLengehPois ?? 0) === 0 &&
        (payload.insertedBandarAbbasPois ?? 0) === 0
      ) {
        parts.push('تمام رکوردهای بندرلنگه و بندرعباس از قبل هماهنگ بودند');
      }
      setNotice({ type: 'success', text: `${parts.join(' — ')}.` });
    } catch (error) {
      setNotice({
        type: 'error',
        text:
          error instanceof Error ? error.message : 'خطا در اجرای همگام‌سازی و بهینه‌سازی پایگاه داده.',
      });
    } finally {
      setOptimizing(false);
    }
  };

  const sqlite = status?.sqlite;
  const postgres = status?.postgres;
  const bl = status?.bandarLengehSummary;
  const ba = status?.bandarAbbasSummary;
  const baDir = status?.bandarAbbasDirectorySummary;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header & Action Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800">
            <Database className="w-3.5 h-3.5 text-teal-700" />
            هماهنگی و بهینه‌سازی سه‌لایه پایگاه داده
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            مدیریت زنده SQLite، PostgreSQL و فضای ابری (بندرعباس و بندرلنگه)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            نمایش آمار واقعی جداول، دایرکتوری کامل شهرستان بندرعباس (پزشکان، بیمارستان‌ها، فروشگاه‌ها و کسب‌وکارها) و لایحه‌های ترافیکی دو شهرستان.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              void loadBackendStatus();
              void loadFirestoreStats();
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            بروزرسانی آمار
          </button>

          <button
            type="button"
            onClick={handleSyncAndOptimize}
            disabled={optimizing}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-60"
          >
            {user ? (
              <Sparkles className={`w-4 h-4 ${optimizing ? 'animate-pulse' : ''}`} />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            {optimizing
              ? 'در حال بهینه‌سازی...'
              : user
              ? 'همگام‌سازی و بهینه‌سازی پایگاه داده'
              : 'ورود برای بهینه‌سازی'}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{notice.text}</span>
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
        </div>
      )}

      {loadError && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">پایگاه داده محلی (SQLite)</span>
            <HardDrive className="w-4 h-4 text-teal-700" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {sqlite ? sqlite.totalRows.toLocaleString('fa-IR') : '—'}
          </div>
          <div className="text-[11px] text-slate-600 flex items-center justify-between">
            <span>{sqlite ? `${sqlite.indexCount.toLocaleString('fa-IR')} ایندکس فعال` : 'در حال دریافت'}</span>
            <span className="font-mono text-emerald-700">{sqlite?.journalMode?.toUpperCase() || ''}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">پایگاه داده مرکزی (PostgreSQL)</span>
            <Server className="w-4 h-4 text-indigo-700" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {postgres?.connected ? postgres.totalRows.toLocaleString('fa-IR') : 'غیرمتصل'}
          </div>
          <div className="text-[11px] text-slate-600 flex items-center justify-between">
            <span>
              {postgres?.connected
                ? `${postgres.indexCount.toLocaleString('fa-IR')} ایندکس`
                : postgres?.lastError || 'پیکربندی نشده'}
            </span>
            {postgres?.connected && (
              <span className="text-indigo-700 font-semibold tabular-nums">
                {postgres.bandarLengehPoiCount.toLocaleString('fa-IR')} لنگه •{' '}
                {postgres.bandarAbbasPoiCount.toLocaleString('fa-IR')} بندرعباس
              </span>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">دایرکتوری و لایحه بندرعباس / بندرلنگه</span>
            <Layers className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {baDir ? `${baDir.totalEntries.toLocaleString('fa-IR')} رکورد` : bl ? `${bl.corridorCount.toLocaleString('fa-IR')} محور` : '—'}
          </div>
          <div className="text-[11px] text-slate-600 flex items-center justify-between gap-2">
            <span className="tabular-nums">
              {baDir
                ? `${(baDir.hospitalsCount + baDir.clinicsCount).toLocaleString('fa-IR')} درمانی • ${baDir.doctorsCount.toLocaleString('fa-IR')} پزشک`
                : '—'}
            </span>
            <span className="tabular-nums text-amber-700 font-semibold">
              {ba && bl ? `${(ba.corridorCount + bl.corridorCount).toLocaleString('fa-IR')} محور` : ''}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">فضای ابری هم‌زمان (Firestore)</span>
            <Cloud className="w-4 h-4 text-sky-700" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {firestoreStats.loading
              ? '...'
              : firestoreStats.publicTrafficReports !== null && firestoreStats.publicVoiceReports !== null
              ? (firestoreStats.publicTrafficReports + firestoreStats.publicVoiceReports).toLocaleString('fa-IR')
              : '—'}
          </div>
          <div className="text-[11px] text-slate-600 flex items-center justify-between">
            <span>گزارش‌های عمومی فعال</span>
            <span className="text-sky-700 font-semibold tabular-nums">
              {user && firestoreStats.userShortcuts !== null
                ? `${firestoreStats.userShortcuts.toLocaleString('fa-IR')} میانبر صوتی`
                : 'بدون ورود'}
            </span>
          </div>
        </div>
      </div>

      {/* SQLite Tables Section */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">جداول فعال پایگاه داده محلی (SQLite Offline & RAG)</h3>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {sqlite
                ? `حجم فایل: ${formatBytesFa(sqlite.fileSizeBytes)} • سلامت داده: ${
                    sqlite.integrityCheck === 'ok' ? 'تاییدشده' : sqlite.integrityCheck
                  }`
                : 'در حال دریافت اطلاعات...'}
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              آخرین بهینه‌سازی: {formatShamsiDateTime(sqlite?.lastOptimizedAt)}
            </span>
            {sqlite && (
              <span className="font-mono font-bold text-emerald-700">
                {sqlite.journalMode.toUpperCase()}
              </span>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">عنوان جدول</th>
                <th className="px-5 py-3">شناسه فنی</th>
                <th className="px-5 py-3">تعداد رکورد واقعی</th>
                <th className="px-5 py-3">وضعیت ایندکس</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {(sqlite?.tables ?? []).map((t) => (
                <tr key={t.name} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3.5 font-bold text-slate-900">{t.titleFa}</td>
                  <td className="px-5 py-3.5 font-mono text-[11px] text-slate-500">{t.name}</td>
                  <td className="px-5 py-3.5 font-bold tabular-nums text-slate-900">
                    {t.rowCount.toLocaleString('fa-IR')}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        t.indexed ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${t.indexed ? 'text-emerald-600' : 'text-slate-400'}`}
                      />
                      {t.indexed ? 'ایندکس‌شده و بهینه' : 'فعال'}
                    </span>
                  </td>
                </tr>
              ))}
              {!loading && (sqlite?.tables?.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-6 text-center text-slate-500">
                    جدولی دریافت نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {sqlite && sqlite.indexes.length > 0 && (
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
            <span className="font-bold text-slate-800">ایندکس‌های فعال SQLite:</span>
            <span className="font-mono text-slate-700 break-all">{sqlite.indexes.join('، ')}</span>
          </div>
        )}
      </div>

      {/* PostgreSQL & Firestore Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PostgreSQL */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">پایگاه داده مرکزی (PostgreSQL)</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">ذخیره‌سازی پایدار نقاط مکانی و گزارش‌های غنی‌سازی</p>
            </div>
            <span
              className={`text-xs font-bold ${
                postgres?.connected ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {postgres?.connected ? 'متصل' : 'عدم اتصال'}
            </span>
          </div>

          <div className="p-5 space-y-4 flex-1">
            {postgres?.connected ? (
              <>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {postgres.tables.map((t) => (
                    <div key={t.name} className="px-4 py-3 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{t.titleFa}</div>
                        <div className="font-mono text-[10px] text-slate-400">{t.name}</div>
                      </div>
                      <span className="font-bold tabular-nums text-slate-900">
                        {t.rowCount.toLocaleString('fa-IR')} رکورد
                      </span>
                    </div>
                  ))}
                </div>
                <div className="text-[11px] text-slate-600 space-y-1">
                  <div className="font-bold text-slate-800 tabular-nums">
                    ایندکس‌های ثبت‌شده: {postgres.indexCount.toLocaleString('fa-IR')} عدد
                  </div>
                  <div className="font-mono text-slate-600 leading-relaxed break-all">
                    {postgres.indexes.join('، ')}
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
                {postgres?.lastError || 'اتصال PostgreSQL در این محیط پیکربندی نشده است.'}
              </div>
            )}
          </div>
        </div>

        {/* Firestore */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">آمار زنده فضای ابری (Firestore)</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">شمارش بهینه با کوئری‌های محدود و کنترل دسترسی</p>
            </div>
            <ShieldCheck className="w-4 h-4 text-sky-700" />
          </div>

          <div className="p-5 space-y-3 flex-1">
            {firestoreStats.error && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                {firestoreStats.error}
              </div>
            )}

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="font-semibold text-slate-800">گزارش‌های ترافیکی عمومی فعال</span>
                <span className="font-bold tabular-nums text-slate-900">
                  {firestoreStats.publicTrafficReports !== null
                    ? firestoreStats.publicTrafficReports.toLocaleString('fa-IR')
                    : '—'}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="font-semibold text-slate-800">گزارش‌های صوتی عمومی فعال</span>
                <span className="font-bold tabular-nums text-slate-900">
                  {firestoreStats.publicVoiceReports !== null
                    ? firestoreStats.publicVoiceReports.toLocaleString('fa-IR')
                    : '—'}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="font-semibold text-slate-800">میانبرهای صوتی راننده (حساب شما)</span>
                <span className="font-bold tabular-nums text-slate-900">
                  {!user
                    ? 'نیاز به ورود'
                    : firestoreStats.userShortcuts !== null
                    ? firestoreStats.userShortcuts.toLocaleString('fa-IR')
                    : '—'}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="font-semibold text-slate-800">واژگان یادگرفته‌شده گویش بندری</span>
                <span className="font-bold tabular-nums text-slate-900">
                  {!user
                    ? 'نیاز به ورود'
                    : firestoreStats.userLearnedWords !== null
                    ? firestoreStats.userLearnedWords.toLocaleString('fa-IR')
                    : '—'}
                </span>
              </div>
            </div>

            {(bl || ba || baDir) && (
              <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-3 text-[11px] text-teal-900 leading-relaxed tabular-nums space-y-1">
                {baDir && (
                  <div>
                    دایرکتوری شهرستان <strong>بندرعباس</strong>:{' '}
                    <strong>{baDir.hospitalsCount.toLocaleString('fa-IR')} بیمارستان</strong>،{' '}
                    <strong>{baDir.clinicsCount.toLocaleString('fa-IR')} درمانگاه</strong>،{' '}
                    <strong>{baDir.doctorsCount.toLocaleString('fa-IR')} پزشک متخصص</strong>،{' '}
                    <strong>{baDir.pharmaciesCount.toLocaleString('fa-IR')} داروخانه شبانه‌روزی</strong>،{' '}
                    <strong>{(baDir.storesCount + baDir.bazaarsCount).toLocaleString('fa-IR')} فروشگاه و بازار</strong>،{' '}
                    <strong>{baDir.hotelsCount.toLocaleString('fa-IR')} هتل</strong> و{' '}
                    <strong>{(baDir.restaurantsCount + baDir.businessesCount).toLocaleString('fa-IR')} رستوران و کسب‌وکار</strong>.
                  </div>
                )}
                {ba && (
                  <div>
                    ترافیک <strong>بندرعباس</strong>: {ba.corridorCount.toLocaleString('fa-IR')} محور ({ba.totalLengthKm.toLocaleString('fa-IR')} کیلومتر)، {ba.articleCount.toLocaleString('fa-IR')} ماده و {ba.cameraCount.toLocaleString('fa-IR')} دوربین.
                  </div>
                )}
                {bl && (
                  <div>
                    ترافیک <strong>بندرلنگه</strong>: {bl.corridorCount.toLocaleString('fa-IR')} محور ({bl.totalLengthKm.toLocaleString('fa-IR')} کیلومتر)، {bl.articleCount.toLocaleString('fa-IR')} ماده و {bl.restrictedCount.toLocaleString('fa-IR')} محور کنترل‌شده.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
