/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { getTehranClockParts } from '../utils/shamsiCalendar.ts';

interface AnalogClockProps {
  size?: number;
  showDate?: boolean;
}

const HOUR_TICKS = Array.from({ length: 12 }, (_, idx) => idx * 30);

export function AnalogClock({ size = 42, showDate = true }: AnalogClockProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const clock = getTehranClockParts(now);

  return (
    <div className="flex items-center gap-2.5 select-none" dir="rtl">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        role="img"
        aria-label={`ساعت تهران ${clock.timeFa}`}
        className="shrink-0"
      >
        <circle cx="32" cy="32" r="29" fill="#0f172a" stroke="#14b8a6" strokeWidth="2.5" />
        <circle cx="32" cy="32" r="25" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />

        {HOUR_TICKS.map((angle) => {
          const isQuarter = angle % 90 === 0;
          return (
            <line
              key={angle}
              x1="32"
              y1={isQuarter ? '6.5' : '8'}
              x2="32"
              y2={isQuarter ? '11.5' : '10.5'}
              stroke={isQuarter ? '#5eead4' : '#94a3b8'}
              strokeWidth={isQuarter ? '2' : '1.2'}
              strokeLinecap="round"
              transform={`rotate(${angle} 32 32)`}
            />
          );
        })}

        {/* Hour hand */}
        <line
          x1="32"
          y1="32"
          x2="32"
          y2="18"
          stroke="#f8fafc"
          strokeWidth="3.2"
          strokeLinecap="round"
          transform={`rotate(${clock.hourAngle} 32 32)`}
        />

        {/* Minute hand */}
        <line
          x1="32"
          y1="32"
          x2="32"
          y2="12"
          stroke="#cbd5e1"
          strokeWidth="2.2"
          strokeLinecap="round"
          transform={`rotate(${clock.minuteAngle} 32 32)`}
        />

        {/* Second hand */}
        <line
          x1="32"
          y1="37"
          x2="32"
          y2="10"
          stroke="#2dd4bf"
          strokeWidth="1.2"
          strokeLinecap="round"
          transform={`rotate(${clock.secondAngle} 32 32)`}
        />

        <circle cx="32" cy="32" r="2.6" fill="#2dd4bf" />
        <circle cx="32" cy="32" r="1.1" fill="#0f172a" />
      </svg>

      {showDate && (
        <div className="leading-tight min-w-0">
          <div className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums tracking-tight">
            {clock.timeFa}
          </div>
          <div className="text-[11px] text-slate-600 truncate">
            {clock.shamsiFullFa}
          </div>
        </div>
      )}
    </div>
  );
}
