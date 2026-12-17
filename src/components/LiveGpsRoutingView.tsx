/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Navigation, Compass, Volume2, Mic, MapPin, AlertTriangle, ShieldCheck, Play, Square, RefreshCw, Layers } from 'lucide-react';
import type { GeoRecord } from '../types/geo';

interface LiveGpsRoutingViewProps {
  records: GeoRecord[];
}

export function LiveGpsRoutingView({ records }: LiveGpsRoutingViewProps) {
  const [userLat, setUserLat] = useState<number>(27.1832);
  const [userLon, setUserLon] = useState<number>(56.2666);
  const [gpsActive, setGpsActive] = useState<boolean>(false);
  const [selectedDestination, setSelectedDestination] = useState<GeoRecord | null>(records[0] || null);
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [voiceAssistantActive, setVoiceAssistantActive] = useState<boolean>(true);
  const [speechLog, setSpeechLog] = useState<string>('دستیار صوتی رانندگی آماده است. مقصد خود را انتخاب کنید و دکمه شروع مسیریابی را بزنید.');
  const [speed, setSpeed] = useState<number>(45); // km/h

  // Geolocation watch
  useEffect(() => {
    if (!gpsActive) return;
    if ('geolocation' in navigator) {
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setUserLat(pos.coords.latitude);
          setUserLon(pos.coords.longitude);
          if (pos.coords.speed !== null) {
            setSpeed(Math.round(pos.coords.speed * 3.6)); // m/s to km/h
          }
        },
        (err) => {
          console.warn('Geolocation warning, using Hormozgan default anchor:', err.message);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [gpsActive]);

  const speakInstruction = (text: string) => {
    setSpeechLog(text);
    if (voiceAssistantActive && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Stop any ongoing speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'fa-IR';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  const startNavigation = () => {
    if (!selectedDestination) return;
    setIsNavigating(true);
    setGpsActive(true);

    // Comprehensive safety recommendations and road condition audio broadcast on start
    const safetyBroadcast = `مسیریابی زنده به سمت ${selectedDestination.name} آغاز شد. توصیه‌های ایمنی سفر در محورهای استان هرمزگان: بستن کمربند ایمنی، رعایت فاصله طولی در محورهای ساحلی، توجه به اخطارهای دوربین‌های کنترل سرعت، و احتیاط در محدوده‌های حادثه‌خیز بندرعباس به میناب. وضعیت جاده‌ها: ترافیک روان، هوا پایدار و سرعت مجاز برقرار است.`;
    speakInstruction(safetyBroadcast);
  };

  const stopNavigation = () => {
    setIsNavigating(false);
    setGpsActive(false);
    speakInstruction('مسیریابی به پایان رسید. از رعایت قوانین رانندگی سپاسگزاریم.');
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 mb-2">
            <Navigation className="w-3.5 h-3.5 text-teal-700 animate-spin" />
            نقشه مسیریابی GPS و مکان‌یابی زنده (Live GPS Navigation & Voice Assistant)
          </div>
          <h2 className="text-xl font-bold text-slate-900">ناوبری هوشمند آنلاین با دستیار صوتی رانندگی روی نقشه هرمزگان</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            پخش خودکار صوتی توصیه‌های ایمنی و وضعیت جاده‌ها، ردیابی زنده و راهنمای لحظه‌ای.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGpsActive(!gpsActive)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              gpsActive ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            <ShieldCheck className={`w-4 h-4 ${gpsActive ? 'text-emerald-600' : 'text-slate-400'}`} />
            {gpsActive ? 'GPS زنده متصل است' : 'فعال‌سازی GPS دستگاه'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Destination Picker & Voice Assistant Panel */}
        <div className="space-y-4 lg:col-span-1">
          {/* Destination Selector Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-700" />
              انتخاب مقصد ناوبری
            </h3>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">مقصد (مکان یا کسب‌وکار ثبت‌شده):</label>
              <select
                value={selectedDestination?.id || ''}
                onChange={(e) => {
                  const found = records.find(r => r.id === Number(e.target.value));
                  if (found) setSelectedDestination(found);
                }}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.city})
                  </option>
                ))}
              </select>
            </div>

            {selectedDestination && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="font-bold text-slate-900">{selectedDestination.name}</div>
                <div className="text-slate-600 font-mono">شهر: {selectedDestination.city}</div>
                <div className="text-slate-500">{selectedDestination.address || 'مختصات ثبت‌شده در نقشه'}</div>
                <div className="text-[11px] font-mono text-teal-700">
                  مختصات: {selectedDestination.lat.toFixed(4)}, {selectedDestination.lon.toFixed(4)}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              {!isNavigating ? (
                <button
                  type="button"
                  onClick={startNavigation}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl text-xs transition-colors shadow-sm cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  شروع مسیریابی و پخش توصیه‌های ایمنی
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopNavigation}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current" />
                  پایان ناوبری
                </button>
              )}
            </div>
          </div>

          {/* Voice Assistant UI Overlay Panel */}
          <div className="bg-gradient-to-l from-slate-900 via-teal-950 to-slate-950 text-white rounded-2xl p-5 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-teal-600/50 flex items-center justify-center animate-pulse">
                  <Mic className="w-4 h-4 text-teal-300" />
                </div>
                <span className="text-xs font-bold">دستیار صوتی هوشمند رانندگی</span>
              </div>
              <button
                type="button"
                onClick={() => setVoiceAssistantActive(!voiceAssistantActive)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                  voiceAssistantActive ? 'bg-teal-700 text-white' : 'bg-white/10 text-slate-300'
                }`}
              >
                {voiceAssistantActive ? 'صدا روشن' : 'صدا خاموش'}
              </button>
            </div>

            <div className="bg-white/10 border border-white/10 rounded-xl p-3.5 space-y-2">
              <div className="text-[11px] text-teal-300 font-medium flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 animate-bounce" />
                پخش صوتی خودکار توصیه‌ها و وضعیت جاده:
              </div>
              <p className="text-xs text-slate-100 leading-relaxed font-medium">{speechLog}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1 text-center">
              <div className="bg-white/10 rounded-xl p-3 border border-white/10">
                <div className="text-[10px] text-slate-300">سرعت لحظه‌ای GPS</div>
                <div className="text-xl font-bold font-mono text-teal-300 mt-1">{speed} <span className="text-xs font-normal">km/h</span></div>
              </div>
              <div className="bg-white/10 rounded-xl p-3 border border-white/10">
                <div className="text-[10px] text-slate-300">وضعیت خطوط</div>
                <div className="text-sm font-bold text-emerald-400 mt-2">روان و عادی</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live GPS Positioning Map Canvas */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs flex flex-col">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-teal-700" />
              نقشه آنلاین ناوبری و موقعیت‌یابی زنده (Hormozgan GPS Canvas)
            </div>
            <div className="text-[11px] font-mono text-slate-500">
              موقعیت شما: {userLat.toFixed(4)}°N, {userLon.toFixed(4)}°E
            </div>
          </div>

          {/* Simulated Interactive Map View */}
          <div className="relative w-full h-[460px] bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
            {/* Map Background Grid / Styling */}
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px]"></div>

            {/* Simulated Route Line SVG */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M 120 380 Q 280 200 420 140 T 720 100"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray="8 4"
                className="animate-pulse"
              />
            </svg>

            {/* User GPS Pin */}
            <div className="absolute top-[380px] left-[120px] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer">
              <div className="w-10 h-10 rounded-full bg-teal-500/30 animate-ping absolute"></div>
              <div className="w-8 h-8 rounded-full bg-teal-600 text-white flex items-center justify-center shadow-lg border-2 border-white z-10">
                <Navigation className="w-4 h-4 rotate-45" />
              </div>
              <div className="bg-slate-900/90 text-white text-[10px] font-bold px-2 py-0.5 rounded mt-1 shadow-md whitespace-nowrap">
                موقعیت شما (GPS)
              </div>
            </div>

            {/* Destination Pin */}
            {selectedDestination && (
              <div className="absolute top-[100px] left-[720px] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer">
                <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg border-2 border-white z-10 animate-bounce">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="bg-slate-900/90 text-white text-[10px] font-bold px-2 py-0.5 rounded mt-1 shadow-md whitespace-nowrap max-w-[150px] truncate">
                  {selectedDestination.name}
                </div>
              </div>
            )}

            {/* Floating Navigation HUD Overlay */}
            <div className="absolute bottom-4 right-4 left-4 bg-slate-950/90 backdrop-blur-md border border-slate-800 text-white rounded-2xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold text-lg">
                  ⬅️
                </div>
                <div>
                  <div className="text-xs text-teal-300 font-semibold">بلوار اصلی پیامبر اعظم</div>
                  <div className="text-sm font-bold">۲۰۰ متر جلوتر به سمت چپ بپیچید</div>
                </div>
              </div>
              <div className="text-left font-mono shrink-0">
                <div className="text-lg font-extrabold text-teal-300">۴.۲ کیلومتر</div>
                <div className="text-[10px] text-slate-400">۸ دقیقه تا مقصد</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
