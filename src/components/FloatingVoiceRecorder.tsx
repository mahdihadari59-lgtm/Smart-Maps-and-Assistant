/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  LocateFixed,
  MapPin,
  Mic,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Send,
  Siren,
  Square,
  ThumbsUp,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { HORMOZGAN_ACCIDENT_AXES_2025 } from '../data/hormozganAccidents2025.ts';
import {
  confirmVoiceReport,
  createVoiceReport,
  deleteVoiceReport,
  fetchVoiceAudioClip,
  resolveVoiceReport,
} from '../lib/voiceReports.ts';
import {
  TRAFFIC_REPORT_TYPE_META,
  TRAFFIC_SEVERITY_META,
  type TrafficReportSeverity,
  type TrafficReportType,
} from '../types/trafficReport.ts';
import { VOICE_REPORT_BOUNDS, type VoiceReport } from '../types/voiceReport.ts';

interface FloatingVoiceRecorderProps {
  voiceReports: VoiceReport[];
  loading: boolean;
  error: string | null;
  onFocusVoiceOnMap: (report: VoiceReport) => void;
  externalOpenRequest?: { tab: 'record' | 'feed'; nonce: number } | null;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const VOICE_CATEGORIES: TrafficReportType[] = [
  'accident',
  'crisis',
  'road_closure',
  'congestion',
  'speed_trap',
  'hazard',
];
const SEVERITIES: TrafficReportSeverity[] = ['low', 'medium', 'high', 'critical'];

function formatSeconds(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function formatRelativeTime(ms: number): string {
  const diffMin = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (diffMin < 1) return 'لحظاتی پیش';
  if (diffMin < 60) return `${diffMin} دقیقه پیش`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ساعت پیش`;
  return new Date(ms).toLocaleDateString('fa-IR');
}

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function buildDefaultVoiceTitle(type: TrafficReportType, axisLabel: string): string {
  switch (type) {
    case 'accident':
      return `گزارش صوتی تصادف — ${axisLabel}`;
    case 'crisis':
      return `هشدار صوتی بحران جاده‌ای — ${axisLabel}`;
    case 'road_closure':
      return `گزارش صوتی مسدودی — ${axisLabel}`;
    case 'speed_trap':
      return `گزارش صوتی دوربین سرعت — ${axisLabel}`;
    case 'congestion':
      return `گزارش صوتی ترافیک — ${axisLabel}`;
    case 'hazard':
      return `گزارش صوتی خطر جاده — ${axisLabel}`;
  }
}

export function FloatingVoiceRecorder({
  voiceReports,
  loading,
  error,
  onFocusVoiceOnMap,
  externalOpenRequest = null,
}: FloatingVoiceRecorderProps) {
  const { user, signInWithGoogle } = useAuth();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'record' | 'feed'>('record');

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(14).fill(12));
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [audioSizeBytes, setAudioSizeBytes] = useState<number>(0);
  const [recordedMime, setRecordedMime] = useState<string>('audio/webm');
  const [recordedDurationSec, setRecordedDurationSec] = useState<number>(0);

  // Metadata state
  const [type, setType] = useState<TrafficReportType>('accident');
  const [severity, setSeverity] = useState<TrafficReportSeverity>('critical');
  const [selectedAxisId, setSelectedAxisId] = useState<string>(HORMOZGAN_ACCIDENT_AXES_2025[0].id);
  const [title, setTitle] = useState<string>(() =>
    buildDefaultVoiceTitle('accident', HORMOZGAN_ACCIDENT_AXES_2025[0].shortNameFa)
  );
  const [titleTouched, setTitleTouched] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lon: number }>({
    lat: HORMOZGAN_ACCIDENT_AXES_2025[0].hotspot.lat,
    lon: HORMOZGAN_ACCIDENT_AXES_2025[0].hotspot.lon,
  });
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Feed playback & filter state
  const [feedFilter, setFeedFilter] = useState<'all' | 'crisis' | 'closure' | 'other'>('all');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Refs for cleanup
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const elapsedRef = useRef(0);

  const selectedAxis = useMemo(
    () => HORMOZGAN_ACCIDENT_AXES_2025.find((a) => a.id === selectedAxisId) ?? null,
    [selectedAxisId]
  );

  const crisisVoiceCount = useMemo(
    () =>
      voiceReports.filter(
        (r) => r.type === 'accident' || r.type === 'crisis' || r.severity === 'critical'
      ).length,
    [voiceReports]
  );

  const filteredFeed = useMemo(() => {
    return voiceReports.filter((r) => {
      if (feedFilter === 'all') return true;
      if (feedFilter === 'crisis') {
        return r.type === 'accident' || r.type === 'crisis' || r.severity === 'critical';
      }
      if (feedFilter === 'closure') return r.type === 'road_closure';
      return r.type !== 'accident' && r.type !== 'crisis' && r.type !== 'road_closure';
    });
  }, [voiceReports, feedFilter]);

  const stopTracksAndTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore already stopped
      }
      recognitionRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setLevels(Array(14).fill(12));
  }, []);

  useEffect(() => {
    if (!externalOpenRequest) return;
    setTab(externalOpenRequest.tab);
    setOpen(true);
  }, [externalOpenRequest]);

  useEffect(() => {
    return () => {
      stopTracksAndTimers();
      playbackAudioRef.current?.pause();
    };
  }, [stopTracksAndTimers]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const startRecording = async () => {
    setFeedback(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setFeedback({
        kind: 'err',
        text: 'مرورگر شما اجازه یا قابلیت ضبط صدا از میکروفون را ندارد.',
      });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      elapsedRef.current = 0;
      setElapsedSec(0);
      setAudioDataUrl(null);
      setAudioSizeBytes(0);
      setIsPaused(false);

      // Start Web Audio waveform visualizer
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 32;
        const src = ctx.createMediaStreamSource(stream);
        src.connect(analyser);
        audioCtxRef.current = ctx;
        const data = new Uint8Array(analyser.frequencyBinCount);

        const draw = () => {
          analyser.getByteFrequencyData(data);
          const next = Array.from({ length: 14 }, (_, i) => {
            const val = data[i % data.length] ?? 0;
            return Math.max(12, Math.min(100, Math.round((val / 255) * 100)));
          });
          setLevels(next);
          rafRef.current = window.requestAnimationFrame(draw);
        };
        rafRef.current = window.requestAnimationFrame(draw);
      } catch {
        // Visualizer is optional; recording proceeds without it
      }

      const preferredMime = pickSupportedMimeType();
      const options: MediaRecorderOptions = preferredMime
        ? { mimeType: preferredMime, audioBitsPerSecond: 24000 }
        : { audioBitsPerSecond: 24000 };
      const recorder = new MediaRecorder(stream, options);
      const effectiveMime = recorder.mimeType || preferredMime || 'audio/webm';
      setRecordedMime(effectiveMime);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: effectiveMime });
        const finalDuration = Math.max(1, elapsedRef.current);
        setRecordedDurationSec(finalDuration);
        setAudioSizeBytes(blob.size);
        stopTracksAndTimers();
        setIsRecording(false);
        setIsPaused(false);

        if (blob.size > VOICE_REPORT_BOUNDS.maxAudioBytes) {
          setFeedback({
            kind: 'err',
            text: `حجم ضبط (${Math.round(blob.size / 1024)} KB) بیشتر از سقف ۴۸۰ کیلوبایت پایگاه داده است. لطفاً کوتاه‌تر ضبط کنید.`,
          });
          return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            setAudioDataUrl(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start(500);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);

      // Start optional live Persian transcription via Web Speech API
      const SpeechRec = (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionInstance;
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
        }
      ).SpeechRecognition ||
        (
          window as unknown as {
            webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
          }
        ).webkitSpeechRecognition;

      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = 'fa-IR';
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (event) => {
            const parts: string[] = [];
            for (let i = 0; i < event.results.length; i += 1) {
              const item = event.results[i];
              if (item?.[0]?.transcript) {
                parts.push(item[0].transcript);
              }
            }
            const text = parts.join(' ').trim();
            if (text) setTranscript(text.slice(0, VOICE_REPORT_BOUNDS.transcriptMax));
          };
          rec.onerror = () => {
            // Silently ignore speech-to-text failures while audio keeps recording
          };
          rec.start();
          recognitionRef.current = rec;
        } catch {
          // Speech recognition optional
        }
      }

      timerRef.current = window.setInterval(() => {
        if (mediaRecorderRef.current?.state === 'recording') {
          elapsedRef.current += 1;
          setElapsedSec(elapsedRef.current);
          if (elapsedRef.current >= VOICE_REPORT_BOUNDS.recommendedMaxDurationSec) {
            mediaRecorderRef.current.stop();
          }
        }
      }, 1000);
    } catch {
      stopTracksAndTimers();
      setIsRecording(false);
      setFeedback({
        kind: 'err',
        text: 'دسترسی به میکروفون رد شد. لطفاً مجوز میکروفون مرورگر را فعال کنید.',
      });
    }
  };

  const togglePauseRecording = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording' && typeof rec.pause === 'function') {
      rec.pause();
      setIsPaused(true);
    } else if (rec.state === 'paused' && typeof rec.resume === 'function') {
      rec.resume();
      setIsPaused(false);
    }
  };

  const stopRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    } else {
      stopTracksAndTimers();
      setIsRecording(false);
    }
  };

  const resetRecording = () => {
    setAudioDataUrl(null);
    setAudioSizeBytes(0);
    setRecordedDurationSec(0);
    setElapsedSec(0);
    elapsedRef.current = 0;
    setFeedback(null);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setFeedback({ kind: 'err', text: 'مرورگر از GPS پشتیبانی نمی‌کند.' });
      return;
    }
    setLocating(true);
    setFeedback(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = Number(
          Math.min(
            VOICE_REPORT_BOUNDS.maxLat,
            Math.max(VOICE_REPORT_BOUNDS.minLat, pos.coords.latitude)
          ).toFixed(5)
        );
        const lon = Number(
          Math.min(
            VOICE_REPORT_BOUNDS.maxLon,
            Math.max(VOICE_REPORT_BOUNDS.minLon, pos.coords.longitude)
          ).toFixed(5)
        );
        setCoords({ lat, lon });
        setFeedback({ kind: 'ok', text: 'موقعیت GPS فعلی روی گزارش صوتی تنظیم شد.' });
      },
      () => {
        setLocating(false);
        setFeedback({ kind: 'err', text: 'دریافت موقعیت GPS ناموفق بود.' });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleDownloadLocal = () => {
    if (!audioDataUrl) return;
    const ext = recordedMime.includes('mp4') ? 'm4a' : recordedMime.includes('ogg') ? 'ogg' : 'webm';
    const a = document.createElement('a');
    a.href = audioDataUrl;
    a.download = `hormozgan-voice-report-${Date.now()}.${ext}`;
    a.click();
  };

  const handleSubmitVoiceReport = async () => {
    setFeedback(null);
    if (!user) {
      setFeedback({ kind: 'err', text: 'برای ارسال مستقیم به دیتابیس ابتدا با گوگل وارد شوید.' });
      return;
    }
    if (!audioDataUrl) {
      setFeedback({ kind: 'err', text: 'ابتدا پیام صوتی یا مکالمه را ضبط کنید.' });
      return;
    }

    setSubmitting(true);
    try {
      await createVoiceReport({
        type,
        severity,
        title: title.trim() || buildDefaultVoiceTitle(type, selectedAxis?.shortNameFa ?? 'بندرعباس'),
        transcript,
        city: selectedAxis?.shortNameFa ?? 'بندرعباس',
        lat: coords.lat,
        lon: coords.lon,
        durationSec: recordedDurationSec || elapsedSec || 1,
        mimeType: recordedMime,
        audioDataUrl,
        audioSizeBytes: Math.max(100, audioSizeBytes),
      });
      setFeedback({
        kind: 'ok',
        text: 'گزارش صوتی مستقیماً در پایگاه داده ثبت شد و روی لایه صوتی نقشه فعال گردید.',
      });
      setAudioDataUrl(null);
      setAudioSizeBytes(0);
      setTranscript('');
      setTitleTouched(false);
      setTab('feed');
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'ثبت گزارش صوتی ناموفق بود.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlayVoice = async (report: VoiceReport) => {
    if (playingId === report.id) {
      playbackAudioRef.current?.pause();
      setPlayingId(null);
      return;
    }

    playbackAudioRef.current?.pause();
    setLoadingAudioId(report.id);
    setFeedback(null);
    try {
      const dataUrl = await fetchVoiceAudioClip(report.id);
      const audio = new Audio(dataUrl);
      audio.onended = () => setPlayingId(null);
      audio.onerror = () => {
        setPlayingId(null);
        setFeedback({ kind: 'err', text: 'پخش فایل صوتی در این مرورگر ممکن نشد.' });
      };
      playbackAudioRef.current = audio;
      await audio.play();
      setPlayingId(report.id);
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'خطا در دریافت فایل صوتی از دیتابیس.',
      });
    } finally {
      setLoadingAudioId(null);
    }
  };

  const handleConfirm = async (voiceId: string) => {
    if (!user) {
      setFeedback({ kind: 'err', text: 'برای تأیید گزارش صوتی ابتدا با گوگل وارد شوید.' });
      return;
    }
    setActionBusyId(voiceId);
    try {
      const outcome = await confirmVoiceReport(voiceId);
      setFeedback({
        kind: 'ok',
        text: outcome === 'already_confirmed' ? 'قبلاً تأیید کرده‌اید.' : 'تأیید شما ثبت شد.',
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'خطا در تأیید گزارش صوتی.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleResolve = async (voiceId: string) => {
    setActionBusyId(voiceId);
    try {
      await resolveVoiceReport(voiceId);
      setFeedback({ kind: 'ok', text: 'گزارش صوتی به حالت رفع‌شده تغییر یافت.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'خطا در بستن گزارش صوتی.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDelete = async (voiceId: string) => {
    if (playingId === voiceId) {
      playbackAudioRef.current?.pause();
      setPlayingId(null);
    }
    setActionBusyId(voiceId);
    try {
      await deleteVoiceReport(voiceId);
      setFeedback({ kind: 'ok', text: 'گزارش صوتی و فایل ضبط‌شده حذف شدند.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'خطا در حذف گزارش صوتی.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <>
      {/* Global Floating Voice Report Button (bottom-right, clear of PopupModalManager dock at bottom-left) */}
      <div
        className="fixed bottom-24 right-4 sm:bottom-6 sm:right-6 z-40 group"
        dir="rtl"
      >
        {/* Ambient Breathing Aura */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-1.5 rounded-full blur-xl transition-all duration-500 ease-out group-hover:-inset-2.5 group-hover:opacity-95 group-hover:blur-2xl ${
            crisisVoiceCount > 0
              ? 'bg-gradient-to-l from-rose-500/80 via-fuchsia-500/70 to-amber-500/60 animate-ambient-breathe'
              : 'bg-gradient-to-l from-fuchsia-500/65 via-purple-500/60 to-rose-500/55 animate-ambient-breathe'
          }`}
        />

        <button
          type="button"
          data-testid="floating-voice-report-btn"
          aria-label="ضبط گزارش صوتی و بحران‌های جاده‌ای"
          onClick={() => setOpen(true)}
          className="relative overflow-hidden inline-flex items-center gap-3 pl-4.5 pr-3 py-3 rounded-full bg-gradient-to-l from-fuchsia-700 via-purple-700 to-rose-700 hover:from-fuchsia-600 hover:via-purple-600 hover:to-rose-600 text-white shadow-[0_14px_34px_-8px_rgba(162,28,175,0.6)] hover:shadow-[0_20px_42px_-8px_rgba(225,29,72,0.68)] ring-2 ring-white/85 hover:ring-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:scale-[1.04] active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fuchsia-400/70 cursor-pointer"
        >
          {/* Specular Sheen Sweep on Hover */}
          <span
            aria-hidden="true"
            className="group-hover-sheen pointer-events-none absolute inset-y-0 -right-1/2 w-1/2 bg-gradient-to-l from-transparent via-white/30 to-transparent"
          />

          {/* Layered Sonar Pulse Emblem */}
          <span className="relative flex items-center justify-center w-9 h-9 rounded-full bg-white/18 backdrop-blur-xs ring-1 ring-white/35 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 group-hover:bg-white/25">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 rounded-full border border-rose-200/80 ${
                crisisVoiceCount > 0 ? 'animate-sonar-ring-urgent' : 'animate-sonar-ring'
              }`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full bg-fuchsia-300/35 animate-sonar-ring-delayed"
            />
            <Mic className="w-5 h-5 relative z-10 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:-rotate-6 drop-shadow-xs" />
          </span>

          <span className="relative z-10 flex flex-col items-start text-right leading-tight">
            <span className="text-xs font-extrabold whitespace-nowrap tracking-tight flex items-center gap-1.5">
              <span>گزارش صوتی / ضبط</span>
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full transition-transform duration-300 group-hover:scale-125 ${
                  crisisVoiceCount > 0 ? 'bg-amber-300 animate-pulse' : 'bg-emerald-300'
                }`}
              />
            </span>
            <span className="text-[10px] text-fuchsia-100/95 font-mono transition-colors duration-300 group-hover:text-white">
              {voiceReports.length} صوت فعال
              {crisisVoiceCount > 0 ? ` · ${crisisVoiceCount} بحران` : ''}
            </span>
          </span>
        </button>
      </div>

      {/* Voice Recorder & Live Voice Reports Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4"
          dir="rtl"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="voice-recorder-title"
            data-testid="floating-voice-recorder-modal"
            className="w-full max-w-2xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-purple-200 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-l from-slate-950 via-purple-950 to-rose-950 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-fuchsia-600/90 flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 id="voice-recorder-title" className="text-sm sm:text-base font-extrabold truncate">
                    لایه صوتی هرمزگان — ضبط گزارشات و مکالمات بحران
                  </h2>
                  <p className="text-[11px] text-fuchsia-200 truncate">
                    اتصال مستقیم به پایگاه داده ابری (Firestore) با پخش زنده روی نقشه
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="px-5 pt-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
              <button
                type="button"
                data-testid="voice-tab-record"
                onClick={() => setTab('record')}
                className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border-b-2 transition cursor-pointer inline-flex items-center gap-1.5 ${
                  tab === 'record'
                    ? 'bg-white text-purple-800 border-purple-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                ضبط گزارش / مکالمه
              </button>
              <button
                type="button"
                data-testid="voice-tab-feed"
                onClick={() => setTab('feed')}
                className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border-b-2 transition cursor-pointer inline-flex items-center gap-1.5 ${
                  tab === 'feed'
                    ? 'bg-white text-rose-700 border-rose-600'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                گزارشات صوتی زنده
                <span className="text-[10px] font-mono bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded-full">
                  {voiceReports.length}
                </span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {feedback && (
                <div
                  role="status"
                  className={`flex items-center gap-2 text-xs px-3.5 py-2.5 rounded-xl border font-medium ${
                    feedback.kind === 'ok'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  {feedback.kind === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              {error && (
                <div className="text-xs px-3.5 py-2 rounded-xl border bg-amber-50 text-amber-900 border-amber-200">
                  خطا در همگام‌سازی گزارش‌های صوتی: {error}
                </div>
              )}

              {tab === 'record' ? (
                <div className="space-y-4">
                  {!user && (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-xs text-amber-900">
                      <span>برای ذخیره مستقیم فایل صوتی در دیتابیس ابتدا با گوگل وارد شوید.</span>
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-lg font-bold cursor-pointer"
                      >
                        ورود با گوگل
                      </button>
                    </div>
                  )}

                  {/* Recorder Deck */}
                  <div className="bg-slate-950 text-white rounded-2xl p-4 sm:p-5 space-y-4 border border-purple-800/60">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-bold">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            isRecording && !isPaused
                              ? 'bg-rose-500 animate-pulse'
                              : isPaused
                                ? 'bg-amber-400'
                                : audioDataUrl
                                  ? 'bg-emerald-400'
                                  : 'bg-slate-500'
                          }`}
                        />
                        {isRecording
                          ? isPaused
                            ? 'ضبط متوقف (مکث)'
                            : 'در حال ضبط صدا و رونویسی فارسی...'
                          : audioDataUrl
                            ? 'فایل صوتی آماده ارسال است'
                            : 'آماده ضبط گزارش تصادف یا مکالمه جاده‌ای'}
                      </span>
                      <span className="font-mono text-sm font-extrabold text-amber-300" dir="ltr">
                        {formatSeconds(isRecording ? elapsedSec : recordedDurationSec)} /{' '}
                        {formatSeconds(VOICE_REPORT_BOUNDS.recommendedMaxDurationSec)}
                      </span>
                    </div>

                    {/* Live Waveform Bars */}
                    <div className="h-14 flex items-center justify-center gap-1.5 bg-slate-900/90 rounded-xl px-4">
                      {levels.map((lvl, idx) => (
                        <div
                          key={idx}
                          className={`w-2 rounded-full transition-all duration-100 ${
                            isRecording && !isPaused
                              ? 'bg-gradient-to-t from-purple-500 via-fuchsia-400 to-amber-300'
                              : audioDataUrl
                                ? 'bg-emerald-500/70'
                                : 'bg-slate-700'
                          }`}
                          style={{ height: `${Math.max(12, isRecording && !isPaused ? lvl : audioDataUrl ? 28 + (idx % 3) * 14 : 14)}%` }}
                        />
                      ))}
                    </div>

                    {/* Recording Controls */}
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      {!isRecording && !audioDataUrl && (
                        <button
                          type="button"
                          data-testid="voice-start-recording"
                          onClick={() => void startRecording()}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-lg cursor-pointer"
                        >
                          <Mic className="w-4 h-4" />
                          شروع ضبط مکالمه / گزارش
                        </button>
                      )}

                      {isRecording && (
                        <>
                          <button
                            type="button"
                            onClick={togglePauseRecording}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
                          >
                            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                            {isPaused ? 'ادامه ضبط' : 'مکث'}
                          </button>
                          <button
                            type="button"
                            data-testid="voice-stop-recording"
                            onClick={stopRecording}
                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-white text-slate-950 hover:bg-slate-100 text-xs font-extrabold cursor-pointer"
                          >
                            <Square className="w-3.5 h-3.5 fill-rose-600 text-rose-600" />
                            پایان ضبط
                          </button>
                        </>
                      )}

                      {audioDataUrl && !isRecording && (
                        <div className="w-full space-y-2.5">
                          <audio controls src={audioDataUrl} className="w-full h-10 rounded-lg" />
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                            <span className="font-mono">
                              حجم فشرده: {Math.max(1, Math.round(audioSizeBytes / 1024))} KB / ۴۸۰ KB
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleDownloadLocal}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                دانلود فایل
                              </button>
                              <button
                                type="button"
                                onClick={resetRecording}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                ضبط مجدد
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Category & Severity */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-700">نوع حادثه / بحران</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {VOICE_CATEGORIES.map((item) => {
                          const meta = TRAFFIC_REPORT_TYPE_META[item];
                          const active = type === item;
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => {
                                setType(item);
                                if (item === 'crisis' || item === 'road_closure') setSeverity('critical');
                                if (!titleTouched) {
                                  setTitle(
                                    buildDefaultVoiceTitle(
                                      item,
                                      selectedAxis?.shortNameFa ?? 'بندرعباس'
                                    )
                                  );
                                }
                              }}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                active
                                  ? 'bg-purple-800 text-white border-purple-800'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {meta.labelFa}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-700">سطح فوریت</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {SEVERITIES.map((s) => {
                          const meta = TRAFFIC_SEVERITY_META[s];
                          const active = severity === s;
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setSeverity(s)}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                active
                                  ? `${meta.badgeClass} ring-2 ring-slate-900/10`
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {meta.labelFa}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Axis + GPS */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="voice-axis-select" className="text-[11px] font-bold text-slate-700">
                        محور جاده‌ای هرمزگان
                      </label>
                      <button
                        type="button"
                        onClick={handleUseGps}
                        disabled={locating}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-[11px] font-semibold text-slate-800 cursor-pointer"
                      >
                        <LocateFixed className="w-3.5 h-3.5 text-teal-700" />
                        {locating ? 'دریافت GPS...' : 'موقعیت GPS فعلی'}
                      </button>
                    </div>
                    <select
                      id="voice-axis-select"
                      value={selectedAxisId}
                      onChange={(e) => {
                        setSelectedAxisId(e.target.value);
                        const ax = HORMOZGAN_ACCIDENT_AXES_2025.find((a) => a.id === e.target.value);
                        if (ax) {
                          setCoords({ lat: ax.hotspot.lat, lon: ax.hotspot.lon });
                          if (!titleTouched) setTitle(buildDefaultVoiceTitle(type, ax.shortNameFa));
                        }
                      }}
                      className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600"
                    >
                      {HORMOZGAN_ACCIDENT_AXES_2025.map((ax) => (
                        <option key={ax.id} value={ax.id}>
                          {ax.nameFa}
                        </option>
                      ))}
                    </select>
                    <div className="text-[10px] font-mono text-slate-500" dir="ltr">
                      {coords.lat.toFixed(4)}, {coords.lon.toFixed(4)}
                    </div>
                  </div>

                  {/* Title & Transcript */}
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={title}
                      maxLength={VOICE_REPORT_BOUNDS.titleMax}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        setTitleTouched(true);
                      }}
                      placeholder="عنوان گزارش صوتی"
                      className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600"
                    />
                    <textarea
                      rows={2}
                      maxLength={VOICE_REPORT_BOUNDS.transcriptMax}
                      value={transcript}
                      onChange={(e) => setTranscript(e.target.value)}
                      placeholder="متن خودکار پیاده‌سازی‌شده از مکالمه (یا یادداشت راننده درباره وضعیت بحران)..."
                      className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600"
                    />
                  </div>

                  {/* Submit Action */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                    >
                      بستن
                    </button>
                    <button
                      type="button"
                      data-testid="voice-submit-btn"
                      disabled={submitting || !user || !audioDataUrl || isRecording}
                      onClick={() => void handleSubmitVoiceReport()}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-l from-purple-700 to-rose-600 hover:from-purple-600 hover:to-rose-500 disabled:opacity-50 text-white text-xs font-extrabold shadow-sm cursor-pointer"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      {submitting ? 'در حال ذخیره در دیتابیس...' : 'ارسال مستقیم به دیتابیس و نقشه'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Crisis Filter Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: `همه (${voiceReports.length})` },
                        { id: 'crisis', label: `تصادفات و بحران‌ها (${crisisVoiceCount})` },
                        { id: 'closure', label: 'مسدودی مسیر' },
                        { id: 'other', label: 'سایر گزارش‌ها' },
                      ] as const
                    ).map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setFeedFilter(chip.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                          feedFilter === chip.id
                            ? 'bg-purple-800 text-white border-purple-800'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  {loading ? (
                    <div className="text-center py-8 text-xs text-slate-500">
                      در حال همگام‌سازی گزارش‌های صوتی زنده از دیتابیس...
                    </div>
                  ) : filteredFeed.length === 0 ? (
                    <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-2">
                      <Mic className="w-6 h-6 text-purple-400 mx-auto" />
                      <div className="text-xs text-slate-600 font-semibold">
                        هنوز گزارش صوتی فعالی در این دسته ثبت نشده است.
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('record')}
                        className="px-4 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-[11px] font-bold cursor-pointer"
                      >
                        اولین گزارش صوتی را ضبط کنید
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredFeed.map((report) => {
                        const typeMeta = TRAFFIC_REPORT_TYPE_META[report.type];
                        const sevMeta = TRAFFIC_SEVERITY_META[report.severity];
                        const isPlaying = playingId === report.id;
                        const isLoadingAudio = loadingAudioId === report.id;
                        const isOwner = Boolean(user && user.uid === report.reporterId);
                        const busy = actionBusyId === report.id;

                        return (
                          <div
                            key={report.id}
                            className="bg-white border border-purple-100 rounded-2xl p-3.5 space-y-2 shadow-xs hover:border-purple-300 transition"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${typeMeta.bgClass} ${typeMeta.borderClass}`}
                                  >
                                    {report.type === 'crisis' && <Siren className="w-2.5 h-2.5" />}
                                    {report.type === 'accident' && <AlertTriangle className="w-2.5 h-2.5" />}
                                    {typeMeta.shortFa}
                                  </span>
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${sevMeta.badgeClass}`}
                                  >
                                    {sevMeta.labelFa}
                                  </span>
                                  <span className="text-[10px] font-mono bg-purple-50 text-purple-800 border border-purple-200 px-2 py-0.5 rounded-full">
                                    {formatSeconds(report.durationSec)}
                                  </span>
                                </div>
                                <div className="text-xs font-extrabold text-slate-900">
                                  {report.title}
                                </div>
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono shrink-0">
                                {formatRelativeTime(report.createdAtMs)}
                              </span>
                            </div>

                            {report.transcript && (
                              <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5">
                                «{report.transcript}»
                              </p>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isLoadingAudio}
                                  onClick={() => void handlePlayVoice(report)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                                    isPlaying
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-purple-700 hover:bg-purple-800 text-white'
                                  }`}
                                >
                                  {isLoadingAudio ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : isPlaying ? (
                                    <Pause className="w-3.5 h-3.5" />
                                  ) : (
                                    <Play className="w-3.5 h-3.5" />
                                  )}
                                  {isPlaying ? 'توقف پخش' : 'پخش صدا'}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpen(false);
                                    onFocusVoiceOnMap(report);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                                >
                                  <MapPin className="w-3 h-3 text-teal-700" />
                                  نمایش روی نقشه
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-slate-500 hidden sm:inline">
                                  {report.city} · {report.reporterName}
                                </span>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleConfirm(report.id)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                >
                                  <ThumbsUp className="w-3 h-3" />
                                  <span className="font-mono">{report.confirmations}</span>
                                </button>
                                {isOwner && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => void handleResolve(report.id)}
                                      className="p-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer disabled:opacity-50"
                                      title="رفع شد"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => void handleDelete(report.id)}
                                      className="p-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer disabled:opacity-50"
                                      title="حذف"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
