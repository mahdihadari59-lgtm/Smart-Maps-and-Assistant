/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Film,
  MapPin,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import {
  EVENT_TYPE_META,
  HORMOZGAN_CALENDAR_EVENTS,
  PERSIAN_MONTHS,
  type CalendarEventItem,
  type CalendarEventType,
  type MotionVariant,
} from '../data/hormozganCulture';

interface CultureCalendarProps {
  motionEnabled: boolean;
  onSelectEventModal: (event: CalendarEventItem) => void;
}

type EventTypeFilter = 'all' | CalendarEventType;

const WEEKDAYS_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

const MOTION_CLASS_MAP: Record<MotionVariant, string> = {
  a: 'animate-ken-burns-a',
  b: 'animate-ken-burns-b',
  c: 'animate-ken-burns-c',
};

const SEASON_STYLE_MAP: Record<string, { badge: string; accent: string }> = {
  بهار: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    accent: 'from-emerald-500/10 via-amber-500/5 to-transparent',
  },
  تابستان: {
    badge: 'bg-amber-50 text-amber-900 border-amber-200',
    accent: 'from-amber-500/12 via-orange-500/5 to-transparent',
  },
  پاییز: {
    badge: 'bg-orange-50 text-orange-900 border-orange-200',
    accent: 'from-orange-500/10 via-rose-500/5 to-transparent',
  },
  زمستان: {
    badge: 'bg-sky-50 text-sky-900 border-sky-200',
    accent: 'from-sky-500/12 via-indigo-500/5 to-transparent',
  },
};

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

function toPersianDigits(value: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

export function CultureCalendar({
  motionEnabled,
  onSelectEventModal,
}: CultureCalendarProps) {
  // Default to Tir (month 4) so users immediately see Nowruz Sayyad highlighted
  const [selectedMonthId, setSelectedMonthId] = useState<number>(4);
  const [selectedEventId, setSelectedEventId] = useState<string>('evt-nowruz-sayyad');
  const [monthDirection, setMonthDirection] = useState<number>(1);
  const [typeFilter, setTypeFilter] = useState<EventTypeFilter>('all');
  const [autoPlayEvents, setAutoPlayEvents] = useState<boolean>(false);

  const timelineItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const filteredEvents = useMemo(() => {
    if (typeFilter === 'all') return HORMOZGAN_CALENDAR_EVENTS;
    return HORMOZGAN_CALENDAR_EVENTS.filter((e) => e.type === typeFilter);
  }, [typeFilter]);

  const monthMeta =
    PERSIAN_MONTHS.find((m) => m.id === selectedMonthId) ?? PERSIAN_MONTHS[0];

  const seasonStyle = SEASON_STYLE_MAP[monthMeta.seasonFa] ?? SEASON_STYLE_MAP['تابستان'];

  const eventsInMonth = useMemo(
    () => filteredEvents.filter((e) => e.month === selectedMonthId),
    [filteredEvents, selectedMonthId]
  );

  const allEventsInMonth = useMemo(
    () => HORMOZGAN_CALENDAR_EVENTS.filter((e) => e.month === selectedMonthId),
    [selectedMonthId]
  );

  const eventByDay = useMemo(() => {
    const map = new Map<number, CalendarEventItem[]>();
    for (const evt of allEventsInMonth) {
      const prev = map.get(evt.day) ?? [];
      prev.push(evt);
      map.set(evt.day, prev);
    }
    return map;
  }, [allEventsInMonth]);

  const activeEvent = useMemo(() => {
    const exact = filteredEvents.find((e) => e.id === selectedEventId);
    if (exact) return exact;
    const inMonth = eventsInMonth[0];
    if (inMonth) return inMonth;
    return filteredEvents[0] ?? HORMOZGAN_CALENDAR_EVENTS[0];
  }, [selectedEventId, filteredEvents, eventsInMonth]);

  const handleSelectMonth = (monthId: number) => {
    setMonthDirection(monthId >= selectedMonthId ? 1 : -1);
    setSelectedMonthId(monthId);
    const first = filteredEvents.find((e) => e.month === monthId);
    if (first) {
      setSelectedEventId(first.id);
    }
  };

  const handleStepMonth = (delta: number) => {
    setMonthDirection(delta);
    const next = ((selectedMonthId - 1 + delta + 12) % 12) + 1;
    setSelectedMonthId(next);
    const first = filteredEvents.find((e) => e.month === next);
    if (first) {
      setSelectedEventId(first.id);
    }
  };

  const handleJumpToEvent = (evt: CalendarEventItem) => {
    setMonthDirection(evt.month >= selectedMonthId ? 1 : -1);
    setSelectedMonthId(evt.month);
    setSelectedEventId(evt.id);
  };

  const handleStepEvent = (delta: number) => {
    if (filteredEvents.length === 0) return;
    const currentIdx = Math.max(
      0,
      filteredEvents.findIndex((e) => e.id === activeEvent.id)
    );
    const nextIdx = (currentIdx + delta + filteredEvents.length) % filteredEvents.length;
    handleJumpToEvent(filteredEvents[nextIdx]);
  };

  const handleFilterChange = (nextFilter: EventTypeFilter) => {
    setTypeFilter(nextFilter);
    const pool =
      nextFilter === 'all'
        ? HORMOZGAN_CALENDAR_EVENTS
        : HORMOZGAN_CALENDAR_EVENTS.filter((e) => e.type === nextFilter);
    if (pool.length > 0 && !pool.some((e) => e.id === selectedEventId)) {
      setMonthDirection(pool[0].month >= selectedMonthId ? 1 : -1);
      setSelectedMonthId(pool[0].month);
      setSelectedEventId(pool[0].id);
    }
  };

  // Auto-advance yearly events slideshow when enabled
  useEffect(() => {
    if (!autoPlayEvents || filteredEvents.length <= 1) return;
    const timer = window.setInterval(() => {
      const idx = filteredEvents.findIndex((e) => e.id === activeEvent.id);
      const next = filteredEvents[(idx + 1) % filteredEvents.length];
      if (next) {
        setMonthDirection(next.month >= selectedMonthId ? 1 : -1);
        setSelectedMonthId(next.month);
        setSelectedEventId(next.id);
      }
    }, 5500);
    return () => window.clearInterval(timer);
  }, [autoPlayEvents, filteredEvents, activeEvent.id, selectedMonthId]);

  // Smoothly scroll the active event card in the yearly timeline strip into view
  useEffect(() => {
    const el = timelineItemRefs.current[activeEvent.id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeEvent.id]);

  const leadingBlanks = Array.from({ length: monthMeta.startWeekday });
  const daysArray = Array.from({ length: monthMeta.days }, (_, idx) => idx + 1);
  const activeTypeMeta = EVENT_TYPE_META[activeEvent.type];
  const activeEventMonth =
    PERSIAN_MONTHS.find((m) => m.id === activeEvent.month) ?? PERSIAN_MONTHS[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: SMOOTH_EASE }}
      className="space-y-5"
      dir="rtl"
    >
      {/* Month Pills & Interactive Category Filters Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <CalendarDays className="h-4 w-4 text-amber-600" />
            تقویم رویدادها و آیین‌های بومی استان هرمزگان (شمسی)
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setAutoPlayEvents((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                autoPlayEvents
                  ? 'border-amber-500 bg-amber-500 text-slate-950 shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 hover:bg-amber-50'
              }`}
            >
              {autoPlayEvents ? (
                <>
                  <Pause className="h-3 w-3" />
                  توقف تور سالانه
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  پخش خودکار رویدادهای سال
                </>
              )}
            </motion.button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleFilterChange('all')}
            className={`relative rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
              typeFilter === 'all'
                ? 'text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
            }`}
          >
            {typeFilter === 'all' && (
              <motion.span
                layoutId="calendar-type-pill"
                transition={{ type: 'spring', stiffness: 430, damping: 32 }}
                className="absolute inset-0 rounded-full bg-slate-900 shadow-xs"
              />
            )}
            <span className="relative z-10">
              همه ({toPersianDigits(HORMOZGAN_CALENDAR_EVENTS.length)})
            </span>
          </button>

          {(Object.entries(EVENT_TYPE_META) as [CalendarEventType, (typeof EVENT_TYPE_META)[CalendarEventType]][]).map(
            ([key, meta]) => {
              const isSelected = typeFilter === key;
              const count = HORMOZGAN_CALENDAR_EVENTS.filter((e) => e.type === key).length;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleFilterChange(key)}
                  className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="calendar-type-pill"
                      transition={{ type: 'spring', stiffness: 430, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-slate-900 shadow-xs"
                    />
                  )}
                  <span
                    className={`relative z-10 h-2 w-2 rounded-full ${
                      isSelected ? 'bg-amber-400' : meta.dotClass
                    }`}
                  />
                  <span className="relative z-10">
                    {meta.labelFa} ({toPersianDigits(count)})
                  </span>
                </button>
              );
            }
          )}
        </div>

        {/* Month Selector Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {PERSIAN_MONTHS.map((m) => {
            const count = filteredEvents.filter((e) => e.month === m.id).length;
            const isSelected = m.id === selectedMonthId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectMonth(m.id)}
                className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-amber-600 text-white'
                    : count > 0
                      ? 'border-amber-200 bg-amber-50/70 text-amber-950 hover:bg-amber-100'
                      : 'border-slate-200 bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="calendar-month-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-[11px] bg-amber-600 shadow-xs"
                  />
                )}
                <span className="relative z-10">{m.nameFa}</span>
                {count > 0 && (
                  <span
                    className={`relative z-10 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold tabular-nums ${
                      isSelected ? 'bg-white/25 text-white' : 'bg-amber-200 text-amber-950'
                    }`}
                  >
                    {toPersianDigits(count)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Interactive Calendar Grid + Animated Event Photo Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Calendar Grid */}
        <div
          className={`relative overflow-hidden rounded-3xl border border-slate-200 bg-white bg-gradient-to-b p-4 shadow-xs transition-colors duration-500 sm:p-5 lg:col-span-6 ${seasonStyle.accent}`}
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={monthMeta.id}
                initial={{ opacity: 0, x: monthDirection * -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: monthDirection * 12 }}
                transition={{ duration: 0.24, ease: SMOOTH_EASE }}
                className="flex items-center gap-2.5"
              >
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {monthMeta.nameFa}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {toPersianDigits(eventsInMonth.length)} رویداد مطابق فیلتر
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${seasonStyle.badge}`}
                >
                  {monthMeta.seasonFa}
                </span>
              </motion.div>
            </AnimatePresence>
            <div className="flex items-center gap-1.5">
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => handleStepMonth(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 cursor-pointer"
                aria-label="ماه قبل"
              >
                <ChevronRight className="h-4 w-4" />
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => handleStepMonth(1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 cursor-pointer"
                aria-label="ماه بعد"
              >
                <ChevronLeft className="h-4 w-4" />
              </motion.button>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS_FA.map((dayName) => (
              <div
                key={dayName}
                className="py-1 text-xs font-extrabold text-slate-500"
              >
                {dayName}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedMonthId}-${typeFilter}`}
              initial={{ opacity: 0, x: monthDirection * -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: monthDirection * 16 }}
              transition={{ duration: 0.28, ease: SMOOTH_EASE }}
            >
              <div className="grid grid-cols-7 gap-1.5">
                {leadingBlanks.map((_, idx) => (
                  <div key={`blank-${idx}`} className="aspect-square rounded-xl bg-slate-50/40" />
                ))}
                {daysArray.map((dayNum) => {
                  const dayEvents = eventByDay.get(dayNum) ?? [];
                  const hasEvent = dayEvents.length > 0;
                  const firstEvt = dayEvents[0];
                  const matchesFilter =
                    hasEvent &&
                    (typeFilter === 'all' || dayEvents.some((e) => e.type === typeFilter));
                  const isSelected =
                    hasEvent &&
                    activeEvent.id === firstEvt.id &&
                    activeEvent.month === selectedMonthId;
                  const typeMeta = hasEvent ? EVENT_TYPE_META[firstEvt.type] : null;

                  if (!hasEvent) {
                    return (
                      <div
                        key={dayNum}
                        className="flex aspect-square items-center justify-center rounded-xl border border-slate-100 bg-white/80 text-xs font-semibold text-slate-400 tabular-nums"
                      >
                        {toPersianDigits(dayNum)}
                      </div>
                    );
                  }

                  return (
                    <motion.button
                      key={dayNum}
                      type="button"
                      whileHover={{ scale: matchesFilter ? 1.09 : 1.02 }}
                      whileTap={{ scale: 0.92 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                      onClick={() => setSelectedEventId(firstEvt.id)}
                      title={firstEvt.titleFa}
                      className={`relative flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl border-2 text-xs font-extrabold tabular-nums transition-opacity cursor-pointer ${
                        isSelected
                          ? 'border-transparent text-white shadow-md'
                          : matchesFilter
                            ? typeMeta?.dayBgClass
                            : 'border-slate-200 bg-slate-50 text-slate-400 opacity-45'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="calendar-active-day-ring"
                          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                          className="absolute inset-0 rounded-[10px] bg-slate-900 shadow-lg ring-2 ring-amber-400"
                        />
                      )}
                      <span className="relative z-10">{toPersianDigits(dayNum)}</span>
                      <div className="relative z-10 flex items-center gap-0.5">
                        {dayEvents.map((e) => (
                          <span
                            key={e.id}
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSelected
                                ? 'bg-amber-400 animate-dot-glow'
                                : matchesFilter
                                  ? `${EVENT_TYPE_META[e.type].dotClass} animate-dot-glow`
                                  : 'bg-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {eventsInMonth.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-white/80 p-3 text-center text-xs text-slate-500">
                  در این ماه رویدادی مطابق فیلتر انتخاب‌شده ثبت نشده است؛ از نوار ماه‌ها یا گاه‌شمار سالانه استفاده کنید.
                </div>
              ) : (
                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  <div className="text-[11px] font-bold text-slate-500">
                    رویدادهای {monthMeta.nameFa}:
                  </div>
                  {eventsInMonth.map((evt) => {
                    const isSelected = evt.id === activeEvent.id;
                    return (
                      <motion.button
                        key={evt.id}
                        type="button"
                        whileHover={{ x: -4 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => setSelectedEventId(evt.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-amber-400 bg-amber-50 font-bold text-amber-950 shadow-2xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-amber-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{evt.titleFa}</span>
                        <span className="shrink-0 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                          {toPersianDigits(evt.day)} {monthMeta.nameFa}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Highlighted Animated Event Photo Showcase Card */}
        <div className="group flex flex-col overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-sm lg:col-span-6">
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
            <AnimatePresence mode="sync">
              <motion.img
                key={`${activeEvent.id}-${motionEnabled ? 'm' : 's'}`}
                src={activeEvent.imageUrl}
                alt={activeEvent.titleFa}
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.65, ease: SMOOTH_EASE }}
                className={`absolute inset-0 h-full w-full object-cover ${
                  motionEnabled ? MOTION_CLASS_MAP[activeEvent.motionVariant] : ''
                }`}
              />
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/24 to-transparent" />
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="group-hover-sheen absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/22 to-transparent -translate-x-[250%]" />
            </div>

            <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
              <motion.span
                key={`date-${activeEvent.id}`}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: SMOOTH_EASE }}
                className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-extrabold text-slate-950 shadow-sm tabular-nums"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                {toPersianDigits(activeEvent.day)} {activeEventMonth.nameFa}
              </motion.span>

              <div className="flex items-center gap-1.5">
                {motionEnabled && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-slate-950/60 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200 backdrop-blur-sm">
                    <Film className="h-3 w-3 animate-dot-glow" />
                    تصویر متحرک
                  </span>
                )}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleStepEvent(-1)}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-sm transition hover:bg-white hover:text-slate-900 cursor-pointer"
                  aria-label="رویداد قبلی"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleStepEvent(1)}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-sm transition hover:bg-white hover:text-slate-900 cursor-pointer"
                  aria-label="رویداد بعدی"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </motion.button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`hero-text-${activeEvent.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.34, ease: SMOOTH_EASE }}
                className="absolute inset-x-4 bottom-4 space-y-1.5"
              >
                <span
                  className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${activeTypeMeta.badgeClass}`}
                >
                  {activeTypeMeta.labelFa}
                </span>
                <h3 className="text-lg font-extrabold text-white sm:text-xl">
                  {activeEvent.titleFa}
                </h3>
                <div className="inline-flex items-center gap-1 text-xs text-slate-200">
                  <MapPin className="h-3.5 w-3.5 text-amber-300" />
                  {activeEvent.locationFa}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Smooth Autoplay Progress Bar */}
            {autoPlayEvents && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/15">
                <div
                  key={`${activeEvent.id}-${autoPlayEvents}`}
                  className="animate-calendar-progress h-full w-full bg-gradient-to-l from-amber-400 via-amber-300 to-emerald-400"
                />
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`body-${activeEvent.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: SMOOTH_EASE }}
              className="flex flex-1 flex-col gap-3 p-5"
            >
              <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
                {activeEvent.summaryFa}
              </p>
              <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-950">
                <div className="mb-1 flex items-center gap-1.5 font-extrabold">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  آداب و برنامه‌های این روز:
                </div>
                {activeEvent.customsFa}
              </div>
              {activeEvent.officialNoteFa && (
                <div className="inline-flex w-fit items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-[11px] font-bold text-sky-900">
                  {activeEvent.officialNoteFa}
                </div>
              )}
              <div className="mt-auto flex justify-end pt-2">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onSelectEventModal(activeEvent)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-600 cursor-pointer"
                >
                  مشاهده تصویر کامل و جزئیات
                  <ChevronLeft className="h-3.5 w-3.5" />
                </motion.button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Horizontal Yearly Timeline Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-slate-800">
          <span>گاه‌شمار سریع رویدادهای سنتی و رسمی سال در هرمزگان:</span>
          <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
            {toPersianDigits(filteredEvents.length)} رویداد فعال
          </span>
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-2">
          {filteredEvents.map((evt) => {
            const m = PERSIAN_MONTHS.find((item) => item.id === evt.month);
            const isSelected = evt.id === activeEvent.id;
            return (
              <motion.button
                key={evt.id}
                ref={(node) => {
                  timelineItemRefs.current[evt.id] = node;
                }}
                type="button"
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                onClick={() => handleJumpToEvent(evt)}
                className={`group relative flex w-44 shrink-0 flex-col overflow-hidden rounded-xl border text-right transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-amber-500 ring-2 ring-amber-200 shadow-sm'
                    : 'border-slate-200 hover:border-amber-300'
                }`}
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
                  <img
                    src={evt.imageUrl}
                    alt={evt.titleFa}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                  <span className="absolute right-1.5 bottom-1 rounded-md bg-amber-500/95 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950 tabular-nums">
                    {toPersianDigits(evt.day)} {m?.nameFa}
                  </span>
                </div>
                <div className="line-clamp-2 p-2 text-[11px] font-bold leading-snug text-slate-800">
                  {evt.titleFa}
                </div>
                {isSelected && (
                  <motion.span
                    layoutId="calendar-timeline-bar"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="h-1 w-full bg-amber-500"
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
