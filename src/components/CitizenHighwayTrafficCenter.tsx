/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Ban,
  Camera,
  CheckCircle2,
  Crosshair,
  Download,
  Flame,
  LogIn,
  MapPin,
  PlusCircle,
  Radio,
  ShieldAlert,
  Siren,
  Square,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { LiveHighwayTrafficMap } from './LiveHighwayTrafficMap.tsx';
import {
  confirmTrafficReport,
  createTrafficReport,
  deleteTrafficReport,
  resolveTrafficReport,
  subscribeActiveTrafficReports,
} from '../lib/trafficReports.ts';
import {
  findNearestHighway,
  HORMOZGAN_HIGHWAYS,
  QUICK_REPORT_TEMPLATES,
  type HighwaySector,
} from '../data/hormozganHighways.ts';
import {
  TRAFFIC_REPORT_BOUNDS,
  TRAFFIC_REPORT_TYPE_META,
  TRAFFIC_SEVERITY_META,
  type TrafficReport,
  type TrafficReportSeverity,
  type TrafficReportType,
} from '../types/trafficReport.ts';
import {
  isUrgentTrafficReport,
  shouldTriggerVoiceAlert,
  speakTrafficAlert,
  stopTrafficAlertSpeech,
  type VoiceAlertSensitivity,
} from '../utils/trafficVoiceAlerts.ts';
import {
  buildLiveTrafficCsv,
  computeHighwayLiveStatuses,
  computeTrafficMonitorSummary,
  doesReportMatchHighway,
  filterHighwaysBySector,
  SECTOR_LABELS_FA,
} from '../utils/highwayTrafficMonitor.ts';
import {
  HORMOZGAN_SPEED_CAMERAS,
  SPEED_CAMERA_TYPE_META,
} from '../data/hormozganSpeedCameras.ts';
import { playTrafficAlertChime } from '../utils/trafficVoiceAlerts.ts';
import { speakPersianFluently } from '../utils/persianSpeech.ts';

const PREF_KEY = 'hdp_traffic_voice_alert_prefs_v1';

interface VoicePrefs {
  enabled: boolean;
  sensitivity: VoiceAlertSensitivity;
  playChime: boolean;
}

const DEFAULT_PREFS: VoicePrefs = {
  enabled: true,
  sensitivity: 'high_critical',
  playChime: true,
};

function loadVoicePrefs(): VoicePrefs {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<VoicePrefs>;
    const sensitivity: VoiceAlertSensitivity =
      parsed.sensitivity === 'all' ||
      parsed.sensitivity === 'high_critical' ||
      parsed.sensitivity === 'urgent_only'
        ? parsed.sensitivity
        : DEFAULT_PREFS.sensitivity;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_PREFS.enabled,
      sensitivity,
      playChime: typeof parsed.playChime === 'boolean' ? parsed.playChime : DEFAULT_PREFS.playChime,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function formatRelativeTimeFa(ms: number): string {
  const diffMin = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (diffMin < 1) return 'لحظاتی پیش';
  if (diffMin < 60) return `${diffMin.toLocaleString('fa-IR')} دقیقه پیش`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr.toLocaleString('fa-IR')} ساعت پیش`;
  return new Date(ms).toLocaleDateString('fa-IR');
}

const REPORT_TYPES: TrafficReportType[] = [
  'congestion',
  'accident',
  'road_closure',
  'hazard',
  'crisis',
  'speed_trap',
];

const SEVERITIES: TrafficReportSeverity[] = ['low', 'medium', 'high', 'critical'];

const SECTOR_KEYS: Array<'all' | HighwaySector> = [
  'all',
  'center',
  'east',
  'west',
  'north',
  'islands',
];

export function CitizenHighwayTrafficCenter() {
  const { user, signInWithGoogle } = useAuth();
  const [reports, setReports] = useState<TrafficReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [connError, setConnError] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<VoicePrefs>(() => loadVoicePrefs());
  const [speakingReportId, setSpeakingReportId] = useState<string | null>(null);
  const [lastSpokenText, setLastSpokenText] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedHighwayId, setSelectedHighwayId] = useState(HORMOZGAN_HIGHWAYS[0].id);
  const [customCoords, setCustomCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [type, setType] = useState<TrafficReportType>('congestion');
  const [severity, setSeverity] = useState<TrafficReportSeverity>('high');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [filterHighway, setFilterHighway] = useState<string>('all');
  const [filterSector, setFilterSector] = useState<'all' | HighwaySector>('all');
  const [filterCategory, setFilterCategory] = useState<'all' | 'urgent' | 'congestion' | 'speed_trap'>('all');
  const [mapPickMode, setMapPickMode] = useState(false);
  const [lastSyncMs, setLastSyncMs] = useState<number | null>(null);
  const [highlightedReportId, setHighlightedReportId] = useState<string | null>(null);

  const initialLoadedRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const queueRef = useRef<TrafficReport[]>([]);
  const isProcessingQueueRef = useRef(false);
  const prefsRef = useRef(prefs);

  useEffect(() => {
    prefsRef.current = prefs;
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const drainVoiceQueue = useCallback(async () => {
    if (isProcessingQueueRef.current) return;
    isProcessingQueueRef.current = true;
    try {
      while (queueRef.current.length > 0) {
        const next = queueRef.current.shift()!;
        setSpeakingReportId(next.id);
        setLastSpokenText(`${next.city}: ${next.title}`);
        await speakTrafficAlert(next, {
          playChime: prefsRef.current.playChime,
          onError: () => {
            setSpeakingReportId(null);
          },
        });
      }
    } finally {
      setSpeakingReportId(null);
      isProcessingQueueRef.current = false;
    }
  }, []);

  const enqueueVoiceAlert = useCallback(
    (report: TrafficReport) => {
      if (queueRef.current.some((r) => r.id === report.id)) return;
      queueRef.current.push(report);
      void drainVoiceQueue();
    },
    [drainVoiceQueue]
  );

  // Stop speech cleanly on unmount
  useEffect(() => {
    return () => {
      queueRef.current = [];
      stopTrafficAlertSpeech();
    };
  }, []);

  // Single bounded Firestore realtime listener for active public Hormozgan road reports
  useEffect(() => {
    const unsubscribe = subscribeActiveTrafficReports(
      (items) => {
        setReports(items);
        setLoading(false);
        setConnError(null);
        setLastSyncMs(Date.now());

        if (!initialLoadedRef.current) {
          initialLoadedRef.current = true;
          items.forEach((item) => seenIdsRef.current.add(item.id));
          return;
        }

        const freshItems: TrafficReport[] = [];
        for (const item of items) {
          if (!seenIdsRef.current.has(item.id)) {
            seenIdsRef.current.add(item.id);
            freshItems.push(item);
          }
        }

        if (freshItems.length > 0 && prefsRef.current.enabled) {
          // Prioritize urgent/critical alerts first
          freshItems.sort(
            (a, b) => Number(isUrgentTrafficReport(b)) - Number(isUrgentTrafficReport(a))
          );
          for (const item of freshItems) {
            if (shouldTriggerVoiceAlert(item, prefsRef.current.sensitivity)) {
              enqueueVoiceAlert(item);
            }
          }
        }
      },
      (message) => {
        setLoading(false);
        setConnError(message);
      }
    );

    return () => unsubscribe();
  }, [enqueueVoiceAlert]);

  const selectedHighway = useMemo(
    () => HORMOZGAN_HIGHWAYS.find((h) => h.id === selectedHighwayId) ?? HORMOZGAN_HIGHWAYS[0],
    [selectedHighwayId]
  );

  const effectiveLat = customCoords?.lat ?? selectedHighway.lat;
  const effectiveLon = customCoords?.lon ?? selectedHighway.lon;

  // Live status per Hormozgan arterial highway computed purely from active Firestore reports
  const highwayStatuses = useMemo(
    () => computeHighwayLiveStatuses(reports, HORMOZGAN_HIGHWAYS),
    [reports]
  );

  const visibleHighwayStatuses = useMemo(
    () => filterHighwaysBySector(highwayStatuses, filterSector),
    [highwayStatuses, filterSector]
  );

  const monitorSummary = useMemo(
    () => computeTrafficMonitorSummary(highwayStatuses, reports),
    [highwayStatuses, reports]
  );

  const visibleReports = useMemo(() => {
    return reports.filter((r) => {
      if (filterHighway !== 'all') {
        const hw = HORMOZGAN_HIGHWAYS.find((h) => h.id === filterHighway);
        if (hw && !doesReportMatchHighway(r, hw)) {
          return false;
        }
      } else if (filterSector !== 'all') {
        const sectorHighways = HORMOZGAN_HIGHWAYS.filter((h) => h.sector === filterSector);
        if (!sectorHighways.some((hw) => doesReportMatchHighway(r, hw))) {
          return false;
        }
      }
      if (filterCategory === 'urgent') {
        return isUrgentTrafficReport(r) || r.severity === 'high';
      }
      if (filterCategory === 'congestion') return r.type === 'congestion';
      if (filterCategory === 'speed_trap') return r.type === 'speed_trap';
      return true;
    });
  }, [reports, filterHighway, filterSector, filterCategory]);

  const urgentCount = monitorSummary.urgentReports;

  const handleMapPickLocation = (lat: number, lon: number) => {
    const nearest = findNearestHighway(lat, lon);
    setSelectedHighwayId(nearest.id);
    setCustomCoords({ lat, lon });
    setMapPickMode(false);
    setFormOpen(true);
    setFeedback({
      kind: 'ok',
      text: `موقعیت روی نقشه انتخاب شد؛ نزدیک‌ترین محور («${nearest.nameFa}») به‌صورت خودکار تنظیم گردید.`,
    });
  };

  const handleQuickReportForHighway = (highwayId: string) => {
    setSelectedHighwayId(highwayId);
    setCustomCoords(null);
    setFormOpen(true);
    setFeedback(null);
  };

  const handleExportLiveCsv = () => {
    const csv = buildLiveTrafficCsv(highwayStatuses, visibleReports);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hormozgan-live-traffic-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedback({
      kind: 'ok',
      text: 'فایل اکسل (CSV) وضعیت لحظه‌ای محورها و گزارش‌های فعال دانلود شد.',
    });
  };

  const handleUseGps = () => {
    if (!('geolocation' in navigator)) {
      setFeedback({ kind: 'err', text: 'مرورگر شما از دریافت موقعیت مکانی پشتیبانی نمی‌کند.' });
      return;
    }
    setGpsBusy(true);
    setFeedback(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (
          latitude < TRAFFIC_REPORT_BOUNDS.minLat ||
          latitude > TRAFFIC_REPORT_BOUNDS.maxLat ||
          longitude < TRAFFIC_REPORT_BOUNDS.minLon ||
          longitude > TRAFFIC_REPORT_BOUNDS.maxLon
        ) {
          setFeedback({
            kind: 'err',
            text: 'موقعیت فعلی شما خارج از محدوده جغرافیایی استان هرمزگان است؛ لطفاً محور را دستی انتخاب کنید.',
          });
          setGpsBusy(false);
          return;
        }
        const nearest = findNearestHighway(latitude, longitude);
        setSelectedHighwayId(nearest.id);
        setCustomCoords({ lat: latitude, lon: longitude });
        setFeedback({
          kind: 'ok',
          text: `موقعیت GPS ثبت شد و نزدیک‌ترین محور («${nearest.nameFa}») انتخاب گردید.`,
        });
        setGpsBusy(false);
      },
      () => {
        setFeedback({
          kind: 'err',
          text: 'دسترسی به موقعیت GPS داده نشد؛ می‌توانید محور مواصلاتی را دستی انتخاب کنید.',
        });
        setGpsBusy(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleQuickTemplate = (tpl: (typeof QUICK_REPORT_TEMPLATES)[number]) => {
    setType(tpl.type);
    setSeverity(tpl.severity);
    setTitle(tpl.titleFa);
    if (!formOpen) setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!user) {
      setFeedback({ kind: 'err', text: 'برای ثبت گزارش مردمی ابتدا با حساب گوگل وارد شوید.' });
      return;
    }

    const cleanTitle = title.trim();
    if (cleanTitle.length < TRAFFIC_REPORT_BOUNDS.titleMin) {
      setFeedback({ kind: 'err', text: 'عنوان گزارش باید حداقل ۳ کاراکتر باشد.' });
      return;
    }

    setSubmitting(true);
    try {
      await createTrafficReport({
        type,
        severity,
        title: cleanTitle,
        description,
        city: selectedHighway.nameFa,
        lat: effectiveLat,
        lon: effectiveLon,
      });
      setTitle('');
      setDescription('');
      setCustomCoords(null);
      setFormOpen(false);
      setFeedback({
        kind: 'ok',
        text: `گزارش شما در محور «${selectedHighway.nameFa}» ثبت شد و به‌صورت لحظه‌ای برای رانندگان همگام‌سازی می‌گردد.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'ثبت گزارش ناموفق بود.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (reportId: string) => {
    if (!user) {
      setFeedback({ kind: 'err', text: 'برای تأیید گزارش ابتدا با حساب گوگل وارد شوید.' });
      return;
    }
    setActionBusyId(reportId);
    setFeedback(null);
    try {
      const outcome = await confirmTrafficReport(reportId);
      setFeedback({
        kind: 'ok',
        text:
          outcome === 'already_confirmed'
            ? 'شما پیش‌تر این گزارش را تأیید کرده‌اید.'
            : 'تأیید مردمی شما ثبت شد.',
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'خطا در تأیید گزارش.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleResolve = async (reportId: string) => {
    setActionBusyId(reportId);
    setFeedback(null);
    try {
      await resolveTrafficReport(reportId);
      setFeedback({ kind: 'ok', text: 'وضعیت گزارش به «رفع‌شده» تغییر یافت.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'خطا در تغییر وضعیت گزارش.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDelete = async (reportId: string) => {
    setActionBusyId(reportId);
    setFeedback(null);
    try {
      await deleteTrafficReport(reportId);
      setFeedback({ kind: 'ok', text: 'گزارش حذف شد.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'خطا در حذف گزارش.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleTestVoiceAlert = () => {
    const sample = reports[0] ?? {
      id: 'sample-alert',
      type: 'hazard' as const,
      severity: 'high' as const,
      title: 'کاهش دید افقی به دلیل مه ساحلی',
      city: 'بندرلنگه - چارک - مقام',
      description: 'رعایت فاصله طولی و روشن کردن چراغ مه‌شکن الزامی است.',
      lat: 26.6245,
      lon: 54.512,
      reporterId: '',
      reporterName: 'آزمایش سیستم',
      status: 'active' as const,
      visibility: 'public' as const,
      confirmations: 1,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
    stopTrafficAlertSpeech();
    queueRef.current = [];
    enqueueVoiceAlert(sample);
  };

  const handleStopSpeech = () => {
    queueRef.current = [];
    stopTrafficAlertSpeech();
    setSpeakingReportId(null);
  };

  return (
    <section
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
      dir="rtl"
    >
      {/* Top Bar: Title + Auto Voice Alert Controls + CTA */}
      <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700">
            <Radio className="w-4 h-4 text-red-600 animate-pulse" />
            گزارش مردمی و پایش لحظه‌ای جاده‌های مواصلاتی هرمزگان
            <span className="font-mono text-[11px] text-slate-600 mr-1 tabular-nums">
              ({reports.length.toLocaleString('fa-IR')} فعال
              {urgentCount > 0 ? ` • ${urgentCount.toLocaleString('fa-IR')} فوری` : ''})
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            ثبت وضعیت لحظه‌ای محورها همراه با هشدار صوتی خودکار فارسی
          </h3>
          <p className="text-xs text-slate-600">
            با ثبت هر گزارش جدید روی جاده‌های هرمزگان، هشدار صوتی خودکار برای رانندگان فعال پخش می‌شود و هم‌زمان روی نقشه قرار می‌گیرد.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportLiveCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-sky-700" />
            خروجی زنده CSV
          </button>

          <button
            type="button"
            onClick={() => setPrefs((p) => ({ ...p, enabled: !p.enabled }))}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              prefs.enabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {prefs.enabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            {prefs.enabled ? 'هشدار صوتی خودکار: روشن' : 'هشدار صوتی خودکار: خاموش'}
          </button>

          <button
            type="button"
            onClick={() => setFormOpen((open) => !open)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              formOpen
                ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                : 'bg-red-600 hover:bg-red-700 text-white shadow-xs'
            }`}
          >
            {formOpen ? <X className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
            {formOpen ? 'بستن فرم گزارش' : 'ثبت گزارش مردمی جاده'}
          </button>
        </div>
      </div>

      {/* Auto Voice Alert Bar */}
      <div className="px-5 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-slate-700 font-semibold">
            <span>حساسیت هشدار:</span>
            <select
              value={prefs.sensitivity}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  sensitivity: e.target.value as VoiceAlertSensitivity,
                }))
              }
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="all">تمام گزارش‌های جدید</option>
              <option value="high_critical">سنگین، بحرانی و فوری</option>
              <option value="urgent_only">فقط تصادف، بحران و مسدودی</option>
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={prefs.playChime}
              onChange={(e) => setPrefs((p) => ({ ...p, playChime: e.target.checked }))}
              className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>زنگ هشدار ملایم پیش از اعلام</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {speakingReportId && (
            <button
              type="button"
              onClick={handleStopSpeech}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold cursor-pointer hover:bg-red-700"
            >
              <Square className="w-3 h-3 fill-current" />
              توقف پخش
            </button>
          )}
          <button
            type="button"
            onClick={handleTestVoiceAlert}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-300 hover:bg-teal-50 hover:border-teal-300 text-slate-800 text-[11px] font-bold transition cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-teal-700" />
            آزمایش هشدار صوتی
          </button>
        </div>
      </div>

      {speakingReportId && lastSpokenText && (
        <div className="mx-5 sm:mx-6 mt-4 bg-teal-50 border border-teal-200 text-teal-950 rounded-xl px-4 py-2.5 text-xs flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 font-semibold">
            <Volume2 className="w-4 h-4 text-teal-700 animate-pulse shrink-0" />
            در حال پخش هشدار صوتی: {lastSpokenText}
          </span>
          <button
            type="button"
            onClick={handleStopSpeech}
            className="text-[11px] font-bold text-teal-800 underline cursor-pointer shrink-0"
          >
            قطع صدا
          </button>
        </div>
      )}

      <div className="p-5 sm:p-6 space-y-6">
        {feedback && (
          <div
            role="status"
            className={`text-xs px-4 py-3 rounded-xl border font-semibold flex items-center justify-between gap-2 ${
              feedback.kind === 'ok'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : 'bg-rose-50 text-rose-900 border-rose-200'
            }`}
          >
            <span>{feedback.text}</span>
            {feedback.kind === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
          </div>
        )}

        {connError && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-3 text-xs">
            {connError}
          </div>
        )}

        {/* Citizen Road Report Submission Form */}
        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="bg-slate-50 border border-red-200 rounded-2xl p-4 sm:p-5 space-y-4"
          >
            {!user && (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-xs text-amber-900">
                <span>برای ثبت گزارش زنده در جاده‌های مواصلاتی هرمزگان، لطفاً ابتدا وارد حساب گوگل شوید.</span>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-lg font-bold cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  ورود با گوگل
                </button>
              </div>
            )}

            {/* Quick 1-Click Templates */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-700">قالب سریع گزارش رانندگان:</div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_REPORT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.labelFa}
                    type="button"
                    onClick={() => handleQuickTemplate(tpl)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-teal-500 hover:text-teal-800 text-[11px] font-semibold text-slate-700 transition cursor-pointer"
                  >
                    {tpl.labelFa}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="citizen-highway-select" className="text-[11px] font-bold text-slate-700">
                  جاده مواصلاتی / محور هرمزگان
                </label>
                <div className="flex gap-2">
                  <select
                    id="citizen-highway-select"
                    value={selectedHighwayId}
                    onChange={(e) => {
                      setSelectedHighwayId(e.target.value);
                      setCustomCoords(null);
                    }}
                    className="flex-1 text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    {HORMOZGAN_HIGHWAYS.map((hw) => (
                      <option key={hw.id} value={hw.id}>
                        {hw.nameFa} ({hw.sectorLabelFa})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleUseGps}
                    disabled={gpsBusy}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-60"
                    title="انتخاب خودکار نزدیک‌ترین محور با GPS"
                  >
                    <Crosshair className={`w-3.5 h-3.5 ${gpsBusy ? 'animate-spin' : ''}`} />
                    GPS من
                  </button>
                </div>
                <div className="text-[10px] text-slate-500 font-mono tabular-nums" dir="ltr">
                  {effectiveLat.toFixed(4)}, {effectiveLon.toFixed(4)}{' '}
                  {customCoords ? '(موقعیت زنده GPS)' : '(نقطه مرجع محور)'}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="citizen-report-title" className="text-[11px] font-bold text-slate-700">
                  عنوان کوتاه وضعیت محور
                </label>
                <input
                  id="citizen-report-title"
                  type="text"
                  required
                  minLength={TRAFFIC_REPORT_BOUNDS.titleMin}
                  maxLength={TRAFFIC_REPORT_BOUNDS.titleMax}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: تصادف کیلومتر ۱۵ قبل از ورودی میناب"
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700">نوع رویداد</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {REPORT_TYPES.map((t) => {
                    const meta = TRAFFIC_REPORT_TYPE_META[t];
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setType(t)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          type === t
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {meta.shortFa}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700">شدت ترافیک / هشدار</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {SEVERITIES.map((s) => {
                    const meta = TRAFFIC_SEVERITY_META[s];
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSeverity(s)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          severity === s
                            ? meta.badgeClass
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {meta.labelFa}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="citizen-report-desc" className="text-[11px] font-bold text-slate-700">
                توضیحات تکمیلی برای رانندگان (اختیاری)
              </label>
              <textarea
                id="citizen-report-desc"
                rows={2}
                maxLength={TRAFFIC_REPORT_BOUNDS.descriptionMax}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="مثال: یک لاین بسته است، از مسیر جایگزین استفاده کنید یا با سرعت مطمئنه حرکت کنید..."
                className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={submitting || !user}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'در حال ثبت زنده...' : 'انتشار لحظه‌ای و اعلام به رانندگان'}
              </button>
            </div>
          </form>
        )}

        {/* Live Summary KPI Strip */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[10px] font-bold text-slate-500">محورهای پایش‌شده</div>
            <div className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
              {monitorSummary.totalHighways.toLocaleString('fa-IR')}
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
            <div className="text-[10px] font-bold text-emerald-800">محورهای روان</div>
            <div className="mt-1 text-lg font-extrabold text-emerald-900 tabular-nums">
              {monitorSummary.smoothHighways.toLocaleString('fa-IR')}
            </div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
            <div className="text-[10px] font-bold text-amber-800">محورهای دارای هشدار</div>
            <div className="mt-1 text-lg font-extrabold text-amber-900 tabular-nums">
              {monitorSummary.alertHighways.toLocaleString('fa-IR')}
            </div>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3">
            <div className="text-[10px] font-bold text-sky-800">گزارش‌های فعال</div>
            <div className="mt-1 text-lg font-extrabold text-sky-900 tabular-nums">
              {monitorSummary.totalActiveReports.toLocaleString('fa-IR')}
            </div>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
            <div className="text-[10px] font-bold text-red-800">فوری و بحرانی</div>
            <div className="mt-1 text-lg font-extrabold text-red-900 tabular-nums">
              {monitorSummary.urgentReports.toLocaleString('fa-IR')}
            </div>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
            <div className="text-[10px] font-bold text-indigo-800">تأییدهای مردمی</div>
            <div className="mt-1 text-lg font-extrabold text-indigo-900 tabular-nums">
              {monitorSummary.totalConfirmations.toLocaleString('fa-IR')}
            </div>
          </div>
        </div>

        {/* Live Interactive Map */}
        <LiveHighwayTrafficMap
          statuses={visibleHighwayStatuses}
          reports={visibleReports}
          selectedHighwayId={filterHighway === 'all' ? selectedHighwayId : filterHighway}
          pendingCoords={customCoords}
          pickMode={mapPickMode}
          onTogglePickMode={() => setMapPickMode((prev) => !prev)}
          speedCameras={HORMOZGAN_SPEED_CAMERAS}
          onSelectCamera={(cam) => {
            const typeLabel = SPEED_CAMERA_TYPE_META[cam.cameraType].labelFa;
            const text = `${typeLabel} در ${cam.nameFa}. ${cam.entryGateFa ? `${cam.entryGateFa}. ` : ''}سرعت مجاز ${cam.speedLimitKmh} کیلومتر بر ساعت.`;
            setLastSpokenText(text);
            if (!prefs.enabled) return;
            void (prefs.playChime ? playTrafficAlertChime(false) : Promise.resolve()).then(() =>
              speakPersianFluently(text, { style: 'navigation', language: 'fa-IR' })
            );
          }}
          onSelectHighway={(hwId) =>
            setFilterHighway((prev) => (prev === hwId ? 'all' : hwId))
          }
          onSelectReport={(report) => {
            setHighlightedReportId(report.id);
            const nearest = findNearestHighway(report.lat, report.lon);
            setFilterHighway(nearest.id);
          }}
          onPickLocation={handleMapPickLocation}
        />

        {/* Live Status Board of Hormozgan Arterial Highways */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-slate-800">
              وضعیت لحظه‌ای جاده‌های مواصلاتی هرمزگان
              {lastSyncMs && (
                <span className="mr-2 font-mono text-[10px] font-medium text-slate-500">
                  آخرین همگام‌سازی:{' '}
                  {new Date(lastSyncMs).toLocaleTimeString('fa-IR', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              )}
            </h4>
            {filterHighway !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterHighway('all')}
                className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
              >
                نمایش همه محورها
              </button>
            )}
          </div>

          {/* Sector Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {SECTOR_KEYS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setFilterSector(sec);
                  setFilterHighway('all');
                }}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  filterSector === sec
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {SECTOR_LABELS_FA[sec]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {visibleHighwayStatuses.map(({ highway, count, worst, statusLabelFa, level }) => {
              const isSelected = filterHighway === highway.id;
              const statusColor = worst
                ? level === 'critical'
                  ? 'border-red-300 bg-red-50/70'
                  : level === 'high'
                  ? 'border-orange-300 bg-orange-50/70'
                  : level === 'medium'
                  ? 'border-amber-300 bg-amber-50/70'
                  : 'border-emerald-200 bg-emerald-50/50'
                : 'border-slate-200 bg-white';
              return (
                <div
                  key={highway.id}
                  onClick={() => setFilterHighway(isSelected ? 'all' : highway.id)}
                  className={`rounded-xl border p-3 transition cursor-pointer space-y-1.5 ${statusColor} ${
                    isSelected ? 'ring-2 ring-teal-600 border-teal-600' : 'hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {highway.nameFa}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {highway.sectorLabelFa} • {highway.lengthKm.toLocaleString('fa-IR')} کم
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        worst
                          ? TRAFFIC_SEVERITY_META[worst.severity].badgeClass
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {statusLabelFa}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 text-[10px]">
                    <span className="font-mono text-slate-600 tabular-nums">
                      {count > 0 ? `${count.toLocaleString('fa-IR')} گزارش فعال` : 'بدون هشدار فعال'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickReportForHighway(highway.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-red-700 cursor-pointer"
                    >
                      <PlusCircle className="w-3 h-3" />
                      گزارش
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Feed Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `همه گزارش‌ها (${reports.length.toLocaleString('fa-IR')})` },
              { id: 'urgent', label: `فوری / سنگین (${reports.filter((r) => isUrgentTrafficReport(r) || r.severity === 'high').length.toLocaleString('fa-IR')})` },
              { id: 'congestion', label: 'تراکم و ترافیک' },
              { id: 'speed_trap', label: 'کنترل سرعت / پلیس' },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilterCategory(chip.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                filterCategory === chip.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Live Reports Feed */}
        {loading ? (
          <div className="text-xs text-slate-500 py-8 text-center">
            در حال دریافت گزارش‌های لحظه‌ای جاده‌های هرمزگان...
          </div>
        ) : visibleReports.length === 0 ? (
          <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-2">
            <p className="text-xs text-slate-600 font-medium">
              {reports.length === 0
                ? 'در حال حاضر هیچ گزارش فعالی روی جاده‌های مواصلاتی هرمزگان ثبت نشده است. وضعیت محور موردنظر خود را به اشتراک بگذارید.'
                : 'گزارشی مطابق فیلتر انتخاب‌شده یافت نشد.'}
            </p>
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              ثبت اولین گزارش لحظه‌ای
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {visibleReports.map((report) => {
              const typeMeta = TRAFFIC_REPORT_TYPE_META[report.type];
              const sevMeta = TRAFFIC_SEVERITY_META[report.severity];
              const isOwner = Boolean(user && user.uid === report.reporterId);
              const busy = actionBusyId === report.id;
              const isSpeakingThis = speakingReportId === report.id;

              return (
                <article
                  key={report.id}
                  className={`border rounded-2xl p-4 space-y-2.5 transition ${
                    isSpeakingThis
                      ? 'bg-teal-50/70 border-teal-400 ring-1 ring-teal-300'
                      : highlightedReportId === report.id
                      ? 'bg-sky-50/70 border-sky-400 ring-2 ring-sky-300'
                      : isUrgentTrafficReport(report)
                      ? 'bg-red-50/40 border-red-200'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                        <span className={`px-2 py-0.5 rounded-md border inline-flex items-center gap-1 ${typeMeta.bgClass} ${typeMeta.borderClass}`}>
                          {report.type === 'accident' && <AlertTriangle className="w-3 h-3" />}
                          {report.type === 'crisis' && <Siren className="w-3 h-3" />}
                          {report.type === 'speed_trap' && <Camera className="w-3 h-3" />}
                          {report.type === 'road_closure' && <Ban className="w-3 h-3" />}
                          {report.type === 'congestion' && <Flame className="w-3 h-3" />}
                          {report.type === 'hazard' && <ShieldAlert className="w-3 h-3" />}
                          {typeMeta.shortFa}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md border ${sevMeta.badgeClass}`}>
                          {sevMeta.labelFa}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 leading-snug">{report.title}</h4>
                    </div>
                    <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                      {formatRelativeTimeFa(report.createdAtMs)}
                    </span>
                  </div>

                  {report.description && (
                    <p className="text-xs text-slate-700 leading-relaxed">{report.description}</p>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      {report.city} · {report.reporterName}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (isSpeakingThis) {
                            handleStopSpeech();
                          } else {
                            stopTrafficAlertSpeech();
                            queueRef.current = [];
                            enqueueVoiceAlert(report);
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          isSpeakingThis
                            ? 'bg-teal-700 text-white'
                            : 'bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800'
                        }`}
                        title="پخش هشدار صوتی فارسی"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        {isSpeakingThis ? 'قطع' : 'پخش'}
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleConfirm(report.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                        title="تأیید صحت گزارش توسط راننده"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{report.confirmations.toLocaleString('fa-IR')}</span>
                      </button>

                      {isOwner && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleResolve(report.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                            title="تغییر به رفع‌شده"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDelete(report.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                            title="حذف گزارش"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
