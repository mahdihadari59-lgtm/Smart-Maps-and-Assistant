/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import {
  ArrowLeftRight,
  Camera,
  CloudSun,
  Compass,
  Crosshair,
  Droplets,
  Gauge,
  Globe,
  Layers,
  LocateFixed,
  MapPin,
  Maximize2,
  Mic,
  Minus,
  Navigation,
  Pause,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Sparkles,
  Square,
  Volume2,
  Waves,
  Wind,
} from 'lucide-react';
import type { ComputedRoutePlan, GeoRecord } from '../types/geo.ts';
import type { DriverVoiceShortcut } from '../types/voiceShortcut.ts';
import { auth } from '../lib/firebase.ts';
import {
  HORMOZGAN_ANCHORS,
} from '../data/hormozganSeed.ts';
import {
  HORMOZGAN_COASTLINE_POLYS,
  HORMOZGAN_CORRIDORS,
  HORMOZGAN_MAP_CITIES,
} from '../data/hormozganGeo.ts';
import { projectHormozgan } from '../utils/geoRules.ts';
import { estimateLegMinutes, haversineDistanceKm } from '../utils/routingEngine.ts';
import {
  bearingToDirectionFa,
  computeBearingDeg,
  formatIsoToShamsi,
  toPersianDigits,
} from '../utils/shamsiCalendar.ts';
import {
  fetchLiveWeather,
  severityLabelFa,
  type LiveWeatherResponse,
} from '../utils/weatherClient.ts';
import {
  executeDriverShortcut,
  matchDriverShortcut,
  subscribeDriverShortcuts,
} from '../lib/driverShortcuts.ts';
import { DriverVoiceShortcutsPanel } from './DriverVoiceShortcutsPanel.tsx';
import { MapboxHormozganCanvas } from './MapboxHormozganCanvas.tsx';
import {
  setActivePersianSpeechRate,
  speakPersianFluently,
  stopPersianSpeech,
} from '../utils/persianSpeech.ts';
import {
  HORMOZGAN_SPEED_CAMERAS,
  SPEED_CAMERA_TYPE_META,
} from '../data/hormozganSpeedCameras.ts';
import {
  evaluateSpeedAlert,
  findNearestSpeedCamera,
  findUpcomingSpeedCameras,
  resolveActiveSpeedLimitKmh,
  shouldSpeakSpeedAlert,
} from '../utils/speedCameraAlerts.ts';
import { playTrafficAlertChime } from '../utils/trafficVoiceAlerts.ts';
import type { GpsTarget } from '../utils/globalSearch.ts';
import { BandarAbbasCityRouter, type CityHudSnapshot } from './BandarAbbasCityRouter.tsx';
import { DriveModeHud } from './DriveModeHud.tsx';
import { TripRecorderPanel } from './TripRecorderPanel.tsx';
import { isInsideBandarAbbas } from '../utils/bandarAbbasRouting.ts';
import {
  computeRealGpsSpeed,
  resolveSpeedAfterStaleness,
  speedSourceLabelFa,
  type GpsFixSample,
  type SpeedSource,
} from '../utils/gpsSpeedTracker.ts';
import {
  appendRealGpsPointToTrip,
  finalizeTrip,
  loadSavedTrips,
  saveTrips,
  startTripDraft,
  type ActiveTripDraft,
  type RecordedTrip,
} from '../utils/tripRecorder.ts';

interface LiveGpsRoutingViewProps {
  records: GeoRecord[];
  initialDestination?: GpsTarget | null;
}

interface RoutePointOption {
  key: string;
  label: string;
  city: string;
  lat: number;
  lon: number;
  kind: 'gps' | 'anchor' | 'record';
}

const MAP_W = 920;
const MAP_H = 490;

function polyToSvgPath(coords: Array<[number, number]>): string {
  return (
    coords
      .map(([lat, lon], idx) => {
        const { x, y } = projectHormozgan(lat, lon, MAP_W, MAP_H);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

function lineToSvgPath(coords: Array<[number, number]>): string {
  return coords
    .map(([lat, lon], idx) => {
      const { x, y } = projectHormozgan(lat, lon, MAP_W, MAP_H);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function buildRouteWaypoints(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number,
  segments = 24
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const dLat = toLat - fromLat;
  const dLon = toLon - fromLon;
  const dist = Math.hypot(dLat, dLon);
  const perpScale = dist > 0.25 ? 0.06 : 0.02;
  const nx = dist > 0 ? -dLon / dist : 0;
  const ny = dist > 0 ? dLat / dist : 0;

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const curve = Math.sin(t * Math.PI) * perpScale * dist;
    pts.push([fromLat + dLat * t + ny * curve, fromLon + dLon * t + nx * curve]);
  }
  return pts;
}

export function LiveGpsRoutingView({
  records,
  initialDestination,
}: LiveGpsRoutingViewProps) {
  // Real GPS / user location state
  const [userLat, setUserLat] = useState<number>(27.1832);
  const [userLon, setUserLon] = useState<number>(56.2666);
  const [gpsAccuracyM, setGpsAccuracyM] = useState<number | null>(null);
  const [gpsActive, setGpsActive] = useState<boolean>(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<string>('موقعیت پیش‌فرض: بندرعباس (برای ردیابی واقعی GPS را فعال کنید)');
  const [liveSpeedKmh, setLiveSpeedKmh] = useState<number>(0);
  const [liveSpeedSource, setLiveSpeedSource] = useState<SpeedSource>('none');
  const [hasRealGpsFix, setHasRealGpsFix] = useState<boolean>(false);
  const [lastGpsFixAt, setLastGpsFixAt] = useState<number | null>(null);
  const prevGpsFixRef = useRef<GpsFixSample | null>(null);
  const [liveHeadingDeg, setLiveHeadingDeg] = useState<number | null>(null);
  const [routingScope, setRoutingScope] = useState<'city' | 'province'>('city');
  const [hudOpen, setHudOpen] = useState<boolean>(false);
  const [cityHudSnapshot, setCityHudSnapshot] = useState<CityHudSnapshot | null>(null);
  const [activeTrip, setActiveTrip] = useState<ActiveTripDraft | null>(null);
  const [savedTrips, setSavedTrips] = useState<RecordedTrip[]>(() => loadSavedTrips());
  const [fuelRate, setFuelRate] = useState<number>(8.0);
  const [tripElapsedSec, setTripElapsedSec] = useState<number>(0);

  // Origin / Destination selection
  const [originKey, setOriginKey] = useState<string>('my-location');
  const [destinationKey, setDestinationKey] = useState<string>(() => {
    const first = records[0];
    return first ? `rec-${first.id}` : 'anchor-qeshm';
  });

  // Navigation & animated vehicle simulation
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simProgress, setSimProgress] = useState<number>(0); // 0..1

  // Interactive map camera (SVG zoom/pan)
  const [zoom, setZoom] = useState<number>(1.05);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStateRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const [mapMode, setMapMode] = useState<'vector' | 'mapbox'>('vector');
  const [mapboxToken, setMapboxToken] = useState<string>('');

  // Weather state
  const [weather, setWeather] = useState<LiveWeatherResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Voice & shortcuts state
  const [voiceAssistantActive, setVoiceAssistantActive] = useState<boolean>(true);
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [speechLog, setSpeechLog] = useState<string>('دستیار صوتی ناوبری آماده است.');
  const [voiceQuery, setVoiceQuery] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const recognitionRef = useRef<{ stop?: () => void } | null>(null);
  const [verifiedUid, setVerifiedUid] = useState<string | null>(
    auth.currentUser?.emailVerified ? auth.currentUser.uid : null
  );
  const [driverShortcuts, setDriverShortcuts] = useState<DriverVoiceShortcut[]>([]);

  // Speed limit & speed camera voice alerts
  const [speedAlertsEnabled, setSpeedAlertsEnabled] = useState<boolean>(true);
  const [showSpeedCameras, setShowSpeedCameras] = useState<boolean>(true);
  const [speedToleranceKmh, setSpeedToleranceKmh] = useState<0 | 5 | 10>(0);
  const [testSpeedOverride, setTestSpeedOverride] = useState<number | null>(null);
  const lastSpeedAlertAtRef = useRef<Record<string, number>>({});

  // Optional Mapbox token discovery from backend safe config
  useEffect(() => {
    let active = true;
    fetch('/api/settings/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const tok = typeof data.mapboxToken === 'string' ? data.mapboxToken.trim() : '';
        if (tok.startsWith('pk.')) {
          setMapboxToken(tok);
        }
      })
      .catch(() => {
        // Keep vector Hormozgan map when offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((user) => {
      setVerifiedUid(user?.emailVerified ? user.uid : null);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeDriverShortcuts(verifiedUid, setDriverShortcuts);
    return () => unsub();
  }, [verifiedUid]);

  // All selectable route points (deep-linked target + My Location + province anchors + records)
  const routeOptions = useMemo<RoutePointOption[]>(() => {
    const opts: RoutePointOption[] = [
      {
        key: 'my-location',
        label: 'موقعیت مکانی من (GPS زنده)',
        city: 'موقعیت فعلی',
        lat: userLat,
        lon: userLon,
        kind: 'gps',
      },
      ...(initialDestination
        ? [
            {
              key: `deeplink-${initialDestination.id}`,
              label: `${initialDestination.label} (${initialDestination.city})`,
              city: initialDestination.city,
              lat: initialDestination.lat,
              lon: initialDestination.lon,
              kind: 'record' as const,
            },
          ]
        : []),
      ...HORMOZGAN_ANCHORS.map((a) => ({
        key: `anchor-${a.id}`,
        label: `${a.nameFa} (مرکز شهرستان/جزیره)`,
        city: a.nameFa,
        lat: a.lat,
        lon: a.lon,
        kind: 'anchor' as const,
      })),
      ...records
        .filter((r) => r.lat !== 0 && r.lon !== 0)
        .map((r) => ({
          key: `rec-${r.id}`,
          label: `${r.name} — ${r.city}`,
          city: r.city,
          lat: r.lat,
          lon: r.lon,
          kind: 'record' as const,
        })),
    ];
    return opts;
  }, [records, userLat, userLon, initialDestination]);

  useEffect(() => {
    if (!initialDestination) return;
    setDestinationKey(`deeplink-${initialDestination.id}`);
    setSimProgress(0);
    setSpeechLog(`مقصد از جست‌وجو یا نقشه تنظیم شد: ${initialDestination.label}`);
    setRoutingScope(
      isInsideBandarAbbas(initialDestination.lat, initialDestination.lon) ? 'city' : 'province'
    );
  }, [initialDestination]);

  const originPoint = useMemo(
    () => routeOptions.find((o) => o.key === originKey) ?? routeOptions[0],
    [routeOptions, originKey]
  );

  const destinationPoint = useMemo(
    () =>
      routeOptions.find((o) => o.key === destinationKey) ??
      routeOptions.find((o) => o.key === 'anchor-qeshm') ??
      routeOptions[1] ??
      routeOptions[0],
    [routeOptions, destinationKey]
  );

  const routeWaypoints = useMemo(
    () =>
      buildRouteWaypoints(
        originPoint.lat,
        originPoint.lon,
        destinationPoint.lat,
        destinationPoint.lon,
        32
      ),
    [originPoint.lat, originPoint.lon, destinationPoint.lat, destinationPoint.lon]
  );

  const totalDistanceKm = useMemo(
    () =>
      haversineDistanceKm(
        originPoint.lat,
        originPoint.lon,
        destinationPoint.lat,
        destinationPoint.lon
      ),
    [originPoint.lat, originPoint.lon, destinationPoint.lat, destinationPoint.lon]
  );

  const totalDurationMin = useMemo(
    () => estimateLegMinutes(totalDistanceKm),
    [totalDistanceKm]
  );

  const totalBearingDeg = useMemo(
    () =>
      computeBearingDeg(
        originPoint.lat,
        originPoint.lon,
        destinationPoint.lat,
        destinationPoint.lon
      ),
    [originPoint.lat, originPoint.lon, destinationPoint.lat, destinationPoint.lon]
  );

  // Compute animated vehicle coordinates + bearing
  const vehicleTelemetry = useMemo(() => {
    if (isSimulating && routeWaypoints.length >= 2) {
      const scaled = simProgress * (routeWaypoints.length - 1);
      const idx = Math.min(Math.floor(scaled), routeWaypoints.length - 2);
      const frac = scaled - idx;
      const p1 = routeWaypoints[idx];
      const p2 = routeWaypoints[idx + 1];
      const lat = p1[0] + (p2[0] - p1[0]) * frac;
      const lon = p1[1] + (p2[1] - p1[1]) * frac;
      const bearing = computeBearingDeg(p1[0], p1[1], p2[0], p2[1]);
      const remainingKm = Number(
        haversineDistanceKm(lat, lon, destinationPoint.lat, destinationPoint.lon).toFixed(1)
      );
      const simSpeed = totalDistanceKm > 25 ? 74 : 46;
      return {
        lat,
        lon,
        bearing,
        speedKmh: simProgress >= 0.995 ? 0 : simSpeed,
        remainingKm,
        remainingMin: estimateLegMinutes(remainingKm),
      };
    }

    const baseLat = originKey === 'my-location' ? userLat : originPoint.lat;
    const baseLon = originKey === 'my-location' ? userLon : originPoint.lon;
    const remKm = haversineDistanceKm(baseLat, baseLon, destinationPoint.lat, destinationPoint.lon);
    return {
      lat: baseLat,
      lon: baseLon,
      bearing: liveHeadingDeg ?? totalBearingDeg,
      speedKmh: gpsActive ? liveSpeedKmh : 0,
      remainingKm: remKm,
      remainingMin: estimateLegMinutes(remKm),
    };
  }, [
    isSimulating,
    routeWaypoints,
    simProgress,
    originKey,
    userLat,
    userLon,
    originPoint.lat,
    originPoint.lon,
    destinationPoint.lat,
    destinationPoint.lon,
    liveHeadingDeg,
    totalBearingDeg,
    gpsActive,
    liveSpeedKmh,
    totalDistanceKm,
  ]);

  // Smooth simulation timer (respects prefers-reduced-motion gently via longer step)
  useEffect(() => {
    if (!isSimulating) return;
    const timer = window.setInterval(() => {
      setSimProgress((prev) => {
        const next = prev + 0.008;
        if (next >= 1) {
          setIsSimulating(false);
          return 1;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [isSimulating]);

  // Real Geolocation watch with hardware speed preference + Haversine fallback
  useEffect(() => {
    if (!gpsActive) {
      setLiveSpeedKmh(0);
      setLiveSpeedSource('none');
      setHasRealGpsFix(false);
      setLastGpsFixAt(null);
      setGpsAccuracyM(null);
      prevGpsFixRef.current = null;
      return;
    }
    if (!('geolocation' in navigator)) {
      setGpsStatusMsg('مرورگر شما از GPS پشتیبانی نمی‌کند؛ می‌توانید مبدأ را از لیست انتخاب کنید.');
      setGpsActive(false);
      return;
    }

    setGpsStatusMsg('در حال دریافت سیگنال واقعی GPS خودرو...');
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const nowMs = pos.timestamp || Date.now();
        const accuracyM = Number.isFinite(pos.coords.accuracy)
          ? Math.round(pos.coords.accuracy)
          : null;
        const currFix: GpsFixSample = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          timestampMs: nowMs,
          accuracyM,
          sensorSpeedMs:
            pos.coords.speed !== null && Number.isFinite(pos.coords.speed)
              ? pos.coords.speed
              : null,
          headingDeg:
            pos.coords.heading !== null && Number.isFinite(pos.coords.heading)
              ? pos.coords.heading
              : null,
        };

        const computed = computeRealGpsSpeed(prevGpsFixRef.current, currFix);
        prevGpsFixRef.current = currFix;

        setUserLat(currFix.lat);
        setUserLon(currFix.lon);
        setGpsAccuracyM(accuracyM);
        setHasRealGpsFix(true);
        setLastGpsFixAt(Date.now());
        setLiveSpeedKmh(computed.speedKmh);
        setLiveSpeedSource(computed.source);
        setActiveTrip((prev) => {
          if (!prev) return prev;
          const appended = appendRealGpsPointToTrip(prev, {
            lat: currFix.lat,
            lon: currFix.lon,
            timestampMs: currFix.timestampMs,
            speedKmh: computed.speedKmh,
            accuracyM,
          });
          return appended.draft;
        });
        if (computed.headingDeg !== null) {
          setLiveHeadingDeg(computed.headingDeg);
        }
        setGpsStatusMsg(
          `GPS واقعی متصل (دقت ±${toPersianDigits(accuracyM ?? 0)} متر · ${speedSourceLabelFa(computed.source)})`
        );
      },
      (err) => {
        const reason =
          err.code === 1
            ? 'مجوز دسترسی به موقعیت مکانی در مرورگر رد شد'
            : err.code === 2
              ? 'سیگنال موقعیت‌یاب در دسترس نیست (خارج از پوشش GPS)'
              : 'زمان انتظار دریافت GPS تمام شد';
        setGpsStatusMsg(`خطای GPS: ${reason}. برای سرعت واقعی، دسترسی Location دستگاه را روشن کنید.`);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 1000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [gpsActive]);

  // Decay speed to 0 km/h if no fresh GPS fix arrives (vehicle stopped / signal lost)
  useEffect(() => {
    if (!gpsActive) return;
    const id = window.setInterval(() => {
      if (lastGpsFixAt === null) return;
      setLiveSpeedKmh((prev) => resolveSpeedAfterStaleness(prev, lastGpsFixAt, Date.now(), 8000));
    }, 2000);
    return () => window.clearInterval(id);
  }, [gpsActive, lastGpsFixAt]);

  // Live elapsed timer for active trip recording
  useEffect(() => {
    if (!activeTrip) {
      setTripElapsedSec(0);
      return;
    }
    const id = window.setInterval(() => {
      setTripElapsedSec(Math.max(0, Math.round((Date.now() - activeTrip.startedAtMs) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTrip]);

  const handleStartTrip = useCallback((titleFa: string) => {
    setGpsActive(true);
    setActiveTrip(startTripDraft(titleFa, fuelRate, Date.now()));
  }, [fuelRate]);

  const handleStopTrip = useCallback(() => {
    setActiveTrip((curr) => {
      if (!curr) return null;
      const finalized = finalizeTrip(curr, Date.now());
      setSavedTrips((prev) => {
        const next = [finalized, ...prev];
        saveTrips(next);
        return next;
      });
      return null;
    });
  }, []);

  const handleDeleteTrip = useCallback((id: string) => {
    setSavedTrips((prev) => {
      const next = prev.filter((t) => t.id !== id);
      saveTrips(next);
      return next;
    });
  }, []);

  const handleToggleTripRecording = useCallback(() => {
    if (activeTrip) {
      handleStopTrip();
    } else {
      handleStartTrip(
        routingScope === 'city'
          ? `سفر بندرعباس`
          : `سفر به ${destinationPoint.city}`
      );
    }
  }, [activeTrip, handleStopTrip, handleStartTrip, routingScope, destinationPoint.city]);

  // Fetch live weather for active user/origin coordinate
  const weatherLatKey = Math.round(vehicleTelemetry.lat * 20) / 20;
  const weatherLonKey = Math.round(vehicleTelemetry.lon * 20) / 20;
  const activeCityLabel = originKey === 'my-location' ? 'موقعیت فعلی من' : originPoint.city;

  const loadWeather = useCallback(async (lat: number, lon: number, city: string) => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const data = await fetchLiveWeather(lat, lon, city);
      setWeather(data);
    } catch {
      setWeatherError('دریافت وضعیت جوی انجام نشد.');
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWeather(weatherLatKey, weatherLonKey, activeCityLabel);
  }, [weatherLatKey, weatherLonKey, activeCityLabel, loadWeather]);

  useEffect(() => {
    setActivePersianSpeechRate(speechRate);
  }, [speechRate]);

  useEffect(() => {
    return () => {
      stopPersianSpeech();
    };
  }, []);

  // Speed-limit & speed-camera proximity monitoring
  const effectiveSpeedKmh = testSpeedOverride ?? vehicleTelemetry.speedKmh;
  const effectiveSpeedSource: SpeedSource =
    testSpeedOverride !== null
      ? 'manual'
      : isSimulating
        ? 'demo'
        : gpsActive && hasRealGpsFix
          ? liveSpeedSource
          : 'none';
  const realProgressRatio = isSimulating
    ? simProgress
    : isNavigating && totalDistanceKm > 0
      ? Math.max(0, Math.min(1, 1 - vehicleTelemetry.remainingKm / totalDistanceKm))
      : 0;
  const nearestCamera = useMemo(
    () => findNearestSpeedCamera(vehicleTelemetry.lat, vehicleTelemetry.lon),
    [vehicleTelemetry.lat, vehicleTelemetry.lon]
  );
  const upcomingCameras = useMemo(
    () => findUpcomingSpeedCameras(vehicleTelemetry.lat, vehicleTelemetry.lon, 60).slice(0, 4),
    [vehicleTelemetry.lat, vehicleTelemetry.lon]
  );
  const activeSpeedLimitKmh = useMemo(
    () => resolveActiveSpeedLimitKmh(totalDistanceKm, nearestCamera),
    [totalDistanceKm, nearestCamera]
  );
  const speedAlertEval = useMemo(
    () =>
      evaluateSpeedAlert({
        currentSpeedKmh: effectiveSpeedKmh,
        activeLimitKmh: activeSpeedLimitKmh,
        nearestCamera,
        toleranceKmh: speedToleranceKmh,
      }),
    [effectiveSpeedKmh, activeSpeedLimitKmh, nearestCamera, speedToleranceKmh]
  );

  useEffect(() => {
    if (!speedAlertsEnabled || !voiceAssistantActive || !speedAlertEval.spokenText) return;
    const isActiveDrive = isSimulating || gpsActive || testSpeedOverride !== null;
    if (!isActiveDrive) return;
    const key =
      speedAlertEval.kind === 'over_limit'
        ? `over-${speedAlertEval.activeLimitKmh}`
        : `${speedAlertEval.kind}-${nearestCamera?.camera.id ?? 'road'}`;
    const cooldown = speedAlertEval.isUrgent ? 18000 : 25000;
    const now = Date.now();
    if (!shouldSpeakSpeedAlert(key, lastSpeedAlertAtRef.current, now, cooldown)) return;
    lastSpeedAlertAtRef.current[key] = now;
    setSpeechLog(speedAlertEval.spokenText);
    void playTrafficAlertChime(speedAlertEval.isUrgent).then(() =>
      speakPersianFluently(speedAlertEval.spokenText!, {
        style: 'navigation',
        language: 'fa-IR',
        rate: Math.max(0.8, Math.min(1.6, speechRate)),
      })
    );
  }, [
    speedAlertsEnabled,
    voiceAssistantActive,
    speedAlertEval,
    isSimulating,
    gpsActive,
    testSpeedOverride,
    nearestCamera,
    speechRate,
  ]);

  const speakInstruction = (text: string) => {
    setSpeechLog(text);
    if (!voiceAssistantActive) return;
    void speakPersianFluently(text, {
      style: 'navigation',
      language: 'fa-IR',
      rate: Math.max(0.75, Math.min(1.75, speechRate)),
      pitch: 1.0,
      volume: 1.0,
    });
  };

  const handleSwapEndpoints = () => {
    const prevOrigin = originKey;
    const prevDest = destinationKey;
    setOriginKey(prevDest);
    setDestinationKey(prevOrigin);
    setSimProgress(0);
  };

  const handleStartNavigation = () => {
    setIsNavigating(true);
    setGpsActive(true);
    setOriginKey('my-location');
    setIsSimulating(false);
    setTestSpeedOverride(null);
    setSimProgress(0);
    speakInstruction(
      `ناوبری واقعی با GPS به سمت ${destinationPoint.label} آغاز شد. موقعیت و سرعت خودرو صرفاً از سنسور واقعی دستگاه دریافت می‌شود.`
    );
  };

  const handleStopNavigation = () => {
    setIsNavigating(false);
    setIsSimulating(false);
    setSimProgress(0);
    speakInstruction('مسیریابی متوقف شد.');
  };

  const handleFitFullProvince = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleFocusOnVehicle = () => {
    const pos = projectHormozgan(vehicleTelemetry.lat, vehicleTelemetry.lon, MAP_W, MAP_H);
    const targetZoom = 1.9;
    setZoom(targetZoom);
    setPan({
      x: (MAP_W / 2 - pos.x) * targetZoom,
      y: (MAP_H / 2 - pos.y) * targetZoom,
    });
  };

  const handleZoomBy = (delta: number) => {
    setZoom((prev) => Math.max(0.9, Math.min(4.2, Number((prev + delta).toFixed(2)))));
  };

  const handleMapWheel = (e: ReactWheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    handleZoomBy(e.deltaY < 0 ? 0.2 : -0.2);
  };

  const handleMapMouseDown = (e: ReactMouseEvent<SVGSVGElement>) => {
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handleMapMouseMove = (e: ReactMouseEvent<SVGSVGElement>) => {
    if (!dragStateRef.current.active) return;
    setPan({
      x: dragStateRef.current.origX + (e.clientX - dragStateRef.current.startX),
      y: dragStateRef.current.origY + (e.clientY - dragStateRef.current.startY),
    });
  };

  const handleMapMouseUp = () => {
    dragStateRef.current.active = false;
  };

  const handleShortcutOrFallbackCommand = async (rawCommand: string) => {
    const trimmed = rawCommand.trim();
    if (!trimmed) return;

    const matched = matchDriverShortcut(trimmed, driverShortcuts);
    if (matched) {
      try {
        const resolution = await executeDriverShortcut({
          shortcut: matched.shortcut,
          lat: userLat,
          lon: userLon,
        });
        speakInstruction(resolution.spokenText);
        if (resolution.suggestedTarget) {
          const t = resolution.suggestedTarget;
          const existingRec = records.find(
            (r) => r.name.includes(t.name) || t.name.includes(r.name)
          );
          if (existingRec) {
            setDestinationKey(`rec-${existingRec.id}`);
          } else {
            const existingAnchor = HORMOZGAN_ANCHORS.find((a) => t.city.includes(a.nameFa));
            if (existingAnchor) setDestinationKey(`anchor-${existingAnchor.id}`);
          }
        }
        return;
      } catch {
        // Fallback below
      }
    }

    const q = trimmed.toLowerCase();
    if (q.includes('آب') || q.includes('هوا') || q.includes('دریا')) {
      if (weather) {
        speakInstruction(
          `دمای فعلی ${weather.current.temperatureC} درجه سانتی‌گراد، ${weather.current.conditionFa}، سرعت باد ${weather.current.windSpeedKmh} کیلومتر بر ساعت. ${weather.marineAdvisory.labelFa}.`
        );
        return;
      }
    }
    if (q.includes('فاصله') || q.includes('زمان') || q.includes('مقصد')) {
      speakInstruction(
        `فاصله تا ${destinationPoint.city} حدود ${Math.round(vehicleTelemetry.remainingKm)} کیلومتر و زمان باقی‌مانده تقریباً ${vehicleTelemetry.remainingMin} دقیقه است.`
      );
      return;
    }
    speakInstruction(`فرمان «${trimmed}» ثبت شد. می‌توانید از میانبرهای صوتی رانندگان نیز استفاده کنید.`);
  };

  const startLiveSpeechRecognition = () => {
    type SpeechRecCtor = new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onstart: (() => void) | null;
      onresult: ((ev: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechLog('تشخیص گفتار مرورگر پشتیبانی نمی‌شود؛ فرمان را تایپ کنید یا از دکمه‌های میانبر استفاده کنید.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop?.();
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'fa-IR';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;
      let finalTranscript = '';

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechLog('میکروفون روشن است؛ فرمان خود را بیان کنید.');
      };
      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) finalTranscript += ` ${piece}`;
          else interim += piece;
        }
        const combined = (finalTranscript || interim).trim();
        if (combined) setVoiceQuery(combined);
      };
      recognition.onerror = () => {
        setIsListening(false);
        setSpeechLog('دریافت صوت انجام نشد؛ فرمان را تایپ کنید.');
      };
      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        if (finalTranscript.trim()) void handleShortcutOrFallbackCommand(finalTranscript.trim());
      };
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  // Precomputed SVG geometry for full Hormozgan map
  const coastPaths = useMemo(
    () =>
      HORMOZGAN_COASTLINE_POLYS.map((poly) => ({
        ...poly,
        d: polyToSvgPath(poly.coords),
      })),
    []
  );

  const corridorPaths = useMemo(
    () =>
      HORMOZGAN_CORRIDORS.map((c) => ({
        ...c,
        d: lineToSvgPath(c.points),
      })),
    []
  );

  const routeSvgPath = useMemo(() => lineToSvgPath(routeWaypoints), [routeWaypoints]);
  const originSvg = useMemo(
    () => projectHormozgan(originPoint.lat, originPoint.lon, MAP_W, MAP_H),
    [originPoint.lat, originPoint.lon]
  );
  const destSvg = useMemo(
    () => projectHormozgan(destinationPoint.lat, destinationPoint.lon, MAP_W, MAP_H),
    [destinationPoint.lat, destinationPoint.lon]
  );
  const vehicleSvg = useMemo(
    () => projectHormozgan(vehicleTelemetry.lat, vehicleTelemetry.lon, MAP_W, MAP_H),
    [vehicleTelemetry.lat, vehicleTelemetry.lon]
  );
  const mapboxActiveRoute = useMemo<ComputedRoutePlan>(
    () => ({
      originLabel: originPoint.label,
      originLat: originPoint.lat,
      originLon: originPoint.lon,
      stops: [],
      totalDistanceKm,
      totalDurationMin,
      polyline: routeWaypoints,
      modelUsed: 'live-gps-routing',
    }),
    [
      originPoint.label,
      originPoint.lat,
      originPoint.lon,
      totalDistanceKm,
      totalDurationMin,
      routeWaypoints,
    ]
  );

  return (
    <div className="space-y-5" dir="rtl">
      {/* Compact Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-teal-800 flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-teal-700" />
            <span>مسیریابی زنده GPS</span>
            <span className="text-slate-300">·</span>
            <span>نقشه کامل استان هرمزگان و جزایر</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            موقعیت من، مبدا و مقصد، پایش خودرو و هواشناسی شمسی
          </h2>
          <p className="text-xs text-slate-600">{gpsStatusMsg}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 text-xs font-bold">
            <button
              type="button"
              onClick={() => setRoutingScope('city')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                routingScope === 'city'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              درون‌شهری بندرعباس
            </button>
            <button
              type="button"
              onClick={() => setRoutingScope('province')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                routingScope === 'province'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              استانی و جزایر
            </button>
          </div>

          <button
            type="button"
            onClick={() => setHudOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer border bg-indigo-700 hover:bg-indigo-800 text-white border-indigo-700"
          >
            <Maximize2 className="w-4 h-4" />
            حالت HUD رانندگی
          </button>

          <button
            type="button"
            onClick={() => setGpsActive((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
              gpsActive
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
            }`}
          >
            <LocateFixed className="w-4 h-4" />
            {gpsActive ? 'قطع GPS' : 'موقعیت مکانی من (GPS)'}
          </button>

          {routingScope === 'province' && (
            <button
              type="button"
              onClick={() =>
                speakInstruction(
                  `فاصله تا ${destinationPoint.city} ${Math.round(
                    vehicleTelemetry.remainingKm
                  )} کیلومتر، جهت ${bearingToDirectionFa(vehicleTelemetry.bearing)}.`
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              خوانش مسیر
            </button>
          )}
        </div>
      </div>

      {routingScope === 'city' ? (
        <BandarAbbasCityRouter
          userLat={userLat}
          userLon={userLon}
          gpsActive={gpsActive}
          gpsAccuracyM={gpsAccuracyM}
          liveSpeedKmh={liveSpeedKmh}
          liveSpeedSource={liveSpeedSource}
          hasRealGpsFix={hasRealGpsFix}
          onToggleGps={() => setGpsActive((prev) => !prev)}
          onHudSnapshot={setCityHudSnapshot}
          initialDestCoords={
            initialDestination
              ? {
                  lat: initialDestination.lat,
                  lon: initialDestination.lon,
                  label: initialDestination.label,
                  nonce: initialDestination.nonce,
                }
              : null
          }
        />
      ) : (
      <>
      {/* Main Layout: Controls + Full Hormozgan Map */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Route Origin / Destination & Vehicle Telemetry Panel */}
        <div className="xl:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-700" />
                تنظیم مبدأ و مقصد
              </h3>
              <button
                type="button"
                onClick={handleSwapEndpoints}
                title="جابه‌جایی مبدأ و مقصد"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                جابه‌جایی
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="routeOrigin" className="block text-xs font-semibold text-slate-700">
                  مبدأ حرکت
                </label>
                <select
                  id="routeOrigin"
                  value={originKey}
                  onChange={(e) => {
                    setOriginKey(e.target.value);
                    setSimProgress(0);
                  }}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                >
                  {routeOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="routeDest" className="block text-xs font-semibold text-slate-700">
                  مقصد سفر
                </label>
                <select
                  id="routeDest"
                  value={destinationKey}
                  onChange={(e) => {
                    setDestinationKey(e.target.value);
                    setSimProgress(0);
                  }}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                >
                  {routeOptions
                    .filter((opt) => opt.key !== 'my-location')
                    .map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            {/* Key Route Telemetry */}
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500">مسافت</div>
                <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                  {toPersianDigits(vehicleTelemetry.remainingKm.toFixed(1))} <span className="text-[10px] font-normal">کم</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500">زمان</div>
                <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                  {toPersianDigits(vehicleTelemetry.remainingMin)} <span className="text-[10px] font-normal">دقیقه</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500">جهت</div>
                <div className="text-xs font-bold text-teal-800 mt-1">
                  {bearingToDirectionFa(vehicleTelemetry.bearing)}
                </div>
              </div>
            </div>

            {/* Demo Warning Banner */}
            {(isSimulating || testSpeedOverride !== null) && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900">
                حالت شبیه‌سازی آزمایشی فعال است — موقعیت و سرعت نمایشی واقعی نیستند.
              </div>
            )}

            {/* Vehicle Controls */}
            <div className="flex items-center gap-2">
              {!isNavigating ? (
                <button
                  type="button"
                  onClick={handleStartNavigation}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  <LocateFixed className="w-4 h-4" />
                  شروع ناوبری واقعی (GPS)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopNavigation}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current" />
                  توقف ناوبری واقعی
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsSimulating((prev) => !prev)}
                title={isSimulating ? 'توقف شبیه‌سازی آزمایشی' : 'پیش‌نمایش دمو (موقعیت واقعی نیست)'}
                className={`inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  isSimulating
                    ? 'border-amber-400 bg-amber-100 text-amber-900'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
                }`}
              >
                {isSimulating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isSimulating ? 'توقف دمو' : 'شبیه‌سازی دمو'}</span>
              </button>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-600 tabular-nums">
                <span>
                  {isSimulating ? 'پیشرفت شبیه‌سازی آزمایشی' : 'پیشرفت واقعی روی مسیر'}
                </span>
                <span>{toPersianDigits(Math.round(realProgressRatio * 100))}٪</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 motion-reduce:transition-none ${
                    isSimulating ? 'bg-amber-500' : 'bg-teal-700'
                  }`}
                  style={{ width: `${Math.round(realProgressRatio * 100)}%` }}
                />
              </div>
            </div>

            {/* Vehicle Coordinates Readout */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-teal-700" />
                سرعت فعلی:{' '}
                <strong
                  className={
                    speedAlertEval.kind === 'over_limit' || speedAlertEval.kind === 'camera_over_limit'
                      ? 'text-rose-700'
                      : 'text-slate-900'
                  }
                >
                  {toPersianDigits(effectiveSpeedKmh)}
                </strong>{' '}
                کم/س
              </span>
              <span dir="ltr" className="font-mono text-slate-700">
                {vehicleTelemetry.lat.toFixed(4)}°N, {vehicleTelemetry.lon.toFixed(4)}°E
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${
                  effectiveSpeedSource === 'gps_sensor' || effectiveSpeedSource === 'gps_computed'
                    ? 'bg-emerald-100 text-emerald-800'
                    : effectiveSpeedSource === 'demo' || effectiveSpeedSource === 'manual'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                {speedSourceLabelFa(effectiveSpeedSource)}
              </span>
              {gpsAccuracyM !== null && (
                <span className="text-emerald-700 tabular-nums">
                  دقت GPS: ±{toPersianDigits(gpsAccuracyM)} متر
                </span>
              )}
            </div>
          </div>

          {/* Speed Limit & Speed Camera Voice Alert Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                {/* Iranian-style Circular Speed Limit Road Sign */}
                <div
                  aria-label={`سرعت مجاز ${activeSpeedLimitKmh} کیلومتر بر ساعت`}
                  className={`w-12 h-12 rounded-full border-[4px] flex flex-col items-center justify-center shrink-0 tabular-nums shadow-xs ${
                    speedAlertEval.kind === 'over_limit' || speedAlertEval.kind === 'camera_over_limit'
                      ? 'border-rose-600 bg-rose-50 text-rose-800 animate-pulse'
                      : 'border-red-600 bg-white text-slate-950'
                  }`}
                >
                  <span className="text-sm font-black leading-none">
                    {toPersianDigits(activeSpeedLimitKmh)}
                  </span>
                  <span className="text-[8px] font-bold text-slate-500 mt-0.5">کم/س</span>
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    اعلام سرعت مجاز و دوربین
                  </div>
                  <div className="text-[11px] text-slate-600 truncate mt-0.5">
                    {nearestCamera
                      ? `${nearestCamera.camera.nameFa} (${toPersianDigits(
                          nearestCamera.distanceM < 1000
                            ? `${nearestCamera.distanceM} متر`
                            : `${(nearestCamera.distanceM / 1000).toFixed(1)} کم`
                        )})`
                      : 'بدون دوربین نزدیک'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSpeedAlertsEnabled((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer transition ${
                  speedAlertsEnabled
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {speedAlertsEnabled ? 'هشدار روشن' : 'هشدار خاموش'}
              </button>
            </div>

            {speedAlertEval.bannerText && (
              <div
                role="alert"
                className={`rounded-xl px-3 py-2 text-[11px] font-bold border flex items-center gap-2 ${
                  speedAlertEval.isUrgent
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{speedAlertEval.bannerText}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
              <div className="flex items-center gap-1">
                <span>حاشیه هشدار:</span>
                {([0, 5, 10] as const).map((tol) => (
                  <button
                    key={tol}
                    type="button"
                    onClick={() => setSpeedToleranceKmh(tol)}
                    className={`px-2 py-0.5 rounded-lg border font-bold cursor-pointer ${
                      speedToleranceKmh === tol
                        ? 'bg-teal-800 text-white border-teal-800'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    +{toPersianDigits(tol)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  speakInstruction(
                    speedAlertEval.spokenText ||
                      `سرعت مجاز این محور ${activeSpeedLimitKmh} کیلومتر بر ساعت است.${
                        nearestCamera
                          ? ` نزدیک‌ترین دوربین در فاصله ${
                              nearestCamera.distanceM < 1000
                                ? `${nearestCamera.distanceM} متری`
                                : `${(nearestCamera.distanceM / 1000).toFixed(1)} کیلومتری`
                            } قرار دارد.`
                          : ''
                      }`
                  )
                }
                className="inline-flex items-center gap-1 text-teal-800 hover:underline font-bold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                خوانش وضعیت سرعت
              </button>
            </div>

            {/* Interactive speed simulation slider for testing alerts safely indoors */}
            <div className="pt-2 border-t border-slate-100 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-600">
                <span>آزمایش دستی سرعت خودرو (تست هشدار):</span>
                <div className="flex items-center gap-2">
                  <span className="font-bold tabular-nums text-slate-900">
                    {testSpeedOverride !== null ? `${toPersianDigits(testSpeedOverride)} کم/س` : 'خودکار'}
                  </span>
                  {testSpeedOverride !== null && (
                    <button
                      type="button"
                      onClick={() => setTestSpeedOverride(null)}
                      className="text-teal-700 font-bold hover:underline cursor-pointer"
                    >
                      بازنشانی
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={140}
                step={5}
                value={testSpeedOverride ?? effectiveSpeedKmh}
                onChange={(e) => setTestSpeedOverride(Number(e.target.value))}
                className="w-full accent-rose-600 cursor-pointer"
              />
            </div>
          </div>

          {/* Voice Guidance Compact Card */}
          <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-3 border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-2 text-teal-200">
                <Mic className="w-4 h-4 text-teal-300" />
                دستیار صوتی رانندگی
              </span>
              <button
                type="button"
                onClick={() => setVoiceAssistantActive((prev) => !prev)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  voiceAssistantActive ? 'bg-teal-700 text-white' : 'bg-slate-700 text-slate-200'
                }`}
              >
                {voiceAssistantActive ? 'صدا روشن' : 'صدا خاموش'}
              </button>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed min-h-[38px]">{speechLog}</p>

            <div className="flex items-center gap-2 text-[11px] text-slate-300">
              <Sliders className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <span>سرعت خوانش:</span>
              <input
                type="range"
                min="0.75"
                max="1.75"
                step="0.05"
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="flex-1 accent-teal-400 cursor-pointer"
              />
              <span className="tabular-nums font-bold text-teal-200">{speechRate.toFixed(2)}x</span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!voiceQuery.trim()) return;
                const q = voiceQuery.trim();
                setVoiceQuery('');
                void handleShortcutOrFallbackCommand(q);
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={voiceQuery}
                onChange={(e) => setVoiceQuery(e.target.value)}
                placeholder="مثلاً: پمپ بنزین، هواشناسی دریا، فاصله تا مقصد..."
                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="button"
                onClick={startLiveSpeechRecognition}
                title="فرمان صوتی با میکروفون"
                className={`p-2 rounded-xl text-white transition cursor-pointer ${
                  isListening ? 'bg-rose-600' : 'bg-teal-700 hover:bg-teal-600'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
              <button
                type="submit"
                title="اجرای فرمان"
                className="p-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Full Interactive Hormozgan Map Canvas */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-teal-700" />
              <span className="text-sm font-bold text-slate-900">
                نقشه کامل استان هرمزگان (ساحل، جزایر، محورها و موقعیت خودرو)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {mapboxToken && (
                <button
                  type="button"
                  onClick={() => setMapMode((m) => (m === 'vector' ? 'mapbox' : 'vector'))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-teal-700" />
                  {mapMode === 'vector' ? 'نمای ماهواره‌ای Mapbox' : 'نقشه برداری هرمزگان'}
                </button>
              )}
              <button
                type="button"
                onClick={handleFocusOnVehicle}
                title="تمرکز روی خودروی کاربر"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5 text-teal-700" />
                خودرو
              </button>
              <button
                type="button"
                onClick={() => setShowSpeedCameras((v) => !v)}
                title="نمایش یا مخفی کردن دوربین‌های کنترل سرعت"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  showSpeedCameras
                    ? 'border-red-300 bg-red-50 text-red-700'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                دوربین‌ها
              </button>
              <button
                type="button"
                onClick={handleFitFullProvince}
                title="نمایش کل استان"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                کل استان
              </button>
              <button
                type="button"
                onClick={() => handleZoomBy(0.25)}
                aria-label="بزرگ‌نمایی"
                className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleZoomBy(-0.25)}
                aria-label="کوچک‌نمایی"
                className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Map Viewport */}
          {mapMode === 'mapbox' && mapboxToken ? (
            <div className="h-[460px] rounded-xl overflow-hidden border border-slate-200">
              <MapboxHormozganCanvas
                accessToken={mapboxToken}
                mapStyle="standard"
                records={records}
                selectedId={null}
                onSelectRecord={(rec) => {
                  setDestinationKey(`rec-${rec.id}`);
                  setSimProgress(0);
                }}
                activeRoute={mapboxActiveRoute}
                showTrafficHeatmap={false}
                corridors={[]}
                reports={[]}
                selectedReportId={null}
                onSelectReport={() => {}}
                reportMode={false}
                pendingPin={null}
                onPickCoordinate={() => {}}
                focusTarget={null}
              />
            </div>
          ) : (
            <div className="relative w-full h-[430px] sm:h-[480px] rounded-xl overflow-hidden border border-slate-200 bg-[#0b2a3c]">
              <svg
                viewBox={`0 0 ${MAP_W} ${MAP_H}`}
                className="w-full h-full cursor-grab active:cursor-grabbing select-none"
                onWheel={handleMapWheel}
                onMouseDown={handleMapMouseDown}
                onMouseMove={handleMapMouseMove}
                onMouseUp={handleMapMouseUp}
                onMouseLeave={handleMapMouseUp}
                role="img"
                aria-label="نقشه کامل هرمزگان با موقعیت زنده خودرو، مبدأ و مقصد"
              >
                <defs>
                  <linearGradient id="gulfSeaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0f3d56" />
                    <stop offset="100%" stopColor="#072233" />
                  </linearGradient>
                  <linearGradient id="landGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e8e2d5" />
                    <stop offset="100%" stopColor="#d9ceb8" />
                  </linearGradient>
                </defs>

                <rect width={MAP_W} height={MAP_H} fill="url(#gulfSeaGrad)" />

                <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`} style={{ transformOrigin: 'center center' }}>
                  {/* Subtle geographic grid */}
                  {[25.5, 26.0, 26.5, 27.0, 27.5, 28.0].map((lat) => {
                    const y = projectHormozgan(lat, 55, MAP_W, MAP_H).y;
                    return (
                      <line
                        key={`lat-${lat}`}
                        x1="0"
                        y1={y}
                        x2={MAP_W}
                        y2={y}
                        stroke="rgba(186,230,253,0.12)"
                        strokeDasharray="4 6"
                      />
                    );
                  })}
                  {[53, 54, 55, 56, 57, 58, 59].map((lon) => {
                    const x = projectHormozgan(27, lon, MAP_W, MAP_H).x;
                    return (
                      <line
                        key={`lon-${lon}`}
                        x1={x}
                        y1="0"
                        x2={x}
                        y2={MAP_H}
                        stroke="rgba(186,230,253,0.12)"
                        strokeDasharray="4 6"
                      />
                    );
                  })}

                  {/* Full Hormozgan Land & Islands */}
                  {coastPaths.map((poly) => (
                    <path
                      key={poly.id}
                      d={poly.d}
                      fill={poly.kind === 'mainland' ? 'url(#landGrad)' : '#ede6d6'}
                      stroke="#5d6f73"
                      strokeWidth={poly.kind === 'mainland' ? 1.4 : 1.1}
                    />
                  ))}

                  {/* Province Water Labels */}
                  <text
                    x={projectHormozgan(25.9, 54.4, MAP_W, MAP_H).x}
                    y={projectHormozgan(25.9, 54.4, MAP_W, MAP_H).y}
                    fill="rgba(186,230,253,0.45)"
                    fontSize="16"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    خلیج فارس
                  </text>
                  <text
                    x={projectHormozgan(25.4, 58.6, MAP_W, MAP_H).x}
                    y={projectHormozgan(25.4, 58.6, MAP_W, MAP_H).y}
                    fill="rgba(186,230,253,0.4)"
                    fontSize="14"
                    fontWeight="600"
                    textAnchor="middle"
                  >
                    دریای عمان
                  </text>

                  {/* Coastal Highways & Maritime Ferry Lines */}
                  {corridorPaths.map((c) => (
                    <path
                      key={c.id}
                      d={c.d}
                      fill="none"
                      stroke={c.kind === 'ferry' ? '#38bdf8' : '#7c8a8e'}
                      strokeWidth={c.kind === 'ferry' ? 1.6 : 2}
                      strokeDasharray={c.kind === 'ferry' ? '4 4' : undefined}
                      opacity={0.78}
                    />
                  ))}

                  {/* Active Route Polyline */}
                  <path
                    d={routeSvgPath}
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth={6}
                    strokeLinecap="round"
                    opacity={0.35}
                  />
                  <path
                    d={routeSvgPath}
                    fill="none"
                    stroke="#0d9488"
                    strokeWidth={3.6}
                    strokeLinecap="round"
                  />

                  {/* Province Cities (clickable to set destination) */}
                  {HORMOZGAN_MAP_CITIES.map((city) => {
                    const pt = projectHormozgan(city.lat, city.lon, MAP_W, MAP_H);
                    const anchorMatch = HORMOZGAN_ANCHORS.find((a) => a.id === city.id);
                    return (
                      <g
                        key={city.id}
                        transform={`translate(${pt.x}, ${pt.y})`}
                        className={anchorMatch ? 'cursor-pointer' : ''}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (anchorMatch) {
                            setDestinationKey(`anchor-${anchorMatch.id}`);
                            setSimProgress(0);
                          }
                        }}
                      >
                        <circle
                          r={city.major ? 4.2 : 3}
                          fill={city.major ? '#0f766e' : '#475569'}
                          stroke="#ffffff"
                          strokeWidth="1.2"
                        />
                        <text
                          y={-8}
                          textAnchor="middle"
                          fontSize={city.major ? '11' : '9.5'}
                          fontWeight={city.major ? '700' : '600'}
                          fill="#0f172a"
                          stroke="#f8fafc"
                          strokeWidth="2.5"
                          paintOrder="stroke"
                        >
                          {city.nameFa}
                        </text>
                      </g>
                    );
                  })}

                  {/* Speed Cameras Layer */}
                  {showSpeedCameras &&
                    HORMOZGAN_SPEED_CAMERAS.map((cam) => {
                      const pt = projectHormozgan(cam.lat, cam.lon, MAP_W, MAP_H);
                      const isNearest = nearestCamera?.camera.id === cam.id;
                      const meta = SPEED_CAMERA_TYPE_META[cam.cameraType];
                      return (
                        <g
                          key={cam.id}
                          transform={`translate(${pt.x}, ${pt.y})`}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            const dKm = haversineDistanceKm(
                              vehicleTelemetry.lat,
                              vehicleTelemetry.lon,
                              cam.lat,
                              cam.lon
                            );
                            speakInstruction(
                              `${meta.labelFa} در ${cam.nameFa}. سرعت مجاز ${cam.speedLimitKmh} کیلومتر بر ساعت. فاصله شما حدود ${dKm.toFixed(
                                1
                              )} کیلومتر است.`
                            );
                          }}
                        >
                          {isNearest && (
                            <circle r="11" fill="rgba(220,38,38,0.22)" stroke="#dc2626" strokeWidth="1" />
                          )}
                          <circle
                            r={isNearest ? 6.5 : 5}
                            fill="#ffffff"
                            stroke={meta.color}
                            strokeWidth="2"
                          />
                          <text
                            y="2.6"
                            textAnchor="middle"
                            fontSize="5.5"
                            fontWeight="800"
                            fill="#0f172a"
                          >
                            {cam.speedLimitKmh}
                          </text>
                        </g>
                      );
                    })}

                  {/* Origin Marker */}
                  <g transform={`translate(${originSvg.x}, ${originSvg.y})`}>
                    <circle r="7.5" fill="#0f766e" stroke="#ffffff" strokeWidth="2.2" />
                    <text
                      y="18"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#ffffff"
                      stroke="#0f172a"
                      strokeWidth="3"
                      paintOrder="stroke"
                    >
                      مبدأ
                    </text>
                  </g>

                  {/* Destination Marker */}
                  <g transform={`translate(${destSvg.x}, ${destSvg.y})`}>
                    <circle r="8.5" fill="#dc2626" stroke="#ffffff" strokeWidth="2.2" />
                    <circle r="3" fill="#ffffff" />
                    <text
                      y="-13"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#ffffff"
                      stroke="#7f1d1d"
                      strokeWidth="3"
                      paintOrder="stroke"
                    >
                      مقصد
                    </text>
                  </g>

                  {/* Animated User Vehicle Icon (شکلک ماشین کاربر) */}
                  <g
                    transform={`translate(${vehicleSvg.x}, ${vehicleSvg.y}) rotate(${vehicleTelemetry.bearing.toFixed(
                      1
                    )})`}
                    aria-label="شکلک ماشین کاربر"
                  >
                    {/* Subtle directional cone */}
                    <path d="M 0 -22 L -9 -4 L 9 -4 Z" fill="rgba(45,212,191,0.32)" />
                    {/* Vehicle halo */}
                    <circle r="13" fill="rgba(13,148,136,0.28)" stroke="#2dd4bf" strokeWidth="1.2" />
                    {/* Sleek top-down car silhouette */}
                    <rect x="-5.5" y="-9.5" width="11" height="19" rx="3.5" fill="#0f172a" stroke="#ffffff" strokeWidth="1.3" />
                    <rect x="-4" y="-5" width="8" height="4.5" rx="1.2" fill="#38bdf8" />
                    <rect x="-3.8" y="2.5" width="7.6" height="3" rx="1" fill="#64748b" />
                    {/* Headlights */}
                    <circle cx="-3" cy="-9.2" r="1.1" fill="#fef08a" />
                    <circle cx="3" cy="-9.2" r="1.1" fill="#fef08a" />
                  </g>
                </g>
              </svg>

              {/* Floating Turn-by-Turn & Vehicle Status Strip */}
              <div className="absolute bottom-3 inset-x-3 bg-slate-950/90 backdrop-blur-md border border-slate-700/80 text-white rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Compass className="w-5 h-5 text-teal-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {originPoint.city} ← {destinationPoint.label}
                    </div>
                    <div className="text-[11px] text-slate-300">
                      مسیر به سمت {bearingToDirectionFa(vehicleTelemetry.bearing)} · کلیک روی شهرهای نقشه برای تغییر مقصد
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
                  <div>
                    <span className="text-slate-400 text-[11px] ml-1">باقی‌مانده:</span>
                    <strong className="text-teal-300">
                      {toPersianDigits(vehicleTelemetry.remainingKm.toFixed(1))} کم
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] ml-1">زمان:</span>
                    <strong className="text-white">
                      {toPersianDigits(vehicleTelemetry.remainingMin)} دقیقه
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Compact Map Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-700 inline-block" /> مبدأ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" /> مقصد
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-teal-600 inline-block" /> مسیر فعال
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t border-dashed border-sky-500 inline-block" /> خط دریایی
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-900 inline-block" /> خودروی کاربر
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-white border-2 border-red-600 inline-block" /> دوربین کنترل سرعت
            </span>
          </div>

          {/* Upcoming Speed Cameras Strip */}
          {upcomingCameras.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
              <div className="text-[11px] font-bold text-slate-800 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-red-600" />
                  دوربین‌های کنترل سرعت نزدیک به موقعیت شما
                </span>
                <span className="text-slate-500 font-normal">برای خوانش صوتی روی دوربین بزنید</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {upcomingCameras.map((item) => (
                  <button
                    key={item.camera.id}
                    type="button"
                    onClick={() =>
                      speakInstruction(
                        `${SPEED_CAMERA_TYPE_META[item.camera.cameraType].labelFa} در ${item.camera.nameFa}. سرعت مجاز ${item.camera.speedLimitKmh} کیلومتر بر ساعت.`
                      )
                    }
                    className={`flex items-center justify-between gap-2 p-2 rounded-xl border text-right text-[11px] transition cursor-pointer ${
                      item.insideWarningZone
                        ? 'bg-rose-50 border-rose-300 text-rose-900'
                        : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">{item.camera.nameFa}</div>
                      <div className="text-[10px] text-slate-500">
                        {SPEED_CAMERA_TYPE_META[item.camera.cameraType].shortFa} ·{' '}
                        {item.distanceM < 1000
                          ? `${toPersianDigits(item.distanceM)} متر`
                          : `${toPersianDigits((item.distanceM / 1000).toFixed(1))} کم`}
                      </div>
                    </div>
                    <span className="w-8 h-8 rounded-full border-2 border-red-600 bg-white text-slate-900 font-black flex items-center justify-center shrink-0 tabular-nums">
                      {toPersianDigits(item.camera.speedLimitKmh)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live & 7-Day Shamsi Weather Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CloudSun className="w-5 h-5 text-sky-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                وضعیت جوی زنده و ۷ روزه (تقویم هجری شمسی ایران)
              </h3>
              <p className="text-[11px] text-slate-500">
                {weather
                  ? `منطقه: ${weather.city} · ${
                      weather.source === 'live' ? 'داده زنده جوی' : 'داده جایگزین آفلاین'
                    }`
                  : 'در حال دریافت اطلاعات هواشناسی...'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={weatherLoading}
            onClick={() => void loadWeather(vehicleTelemetry.lat, vehicleTelemetry.lon, activeCityLabel)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
            بروزرسانی هوا
          </button>
        </div>

        {weatherError && (
          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            {weatherError}
          </div>
        )}

        {weather && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="col-span-2 md:col-span-1 p-3.5 rounded-xl bg-slate-900 text-white">
                <div className="text-[11px] text-sky-300">{weather.current.conditionFa}</div>
                <div className="text-2xl font-bold tabular-nums mt-1">
                  {toPersianDigits(weather.current.temperatureC)}°C
                </div>
                <div className="text-[11px] text-slate-300 tabular-nums mt-0.5">
                  احساس دما: {toPersianDigits(weather.current.apparentTemperatureC)}°
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-sky-600" />
                  رطوبت
                </div>
                <div className="text-base font-bold text-slate-900 tabular-nums mt-1">
                  {toPersianDigits(weather.current.humidityPercent)}٪
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-teal-600" />
                  باد ({weather.current.windDirectionFa})
                </div>
                <div className="text-base font-bold text-slate-900 tabular-nums mt-1">
                  {toPersianDigits(weather.current.windSpeedKmh)} <span className="text-[11px] font-normal">کم/س</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500">فشار هوا</div>
                <div className="text-base font-bold text-slate-900 tabular-nums mt-1">
                  {toPersianDigits(weather.current.pressureHpa)} <span className="text-[11px] font-normal">hPa</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Waves className="w-3.5 h-3.5 text-sky-700" />
                  وضعیت دریا
                </div>
                <div
                  className={`text-xs font-bold mt-1 ${
                    weather.marineAdvisory.level === 'warning'
                      ? 'text-rose-700'
                      : weather.marineAdvisory.level === 'caution'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {weather.marineAdvisory.labelFa}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  موج: {weather.marineAdvisory.waveEstimateM}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {weather.daily.map((day, idx) => {
                const shamsi = formatIsoToShamsi(day.dateIso);
                return (
                  <div
                    key={day.dateIso}
                    className={`rounded-xl border p-3 text-center space-y-1.5 ${
                      idx === 0 ? 'bg-teal-50/70 border-teal-200' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">
                      {idx === 0 ? 'امروز' : shamsi.weekdayFa}
                    </div>
                    <div className="text-[11px] text-slate-500">{shamsi.shortDateFa}</div>
                    <div className="text-sm font-bold text-slate-900 tabular-nums">
                      {toPersianDigits(day.tempMaxC)}°{' '}
                      <span className="text-xs font-normal text-slate-400">
                        / {toPersianDigits(day.tempMinC)}°
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">{day.conditionFa}</div>
                    <div className="text-[10px] text-slate-500 tabular-nums">
                      باد {toPersianDigits(day.windMaxKmh)} · {severityLabelFa(day.severity)}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Driver Voice Shortcuts Panel (kept intact from previous feature) */}
      <DriverVoiceShortcutsPanel
        userLat={userLat}
        userLon={userLon}
        speechRate={speechRate}
        onSpokenOutput={(text) => setSpeechLog(text)}
        onSelectTarget={(target) => {
          const existing = records.find(
            (r) => r.name.includes(target.name) || target.name.includes(r.name)
          );
          if (existing) {
            setDestinationKey(`rec-${existing.id}`);
          } else {
            const anchor = HORMOZGAN_ANCHORS.find((a) => target.city.includes(a.nameFa));
            if (anchor) setDestinationKey(`anchor-${anchor.id}`);
          }
          setIsNavigating(true);
          setGpsActive(true);
          setOriginKey('my-location');
          setSimProgress(0);
          setIsSimulating(false);
          setTestSpeedOverride(null);
          speakInstruction(`مسیریابی واقعی با GPS به سمت ${target.name} تنظیم شد.`);
        }}
      />
      </>
      )}

      {/* Real-GPS Trip Recorder & History Panel (shared across City & Province routing) */}
      <TripRecorderPanel
        activeTrip={activeTrip}
        elapsedSec={tripElapsedSec}
        fuelRate={fuelRate}
        onChangeFuelRate={setFuelRate}
        savedTrips={savedTrips}
        onStartTrip={handleStartTrip}
        onStopTrip={handleStopTrip}
        onDeleteTrip={handleDeleteTrip}
      />

      {/* Fullscreen Drive Mode HUD with Screen Wake Lock */}
      <DriveModeHud
        open={hudOpen}
        onClose={() => setHudOpen(false)}
        speedKmh={routingScope === 'city' && cityHudSnapshot ? cityHudSnapshot.speedKmh : effectiveSpeedKmh}
        speedLimitKmh={
          routingScope === 'city' && cityHudSnapshot ? cityHudSnapshot.speedLimitKmh : activeSpeedLimitKmh
        }
        speedSource={
          routingScope === 'city' && cityHudSnapshot ? cityHudSnapshot.speedSource : effectiveSpeedSource
        }
        gpsActive={gpsActive}
        gpsAccuracyM={gpsAccuracyM}
        onToggleGps={() => setGpsActive((prev) => !prev)}
        voiceEnabled={voiceAssistantActive}
        onToggleVoice={() => setVoiceAssistantActive((prev) => !prev)}
        destinationLabel={
          routingScope === 'city' && cityHudSnapshot
            ? cityHudSnapshot.destinationLabel
            : destinationPoint.label
        }
        nextInstructionFa={
          routingScope === 'city' && cityHudSnapshot
            ? cityHudSnapshot.nextInstructionFa
            : `حرکت به سمت ${destinationPoint.city} — جهت ${bearingToDirectionFa(vehicleTelemetry.bearing)}`
        }
        remainingKm={
          routingScope === 'city' && cityHudSnapshot
            ? cityHudSnapshot.remainingKm
            : vehicleTelemetry.remainingKm
        }
        remainingMin={
          routingScope === 'city' && cityHudSnapshot
            ? cityHudSnapshot.remainingMin
            : vehicleTelemetry.remainingMin
        }
        nearestCameraName={
          routingScope === 'city' && cityHudSnapshot
            ? cityHudSnapshot.nearestCameraName
            : nearestCamera?.camera.nameFa ?? null
        }
        nearestCameraDistanceM={
          routingScope === 'city' && cityHudSnapshot
            ? cityHudSnapshot.nearestCameraDistanceM
            : nearestCamera?.distanceM ?? null
        }
        offRouteDistanceM={
          routingScope === 'city' && cityHudSnapshot ? cityHudSnapshot.offRouteDistanceM : null
        }
        onReroute={routingScope === 'city' ? cityHudSnapshot?.onReroute : undefined}
        isRecordingTrip={Boolean(activeTrip)}
        onToggleTripRecording={handleToggleTripRecording}
      />
    </div>
  );
}
