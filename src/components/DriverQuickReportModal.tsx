/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Ban,
  Camera,
  CheckCircle2,
  Crosshair,
  Flame,
  LocateFixed,
  MapPin,
  Navigation,
  Search,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  ACCIDENT_RISK_META,
  HORMOZGAN_ACCIDENT_AXES_2025,
  getHormozgan2025Summary,
  type AccidentRiskLevel,
  type HormozganAccidentAxis2025,
} from '../data/hormozganAccidents2025.ts';
import { createTrafficReport } from '../lib/trafficReports.ts';
import {
  TRAFFIC_REPORT_BOUNDS,
  TRAFFIC_REPORT_TYPE_META,
  TRAFFIC_SEVERITY_META,
  type TrafficReportSeverity,
  type TrafficReportType,
} from '../types/trafficReport.ts';

interface DriverQuickReportModalProps {
  open: boolean;
  initialTab?: 'report' | 'axes2025';
  initialAxisId?: string | null;
  pendingPin: { lat: number; lon: number } | null;
  onClose: () => void;
  onStartPickOnMap: () => void;
  onUpdatePin: (lat: number, lon: number) => void;
  onFocusAxis: (axis: HormozganAccidentAxis2025) => void;
  onReportSubmitted: (lat: number, lon: number) => void;
}

const QUICK_REPORT_TYPES: TrafficReportType[] = [
  'accident',
  'crisis',
  'speed_trap',
  'road_closure',
  'congestion',
  'hazard',
];

const SEVERITIES: TrafficReportSeverity[] = ['low', 'medium', 'high', 'critical'];

function buildDefaultTitle(type: TrafficReportType, axis: HormozganAccidentAxis2025 | null): string {
  const place = axis ? axis.hotspot.labelFa : 'بندرعباس';
  switch (type) {
    case 'accident':
      return `تصادف در ${place}`;
    case 'crisis':
      return `بحران جاده‌ای در ${place}`;
    case 'speed_trap':
      return `دوربین / کنترل سرعت در ${place}`;
    case 'road_closure':
      return `مسدودی مسیر در ${place}`;
    case 'congestion':
      return `تراکم سنگین در ${place}`;
    case 'hazard':
      return `خطر جاده‌ای در ${place}`;
  }
}

function getTypeIcon(type: TrafficReportType) {
  switch (type) {
    case 'accident':
      return AlertTriangle;
    case 'crisis':
      return Siren;
    case 'speed_trap':
      return Camera;
    case 'road_closure':
      return Ban;
    case 'congestion':
      return Flame;
    case 'hazard':
      return ShieldAlert;
  }
}

export function DriverQuickReportModal({
  open,
  initialTab = 'report',
  initialAxisId = null,
  pendingPin,
  onClose,
  onStartPickOnMap,
  onUpdatePin,
  onFocusAxis,
  onReportSubmitted,
}: DriverQuickReportModalProps) {
  const { user, signInWithGoogle } = useAuth();
  const [activeTab, setActiveTab] = useState<'report' | 'axes2025'>(initialTab);
  const [type, setType] = useState<TrafficReportType>('accident');
  const [severity, setSeverity] = useState<TrafficReportSeverity>('high');
  const [selectedAxisId, setSelectedAxisId] = useState<string>(
    initialAxisId || HORMOZGAN_ACCIDENT_AXES_2025[0].id
  );
  const [title, setTitle] = useState<string>(() =>
    buildDefaultTitle('accident', HORMOZGAN_ACCIDENT_AXES_2025[0])
  );
  const [titleTouched, setTitleTouched] = useState<boolean>(false);
  const [description, setDescription] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [locating, setLocating] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // 2025 axes tab filters
  const [axisSearch, setAxisSearch] = useState<string>('');
  const [riskFilter, setRiskFilter] = useState<'all' | AccidentRiskLevel>('all');

  const summary = useMemo(() => getHormozgan2025Summary(), []);
  const maxIncidents = useMemo(
    () => Math.max(...HORMOZGAN_ACCIDENT_AXES_2025.map((a) => a.incidents2025)),
    []
  );

  const selectedAxis = useMemo(
    () => HORMOZGAN_ACCIDENT_AXES_2025.find((a) => a.id === selectedAxisId) ?? null,
    [selectedAxisId]
  );

  const effectiveLat = pendingPin?.lat ?? selectedAxis?.hotspot.lat ?? 27.1856;
  const effectiveLon = pendingPin?.lon ?? selectedAxis?.hotspot.lon ?? 56.2715;

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setFeedback(null);
    if (initialAxisId) {
      const axis = HORMOZGAN_ACCIDENT_AXES_2025.find((a) => a.id === initialAxisId);
      if (axis) {
        setSelectedAxisId(axis.id);
        if (!titleTouched) {
          setTitle(buildDefaultTitle(type, axis));
        }
      }
    }
    // Sync modal tab/axis whenever reopened
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab, initialAxisId]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const filteredAxes = useMemo(() => {
    const q = axisSearch.trim().toLowerCase();
    return HORMOZGAN_ACCIDENT_AXES_2025.filter((axis) => {
      if (riskFilter !== 'all' && axis.riskLevel !== riskFilter) return false;
      if (!q) return true;
      return (
        axis.nameFa.toLowerCase().includes(q) ||
        axis.regionFa.toLowerCase().includes(q) ||
        axis.hotspot.labelFa.toLowerCase().includes(q) ||
        axis.routeCode.toLowerCase().includes(q)
      );
    });
  }, [axisSearch, riskFilter]);

  if (!open) return null;

  const handleSelectType = (nextType: TrafficReportType) => {
    setType(nextType);
    if (nextType === 'speed_trap') {
      setSeverity('medium');
    } else if (nextType === 'road_closure' || nextType === 'crisis') {
      setSeverity('critical');
    } else if (nextType === 'accident') {
      setSeverity('high');
    }
    if (!titleTouched) {
      setTitle(buildDefaultTitle(nextType, selectedAxis));
    }
  };

  const handleSelectAxis = (axisId: string) => {
    setSelectedAxisId(axisId);
    const axis = HORMOZGAN_ACCIDENT_AXES_2025.find((a) => a.id === axisId) ?? null;
    if (axis) {
      onUpdatePin(axis.hotspot.lat, axis.hotspot.lon);
      if (!titleTouched) {
        setTitle(buildDefaultTitle(type, axis));
      }
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setFeedback({ kind: 'err', text: 'مرورگر شما از موقعیت‌یاب GPS پشتیبانی نمی‌کند.' });
      return;
    }
    setLocating(true);
    setFeedback(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const rawLat = pos.coords.latitude;
        const rawLon = pos.coords.longitude;
        const inside =
          rawLat >= TRAFFIC_REPORT_BOUNDS.minLat &&
          rawLat <= TRAFFIC_REPORT_BOUNDS.maxLat &&
          rawLon >= TRAFFIC_REPORT_BOUNDS.minLon &&
          rawLon <= TRAFFIC_REPORT_BOUNDS.maxLon;
        const clampedLat = Number(
          Math.min(TRAFFIC_REPORT_BOUNDS.maxLat, Math.max(TRAFFIC_REPORT_BOUNDS.minLat, rawLat)).toFixed(5)
        );
        const clampedLon = Number(
          Math.min(TRAFFIC_REPORT_BOUNDS.maxLon, Math.max(TRAFFIC_REPORT_BOUNDS.minLon, rawLon)).toFixed(5)
        );
        onUpdatePin(clampedLat, clampedLon);
        setFeedback({
          kind: inside ? 'ok' : 'err',
          text: inside
            ? 'موقعیت فعلی GPS شما با موفقیت روی نقشه هرمزگان تنظیم شد.'
            : 'مختصات دریافت‌شده خارج از محدوده هرمزگان بود و روی نزدیک‌ترین مرز استان تنظیم شد.',
        });
      },
      () => {
        setLocating(false);
        setFeedback({
          kind: 'err',
          text: 'دسترسی به GPS ممکن نشد. می‌توانید از انتخاب محور یا کلیک روی نقشه استفاده کنید.',
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!user) {
      setFeedback({ kind: 'err', text: 'برای ثبت زنده گزارش رانندگان ابتدا با گوگل وارد شوید.' });
      return;
    }

    setSubmitting(true);
    try {
      await createTrafficReport({
        type,
        severity,
        title: title.trim() || buildDefaultTitle(type, selectedAxis),
        description: description.trim(),
        city: selectedAxis?.shortNameFa ?? 'بندرعباس',
        lat: effectiveLat,
        lon: effectiveLon,
      });
      setDescription('');
      setTitleTouched(false);
      setTitle(buildDefaultTitle(type, selectedAxis));
      setFeedback({
        kind: 'ok',
        text: 'گزارش شما با موفقیت ثبت شد و روی نقشه زنده هرمزگان منتشر گردید.',
      });
      onReportSubmitted(effectiveLat, effectiveLon);
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'ثبت گزارش ناموفق بود.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportFromAxis = (axis: HormozganAccidentAxis2025) => {
    setSelectedAxisId(axis.id);
    onUpdatePin(axis.hotspot.lat, axis.hotspot.lon);
    setTitleTouched(false);
    setTitle(buildDefaultTitle(type, axis));
    setActiveTab('report');
    setFeedback(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4"
      dir="rtl"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="driver-quick-report-title"
        data-testid="driver-quick-report-modal"
        className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-slate-950 text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="driver-quick-report-title"
              className="text-sm sm:text-base font-bold flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              گزارش سریع رانندگان و پایش حوادث جاده‌ای هرمزگان
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5 truncate">
              ثبت آنی تصادف، دوربین کنترل سرعت و مسدودی مسیر · پایگاه مرجع محورهای ۲۰۲۵
            </p>
          </div>
          <button
            type="button"
            aria-label="بستن پنجره"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="px-4 sm:px-5 pt-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
          <button
            type="button"
            data-testid="modal-tab-report"
            onClick={() => setActiveTab('report')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border-b-2 transition cursor-pointer ${
              activeTab === 'report'
                ? 'bg-white text-red-700 border-red-600'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            ثبت سریع گزارش
          </button>
          <button
            type="button"
            data-testid="modal-tab-axes2025"
            onClick={() => setActiveTab('axes2025')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'axes2025'
                ? 'bg-white text-teal-800 border-teal-700'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            محورهای حادثه‌خیز ۲۰۲۵
            <span className="text-[10px] font-mono bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full">
              {summary.totalAxes} محور
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {activeTab === 'report' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!user && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-xs text-amber-900">
                  <span>برای ارسال گزارش زنده به نقشه هرمزگان ابتدا با گوگل وارد شوید.</span>
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-lg font-bold cursor-pointer"
                  >
                    ورود با گوگل
                  </button>
                </div>
              )}

              {feedback && (
                <div
                  role="status"
                  className={`flex items-center gap-2 text-xs px-3.5 py-2.5 rounded-xl border font-medium ${
                    feedback.kind === 'ok'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  {feedback.kind === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              {/* 1-Tap Category Tiles */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  نوع رویداد را انتخاب کنید:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {QUICK_REPORT_TYPES.map((item) => {
                    const meta = TRAFFIC_REPORT_TYPE_META[item];
                    const Icon = getTypeIcon(item);
                    const active = type === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        data-testid={`quick-report-type-${item}`}
                        onClick={() => handleSelectType(item)}
                        className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border-2 transition cursor-pointer ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-xs"
                          style={{ backgroundColor: meta.color }}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="text-[11px] font-bold text-center leading-tight">
                          {meta.labelFa}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Severity Pills */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">شدت وضعیت:</label>
                <div className="grid grid-cols-4 gap-2">
                  {SEVERITIES.map((s) => {
                    const meta = TRAFFIC_SEVERITY_META[s];
                    const active = severity === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSeverity(s)}
                        className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                          active
                            ? `${meta.badgeClass} ring-2 ring-offset-1 ring-slate-900/15`
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {meta.labelFa}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Axis Selector + Coordinate Controls */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
                <div className="space-y-1">
                  <label
                    htmlFor="quick-report-axis"
                    className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5 text-teal-700" />
                    محور جاده‌ای استان هرمزگان (اسنپ سریع به نقطه حادثه‌خیز ۲۰۲۵)
                  </label>
                  <select
                    id="quick-report-axis"
                    value={selectedAxisId}
                    onChange={(e) => handleSelectAxis(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {HORMOZGAN_ACCIDENT_AXES_2025.map((axis) => (
                      <option key={axis.id} value={axis.id}>
                        {axis.nameFa} — {axis.incidents2025} مورد در ۲۰۲۵
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-red-600" />
                    <span>مختصات ثبت:</span>
                    <span className="font-mono font-bold text-slate-900" dir="ltr">
                      {effectiveLat.toFixed(4)}, {effectiveLon.toFixed(4)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleUseGps}
                      disabled={locating}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-[11px] font-semibold text-slate-800 cursor-pointer disabled:opacity-50"
                    >
                      <LocateFixed className="w-3.5 h-3.5 text-teal-700" />
                      {locating ? 'در حال دریافت...' : 'موقعیت GPS فعلی'}
                    </button>
                    <button
                      type="button"
                      data-testid="quick-report-pick-map"
                      onClick={onStartPickOnMap}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-[11px] font-semibold text-red-700 cursor-pointer"
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      انتخاب روی نقشه
                    </button>
                  </div>
                </div>
              </div>

              {/* Title + Description */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label
                    htmlFor="quick-report-title-input"
                    className="text-xs font-bold text-slate-800"
                  >
                    عنوان گزارش
                  </label>
                  <input
                    id="quick-report-title-input"
                    type="text"
                    required
                    minLength={TRAFFIC_REPORT_BOUNDS.titleMin}
                    maxLength={TRAFFIC_REPORT_BOUNDS.titleMax}
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setTitleTouched(true);
                    }}
                    placeholder="مثال: تصادف دو خودرو در محدوده جلابی"
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="quick-report-note"
                    className="text-xs font-bold text-slate-800"
                  >
                    توضیحات تکمیلی (اختیاری)
                  </label>
                  <textarea
                    id="quick-report-note"
                    rows={2}
                    maxLength={TRAFFIC_REPORT_BOUNDS.descriptionMax}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="مثلاً: یک لاین باز است، دوربین سیار مستقر در شانه راست یا مسیر جایگزین پیشنهادی..."
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              {/* Submit Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveTab('axes2025')}
                  className="text-[11px] font-semibold text-teal-800 hover:underline cursor-pointer"
                >
                  مشاهده محورهای حادثه‌خیز ۲۰۲۵
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                  >
                    بستن
                  </button>
                  <button
                    type="submit"
                    data-testid="quick-report-submit"
                    disabled={submitting || !user}
                    className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 shadow-xs cursor-pointer"
                  >
                    {submitting ? 'در حال انتشار...' : 'انتشار فوری روی نقشه'}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Transparency Banner */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-[11px] text-amber-900 leading-relaxed">
                <strong>پایه مرجع ۲۰۲۵ محورهای حادثه‌خیز هرمزگان:</strong>{' '}
                این نمای کلی شامل برآورد مرجع برای ۱۰ محور اصلی استان جهت برنامه‌ریزی ایمنی سفر است
                و از یک فید زنده دولتی دریافت نمی‌شود. گزارش‌های لحظه‌ای کاربران در تب «ثبت سریع گزارش»
                به‌صورت زنده در پایگاه داده ابری ذخیره می‌شوند.
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-[10px] font-semibold text-slate-500">مجموع محورهای تحت پوشش</div>
                  <div className="text-lg font-extrabold text-slate-900 font-mono mt-0.5">
                    {summary.totalAxes.toLocaleString('fa-IR')}
                  </div>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                  <div className="text-[10px] font-semibold text-red-700">حوادث مرجع ۲۰۲۵</div>
                  <div className="text-lg font-extrabold text-red-800 font-mono mt-0.5">
                    {summary.totalIncidents.toLocaleString('fa-IR')}
                  </div>
                </div>
                <div className="bg-orange-50 border border-orange-200 rounded-xl p-3">
                  <div className="text-[10px] font-semibold text-orange-700">برآورد مصدومان</div>
                  <div className="text-lg font-extrabold text-orange-800 font-mono mt-0.5">
                    {summary.totalInjuries.toLocaleString('fa-IR')}
                  </div>
                </div>
                <div className="bg-slate-900 text-white rounded-xl p-3">
                  <div className="text-[10px] font-semibold text-slate-300">محورهای بحرانی</div>
                  <div className="text-lg font-extrabold text-amber-400 font-mono mt-0.5">
                    {summary.criticalAxes.toLocaleString('fa-IR')}
                  </div>
                </div>
              </div>

              {/* Search & Risk Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={axisSearch}
                    onChange={(e) => setAxisSearch(e.target.value)}
                    placeholder="جستجوی محور، شهرستان یا نقطه حادثه‌خیز..."
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl pr-9 pl-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
                  {(
                    [
                      { id: 'all', label: 'همه' },
                      { id: 'critical', label: 'بحرانی' },
                      { id: 'high', label: 'پرخطر' },
                      { id: 'medium', label: 'متوسط' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRiskFilter(opt.id)}
                      className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                        riskFilter === opt.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Axes List */}
              <div className="space-y-2.5">
                {filteredAxes.map((axis) => {
                  const meta = ACCIDENT_RISK_META[axis.riskLevel];
                  const pct = Math.max(12, Math.round((axis.incidents2025 / maxIncidents) * 100));
                  return (
                    <div
                      key={axis.id}
                      className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2 hover:border-slate-300 transition"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                            >
                              {meta.labelFa}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                              {axis.routeCode}
                            </span>
                            <span className="text-[10px] text-slate-500">{axis.regionFa}</span>
                          </div>
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900 pt-0.5">
                            {axis.nameFa}
                          </h3>
                        </div>
                        <div className="text-left shrink-0">
                          <div className="text-sm font-extrabold font-mono text-red-700">
                            {axis.incidents2025.toLocaleString('fa-IR')} مورد
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {axis.injuryEstimate.toLocaleString('fa-IR')} مصدوم ·{' '}
                            {axis.fatalEstimate.toLocaleString('fa-IR')} فوتی
                          </div>
                        </div>
                      </div>

                      {/* Relative intensity bar */}
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: meta.color }}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-600">
                        <div>
                          <span className="font-bold text-slate-700">نقطه کانونی:</span>{' '}
                          {axis.hotspot.labelFa}
                        </div>
                        <div>
                          <span className="font-bold text-slate-700">اوج حوادث:</span>{' '}
                          {axis.peakWindowFa}
                        </div>
                        <div className="sm:col-span-2">
                          <span className="font-bold text-slate-700">علل اصلی:</span>{' '}
                          {axis.primaryCausesFa}
                        </div>
                        <div className="sm:col-span-2 text-teal-800">
                          <span className="font-bold">توصیه ایمنی:</span>{' '}
                          {axis.recommendedActionFa}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => onFocusAxis(axis)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5 text-teal-700" />
                          نمایش روی نقشه
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReportFromAxis(axis)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          ثبت گزارش در این محور
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredAxes.length === 0 && (
                  <div className="text-center py-6 text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                    محوری با این عبارت یا فیلتر خطر یافت نشد.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
