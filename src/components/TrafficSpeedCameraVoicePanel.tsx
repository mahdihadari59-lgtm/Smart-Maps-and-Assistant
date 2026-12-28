/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Gauge,
  MapPin,
  Navigation,
  ShieldAlert,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  HORMOZGAN_SPEED_CAMERAS,
  SPEED_CAMERA_TYPE_META,
  SPEED_CAMERA_ZONE_META,
  type HormozganSpeedCamera,
  type SpeedCameraZone,
} from '../data/hormozganSpeedCameras.ts';
import {
  evaluateSpeedAlert,
  shouldSpeakSpeedAlert,
} from '../utils/speedCameraAlerts.ts';
import { playTrafficAlertChime } from '../utils/trafficVoiceAlerts.ts';
import { speakPersianFluently, stopPersianSpeech } from '../utils/persianSpeech.ts';
import { toPersianDigits } from '../utils/shamsiCalendar.ts';

interface TrafficSpeedCameraVoicePanelProps {
  onSelectCameraOnMap?: (camera: HormozganSpeedCamera) => void;
}

type ZoneFilter = 'all' | SpeedCameraZone;

const ZONE_TABS: Array<{ id: ZoneFilter; labelFa: string }> = [
  { id: 'all', labelFa: 'همه سرعت‌سنج‌ها' },
  { id: 'bandar_abbas', labelFa: 'بندرعباس (شهری)' },
  { id: 'entry_corridor', labelFa: 'محورهای ورودی استان' },
  { id: 'provincial', labelFa: 'سایر محورها' },
];

export function TrafficSpeedCameraVoicePanel({
  onSelectCameraOnMap,
}: TrafficSpeedCameraVoicePanelProps) {
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>('all');
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [playChime, setPlayChime] = useState<boolean>(true);
  const [simSpeedKmh, setSimSpeedKmh] = useState<number>(80);
  const [toleranceKmh, setToleranceKmh] = useState<0 | 5 | 10>(0);
  const [selectedCameraId, setSelectedCameraId] = useState<string>(
    HORMOZGAN_SPEED_CAMERAS[0].id
  );
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [lastAnnouncement, setLastAnnouncement] = useState<string>(
    'آماده برای اعلام صوتی سرعت‌سنج‌های بندرعباس و دروازه‌های ورودی استان هرمزگان.'
  );

  const lastAlertAtRef = useRef<Record<string, number>>({});

  useEffect(() => {
    return () => {
      stopPersianSpeech();
    };
  }, []);

  const filteredCameras = useMemo(() => {
    if (zoneFilter === 'all') return HORMOZGAN_SPEED_CAMERAS;
    return HORMOZGAN_SPEED_CAMERAS.filter((c) => (c.zone ?? 'provincial') === zoneFilter);
  }, [zoneFilter]);

  const counts = useMemo(
    () => ({
      all: HORMOZGAN_SPEED_CAMERAS.length,
      bandar_abbas: HORMOZGAN_SPEED_CAMERAS.filter((c) => c.zone === 'bandar_abbas').length,
      entry_corridor: HORMOZGAN_SPEED_CAMERAS.filter((c) => c.zone === 'entry_corridor').length,
      provincial: HORMOZGAN_SPEED_CAMERAS.filter((c) => (c.zone ?? 'provincial') === 'provincial').length,
    }),
    []
  );

  const selectedCamera = useMemo(
    () =>
      HORMOZGAN_SPEED_CAMERAS.find((c) => c.id === selectedCameraId) ??
      HORMOZGAN_SPEED_CAMERAS[0],
    [selectedCameraId]
  );

  const selectedEvaluation = useMemo(
    () =>
      evaluateSpeedAlert({
        currentSpeedKmh: simSpeedKmh,
        activeLimitKmh: selectedCamera.speedLimitKmh,
        nearestCamera: {
          camera: selectedCamera,
          distanceM: Math.min(350, Math.round(selectedCamera.warningRadiusM * 0.4)),
          insideWarningZone: true,
        },
        toleranceKmh,
      }),
    [simSpeedKmh, selectedCamera, toleranceKmh]
  );

  const speakWithOptionalChime = async (id: string, text: string, urgent: boolean) => {
    if (!voiceEnabled) {
      setLastAnnouncement(text);
      return;
    }
    stopPersianSpeech();
    setSpeakingId(id);
    setLastAnnouncement(text);
    if (playChime) {
      await playTrafficAlertChime(urgent);
    }
    await speakPersianFluently(text, {
      style: 'navigation',
      language: 'fa-IR',
      onEnd: () => setSpeakingId((prev) => (prev === id ? null : prev)),
      onError: () => setSpeakingId((prev) => (prev === id ? null : prev)),
    });
  };

  // Auto-trigger voice warning when simulated speed crosses the selected camera's limit
  useEffect(() => {
    if (!voiceEnabled || !selectedEvaluation.spokenText) return;
    if (selectedEvaluation.kind !== 'camera_over_limit') return;
    const key = `panel-${selectedCamera.id}-${selectedCamera.speedLimitKmh}`;
    const now = Date.now();
    if (!shouldSpeakSpeedAlert(key, lastAlertAtRef.current, now, 12000)) return;
    lastAlertAtRef.current[key] = now;
    void speakWithOptionalChime(key, selectedEvaluation.spokenText, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEvaluation.kind, selectedEvaluation.spokenText, selectedCamera.id]);

  const handleReadEntryGatesSummary = () => {
    const entryCams = HORMOZGAN_SPEED_CAMERAS.filter(
      (c) => c.zone === 'entry_corridor' || c.zone === 'bandar_abbas'
    );
    const bndCount = entryCams.filter((c) => c.zone === 'bandar_abbas').length;
    const gateCount = entryCams.filter((c) => c.zone === 'entry_corridor').length;
    const text = `گزارش صوتی سرعت‌سنج‌ها. هم‌اکنون ${bndCount} سرعت‌سنج فعال در معابر شهری و کمربندی بندرعباس و ${gateCount} سرعت‌سنج در محورهای ورودی استان هرمزگان شامل سیرجان، حاجی‌آباد، کهنوج به رودان، لار به کهورستان، خمیر به لنگه و بوشهر به پارسیان فعال هستند.`;
    void speakWithOptionalChime('summary-gates', text, false);
  };

  return (
    <section
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5 shadow-xs"
      dir="rtl"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-3 py-1 text-[11px] font-bold text-red-800 dark:text-red-200">
            <Camera className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
            سامانه هشدار صوتی سرعت‌سنج‌های بندرعباس و ورودی‌های استان
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
            پایش صوتی دوربین‌های کنترل سرعت ({toPersianDigits(counts.bandar_abbas)} شهری بندرعباس ·{' '}
            {toPersianDigits(counts.entry_corridor)} ورودی استان)
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            اعلام صوتی خودکار هنگام عبور از سقف سرعت مجاز، نزدیک شدن به سرعت‌سنج‌های بندرعباس و دروازه‌های ترانزیتی هرمزگان.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReadEntryGatesSummary}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            خوانش سرعت‌سنج‌های ورودی
          </button>

          <button
            type="button"
            onClick={() => {
              if (voiceEnabled) stopPersianSpeech();
              setVoiceEnabled((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
              voiceEnabled
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {voiceEnabled ? 'هشدار صوتی روشن' : 'هشدار صوتی خاموش'}
          </button>

          <button
            type="button"
            onClick={() => setPlayChime((c) => !c)}
            className={`rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
              playChime
                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            بوق هشدار: {playChime ? 'فعال' : 'خاموش'}
          </button>
        </div>
      </div>

      {/* Live Voice Alert Test & Simulation Bar */}
      <div className="rounded-2xl bg-slate-900 text-white border border-slate-800 p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-full border-[4px] border-red-600 bg-white text-slate-950 flex flex-col items-center justify-center shrink-0 tabular-nums">
              <span className="text-sm font-black leading-none">
                {toPersianDigits(selectedCamera.speedLimitKmh)}
              </span>
              <span className="text-[8px] font-bold text-slate-600">مجاز</span>
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5" />
                تست سرعت و هشدار صوتی روی دوربین منتخب
              </div>
              <div className="text-xs font-extrabold truncate mt-0.5">{selectedCamera.nameFa}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-300">حاشیه مجاز:</span>
            {([0, 5, 10] as const).map((tol) => (
              <button
                key={tol}
                type="button"
                onClick={() => setToleranceKmh(tol)}
                className={`px-2 py-1 rounded-lg border font-bold cursor-pointer ${
                  toleranceKmh === tol
                    ? 'bg-teal-600 border-teal-500 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                +{toPersianDigits(tol)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                if (speakingId) {
                  stopPersianSpeech();
                  setSpeakingId(null);
                  return;
                }
                const text =
                  selectedEvaluation.spokenText ??
                  `سرعت‌سنج ${selectedCamera.nameFa}. سرعت مجاز ${selectedCamera.speedLimitKmh} کیلومتر بر ساعت است.`;
                void speakWithOptionalChime(selectedCamera.id, text, selectedEvaluation.isUrgent);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 font-bold text-white cursor-pointer"
            >
              {speakingId ? (
                <>
                  <Square className="w-3 h-3 fill-current" />
                  توقف
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  تست هشدار
                </>
              )}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
            <span>سرعت شبیه‌سازی‌شده خودرو:</span>
            <strong
              className={
                selectedEvaluation.isUrgent ? 'text-rose-400 text-sm' : 'text-emerald-300 text-sm'
              }
            >
              {toPersianDigits(simSpeedKmh)} کم/س
            </strong>
          </div>
          <input
            type="range"
            min={20}
            max={130}
            step={5}
            value={simSpeedKmh}
            onChange={(e) => setSimSpeedKmh(Number(e.target.value))}
            className="w-full accent-rose-500 cursor-pointer"
          />
        </div>

        {selectedEvaluation.bannerText && (
          <div
            className={`rounded-xl px-3 py-2 text-[11px] font-bold border flex items-center gap-2 ${
              selectedEvaluation.isUrgent
                ? 'bg-rose-950/80 border-rose-500/70 text-rose-200'
                : 'bg-amber-950/70 border-amber-500/50 text-amber-200'
            }`}
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{selectedEvaluation.bannerText}</span>
          </div>
        )}

        <div className="text-[11px] text-slate-400 leading-relaxed">{lastAnnouncement}</div>
      </div>

      {/* Zone Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {ZONE_TABS.map((tab) => {
          const active = zoneFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setZoneFilter(tab.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-teal-700 text-white border-slate-900 dark:border-teal-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {tab.labelFa} ({toPersianDigits(counts[tab.id])})
            </button>
          );
        })}
      </div>

      {/* Cameras Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {filteredCameras.map((cam) => {
          const zone = cam.zone ?? 'provincial';
          const zoneMeta = SPEED_CAMERA_ZONE_META[zone];
          const typeMeta = SPEED_CAMERA_TYPE_META[cam.cameraType];
          const isSelected = cam.id === selectedCamera.id;
          const isSpeaking = speakingId === cam.id;

          return (
            <article
              key={cam.id}
              onClick={() => setSelectedCameraId(cam.id)}
              className={`rounded-2xl border p-4 space-y-2.5 transition cursor-pointer ${
                isSelected
                  ? 'border-red-500 bg-red-50/40 dark:bg-red-950/25 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 hover:border-sky-300 dark:hover:border-sky-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${zoneMeta.badgeClass}`}>
                    {zoneMeta.labelFa}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: typeMeta.color }}
                  >
                    {typeMeta.shortFa}
                  </span>
                </div>

                <div className="w-10 h-10 rounded-full border-[3px] border-red-600 bg-white text-slate-950 flex flex-col items-center justify-center shrink-0 tabular-nums">
                  <span className="text-xs font-black leading-none">
                    {toPersianDigits(cam.speedLimitKmh)}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                  {cam.nameFa}
                </h4>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  {cam.entryGateFa ?? cam.highwayFa} · {cam.directionFa}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
                <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 font-mono" dir="ltr">
                  <MapPin className="w-3 h-3" />
                  {cam.lat.toFixed(3)}, {cam.lon.toFixed(3)}
                </span>

                <div className="flex items-center gap-1.5">
                  {onSelectCameraOnMap && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCameraOnMap(cam);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[10px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Navigation className="w-3 h-3" />
                      نقشه
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCameraId(cam.id);
                      if (isSpeaking) {
                        stopPersianSpeech();
                        setSpeakingId(null);
                        return;
                      }
                      const text = `${typeMeta.labelFa} در ${cam.nameFa}. ${cam.entryGateFa ? `${cam.entryGateFa}. ` : ''}سرعت مجاز ${cam.speedLimitKmh} کیلومتر بر ساعت است.`;
                      void speakWithOptionalChime(cam.id, text, false);
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer ${
                      isSpeaking ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-700 hover:bg-teal-800'
                    }`}
                  >
                    {isSpeaking ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3 h-3" />}
                    {isSpeaking ? 'توقف' : 'پخش صوتی'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
