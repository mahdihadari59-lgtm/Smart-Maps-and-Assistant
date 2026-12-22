/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  Maximize2,
  Minimize2,
  Move,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  GUIDE_UI_STRINGS,
  type GuideLanguage,
  type VirtualTourHotspot,
  type VirtualTourScene,
} from '../data/hormozganVirtualTour';

interface Panorama360ViewerProps {
  scenes: VirtualTourScene[];
  activeScene: VirtualTourScene;
  language: GuideLanguage;
  onSelectScene: (sceneId: string) => void;
  onNarrateHotspot: (hotspot: VirtualTourHotspot) => void;
}

interface ProjectedHotspot {
  hotspot: VirtualTourHotspot;
  x: number;
  y: number;
  visible: boolean;
}

const MIN_ZOOM = 1.0;
const MAX_ZOOM = 2.3;
const MAX_PITCH = 0.35; // normalized vertical offset fraction

function normalizeUnit(val: number): number {
  let n = val % 1;
  if (n < 0) n += 1;
  return n;
}

function cardinalLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(deg / 45) % 8;
  return dirs[idx];
}

export function Panorama360Viewer({
  scenes,
  activeScene,
  language,
  onSelectScene,
  onNarrateHotspot,
}: Panorama360ViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const seamlessCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageLoadedRef = useRef(false);

  // Camera state stored in refs for silky-smooth 60fps rAF without React re-renders
  const yawRef = useRef(0.25); // 0..1 across seamless 360 loop (primary frame spans 0..0.5)
  const pitchRef = useRef(0); // -MAX_PITCH..MAX_PITCH
  const zoomRef = useRef(1.08);
  const velYawRef = useRef(0);
  const velPitchRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const autoRotateRef = useRef(true);
  const lastTickRef = useRef(0);
  const lastHeadingUpdateRef = useRef(0);

  const [autoRotate, setAutoRotate] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);
  const [zoomDisplay, setZoomDisplay] = useState(1.08);
  const [headingDeg, setHeadingDeg] = useState(90);
  const [showDragHint, setShowDragHint] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<VirtualTourHotspot | null>(null);
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);

  const ui = GUIDE_UI_STRINGS[language];

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  // Clear hotspot popup on scene change
  useEffect(() => {
    setActiveHotspot(null);
  }, [activeScene.id]);

  // Build seamless mirrored panoramic source canvas whenever activeScene changes
  useEffect(() => {
    let cancelled = false;
    imageLoadedRef.current = false;
    setIsLoaded(false);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const offscreen = document.createElement('canvas');
      offscreen.width = img.naturalWidth * 2;
      offscreen.height = img.naturalHeight;
      const octx = offscreen.getContext('2d');
      if (!octx) return;

      // Primary 0..W tile
      octx.drawImage(img, 0, 0);
      // Mirrored W..2W tile creates a 100% seamless continuous 360-degree loop
      octx.save();
      octx.translate(img.naturalWidth * 2, 0);
      octx.scale(-1, 1);
      octx.drawImage(img, 0, 0);
      octx.restore();

      seamlessCanvasRef.current = offscreen;
      imageLoadedRef.current = true;
      yawRef.current = 0.25; // Center on primary frame
      pitchRef.current = 0;
      zoomRef.current = 1.08;
      velYawRef.current = 0;
      velPitchRef.current = 0;
      setZoomDisplay(1.08);
      setIsLoaded(true);
    };
    img.src = activeScene.imageUrl;

    return () => {
      cancelled = true;
    };
  }, [activeScene.imageUrl]);

  // Sync fullscreen status
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Main render + inertia + projection loop
  useEffect(() => {
    let rafId = 0;
    lastTickRef.current = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTickRef.current) / 1000));
      lastTickRef.current = now;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      const srcCanvas = seamlessCanvasRef.current;

      if (canvas && container && srcCanvas && imageLoadedRef.current) {
        const rect = container.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.max(1, Math.round(rect.width * dpr));
        const targetH = Math.max(1, Math.round(rect.height * dpr));

        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        // Advance camera physics
        if (!isDraggingRef.current) {
          if (Math.abs(velYawRef.current) > 0.00001 || Math.abs(velPitchRef.current) > 0.00001) {
            yawRef.current = normalizeUnit(yawRef.current + velYawRef.current);
            pitchRef.current = Math.max(
              -MAX_PITCH,
              Math.min(MAX_PITCH, pitchRef.current + velPitchRef.current)
            );
            const damp = Math.exp(-5.2 * dt);
            velYawRef.current *= damp;
            velPitchRef.current *= damp;
          } else if (autoRotateRef.current) {
            yawRef.current = normalizeUnit(yawRef.current + 0.011 * dt);
          }
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const viewW = canvas.width;
          const viewH = canvas.height;
          const srcW = srcCanvas.width;
          const srcH = srcCanvas.height;
          const viewAspect = viewW / viewH;

          // Height of source slice controlled by zoom
          const sliceH = Math.min(srcH, srcH / zoomRef.current);
          // Match aspect ratio without stretching
          const sliceW = Math.min(srcW * 0.92, sliceH * viewAspect);
          const halfSliceW = sliceW / 2;

          // Vertical crop centered with pitch
          const maxShiftY = (srcH - sliceH) / 2;
          const sy = Math.max(
            0,
            Math.min(srcH - sliceH, maxShiftY + pitchRef.current * srcH * 0.55)
          );

          const centerSrcX = normalizeUnit(yawRef.current) * srcW;
          let sxStart = centerSrcX - halfSliceW;
          if (sxStart < 0) sxStart += srcW;

          ctx.clearRect(0, 0, viewW, viewH);

          // Draw wrapped horizontal slice(s)
          if (sxStart + sliceW <= srcW) {
            ctx.drawImage(srcCanvas, sxStart, sy, sliceW, sliceH, 0, 0, viewW, viewH);
          } else {
            const firstPartW = srcW - sxStart;
            const secondPartW = sliceW - firstPartW;
            const destFirstW = (firstPartW / sliceW) * viewW;
            ctx.drawImage(srcCanvas, sxStart, sy, firstPartW, sliceH, 0, 0, destFirstW, viewH);
            ctx.drawImage(
              srcCanvas,
              0,
              sy,
              secondPartW,
              sliceH,
              destFirstW,
              0,
              viewW - destFirstW,
              viewH
            );
          }

          // Project spherical hotspots on primary frame [0..0.5]
          const nextProjected: ProjectedHotspot[] = activeScene.hotspots.map((hotspot) => {
            const hotspotNormX = (hotspot.u / 100) * 0.5; // inside primary half
            let delta = hotspotNormX - normalizeUnit(yawRef.current);
            if (delta > 0.5) delta -= 1;
            if (delta < -0.5) delta += 1;

            const halfViewNormW = sliceW / srcW / 2;
            const relX = delta / (halfViewNormW * 2) + 0.5;
            const hotspotSrcY = (hotspot.v / 100) * srcH;
            const relY = (hotspotSrcY - sy) / sliceH;

            return {
              hotspot,
              x: relX * 100,
              y: relY * 100,
              visible: relX >= 0.03 && relX <= 0.97 && relY >= 0.06 && relY <= 0.94,
            };
          });
          setProjectedHotspots(nextProjected);
        }

        // Throttle compass UI update
        if (now - lastHeadingUpdateRef.current > 80) {
          lastHeadingUpdateRef.current = now;
          setHeadingDeg(Math.round(normalizeUnit(yawRef.current) * 360) % 360);
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [activeScene.hotspots]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    isDraggingRef.current = true;
    velYawRef.current = 0;
    velPitchRef.current = 0;
    lastPointerRef.current = { x: event.clientX, y: event.clientY };
    setShowDragHint(false);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !lastPointerRef.current) return;
    const dx = event.clientX - lastPointerRef.current.x;
    const dy = event.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: event.clientX, y: event.clientY };

    const sensitivity = 0.00068 / Math.sqrt(zoomRef.current);
    const deltaYaw = -dx * sensitivity;
    const deltaPitch = -dy * 0.0012 / Math.sqrt(zoomRef.current);

    yawRef.current = normalizeUnit(yawRef.current + deltaYaw);
    pitchRef.current = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitchRef.current + deltaPitch));
    velYawRef.current = deltaYaw;
    velPitchRef.current = deltaPitch;
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    lastPointerRef.current = null;
  };

  const adjustZoom = useCallback((delta: number) => {
    const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoomRef.current + delta));
    zoomRef.current = next;
    setZoomDisplay(Number(next.toFixed(2)));
  }, []);

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    adjustZoom(event.deltaY < 0 ? 0.14 : -0.14);
  };

  const handleResetView = () => {
    yawRef.current = 0.25;
    pitchRef.current = 0;
    zoomRef.current = 1.08;
    velYawRef.current = 0;
    velPitchRef.current = 0;
    setZoomDisplay(1.08);
    setActiveHotspot(null);
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen unavailable in restricted iframe
    }
  };

  const sceneLangDir = language === 'fa' || language === 'ar' ? 'rtl' : 'ltr';

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-950 shadow-sm">
      {/* Main Interactive 360° Canvas Stage */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="relative aspect-[16/10] w-full cursor-grab select-none overflow-hidden bg-slate-950 touch-none active:cursor-grabbing sm:aspect-[16/9] lg:aspect-[19/9]"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950 text-sm font-medium text-slate-300">
            در حال بارگذاری پانورامای ۳۶۰ درجه...
          </div>
        )}

        {/* Top Vignette */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-slate-950/80 via-slate-950/35 to-transparent" />
        {/* Bottom Vignette */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />

        {/* Top HUD Bar */}
        <div
          className="absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2 sm:inset-x-4 sm:top-4"
          dir={sceneLangDir}
        >
          <div className="max-w-lg space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-950/75 px-2.5 py-1 text-[11px] font-bold text-emerald-200 backdrop-blur-sm">
              <Compass className="h-3.5 w-3.5" />
              360° VR TOUR
              <span className="text-emerald-300/70">•</span>
              <span className="font-mono tabular-nums" dir="ltr">
                {String(headingDeg).padStart(3, '0')}° {cardinalLabel(headingDeg)}
              </span>
            </div>
            <h3 className="text-base font-extrabold text-white drop-shadow-sm sm:text-lg">
              {activeScene.title[language]}
            </h3>
            <p className="hidden text-xs text-slate-200 drop-shadow-sm sm:block">
              {activeScene.subtitle[language]}
            </p>
          </div>

          {/* Right Toolbar Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoRotate((prev) => !prev)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/20 bg-slate-950/70 px-2.5 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-emerald-600 cursor-pointer"
              title={autoRotate ? 'توقف چرخش خودکار' : 'چرخش خودکار ۳۶۰°'}
            >
              {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">
                {autoRotate ? 'چرخش خودکار' : 'شروع چرخش'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(0.22)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-slate-950/70 text-white backdrop-blur-sm transition hover:bg-white hover:text-slate-900 cursor-pointer"
              aria-label="بزرگ‌نمایی"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(-0.22)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-slate-950/70 text-white backdrop-blur-sm transition hover:bg-white hover:text-slate-900 cursor-pointer"
              aria-label="کوچک‌نمایی"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-slate-950/70 text-white backdrop-blur-sm transition hover:bg-white hover:text-slate-900 cursor-pointer"
              aria-label="بازنشانی دید"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-slate-950/70 text-white backdrop-blur-sm transition hover:bg-white hover:text-slate-900 cursor-pointer"
              aria-label={isFullscreen ? 'خروج از تمام‌صفحه' : 'نمایش تمام‌صفحه'}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Spherical In-Scene Hotspots */}
        {isLoaded &&
          projectedHotspots.map(({ hotspot, x, y, visible }) =>
            visible ? (
              <button
                key={hotspot.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveHotspot(hotspot);
                  setAutoRotate(false);
                  setShowDragHint(false);
                }}
                style={{ left: `${x}%`, top: `${y}%` }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-lg transition cursor-pointer ${
                  activeHotspot?.id === hotspot.id
                    ? 'border-amber-300 bg-amber-500 text-slate-950 scale-105 z-20'
                    : 'border-white/80 bg-slate-950/75 text-white hover:bg-emerald-600 hover:border-emerald-200 z-10'
                }`}
              >
                <span className="flex h-2 w-2 rounded-full bg-emerald-300" />
                <span className="max-w-[140px] truncate hidden sm:inline">
                  {hotspot.title[language]}
                </span>
              </button>
            ) : null
          )}

        {/* Active Hotspot Floating Detail Card */}
        {activeHotspot && (
          <div
            className="absolute inset-x-3 bottom-14 z-30 mx-auto max-w-md rounded-2xl border border-white/25 bg-slate-950/88 p-4 text-white shadow-2xl backdrop-blur-md sm:inset-x-auto sm:right-4 sm:bottom-14"
            dir={sceneLangDir}
          >
            <div className="flex items-start justify-between gap-3">
              <h4 className="text-sm font-extrabold text-emerald-300">
                {activeHotspot.title[language]}
              </h4>
              <button
                type="button"
                onClick={() => setActiveHotspot(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="بستن"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
              {activeHotspot.description[language]}
            </p>
            <div className="mt-3 flex items-center justify-end">
              <button
                type="button"
                onClick={() => onNarrateHotspot(activeHotspot)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                {ui.narrateHotspotBtn}
              </button>
            </div>
          </div>
        )}

        {/* Subtle Initial Drag Hint */}
        {showDragHint && isLoaded && (
          <div className="pointer-events-none absolute bottom-12 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/65 px-3.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm">
            <Move className="h-3.5 w-3.5 text-emerald-300" />
            <span>برای گردش ۳۶۰ درجه بکشید • روی نقاط اطلاعاتی کلیک کنید</span>
          </div>
        )}

        {/* Bottom Coordinates & Zoom Badge */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between text-[10px] font-mono text-slate-300/90 tabular-nums sm:inset-x-4">
          <span dir="ltr">
            WGS84: {activeScene.lat.toFixed(4)}° N, {activeScene.lon.toFixed(4)}° E
          </span>
          <span dir="ltr">ZOOM {zoomDisplay.toFixed(1)}×</span>
        </div>
      </div>

      {/* Scene Switcher Thumbnail Strip */}
      <div className="border-t border-slate-800 bg-slate-900 p-3 sm:p-4" dir="rtl">
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {scenes.map((scene) => {
            const isActive = scene.id === activeScene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => onSelectScene(scene.id)}
                className={`group relative shrink-0 overflow-hidden rounded-xl border text-right transition cursor-pointer w-36 sm:w-44 ${
                  isActive
                    ? 'border-emerald-400 ring-2 ring-emerald-400/40'
                    : 'border-slate-700 hover:border-slate-500 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-800">
                  <img
                    src={scene.imageUrl}
                    alt={scene.title.fa}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                  <div className="absolute inset-x-2 bottom-1.5 flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-bold text-white">
                      {scene.title[language]}
                    </span>
                  </div>
                  {isActive && (
                    <span className="absolute right-1.5 top-1.5 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950">
                      ۳۶۰°
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
