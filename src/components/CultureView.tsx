/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  Gem,
  Image as ImageIcon,
  Layers,
  MapPin,
  Palette,
  Pause,
  Play,
  Search,
  Shirt,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  ATTIRE_GROUP_HIGHLIGHTS,
  EVENT_TYPE_META,
  HORMOZGAN_ATTIRE,
  HORMOZGAN_RITUALS,
  PERSIAN_MONTHS,
  type AttireColorSwatch,
  type AttireGarment,
  type AttireGroup,
  type AttireItem,
  type CalendarEventItem,
  type MotionVariant,
} from '../data/hormozganCulture';
import {
  BANDARI_CATEGORIES,
  BANDARI_DIALECTS,
  BANDARI_LEXICON_STATS,
  buildBandariJsonlDataset,
  searchBandariLexicon,
} from '../data/bandariLexicon';
import { CultureCalendar } from './CultureCalendar';

type CultureTab = 'attire' | 'rituals' | 'calendar' | 'glossary';
type AttireFilter = 'all' | AttireGroup;

interface AttireModalDetails {
  group: AttireGroup;
  garmentsFa: AttireGarment[];
  colorPalette: AttireColorSwatch[];
  craftTagsFa: string[];
  climateNoteFa: string;
  ornamentsFa?: string;
}

interface ModalContent {
  titleFa: string;
  subtitleFa: string;
  badgeFa: string;
  regionFa: string;
  imageUrl: string;
  motionVariant: MotionVariant;
  descriptionFa: string;
  detailsFa: string[];
  extraMeta?: { label: string; value: string }[];
  attireDetails?: AttireModalDetails;
  filename: string;
}

const MOTION_CLASS_MAP: Record<MotionVariant, string> = {
  a: 'animate-ken-burns-a',
  b: 'animate-ken-burns-b',
  c: 'animate-ken-burns-c',
};

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

function buildAttireModal(item: AttireItem): ModalContent {
  return {
    titleFa: item.titleFa,
    subtitleFa: item.subtitleFa,
    badgeFa: item.categoryFa,
    regionFa: item.regionFa,
    imageUrl: item.imageUrl,
    motionVariant: item.motionVariant,
    descriptionFa: item.descriptionFa,
    detailsFa: item.detailsFa,
    extraMeta: [
      { label: 'پارچه و هنر دوخت', value: item.fabricsFa },
      { label: 'مناسبت استفاده', value: item.occasionsFa },
    ],
    attireDetails: {
      group: item.group,
      garmentsFa: item.garmentsFa,
      colorPalette: item.colorPalette,
      craftTagsFa: item.craftTagsFa,
      climateNoteFa: item.climateNoteFa,
      ornamentsFa: item.ornamentsFa,
    },
    filename: `${item.id}.jpg`,
  };
}

function toPersianDigits(value: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

export function CultureView() {
  const [activeTab, setActiveTab] = useState<CultureTab>('attire');
  const [attireFilter, setAttireFilter] = useState<AttireFilter>('all');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroAutoPlay, setHeroAutoPlay] = useState(true);
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [glossaryCategory, setGlossaryCategory] = useState('all');
  const [glossaryDialect, setGlossaryDialect] = useState('all');
  const [glossaryVisibleCount, setGlossaryVisibleCount] = useState(36);
  const [modalItem, setModalItem] = useState<ModalContent | null>(null);
  const [modalMotionEnabled, setModalMotionEnabled] = useState(true);
  const [activeGarmentByCard, setActiveGarmentByCard] = useState<Record<string, number>>({});
  const [activeSwatchByCard, setActiveSwatchByCard] = useState<Record<string, number>>({});
  const [modalActiveGarment, setModalActiveGarment] = useState<number>(0);
  const [modalActiveSwatch, setModalActiveSwatch] = useState<number>(0);

  const heroSlides = useMemo<ModalContent[]>(() => {
    const items: ModalContent[] = [
      {
        ...buildAttireModal(HORMOZGAN_ATTIRE[0]),
        badgeFa: 'پوشش بانوان هرمزگان',
      },
      {
        ...buildAttireModal(HORMOZGAN_ATTIRE[3]),
        badgeFa: 'پوشش آقایان هرمزگان',
      },
      {
        titleFa: HORMOZGAN_RITUALS[0].titleFa,
        subtitleFa: HORMOZGAN_RITUALS[0].subtitleFa,
        badgeFa: '۳۱ تیرماه — آیین بومی',
        regionFa: HORMOZGAN_RITUALS[0].regionFa,
        imageUrl: HORMOZGAN_RITUALS[0].imageUrl,
        motionVariant: HORMOZGAN_RITUALS[0].motionVariant,
        descriptionFa: HORMOZGAN_RITUALS[0].descriptionFa,
        detailsFa: HORMOZGAN_RITUALS[0].detailsFa,
        extraMeta: [
          { label: 'زمان برگزاری', value: HORMOZGAN_RITUALS[0].seasonOrDateFa },
          { label: 'وضعیت ثبت', value: HORMOZGAN_RITUALS[0].heritageStatusFa },
        ],
        filename: `${HORMOZGAN_RITUALS[0].id}.jpg`,
      },
      {
        titleFa: HORMOZGAN_RITUALS[1].titleFa,
        subtitleFa: HORMOZGAN_RITUALS[1].subtitleFa,
        badgeFa: 'موسیقی و آیین شبانه',
        regionFa: HORMOZGAN_RITUALS[1].regionFa,
        imageUrl: HORMOZGAN_RITUALS[1].imageUrl,
        motionVariant: HORMOZGAN_RITUALS[1].motionVariant,
        descriptionFa: HORMOZGAN_RITUALS[1].descriptionFa,
        detailsFa: HORMOZGAN_RITUALS[1].detailsFa,
        extraMeta: [
          { label: 'فصل اجرا', value: HORMOZGAN_RITUALS[1].seasonOrDateFa },
          { label: 'وضعیت میراث', value: HORMOZGAN_RITUALS[1].heritageStatusFa },
        ],
        filename: `${HORMOZGAN_RITUALS[1].id}.jpg`,
      },
      {
        titleFa: HORMOZGAN_RITUALS[2].titleFa,
        subtitleFa: HORMOZGAN_RITUALS[2].subtitleFa,
        badgeFa: 'آیین‌های مناسبتی',
        regionFa: HORMOZGAN_RITUALS[2].regionFa,
        imageUrl: HORMOZGAN_RITUALS[2].imageUrl,
        motionVariant: HORMOZGAN_RITUALS[2].motionVariant,
        descriptionFa: HORMOZGAN_RITUALS[2].descriptionFa,
        detailsFa: HORMOZGAN_RITUALS[2].detailsFa,
        extraMeta: [
          { label: 'زمان رایج', value: HORMOZGAN_RITUALS[2].seasonOrDateFa },
          { label: 'وضعیت فرهنگی', value: HORMOZGAN_RITUALS[2].heritageStatusFa },
        ],
        filename: `${HORMOZGAN_RITUALS[2].id}.jpg`,
      },
    ];
    return items;
  }, []);

  const currentHero = heroSlides[heroIndex % heroSlides.length];

  const filteredAttire = useMemo(() => {
    if (attireFilter === 'all') return HORMOZGAN_ATTIRE;
    return HORMOZGAN_ATTIRE.filter((item) => item.group === attireFilter);
  }, [attireFilter]);

  const filteredGlossary = useMemo(
    () =>
      searchBandariLexicon({
        query: glossaryQuery,
        category: glossaryCategory,
        dialect: glossaryDialect,
        limit: BANDARI_LEXICON_STATS.uniqueEntriesCount,
      }),
    [glossaryQuery, glossaryCategory, glossaryDialect]
  );

  const visibleGlossary = useMemo(
    () => filteredGlossary.slice(0, glossaryVisibleCount),
    [filteredGlossary, glossaryVisibleCount]
  );

  const handleDownloadJsonl = () => {
    const jsonl = buildBandariJsonlDataset();
    const blob = new Blob([jsonl], { type: 'application/x-ndjson;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bandari-dialect-training.jsonl';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (!heroAutoPlay || modalItem) return;
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [heroAutoPlay, modalItem, heroSlides.length]);

  useEffect(() => {
    if (!modalItem) return;
    setModalMotionEnabled(motionEnabled);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setModalItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalItem, motionEnabled]);

  const openCalendarEventModal = (evt: CalendarEventItem) => {
    const monthName = PERSIAN_MONTHS.find((m) => m.id === evt.month)?.nameFa ?? '';
    setModalItem({
      titleFa: evt.titleFa,
      subtitleFa: `${toPersianDigits(evt.day)} ${monthName} — ${EVENT_TYPE_META[evt.type].labelFa}`,
      badgeFa: `${toPersianDigits(evt.day)} ${monthName}`,
      regionFa: evt.locationFa,
      imageUrl: evt.imageUrl,
      motionVariant: evt.motionVariant,
      descriptionFa: evt.summaryFa,
      detailsFa: [evt.customsFa, ...(evt.officialNoteFa ? [evt.officialNoteFa] : [])],
      extraMeta: [
        { label: 'تاریخ شمسی در هرمزگان', value: `${toPersianDigits(evt.day)} ${monthName}` },
        { label: 'نوع رویداد', value: EVENT_TYPE_META[evt.type].labelFa },
      ],
      filename: `${evt.id}.jpg`,
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6 pb-24" dir="rtl">
        {/* Animated Cultural Hero Slideshow Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-950 shadow-sm">
          <div className="relative aspect-[16/10] w-full overflow-hidden sm:aspect-[16/7] lg:aspect-[21/8]">
            <AnimatePresence mode="sync">
              <motion.img
                key={currentHero.filename}
                src={currentHero.imageUrl}
                alt={currentHero.titleFa}
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: SMOOTH_EASE }}
                className={`absolute inset-0 h-full w-full object-cover ${
                  motionEnabled && heroAutoPlay ? MOTION_CLASS_MAP[currentHero.motionVariant] : ''
                }`}
              />
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/42 to-slate-950/18" />

            {/* Top Bar */}
            <div className="absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-2 p-4 sm:p-6">
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: SMOOTH_EASE }}
                className="inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-slate-950/55 px-3 py-1.5 text-xs font-bold text-amber-200 backdrop-blur-md"
              >
                <Sparkles className="h-3.5 w-3.5" />
                فرهنگ، تاریخ، پوشش و تقویم آیین‌های هرمزگان
              </motion.div>

              <div className="flex items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setMotionEnabled((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition cursor-pointer ${
                    motionEnabled
                      ? 'border-emerald-300/40 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/70'
                      : 'border-white/25 bg-slate-950/55 text-slate-200 hover:bg-slate-900/70'
                  }`}
                >
                  {motionEnabled ? (
                    <>
                      <Film className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">متحرک‌سازی فعال</span>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">عکس ثابت</span>
                    </>
                  )}
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setHeroAutoPlay((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-slate-900/80 cursor-pointer"
                  aria-label={heroAutoPlay ? 'توقف اسلایدر' : 'پخش اسلایدر'}
                >
                  {heroAutoPlay ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                </motion.button>
              </div>
            </div>

            {/* Bottom Content */}
            <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-7">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`hero-copy-${heroIndex}`}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.4, ease: SMOOTH_EASE }}
                    className="max-w-3xl space-y-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950 shadow-sm">
                        {currentHero.badgeFa}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-slate-950/45 px-2.5 py-0.5 text-[11px] text-slate-100 backdrop-blur-sm">
                        <MapPin className="h-3 w-3 text-amber-300" />
                        {currentHero.regionFa}
                      </span>
                    </div>

                    <h2 className="text-xl font-extrabold leading-snug text-white sm:text-2xl lg:text-3xl">
                      {currentHero.titleFa}
                    </h2>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-200 sm:text-sm">
                      {currentHero.subtitleFa}
                    </p>

                    <div className="pt-1">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setModalItem(currentHero)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-amber-50 cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5 text-amber-700" />
                        مطالعه جزئیات و تصویر کامل
                      </motion.button>
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className="flex items-center justify-between gap-3 md:flex-col md:items-end">
                  <div className="flex items-center gap-1.5">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() =>
                        setHeroIndex((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-md transition hover:bg-white hover:text-slate-900 cursor-pointer"
                      aria-label="اسلاید قبلی"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => setHeroIndex((prev) => (prev + 1) % heroSlides.length)}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-md transition hover:bg-white hover:text-slate-900 cursor-pointer"
                      aria-label="اسلاید بعدی"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </motion.button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {heroSlides.map((slide, idx) => (
                      <button
                        key={slide.titleFa}
                        type="button"
                        onClick={() => setHeroIndex(idx)}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                          idx === heroIndex
                            ? 'w-7 bg-amber-400 shadow-xs'
                            : 'w-1.5 bg-white/45 hover:bg-white/80'
                        }`}
                        aria-label={`نمایش ${slide.titleFa}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Subtle Auto-Advance Progress Line */}
            {heroAutoPlay && !modalItem && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-white/10">
                <div
                  key={`${heroIndex}-${heroAutoPlay}`}
                  className="animate-hero-progress h-full w-full bg-gradient-to-l from-amber-400 via-amber-300 to-rose-400"
                />
              </div>
            )}
          </div>
        </section>

        {/* Main Experience Tabs */}
        <nav className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:px-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'attire', label: 'پوشش خانم‌ها و آقایان', icon: Shirt },
                { id: 'rituals', label: 'آیین‌های مناسبتی و رسمی', icon: Sparkles },
                { id: 'calendar', label: 'تقویم رویدادهای هرمزگان', icon: CalendarDays },
                {
                  id: 'glossary',
                  label: `واژه‌نامه بندری (${toPersianDigits(BANDARI_LEXICON_STATS.uniqueEntriesCount)})`,
                  icon: BookOpen,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                    isActive ? 'text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="culture-tab-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-amber-600 shadow-xs"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200 transition hover:bg-amber-100 lg:inline-flex cursor-pointer"
          >
            <CalendarDays className="h-3.5 w-3.5 text-amber-600" />
            {toPersianDigits(14)} رویداد ثبت‌شده در تقویم
          </button>
        </nav>

        <AnimatePresence mode="wait">
          {/* Tab 1: Traditional Attire for Women & Men */}
          {activeTab === 'attire' && (
            <motion.section
              key="tab-attire"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: SMOOTH_EASE }}
              className="space-y-5"
            >
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <Users className="h-4 w-4 text-amber-600" />
                  فرهنگ پوشش سنتی و رسمی بانوان و آقایان هرمزگان
                </div>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'همه پوشش‌ها' },
                      { id: 'women', label: 'پوشش خانم‌ها' },
                      { id: 'men', label: 'پوشش آقایان' },
                    ] as { id: AttireFilter; label: string }[]
                  ).map((opt) => {
                    const isSelected = attireFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAttireFilter(opt.id)}
                        className={`relative rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-slate-900 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="attire-filter-pill"
                            transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                            className="absolute inset-0 rounded-[11px] bg-slate-900 shadow-xs"
                          />
                        )}
                        <span className="relative z-10">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Women vs Men Quick Anatomy Spotlight Strip */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {ATTIRE_GROUP_HIGHLIGHTS.map((highlight, idx) => {
                  const isWomen = highlight.group === 'women';
                  const isFocused = attireFilter === highlight.group;
                  return (
                    <motion.button
                      key={highlight.group}
                      type="button"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: idx * 0.08, ease: SMOOTH_EASE }}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() =>
                        setAttireFilter((prev) =>
                          prev === highlight.group ? 'all' : highlight.group
                        )
                      }
                      className={`group flex flex-col gap-3 rounded-2xl border p-4 text-right transition-all cursor-pointer sm:p-5 ${
                        isWomen
                          ? isFocused
                            ? 'border-rose-400 bg-gradient-to-l from-rose-50 via-white to-amber-50/50 ring-2 ring-rose-200 shadow-sm'
                            : 'border-rose-200/80 bg-gradient-to-l from-rose-50/70 via-white to-white hover:border-rose-300 shadow-xs'
                          : isFocused
                            ? 'border-sky-400 bg-gradient-to-l from-sky-50 via-white to-slate-50 ring-2 ring-sky-200 shadow-sm'
                            : 'border-sky-200/80 bg-gradient-to-l from-sky-50/70 via-white to-white hover:border-sky-300 shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${
                                isWomen
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-sky-100 text-sky-700'
                              }`}
                            >
                              <Shirt className="h-4 w-4" />
                            </span>
                            <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
                              {highlight.titleFa}
                            </h3>
                          </div>
                          <p className="text-xs text-slate-600">{highlight.subtitleFa}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            isFocused
                              ? isWomen
                                ? 'bg-rose-600 text-white'
                                : 'bg-sky-600 text-white'
                              : 'bg-white text-slate-600 ring-1 ring-slate-200'
                          }`}
                        >
                          {isFocused ? 'فیلتر فعال' : 'نمایش فقط این دسته'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {highlight.signaturePiecesFa.map((piece) => (
                          <span
                            key={piece}
                            className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                              isWomen
                                ? 'border-rose-200/80 bg-white text-rose-900'
                                : 'border-sky-200/80 bg-white text-sky-900'
                            }`}
                          >
                            {piece}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                        <div className="flex flex-wrap items-center gap-1.5 text-slate-600">
                          <span className="font-bold text-slate-800">هنرهای شاخص:</span>
                          {highlight.craftsFa.join(' • ')}
                        </div>
                        <div className="flex items-center gap-1" title="پالت رنگ اصیل">
                          {highlight.palette.map((sw) => (
                            <span
                              key={sw.nameFa}
                              title={sw.nameFa}
                              className="h-4 w-4 rounded-full border border-slate-300 shadow-2xs"
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Attire Cards Grid with Detailed Anatomy */}
              <motion.div
                layout
                className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
              >
                <AnimatePresence mode="popLayout">
                  {filteredAttire.map((item, idx) => {
                    const isWomen = item.group === 'women';
                    const activeGarmentIdx = activeGarmentByCard[item.id] ?? 0;
                    const activeGarment = item.garmentsFa[activeGarmentIdx] ?? item.garmentsFa[0];
                    const activeSwatchIdx = activeSwatchByCard[item.id] ?? 0;
                    const activeSwatch = item.colorPalette[activeSwatchIdx] ?? item.colorPalette[0];

                    return (
                      <motion.article
                        layout
                        key={item.id}
                        initial={{ opacity: 0, y: 18, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{
                          layout: { type: 'spring', stiffness: 320, damping: 30 },
                          duration: 0.38,
                          delay: idx * 0.055,
                          ease: SMOOTH_EASE,
                        }}
                        whileHover={{ y: -5 }}
                        className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition-shadow duration-300 hover:shadow-xl ${
                          isWomen
                            ? 'border-slate-200 hover:border-rose-300'
                            : 'border-slate-200 hover:border-sky-300'
                        }`}
                      >
                        {/* Interactive Pigment Accent Top Bar */}
                        <motion.div
                          className="h-1.5 w-full shrink-0"
                          animate={{ backgroundColor: activeSwatch.hex }}
                          transition={{ duration: 0.4, ease: SMOOTH_EASE }}
                        />

                        <button
                          type="button"
                          onClick={() => {
                            setModalActiveGarment(activeGarmentIdx);
                            setModalActiveSwatch(activeSwatchIdx);
                            setModalItem(buildAttireModal(item));
                          }}
                          className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950 text-right cursor-pointer"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.titleFa}
                            loading="lazy"
                            className={`h-full w-full object-cover transition-transform duration-700 ${
                              motionEnabled
                                ? MOTION_CLASS_MAP[item.motionVariant]
                                : 'group-hover:scale-105'
                            }`}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/82 via-transparent to-slate-950/20" />
                          <div className="pointer-events-none absolute inset-0 overflow-hidden">
                            <div className="group-hover-sheen absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-[250%]" />
                          </div>
                          <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold shadow-sm ${
                                isWomen ? 'bg-rose-500 text-white' : 'bg-sky-500 text-white'
                              }`}
                            >
                              {item.categoryFa}
                            </span>
                            {motionEnabled && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/60 px-2 py-0.5 text-[10px] font-semibold text-amber-200 backdrop-blur-sm">
                                <Film className="h-2.5 w-2.5 animate-dot-glow" />
                                متحرک
                              </span>
                            )}
                          </div>
                          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/65 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                              <MapPin className="h-2.5 w-2.5 text-amber-300" />
                              {item.regionFa}
                            </span>
                          </div>
                        </button>

                        <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
                          <div>
                            <h3 className="text-sm font-extrabold leading-snug text-slate-900 sm:text-[15px]">
                              {item.titleFa}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                              {item.descriptionFa}
                            </p>
                          </div>

                          {/* Interactive Authentic Color Palette Explorer */}
                          <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/85 px-3 py-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-slate-700">
                                <Palette className="h-3 w-3 text-amber-600" />
                                پالت رنگ اصیل
                              </span>
                              <AnimatePresence mode="wait">
                                <motion.span
                                  key={activeSwatch.nameFa}
                                  initial={{ opacity: 0, y: -4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: 4 }}
                                  transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                                  className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-800 ring-1 ring-slate-200/80"
                                >
                                  <span
                                    className="h-2 w-2 rounded-full border border-slate-300"
                                    style={{ backgroundColor: activeSwatch.hex }}
                                  />
                                  {activeSwatch.nameFa}
                                </motion.span>
                              </AnimatePresence>
                            </div>
                            <div className="flex items-center gap-2">
                              {item.colorPalette.map((swatch, sIdx) => {
                                const isActiveSwatch = sIdx === activeSwatchIdx;
                                return (
                                  <motion.button
                                    key={swatch.nameFa}
                                    type="button"
                                    whileHover={{ scale: 1.22 }}
                                    whileTap={{ scale: 0.9 }}
                                    onMouseEnter={() =>
                                      setActiveSwatchByCard((prev) => ({ ...prev, [item.id]: sIdx }))
                                    }
                                    onClick={() =>
                                      setActiveSwatchByCard((prev) => ({ ...prev, [item.id]: sIdx }))
                                    }
                                    title={swatch.nameFa}
                                    aria-label={`انتخاب رنگ ${swatch.nameFa}`}
                                    className="relative flex h-6 w-6 items-center justify-center rounded-full cursor-pointer"
                                  >
                                    {isActiveSwatch && (
                                      <motion.span
                                        layoutId={`swatch-ring-${item.id}`}
                                        transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                                        className="absolute inset-0 rounded-full ring-2 ring-slate-900/75 ring-offset-1"
                                      />
                                    )}
                                    <span
                                      className="h-4 w-4 rounded-full border border-slate-300/90 shadow-2xs"
                                      style={{ backgroundColor: swatch.hex }}
                                    />
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Interactive Garment Anatomy Selector */}
                          <div className="space-y-2 rounded-xl border border-amber-100 bg-amber-50/45 p-3">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-amber-950">
                              <span className="inline-flex items-center gap-1.5">
                                <Layers className="h-3.5 w-3.5 text-amber-700" />
                                اجزای اصلی پوشش:
                              </span>
                              <span className="text-[10px] font-semibold text-amber-800/80">
                                لمس کنید
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {item.garmentsFa.map((g, gIdx) => {
                                const isActiveGarment = gIdx === activeGarmentIdx;
                                return (
                                  <button
                                    key={g.name}
                                    type="button"
                                    onClick={() =>
                                      setActiveGarmentByCard((prev) => ({
                                        ...prev,
                                        [item.id]: gIdx,
                                      }))
                                    }
                                    className={`relative rounded-lg px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                                      isActiveGarment
                                        ? isWomen
                                          ? 'text-white'
                                          : 'text-white'
                                        : 'bg-white/90 text-slate-700 ring-1 ring-amber-200/70 hover:bg-white'
                                    }`}
                                  >
                                    {isActiveGarment && (
                                      <motion.span
                                        layoutId={`garment-pill-${item.id}`}
                                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                        className={`absolute inset-0 rounded-lg shadow-2xs ${
                                          isWomen ? 'bg-rose-600' : 'bg-sky-600'
                                        }`}
                                      />
                                    )}
                                    <span className="relative z-10">{g.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                            <AnimatePresence mode="wait">
                              <motion.div
                                key={activeGarment.name}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                                className="rounded-lg border border-white bg-white/85 px-2.5 py-2 text-[11px] leading-relaxed text-slate-700 shadow-2xs"
                              >
                                <strong className="text-slate-900">{activeGarment.name}:</strong>{' '}
                                {activeGarment.role}
                              </motion.div>
                            </AnimatePresence>
                          </div>

                          {/* Craft Tags */}
                          <div className="flex flex-wrap gap-1.5">
                            {item.craftTagsFa.map((tag) => (
                              <span
                                key={tag}
                                className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold ${
                                  isWomen
                                    ? 'border-rose-200 bg-rose-50/80 text-rose-900'
                                    : 'border-sky-200 bg-sky-50/80 text-sky-900'
                                }`}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>

                          {/* Climate Note & Details Trigger */}
                          <div className="mt-auto space-y-2.5 border-t border-slate-100 pt-3">
                            <div className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-600">
                              <Sun className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                              <span>{item.climateNoteFa}</span>
                            </div>

                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.97 }}
                              onClick={() => setModalItem(buildAttireModal(item))}
                              className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors cursor-pointer ${
                                isWomen
                                  ? 'bg-rose-50 text-rose-800 hover:bg-rose-600 hover:text-white'
                                  : 'bg-sky-50 text-sky-800 hover:bg-sky-600 hover:text-white'
                              }`}
                            >
                              مشاهده جزئیات کامل و دوخت‌ها
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </motion.button>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
            </motion.section>
          )}

          {/* Tab 2: Ceremonial & Official Rituals */}
          {activeTab === 'rituals' && (
            <motion.section
              key="tab-rituals"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: SMOOTH_EASE }}
              className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
            >
              {HORMOZGAN_RITUALS.map((ritual, idx) => (
                <motion.article
                  key={ritual.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, delay: idx * 0.05, ease: SMOOTH_EASE }}
                  whileHover={{ y: -4 }}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow duration-300 hover:border-amber-300 hover:shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setModalItem({
                        titleFa: ritual.titleFa,
                        subtitleFa: ritual.subtitleFa,
                        badgeFa: ritual.categoryFa,
                        regionFa: ritual.regionFa,
                        imageUrl: ritual.imageUrl,
                        motionVariant: ritual.motionVariant,
                        descriptionFa: ritual.descriptionFa,
                        detailsFa: ritual.detailsFa,
                        extraMeta: [
                          { label: 'زمان برگزاری', value: ritual.seasonOrDateFa },
                          { label: 'وضعیت میراث', value: ritual.heritageStatusFa },
                        ],
                        filename: `${ritual.id}.jpg`,
                      })
                    }
                    className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950 text-right cursor-pointer"
                  >
                    <img
                      src={ritual.imageUrl}
                      alt={ritual.titleFa}
                      loading="lazy"
                      className={`h-full w-full object-cover transition-transform duration-700 ${
                        motionEnabled
                          ? MOTION_CLASS_MAP[ritual.motionVariant]
                          : 'group-hover:scale-105'
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/20" />
                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                      <div className="group-hover-sheen absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-[250%]" />
                    </div>
                    <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                        {ritual.categoryFa}
                      </span>
                      {motionEnabled && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 backdrop-blur-sm">
                          <Film className="h-2.5 w-2.5" />
                          متحرک
                        </span>
                      )}
                    </div>
                    <div className="absolute inset-x-3 bottom-3">
                      <span className="rounded-full bg-slate-950/65 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200 backdrop-blur-sm">
                        {ritual.seasonOrDateFa}
                      </span>
                    </div>
                  </button>

                  <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
                    <h3 className="text-sm font-extrabold leading-snug text-slate-900 sm:text-[15px]">
                      {ritual.titleFa}
                    </h3>
                    <p className="line-clamp-3 text-xs leading-relaxed text-slate-600">
                      {ritual.descriptionFa}
                    </p>
                    <div className="mt-auto flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                      {ritual.symbolsFa.map((sym) => (
                        <span
                          key={sym}
                          className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900"
                        >
                          {sym}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.article>
              ))}
            </motion.section>
          )}

          {/* Tab 3: Interactive Solar Hijri Event Calendar */}
          {activeTab === 'calendar' && (
            <CultureCalendar
              key="tab-calendar"
              motionEnabled={motionEnabled}
              onSelectEventModal={openCalendarEventModal}
            />
          )}

          {/* Tab 4: Extracted Bandari Dialect Dictionary (سیرگپ.pdf) */}
          {activeTab === 'glossary' && (
            <motion.section
              key="tab-glossary"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: SMOOTH_EASE }}
              className="space-y-4"
            >
          {/* Lexicon Stats & Export Header */}
          <div className="rounded-2xl border border-amber-200 bg-gradient-to-l from-amber-50 via-white to-white p-4 shadow-xs sm:p-5 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">
                    واژه‌نامه گویش بندری و هرمزگان (منبع: {BANDARI_LEXICON_STATS.sourceFile})
                  </h3>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-200">
                    متصل به مدل زبان و گویش بندرعباس
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  استخراج‌شده از {toPersianDigits(BANDARI_LEXICON_STATS.sourcePages)} صفحه PDF شامل{' '}
                  <strong>{toPersianDigits(BANDARI_LEXICON_STATS.rawEntriesCount)}</strong> مدخل خام (
                  {toPersianDigits(BANDARI_LEXICON_STATS.duplicatesRemoved)} مدخل تکراری حذف شد) و{' '}
                  <strong>{toPersianDigits(BANDARI_LEXICON_STATS.uniqueEntriesCount)}</strong> واژه یکتای اصیل در{' '}
                  <strong>{toPersianDigits(BANDARI_LEXICON_STATS.categoriesCount)}</strong> دسته.
                  این فایل فقط شامل واژه‌نامه است و بخش جداگانه‌ای برای ضرب‌المثل، شعر، خواننده یا نویسنده در آن ثبت نشده است.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={BANDARI_LEXICON_STATS.sourcePath}
                  download={BANDARI_LEXICON_STATS.sourceFile}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
                >
                  <BookOpen className="h-3.5 w-3.5 text-amber-700" />
                  دریافت فایل PDF منبع
                </a>
                <button
                  type="button"
                  onClick={handleDownloadJsonl}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-amber-300" />
                  دانلود دیتاست آموزشی JSONL ({toPersianDigits(BANDARI_LEXICON_STATS.uniqueEntriesCount * 2)})
                </button>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[11px] font-semibold text-slate-500">واژه یکتا</div>
                <div className="mt-0.5 text-lg font-extrabold text-slate-900">
                  {toPersianDigits(BANDARI_LEXICON_STATS.uniqueEntriesCount)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[11px] font-semibold text-slate-500">دسته‌بندی موضوعی</div>
                <div className="mt-0.5 text-lg font-extrabold text-amber-700">
                  {toPersianDigits(BANDARI_LEXICON_STATS.categoriesCount)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[11px] font-semibold text-slate-500">گویش‌های پوشش‌داده‌شده</div>
                <div className="mt-0.5 text-sm font-extrabold text-slate-900 leading-tight">
                  {BANDARI_DIALECTS.map((d) => `${d.dialect} (${toPersianDigits(d.count)})`).join(' • ')}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[11px] font-semibold text-slate-500">تکراری حذف‌شده</div>
                <div className="mt-0.5 text-lg font-extrabold text-slate-700">
                  {toPersianDigits(BANDARI_LEXICON_STATS.duplicatesRemoved)}
                </div>
              </div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-6">
                <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={glossaryQuery}
                  onChange={(e) => {
                    setGlossaryQuery(e.target.value);
                    setGlossaryVisibleCount(36);
                  }}
                  placeholder="جستجو بر اساس واژه بندری، تلفظ لاتین یا معنی فارسی (مثل: دورونی، لنج، سوراغ، Kanjel)..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-4 text-xs text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-100 sm:text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  value={glossaryCategory}
                  onChange={(e) => {
                    setGlossaryCategory(e.target.value);
                    setGlossaryVisibleCount(36);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 focus:border-amber-400 focus:bg-white focus:outline-none sm:text-sm"
                  aria-label="فیلتر دسته‌بندی"
                >
                  <option value="all">
                    همه دسته‌ها ({toPersianDigits(BANDARI_LEXICON_STATS.uniqueEntriesCount)})
                  </option>
                  {BANDARI_CATEGORIES.map((c) => (
                    <option key={c.category} value={c.category}>
                      {c.category} ({toPersianDigits(c.count)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  value={glossaryDialect}
                  onChange={(e) => {
                    setGlossaryDialect(e.target.value);
                    setGlossaryVisibleCount(36);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 focus:border-amber-400 focus:bg-white focus:outline-none sm:text-sm"
                  aria-label="فیلتر گویش"
                >
                  <option value="all">همه گویش‌ها</option>
                  {BANDARI_DIALECTS.map((d) => (
                    <option key={d.dialectCode} value={d.dialectCode}>
                      {d.dialect} ({toPersianDigits(d.count)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Category Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setGlossaryCategory('all');
                  setGlossaryVisibleCount(36);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                  glossaryCategory === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                همه
              </button>
              {BANDARI_CATEGORIES.slice(0, 8).map((c) => (
                <button
                  key={c.category}
                  type="button"
                  onClick={() => {
                    setGlossaryCategory(c.category);
                    setGlossaryVisibleCount(36);
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                    glossaryCategory === c.category
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amber-900'
                  }`}
                >
                  {c.category} ({toPersianDigits(c.count)})
                </button>
              ))}
              <span className="mr-auto text-[11px] font-semibold text-slate-500">
                نمایش {toPersianDigits(visibleGlossary.length)} از {toPersianDigits(filteredGlossary.length)} نتیجه
              </span>
            </div>
          </div>

          {filteredGlossary.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              واژه‌ای مطابق جستجوی شما پیدا نشد. عبارت یا فیلترها را تغییر دهید.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleGlossary.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-amber-300 hover:shadow-sm space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-base font-extrabold text-slate-900">
                          {entry.word}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400" dir="ltr">
                          [{entry.pronunciation}]
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-900 ring-1 ring-amber-200">
                        {entry.category}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-teal-800">
                      معنی: {entry.shortMeaning}
                    </div>

                    {entry.description && (
                      <p className="text-xs leading-relaxed text-slate-600">
                        {entry.description}
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-2 text-[10px] font-semibold text-slate-500">
                      <span
                        className={`rounded-md px-2 py-0.5 ${
                          entry.dialectCode === 'parsian'
                            ? 'bg-sky-50 text-sky-800'
                            : entry.dialectCode === 'qeshm'
                              ? 'bg-purple-50 text-purple-800'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        گویش: {entry.dialect}
                      </span>
                      <span className="font-mono">
                        صفحه {toPersianDigits(entry.page)} • {entry.authenticity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {filteredGlossary.length > glossaryVisibleCount && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setGlossaryVisibleCount((prev) => prev + 48)}
                    className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-extrabold text-slate-800 shadow-xs transition hover:border-amber-400 hover:bg-amber-50 cursor-pointer"
                  >
                    نمایش بیشتر ({toPersianDigits(filteredGlossary.length - glossaryVisibleCount)} واژه باقی‌مانده)
                  </button>
                </div>
              )}
            </>
          )}
        </motion.section>
      )}
        </AnimatePresence>

        {/* Detail Lightbox Modal */}
        <AnimatePresence>
          {modalItem && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs sm:p-6"
              role="dialog"
              aria-modal="true"
              onClick={() => setModalItem(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
                dir="rtl"
              >
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                      {modalItem.badgeFa}
                    </span>
                    <span className="truncate text-xs font-medium text-slate-500">
                      {modalItem.regionFa}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalItem(null)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                    aria-label="بستن"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="overflow-y-auto">
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-950">
                    <img
                      key={`${modalItem.filename}-${modalMotionEnabled ? 'm' : 's'}`}
                      src={modalItem.imageUrl}
                      alt={modalItem.titleFa}
                      className={`h-full w-full object-cover ${
                        modalMotionEnabled ? MOTION_CLASS_MAP[modalItem.motionVariant] : ''
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                    <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setModalMotionEnabled((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-slate-950/65 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-slate-900 cursor-pointer"
                      >
                        {modalMotionEnabled ? (
                          <>
                            <Pause className="h-3.5 w-3.5" />
                            توقف حرکت
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            پخش متحرک
                          </>
                        )}
                      </button>
                      <a
                        href={modalItem.imageUrl}
                        download={modalItem.filename}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-900 transition hover:bg-amber-50"
                      >
                        <Download className="h-3.5 w-3.5 text-amber-700" />
                        دانلود تصویر
                      </a>
                    </div>
                  </div>

                  <div className="space-y-4 p-5 sm:p-6">
                    <div>
                      <h3 className="text-xl font-extrabold text-slate-900">
                        {modalItem.titleFa}
                      </h3>
                      <p className="mt-1 text-xs font-semibold text-amber-800 sm:text-sm">
                        {modalItem.subtitleFa}
                      </p>
                    </div>

                    <p className="text-sm leading-relaxed text-slate-700">
                      {modalItem.descriptionFa}
                    </p>

                    {modalItem.extraMeta && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {modalItem.extraMeta.map((m) => (
                          <div
                            key={m.label}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                          >
                            <div className="font-bold text-slate-500">{m.label}</div>
                            <div className="mt-1 font-bold text-slate-900">{m.value}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {modalItem.attireDetails && (
                      <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                        {/* Interactive Garment Anatomy Grid */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-slate-900">
                            <span className="inline-flex items-center gap-1.5">
                              <Layers className="h-4 w-4 text-amber-600" />
                              کالبدشکافی تعاملی اجزای پوشش:
                            </span>
                            <span className="text-[10px] font-semibold text-slate-500">
                              برای برجسته‌سازی کلیک کنید
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {modalItem.attireDetails.garmentsFa.map((g, gIdx) => {
                              const isSelected = gIdx === modalActiveGarment;
                              const isWomenModal = modalItem.attireDetails?.group === 'women';
                              return (
                                <motion.button
                                  key={g.name}
                                  type="button"
                                  whileHover={{ y: -2 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => setModalActiveGarment(gIdx)}
                                  className={`rounded-xl border p-3 text-right text-xs transition-all cursor-pointer ${
                                    isSelected
                                      ? isWomenModal
                                        ? 'border-rose-400 bg-rose-50/70 shadow-sm ring-1 ring-rose-200'
                                        : 'border-sky-400 bg-sky-50/70 shadow-sm ring-1 ring-sky-200'
                                      : 'border-slate-200 bg-white hover:border-amber-300'
                                  }`}
                                >
                                  <div className="font-extrabold text-slate-900">{g.name}</div>
                                  <p className="mt-1 leading-relaxed text-slate-600">{g.role}</p>
                                </motion.button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Interactive Color Palette */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                            <Palette className="h-4 w-4 text-amber-600" />
                            پالت رنگ‌های اصیل:
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {modalItem.attireDetails.colorPalette.map((sw, sIdx) => {
                              const isSelected = sIdx === modalActiveSwatch;
                              return (
                                <motion.button
                                  key={sw.nameFa}
                                  type="button"
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() => setModalActiveSwatch(sIdx)}
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                                    isSelected
                                      ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                                  }`}
                                >
                                  <span
                                    className="h-3.5 w-3.5 rounded-full border border-slate-300"
                                    style={{ backgroundColor: sw.hex }}
                                  />
                                  {sw.nameFa}
                                </motion.button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Craft Tags */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="ml-1 text-[11px] font-extrabold text-slate-700">
                            هنرهای دست‌دوز:
                          </span>
                          {modalItem.attireDetails.craftTagsFa.map((tag) => (
                            <span
                              key={tag}
                              className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                                modalItem.attireDetails?.group === 'women'
                                  ? 'border-rose-200 bg-rose-50 text-rose-900'
                                  : 'border-sky-200 bg-sky-50 text-sky-900'
                              }`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        {/* Ornaments & Climate */}
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div className="flex items-start gap-2 rounded-xl border border-amber-100 bg-white p-3 text-xs text-slate-700">
                            <Sun className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                            <div>
                              <div className="font-extrabold text-slate-900">
                                سازگاری با اقلیم
                              </div>
                              <p className="mt-0.5 leading-relaxed">
                                {modalItem.attireDetails.climateNoteFa}
                              </p>
                            </div>
                          </div>
                          {modalItem.attireDetails.ornamentsFa && (
                            <div className="flex items-start gap-2 rounded-xl border border-amber-100 bg-white p-3 text-xs text-slate-700">
                              <Gem className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                              <div>
                                <div className="font-extrabold text-slate-900">
                                  زیورآلات و متعلقات
                                </div>
                                <p className="mt-0.5 leading-relaxed">
                                  {modalItem.attireDetails.ornamentsFa}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2 rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                      <div className="text-xs font-extrabold text-amber-950">
                        نکات و ویژگی‌های شاخص:
                      </div>
                      <ul className="space-y-1.5">
                        {modalItem.detailsFa.map((detail, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                          >
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
