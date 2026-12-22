/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  AlertTriangle,
  Compass,
  Flame,
  Globe,
  Layers,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  PlusCircle,
  RotateCcw,
  Volume2,
  Wind,
} from 'lucide-react';
import { HORMOZGAN_ANCHORS } from '../data/hormozganSeed.ts';
import {
  ACCIDENT_RISK_META,
  HORMOZGAN_ACCIDENT_AXES_2025,
  getHormozgan2025Summary,
  type HormozganAccidentAxis2025,
} from '../data/hormozganAccidents2025.ts';
import { HORMOZGAN_BOUNDS, isUnnamedRecord, projectHormozgan } from '../utils/geoRules.ts';
import { subscribeActiveTrafficReports } from '../lib/trafficReports.ts';
import { fetchVoiceAudioClip } from '../lib/voiceReports.ts';
import { MapboxHormozganCanvas } from './MapboxHormozganCanvas.tsx';
import { TrafficReportPanel } from './TrafficReportPanel.tsx';
import { DriverQuickReportModal } from './DriverQuickReportModal.tsx';
import {
  TRAFFIC_REPORT_TYPE_META,
  TRAFFIC_SEVERITY_META,
  type TrafficReport,
} from '../types/trafficReport.ts';
import type { VoiceReport } from '../types/voiceReport.ts';
import type { ComputedRoutePlan, GeoRecord } from '../types/geo.ts';

interface HormozganMapProps {
  records: GeoRecord[];
  selectedId: number | null;
  onSelectRecord: (record: GeoRecord) => void;
  onPickCoordinate?: (lat: number, lon: number) => void;
  activeRoute?: ComputedRoutePlan | null;
  voiceReports?: VoiceReport[];
  focusVoiceTarget?: { id: string; lat: number; lon: number; nonce: number } | null;
  onOpenVoiceRecorder?: () => void;
}

const SVG_W = 840;
const SVG_H = 440;

const COASTLINE_POLYS: Array<Array<[number, number]>> = [
  [
    [28.6, 52.5],
    [28.6, 59.5],
    [25.35, 59.5],
    [25.62, 58.65],
    [25.64, 57.77],
    [25.95, 57.32],
    [26.55, 57.08],
    [27.08, 56.92],
    [27.18, 56.27],
    [26.98, 55.75],
    [26.62, 55.22],
    [26.55, 54.88],
    [26.68, 54.22],
    [26.98, 53.45],
    [27.22, 52.85],
    [27.45, 52.5],
  ],
  [
    [26.96, 56.28],
    [26.86, 56.14],
    [26.69, 55.72],
    [26.56, 55.28],
    [26.74, 55.34],
    [26.89, 55.66],
    [26.99, 56.02],
  ],
  [
    [26.56, 53.94],
    [26.57, 54.02],
    [26.52, 54.05],
    [26.50, 53.96],
  ],
  [
    [27.09, 56.45],
    [27.07, 56.49],
    [27.04, 56.47],
    [27.06, 56.43],
  ],
  [
    [26.88, 56.34],
    [26.87, 56.39],
    [26.83, 56.37],
    [26.84, 56.32],
  ],
  [
    [26.82, 53.26],
    [26.82, 53.39],
    [26.78, 53.38],
    [26.79, 53.27],
  ],
];

function polyToPath(coords: Array<[number, number]>): string {
  return (
    coords
      .map(([lat, lon], idx) => {
        const { x, y } = projectHormozgan(lat, lon, SVG_W, SVG_H);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

const MAP_THEMES = {
  standard: {
    bg: '#E6F1F5',
    sea: '#E6F1F5',
    mainland: '#F8F7F4',
    island: '#F3F1EC',
    grid: '#CBD5E1',
    coast: '#94A3B8',
    text: '#334155',
  },
  satellite: {
    bg: '#080d16',
    sea: '#080d16',
    mainland: '#172033',
    island: '#1e293b',
    grid: '#334155',
    coast: '#38bdf8',
    text: '#94a3b8',
  },
  terrain: {
    bg: '#e0f2fe',
    sea: '#e0f2fe',
    mainland: '#ecfdf5',
    island: '#d1fae5',
    grid: '#6ee7b7',
    coast: '#059669',
    text: '#065f46',
  },
};

const WEATHER_METRICS: Record<string, { temp: string; wind: string; wave: string }> = {
  'bandar-abbas': { temp: '۳۲°C', wind: '۱۸ km/h (شمال‌شرقی)', wave: '۰.۸ متر (متوسط)' },
  'qeshm': { temp: '۳۱°C', wind: '۲۲ km/h (غربی)', wave: '۱.۲ متر (موج‌دار)' },
  'kish': { temp: '۳۰°C', wind: '۱۵ km/h (جنوب‌شرقی)', wave: '۰.۶ متر (آرام)' },
  'minab': { temp: '۳۵°C', wind: '۱۲ km/h (ملایم)', wave: 'فاقد ساحل دریایی' },
  'bandar-lengeh': { temp: '۳۱°C', wind: '۲۰ km/h (غربی)', wave: '۱.۰ متر (موج ملایم)' },
  'hormuz': { temp: '۲۹°C', wind: '۲۵ km/h (شمال‌غربی)', wave: '۱.۴ متر (تلاطم متوسط)' },
  'jask': { temp: '۳۳°C', wind: '۱۴ km/h (شرقی)', wave: '۰.۹ متر (عادی)' },
};

interface TrafficCorridor {
  id: string;
  nameFa: string;
  zone: string;
  coords: Array<[number, number]>;
  baseDensity: number; // 0..1
  baseSpeedKmh: number;
  widthScale: number;
}

const BANDAR_ABBAS_TRAFFIC_CORRIDORS: TrafficCorridor[] = [
  {
    id: 'imam-khomeini-bazaar',
    nameFa: 'بلوار امام خمینی (بازار اوزی‌ها)',
    zone: 'هسته مرکزی بندرعباس',
    coords: [
      [27.1865, 56.252],
      [27.1856, 56.2715],
      [27.1872, 56.292],
    ],
    baseDensity: 0.92,
    baseSpeedKmh: 15,
    widthScale: 1.25,
  },
  {
    id: 'enghelab-university',
    nameFa: 'میدان انقلاب تا بلوار دانشگاه',
    zone: 'مرکز و شمال‌شرق شهر',
    coords: [
      [27.1832, 56.2666],
      [27.1965, 56.276],
      [27.2065, 56.288],
    ],
    baseDensity: 0.81,
    baseSpeedKmh: 21,
    widthScale: 1.1,
  },
  {
    id: 'payambar-azam',
    nameFa: 'بلوار پیامبر اعظم (مسکن مهر)',
    zone: 'شمال بندرعباس',
    coords: [
      [27.204, 56.252],
      [27.214, 56.292],
      [27.224, 56.332],
    ],
    baseDensity: 0.72,
    baseSpeedKmh: 29,
    widthScale: 1.0,
  },
  {
    id: 'ghadir-coastal',
    nameFa: 'بلوار ساحلی غدیر (اسکله حقانی)',
    zone: 'نوار ساحلی خلیج فارس',
    coords: [
      [27.1765, 56.238],
      [27.1767, 56.2793],
      [27.1805, 56.322],
    ],
    baseDensity: 0.52,
    baseSpeedKmh: 42,
    widthScale: 0.95,
  },
  {
    id: 'talaeieh-beltway',
    nameFa: 'کمربندی و تقاطع غیرهمسطح طلائیه',
    zone: 'کمربندی شهری',
    coords: [
      [27.198, 56.22],
      [27.205, 56.262],
      [27.2, 56.312],
      [27.19, 56.352],
    ],
    baseDensity: 0.68,
    baseSpeedKmh: 34,
    widthScale: 1.0,
  },
  {
    id: 'rajaee-port',
    nameFa: 'محور بندرعباس – اسکله شهید رجایی',
    zone: 'کریدور بار و ترانزیت غرب',
    coords: [
      [27.184, 56.245],
      [27.152, 56.17],
      [27.116, 56.068],
    ],
    baseDensity: 0.78,
    baseSpeedKmh: 26,
    widthScale: 1.15,
  },
  {
    id: 'bandar-minab',
    nameFa: 'محور مواصلاتی بندرعباس – میناب',
    zone: 'خروجی شرق بندرعباس',
    coords: [
      [27.192, 56.332],
      [27.176, 56.49],
      [27.162, 56.69],
      [27.145, 56.88],
      [27.1311, 57.0872],
    ],
    baseDensity: 0.86,
    baseSpeedKmh: 22,
    widthScale: 1.1,
  },
  {
    id: 'pasdaran-airport',
    nameFa: 'بلوار پاسداران – ورودی فرودگاه',
    zone: 'شرق بندرعباس',
    coords: [
      [27.189, 56.315],
      [27.216, 56.365],
      [27.245, 56.382],
    ],
    baseDensity: 0.41,
    baseSpeedKmh: 54,
    widthScale: 0.85,
  },
];

function getDensityStyle(density: number): {
  color: string;
  glow: string;
  label: string;
  badgeClass: string;
} {
  if (density >= 0.82) {
    return {
      color: '#dc2626',
      glow: '#ef4444',
      label: 'بحرانی',
      badgeClass: 'bg-red-100 text-red-800 border-red-200',
    };
  }
  if (density >= 0.65) {
    return {
      color: '#ea580c',
      glow: '#f97316',
      label: 'سنگین',
      badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
    };
  }
  if (density >= 0.48) {
    return {
      color: '#ca8a04',
      glow: '#facc15',
      label: 'متوسط',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    };
  }
  return {
    color: '#059669',
    glow: '#34d399',
    label: 'روان',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  };
}

export function HormozganMap({
  records,
  selectedId,
  onSelectRecord,
  onPickCoordinate,
  activeRoute = null,
  voiceReports = [],
  focusVoiceTarget = null,
  onOpenVoiceRecorder,
}: HormozganMapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredRecord, setHoveredRecord] = useState<GeoRecord | null>(null);
  const [hoveredCorridorId, setHoveredCorridorId] = useState<string | null>(null);
  const [mapStyle, setMapStyle] = useState<'standard' | 'satellite' | 'terrain'>('standard');
  const [showWeatherOverlay, setShowWeatherOverlay] = useState(false);
  const [showTrafficHeatmap, setShowTrafficHeatmap] = useState(false);
  const [trafficTick, setTrafficTick] = useState<number>(0);
  const [lastTrafficUpdate, setLastTrafficUpdate] = useState<Date>(() => new Date());

  // Mapbox API engine state
  const envMapboxToken = (import.meta.env.VITE_MAPBOX_ACCESS_TOKEN as string | undefined)?.trim() || '';
  const [mapboxToken, setMapboxToken] = useState<string>(
    envMapboxToken.startsWith('pk.') ? envMapboxToken : ''
  );
  const [mapEngine, setMapEngine] = useState<'canvas' | 'mapbox'>(
    envMapboxToken.startsWith('pk.') ? 'mapbox' : 'canvas'
  );
  const [mapboxNotice, setMapboxNotice] = useState<string | null>(null);
  const [mapboxFocus, setMapboxFocus] = useState<{
    lat: number;
    lon: number;
    zoom: number;
    nonce: number;
  } | null>(null);

  // Real-time Firestore crowdsourced traffic & accident reports
  const [trafficReports, setTrafficReports] = useState<TrafficReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState<boolean>(true);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [hoveredReportId, setHoveredReportId] = useState<string | null>(null);
  const [reportMode, setReportMode] = useState<boolean>(false);
  const [pendingPin, setPendingPin] = useState<{ lat: number; lon: number } | null>(null);

  // 2025 Hormozgan accident axis overlay & quick-report modal state
  const [showAccidents2025, setShowAccidents2025] = useState<boolean>(false);
  const [hoveredAxisId, setHoveredAxisId] = useState<string | null>(null);
  const [quickModalOpen, setQuickModalOpen] = useState<boolean>(false);
  const [quickModalTab, setQuickModalTab] = useState<'report' | 'axes2025'>('report');
  const [quickModalAxisId, setQuickModalAxisId] = useState<string | null>(null);
  const [reopenModalAfterPick, setReopenModalAfterPick] = useState<boolean>(false);
  const accident2025Summary = useMemo(() => getHormozgan2025Summary(), []);

  // Voice reports layer & inline map audio playback state
  const [showVoiceLayer, setShowVoiceLayer] = useState<boolean>(true);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string | null>(null);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);

  const selectedVoiceReport = useMemo(
    () => voiceReports.find((v) => v.id === selectedVoiceId) ?? null,
    [voiceReports, selectedVoiceId]
  );

  useEffect(() => {
    return () => {
      voiceAudioRef.current?.pause();
    };
  }, []);

  const handleTogglePlayVoiceOnMap = useCallback(
    async (report: VoiceReport) => {
      if (playingVoiceId === report.id) {
        voiceAudioRef.current?.pause();
        setPlayingVoiceId(null);
        return;
      }
      voiceAudioRef.current?.pause();
      setLoadingVoiceId(report.id);
      try {
        const dataUrl = await fetchVoiceAudioClip(report.id);
        const audio = new Audio(dataUrl);
        audio.onended = () => setPlayingVoiceId(null);
        voiceAudioRef.current = audio;
        await audio.play();
        setPlayingVoiceId(report.id);
      } catch {
        setPlayingVoiceId(null);
      } finally {
        setLoadingVoiceId(null);
      }
    },
    [playingVoiceId]
  );

  useEffect(() => {
    if (mapboxToken) return;
    let cancelled = false;
    fetch('/api/settings/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { mapboxToken?: string } | null) => {
        if (!cancelled && data?.mapboxToken && data.mapboxToken.startsWith('pk.')) {
          setMapboxToken(data.mapboxToken);
          setMapEngine('mapbox');
        }
      })
      .catch(() => {
        // Keep Coordinate Canvas fallback silently
      });
    return () => {
      cancelled = true;
    };
  }, [mapboxToken]);

  useEffect(() => {
    setReportsLoading(true);
    setReportsError(null);
    const unsubscribe = subscribeActiveTrafficReports(
      (items) => {
        setTrafficReports(items);
        setReportsLoading(false);
        setReportsError(null);
      },
      (message) => {
        setReportsLoading(false);
        setReportsError(message);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!showTrafficHeatmap) return;
    const interval = window.setInterval(() => {
      setTrafficTick((t) => t + 1);
      setLastTrafficUpdate(new Date());
    }, 4000);
    return () => window.clearInterval(interval);
  }, [showTrafficHeatmap]);

  const liveCorridors = useMemo(() => {
    return BANDAR_ABBAS_TRAFFIC_CORRIDORS.map((corridor, idx) => {
      const wave = Math.sin(trafficTick * 0.9 + idx * 1.37) * 0.055;
      const density = Math.min(0.99, Math.max(0.18, corridor.baseDensity + wave));
      const speedKmh = Math.max(
        10,
        Math.round(corridor.baseSpeedKmh * (corridor.baseDensity / density))
      );
      const points = corridor.coords
        .map(([lat, lon]) => {
          const { x, y } = projectHormozgan(lat, lon, SVG_W, SVG_H);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');
      const hotspots = corridor.coords.map(([lat, lon]) =>
        projectHormozgan(lat, lon, SVG_W, SVG_H)
      );
      const style = getDensityStyle(density);
      return {
        ...corridor,
        density,
        percent: Math.round(density * 100),
        speedKmh,
        points,
        hotspots,
        style,
      };
    });
  }, [trafficTick]);

  const hoveredCorridor = useMemo(
    () => liveCorridors.find((c) => c.id === hoveredCorridorId) ?? null,
    [liveCorridors, hoveredCorridorId]
  );

  const congestedCount = useMemo(
    () => liveCorridors.filter((c) => c.density >= 0.65).length,
    [liveCorridors]
  );

  const theme = MAP_THEMES[mapStyle];
  const coastPaths = useMemo(() => COASTLINE_POLYS.map(polyToPath), []);

  const routeSvg = useMemo(() => {
    if (!activeRoute || activeRoute.polyline.length < 2) return null;
    const points = activeRoute.polyline
      .map(([lat, lon]) => {
        const { x, y } = projectHormozgan(lat, lon, SVG_W, SVG_H);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const originPos = projectHormozgan(
      activeRoute.originLat,
      activeRoute.originLon,
      SVG_W,
      SVG_H
    );
    const stopOrderById = new Map<number, number>();
    activeRoute.stops.forEach((s) => stopOrderById.set(s.record.id, s.order));
    return { points, originPos, stopOrderById };
  }, [activeRoute]);

  const gridLines = useMemo(() => {
    const lats = [25.5, 26.0, 26.5, 27.0, 27.5, 28.0];
    const lons = [53, 54, 55, 56, 57, 58, 59];
    return {
      horizontals: lats.map((lat) => ({
        label: `${lat.toFixed(1)}°N`,
        y: projectHormozgan(lat, 52.5, SVG_W, SVG_H).y,
      })),
      verticals: lons.map((lon) => ({
        label: `${lon}°E`,
        x: projectHormozgan(25.0, lon, SVG_W, SVG_H).x,
      })),
    };
  }, []);

  const hoveredReport = useMemo(
    () => trafficReports.find((r) => r.id === (hoveredReportId || selectedReportId)) ?? null,
    [trafficReports, hoveredReportId, selectedReportId]
  );

  const accidentAxesSvg = useMemo(
    () =>
      HORMOZGAN_ACCIDENT_AXES_2025.map((axis) => {
        const points = axis.coords
          .map(([lat, lon]) => {
            const { x, y } = projectHormozgan(lat, lon, SVG_W, SVG_H);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ');
        const hotspotPos = projectHormozgan(axis.hotspot.lat, axis.hotspot.lon, SVG_W, SVG_H);
        return { axis, points, hotspotPos, meta: ACCIDENT_RISK_META[axis.riskLevel] };
      }),
    []
  );

  const hoveredAxis = useMemo(
    () => HORMOZGAN_ACCIDENT_AXES_2025.find((a) => a.id === hoveredAxisId) ?? null,
    [hoveredAxisId]
  );

  const mapboxCorridors = useMemo(
    () =>
      liveCorridors.map((c) => ({
        id: c.id,
        nameFa: c.nameFa,
        zone: c.zone,
        coords: c.coords,
        density: c.density,
        speedKmh: c.speedKmh,
        color: c.style.color,
      })),
    [liveCorridors]
  );

  const focusCoords = useCallback((lat: number, lon: number, targetZoom = 3.2) => {
    const pos = projectHormozgan(lat, lon, SVG_W, SVG_H);
    setZoom(targetZoom);
    setPan({
      x: Math.round((SVG_W / 2 - pos.x) * targetZoom),
      y: Math.round((SVG_H / 2 - pos.y) * targetZoom),
    });
    setMapboxFocus({ lat, lon, zoom: 13.5, nonce: Date.now() });
  }, []);

  useEffect(() => {
    if (!focusVoiceTarget) return;
    setShowVoiceLayer(true);
    setSelectedReportId(null);
    setHoveredReportId(null);
    setSelectedVoiceId(focusVoiceTarget.id);
    focusCoords(focusVoiceTarget.lat, focusVoiceTarget.lon, 3.2);
  }, [focusVoiceTarget, focusCoords]);

  const focusBandarAbbas = (targetZoom = 2.8) => {
    setZoom(targetZoom);
    setPan({ x: Math.round(-32 * targetZoom), y: Math.round(47 * targetZoom) });
    setMapboxFocus({ lat: 27.1832, lon: 56.2666, zoom: 12.2, nonce: Date.now() });
  };

  const handleToggleTrafficHeatmap = () => {
    setShowTrafficHeatmap((prev) => {
      const next = !prev;
      if (next) {
        setLastTrafficUpdate(new Date());
        if (zoom < 2.2) {
          focusBandarAbbas(3.2);
        } else {
          setMapboxFocus({ lat: 27.1832, lon: 56.2666, zoom: 12.2, nonce: Date.now() });
        }
      } else {
        setHoveredCorridorId(null);
      }
      return next;
    });
  };

  const handlePickedCoordinate = useCallback(
    (lat: number, lon: number) => {
      const clampedLat = Number(
        Math.min(HORMOZGAN_BOUNDS.maxLat, Math.max(HORMOZGAN_BOUNDS.minLat, lat)).toFixed(5)
      );
      const clampedLon = Number(
        Math.min(HORMOZGAN_BOUNDS.maxLon, Math.max(HORMOZGAN_BOUNDS.minLon, lon)).toFixed(5)
      );
      setPendingPin({ lat: clampedLat, lon: clampedLon });
      onPickCoordinate?.(clampedLat, clampedLon);
      if (reopenModalAfterPick) {
        setReportMode(false);
        setReopenModalAfterPick(false);
        setQuickModalTab('report');
        setQuickModalOpen(true);
      }
    },
    [onPickCoordinate, reopenModalAfterPick]
  );

  const handleOpenQuickReportModal = (tab: 'report' | 'axes2025' = 'report', axisId: string | null = null) => {
    setQuickModalTab(tab);
    setQuickModalAxisId(axisId);
    setQuickModalOpen(true);
  };

  const handleFocusAxisFromModal = useCallback(
    (axis: HormozganAccidentAxis2025) => {
      setShowAccidents2025(true);
      setHoveredAxisId(axis.id);
      setQuickModalOpen(false);
      focusCoords(axis.hotspot.lat, axis.hotspot.lon, 2.2);
    },
    [focusCoords]
  );

  const handleSvgClick = (e: MouseEvent<SVGSVGElement>) => {
    if (!reportMode || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const scale = Math.min(rect.width / SVG_W, rect.height / SVG_H);
    const offsetX = (rect.width - SVG_W * scale) / 2;
    const offsetY = (rect.height - SVG_H * scale) / 2;
    const viewX = (e.clientX - rect.left - offsetX) / scale;
    const viewY = (e.clientY - rect.top - offsetY) / scale;

    const worldX = (viewX - SVG_W / 2 - pan.x) / zoom + SVG_W / 2;
    const worldY = (viewY - SVG_H / 2 - pan.y) / zoom + SVG_H / 2;

    const lon =
      HORMOZGAN_BOUNDS.minLon +
      (worldX / SVG_W) * (HORMOZGAN_BOUNDS.maxLon - HORMOZGAN_BOUNDS.minLon);
    const lat =
      HORMOZGAN_BOUNDS.maxLat -
      (worldY / SVG_H) * (HORMOZGAN_BOUNDS.maxLat - HORMOZGAN_BOUNDS.minLat);

    handlePickedCoordinate(lat, lon);
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setMapboxFocus({ lat: 27.0, lon: 56.2, zoom: 7.4, nonce: Date.now() });
  };

  const handleSwitchEngine = (next: 'canvas' | 'mapbox') => {
    if (next === 'mapbox' && !mapboxToken) {
      setMapboxNotice(
        'برای فعال‌سازی نقشه زنده Mapbox، متغیر VITE_MAPBOX_ACCESS_TOKEN (توکن عمومی pk.*) را در تنظیمات محیطی قرار دهید.'
      );
      return;
    }
    setMapboxNotice(null);
    setMapEngine(next);
  };

  return (
    <section
      aria-label="Hormozgan Geospatial Coordinate Map"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
    >
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-950 flex items-center gap-2">
            <Layers className="w-4 h-4 text-teal-700" />
            نقشه و مختصات هرمزگان (Hormozgan Coordinate Canvas)
          </h2>
          <p className="text-xs text-slate-500">
            خلیج فارس و تنگه هرمز · {records.length} رکورد ثبت شده
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Map Engine Switch: Coordinate Canvas vs Mapbox GL JS */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => handleSwitchEngine('canvas')}
              className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                mapEngine === 'canvas' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              بومی
            </button>
            <button
              type="button"
              data-testid="toggle-mapbox-engine"
              onClick={() => handleSwitchEngine('mapbox')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                mapEngine === 'mapbox' ? 'bg-teal-700 text-white shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="w-3 h-3" />
              Mapbox
            </button>
          </div>

          {/* Real-Time Traffic Density Heatmap Toggle */}
          <button
            type="button"
            data-testid="toggle-traffic-heatmap"
            aria-pressed={showTrafficHeatmap}
            onClick={handleToggleTrafficHeatmap}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              showTrafficHeatmap
                ? 'bg-red-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Flame className={`w-3.5 h-3.5 ${showTrafficHeatmap ? 'animate-pulse' : ''}`} />
            {showTrafficHeatmap ? 'پنهان‌سازی ترافیک زنده' : 'نقشه حرارتی ترافیک'}
          </button>

          {/* 2025 Hormozgan Accident Axes Overlay Toggle */}
          <button
            type="button"
            data-testid="toggle-accidents-2025"
            aria-pressed={showAccidents2025}
            onClick={() => {
              setShowAccidents2025((prev) => {
                const next = !prev;
                if (!next) setHoveredAxisId(null);
                return next;
              });
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              showAccidents2025
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            {showAccidents2025 ? 'پنهان‌سازی حوادث ۲۰۲۵' : 'محورهای حادثه‌خیز ۲۰۲۵'}
          </button>

          {/* Voice Reports Audio Layer Toggle */}
          <button
            type="button"
            data-testid="toggle-voice-layer"
            aria-pressed={showVoiceLayer}
            onClick={() => {
              setShowVoiceLayer((prev) => {
                const next = !prev;
                if (!next) {
                  setSelectedVoiceId(null);
                  voiceAudioRef.current?.pause();
                  setPlayingVoiceId(null);
                }
                return next;
              });
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              showVoiceLayer
                ? 'bg-purple-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            {showVoiceLayer ? `لایه صوتی (${voiceReports.length})` : 'نمایش لایه صوتی'}
          </button>

          {/* Weather & Wind Overlay Toggle */}
          <button
            type="button"
            onClick={() => setShowWeatherOverlay(!showWeatherOverlay)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              showWeatherOverlay ? 'bg-sky-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            {showWeatherOverlay ? 'پنهان‌سازی لایه باد و هوا' : 'پایش آب‌وهوا و باد'}
          </button>

          {/* Map Style Visual Toggle Component */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setMapStyle('standard')}
              className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                mapStyle === 'standard' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              استاندارد
            </button>
            <button
              type="button"
              onClick={() => setMapStyle('satellite')}
              className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                mapStyle === 'satellite' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ماهواره
            </button>
            <button
              type="button"
              onClick={() => setMapStyle('terrain')}
              className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                mapStyle === 'terrain' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              توپوگرافی
            </button>
          </div>

          <button
            type="button"
            onClick={() => focusBandarAbbas(3.2)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
            بندرعباس
          </button>
          <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
            <button
              type="button"
              aria-label="کوچک‌نمایی"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
              className="p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono tabular-nums text-slate-700">
              {zoom.toFixed(1)}x
            </span>
            <button
              type="button"
              aria-label="بزرگ‌نمایی"
              onClick={() => setZoom((z) => Math.min(5.0, Number((z + 0.5).toFixed(2))))}
              className="p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            aria-label="بازنشانی نما"
            onClick={resetView}
            className="p-1.5 text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {mapboxNotice && (
        <div
          role="status"
          dir="rtl"
          className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2"
        >
          <span>{mapboxNotice}</span>
          <button
            type="button"
            onClick={() => setMapboxNotice(null)}
            className="text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
          >
            بستن
          </button>
        </div>
      )}

      <div
        className="relative aspect-[840/440] w-full overflow-hidden select-none transition-colors duration-300"
        style={{ backgroundColor: theme.bg }}
      >
        {mapEngine === 'mapbox' && mapboxToken ? (
          <MapboxHormozganCanvas
            accessToken={mapboxToken}
            mapStyle={mapStyle}
            records={records}
            selectedId={selectedId}
            onSelectRecord={onSelectRecord}
            activeRoute={activeRoute}
            showTrafficHeatmap={showTrafficHeatmap}
            corridors={mapboxCorridors}
            reports={trafficReports}
            selectedReportId={selectedReportId}
            onSelectReport={(report) => {
              setSelectedReportId(report.id);
              setHoveredReportId(report.id);
            }}
            reportMode={reportMode}
            pendingPin={pendingPin}
            onPickCoordinate={handlePickedCoordinate}
            focusTarget={mapboxFocus}
            showAccidents2025={showAccidents2025}
            accidentAxes={HORMOZGAN_ACCIDENT_AXES_2025}
            onSelectAccidentAxis={(axis) => handleOpenQuickReportModal('axes2025', axis.id)}
            showVoiceLayer={showVoiceLayer}
            voiceReports={voiceReports}
            onSelectVoiceReport={(voice) => {
              setSelectedReportId(null);
              setHoveredReportId(null);
              setSelectedVoiceId(voice.id);
            }}
          />
        ) : (
        <svg
          ref={svgRef}
          data-testid="hormozgan-map-svg"
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          preserveAspectRatio="xMidYMid meet"
          onClick={handleSvgClick}
          className={`w-full h-full block ${reportMode ? 'cursor-crosshair' : ''}`}
          role="img"
          aria-label="Interactive map of Hormozgan Province showing POIs, markets, and schools"
        >
          <defs>
            <filter id="traffic-heat-blur" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation={6 / Math.sqrt(zoom)} />
            </filter>
            <filter id="traffic-halo-blur" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation={8 / Math.sqrt(zoom)} />
            </filter>
          </defs>
          <g
            transform={`translate(${SVG_W / 2 + pan.x}, ${SVG_H / 2 + pan.y}) scale(${zoom}) translate(${-SVG_W / 2}, ${-SVG_H / 2})`}
          >
            {/* Sea backdrop */}
            <rect x={0} y={0} width={SVG_W} height={SVG_H} fill={theme.sea} />

            {/* Lat/Lon graticule */}
            {gridLines.horizontals.map((g) => (
              <g key={g.label}>
                <line
                  x1={0}
                  y1={g.y}
                  x2={SVG_W}
                  y2={g.y}
                  stroke={theme.grid}
                  strokeWidth={0.6 / zoom}
                  strokeDasharray="3 3"
                />
                <text
                  x={8}
                  y={g.y - 4}
                  fontSize={9 / zoom}
                  fill={theme.text}
                  fontFamily="JetBrains Mono, monospace"
                  opacity={0.8}
                >
                  {g.label}
                </text>
              </g>
            ))}

            {gridLines.verticals.map((g) => (
              <g key={g.label}>
                <line
                  x1={g.x}
                  y1={0}
                  x2={g.x}
                  y2={SVG_H}
                  stroke={theme.grid}
                  strokeWidth={0.6 / zoom}
                  strokeDasharray="3 3"
                />
                <text
                  x={g.x + 4}
                  y={SVG_H - 8}
                  fontSize={9 / zoom}
                  fill={theme.text}
                  fontFamily="JetBrains Mono, monospace"
                  opacity={0.8}
                >
                  {g.label}
                </text>
              </g>
            ))}

            {/* Mainland & Islands */}
            {coastPaths.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill={idx === 0 ? theme.mainland : theme.island}
                stroke={theme.coast}
                strokeWidth={1.1 / zoom}
              />
            ))}

            {/* Real-Time Bandar Abbas Traffic Density Heatmap Layer */}
            {showTrafficHeatmap && (
              <g data-testid="traffic-heatmap-layer">
                {/* Soft thermal halo nodes at corridor junctions */}
                <g filter="url(#traffic-halo-blur)" opacity={0.55} pointerEvents="none">
                  {liveCorridors.flatMap((corridor) =>
                    corridor.hotspots.map((pt, idx) => (
                      <circle
                        key={`${corridor.id}-halo-${idx}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={(10 + corridor.density * 14) / zoom}
                        fill={corridor.style.glow}
                      />
                    ))
                  )}
                </g>

                {/* Blurred corridor heat ribbons */}
                <g filter="url(#traffic-heat-blur)" opacity={0.78} pointerEvents="none">
                  {liveCorridors.map((corridor) => (
                    <polyline
                      key={`${corridor.id}-heat`}
                      points={corridor.points}
                      fill="none"
                      stroke={corridor.style.glow}
                      strokeWidth={(11 * corridor.widthScale) / zoom}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                </g>

                {/* Crisp interactive corridor centerlines */}
                {liveCorridors.map((corridor) => {
                  const isHovered = hoveredCorridorId === corridor.id;
                  return (
                    <g
                      key={corridor.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredCorridorId(corridor.id)}
                      onMouseLeave={() => setHoveredCorridorId(null)}
                      onClick={() => setHoveredCorridorId(corridor.id)}
                    >
                      <polyline
                        points={corridor.points}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={14 / zoom}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points={corridor.points}
                        fill="none"
                        stroke={corridor.style.color}
                        strokeWidth={(isHovered ? 5.2 : 3.2 * corridor.widthScale) / zoom}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity={isHovered ? 1 : 0.9}
                      />
                      {isHovered && (
                        <polyline
                          points={corridor.points}
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth={1.4 / zoom}
                          strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            )}

            {/* 2025 Hormozgan Accident Axes Reference Overlay */}
            {showAccidents2025 && (
              <g data-testid="accidents-2025-layer">
                {accidentAxesSvg.map(({ axis, points, hotspotPos, meta }) => {
                  const isHovered = hoveredAxisId === axis.id;
                  return (
                    <g
                      key={axis.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredAxisId(axis.id)}
                      onMouseLeave={() => setHoveredAxisId(null)}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        handleOpenQuickReportModal('axes2025', axis.id);
                      }}
                    >
                      <polyline
                        points={points}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={12 / zoom}
                        strokeLinecap="round"
                      />
                      <polyline
                        points={points}
                        fill="none"
                        stroke={meta.color}
                        strokeWidth={(isHovered ? 4.5 : 3) / zoom}
                        strokeDasharray={`${6 / zoom} ${4 / zoom}`}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity={isHovered ? 1 : 0.85}
                      />
                      <g transform={`translate(${hotspotPos.x}, ${hotspotPos.y})`}>
                        <circle
                          r={(isHovered ? 14 : 11) / zoom}
                          fill={meta.glow}
                          opacity={0.25}
                          className="animate-pulse"
                        />
                        <circle
                          r={(isHovered ? 9 : 7.5) / zoom}
                          fill={meta.color}
                          stroke="#FFFFFF"
                          strokeWidth={1.6 / zoom}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={6.5 / zoom}
                          fontWeight={800}
                          fill="#FFFFFF"
                          pointerEvents="none"
                        >
                          {axis.incidents2025}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </g>
            )}

            {/* City Anchor Labels & Weather Badges */}
            {HORMOZGAN_ANCHORS.map((anchor) => {
              const { x, y } = projectHormozgan(anchor.lat, anchor.lon, SVG_W, SVG_H);
              const weather = WEATHER_METRICS[anchor.id];
              return (
                <g key={anchor.id}>
                  <circle cx={x} cy={y} r={2.5 / zoom} fill={theme.coast} />
                  <text
                    x={x + 6 / zoom}
                    y={y - 6 / zoom}
                    fontSize={10 / zoom}
                    fontWeight={600}
                    fill={mapStyle === 'satellite' ? '#e2e8f0' : '#1e293b'}
                  >
                    {anchor.nameFa}
                  </text>
                  {showWeatherOverlay && weather && (
                    <g transform={`translate(${x + 6 / zoom}, ${y + 8 / zoom})`}>
                      <rect
                        x={0}
                        y={0}
                        width={90 / zoom}
                        height={32 / zoom}
                        rx={4 / zoom}
                        fill="#0f172a"
                        fillOpacity={0.85}
                        stroke="#38bdf8"
                        strokeWidth={0.8 / zoom}
                      />
                      <text
                        x={6 / zoom}
                        y={12 / zoom}
                        fontSize={8 / zoom}
                        fill="#38bdf8"
                        fontWeight="bold"
                        fontFamily="sans-serif"
                      >
                        {weather.temp} · باد {weather.wind.split(' ')[0]}
                      </text>
                      <text
                        x={6 / zoom}
                        y={23 / zoom}
                        fontSize={7 / zoom}
                        fill="#cbd5e1"
                        fontFamily="sans-serif"
                      >
                        {weather.wave}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Active Computed Route Polyline & Origin Marker */}
            {routeSvg && (
              <g data-testid="active-route-layer" pointerEvents="none">
                <polyline
                  points={routeSvg.points}
                  fill="none"
                  stroke={mapStyle === 'satellite' ? '#0f172a' : '#FFFFFF'}
                  strokeWidth={4 / zoom}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.9}
                />
                <polyline
                  points={routeSvg.points}
                  fill="none"
                  stroke="#0F766E"
                  strokeWidth={2.2 / zoom}
                  strokeDasharray={`${5 / zoom} ${3.5 / zoom}`}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <g transform={`translate(${routeSvg.originPos.x}, ${routeSvg.originPos.y})`}>
                  <circle
                    r={6.5 / zoom}
                    fill="#0F172A"
                    stroke="#FFFFFF"
                    strokeWidth={1.6 / zoom}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={7.5 / zoom}
                    fontWeight={700}
                    fill="#FFFFFF"
                  >
                    S
                  </text>
                </g>
              </g>
            )}

            {/* Plotted Geo Records */}
            {records.map((rec) => {
              const { x, y } = projectHormozgan(rec.lat, rec.lon, SVG_W, SVG_H);
              const unnamed = isUnnamedRecord(rec.name) || rec.status === 'unnamed';
              const isSelected = rec.id === selectedId;
              const routeOrder = routeSvg?.stopOrderById.get(rec.id);
              const fill = routeOrder ? '#0F766E' : unnamed ? '#D97706' : '#0F766E';
              const r = (routeOrder ? 8.5 : isSelected ? 7 : 5) / zoom;

              return (
                <g
                  key={rec.id}
                  transform={`translate(${x}, ${y})`}
                  className="cursor-pointer"
                  onClick={() => onSelectRecord(rec)}
                  onMouseEnter={() => setHoveredRecord(rec)}
                  onMouseLeave={() => setHoveredRecord(null)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${rec.tableName} ${rec.sourceId}: ${rec.name}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectRecord(rec);
                    }
                  }}
                >
                  {isSelected && (
                    <circle
                      r={12 / zoom}
                      fill="none"
                      stroke="#0F766E"
                      strokeWidth={1.8 / zoom}
                      opacity={0.75}
                    />
                  )}
                  <circle
                    r={r}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth={1.6 / zoom}
                  />
                  {routeOrder && (
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={8 / zoom}
                      fontWeight={700}
                      fill="#FFFFFF"
                      pointerEvents="none"
                    >
                      {routeOrder}
                    </text>
                  )}
                </g>
              );
            })}
            {/* Active Crowdsourced Traffic & Accident Reports */}
            {trafficReports.map((report) => {
              const { x, y } = projectHormozgan(report.lat, report.lon, SVG_W, SVG_H);
              const meta = TRAFFIC_REPORT_TYPE_META[report.type];
              const isSelected = report.id === selectedReportId;
              return (
                <g
                  key={report.id}
                  data-testid={`traffic-report-pin-${report.id}`}
                  transform={`translate(${x}, ${y})`}
                  className="cursor-pointer"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setSelectedReportId(report.id);
                    setHoveredReportId(report.id);
                  }}
                  onMouseEnter={() => setHoveredReportId(report.id)}
                  onMouseLeave={() => setHoveredReportId(null)}
                >
                  <circle
                    r={(isSelected ? 14 : 11) / zoom}
                    fill={meta.color}
                    opacity={0.28}
                    className="animate-pulse"
                  />
                  <circle
                    r={(isSelected ? 8.5 : 7) / zoom}
                    fill={meta.color}
                    stroke="#FFFFFF"
                    strokeWidth={1.6 / zoom}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={8 / zoom}
                    fontWeight={800}
                    fill="#FFFFFF"
                    pointerEvents="none"
                  >
                    {report.type === 'accident'
                      ? '!'
                      : report.type === 'crisis'
                        ? '‼'
                        : report.type === 'speed_trap'
                          ? '◎'
                          : report.type === 'road_closure'
                            ? '×'
                            : Math.min(report.confirmations, 9)}
                  </text>
                </g>
              );
            })}

            {/* Live Voice Reports Audio Layer Pins */}
            {showVoiceLayer &&
              voiceReports.map((voice) => {
                const { x, y } = projectHormozgan(voice.lat, voice.lon, SVG_W, SVG_H);
                const isSelected = voice.id === selectedVoiceId;
                return (
                  <g
                    key={voice.id}
                    data-testid={`voice-report-pin-${voice.id}`}
                    transform={`translate(${x}, ${y})`}
                    className="cursor-pointer"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      setSelectedReportId(null);
                      setHoveredReportId(null);
                      setSelectedVoiceId(voice.id);
                    }}
                  >
                    <circle
                      r={(isSelected ? 15 : 12) / zoom}
                      fill="#c026d3"
                      opacity={0.28}
                      className="animate-pulse"
                    />
                    <circle
                      r={(isSelected ? 9.5 : 8) / zoom}
                      fill="#7e22ce"
                      stroke="#FFFFFF"
                      strokeWidth={1.6 / zoom}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={9 / zoom}
                      fontWeight={800}
                      fill="#FFFFFF"
                      pointerEvents="none"
                    >
                      ♪
                    </text>
                  </g>
                );
              })}

            {/* Pending Citizen Report Coordinate Pin */}
            {pendingPin && (() => {
              const pos = projectHormozgan(pendingPin.lat, pendingPin.lon, SVG_W, SVG_H);
              return (
                <g transform={`translate(${pos.x}, ${pos.y})`} pointerEvents="none">
                  <circle r={13 / zoom} fill="#f59e0b" opacity={0.35} className="animate-ping" />
                  <circle r={6.5 / zoom} fill="#0f172a" stroke="#fbbf24" strokeWidth={2.2 / zoom} />
                </g>
              );
            })()}
          </g>
        </svg>
        )}

        {/* Report Mode Banner */}
        {reportMode && (
          <div
            dir="rtl"
            className="absolute bottom-11 right-3 bg-red-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shadow-md pointer-events-none"
          >
            روی نقطه موردنظر روی نقشه کلیک کنید تا مختصات حادثه یا ترافیک ثبت شود
          </div>
        )}

        {/* Subtle Hover Tooltip for Record, Incident Report, or Traffic Corridor */}
        {selectedVoiceReport && showVoiceLayer ? (
          <div
            data-testid="voice-report-tooltip"
            className="absolute top-3 right-3 bg-white/95 border border-purple-300 rounded-xl px-3.5 py-2.5 shadow-lg max-w-[285px] space-y-1.5"
            dir="rtl"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-purple-900 truncate">
                {selectedVoiceReport.title}
              </span>
              <button
                type="button"
                onClick={() => setSelectedVoiceId(null)}
                className="text-[10px] font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                بستن
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-[10px]">
              <span
                className={`font-bold px-2 py-0.5 rounded-full border ${TRAFFIC_SEVERITY_META[selectedVoiceReport.severity].badgeClass}`}
              >
                {TRAFFIC_SEVERITY_META[selectedVoiceReport.severity].labelFa}
              </span>
              <span className="text-slate-500">
                {selectedVoiceReport.city} · {selectedVoiceReport.durationSec}s
              </span>
            </div>
            {selectedVoiceReport.transcript && (
              <div className="text-[11px] text-slate-600 line-clamp-2">
                «{selectedVoiceReport.transcript}»
              </div>
            )}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={loadingVoiceId === selectedVoiceReport.id}
                onClick={() => void handleTogglePlayVoiceOnMap(selectedVoiceReport)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold text-white cursor-pointer ${
                  playingVoiceId === selectedVoiceReport.id
                    ? 'bg-rose-600'
                    : 'bg-purple-700 hover:bg-purple-800'
                }`}
              >
                {loadingVoiceId === selectedVoiceReport.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : playingVoiceId === selectedVoiceReport.id ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                {playingVoiceId === selectedVoiceReport.id ? 'توقف' : 'پخش صوت'}
              </button>
              {onOpenVoiceRecorder && (
                <button
                  type="button"
                  onClick={onOpenVoiceRecorder}
                  className="text-[10px] font-bold text-purple-800 hover:underline cursor-pointer"
                >
                  همه صوت‌ها
                </button>
              )}
            </div>
          </div>
        ) : hoveredReport ? (
          <div
            data-testid="traffic-report-tooltip"
            className="absolute top-3 right-3 bg-white/95 border border-red-200 rounded-xl px-3.5 py-2.5 shadow-md pointer-events-none max-w-[270px] space-y-1"
            dir="rtl"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 truncate">{hoveredReport.title}</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${TRAFFIC_SEVERITY_META[hoveredReport.severity].badgeClass}`}
              >
                {TRAFFIC_SEVERITY_META[hoveredReport.severity].labelFa}
              </span>
            </div>
            <div className="text-[11px] text-slate-600">
              {TRAFFIC_REPORT_TYPE_META[hoveredReport.type].labelFa} · {hoveredReport.city}
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500">
              <span>تأیید مردمی: {hoveredReport.confirmations}</span>
              <span>·</span>
              <span>{hoveredReport.reporterName}</span>
            </div>
          </div>
        ) : hoveredAxis && showAccidents2025 ? (
          <div
            data-testid="accident-axis-tooltip"
            className="absolute top-3 right-3 bg-white/95 border border-amber-300 rounded-xl px-3.5 py-2.5 shadow-md pointer-events-none max-w-[280px] space-y-1"
            dir="rtl"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 truncate">{hoveredAxis.shortNameFa}</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${ACCIDENT_RISK_META[hoveredAxis.riskLevel].badgeClass}`}
              >
                {ACCIDENT_RISK_META[hoveredAxis.riskLevel].labelFa}
              </span>
            </div>
            <div className="text-[11px] text-slate-600">{hoveredAxis.hotspot.labelFa}</div>
            <div className="flex items-center gap-2 text-[10px] font-mono text-red-700 font-bold">
              <span>{hoveredAxis.incidents2025} حادثه مرجع ۲۰۲۵</span>
              <span>·</span>
              <span>اوج: {hoveredAxis.peakWindowFa}</span>
            </div>
            <div className="text-[10px] text-slate-500">برای جزئیات یا ثبت گزارش کلیک کنید</div>
          </div>
        ) : hoveredCorridor && showTrafficHeatmap ? (
          <div
            data-testid="traffic-corridor-tooltip"
            className="absolute top-3 right-3 bg-white/95 border border-slate-200 rounded-xl px-3.5 py-2.5 shadow-md pointer-events-none max-w-[270px] space-y-1"
            dir="rtl"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">{hoveredCorridor.nameFa}</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${hoveredCorridor.style.badgeClass}`}
              >
                {hoveredCorridor.style.label}
              </span>
            </div>
            <div className="text-[11px] text-slate-500">{hoveredCorridor.zone}</div>
            <div className="flex items-center gap-3 text-[11px] font-mono text-slate-700 pt-0.5">
              <span>تراکم: {hoveredCorridor.percent}%</span>
              <span>·</span>
              <span>سرعت: {hoveredCorridor.speedKmh} km/h</span>
            </div>
          </div>
        ) : hoveredRecord ? (
          <div className="absolute top-3 right-3 bg-white/95 border border-slate-200 rounded-lg px-3 py-2 shadow-sm pointer-events-none max-w-[260px]" dir="auto">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {hoveredRecord.name}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
              {hoveredRecord.tableName} · {hoveredRecord.lat.toFixed(4)}, {hoveredRecord.lon.toFixed(4)}
            </div>
          </div>
        ) : null}

        {/* Live Traffic Heatmap Summary Panel */}
        {showTrafficHeatmap && (
          <div
            data-testid="traffic-heatmap-legend"
            className="absolute top-3 left-3 bg-slate-950/90 text-white border border-slate-700/80 rounded-xl px-3 py-2 shadow-md space-y-1.5 backdrop-blur-xs max-w-[240px]"
            dir="rtl"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                تراکم لحظه‌ای بندرعباس
              </span>
              <span className="text-[10px] font-mono text-amber-300">
                {congestedCount} محور پرحجم
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-gradient-to-l from-red-600 via-orange-500 via-yellow-400 to-emerald-500" />
            <div className="flex items-center justify-between text-[9px] text-slate-300 font-medium">
              <span>بحرانی</span>
              <span>سنگین</span>
              <span>متوسط</span>
              <span>روان</span>
            </div>
            <div className="text-[9px] font-mono text-slate-400 pt-0.5">
              آخرین پایش: {lastTrafficUpdate.toLocaleTimeString('fa-IR')}
            </div>
          </div>
        )}

        {/* 2025 Accident Axes Reference Badge */}
        {showAccidents2025 && !showTrafficHeatmap && (
          <div
            data-testid="accidents-2025-legend"
            className="absolute top-3 left-3 bg-slate-950/90 text-white border border-amber-500/50 rounded-xl px-3 py-2 shadow-md space-y-1 backdrop-blur-xs max-w-[230px]"
            dir="rtl"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                حوادث مرجع ۲۰۲۵ هرمزگان
              </span>
            </div>
            <div className="text-[10px] text-slate-300">
              {accident2025Summary.totalAxes} محور ·{' '}
              <span className="font-mono font-bold text-amber-300">
                {accident2025Summary.totalIncidents.toLocaleString('fa-IR')}
              </span>{' '}
              مورد برآورد مرجع
            </div>
            <button
              type="button"
              onClick={() => handleOpenQuickReportModal('axes2025')}
              className="text-[10px] font-bold text-amber-300 hover:underline cursor-pointer"
            >
              مشاهده فهرست کامل محورها
            </button>
          </div>
        )}

        {/* Floating Quick Driver Report Button */}
        {!reportMode && (
          <div className="absolute bottom-11 right-3 sm:bottom-3 sm:right-3 group" dir="rtl">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-l from-red-500/70 via-rose-500/60 to-amber-500/50 blur-lg animate-crisis-glow transition-all duration-500 ease-out group-hover:-inset-2 group-hover:opacity-95"
            />
            <button
              type="button"
              data-testid="open-quick-report-modal"
              onClick={() => handleOpenQuickReportModal('report')}
              className="relative overflow-hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-gradient-to-l from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:via-rose-500 hover:to-red-600 text-white text-xs font-extrabold shadow-[0_10px_26px_-6px_rgba(220,38,38,0.62)] hover:shadow-[0_16px_32px_-6px_rgba(220,38,38,0.72)] ring-2 ring-white/85 hover:ring-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:scale-[1.04] active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-400/70 cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="group-hover-sheen pointer-events-none absolute inset-y-0 -right-1/2 w-1/2 bg-gradient-to-l from-transparent via-white/30 to-transparent"
              />
              <span className="relative flex items-center justify-center w-5 h-5 rounded-full">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full border border-amber-200/75 animate-sonar-ring"
                />
                <PlusCircle className="w-4 h-4 relative z-10 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-90 group-hover:scale-110" />
              </span>
              <span className="relative z-10 whitespace-nowrap">گزارش سریع راننده</span>
            </button>
          </div>
        )}

        {/* Map Legend Footer */}
        <div className="absolute bottom-2 left-2 right-2 sm:right-auto sm:bottom-3 sm:left-3 bg-white/95 border border-slate-200 rounded-lg px-2.5 sm:px-3 py-1 sm:py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] sm:text-xs text-slate-700" dir="rtl">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-600 inline-block" aria-hidden="true" />
            بدون نام
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-teal-700 inline-block" aria-hidden="true" />
            تایید شده
          </span>
          <span className="text-slate-400">|</span>
          <span className="capitalize text-slate-600 font-medium">
            ترافیک: {showTrafficHeatmap ? 'فعال (بندرعباس)' : 'غیرفعال'}
          </span>
          <span className="text-slate-400">|</span>
          <span className="capitalize text-slate-600 font-medium">لایه باد: {showWeatherOverlay ? 'فعال (خلیج فارس)' : 'غیرفعال'}</span>
          {activeRoute && activeRoute.stops.length > 0 && (
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-teal-800 font-medium">
              <span className="w-3 sm:w-4 h-0.5 bg-teal-700 inline-block" aria-hidden="true" />
              {activeRoute.stops.length} توقف · {activeRoute.totalDistanceKm} کیلومتر
            </span>
          )}
        </div>
      </div>

      {/* Real-Time Crowdsourced Traffic & Accident Reporting Panel */}
      <TrafficReportPanel
        reports={trafficReports}
        loading={reportsLoading}
        error={reportsError}
        selectedReportId={selectedReportId}
        onSelectReport={(report) => {
          setSelectedReportId(report.id);
          setHoveredReportId(report.id);
        }}
        reportMode={reportMode}
        onToggleReportMode={setReportMode}
        pendingPin={pendingPin}
        onClearPendingPin={() => setPendingPin(null)}
        onFocusCoords={(lat, lon) => focusCoords(lat, lon, 3.6)}
      />

      {/* Interactive Driver Quick-Report & 2025 Hormozgan Accident Axis Modal */}
      <DriverQuickReportModal
        open={quickModalOpen}
        initialTab={quickModalTab}
        initialAxisId={quickModalAxisId}
        pendingPin={pendingPin}
        onClose={() => setQuickModalOpen(false)}
        onStartPickOnMap={() => {
          setQuickModalOpen(false);
          setReopenModalAfterPick(true);
          setReportMode(true);
        }}
        onUpdatePin={(lat, lon) => {
          const clampedLat = Number(
            Math.min(HORMOZGAN_BOUNDS.maxLat, Math.max(HORMOZGAN_BOUNDS.minLat, lat)).toFixed(5)
          );
          const clampedLon = Number(
            Math.min(HORMOZGAN_BOUNDS.maxLon, Math.max(HORMOZGAN_BOUNDS.minLon, lon)).toFixed(5)
          );
          setPendingPin({ lat: clampedLat, lon: clampedLon });
        }}
        onFocusAxis={handleFocusAxisFromModal}
        onReportSubmitted={(lat, lon) => {
          focusCoords(lat, lon, 3.2);
          setPendingPin(null);
          setReportMode(false);
          setQuickModalOpen(false);
        }}
      />
    </section>
  );
}
