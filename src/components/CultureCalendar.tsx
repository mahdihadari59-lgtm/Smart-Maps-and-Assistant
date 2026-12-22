/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Film,
  MapPin,
  Sparkles,
} from 'lucide-react';
import {
  EVENT_TYPE_META,
  HORMOZGAN_CALENDAR_EVENTS,
  PERSIAN_MONTHS,
  type CalendarEventItem,
  type MotionVariant,
} from '../data/hormozganCulture';

interface CultureCalendarProps {
  motionEnabled: boolean;
  onSelectEventModal: (event: CalendarEventItem) => void;
}

const WEEKDAYS_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

const MOTION_CLASS_MAP: Record<MotionVariant, string> = {
  a: 'animate-ken-burns-a',
  b: 'animate-ken-burns-b',
  c: 'animate-ken-burns-c',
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

  const monthMeta =
    PERSIAN_MONTHS.find((m) => m.id === selectedMonthId) ?? PERSIAN_MONTHS[0];

  const eventsInMonth = useMemo(
    () => HORMOZGAN_CALENDAR_EVENTS.filter((e) => e.month === selectedMonthId),
    [selectedMonthId]
  );

  const eventByDay = useMemo(() => {
    const map = new Map<number, CalendarEventItem[]>();
    for (const evt of eventsInMonth) {
      const prev = map.get(evt.day) ?? [];
      prev.push(evt);
      map.set(evt.day, prev);
    }
    return map;
  }, [eventsInMonth]);

  const activeEvent = useMemo(() => {
    const exact = HORMOZGAN_CALENDAR_EVENTS.find((e) => e.id === selectedEventId);
    if (exact && exact.month === selectedMonthId) return exact;
    return eventsInMonth[0] ?? HORMOZGAN_CALENDAR_EVENTS[0];
  }, [selectedEventId, selectedMonthId, eventsInMonth]);

  const handleSelectMonth = (monthId: number) => {
    setMonthDirection(monthId >= selectedMonthId ? 1 : -1);
    setSelectedMonthId(monthId);
    const first = HORMOZGAN_CALENDAR_EVENTS.find((e) => e.month === monthId);
    if (first) {
      setSelectedEventId(first.id);
    }
  };

  const handleStepMonth = (delta: number) => {
    setMonthDirection(delta);
    const next = ((selectedMonthId - 1 + delta + 12) % 12) + 1;
    setSelectedMonthId(next);
    const first = HORMOZGAN_CALENDAR_EVENTS.find((e) => e.month === next);
    if (first) {
      setSelectedEventId(first.id);
    }
  };

  const handleJumpToEvent = (evt: CalendarEventItem) => {
    setMonthDirection(evt.month >= selectedMonthId ? 1 : -1);
    setSelectedMonthId(evt.month);
    setSelectedEventId(evt.id);
  };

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
      {/* Month Pills Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <CalendarDays className="h-4 w-4 text-amber-600" />
            تقویم رویدادها و آیین‌های بومی استان هرمزگان (شمسی)
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-semibold text-slate-600">
            {Object.entries(EVENT_TYPE_META).map(([key, meta]) => (
              <span key={key} className="inline-flex items-center gap-1">
                <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                {meta.labelFa}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {PERSIAN_MONTHS.map((m) => {
            const count = HORMOZGAN_CALENDAR_EVENTS.filter((e) => e.month === m.id).length;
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
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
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
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={monthMeta.id}
                initial={{ opacity: 0, x: monthDirection * -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: monthDirection * 12 }}
                transition={{ duration: 0.22, ease: SMOOTH_EASE }}
              >
                <h3 className="text-lg font-extrabold text-slate-900">
                  {monthMeta.nameFa}
                </h3>
                <p className="text-xs text-slate-500">
                  فصل {monthMeta.seasonFa} • {toPersianDigits(eventsInMonth.length)} رویداد ثبت‌شده
                </p>
              </motion.div>
            </AnimatePresence>
            <div className="flex items-center gap-1.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => handleStepMonth(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 cursor-pointer"
                aria-label="ماه قبل"
              >
                <ChevronRight className="h-4 w-4" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => handleStepMonth(1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 cursor-pointer"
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
              key={selectedMonthId}
              initial={{ opacity: 0, x: monthDirection * -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: monthDirection * 16 }}
              transition={{ duration: 0.28, ease: SMOOTH_EASE }}
            >
              <div className="grid grid-cols-7 gap-1.5">
                {leadingBlanks.map((_, idx) => (
                  <div key={`blank-${idx}`} className="aspect-square rounded-xl bg-slate-50/50" />
                ))}
                {daysArray.map((dayNum) => {
                  const dayEvents = eventByDay.get(dayNum) ?? [];
                  const hasEvent = dayEvents.length > 0;
                  const firstEvt = dayEvents[0];
                  const isSelected =
                    hasEvent &&
                    activeEvent.id === firstEvt.id &&
                    activeEvent.month === selectedMonthId;
                  const typeMeta = hasEvent ? EVENT_TYPE_META[firstEvt.type] : null;

                  if (!hasEvent) {
                    return (
                      <div
                        key={dayNum}
                        className="flex aspect-square items-center justify-center rounded-xl border border-slate-100 bg-white text-xs font-semibold text-slate-500 tabular-nums"
                      >
                        {toPersianDigits(dayNum)}
                      </div>
                    );
                  }

                  return (
                    <motion.button
                      key={dayNum}
                      type="button"
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.94 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                      onClick={() => setSelectedEventId(firstEvt.id)}
                      title={firstEvt.titleFa}
                      className={`relative flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl border-2 text-xs font-extrabold tabular-nums transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                          : typeMeta?.dayBgClass
                      }`}
                    >
                      <span>{toPersianDigits(dayNum)}</span>
                      <div className="flex items-center gap-0.5">
                        {dayEvents.map((e) => (
                          <span
                            key={e.id}
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSelected ? 'bg-amber-400' : EVENT_TYPE_META[e.type].dotClass
                            }`}
                          />
                        ))}
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {eventsInMonth.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-500">
                  در این ماه رویداد شاخصی ثبت نشده است؛ از دکمه‌های ماه‌های دیگر استفاده کنید.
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
                        whileHover={{ x: -3 }}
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
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: SMOOTH_EASE }}
                className={`absolute inset-0 h-full w-full object-cover ${
                  motionEnabled ? MOTION_CLASS_MAP[activeEvent.motionVariant] : ''
                }`}
              />
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/88 via-slate-950/22 to-transparent" />
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="group-hover-sheen absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[250%]" />
            </div>

            <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
              <motion.span
                key={`date-${activeEvent.id}`}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: SMOOTH_EASE }}
                className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-extrabold text-slate-950 shadow-sm tabular-nums"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                {toPersianDigits(activeEvent.day)} {activeEventMonth.nameFa}
              </motion.span>
              {motionEnabled && (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-slate-950/60 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200 backdrop-blur-sm">
                  <Film className="h-3 w-3" />
                  تصویر متحرک
                </span>
              )}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`hero-text-${activeEvent.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease: SMOOTH_EASE }}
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
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`body-${activeEvent.id}`}
              initial={{ opacity: 0, y: 8 }}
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
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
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
        <div className="mb-3 text-xs font-extrabold text-slate-800">
          گاه‌شمار سریع تمام رویدادهای سنتی و رسمی سال در هرمزگان:
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-1.5">
          {HORMOZGAN_CALENDAR_EVENTS.map((evt) => {
            const m = PERSIAN_MONTHS.find((item) => item.id === evt.month);
            const isSelected = evt.id === activeEvent.id;
            return (
              <motion.button
                key={evt.id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                onClick={() => handleJumpToEvent(evt)}
                className={`group flex w-44 shrink-0 flex-col overflow-hidden rounded-xl border text-right transition-colors cursor-pointer ${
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
              </motion.button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
