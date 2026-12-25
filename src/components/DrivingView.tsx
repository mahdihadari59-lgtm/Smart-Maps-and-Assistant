/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Navigation, Compass, Wrench, Fuel, ShieldAlert, Volume2, Square, Camera } from 'lucide-react';
import type { GeoRecord, ComputedRoutePlan } from '../types/geo';
import { speakPersianFluently, stopPersianSpeech } from '../utils/persianSpeech';
import { DriverVoiceShortcutsPanel } from './DriverVoiceShortcutsPanel';
import { VehicleCarePanel } from './VehicleCarePanel';
import {
  HORMOZGAN_SPEED_CAMERAS,
  IRAN_ROAD_SPEED_RULES,
} from '../data/hormozganSpeedCameras';
import { toPersianDigits } from '../utils/shamsiCalendar';

interface DrivingViewProps {
  records: GeoRecord[];
  activeRoute: ComputedRoutePlan | null;
  onSelectRouteDestination: (dest: GeoRecord) => void;
}

export function DrivingView({ records, activeRoute, onSelectRouteDestination }: DrivingViewProps) {
  const [selectedService, setSelectedService] = useState<'fuel' | 'repair' | 'hospital' | 'police'>('fuel');
  const [voiceSpoken, setVoiceSpoken] = useState<string | null>(null);

  const services = [
    { id: 'fuel', name: 'جایگاه‌های سوخت (پمپ بنزین و CNG)', icon: Fuel, count: 34 },
    { id: 'repair', name: 'تعمیرگاه‌ها و آپاراتی‌ها', icon: Wrench, count: 28 },
    { id: 'hospital', name: 'بیمارستان‌ها و مراکز اورژانس', icon: ShieldAlert, count: 16 },
    { id: 'police', name: 'پلیس راه و راهنمایی و رانندگی', icon: Compass, count: 12 },
  ];

  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      stopPersianSpeech();
    };
  }, []);

  const handleSpeak = (text: string) => {
    setVoiceSpoken(text);
    void speakPersianFluently(text, {
      style: 'navigation',
      language: 'fa-IR',
      rate: 0.96,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Driving Assistant Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 mb-2">
            <Navigation className="w-3.5 h-3.5 text-teal-700" />
            دستیار راننده هوشمند بومی (Native Driving Assistant)
          </div>
          <h2 className="text-xl font-bold text-slate-900">سامانه ناوبری و مسیریابی استان هرمزگان</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            راهنمای صوتی فارسی، هشدار دوربین‌های نظارتی، عوارض جاده‌ای و دسترسی سریع به خدمات بین‌راهی و شهری.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSpeak('خوش آمدید. دستیار راننده هرمزگان آماده حرکت است. لطفاً مقصد خود را انتخاب کنید.')}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-teal-700 text-white text-xs font-semibold rounded-xl hover:bg-teal-800 transition-colors shadow-xs cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            تست راهنمای صوتی
          </button>
        </div>
      </div>

      {voiceSpoken && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 px-4 py-3 rounded-xl text-xs flex items-center justify-between gap-3">
          <span className="leading-relaxed">{voiceSpoken}</span>
          <div className="flex items-center gap-2 shrink-0">
            {isSpeaking && (
              <button
                type="button"
                onClick={() => {
                  stopPersianSpeech();
                  setIsSpeaking(false);
                }}
                className="inline-flex items-center gap-1 text-rose-700 font-bold hover:underline cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                توقف
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopPersianSpeech();
                setIsSpeaking(false);
                setVoiceSpoken(null);
              }}
              className="text-teal-700 font-bold hover:underline cursor-pointer"
            >
              بستن
            </button>
          </div>
        </div>
      )}

      {/* Driver Voice Shortcuts System */}
      <DriverVoiceShortcutsPanel
        onSpokenOutput={(text) => setVoiceSpoken(text)}
        onSelectTarget={(target) => {
          const matchedRecord = records.find(
            (r) => r.name.includes(target.name) || target.name.includes(r.name)
          );
          const destination: GeoRecord = matchedRecord ?? {
            id: Date.now(),
            sourceId: `driver-shortcut-${Date.now()}`,
            tableName: 'pois',
            name: target.name,
            address: target.city,
            description: `مقصد انتخاب‌شده از میانبر صوتی رانندگان (${target.city})`,
            lat: target.lat,
            lon: target.lon,
            city: target.city,
            status: 'enriched',
            mapsUri: '',
          };
          onSelectRouteDestination(destination);
          handleSpeak(`مقصد ناوبری به ${destination.name} تنظیم شد.`);
        }}
      />

      {/* Active Route Status Card */}
      {activeRoute ? (
        <div className="bg-gradient-to-l from-slate-900 to-teal-950 text-white rounded-2xl p-6 space-y-4 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-teal-300">مسیر فعال فعلی</span>
            <span className="text-xs font-mono bg-teal-800/80 text-teal-100 px-2.5 py-1 rounded-full">
              {activeRoute.totalDistanceKm} کیلومتر · {activeRoute.totalDurationMin} دقیقه
            </span>
          </div>
          <div className="text-base font-bold">مبدا: {activeRoute.originLabel}</div>
          <div className="space-y-2 pt-2">
            <div className="text-xs font-semibold text-slate-300">توقف‌ها و مقصدها:</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {activeRoute.stops.map((stop, i) => (
                <div key={i} className="bg-white/10 border border-white/10 rounded-xl p-3 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-teal-600 text-white flex items-center justify-center text-[10px] font-mono">
                      {stop.order}
                    </span>
                    <span className="truncate">{stop.record.name}</span>
                  </div>
                  <div className="text-[11px] text-teal-200 font-mono">
                    {stop.record.city} · {stop.legDistanceKm} کیلومتر
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-amber-900 text-xs flex items-center justify-between">
          <span>هیچ مسیری فعال نیست. از تب «نقشه و مسیریابی» یا انتخاب مقصد زیر، مسیر جدید را آغاز کنید.</span>
        </div>
      )}

      {/* Quick Services Selector */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900">جستجوی سریع خدمات نزدیک در استان</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {services.map((s) => {
            const Icon = s.icon;
            const isSelected = selectedService === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedService(s.id as any)}
                className={`p-4 rounded-2xl border text-right transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected ? 'bg-teal-50 border-teal-600 text-teal-900 shadow-xs' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isSelected ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-700'}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">{s.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{s.count} ایستگاه فعال</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Nearby List */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 font-bold text-xs text-slate-900 flex items-center justify-between">
            <span>فهرست مراکز و ایستگاه‌های منتخب هرمزگان</span>
            <span className="text-xs font-mono text-teal-700">بروزرسانی زنده</span>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {records.slice(0, 5).map((rec) => (
              <div key={rec.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="space-y-1">
                  <div className="font-bold text-slate-900">{rec.name}</div>
                  <div className="text-slate-500 font-mono">{rec.city} · {rec.address || 'بافت شهری بندرعباس'}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectRouteDestination(rec);
                    handleSpeak(`مسیریابی به سمت ${rec.name} آغاز شد.`);
                  }}
                  className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  مسیریابی
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Hormozgan Speed Limits & Speed Camera Quick Voice Reference */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Camera className="w-4 h-4 text-red-600" />
              راهنمای صوتی سرعت مجاز محورهای هرمزگان و {toPersianDigits(HORMOZGAN_SPEED_CAMERAS.length)} دوربین کنترل سرعت
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              برای اعلام صوتی سرعت مجاز هر رده جاده‌ای روی کارت آن کلیک کنید. هشدار خودکار لحظه‌ای در تب «مسیریابی GPS زنده» فعال است.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {IRAN_ROAD_SPEED_RULES.map((rule) => (
            <button
              key={rule.id}
              type="button"
              onClick={() =>
                handleSpeak(
                  `سرعت مجاز در ${rule.roadTypeFa}: در روز ${rule.dayLimitKmh} و در شب ${rule.nightLimitKmh} کیلومتر بر ساعت. ${rule.noteFa}`
                )
              }
              className="text-right p-3.5 rounded-2xl border border-slate-200 hover:border-red-300 hover:bg-red-50/30 transition cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="w-10 h-10 rounded-full border-[3px] border-red-600 bg-white text-slate-950 text-xs font-black flex items-center justify-center tabular-nums">
                  {toPersianDigits(rule.dayLimitKmh)}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 tabular-nums">
                  شب: {toPersianDigits(rule.nightLimitKmh)}
                </span>
              </div>
              <div className="text-xs font-bold text-slate-900 leading-snug">{rule.roadTypeFa}</div>
              <div className="text-[11px] text-slate-500 leading-relaxed">{rule.noteFa}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Vehicle Diagnostics, Parts Replacement & Monthly Maintenance */}
      <VehicleCarePanel onSpeak={handleSpeak} />
    </div>
  );
}
