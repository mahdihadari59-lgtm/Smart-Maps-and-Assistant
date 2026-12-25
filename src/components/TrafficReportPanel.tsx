/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Ban,
  Camera,
  CheckCircle2,
  Crosshair,
  Flame,
  MapPin,
  PlusCircle,
  Radio,
  ShieldAlert,
  Siren,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  confirmTrafficReport,
  createTrafficReport,
  deleteTrafficReport,
  resolveTrafficReport,
} from '../lib/trafficReports.ts';
import { HORMOZGAN_HIGHWAYS } from '../data/hormozganHighways.ts';
import {
  shouldTriggerVoiceAlert,
  speakTrafficAlert,
  stopTrafficAlertSpeech,
} from '../utils/trafficVoiceAlerts.ts';
import {
  TRAFFIC_REPORT_BOUNDS,
  TRAFFIC_REPORT_TYPE_META,
  TRAFFIC_SEVERITY_META,
  type TrafficReport,
  type TrafficReportSeverity,
  type TrafficReportType,
} from '../types/trafficReport.ts';

interface TrafficReportPanelProps {
  reports: TrafficReport[];
  loading: boolean;
  error: string | null;
  selectedReportId: string | null;
  onSelectReport: (report: TrafficReport) => void;
  reportMode: boolean;
  onToggleReportMode: (next: boolean) => void;
  pendingPin: { lat: number; lon: number } | null;
  onClearPendingPin: () => void;
  onFocusCoords: (lat: number, lon: number) => void;
}

const REPORT_TYPES: TrafficReportType[] = [
  'accident',
  'crisis',
  'speed_trap',
  'road_closure',
  'congestion',
  'hazard',
];
const SEVERITIES: TrafficReportSeverity[] = ['low', 'medium', 'high', 'critical'];

const QUICK_CITIES = [
  'بندرعباس',
  ...HORMOZGAN_HIGHWAYS.map((h) => h.nameFa),
  'قشم',
  'کیش',
  'بندرلنگه',
  'جاسک',
  'میناب',
];

function formatRelativeTime(ms: number): string {
  const diffMin = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (diffMin < 1) return 'لحظاتی پیش';
  if (diffMin < 60) return `${diffMin} دقیقه پیش`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ساعت پیش`;
  return new Date(ms).toLocaleDateString('fa-IR');
}

export function TrafficReportPanel({
  reports,
  loading,
  error,
  selectedReportId,
  onSelectReport,
  reportMode,
  onToggleReportMode,
  pendingPin,
  onClearPendingPin,
  onFocusCoords,
}: TrafficReportPanelProps) {
  const { user, signInWithGoogle } = useAuth();
  const [formOpen, setFormOpen] = useState(false);
  const [type, setType] = useState<TrafficReportType>('congestion');
  const [severity, setSeverity] = useState<TrafficReportSeverity>('high');
  const [title, setTitle] = useState('');
  const [city, setCity] = useState('بندرعباس');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [feedFilter, setFeedFilter] = useState<'all' | 'crisis_accident' | 'road_closure' | 'speed_trap'>('all');
  const [autoVoice, setAutoVoice] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const initializedRef = useRef(false);
  const seenReportIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (loading) return;
    if (!initializedRef.current) {
      initializedRef.current = true;
      reports.forEach((r) => seenReportIdsRef.current.add(r.id));
      return;
    }
    const fresh: TrafficReport[] = [];
    for (const r of reports) {
      if (!seenReportIdsRef.current.has(r.id)) {
        seenReportIdsRef.current.add(r.id);
        fresh.push(r);
      }
    }
    if (autoVoice && fresh.length > 0) {
      const target = fresh.find((r) => shouldTriggerVoiceAlert(r, 'high_critical'));
      if (target) {
        setSpeakingId(target.id);
        void speakTrafficAlert(target, {
          playChime: true,
          onEnd: () => setSpeakingId(null),
          onError: () => setSpeakingId(null),
        });
      }
    }
  }, [reports, loading, autoVoice]);

  useEffect(() => {
    return () => stopTrafficAlertSpeech();
  }, []);

  const visibleReports = reports.filter((r) => {
    if (feedFilter === 'all') return true;
    if (feedFilter === 'crisis_accident') {
      return r.type === 'accident' || r.type === 'crisis' || r.severity === 'critical';
    }
    return r.type === feedFilter;
  });

  const crisisCount = reports.filter(
    (r) => r.type === 'accident' || r.type === 'crisis' || r.severity === 'critical'
  ).length;

  const effectiveLat = pendingPin?.lat ?? 27.1856;
  const effectiveLon = pendingPin?.lon ?? 56.2715;

  const openReportForm = () => {
    setFormOpen(true);
    setFeedback(null);
    onToggleReportMode(true);
  };

  const closeReportForm = () => {
    setFormOpen(false);
    onToggleReportMode(false);
    onClearPendingPin();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!user) {
      setFeedback({ kind: 'err', text: 'برای ثبت گزارش مردمی ابتدا با حساب گوگل وارد شوید.' });
      return;
    }

    setSubmitting(true);
    try {
      await createTrafficReport({
        type,
        severity,
        title,
        description,
        city,
        lat: effectiveLat,
        lon: effectiveLon,
      });
      setTitle('');
      setDescription('');
      setFeedback({ kind: 'ok', text: 'گزارش شما ثبت شد و به‌صورت زنده روی نقشه هرمزگان نمایش داده می‌شود.' });
      setFormOpen(false);
      onToggleReportMode(false);
      onClearPendingPin();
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
            : 'تأیید شما برای این گزارش ثبت شد.',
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
      setFeedback({ kind: 'ok', text: 'وضعیت گزارش به «رفع‌شده» تغییر کرد.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'خطا در بستن گزارش.',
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
      setFeedback({ kind: 'ok', text: 'گزارش با موفقیت حذف شد.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'خطا در حذف گزارش.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="border-t border-slate-200 bg-slate-50/70 p-4 space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
            <Radio className="w-4 h-4 text-red-600 animate-pulse" />
            گزارش‌های مردمی تراکم ترافیک و تصادفات لحظه‌ای
            <span className="text-[11px] font-mono bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-full">
              {reports.length} فعال
            </span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            همگام‌سازی لحظه‌ای از پایگاه داده ابری (Firestore) — برای ثبت روی نقشه کلیک کنید.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (autoVoice) stopTrafficAlertSpeech();
              setAutoVoice((prev) => !prev);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-2 text-[11px] font-bold rounded-xl border transition cursor-pointer ${
              autoVoice
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
            title="اعلام صوتی خودکار گزارش‌های جدید سنگین و بحرانی"
          >
            {autoVoice ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {autoVoice ? 'هشدار صوتی فعال' : 'هشدار صوتی خاموش'}
          </button>

          <button
            type="button"
            data-testid="open-traffic-report-form"
            onClick={() => (formOpen ? closeReportForm() : openReportForm())}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
              formOpen
                ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                : 'bg-red-600 text-white hover:bg-red-700 shadow-xs'
            }`}
          >
            {formOpen ? <X className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
            {formOpen ? 'انصراف از ثبت' : 'ثبت گزارش تصادف / ترافیک'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`text-xs px-3 py-2 rounded-xl border font-medium ${
            feedback.kind === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="text-xs px-3 py-2 rounded-xl border bg-amber-50 text-amber-900 border-amber-200"
        >
          خطا در ارتباط زنده با گزارش‌های ترافیک: {error}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          data-testid="traffic-report-form"
          className="bg-white border border-red-200 rounded-2xl p-4 space-y-3 shadow-xs"
        >
          {!user && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs text-amber-900">
              <span>برای ثبت گزارش زنده روی نقشه هرمزگان، لطفاً با گوگل وارد شوید.</span>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-3 py-1 bg-teal-700 hover:bg-teal-800 text-white rounded-lg font-semibold cursor-pointer"
              >
                ورود با گوگل
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
              <Crosshair className={`w-4 h-4 ${reportMode ? 'text-red-600' : 'text-slate-400'}`} />
              مختصات انتخاب‌شده:
              <span className="font-mono font-bold text-slate-900" dir="ltr">
                {effectiveLat.toFixed(4)}, {effectiveLon.toFixed(4)}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onToggleReportMode(!reportMode)}
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border cursor-pointer ${
                reportMode
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {reportMode ? 'حالت انتخاب روی نقشه فعال است' : 'فعال‌سازی انتخاب روی نقشه'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">نوع رویداد</label>
              <div className="grid grid-cols-2 gap-1.5">
                {REPORT_TYPES.map((t) => {
                  const meta = TRAFFIC_REPORT_TYPE_META[t];
                  const active = type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {meta.labelFa}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">شدت ترافیک / خطر</label>
              <div className="grid grid-cols-2 gap-1.5">
                {SEVERITIES.map((s) => {
                  const meta = TRAFFIC_SEVERITY_META[s];
                  const active = severity === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSeverity(s)}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                        active
                          ? meta.badgeClass
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {meta.labelFa}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="traffic-report-title" className="text-[11px] font-bold text-slate-700">
                عنوان کوتاه گزارش
              </label>
              <input
                id="traffic-report-title"
                type="text"
                required
                minLength={TRAFFIC_REPORT_BOUNDS.titleMin}
                maxLength={TRAFFIC_REPORT_BOUNDS.titleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: تصادف زنجیره‌ای بلوار امام خمینی روبروی بازار"
                className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="traffic-report-city" className="text-[11px] font-bold text-slate-700">
                شهر یا محور
              </label>
              <select
                id="traffic-report-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                {QUICK_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="traffic-report-desc" className="text-[11px] font-bold text-slate-700">
              جزئیات تکمیلی (اختیاری)
            </label>
            <textarea
              id="traffic-report-desc"
              rows={2}
              maxLength={TRAFFIC_REPORT_BOUNDS.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="وضعیت لاین‌های عبوری، حضور پلیس راهور یا مسیر جایگزین..."
              className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeReportForm}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={submitting || !user}
              className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-xl shadow-xs cursor-pointer"
            >
              {submitting ? 'در حال ثبت...' : 'انتشار زنده روی نقشه'}
            </button>
          </div>
        </form>
      )}

      {/* Live Crisis & Category Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: `همه (${reports.length})` },
            { id: 'crisis_accident', label: `تصادفات و بحرانی (${crisisCount})` },
            { id: 'road_closure', label: 'مسدودی مسیر' },
            { id: 'speed_trap', label: 'دوربین سرعت' },
          ] as const
        ).map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFeedFilter(chip.id)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
              feedFilter === chip.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-xs text-slate-500 py-3 text-center">
          در حال بارگذاری گزارش‌های زنده...
        </div>
      ) : visibleReports.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-4 text-center text-xs text-slate-500">
          {reports.length === 0
            ? 'هنوز گزارش فعالی ثبت نشده است. با دکمه «ثبت گزارش تصادف / ترافیک» اولین گزارش را روی نقشه هرمزگان منتشر کنید.'
            : 'در این فیلتر گزارش فعالی وجود ندارد.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pl-1">
          {visibleReports.map((report) => {
            const typeMeta = TRAFFIC_REPORT_TYPE_META[report.type];
            const sevMeta = TRAFFIC_SEVERITY_META[report.severity];
            const isSelected = report.id === selectedReportId;
            const isOwner = Boolean(user && user.uid === report.reporterId);
            const busy = actionBusyId === report.id;

            return (
              <div
                key={report.id}
                onClick={() => {
                  onSelectReport(report);
                  onFocusCoords(report.lat, report.lon);
                }}
                className={`bg-white border rounded-xl p-3 space-y-2 transition cursor-pointer ${
                  isSelected
                    ? 'border-red-500 ring-2 ring-red-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${typeMeta.bgClass} ${typeMeta.borderClass}`}
                      >
                        {report.type === 'accident' && <AlertTriangle className="w-2.5 h-2.5" />}
                        {report.type === 'crisis' && <Siren className="w-2.5 h-2.5" />}
                        {report.type === 'speed_trap' && <Camera className="w-2.5 h-2.5" />}
                        {report.type === 'road_closure' && <Ban className="w-2.5 h-2.5" />}
                        {report.type === 'congestion' && <Flame className="w-2.5 h-2.5" />}
                        {report.type === 'hazard' && <ShieldAlert className="w-2.5 h-2.5" />}
                        {typeMeta.shortFa}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${sevMeta.badgeClass}`}>
                        {sevMeta.labelFa}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 truncate pt-0.5">
                      {report.title}
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                    {formatRelativeTime(report.createdAtMs)}
                  </span>
                </div>

                {report.description && (
                  <p className="text-[11px] text-slate-600 line-clamp-2">{report.description}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                    <MapPin className="w-3 h-3 text-teal-600" />
                    {report.city} · {report.reporterName}
                  </span>

                  <div
                    className="flex items-center gap-1.5"
                    onClick={(ev) => ev.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (speakingId === report.id) {
                          stopTrafficAlertSpeech();
                          setSpeakingId(null);
                        } else {
                          setSpeakingId(report.id);
                          void speakTrafficAlert(report, {
                            playChime: true,
                            onEnd: () => setSpeakingId(null),
                            onError: () => setSpeakingId(null),
                          });
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                        speakingId === report.id
                          ? 'bg-teal-700 text-white'
                          : 'bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700'
                      }`}
                      title="پخش هشدار صوتی فارسی"
                    >
                      <Volume2 className="w-3 h-3" />
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleConfirm(report.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700 text-[10px] font-bold transition cursor-pointer disabled:opacity-50"
                      title="تأیید صحت گزارش"
                    >
                      <ThumbsUp className="w-3 h-3" />
                      <span className="font-mono">{report.confirmations}</span>
                    </button>

                    {isOwner && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleResolve(report.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-semibold transition cursor-pointer disabled:opacity-50"
                          title="رفع شد"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDelete(report.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-semibold transition cursor-pointer disabled:opacity-50"
                          title="حذف"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
