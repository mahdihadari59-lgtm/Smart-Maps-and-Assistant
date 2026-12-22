/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  Image as ImageIcon,
  MapPin,
  Maximize2,
  Pause,
  Play,
  Volume2,
  X,
} from 'lucide-react';
import {
  TOURISM_CATEGORY_META,
  type TourismAttraction,
} from '../data/hormozganTourism';

interface DynamicGallerySliderProps {
  attractions: TourismAttraction[];
  panoramaAttractionIds: Set<string>;
  onOpen360Tour: (attractionId: string) => void;
  onOpenDetail: (attractionId: string) => void;
  onNarrateAttraction: (attraction: TourismAttraction) => void;
}

const MOTION_CLASS_MAP: Record<TourismAttraction['motionVariant'], string> = {
  a: 'animate-ken-burns-a',
  b: 'animate-ken-burns-b',
  c: 'animate-ken-burns-c',
};

function toPersianDigits(value: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

export function DynamicGallerySlider({
  attractions,
  panoramaAttractionIds,
  onOpen360Tour,
  onOpenDetail,
  onNarrateAttraction,
}: DynamicGallerySliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const current = attractions[activeIndex % attractions.length];
  const has360 = panoramaAttractionIds.has(current.id);

  useEffect(() => {
    if (!autoPlay || lightboxOpen) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % attractions.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [autoPlay, lightboxOpen, attractions.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxOpen(false);
      } else if (event.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev + 1) % attractions.length);
      } else if (event.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev - 1 + attractions.length) % attractions.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, attractions.length]);

  const stepSlide = (delta: number) => {
    setActiveIndex((prev) => (prev + delta + attractions.length) % attractions.length);
  };

  return (
    <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5" dir="rtl">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">
            گالری تصاویر پویا و اسلایدر جاذبه‌های هرمزگان
          </h3>
          <p className="text-xs text-slate-500">
            مجموعه عکس‌های باکیفیت جزیره هرمز، قشم، ساحل مکران و سایر شهرستان‌های استان
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMotionEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              motionEnabled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            {motionEnabled ? (
              <>
                <Film className="h-3.5 w-3.5" />
                نمایش پویا
              </>
            ) : (
              <>
                <ImageIcon className="h-3.5 w-3.5" />
                ثابت
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setAutoPlay((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
          >
            {autoPlay ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                توقف اسلاید
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                پخش خودکار
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Spotlight Slide */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-950">
        <div className="relative aspect-[16/10] w-full overflow-hidden sm:aspect-[16/8]">
          <img
            key={current.id}
            src={current.imageUrl}
            alt={current.nameFa}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
              motionEnabled && autoPlay ? MOTION_CLASS_MAP[current.motionVariant] : ''
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/15" />

          {/* Slide Navigation Arrows */}
          <button
            type="button"
            onClick={() => stepSlide(-1)}
            className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-sm transition hover:bg-white hover:text-slate-900 cursor-pointer"
            aria-label="تصویر قبلی"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => stepSlide(1)}
            className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-sm transition hover:bg-white hover:text-slate-900 cursor-pointer"
            aria-label="تصویر بعدی"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {/* Top Bar */}
          <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/65 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm tabular-nums">
              {toPersianDigits(activeIndex + 1)} / {toPersianDigits(attractions.length)}
            </span>

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-slate-950/60 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-white hover:text-slate-900 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              نمایش بزرگ
            </button>
          </div>

          {/* Caption & Quick Actions */}
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                    <MapPin className="h-3 w-3" />
                    {current.countyFa}
                  </span>
                  <span className="rounded-full border border-white/20 bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                    {TOURISM_CATEGORY_META[current.category].labelFa}
                  </span>
                </div>
                <h4 className="text-lg font-extrabold text-white sm:text-xl">
                  {current.nameFa}
                </h4>
                <p className="line-clamp-2 text-xs text-slate-200">
                  {current.galleryCaptionFa}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {has360 && (
                  <button
                    type="button"
                    onClick={() => onOpen360Tour(current.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400 cursor-pointer"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    ورود به تور ۳۶۰°
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNarrateAttraction(current)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-slate-950/65 px-3 py-2 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-indigo-600 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  راهنمای صوتی
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDetail(current.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-900 transition hover:bg-emerald-50 cursor-pointer"
                >
                  پرونده کامل
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filmstrip Thumbnails */}
      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {attractions.map((item, idx) => {
          const isActive = idx === activeIndex;
          const itemHas360 = panoramaAttractionIds.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`group relative w-28 shrink-0 overflow-hidden rounded-xl border text-right transition sm:w-36 cursor-pointer ${
                isActive
                  ? 'border-emerald-600 ring-2 ring-emerald-200'
                  : 'border-slate-200 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                <img
                  src={item.imageUrl}
                  alt={item.nameFa}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                {itemHas360 && (
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950">
                    360°
                  </span>
                )}
                <span className="absolute inset-x-1.5 bottom-1 truncate text-[10px] font-bold text-white">
                  {item.countyFa}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Fullscreen Lightbox Slider */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-rose-600 cursor-pointer"
            aria-label="بستن گالری"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            className="relative flex w-full max-w-5xl flex-col items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative w-full overflow-hidden rounded-2xl border border-white/15 bg-black">
              <img
                src={current.imageUrl}
                alt={current.nameFa}
                className="max-h-[72vh] w-full object-contain"
              />
              <button
                type="button"
                onClick={() => stepSlide(-1)}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/70 text-white transition hover:bg-white hover:text-slate-900 cursor-pointer"
                aria-label="قبلی"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => stepSlide(1)}
                className="absolute left-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/70 text-white transition hover:bg-white hover:text-slate-900 cursor-pointer"
                aria-label="بعدی"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            </div>

            <div className="text-center text-white">
              <div className="text-sm font-extrabold sm:text-base">{current.nameFa}</div>
              <p className="mt-1 text-xs text-slate-300">{current.galleryCaptionFa}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
