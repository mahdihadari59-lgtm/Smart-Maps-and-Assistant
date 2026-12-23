/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { Navigation, Volume2, Mic, MapPin, ShieldCheck, Play, Square, Layers, Sparkles, Radio, Sliders } from 'lucide-react';
import type { GeoRecord } from '../types/geo';
import type { DriverVoiceShortcut } from '../types/voiceShortcut';
import { auth } from '../lib/firebase';
import {
  executeDriverShortcut,
  matchDriverShortcut,
  subscribeDriverShortcuts,
} from '../lib/driverShortcuts';
import { DriverVoiceShortcutsPanel } from './DriverVoiceShortcutsPanel';
import {
  setActivePersianSpeechRate,
  speakPersianFluently,
  stopPersianSpeech,
} from '../utils/persianSpeech';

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
  const [speechLog, setSpeechLog] = useState<string>('دستیار صوتی رانندگی آماده است. برای فعال‌سازی کامل صدا، دکمه تست صوتی را فشار دهید.');
  const [speed, setSpeed] = useState<number>(45); // km/h
  const [voiceQuery, setVoiceQuery] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [radioPlaying, setRadioPlaying] = useState<boolean>(false);

  // Advanced settings
  const [speechRate, setSpeechRate] = useState<number>(1.0); // 0.75x to 1.75x
  const [equalizerMode, setEqualizerMode] = useState<'coastal' | 'bass' | 'pop' | 'acoustic'>('coastal');
  const [verifiedUid, setVerifiedUid] = useState<string | null>(
    auth.currentUser?.emailVerified ? auth.currentUser.uid : null
  );
  const [driverShortcuts, setDriverShortcuts] = useState<DriverVoiceShortcut[]>([]);
  const recognitionRef = useRef<{ stop?: () => void } | null>(null);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((user) => {
      setVerifiedUid(user?.emailVerified ? user.uid : null);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeDriverShortcuts(verifiedUid, setDriverShortcuts);
    return () => unsub();
  }, [verifiedUid]);

  // Geolocation watch for real-time GPS tracking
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
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [gpsActive]);

  useEffect(() => {
    setActivePersianSpeechRate(speechRate);
  }, [speechRate]);

  useEffect(() => {
    return () => {
      stopPersianSpeech();
    };
  }, []);

  const speakInstruction = (text: string) => {
    setSpeechLog(text);
    if (!voiceAssistantActive) return;

    void speakPersianFluently(text, {
      style: 'navigation',
      language: 'fa-IR',
      rate: Math.max(0.75, Math.min(1.75, speechRate)),
      pitch: 1.0,
      volume: 1.0,
      onError: (msg) => {
        console.warn('Persian speech synthesis warning:', msg);
      },
    });
  };

  const startNavigation = () => {
    if (!selectedDestination) return;
    setIsNavigating(true);
    setGpsActive(true);

    const safetyBroadcast = `مسیریابی هوشمند به سمت ${selectedDestination.name} آغاز شد. موقعیت GPS شما ثبت گردید. توصیه‌های ایمنی سفر در هرمزگان: بستن کمربند ایمنی، رعایت سرعت مجاز، و توجه به هشدارهای ترافیکی.`;
    speakInstruction(safetyBroadcast);
  };

  const stopNavigation = () => {
    setIsNavigating(false);
    setGpsActive(false);
    speakInstruction('مسیریابی به پایان رسید. از رعایت قوانین رانندگی سپاسگزاریم.');
  };

  const handleShortcutOrFallbackCommand = async (rawCommand: string) => {
    const trimmed = rawCommand.trim();
    if (!trimmed) return;

    const matched = matchDriverShortcut(trimmed, driverShortcuts);
    if (matched) {
      try {
        const resolution = await executeDriverShortcut({
          shortcut: matched.shortcut,
          lat: userLat,
          lon: userLon,
        });
        speakInstruction(resolution.spokenText);
        if (resolution.suggestedTarget) {
          const t = resolution.suggestedTarget;
          const existing = records.find(
            (r) => r.name.includes(t.name) || t.name.includes(r.name)
          );
          if (existing) {
            setSelectedDestination(existing);
          } else {
            setSelectedDestination({
              id: Date.now(),
              sourceId: `shortcut-${matched.shortcut.id}`,
              tableName: 'pois',
              name: t.name,
              address: t.city,
              description: resolution.headline,
              lat: t.lat,
              lon: t.lon,
              city: t.city,
              status: 'enriched',
              mapsUri: '',
            });
          }
        }
        return;
      } catch {
        // Fallback to rule matching below
      }
    }

    const q = trimmed.toLowerCase();
    let reply = `متوجه شدم: «${trimmed}». در حال بررسی مسیر در هرمزگان...`;

    if (q.includes('ترافیک') || q.includes('ترافیک سنگین')) {
      reply = 'وضعیت ترافیک روان است. دوربین‌های کنترل سرعت در محور بندرعباس فعال هستند.';
    } else if (q.includes('پمپ بنزین') || q.includes('سوخت')) {
      reply = 'نزدیک‌ترین جایگاه سوخت در بلوار ساحلی غدیر قرار دارد.';
    } else if (q.includes('موزیک') || q.includes('رادیو') || q.includes('آهنگ')) {
      reply = 'پخش رادیو بندر با اکولایزر فعال شد.';
      setRadioPlaying(true);
    }

    speakInstruction(reply);
  };

  const handleVoiceCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voiceQuery.trim()) return;
    const text = voiceQuery.trim();
    setVoiceQuery('');
    void handleShortcutOrFallbackCommand(text);
  };

  const startLiveSpeechRecognition = () => {
    type SpeechRecCtor = new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onstart: (() => void) | null;
      onresult: ((ev: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
      onerror: ((ev: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechLog('تشخیص گفتار مرورگر پشتیبانی نمی‌شود؛ دستور صوتی را تایپ کنید یا از میانبرهای صوتی استفاده نمایید.');
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // Ignore stop error
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'fa-IR';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      let finalTranscript = '';

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechLog('میکروفون فعال شد؛ فرمان صوتی خود را بیان کنید (مثلاً: پمپ بنزین نزدیک، اورژانس یا هواشناسی دریا).');
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) {
            finalTranscript += ` ${piece}`;
          } else {
            interim += piece;
          }
        }
        const combined = (finalTranscript || interim).trim();
        if (combined) {
          setVoiceQuery(combined);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setSpeechLog('دریافت صوت با مشکل مواجه شد؛ می‌توانید فرمان را در کادر متنی بنویسید یا از میانبرها استفاده کنید.');
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        const clean = finalTranscript.trim();
        if (clean) {
          void handleShortcutOrFallbackCommand(clean);
        }
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechLog('امکان راه‌اندازی میکروفون وجود ندارد.');
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 mb-2">
            <Navigation className="w-3.5 h-3.5 text-teal-700 animate-spin" />
            مسیریابی هوشمند GPS و دستیار صوتی رانندگی (با قابلیت شخصی‌سازی سرعت خوانش و اکولایزر)
          </div>
          <h2 className="text-xl font-bold text-slate-900">ناوبری لحظه‌به‌لحظه رانندگی و پخش تخصصی رادیو بندر</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            حل مشکل پخش صوتی با سیستم بازنشانی خودکار AudioContext و تنظیمات سرعت خوانش دستورات صوتی.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => speakInstruction('تست صوتی موفقیت‌آمیز بود. سیستم صوتی دستیار رانندگی فعال است.')}
            className="px-4 py-2 bg-teal-700 text-white rounded-xl text-xs font-bold hover:bg-teal-800 transition cursor-pointer shadow-sm"
          >
            🔊 تست فوری صوتی
          </button>
          <button
            type="button"
            onClick={() => setGpsActive(!gpsActive)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              gpsActive ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            <ShieldCheck className={`w-4 h-4 ${gpsActive ? 'text-emerald-600' : 'text-slate-400'}`} />
            {gpsActive ? 'GPS لحظه‌ای متصل' : 'فعال‌سازی GPS'}
          </button>
        </div>
      </div>

      <DriverVoiceShortcutsPanel
        userLat={userLat}
        userLon={userLon}
        speechRate={speechRate}
        onSpokenOutput={(text) => setSpeechLog(text)}
        onSelectTarget={(target) => {
          const existing = records.find(
            (r) => r.name.includes(target.name) || target.name.includes(r.name)
          );
          if (existing) {
            setSelectedDestination(existing);
          } else {
            setSelectedDestination({
              id: Date.now(),
              sourceId: `shortcut-${Date.now()}`,
              tableName: 'pois',
              name: target.name,
              address: target.city,
              description: `مقصد انتخاب‌شده از میانبر صوتی (${target.city})`,
              lat: target.lat,
              lon: target.lon,
              city: target.city,
              status: 'enriched',
              mapsUri: '',
            });
          }
          setIsNavigating(true);
          setGpsActive(true);
          speakInstruction(`مسیریابی هوشمند به سمت ${target.name} تنظیم شد.`);
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Destination Picker, Voice Assistant Settings & Radio Bandar Equalizer */}
        <div className="space-y-4 lg:col-span-1">
          {/* Destination Selector Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-700" />
              انتخاب مقصد ناوبری لحظه‌ای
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
                <div className="text-[11px] font-mono text-teal-700">
                  مختصات ثبت GPS: {userLat.toFixed(4)}°N, {userLon.toFixed(4)}°E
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
                  شروع مسیریابی لحظه‌ای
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

          {/* Advanced Speech Settings & Radio Bandar Equalizer Panel */}
          <div className="bg-gradient-to-l from-slate-950 via-teal-950 to-slate-900 text-white rounded-2xl p-5 space-y-4 shadow-lg border border-teal-500/30">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs font-bold flex items-center gap-2 text-teal-300">
                <Sliders className="w-4 h-4 text-teal-400" />
                تنظیمات پیشرفته صوتی و اکولایزر رادیو
              </span>
              <span className="text-[10px] font-mono bg-teal-500/20 text-teal-300 px-2 py-0.5 rounded-full font-bold">
                فعال
              </span>
            </div>

            {/* Speech Reading Speed Customization */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between font-medium text-slate-200">
                <span>سرعت خوانش دستورات صوتی:</span>
                <span className="font-mono font-bold text-teal-300">{speechRate}x</span>
              </div>
              <input
                type="range"
                min="0.75"
                max="1.75"
                step="0.05"
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="w-full accent-teal-400 cursor-pointer"
              />
            </div>

            {/* Radio Bandar Equalizer Presets */}
            <div className="space-y-2 text-xs pt-1">
              <span className="font-medium text-slate-200 block">اکولایزر صوتی رادیو بندر:</span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'coastal', label: '🌊 ساحلی (ملایم)' },
                  { id: 'bass', label: '🎸 بیس سنگین (بندری)' },
                  { id: 'pop', label: '🎵 پاپ شاد' },
                  { id: 'acoustic', label: '🎶 آکوستیک' },
                ].map((eq) => (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => setEqualizerMode(eq.id as any)}
                    className={`px-3 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer border ${
                      equalizerMode === eq.id
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
                        : 'bg-white/10 text-slate-200 border-white/10 hover:bg-white/20'
                    }`}
                  >
                    {eq.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Radio Player Toggle & Stream */}
            <div className="pt-2 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-red-500 animate-pulse" />
                <span className="text-xs font-bold">پخش رادیو بندر</span>
              </div>
              <button
                type="button"
                onClick={() => setRadioPlaying(!radioPlaying)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                  radioPlaying ? 'bg-red-600 text-white' : 'bg-white/10 text-slate-200'
                }`}
              >
                {radioPlaying ? 'توقف' : 'پخش'}
              </button>
            </div>

            {radioPlaying && (
              <div className="relative w-full h-28 bg-slate-900 rounded-xl overflow-hidden border border-slate-800">
                <iframe
                  className="absolute inset-0 w-full h-full"
                  src="https://www.youtube.com/embed/live_stream?channel=UC_x5XG1OV2P6uZZ5FSM9Ttw&autoplay=1"
                  title="Radio Bandar Equalizer Stream"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            )}
          </div>

          {/* Voice Assistant UI Overlay Panel */}
          <div className="bg-gradient-to-l from-slate-900 via-teal-950 to-slate-950 text-white rounded-2xl p-5 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isListening ? 'bg-red-500 animate-ping' : 'bg-teal-600/50 animate-pulse'}`}>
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

            {/* Speech Log Box */}
            <div className="bg-white/10 border border-white/10 rounded-xl p-3.5 space-y-2">
              <div className="text-[11px] text-teal-300 font-medium flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 animate-bounce" />
                  راهنمای لحظه به لحظه راننده:
                </span>
                <button
                  type="button"
                  onClick={() => speakInstruction(speechLog)}
                  className="text-[10px] bg-teal-600/50 hover:bg-teal-600 px-2 py-0.5 rounded text-white cursor-pointer"
                >
                  تکرار صوت
                </button>
              </div>
              <p className="text-xs text-slate-100 leading-relaxed font-medium">{speechLog}</p>
            </div>

            {/* Voice Input Query Form */}
            <form onSubmit={handleVoiceCommandSubmit} className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={voiceQuery}
                  onChange={(e) => setVoiceQuery(e.target.value)}
                  placeholder="دستور صوتی (مثلاً: رادیو بندر)..."
                  className="flex-1 bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="button"
                  onClick={startLiveSpeechRecognition}
                  title="میکروفون صوتی"
                  className={`p-2.5 rounded-xl text-white transition cursor-pointer ${
                    isListening ? 'bg-red-600 animate-pulse' : 'bg-teal-700 hover:bg-teal-600'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>
                <button
                  type="submit"
                  className="p-2.5 bg-cyan-600 hover:bg-cyan-500 rounded-xl text-white transition cursor-pointer"
                  title="ارسال"
                >
                  <Sparkles className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Live GPS Positioning Map Canvas */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs flex flex-col">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-teal-700" />
              نقشه آنلاین ناوبری و موقعیت‌یابی لحظه‌ای GPS (Hormozgan GPS Canvas)
            </div>
            <div className="text-[11px] font-mono text-slate-500">
              موقعیت کنونی شما: {userLat.toFixed(4)}°N, {userLon.toFixed(4)}°E
            </div>
          </div>

          {/* Simulated Interactive Map View */}
          <div className="relative w-full h-[500px] bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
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
              <div className="w-12 h-12 rounded-full bg-teal-500/30 animate-ping absolute"></div>
              <div className="w-9 h-9 rounded-full bg-teal-600 text-white flex items-center justify-center shadow-lg border-2 border-white z-10">
                <Navigation className="w-4 h-4 rotate-45" />
              </div>
              <div className="bg-slate-900/90 text-white text-[10px] font-bold px-2 py-0.5 rounded mt-1 shadow-md whitespace-nowrap">
                موقعیت لحظه‌ای GPS شما
              </div>
            </div>

            {/* Destination Pin */}
            {selectedDestination && (
              <div className="absolute top-[100px] left-[720px] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer">
                <div className="w-9 h-9 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg border-2 border-white z-10 animate-bounce">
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
