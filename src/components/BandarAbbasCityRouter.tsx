/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Camera,
  Car,
  Clock,
  Fuel,
  Gauge,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Pause,
  Play,
  Plus,
  Route,
  ShieldAlert,
  Square,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import {
  BANDAR_ABBAS_COAST_POLY,
  BANDAR_ABBAS_NODES,
  BANDAR_ABBAS_QUICK_ROUTES,
  BANDAR_ABBAS_ROAD_EDGES,
  NODE_KIND_LABEL_FA,
  ROAD_CLASS_META,
  TRAFFIC_FLOW_META,
  type BandarAbbasNode,
  type CityNodeKind,
} from '../data/bandarAbbasStreets.ts';
import { HORMOZGAN_SPEED_CAMERAS } from '../data/hormozganSpeedCameras.ts';
import {
  computeCityRoute,
  evaluateCruiseControl,
  isInsideBandarAbbas,
  projectBandarAbbas,
  resolveEdgeFlow,
  resolveTrafficSchedule,
  snapToNearestCityNode,
  type TrafficScheduleMode,
  type UrbanRouteMode,
} from '../utils/bandarAbbasRouting.ts';
import {
  findNearestSpeedCamera,
  shouldSpeakSpeedAlert,
} from '../utils/speedCameraAlerts.ts';
import { playTrafficAlertChime } from '../utils/trafficVoiceAlerts.ts';
import { speakPersianFluently, stopPersianSpeech } from '../utils/persianSpeech.ts';
import {
  findNearestSegmentIndex,
  speedSourceLabelFa,
  type SpeedSource,
} from '../utils/gpsSpeedTracker.ts';
import { detectOffRoute } from '../utils/tripRecorder.ts';
import { haversineDistanceKm } from '../utils/routingEngine.ts';
import { computeBearingDeg, toPersianDigits } from '../utils/shamsiCalendar.ts';

export interface CityHudSnapshot {
  destinationLabel: string;
  nextInstructionFa: string;
  remainingKm: number;
  remainingMin: number;
  speedLimitKmh: number;
  speedKmh: number;
  speedSource: SpeedSource;
  nearestCameraName: string | null;
  nearestCameraDistanceM: number | null;
  offRouteDistanceM: number | null;
  onReroute: () => void;
}

interface BandarAbbasCityRouterProps {
  userLat: number;
  userLon: number;
  gpsActive: boolean;
  gpsAccuracyM: number | null;
  liveSpeedKmh: number;
  liveSpeedSource: SpeedSource;
  hasRealGpsFix: boolean;
  onToggleGps: () => void;
  initialDestCoords?: { lat: number; lon: number; label: string; nonce: number } | null;
  onHudSnapshot?: (snapshot: CityHudSnapshot) => void;
}

type NodeFilter = 'all' | 'neighborhood' | 'boulevard' | 'alley_street';

const SVG_W = 920;
const SVG_H = 500;

const ROUTE_MODES: Array<{ id: UrbanRouteMode; labelFa: string }> = [
  { id: 'fastest', labelFa: 'سریع‌ترین' },
  { id: 'shortest', labelFa: 'کوتاه‌ترین' },
  { id: 'avoid_traffic', labelFa: 'فرار از ترافیک' },
  { id: 'avoid_alleys', labelFa: 'بدون کوچه تنگ' },
];

const SCHEDULE_MODES: Array<{ id: TrafficScheduleMode; labelFa: string }> = [
  { id: 'live', labelFa: 'جریان فعلی' },
  { id: 'morning', labelFa: 'اوج صبح' },
  { id: 'evening', labelFa: 'اوج عصر' },
  { id: 'night', labelFa: 'شب روان' },
];

const NODE_FILTER_LABELS: Array<{ id: NodeFilter; labelFa: string }> = [
  { id: 'all', labelFa: 'همه' },
  { id: 'neighborhood', labelFa: 'محلات' },
  { id: 'boulevard', labelFa: 'بلوارها' },
  { id: 'alley_street', labelFa: 'خیابان و کوچه' },
];

function matchesNodeFilter(kind: CityNodeKind, filter: NodeFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'neighborhood') return kind === 'neighborhood' || kind === 'landmark';
  if (filter === 'boulevard') return kind === 'boulevard';
  return kind === 'street' || kind === 'alley';
}

function buildCoastPath(): string {
  return (
    BANDAR_ABBAS_COAST_POLY.map(([lat, lon], idx) => {
      const p = projectBandarAbbas(lat, lon, SVG_W, SVG_H);
      return `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ') + ' Z'
  );
}

export function BandarAbbasCityRouter({
  userLat,
  userLon,
  gpsActive,
  gpsAccuracyM,
  liveSpeedKmh,
  liveSpeedSource,
  hasRealGpsFix,
  onToggleGps,
  initialDestCoords,
  onHudSnapshot,
}: BandarAbbasCityRouterProps) {
  const [originId, setOriginId] = useState<string>('saheli-haqqani');
  const [destId, setDestId] = useState<string>('alley-mokhaberat');
  const [routeMode, setRouteMode] = useState<UrbanRouteMode>('fastest');
  const [schedule, setSchedule] = useState<TrafficScheduleMode>('live');
  const [nodeFilter, setNodeFilter] = useState<NodeFilter>('all');
  const [searchText, setSearchText] = useState('');
  const [mapClickTarget, setMapClickTarget] = useState<'origin' | 'dest'>('dest');

  // Cruise control & drive monitoring state
  const [cruiseEnabled, setCruiseEnabled] = useState<boolean>(true);
  const [cruiseTargetKmh, setCruiseTargetKmh] = useState<number>(60);
  const [speedOverrideKmh, setSpeedOverrideKmh] = useState<number | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [isRealNavActive, setIsRealNavActive] = useState<boolean>(false);
  const [isDrivingSim, setIsDrivingSim] = useState<boolean>(false);
  const [simProgress, setSimProgress] = useState<number>(0); // 0..1 (demo only)
  const [voiceStatusFa, setVoiceStatusFa] = useState<string>(
    'آماده برای مسیریابی واقعی درون‌شهری بندرعباس با GPS و سرعت‌سنج دستگاه.'
  );

  const lastAlertMapRef = useRef<Record<string, number>>({});
  const lastSpokenSegRef = useRef<string | null>(null);

  const nodeMap = useMemo(
    () => new Map<string, BandarAbbasNode>(BANDAR_ABBAS_NODES.map((n) => [n.id, n])),
    []
  );

  const userInsideCity = useMemo(
    () => isInsideBandarAbbas(userLat, userLon),
    [userLat, userLon]
  );

  const snappedUser = useMemo(
    () => snapToNearestCityNode(userLat, userLon),
    [userLat, userLon]
  );

  // Deep-link destination snapping when inside Bandar Abbas
  useEffect(() => {
    if (!initialDestCoords) return;
    if (!isInsideBandarAbbas(initialDestCoords.lat, initialDestCoords.lon)) return;
    const nearest = snapToNearestCityNode(initialDestCoords.lat, initialDestCoords.lon);
    setDestId(nearest.node.id);
    setSimProgress(0);
    setVoiceStatusFa(
      `مقصد درون‌شهری نزدیک به «${initialDestCoords.label}» روی ${nearest.node.nameFa} تنظیم شد.`
    );
  }, [initialDestCoords]);

  const routePlan = useMemo(
    () => computeCityRoute(originId, destId, routeMode, schedule),
    [originId, destId, routeMode, schedule]
  );

  // Current active segment & REAL GPS vehicle position (or demo interpolation only in simulation mode)
  const vehicleState = useMemo(() => {
    const originNode = nodeMap.get(originId) ?? BANDAR_ABBAS_NODES[0];
    const destNode = nodeMap.get(destId) ?? BANDAR_ABBAS_NODES[BANDAR_ABBAS_NODES.length - 1];

    // Real GPS mode (default)
    if (!isDrivingSim) {
      const useRealCoord = hasRealGpsFix && gpsActive;
      const lat = useRealCoord ? userLat : originNode.lat;
      const lon = useRealCoord ? userLon : originNode.lon;
      const segments = routePlan?.segments ?? [];
      const activeSegIdx =
        useRealCoord && segments.length > 0 ? findNearestSegmentIndex(lat, lon, segments) : 0;
      const activeSegment = segments[activeSegIdx] ?? null;
      const remainingKm = Number(haversineDistanceKm(lat, lon, destNode.lat, destNode.lon).toFixed(2));
      const avgSpeed = Math.max(15, routePlan?.avgSpeedKmh ?? 32);
      const remainingMin = useRealCoord
        ? Math.max(0, Math.round((remainingKm / avgSpeed) * 60))
        : routePlan?.totalDurationMin ?? 0;
      return {
        lat,
        lon,
        bearing: activeSegment
          ? computeBearingDeg(
              activeSegment.fromNode.lat,
              activeSegment.fromNode.lon,
              activeSegment.toNode.lat,
              activeSegment.toNode.lon
            )
          : 90,
        activeSegIdx,
        activeSegment,
        remainingKm,
        remainingMin,
        simSpeedKmh: 0,
      };
    }

    // Explicit demo simulation mode
    if (!routePlan || routePlan.segments.length === 0) {
      return {
        lat: originNode.lat,
        lon: originNode.lon,
        bearing: 90,
        activeSegIdx: 0,
        activeSegment: null,
        remainingKm: 0,
        remainingMin: 0,
        simSpeedKmh: 0,
      };
    }

    const totalKm = Math.max(0.01, routePlan.totalDistanceKm);
    const targetKm = Math.min(totalKm, Math.max(0, simProgress * totalKm));
    let acc = 0;
    let activeSegIdx = routePlan.segments.length - 1;
    let segFrac = 1;

    for (let i = 0; i < routePlan.segments.length; i += 1) {
      const seg = routePlan.segments[i];
      if (acc + seg.distanceKm >= targetKm || i === routePlan.segments.length - 1) {
        activeSegIdx = i;
        segFrac = seg.distanceKm > 0 ? Math.min(1, Math.max(0, (targetKm - acc) / seg.distanceKm)) : 0;
        break;
      }
      acc += seg.distanceKm;
    }

    const seg = routePlan.segments[activeSegIdx];
    const lat = seg.fromNode.lat + (seg.toNode.lat - seg.fromNode.lat) * segFrac;
    const lon = seg.fromNode.lon + (seg.toNode.lon - seg.fromNode.lon) * segFrac;
    const bearing = computeBearingDeg(seg.fromNode.lat, seg.fromNode.lon, seg.toNode.lat, seg.toNode.lon);
    const remainingKm = Number(Math.max(0, totalKm - targetKm).toFixed(2));
    const remainingMin =
      totalKm > 0 ? Math.max(0, Math.round(routePlan.totalDurationMin * (remainingKm / totalKm))) : 0;
    const autoSimSpeed = cruiseEnabled
      ? Math.min(cruiseTargetKmh, seg.effectiveSpeedKmh + 6)
      : seg.effectiveSpeedKmh;

    return {
      lat,
      lon,
      bearing,
      activeSegIdx,
      activeSegment: seg,
      remainingKm,
      remainingMin,
      simSpeedKmh: simProgress >= 0.995 ? 0 : autoSimSpeed,
    };
  }, [
    routePlan,
    nodeMap,
    originId,
    destId,
    gpsActive,
    hasRealGpsFix,
    userLat,
    userLon,
    simProgress,
    isDrivingSim,
    cruiseEnabled,
    cruiseTargetKmh,
  ]);

  const effectiveSpeedKmh =
    speedOverrideKmh !== null
      ? speedOverrideKmh
      : isDrivingSim
        ? vehicleState.simSpeedKmh
        : gpsActive && hasRealGpsFix
          ? liveSpeedKmh
          : 0;

  const effectiveSpeedSource: SpeedSource =
    speedOverrideKmh !== null
      ? 'manual'
      : isDrivingSim
        ? 'demo'
        : gpsActive && hasRealGpsFix
          ? liveSpeedSource
          : 'none';

  const activeRoadLimitKmh = vehicleState.activeSegment?.edge.speedLimitKmh ?? 60;
  const activeRoadClass = vehicleState.activeSegment?.edge.roadClass ?? 'boulevard';
  const activeRoadNameFa =
    vehicleState.activeSegment?.edge.nameFa ?? 'بلوارهای اصلی بندرعباس';

  const cruiseEval = useMemo(
    () =>
      evaluateCruiseControl({
        currentSpeedKmh: effectiveSpeedKmh,
        cruiseEnabled,
        cruiseTargetKmh,
        roadLimitKmh: activeRoadLimitKmh,
        roadClass: activeRoadClass,
        roadNameFa: activeRoadNameFa,
      }),
    [effectiveSpeedKmh, cruiseEnabled, cruiseTargetKmh, activeRoadLimitKmh, activeRoadClass, activeRoadNameFa]
  );

  const cityCameras = useMemo(
    () => HORMOZGAN_SPEED_CAMERAS.filter((c) => isInsideBandarAbbas(c.lat, c.lon)),
    []
  );

  const nearestCityCamera = useMemo(
    () => findNearestSpeedCamera(vehicleState.lat, vehicleState.lon, cityCameras),
    [vehicleState.lat, vehicleState.lon, cityCameras]
  );

  // Off-route detection & automatic rerouting in real GPS navigation
  const offRouteEval = useMemo(() => {
    if (!gpsActive || !hasRealGpsFix || isDrivingSim || !userInsideCity || !routePlan?.segments.length) {
      return { offRoute: false, minDistanceMeters: 0 };
    }
    return detectOffRoute(userLat, userLon, routePlan.segments, 650);
  }, [gpsActive, hasRealGpsFix, isDrivingSim, userInsideCity, routePlan, userLat, userLon]);

  const lastRerouteAtRef = useRef<number>(0);

  const handleRerouteFromCurrent = () => {
    if (!userInsideCity) return;
    setOriginId(snappedUser.node.id);
    lastSpokenSegRef.current = null;
    lastRerouteAtRef.current = Date.now();
    const msg = `مسیر جدید از نزدیک‌ترین معبر به موقعیت فعلی (${snappedUser.node.shortLabelFa}) محاسبه شد.`;
    setVoiceStatusFa(msg);
    if (voiceEnabled) {
      void speakPersianFluently(msg, { style: 'navigation', language: 'fa-IR' });
    }
  };

  useEffect(() => {
    if (!isRealNavActive || !offRouteEval.offRoute || !userInsideCity) return;
    if (snappedUser.node.id === originId) return;
    const now = Date.now();
    if (now - lastRerouteAtRef.current < 15000) return;
    lastRerouteAtRef.current = now;
    setOriginId(snappedUser.node.id);
    lastSpokenSegRef.current = null;
    const msg = `خروج از مسیر تشخیص داده شد. مسیر جدید از ${snappedUser.node.shortLabelFa} محاسبه شد.`;
    setVoiceStatusFa(msg);
    if (voiceEnabled) {
      void speakPersianFluently(msg, { style: 'navigation', language: 'fa-IR' });
    }
  }, [isRealNavActive, offRouteEval.offRoute, userInsideCity, snappedUser.node.id, snappedUser.node.shortLabelFa, originId, voiceEnabled]);

  // Publish live snapshot to fullscreen Drive Mode HUD
  useEffect(() => {
    if (!onHudSnapshot) return;
    onHudSnapshot({
      destinationLabel: routePlan?.destination.nameFa ?? 'بندرعباس',
      nextInstructionFa:
        vehicleState.activeSegment?.instructionFa ??
        'مسیر را روی نقشه انتخاب یا ناوبری واقعی را شروع کنید.',
      remainingKm: vehicleState.remainingKm,
      remainingMin: vehicleState.remainingMin,
      speedLimitKmh: activeRoadLimitKmh,
      speedKmh: effectiveSpeedKmh,
      speedSource: effectiveSpeedSource,
      nearestCameraName: nearestCityCamera?.camera.nameFa ?? null,
      nearestCameraDistanceM: nearestCityCamera?.distanceM ?? null,
      offRouteDistanceM: offRouteEval.offRoute ? offRouteEval.minDistanceMeters : null,
      onReroute: handleRerouteFromCurrent,
    });
  }, [
    onHudSnapshot,
    routePlan?.destination.nameFa,
    vehicleState.activeSegment?.instructionFa,
    vehicleState.remainingKm,
    vehicleState.remainingMin,
    activeRoadLimitKmh,
    effectiveSpeedKmh,
    effectiveSpeedSource,
    nearestCityCamera?.camera.nameFa,
    nearestCityCamera?.distanceM,
    offRouteEval.offRoute,
    offRouteEval.minDistanceMeters,
  ]);

  // Smooth drive simulation timer
  useEffect(() => {
    if (!isDrivingSim) return;
    const timer = window.setInterval(() => {
      setSimProgress((prev) => {
        const speedFactor = Math.max(0.004, (effectiveSpeedKmh || 40) / 5500);
        const next = prev + speedFactor;
        if (next >= 1) {
          setIsDrivingSim(false);
          if (voiceEnabled && routePlan) {
            const msg = `به مقصد ${routePlan.destination.nameFa} رسیدید.`;
            setVoiceStatusFa(msg);
            void speakPersianFluently(msg, { style: 'navigation', language: 'fa-IR' });
          }
          return 1;
        }
        return next;
      });
    }, 120);
    return () => window.clearInterval(timer);
  }, [isDrivingSim, effectiveSpeedKmh, voiceEnabled, routePlan]);

  // Announce entering new segment during real GPS navigation or explicit demo simulation
  useEffect(() => {
    if ((!isRealNavActive && !isDrivingSim) || !voiceEnabled || !vehicleState.activeSegment) return;
    if (isRealNavActive && !hasRealGpsFix) return;
    const segId = vehicleState.activeSegment.edge.id;
    if (lastSpokenSegRef.current === segId) return;
    lastSpokenSegRef.current = segId;
    const msg =
      vehicleState.activeSegment.edge.roadClass === 'alley'
        ? `ورود به ${vehicleState.activeSegment.edge.nameFa}. معبر محلی و کوچه است؛ سرعت مجاز ${vehicleState.activeSegment.edge.speedLimitKmh} کیلومتر بر ساعت.`
        : vehicleState.activeSegment.instructionFa;
    setVoiceStatusFa(msg);
    void speakPersianFluently(msg, { style: 'navigation', language: 'fa-IR' });
  }, [isRealNavActive, isDrivingSim, hasRealGpsFix, voiceEnabled, vehicleState.activeSegment]);

  // Voice & chime alerts for cruise overspeed or speed limit violation
  useEffect(() => {
    if (!voiceEnabled || !cruiseEval.spokenText) return;
    if (!isDrivingSim && !gpsActive && speedOverrideKmh === null) return;
    const alertKey = `${cruiseEval.status}-${activeRoadLimitKmh}`;
    const now = Date.now();
    if (!shouldSpeakSpeedAlert(alertKey, lastAlertMapRef.current, now, cruiseEval.isUrgent ? 14000 : 22000)) {
      return;
    }
    lastAlertMapRef.current[alertKey] = now;
    setVoiceStatusFa(cruiseEval.spokenText);
    void playTrafficAlertChime(cruiseEval.isUrgent).then(() =>
      speakPersianFluently(cruiseEval.spokenText!, { style: 'navigation', language: 'fa-IR' })
    );
  }, [voiceEnabled, cruiseEval, isDrivingSim, gpsActive, speedOverrideKmh, activeRoadLimitKmh]);

  useEffect(() => {
    return () => {
      stopPersianSpeech();
    };
  }, []);

  const filteredOptions = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return BANDAR_ABBAS_NODES.filter((n) => {
      if (!matchesNodeFilter(n.kind, nodeFilter)) return false;
      if (!q) return true;
      return (
        n.nameFa.toLowerCase().includes(q) ||
        n.districtFa.toLowerCase().includes(q) ||
        (n.keywords ?? '').toLowerCase().includes(q)
      );
    });
  }, [nodeFilter, searchText]);

  const activeEdgeIds = useMemo(
    () => new Set(routePlan?.segments.map((s) => s.edge.id) ?? []),
    [routePlan]
  );

  const coastPath = useMemo(() => buildCoastPath(), []);

  const routeSvgPath = useMemo(() => {
    if (!routePlan || routePlan.nodes.length < 2) return '';
    return routePlan.nodes
      .map((n, idx) => {
        const p = projectBandarAbbas(n.lat, n.lon, SVG_W, SVG_H);
        return `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');
  }, [routePlan]);

  const vehicleSvg = useMemo(
    () => projectBandarAbbas(vehicleState.lat, vehicleState.lon, SVG_W, SVG_H),
    [vehicleState.lat, vehicleState.lon]
  );

  const handleUseMyLocation = () => {
    if (!gpsActive) {
      onToggleGps();
    }
    setOriginId(snappedUser.node.id);
    setSimProgress(0);
    setVoiceStatusFa(
      userInsideCity
        ? `مبدأ روی نزدیک‌ترین معبر به موقعیت شما (${snappedUser.node.nameFa}) تنظیم شد.`
        : `موقعیت شما خارج از محدوده نقشه شهری بندرعباس است؛ نزدیک‌ترین گره (${snappedUser.node.shortLabelFa}) انتخاب شد.`
    );
  };

  const handleStartDrive = () => {
    lastSpokenSegRef.current = null;
    setIsDrivingSim(false);
    setSpeedOverrideKmh(null);
    setSimProgress(0);
    setIsRealNavActive(true);
    if (!gpsActive) {
      onToggleGps();
    }
    if (hasRealGpsFix && userInsideCity) {
      setOriginId(snappedUser.node.id);
    }
    const msg =
      hasRealGpsFix && userInsideCity
        ? `ناوبری واقعی با GPS از ${snappedUser.node.shortLabelFa} آغاز شد؛ موقعیت و سرعت خودرو صرفاً از سنسور واقعی دریافت می‌شود.`
        : 'ناوبری واقعی با GPS فعال شد. در انتظار دریافت اولین سیگنال واقعی موقعیت و سرعت خودرو...';
    setVoiceStatusFa(msg);
    if (voiceEnabled) {
      void speakPersianFluently(msg, { style: 'navigation', language: 'fa-IR' });
    }
  };

  const handleStartDemoSim = () => {
    lastSpokenSegRef.current = null;
    setIsRealNavActive(false);
    setSimProgress(0);
    setIsDrivingSim(true);
    const msg = 'حالت شبیه‌سازی آزمایشی فعال شد؛ موقعیت و سرعت نمایشی واقعی نیستند.';
    setVoiceStatusFa(msg);
  };

  const handleStopDrive = () => {
    setIsRealNavActive(false);
    setIsDrivingSim(false);
    setSimProgress(0);
    lastSpokenSegRef.current = null;
    stopPersianSpeech();
    setVoiceStatusFa('مسیریابی متوقف شد.');
  };

  const handleNodeClick = (node: BandarAbbasNode) => {
    setSimProgress(0);
    if (mapClickTarget === 'origin') {
      setOriginId(node.id);
      setMapClickTarget('dest');
    } else {
      setDestId(node.id);
      setMapClickTarget('origin');
    }
  };

  const resolvedScheduleLabel =
    resolveTrafficSchedule(schedule) === 'morning'
      ? 'اوج صبح (۷ تا ۱۰)'
      : resolveTrafficSchedule(schedule) === 'evening'
        ? 'اوج عصر (بازار و ساحلی)'
        : 'شب روان';

  return (
    <div className="space-y-5" dir="rtl">
      {/* Quick City Routes Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
            <Route className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>مسیرهای پرتردد محلات، بلوارها و کوچه‌های بندرعباس</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">جریان ترافیک:</span>
            {SCHEDULE_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSchedule(m.id)}
                className={`px-2.5 py-1 rounded-lg border font-bold transition cursor-pointer ${
                  schedule === m.id
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {m.labelFa}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {BANDAR_ABBAS_QUICK_ROUTES.map((qr) => {
            const active = originId === qr.originId && destId === qr.destId;
            return (
              <button
                key={qr.id}
                type="button"
                onClick={() => {
                  setOriginId(qr.originId);
                  setDestId(qr.destId);
                  setSimProgress(0);
                }}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                }`}
              >
                {qr.labelFa}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Controls & Cruise Control Cockpit */}
        <div className="xl:col-span-4 space-y-4">
          {/* Origin / Destination Picker */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                مبدأ و مقصد درون‌شهری
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition cursor-pointer"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  موقعیت من
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const prevO = originId;
                    setOriginId(destId);
                    setDestId(prevO);
                    setSimProgress(0);
                  }}
                  title="جابه‌جایی مبدأ و مقصد"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Filter pills + search */}
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1">
                {NODE_FILTER_LABELS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setNodeFilter(f.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                      nodeFilter === f.id
                        ? 'bg-slate-900 dark:bg-teal-700 text-white border-slate-900 dark:border-teal-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {f.labelFa}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="جست‌وجوی محله، بلوار یا کوچه (مثلاً: مخابرات، گلشهر، سورو)..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
              />
            </div>

            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="bnd-origin"
                  className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
                >
                  مبدأ حرکت
                </label>
                <select
                  id="bnd-origin"
                  value={originId}
                  onChange={(e) => {
                    setOriginId(e.target.value);
                    setSimProgress(0);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  {!filteredOptions.some((o) => o.id === originId) && nodeMap.get(originId) && (
                    <option value={originId}>
                      {nodeMap.get(originId)!.nameFa} ({NODE_KIND_LABEL_FA[nodeMap.get(originId)!.kind]})
                    </option>
                  )}
                  {filteredOptions.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.nameFa} — {NODE_KIND_LABEL_FA[n.kind]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="bnd-dest"
                  className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
                >
                  مقصد
                </label>
                <select
                  id="bnd-dest"
                  value={destId}
                  onChange={(e) => {
                    setDestId(e.target.value);
                    setSimProgress(0);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  {!filteredOptions.some((o) => o.id === destId) && nodeMap.get(destId) && (
                    <option value={destId}>
                      {nodeMap.get(destId)!.nameFa} ({NODE_KIND_LABEL_FA[nodeMap.get(destId)!.kind]})
                    </option>
                  )}
                  {filteredOptions.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.nameFa} — {NODE_KIND_LABEL_FA[n.kind]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Route Preferences */}
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {ROUTE_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setRouteMode(m.id);
                    setSimProgress(0);
                  }}
                  className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    routeMode === m.id
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {m.labelFa}
                </button>
              ))}
            </div>

            {/* Route KPIs */}
            {routePlan && (
              <div className="grid grid-cols-4 gap-1.5 text-center pt-1">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700 p-2">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">مسافت</div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {toPersianDigits(vehicleState.remainingKm || routePlan.totalDistanceKm)} کم
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700 p-2">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">زمان</div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {toPersianDigits(
                      isDrivingSim || (gpsActive && hasRealGpsFix)
                        ? vehicleState.remainingMin
                        : routePlan.totalDurationMin
                    )}{' '}
                    دق
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700 p-2">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">میانگین</div>
                  <div className="text-xs font-extrabold text-teal-700 dark:text-teal-300 tabular-nums mt-0.5">
                    {toPersianDigits(routePlan.avgSpeedKmh)} کم/س
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700 p-2">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-0.5">
                    <Fuel className="w-3 h-3" /> سوخت
                  </div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {toPersianDigits(routePlan.estimatedFuelLiters)} ل
                  </div>
                </div>
              </div>
            )}

            {/* Off-Route Alert Banner (Real GPS) */}
            {offRouteEval.offRoute && (
              <div className="rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 px-3 py-2 text-[11px] font-bold text-rose-900 dark:text-rose-200 flex items-center justify-between gap-2">
                <span>
                  خروج از مسیر ({toPersianDigits(offRouteEval.minDistanceMeters)} متر انحراف)
                </span>
                <button
                  type="button"
                  onClick={handleRerouteFromCurrent}
                  className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 text-[10px] font-bold cursor-pointer shrink-0"
                >
                  بازمحاسبه مسیر
                </button>
              </div>
            )}

            {/* Demo / Override Warning Banner */}
            {(isDrivingSim || speedOverrideKmh !== null) && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 px-3 py-2 text-[11px] font-bold text-amber-900 dark:text-amber-200">
                حالت شبیه‌سازی آزمایشی فعال است — موقعیت و سرعت نمایشی واقعی نیستند.
              </div>
            )}

            {/* Start Real GPS / Demo Simulation / Stop Controls */}
            <div className="flex items-center gap-2 pt-1">
              {!isRealNavActive && !isDrivingSim ? (
                <button
                  type="button"
                  onClick={handleStartDrive}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition cursor-pointer"
                >
                  <LocateFixed className="w-4 h-4" />
                  ناوبری واقعی با GPS
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopDrive}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current" />
                  {isDrivingSim ? 'توقف دمو' : 'توقف ناوبری واقعی'}
                </button>
              )}
              <button
                type="button"
                onClick={() => (isDrivingSim ? setIsDrivingSim(false) : handleStartDemoSim())}
                title="شبیه‌سازی آزمایشی مسیر (بدون موقعیت واقعی خودرو)"
                className={`inline-flex items-center gap-1 px-2.5 py-2.5 rounded-xl border text-[11px] font-bold cursor-pointer ${
                  isDrivingSim
                    ? 'border-amber-400 bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {isDrivingSim ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                دمو
              </button>
              <button
                type="button"
                onClick={() => setVoiceEnabled((v) => !v)}
                title="اعلام صوتی مسیر و کروز سرعت"
                className={`p-2.5 rounded-xl border cursor-pointer ${
                  voiceEnabled
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Cruise Speed & Vehicle Monitoring Cockpit */}
          <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-teal-400" />
                <span className="text-sm font-bold">کروز سرعت و پایش خودرو</span>
              </div>
              <button
                type="button"
                onClick={() => setCruiseEnabled((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  cruiseEnabled
                    ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                    : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                }`}
              >
                {cruiseEnabled ? 'کروز روشن' : 'کروز خاموش'}
              </button>
            </div>

            {/* Digital Speedometer + Iranian Road Limit Sign */}
            <div className="flex items-center justify-between gap-3 bg-slate-800/80 border border-slate-700 rounded-2xl p-3">
              <div>
                <div className="text-[10px] text-slate-400">سرعت فعلی خودرو</div>
                <div
                  className={`text-3xl font-black tabular-nums leading-tight ${
                    cruiseEval.status === 'over_limit'
                      ? 'text-rose-400'
                      : cruiseEval.status === 'over_cruise'
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                  }`}
                >
                  {toPersianDigits(effectiveSpeedKmh)}
                  <span className="text-xs font-semibold text-slate-300 mr-1">کم/س</span>
                </div>
                <div className="mt-1">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      effectiveSpeedSource === 'gps_sensor' || effectiveSpeedSource === 'gps_computed'
                        ? 'bg-emerald-900/70 text-emerald-200 border border-emerald-600/50'
                        : effectiveSpeedSource === 'demo' || effectiveSpeedSource === 'manual'
                          ? 'bg-amber-900/70 text-amber-200 border border-amber-500/50'
                          : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {speedSourceLabelFa(effectiveSpeedSource)}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 mt-1 flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-teal-400" />
                  <span>{cruiseEval.recommendedGearFa}</span>
                </div>
              </div>

              <div className="flex flex-col items-center gap-1">
                <div className="w-14 h-14 rounded-full border-[5px] border-red-600 bg-white text-slate-950 flex flex-col items-center justify-center shadow-md tabular-nums">
                  <span className="text-base font-black leading-none">
                    {toPersianDigits(activeRoadLimitKmh)}
                  </span>
                  <span className="text-[8px] font-bold text-slate-600">مجاز</span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {ROAD_CLASS_META[activeRoadClass].labelFa}
                </span>
              </div>
            </div>

            {/* Cruise Target Adjuster */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">سرعت هدف کروز:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCruiseTargetKmh((v) => Math.max(20, v - 5))}
                    className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="min-w-[60px] text-center font-extrabold text-teal-300 tabular-nums">
                    {toPersianDigits(cruiseTargetKmh)} کم/س
                  </span>
                  <button
                    type="button"
                    onClick={() => setCruiseTargetKmh((v) => Math.min(100, v + 5))}
                    className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[30, 50, 60, 80].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCruiseTargetKmh(preset)}
                    className={`py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer tabular-nums ${
                      cruiseTargetKmh === preset
                        ? 'bg-teal-600 border-teal-500 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {toPersianDigits(preset)} کم/س
                  </button>
                ))}
              </div>
            </div>

            {/* Live Status Banner */}
            <div
              className={`rounded-xl px-3 py-2 text-[11px] font-bold border flex items-center gap-2 ${
                cruiseEval.status === 'over_limit'
                  ? 'bg-rose-950/80 border-rose-500/60 text-rose-200'
                  : cruiseEval.status === 'over_cruise'
                    ? 'bg-amber-950/70 border-amber-500/50 text-amber-200'
                    : 'bg-slate-800 border-slate-700 text-teal-200'
              }`}
            >
              {cruiseEval.isUrgent ? (
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
              ) : (
                <Navigation className="w-4 h-4 shrink-0 text-teal-400" />
              )}
              <span>{cruiseEval.labelFa}</span>
            </div>

            {cruiseEval.alleyWarningFa && (
              <div className="rounded-xl px-3 py-2 text-[11px] bg-amber-950/60 border border-amber-600/50 text-amber-100 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                <span>{cruiseEval.alleyWarningFa}</span>
              </div>
            )}

            {/* Manual Speed Test Slider */}
            <div className="pt-2 border-t border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>تست دستی هشدار (آزمایشی — سرعت واقعی نیست):</span>
                {speedOverrideKmh !== null ? (
                  <button
                    type="button"
                    onClick={() => setSpeedOverrideKmh(null)}
                    className="text-teal-300 font-bold hover:underline cursor-pointer"
                  >
                    بازگشت به GPS واقعی
                  </button>
                ) : (
                  <span>GPS واقعی</span>
                )}
              </div>
              <input
                type="range"
                min={0}
                max={110}
                step={5}
                value={speedOverrideKmh ?? effectiveSpeedKmh}
                onChange={(e) => setSpeedOverrideKmh(Number(e.target.value))}
                className="w-full accent-teal-400 cursor-pointer"
              />
            </div>

            {/* Nearest City Camera + Voice Log */}
            <div className="pt-2 border-t border-slate-800 space-y-1.5 text-[11px] text-slate-300">
              {nearestCityCamera && (
                <div className="flex items-center gap-1.5 text-amber-200">
                  <Camera className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  <span className="truncate">
                    نزدیک‌ترین دوربین: {nearestCityCamera.camera.nameFa} (
                    {toPersianDigits(
                      nearestCityCamera.distanceM < 1000
                        ? `${nearestCityCamera.distanceM} متر`
                        : `${(nearestCityCamera.distanceM / 1000).toFixed(1)} کم`
                    )}
                    )
                  </span>
                </div>
              )}
              <div className="text-slate-400 leading-relaxed">{voiceStatusFa}</div>
              {gpsAccuracyM !== null && (
                <div className="text-emerald-300 tabular-nums">
                  دقت موقعیت‌یابی زنده GPS: ±{toPersianDigits(gpsAccuracyM)} متر
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Offline Bandar Abbas Street Flow SVG Map */}
        <div className="xl:col-span-8 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Waves className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>نقشه جریان زنده محلات، بلوارها و کوچه‌های بندرعباس</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5" />
                  <span>وضعیت نمایش داده‌شده: {resolvedScheduleLabel}</span>
                  <span>·</span>
                  <span>
                    کلیک روی نقشه: انتخاب{' '}
                    <strong className="text-teal-700 dark:text-teal-300">
                      {mapClickTarget === 'origin' ? 'مبدأ' : 'مقصد'}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setMapClickTarget('origin')}
                  className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                    mapClickTarget === 'origin'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  انتخاب مبدأ
                </button>
                <button
                  type="button"
                  onClick={() => setMapClickTarget('dest')}
                  className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                    mapClickTarget === 'dest'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  انتخاب مقصد
                </button>
              </div>
            </div>

            {/* SVG Canvas */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950">
              <svg
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label="نقشه درون‌شهری محلات، بلوارها و کوچه‌های بندرعباس"
              >
                <defs>
                  <linearGradient id="bndLandGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#f1f5f9" stopOpacity="0.9" />
                  </linearGradient>
                  <linearGradient id="bndSeaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0284c7" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#0369a1" stopOpacity="0.55" />
                  </linearGradient>
                </defs>

                {/* Urban Land Background */}
                <rect x={0} y={0} width={SVG_W} height={SVG_H} fill="url(#bndLandGrad)" className="dark:fill-slate-900" />

                {/* Subtle urban block grid */}
                {Array.from({ length: 18 }).map((_, i) => (
                  <line
                    key={`gx-${i}`}
                    x1={(i + 1) * (SVG_W / 19)}
                    y1={0}
                    x2={(i + 1) * (SVG_W / 19)}
                    y2={SVG_H}
                    stroke="#cbd5e1"
                    strokeOpacity="0.35"
                    strokeWidth="1"
                  />
                ))}
                {Array.from({ length: 10 }).map((_, i) => (
                  <line
                    key={`gy-${i}`}
                    x1={0}
                    y1={(i + 1) * (SVG_H / 11)}
                    x2={SVG_W}
                    y2={(i + 1) * (SVG_H / 11)}
                    stroke="#cbd5e1"
                    strokeOpacity="0.35"
                    strokeWidth="1"
                  />
                ))}

                {/* Persian Gulf Waterfront */}
                <path d={coastPath} fill="url(#bndSeaGrad)" stroke="#0284c7" strokeWidth="2" />
                <text
                  x={SVG_W * 0.5}
                  y={SVG_H - 18}
                  textAnchor="middle"
                  fill="#0c4a6e"
                  fontSize="13"
                  fontWeight="800"
                  opacity="0.8"
                  className="dark:fill-sky-200"
                >
                  آب‌های نیلگون خلیج فارس — ساحل بندرعباس
                </text>

                {/* All Bandar Abbas Boulevards, Streets & Alleys with Flow Color */}
                {BANDAR_ABBAS_ROAD_EDGES.map((edge) => {
                  const a = nodeMap.get(edge.from);
                  const b = nodeMap.get(edge.to);
                  if (!a || !b) return null;
                  const pa = projectBandarAbbas(a.lat, a.lon, SVG_W, SVG_H);
                  const pb = projectBandarAbbas(b.lat, b.lon, SVG_W, SVG_H);
                  const flow = resolveEdgeFlow(edge, schedule);
                  const isActive = activeEdgeIds.has(edge.id);
                  const isAlley = edge.roadClass === 'alley';
                  return (
                    <g key={edge.id}>
                      <line
                        x1={pa.x}
                        y1={pa.y}
                        x2={pb.x}
                        y2={pb.y}
                        stroke={TRAFFIC_FLOW_META[flow].color}
                        strokeWidth={
                          isActive
                            ? ROAD_CLASS_META[edge.roadClass].widthPx + 3.5
                            : ROAD_CLASS_META[edge.roadClass].widthPx
                        }
                        strokeLinecap="round"
                        strokeDasharray={isAlley && !isActive ? '5 4' : undefined}
                        opacity={isActive ? 1 : 0.72}
                      />
                    </g>
                  );
                })}

                {/* Active Route Highlight Line */}
                {routeSvgPath && (
                  <path
                    d={routeSvgPath}
                    fill="none"
                    stroke="#0f766e"
                    strokeWidth="4"
                    strokeDasharray="10 7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Bandar Abbas Speed Cameras */}
                {cityCameras.map((cam) => {
                  const pc = projectBandarAbbas(cam.lat, cam.lon, SVG_W, SVG_H);
                  return (
                    <g key={cam.id} transform={`translate(${pc.x}, ${pc.y})`}>
                      <circle r="7" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                      <text y="3" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="900">
                        د
                      </text>
                    </g>
                  );
                })}

                {/* Neighborhood / Boulevard / Alley Nodes */}
                {BANDAR_ABBAS_NODES.map((node) => {
                  const p = projectBandarAbbas(node.lat, node.lon, SVG_W, SVG_H);
                  const isOrigin = node.id === originId;
                  const isDest = node.id === destId;
                  const isOnRoute = routePlan?.nodes.some((rn) => rn.id === node.id) ?? false;
                  const radius = isOrigin || isDest ? 9.5 : isOnRoute ? 6.5 : node.kind === 'alley' ? 4.5 : 5.5;
                  const fill = isOrigin
                    ? '#10b981'
                    : isDest
                      ? '#ef4444'
                      : node.kind === 'alley'
                        ? '#f59e0b'
                        : node.kind === 'boulevard'
                          ? '#0284c7'
                          : '#334155';
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${p.x}, ${p.y})`}
                      className="cursor-pointer"
                      onClick={() => handleNodeClick(node)}
                    >
                      {(isOrigin || isDest) && (
                        <circle r="15" fill={fill} opacity="0.22" />
                      )}
                      <circle r={radius} fill={fill} stroke="#ffffff" strokeWidth="2" />
                      <text
                        y={-11}
                        textAnchor="middle"
                        fontSize={isOrigin || isDest ? '11' : '9.5'}
                        fontWeight={isOrigin || isDest || isOnRoute ? '800' : '600'}
                        fill={isOrigin ? '#065f46' : isDest ? '#991b1b' : '#0f172a'}
                        className="dark:fill-slate-100 stroke-white dark:stroke-slate-950"
                        style={{ paintOrder: 'stroke', strokeWidth: 3 }}
                      >
                        {node.shortLabelFa}
                      </text>
                    </g>
                  );
                })}

                {/* Vehicle Marker (Emerald = Real GPS, Amber = Demo Simulation) */}
                <g transform={`translate(${vehicleSvg.x}, ${vehicleSvg.y})`}>
                  <circle
                    r={gpsActive && hasRealGpsFix && !isDrivingSim ? 18 : 13}
                    fill={isDrivingSim ? '#f59e0b' : gpsActive && hasRealGpsFix ? '#10b981' : '#0d9488'}
                    opacity="0.26"
                  />
                  <circle
                    r="7.5"
                    fill={isDrivingSim ? '#d97706' : gpsActive && hasRealGpsFix ? '#059669' : '#0f766e'}
                    stroke="#ffffff"
                    strokeWidth="2.5"
                  />
                  <circle r="2.5" fill="#fef08a" />
                </g>
              </svg>
            </div>

            {/* Map Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-3">
                {(['smooth', 'moderate', 'heavy', 'congested'] as const).map((lvl) => (
                  <span key={lvl} className="inline-flex items-center gap-1">
                    <span
                      className="w-3.5 h-1.5 rounded-full inline-block"
                      style={{ backgroundColor: TRAFFIC_FLOW_META[lvl].color }}
                    />
                    {TRAFFIC_FLOW_META[lvl].labelFa}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1">
                  <span className="w-3 h-0.5 border-b-2 border-dashed border-amber-500 inline-block" />
                  کوچه / بافت داخلی
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-3 h-3 rounded-full bg-red-600 text-white text-[8px] font-bold inline-flex items-center justify-center">
                    د
                  </span>
                  دوربین سرعت
                </span>
              </div>
              <span className="text-[11px]">
                {gpsActive
                  ? userInsideCity
                    ? `نزدیک‌ترین گره به GPS شما: ${snappedUser.node.shortLabelFa}`
                    : 'GPS فعال (خارج از بافت شهری بندرعباس)'
                  : 'حالت نقشه آفلاین سریع (بدون نیاز به اینترنت)'}
              </span>
            </div>
          </div>

          {/* Step-by-step Urban Turn-by-Turn Directions */}
          {routePlan && routePlan.segments.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  راهنمای گام‌به‌گام محلات، بلوارها و کوچه‌ها ({toPersianDigits(routePlan.segments.length)} گام)
                </h3>
                <div className="flex items-center gap-2 text-[11px]">
                  <span
                    className={`px-2.5 py-0.5 rounded-full border font-bold ${TRAFFIC_FLOW_META[routePlan.overallFlow].bgClass} ${TRAFFIC_FLOW_META[routePlan.overallFlow].textClass}`}
                  >
                    جریان غالب: {TRAFFIC_FLOW_META[routePlan.overallFlow].labelFa}
                  </span>
                  {routePlan.alleySegmentsCount > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full border border-amber-300 bg-amber-50 dark:bg-amber-950/60 dark:border-amber-700 text-amber-800 dark:text-amber-200 font-bold">
                      {toPersianDigits(routePlan.alleySegmentsCount)} معبر کوچه/باریک
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2 max-h-[300px] overflow-y-auto pl-1">
                {routePlan.segments.map((seg, idx) => {
                  const isActive =
                    (isDrivingSim || (isRealNavActive && hasRealGpsFix)) &&
                    idx === vehicleState.activeSegIdx;
                  const meta = TRAFFIC_FLOW_META[seg.flow];
                  return (
                    <div
                      key={`${seg.edge.id}-${idx}`}
                      className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 transition ${
                        isActive
                          ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-500 ring-1 ring-teal-500/40'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-teal-700 text-white'
                              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {toPersianDigits(idx + 1)}
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {seg.instructionFa}
                          </div>
                          {seg.edge.cautionFa && (
                            <div className="text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>{seg.edge.cautionFa}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 text-[11px] tabular-nums">
                        <span className={`px-2 py-0.5 rounded-full border font-bold ${meta.bgClass} ${meta.textClass}`}>
                          {meta.labelFa}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300 font-semibold">
                          {toPersianDigits(seg.distanceKm)} کم · {toPersianDigits(seg.durationMin)} دق
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
