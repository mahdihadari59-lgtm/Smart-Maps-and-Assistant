/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Disc,
  FlipHorizontal2,
  LocateFixed,
  Moon,
  Navigation,
  RefreshCw,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { speedSourceLabelFa, type SpeedSource } from '../utils/gpsSpeedTracker.ts';
import { toPersianDigits } from '../utils/shamsiCalendar.ts';

interface DriveModeHudProps {
  open: boolean;
  onClose: () => void;
  speedKmh: number;
  speedLimitKmh: number;
  speedSource: SpeedSource;
  gpsActive: boolean;
  gpsAccuracyM: number | null;
  onToggleGps: () => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  destinationLabel: string;
  nextInstructionFa: string;
  remainingKm: number;
  remainingMin: number;
  nearestCameraName?: string | null;
  nearestCameraDistanceM?: number | null;
  offRouteDistanceM?: number | null;
  onReroute?: () => void;
  isRecordingTrip: boolean;
  onToggleTripRecording: () => void;
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

export function DriveModeHud({
  open,
  onClose,
  speedKmh,
  speedLimitKmh,
  speedSource,
  gpsActive,
  gpsAccuracyM,
  onToggleGps,
  voiceEnabled,
  onToggleVoice,
  destinationLabel,
  nextInstructionFa,
  remainingKm,
  remainingMin,
  nearestCameraName,
  nearestCameraDistanceM,
  offRouteDistanceM,
  onReroute,
  isRecordingTrip,
  onToggleTripRecording,
}: DriveModeHudProps) {
  const [nightMode, setNightMode] = useState(true);
  const [mirrorHud, setMirrorHud] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockSupported, setWakeLockSupported] = useState(false);

  // Screen Wake Lock API so phone screen stays awake on car mount
  useEffect(() => {
    if (!open) return;
    const nav = navigator as unknown as {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    if (!nav.wakeLock || typeof nav.wakeLock.request !== 'function') {
      setWakeLockSupported(false);
      setWakeLockActive(false);
      return;
    }

    setWakeLockSupported(true);
    let sentinel: WakeLockSentinelLike | null = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        const lock = await nav.wakeLock!.request('screen');
        if (cancelled) {
          await lock.release().catch(() => {});
          return;
        }
        sentinel = lock;
        setWakeLockActive(true);
      } catch {
        setWakeLockActive(false);
      }
    };

    void acquire();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !cancelled) {
        void acquire();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (sentinel) {
        void sentinel.release().catch(() => {});
      }
      setWakeLockActive(false);
    };
  }, [open]);

  if (!open) return null;

  const isOverLimit = speedKmh > speedLimitKmh;
  const isNearCamera =
    typeof nearestCameraDistanceM === 'number' && nearestCameraDistanceM <= 1200;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="حالت رانندگی تمام‌صفحه HUD"
      className={`fixed inset-0 z-[90] flex flex-col justify-between p-4 sm:p-6 transition-colors ${
        nightMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-950'
      }`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
              gpsActive
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                : 'bg-amber-500/20 text-amber-300 border-amber-500/50'
            } ${!nightMode && gpsActive ? '!text-emerald-800 !bg-emerald-100 !border-emerald-300' : ''} ${
              !nightMode && !gpsActive ? '!text-amber-900 !bg-amber-100 !border-amber-300' : ''
            }`}
          >
            <LocateFixed className="w-3.5 h-3.5" />
            {gpsActive
              ? gpsAccuracyM !== null
                ? `GPS زنده (±${toPersianDigits(gpsAccuracyM)} متر)`
                : 'در حال قفل GPS...'
              : 'GPS خاموش'}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border ${
              wakeLockActive
                ? 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                : 'bg-slate-500/15 text-slate-400 border-slate-500/30'
            }`}
          >
            {wakeLockActive
              ? 'صفحه بیدار است (Wake Lock)'
              : wakeLockSupported
                ? 'Wake Lock در انتظار'
                : 'Wake Lock پشتیبانی نمی‌شود'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTripRecording}
            className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold border cursor-pointer ${
              isRecordingTrip
                ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                : nightMode
                  ? 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Disc className="w-3.5 h-3.5" />
            {isRecordingTrip ? 'در حال ضبط سفر' : 'ضبط سفر'}
          </button>

          <button
            type="button"
            onClick={() => setMirrorHud((v) => !v)}
            title="حالت آینه‌ای برای بازتاب روی شیشه جلو"
            className={`p-2 rounded-xl border cursor-pointer ${
              mirrorHud
                ? 'bg-sky-600 text-white border-sky-500'
                : nightMode
                  ? 'bg-slate-900 text-slate-200 border-slate-700'
                  : 'bg-white text-slate-800 border-slate-300'
            }`}
          >
            <FlipHorizontal2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setNightMode((v) => !v)}
            title="تغییر حالت شب و روز"
            className={`p-2 rounded-xl border cursor-pointer ${
              nightMode
                ? 'bg-slate-900 text-amber-300 border-slate-700'
                : 'bg-white text-slate-800 border-slate-300'
            }`}
          >
            {nightMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="خروج از حالت رانندگی HUD"
            className="inline-flex items-center gap-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
          >
            <X className="w-4 h-4" />
            خروج
          </button>
        </div>
      </div>

      {/* Main Mirrored HUD Surface */}
      <div
        className={`flex-1 flex flex-col justify-center items-center gap-6 py-4 transition-transform ${
          mirrorHud ? '-scale-x-100' : ''
        }`}
      >
        {/* Off-route Alert Banner */}
        {typeof offRouteDistanceM === 'number' && offRouteDistanceM > 0 && (
          <div className="w-full max-w-2xl rounded-2xl border-2 border-amber-400 bg-amber-500/20 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
            <div className="flex items-center gap-2 text-amber-200">
              <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400" />
              <span>
                خروج از مسیر ({toPersianDigits(offRouteDistanceM)} متر انحراف)
              </span>
            </div>
            {onReroute && (
              <button
                type="button"
                onClick={onReroute}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-500 text-slate-950 px-3 py-1.5 text-xs font-black cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                بازمحاسبه مسیر
              </button>
            )}
          </div>
        )}

        {/* Giant Speedometer + Iranian Limit Sign */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-14">
          <div className="text-center">
            <div
              className={`text-[110px] sm:text-[150px] font-black leading-none tabular-nums tracking-tight ${
                isOverLimit
                  ? 'text-rose-500'
                  : nightMode
                    ? 'text-emerald-300'
                    : 'text-teal-700'
              }`}
            >
              {toPersianDigits(speedKmh)}
            </div>
            <div className="text-lg font-bold opacity-75 mt-1">کیلومتر بر ساعت</div>
            <div className="mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold bg-white/10 border border-current/20">
              {speedSourceLabelFa(speedSource)}
            </div>
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-full border-[10px] border-red-600 bg-white text-slate-950 flex flex-col items-center justify-center shadow-2xl tabular-nums">
              <span className="text-5xl font-black leading-none">
                {toPersianDigits(speedLimitKmh)}
              </span>
              <span className="text-xs font-extrabold text-slate-700 mt-1">سقف مجاز</span>
            </div>
            {isOverLimit && (
              <span className="rounded-full bg-rose-600 text-white px-4 py-1 text-xs font-black animate-pulse">
                سرعت بیش از حد مجاز!
              </span>
            )}
          </div>
        </div>

        {/* Next Turn & Camera Proximity */}
        <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            className={`rounded-2xl border p-4 space-y-1.5 ${
              nightMode
                ? 'bg-slate-900/90 border-slate-700'
                : 'bg-white border-slate-300 shadow-sm'
            }`}
          >
            <div className="text-xs font-bold opacity-70 flex items-center gap-1.5">
              <Navigation className="w-4 h-4 text-teal-400" />
              مقصد: {destinationLabel}
            </div>
            <div className="text-base sm:text-lg font-extrabold leading-relaxed">
              {nextInstructionFa}
            </div>
          </div>

          <div
            className={`rounded-2xl border p-4 space-y-2 ${
              isNearCamera
                ? 'bg-red-950/70 border-red-500 text-red-100'
                : nightMode
                  ? 'bg-slate-900/90 border-slate-700'
                  : 'bg-white border-slate-300 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Camera className={`w-4 h-4 ${isNearCamera ? 'text-red-400' : 'text-amber-400'}`} />
                نزدیک‌ترین دوربین سرعت‌سنج
              </span>
              {typeof nearestCameraDistanceM === 'number' && (
                <span className="tabular-nums text-sm font-black">
                  {toPersianDigits(
                    nearestCameraDistanceM < 1000
                      ? `${nearestCameraDistanceM} متر`
                      : `${(nearestCameraDistanceM / 1000).toFixed(1)} کم`
                  )}
                </span>
              )}
            </div>
            <div className="text-sm font-semibold opacity-90">
              {nearestCameraName ?? 'در محدوده دوربین ثبت نشده'}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-500/30">
        <div className="flex items-center gap-6 tabular-nums">
          <div>
            <div className="text-[11px] opacity-65">باقی‌مانده</div>
            <div className="text-xl font-black">
              {toPersianDigits(remainingKm.toFixed(1))} کم
            </div>
          </div>
          <div>
            <div className="text-[11px] opacity-65">زمان تقریبی</div>
            <div className="text-xl font-black">
              {toPersianDigits(remainingMin)} دقیقه
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleGps}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
              gpsActive ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-white'
            }`}
          >
            <LocateFixed className="w-4 h-4" />
            {gpsActive ? 'GPS فعال' : 'روشن‌کردن GPS'}
          </button>

          <button
            type="button"
            onClick={onToggleVoice}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
              voiceEnabled ? 'bg-teal-600 text-white' : 'bg-slate-700 text-slate-200'
            }`}
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {voiceEnabled ? 'صدا فعال' : 'بی‌صدا'}
          </button>
        </div>
      </div>
    </div>
  );
}
