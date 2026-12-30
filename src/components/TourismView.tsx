/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  Film,
  GraduationCap,
  Headphones,
  Image as ImageIcon,
  Layers,
  MapPin,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  HORMOZGAN_COUNTIES_LIST,
  HORMOZGAN_TOURISM_ATTRACTIONS,
  TOURISM_CATEGORY_META,
  type TourismAttraction,
  type TourismCategory,
} from '../data/hormozganTourism';
import {
  HORMOZGAN_VIRTUAL_SCENES,
  type GuideLanguage,
  type VirtualTourHotspot,
} from '../data/hormozganVirtualTour';
import { Panorama360Viewer } from './Panorama360Viewer';
import {
  VirtualTourGuide,
  type GuideNarrationRequest,
} from './VirtualTourGuide';
import { DynamicGallerySlider } from './DynamicGallerySlider';
import { WestHeritageAndStaysPanel } from './WestHeritageAndStaysPanel';
import type { GpsTarget } from '../utils/globalSearch';

type ViewMode = 'tourism' | 'research';
type ExperienceTab = 'tour360' | 'gallery' | 'atlas';

const CATEGORY_ORDER: TourismCategory[] = [
  'ecotourism',
  'historical',
  'island_coast',
  'cultural',
  'geopark_research',
];

const MOTION_CLASS_MAP: Record<TourismAttraction['motionVariant'], string> = {
  a: 'animate-ken-burns-a',
  b: 'animate-ken-burns-b',
  c: 'animate-ken-burns-c',
};

function toPersianDigits(value: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value).replace(/\r?\n/g, ' ');
  return `"${str.replace(/"/g, '""')}"`;
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface TourismViewProps {
  onOpenBusinessMap?: (focus?: { city?: string; businessId?: string }) => void;
  onNavigateGps?: (target: Omit<GpsTarget, 'nonce'>) => void;
}

export function TourismView({ onOpenBusinessMap, onNavigateGps }: TourismViewProps = {}) {
  const [experienceTab, setExperienceTab] = useState<ExperienceTab>('tour360');
  const [activeSceneId, setActiveSceneId] = useState<string>(HORMOZGAN_VIRTUAL_SCENES[0].id);
  const [guideLanguage, setGuideLanguage] = useState<GuideLanguage>('fa');
  const [narrationRequest, setNarrationRequest] = useState<GuideNarrationRequest | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('tourism');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroAutoPlay, setHeroAutoPlay] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCounty, setSelectedCounty] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<TourismCategory | 'all'>('all');
  const [activeAttractionId, setActiveAttractionId] = useState<string | null>(null);
  const [modalMotionEnabled, setModalMotionEnabled] = useState(true);
  const [copiedCoords, setCopiedCoords] = useState(false);

  const activeScene = useMemo(
    () =>
      HORMOZGAN_VIRTUAL_SCENES.find((s) => s.id === activeSceneId) ??
      HORMOZGAN_VIRTUAL_SCENES[0],
    [activeSceneId]
  );

  const panoramaAttractionIds = useMemo(
    () => new Set(HORMOZGAN_VIRTUAL_SCENES.map((s) => s.attractionId)),
    []
  );

  const galleryAttractions = useMemo(() => {
    const priorityIds = [
      'hormuz-rainbow-valley',
      'qeshm-stars-valley',
      'jask-makran-coast',
      'khamir-mangrove',
      'bandar-lengeh-heritage',
      'kish-greek-ship',
    ];
    const priority = priorityIds
      .map((id) => HORMOZGAN_TOURISM_ATTRACTIONS.find((a) => a.id === id))
      .filter((item): item is TourismAttraction => Boolean(item));
    const rest = HORMOZGAN_TOURISM_ATTRACTIONS.filter((a) => !priorityIds.includes(a.id));
    return [...priority, ...rest];
  }, []);

  const heroAttraction =
    HORMOZGAN_TOURISM_ATTRACTIONS[heroIndex % HORMOZGAN_TOURISM_ATTRACTIONS.length];

  const handleOpen360ForAttraction = (attractionId: string) => {
    const matchedScene = HORMOZGAN_VIRTUAL_SCENES.find(
      (s) => s.attractionId === attractionId
    );
    if (matchedScene) {
      setActiveSceneId(matchedScene.id);
      setActiveAttractionId(null);
      setExperienceTab('tour360');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNarrateHotspot = (hotspot: VirtualTourHotspot) => {
    setNarrationRequest({
      id: Date.now(),
      title: hotspot.title[guideLanguage],
      text: hotspot.description[guideLanguage],
      autoPlay: true,
    });
  };

  const handleNarrateAttraction = (attraction: TourismAttraction) => {
    const matchedScene = HORMOZGAN_VIRTUAL_SCENES.find(
      (s) => s.attractionId === attraction.id
    );
    if (matchedScene) {
      setActiveSceneId(matchedScene.id);
      setNarrationRequest({
        id: Date.now(),
        title: matchedScene.title[guideLanguage],
        text: matchedScene.narration[guideLanguage],
        autoPlay: true,
      });
    } else {
      setNarrationRequest({
        id: Date.now(),
        title: attraction.nameFa,
        text: `${attraction.nameFa}. ${attraction.summaryFa}`,
        autoPlay: true,
      });
    }
    setActiveAttractionId(null);
    setExperienceTab('tour360');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredAttractions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HORMOZGAN_TOURISM_ATTRACTIONS.filter((item) => {
      if (selectedCounty !== 'all' && item.countyFa !== selectedCounty) {
        return false;
      }
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.nameFa,
        item.countyFa,
        item.countyEn,
        item.subtitleFa,
        item.summaryFa,
        item.eraOrFormationFa,
        item.conservationStatusFa,
        item.culturalNotesFa,
        item.researchValueFa,
        ...item.researchTopicsFa,
        ...item.highlightsFa,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery, selectedCounty, selectedCategory]);

  const activeAttraction = useMemo(
    () => HORMOZGAN_TOURISM_ATTRACTIONS.find((a) => a.id === activeAttractionId) ?? null,
    [activeAttractionId]
  );

  const activeNavigationPool =
    filteredAttractions.length > 0 ? filteredAttractions : HORMOZGAN_TOURISM_ATTRACTIONS;

  const activeIndexInPool = useMemo(() => {
    if (!activeAttraction) return -1;
    return activeNavigationPool.findIndex((item) => item.id === activeAttraction.id);
  }, [activeAttraction, activeNavigationPool]);

  const researchTopicTotal = useMemo(
    () =>
      HORMOZGAN_TOURISM_ATTRACTIONS.reduce(
        (sum, item) => sum + item.researchTopicsFa.length,
        0
      ),
    []
  );

  // Auto-advance hero slideshow
  useEffect(() => {
    if (!heroAutoPlay || activeAttractionId !== null) return;
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HORMOZGAN_TOURISM_ATTRACTIONS.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [heroAutoPlay, activeAttractionId]);

  // Modal keyboard shortcuts & scroll lock
  useEffect(() => {
    if (!activeAttractionId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveAttractionId(null);
      } else if (event.key === 'ArrowLeft') {
        const nextIdx = (activeIndexInPool + 1) % activeNavigationPool.length;
        setActiveAttractionId(activeNavigationPool[nextIdx].id);
      } else if (event.key === 'ArrowRight') {
        const prevIdx =
          (activeIndexInPool - 1 + activeNavigationPool.length) %
          activeNavigationPool.length;
        setActiveAttractionId(activeNavigationPool[prevIdx].id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeAttractionId, activeIndexInPool, activeNavigationPool]);

  useEffect(() => {
    if (activeAttractionId) {
      setModalMotionEnabled(motionEnabled);
      setCopiedCoords(false);
    }
  }, [activeAttractionId, motionEnabled]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCounty('all');
    setSelectedCategory('all');
  };

  const handleStepHero = (delta: number) => {
    setHeroIndex(
      (prev) =>
        (prev + delta + HORMOZGAN_TOURISM_ATTRACTIONS.length) %
        HORMOZGAN_TOURISM_ATTRACTIONS.length
    );
  };

  const handleStepModal = (delta: number) => {
    if (activeNavigationPool.length === 0 || activeIndexInPool === -1) return;
    const nextIdx =
      (activeIndexInPool + delta + activeNavigationPool.length) %
      activeNavigationPool.length;
    setActiveAttractionId(activeNavigationPool[nextIdx].id);
  };

  const handleCopyCoords = async (item: TourismAttraction) => {
    const coordText = `${item.lat.toFixed(4)}, ${item.lon.toFixed(4)}`;
    try {
      await navigator.clipboard.writeText(coordText);
      setCopiedCoords(true);
      window.setTimeout(() => setCopiedCoords(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  const handleExportJson = () => {
    const payload = {
      title: 'اطلس جامع گردشگری و پژوهشی استان هرمزگان',
      generatedAt: new Date().toISOString(),
      totalRecords: filteredAttractions.length,
      attractions: filteredAttractions.map(({ imageUrl: _img, ...rest }) => rest),
    };
    triggerDownload(
      JSON.stringify(payload, null, 2),
      'hormozgan-tourism-research.json',
      'application/json;charset=utf-8'
    );
  };

  const handleExportCsv = () => {
    const headers = [
      'شناسه',
      'شهرستان',
      'نام انگلیسی',
      'عنوان جاذبه',
      'دسته‌بندی',
      'عرض جغرافیایی',
      'طول جغرافیایی',
      'بهترین فصل بازدید',
      'دوره / سازند زمین‌شناسی',
      'وضعیت حفاظتی',
      'ارزش پژوهشی',
      'محورهای تحقیقاتی',
      'منبع مرجع',
    ];
    const rows = filteredAttractions.map((item) => [
      item.id,
      item.countyFa,
      item.countyEn,
      item.nameFa,
      TOURISM_CATEGORY_META[item.category].labelFa,
      item.lat.toFixed(4),
      item.lon.toFixed(4),
      item.bestSeasonFa,
      item.eraOrFormationFa,
      item.conservationStatusFa,
      item.researchValueFa,
      item.researchTopicsFa.join(' | '),
      item.referenceFa,
    ]);
    const csvLines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ];
    // Prepend UTF-8 BOM for proper Persian rendering in Excel
    triggerDownload(
      `\uFEFF${csvLines.join('\r\n')}`,
      'hormozgan-tourism-research.csv',
      'text/csv;charset=utf-8'
    );
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCounty !== 'all' ||
    selectedCategory !== 'all';

  return (
    <div className="space-y-6 pb-24" dir="rtl">
      {/* Experience Navigation Tabs */}
      <nav className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:px-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExperienceTab('tour360')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
              experienceTab === 'tour360'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            تور مجازی ۳۶۰° و راهنمای صوتی
          </button>
          <button
            type="button"
            onClick={() => setExperienceTab('gallery')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
              experienceTab === 'gallery'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            گالری پویا و اسلایدر
          </button>
          <button
            type="button"
            onClick={() => setExperienceTab('atlas')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
              experienceTab === 'atlas'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            اطلس ۱۳ شهرستان و پژوهش
          </button>
        </div>

        <div className="hidden items-center gap-3 text-[11px] font-semibold text-slate-500 lg:flex">
          <button
            type="button"
            onClick={() => {
              setGuideLanguage('bnd');
              setExperienceTab('tour360');
              setNarrationRequest({
                id: Date.now(),
                title: activeScene.title.bnd,
                text: activeScene.narration.bnd,
                autoPlay: true,
              });
            }}
            className="hdp-card-lift inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            <Headphones className="hdp-icon-nudge h-3.5 w-3.5 text-amber-700" />
            شنیدن با گویش بندری
          </button>
          <span className="text-slate-400" aria-hidden="true">|</span>
          <span>۶ زبان و گویش بندری</span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>۶ صحنه ۳۶۰°</span>
        </div>
      </nav>

      {/* Primary Interactive 360° Virtual Tour + Multilingual Audio Guide */}
      {experienceTab === 'tour360' && (
        <div className="space-y-5">
          <Panorama360Viewer
            scenes={HORMOZGAN_VIRTUAL_SCENES}
            activeScene={activeScene}
            language={guideLanguage}
            onSelectScene={setActiveSceneId}
            onNarrateHotspot={handleNarrateHotspot}
          />
          <VirtualTourGuide
            scene={activeScene}
            language={guideLanguage}
            onLanguageChange={setGuideLanguage}
            externalRequest={narrationRequest}
          />
          <DynamicGallerySlider
            attractions={galleryAttractions}
            panoramaAttractionIds={panoramaAttractionIds}
            onOpen360Tour={handleOpen360ForAttraction}
            onOpenDetail={(id) => setActiveAttractionId(id)}
            onNarrateAttraction={handleNarrateAttraction}
          />
        </div>
      )}

      {/* Dynamic Photo Gallery & Slider View */}
      {experienceTab === 'gallery' && (
        <div className="space-y-6">
          <DynamicGallerySlider
            attractions={galleryAttractions}
            panoramaAttractionIds={panoramaAttractionIds}
            onOpen360Tour={handleOpen360ForAttraction}
            onOpenDetail={(id) => setActiveAttractionId(id)}
            onNarrateAttraction={handleNarrateAttraction}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {galleryAttractions.map((item, idx) => {
              const has360 = panoramaAttractionIds.has(item.id);
              const delayClass = `hdp-delay-${(idx % 6) + 1}`;
              return (
                <div
                  key={item.id}
                  className={`hdp-card-lift hdp-card-reveal ${delayClass} group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-xs`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.nameFa}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                    {has360 && (
                      <button
                        type="button"
                        onClick={() => handleOpen360ForAttraction(item.id)}
                        className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[10px] font-extrabold text-slate-950 shadow-sm transition hover:bg-emerald-400 cursor-pointer"
                      >
                        <Compass className="h-3 w-3" />
                        تور ۳۶۰°
                      </button>
                    )}
                    <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-emerald-300">
                          {item.countyFa}
                        </div>
                        <div className="truncate text-sm font-extrabold text-white">
                          {item.nameFa}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveAttractionId(item.id)}
                        className="shrink-0 rounded-lg bg-white/90 px-2.5 py-1 text-[10px] font-bold text-slate-900 transition hover:bg-white cursor-pointer"
                      >
                        مشاهده
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Hero Cinematic Slideshow Banner (Atlas Tab) */}
      {experienceTab === 'atlas' && (
      <>
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-950 shadow-sm">
        <div className="relative aspect-[16/10] sm:aspect-[16/7] lg:aspect-[21/8] w-full overflow-hidden">
          <img
            key={heroAttraction.id}
            src={heroAttraction.imageUrl}
            alt={heroAttraction.nameFa}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              motionEnabled && heroAutoPlay ? MOTION_CLASS_MAP[heroAttraction.motionVariant] : ''
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/15" />

          {/* Top Bar Inside Hero */}
          <div className="absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-2 p-4 sm:p-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-slate-950/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
              <Compass className="h-3.5 w-3.5 text-emerald-300" />
              اطلس تصویری و پژوهشی گردشگری هرمزگان
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHeroAutoPlay((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/50 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-slate-900/75 cursor-pointer"
                aria-label={heroAutoPlay ? 'توقف اسلایدشو' : 'پخش اسلایدشو'}
              >
                {heroAutoPlay ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">توقف اسلاید</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">پخش اسلاید</span>
                  </>
                )}
              </button>

              <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/45 px-3 py-1.5 text-[11px] font-medium text-emerald-200 backdrop-blur-md">
                <Film className="h-3.5 w-3.5" />
                {motionEnabled ? 'پیش‌نمایش متحرک فعال' : 'نمایش عکس ثابت'}
              </div>
            </div>
          </div>

          {/* Bottom Content Inside Hero */}
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-7 lg:p-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-3xl space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <MapPin className="h-3 w-3" />
                    {heroAttraction.countyFa}
                  </span>
                  <span className="rounded-full border border-white/25 bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                    {TOURISM_CATEGORY_META[heroAttraction.category].labelFa}
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/20 bg-slate-950/40 px-2.5 py-0.5 text-[11px] text-slate-200 backdrop-blur-sm">
                    <ShieldCheck className="h-3 w-3 text-amber-300" />
                    {heroAttraction.conservationStatusFa}
                  </span>
                </div>

                <h2 className="text-xl font-extrabold leading-snug text-white sm:text-2xl lg:text-3xl">
                  {heroAttraction.nameFa}
                </h2>
                <p className="line-clamp-2 text-xs leading-relaxed text-slate-200 sm:text-sm">
                  {heroAttraction.subtitleFa}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveAttractionId(heroAttraction.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-emerald-50 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-emerald-700" />
                    مشاهده پرونده گردشگری و پژوهشی
                  </button>
                  <span className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-slate-950/45 px-3 py-2 text-[11px] text-slate-200 backdrop-blur-sm tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-sky-300" />
                    بهترین فصل: {heroAttraction.bestSeasonFa}
                  </span>
                </div>
              </div>

              {/* Hero Arrows & Slide Index */}
              <div className="flex items-center justify-between gap-3 md:flex-col md:items-end">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStepHero(-1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-md transition hover:bg-white hover:text-slate-900 cursor-pointer"
                    aria-label="مکان قبلی"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <span className="min-w-[54px] text-center text-xs font-bold text-white tabular-nums">
                    {toPersianDigits(heroIndex + 1)} /{' '}
                    {toPersianDigits(HORMOZGAN_TOURISM_ATTRACTIONS.length)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleStepHero(1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-md transition hover:bg-white hover:text-slate-900 cursor-pointer"
                    aria-label="مکان بعدی"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1">
                  {HORMOZGAN_TOURISM_ATTRACTIONS.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setHeroIndex(idx)}
                      aria-label={`نمایش ${item.nameFa}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === heroIndex
                          ? 'w-6 bg-emerald-400'
                          : 'w-1.5 bg-white/45 hover:bg-white/80'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Province Coverage Stats Strip */}
        <div className="grid grid-cols-2 divide-x divide-x-reverse divide-slate-200 border-t border-slate-200 bg-white sm:grid-cols-4">
          <div className="p-3.5 text-center sm:p-4">
            <div className="text-lg font-extrabold text-slate-900 tabular-nums">
              {toPersianDigits(13)} شهرستان
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              پوشش کامل استان + جزایر هرمز و کیش
            </div>
          </div>
          <div className="p-3.5 text-center sm:p-4">
            <div className="text-lg font-extrabold text-emerald-700 tabular-nums">
              {toPersianDigits(HORMOZGAN_TOURISM_ATTRACTIONS.length)} جاذبه شاخص
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              دارای عکس اختصاصی و حلقه متحرک
            </div>
          </div>
          <div className="p-3.5 text-center sm:p-4">
            <div className="text-lg font-extrabold text-indigo-700 tabular-nums">
              {toPersianDigits(researchTopicTotal)} محور پژوهشی
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              مختصات دقیق، زمین‌شناسی و منابع
            </div>
          </div>
          <div className="p-3.5 text-center sm:p-4">
            <div className="text-lg font-extrabold text-amber-700 tabular-nums">
              JSON / CSV
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              آماده استخراج برای پایان‌نامه و تحقیق
            </div>
          </div>
        </div>
      </section>

      {/* Toolbar: Mode Switch, Motion Toggle, Export, Search & Filters */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* View Mode Switch */}
          <div className="inline-flex w-full rounded-xl bg-slate-100 p-1 sm:w-auto">
            <button
              type="button"
              onClick={() => setViewMode('tourism')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition sm:flex-initial cursor-pointer ${
                viewMode === 'tourism'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              حالت گردشگری
            </button>
            <button
              type="button"
              onClick={() => setViewMode('research')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition sm:flex-initial cursor-pointer ${
                viewMode === 'research'
                  ? 'bg-white text-indigo-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" />
              حالت تحقیقاتی و پژوهشی
            </button>
          </div>

          {/* Media Mode & Research Export Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMotionEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                motionEnabled
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {motionEnabled ? (
                <>
                  <Film className="h-3.5 w-3.5" />
                  نمایش متحرک (گیف)
                </>
              ) : (
                <>
                  <ImageIcon className="h-3.5 w-3.5" />
                  عکس ثابت
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 cursor-pointer"
              title="دانلود مجموعه داده‌های فیلترشده در قالب JSON"
            >
              <FileJson className="h-3.5 w-3.5" />
              خروجی JSON
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
              title="دانلود جدول پژوهش در قالب CSV سازگار با اکسل"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
              خروجی CSV
            </button>
          </div>
        </div>

        {/* Search + Result Count */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در نام مکان، شهرستان، موضوع پژوهشی، زمین‌شناسی یا فرهنگ بومی..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100 sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                aria-label="پاک کردن جستجو"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              {toPersianDigits(filteredAttractions.length)} از{' '}
              {toPersianDigits(HORMOZGAN_TOURISM_ATTRACTIONS.length)} مکان
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                بازنشانی
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="ml-1 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <Layers className="h-3.5 w-3.5" />
            موضوع:
          </span>
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
              selectedCategory === 'all'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            همه موضوعات
          </button>
          {CATEGORY_ORDER.map((categoryKey) => {
            const meta = TOURISM_CATEGORY_META[categoryKey];
            const isSelected = selectedCategory === categoryKey;
            return (
              <button
                key={categoryKey}
                type="button"
                onClick={() => setSelectedCategory(categoryKey)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {meta.labelFa}
              </button>
            );
          })}
        </div>

        {/* Scrollable County Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="ml-1 shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <MapPin className="h-3.5 w-3.5" />
            شهرستان:
          </span>
          <button
            type="button"
            onClick={() => setSelectedCounty('all')}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
              selectedCounty === 'all'
                ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            همه ({toPersianDigits(HORMOZGAN_TOURISM_ATTRACTIONS.length)})
          </button>
          {HORMOZGAN_COUNTIES_LIST.map((county) => {
            const isSelected = selectedCounty === county;
            return (
              <button
                key={county}
                type="button"
                onClick={() => setSelectedCounty(county)}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {county}
              </button>
            );
          })}
        </div>
      </section>

      {/* Info Notice in Research Mode */}
      {viewMode === 'research' && (
        <div className="flex flex-col gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs text-indigo-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
            <p className="leading-relaxed">
              <strong className="font-bold">نمای تحقیقاتی و پژوهشی فعال است:</strong>{' '}
              کارت‌ها اکنون شامل مختصات جغرافیایی WGS84، دوره تاریخی یا سازند زمین‌شناسی، وضعیت حفاظتی و محورهای علمی پیشنهادی هستند. با دکمه{' '}
              <span className="font-bold">خروجی JSON / CSV</span> می‌توانید کل داده‌های فیلترشده را برای پژوهش و پایان‌نامه ذخیره کنید.
            </p>
          </div>
        </div>
      )}

      {/* Attractions Grid */}
      {filteredAttractions.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Compass className="mb-3 h-10 w-10 text-slate-300" />
          <h3 className="text-base font-bold text-slate-800">
            هیچ جاذبه‌ای با این فیلتر پیدا نشد
          </h3>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            عبارت جستجو را تغییر دهید یا فیلتر شهرستان و موضوع را بازنشانی کنید تا تمام شهرستان‌های استان هرمزگان نمایش داده شوند.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            نمایش همه جاذبه‌ها
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredAttractions.map((item, idx) => {
            const categoryMeta = TOURISM_CATEGORY_META[item.category];
            const delayClass = `hdp-delay-${(idx % 6) + 1}`;
            return (
              <article
                key={item.id}
                className={`hdp-card-lift hdp-card-reveal ${delayClass} group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:border-emerald-300`}
              >
                {/* Media Frame with Optional Ken Burns GIF-like Motion Loop */}
                <button
                  type="button"
                  onClick={() => setActiveAttractionId(item.id)}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900 text-right cursor-pointer"
                  aria-label={`باز کردن جزئیات ${item.nameFa}`}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.nameFa}
                    loading="lazy"
                    className={`h-full w-full object-cover transition-transform duration-700 ${
                      motionEnabled
                        ? MOTION_CLASS_MAP[item.motionVariant]
                        : 'group-hover:scale-105'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-slate-950/20" />

                  <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/65 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                      <MapPin className="h-3 w-3 text-emerald-300" />
                      {item.countyFa}
                    </span>
                    {motionEnabled && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-slate-950/60 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-200 backdrop-blur-sm">
                        <Film className="h-2.5 w-2.5" />
                        GIF متحرک
                      </span>
                    )}
                  </div>

                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${categoryMeta.badgeClass}`}
                    >
                      {categoryMeta.labelFa}
                    </span>
                    <span className="rounded-full bg-slate-950/65 px-2 py-0.5 text-[10px] font-medium text-slate-100 backdrop-blur-sm">
                      {item.bestSeasonFa}
                    </span>
                  </div>
                </button>

                {/* Card Body */}
                <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
                  <div className="space-y-1">
                    <h3
                      onClick={() => setActiveAttractionId(item.id)}
                      className="cursor-pointer text-sm font-extrabold leading-snug text-slate-900 transition group-hover:text-emerald-800 sm:text-[15px]"
                    >
                      {item.nameFa}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-500">
                      {item.subtitleFa}
                    </p>
                  </div>

                  {viewMode === 'tourism' ? (
                    <>
                      <p className="line-clamp-3 text-xs leading-relaxed text-slate-600">
                        {item.summaryFa}
                      </p>
                      <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                        {item.highlightsFa.slice(0, 2).map((highlight, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-1.5 text-[11px] text-slate-600"
                          >
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                            <span className="line-clamp-1">{highlight}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2.5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-[11px]">
                      <div className="flex items-center justify-between gap-2 border-b border-indigo-100 pb-2">
                        <span className="font-semibold text-indigo-900">مختصات WGS84</span>
                        <span className="font-mono text-[10px] font-bold text-indigo-800 tabular-nums" dir="ltr">
                          {item.lat.toFixed(4)}° N, {item.lon.toFixed(4)}° E
                        </span>
                      </div>
                      <div>
                        <div className="font-semibold text-indigo-900">دوره / سازند:</div>
                        <div className="mt-0.5 text-slate-700">{item.eraOrFormationFa}</div>
                      </div>
                      <div>
                        <div className="font-semibold text-indigo-900">وضعیت حفاظتی:</div>
                        <div className="mt-0.5 text-slate-700">
                          {item.conservationStatusFa}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {item.researchTopicsFa.slice(0, 2).map((topic, idx) => (
                          <span
                            key={idx}
                            className="rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-medium text-indigo-900"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Footer */}
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span
                      className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400 tabular-nums"
                      dir="ltr"
                    >
                      <Navigation className="h-3 w-3 text-slate-400" />
                      {item.lat.toFixed(3)}, {item.lon.toFixed(3)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveAttractionId(item.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
                    >
                      {viewMode === 'research' ? 'پرونده پژوهشی' : 'جزئیات و گالری'}
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </>
      )}

      <WestHeritageAndStaysPanel
        onOpenBusinessMap={onOpenBusinessMap}
        onNavigateGps={onNavigateGps}
      />

      {/* Detail Modal */}
      {activeAttraction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-xs sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="attraction-modal-title"
          onClick={() => setActiveAttractionId(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
          >
            {/* Sticky Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  {activeAttraction.countyFa}
                </span>
                <span className="truncate text-xs font-semibold text-slate-500">
                  {TOURISM_CATEGORY_META[activeAttraction.category].labelFa}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStepModal(-1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 cursor-pointer"
                  aria-label="جاذبه قبلی"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepModal(1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 cursor-pointer"
                  aria-label="جاذبه بعدی"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAttractionId(null)}
                  className="mr-1 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                  aria-label="بستن"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto">
              {/* Image / Animated Preview Frame */}
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-950">
                <img
                  key={`${activeAttraction.id}-${modalMotionEnabled ? 'm' : 's'}`}
                  src={activeAttraction.imageUrl}
                  alt={activeAttraction.nameFa}
                  className={`h-full w-full object-cover ${
                    modalMotionEnabled ? MOTION_CLASS_MAP[activeAttraction.motionVariant] : ''
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/15" />

                <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3">
                  <p className="max-w-xl rounded-xl bg-slate-950/55 px-3 py-1.5 text-xs text-slate-100 backdrop-blur-sm">
                    {activeAttraction.galleryCaptionFa}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setModalMotionEnabled((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-slate-950/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-slate-900 cursor-pointer"
                    >
                      {modalMotionEnabled ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          توقف حرکت
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          پخش متحرک (گیف)
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleNarrateAttraction(activeAttraction)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-500 cursor-pointer"
                    >
                      <Headphones className="h-3.5 w-3.5" />
                      راهنمای صوتی
                    </button>

                    {panoramaAttractionIds.has(activeAttraction.id) && (
                      <button
                        type="button"
                        onClick={() => handleOpen360ForAttraction(activeAttraction.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400 cursor-pointer"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        تور ۳۶۰°
                      </button>
                    )}

                    <a
                      href={activeAttraction.imageUrl}
                      download={`${activeAttraction.id}.jpg`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-900 transition hover:bg-emerald-50"
                    >
                      <Download className="h-3.5 w-3.5 text-emerald-700" />
                      دانلود عکس
                    </a>
                  </div>
                </div>
              </div>

              {/* Content Sections */}
              <div className="space-y-6 p-5 sm:p-7">
                <div className="space-y-2">
                  <h2
                    id="attraction-modal-title"
                    className="text-xl font-extrabold leading-snug text-slate-900 sm:text-2xl"
                  >
                    {activeAttraction.nameFa}
                  </h2>
                  <p className="text-sm font-medium text-emerald-800">
                    {activeAttraction.subtitleFa}
                  </p>
                  <p className="pt-1 text-sm leading-relaxed text-slate-700">
                    {activeAttraction.summaryFa}
                  </p>
                </div>

                {/* Quick Metadata Grid */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                      <Calendar className="h-3.5 w-3.5 text-sky-600" />
                      بهترین فصل بازدید
                    </div>
                    <div className="mt-1 text-xs font-bold text-slate-900">
                      {activeAttraction.bestSeasonFa}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                      <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                      وضعیت حفاظتی
                    </div>
                    <div className="mt-1 text-xs font-bold text-slate-900">
                      {activeAttraction.conservationStatusFa}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                        <Navigation className="h-3.5 w-3.5 text-emerald-600" />
                        مختصات جغرافیایی
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCoords(activeAttraction)}
                        className="inline-flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:text-emerald-700 cursor-pointer"
                      >
                        {copiedCoords ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            کپی شد
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            کپی
                          </>
                        )}
                      </button>
                    </div>
                    <div
                      className="mt-1 font-mono text-xs font-bold text-slate-900 tabular-nums"
                      dir="ltr"
                    >
                      {activeAttraction.lat.toFixed(4)}° N,{' '}
                      {activeAttraction.lon.toFixed(4)}° E
                    </div>
                  </div>
                </div>

                {/* Highlights & Cultural Notes */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-emerald-950">
                      <Sparkles className="h-4 w-4 text-emerald-600" />
                      جاذبه‌ها و نکات شاخص
                    </h3>
                    <ul className="space-y-2">
                      {activeAttraction.highlightsFa.map((h, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
                    <div>
                      <h3 className="text-sm font-bold text-amber-950">
                        فرهنگ و میراث بومی
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700">
                        {activeAttraction.culturalNotesFa}
                      </p>
                    </div>
                    <div className="border-t border-amber-200/60 pt-2.5">
                      <h4 className="text-xs font-bold text-amber-950">راهنمای دسترسی</h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700">
                        {activeAttraction.accessNoteFa}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Highlighted Research Profile */}
                <div className="space-y-3.5 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 to-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-extrabold text-indigo-950">
                      <GraduationCap className="h-4 w-4 text-indigo-700" />
                      پروفایل تحقیقاتی و پژوهشی
                    </h3>
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">
                      {activeAttraction.eraOrFormationFa}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-800 sm:text-sm">
                    {activeAttraction.researchValueFa}
                  </p>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-indigo-900">
                      محورهای پیشنهادی پژوهش و پایان‌نامه:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeAttraction.researchTopicsFa.map((topic, idx) => (
                        <span
                          key={idx}
                          className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-900"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-indigo-100 pt-3 text-[11px] text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                      <span>
                        <strong className="font-bold text-slate-800">منبع مرجع:</strong>{' '}
                        {activeAttraction.referenceFa}
                      </span>
                    </div>
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${activeAttraction.lat}&mlon=${activeAttraction.lon}#map=12/${activeAttraction.lat}/${activeAttraction.lon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline"
                    >
                      مشاهده روی نقشه
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
