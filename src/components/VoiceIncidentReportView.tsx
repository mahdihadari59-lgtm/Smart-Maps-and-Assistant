/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  AudioLines,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Database,
  Download,
  FileAudio,
  FileJson,
  FileSpreadsheet,
  LocateFixed,
  MapPin,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { HORMOZGAN_HIGHWAYS, findNearestHighway } from '../data/hormozganHighways.ts';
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
import {
  isUrgentTrafficReport,
  speakTrafficAlert,
  stopTrafficAlertSpeech,
} from '../utils/trafficVoiceAlerts.ts';
import {
  buildVoiceReportsCsv,
  buildVoiceReportsJson,
  computeVoiceModuleMetrics,
  filterVoiceReports,
  formatBytesKb,
  formatDurationCompact,
  stripDataUrlPrefix,
  suggestReportTitle,
  type VoiceCategoryFilter,
} from '../utils/voiceReportDataModule.ts';

interface VoiceIncidentReportViewProps {
  voiceReports: VoiceReport[];
  loading: boolean;
  error: string | null;
  onFocusVoiceOnMap: (report: VoiceReport) => void;
  onOpenTrafficCenter?: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

const MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
];

const REPORT_TYPES: TrafficReportType[] = [
  'accident',
  'road_closure',
  'congestion',
  'hazard',
  'crisis',
  'speed_trap',
];

const SEVERITIES: TrafficReportSeverity[] = ['low', 'medium', 'high', 'critical'];

const CATEGORY_FILTERS: Array<{ id: VoiceCategoryFilter; label: string }> = [
  { id: 'all', label: 'همه گزارش‌ها' },
  { id: 'urgent', label: 'تصادف و بحران' },
  { id: 'road_closure', label: 'مسدودی محور' },
  { id: 'congestion', label: 'تراکم' },
  { id: 'hazard', label: 'خطر و دید' },
  { id: 'speed_trap', label: 'کنترل سرعت' },
];

function formatRelativeFa(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'لحظاتی پیش';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} دقیقه پیش`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ساعت پیش`;
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestampMs));
  } catch {
    return new Date(timestampMs).toLocaleDateString('fa-IR');
  }
}

function triggerBlobDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pickSupportedRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  return MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('خواندن بافر صوتی ناموفق بود.'));
      }
    };
    reader.onerror = () => reject(new Error('خطا در تبدیل فایل صوتی به رشته ارسال.'));
    reader.readAsDataURL(blob);
  });
}

function detectAudioDurationSec(objectUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    const done = (val: number) => {
      audio.onloadedmetadata = null;
      audio.onerror = null;
      resolve(Number.isFinite(val) && val > 0 ? Math.min(60, Math.max(1, Math.round(val))) : 5);
    };
    audio.onloadedmetadata = () => done(audio.duration);
    audio.onerror = () => done(5);
    audio.src = objectUrl;
  });
}

function isInsideHormozgan(lat: number, lon: number): boolean {
  return (
    lat >= VOICE_REPORT_BOUNDS.minLat &&
    lat <= VOICE_REPORT_BOUNDS.maxLat &&
    lon >= VOICE_REPORT_BOUNDS.minLon &&
    lon <= VOICE_REPORT_BOUNDS.maxLon
  );
}

export function VoiceIncidentReportView({
  voiceReports,
  loading,
  error,
  onFocusVoiceOnMap,
  onOpenTrafficCenter,
}: VoiceIncidentReportViewProps) {
  const { user, signInWithGoogle } = useAuth();

  // Recording state
  const [recorderStatus, setRecorderStatus] = useState<'idle' | 'recording' | 'paused' | 'ready'>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(24).fill(10));
  const [audioDataUrl, setAudioDataUrl] = useState('');
  const [audioMimeType, setAudioMimeType] = useState('audio/webm');
  const [audioSizeBytes, setAudioSizeBytes] = useState(0);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState('');
  const [speechSupported, setSpeechSupported] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');

  // Form metadata
  const [reportType, setReportType] = useState<TrafficReportType>('accident');
  const [severity, setSeverity] = useState<TrafficReportSeverity>('high');
  const [selectedHighwayId, setSelectedHighwayId] = useState<string>(HORMOZGAN_HIGHWAYS[0].id);
  const [coords, setCoords] = useState<{ lat: number; lon: number }>({
    lat: HORMOZGAN_HIGHWAYS[0].lat,
    lon: HORMOZGAN_HIGHWAYS[0].lon,
  });
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [transcript, setTranscript] = useState('');

  // AI Transcription & submit state
  const [transcribing, setTranscribing] = useState(false);
  const [transcribeModel, setTranscribeModel] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  // Data module filters & actions
  const [categoryFilter, setCategoryFilter] = useState<VoiceCategoryFilter>('all');
  const [highwayFilter, setHighwayFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingClipId, setLoadingClipId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmedIds, setConfirmedIds] = useState<Record<string, boolean>>({});
  const [rowFeedback, setRowFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Refs for cleanup
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const shouldRestartSpeechRef = useRef(false);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string>('');

  const selectedHighway = useMemo(
    () => HORMOZGAN_HIGHWAYS.find((h) => h.id === selectedHighwayId) ?? HORMOZGAN_HIGHWAYS[0],
    [selectedHighwayId]
  );

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, []);

  const stopVisualizer = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setLevels(Array(24).fill(10));
  }, []);

  const stopSpeechRecognition = useCallback(() => {
    shouldRestartSpeechRef.current = false;
    const rec = recognitionRef.current;
    if (rec) {
      recognitionRef.current = null;
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.stop();
      } catch {
        // Ignore already-stopped recognition errors
      }
    }
    setInterimTranscript('');
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const releaseMediaStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    if (playbackAudioRef.current) {
      playbackAudioRef.current.pause();
      playbackAudioRef.current.onended = null;
      playbackAudioRef.current.onerror = null;
      playbackAudioRef.current = null;
    }
    setPlayingId(null);
  }, []);

  useEffect(() => {
    previewUrlRef.current = audioPreviewUrl;
  }, [audioPreviewUrl]);

  useEffect(() => {
    return () => {
      stopTimer();
      stopVisualizer();
      stopSpeechRecognition();
      releaseMediaStream();
      stopPlayback();
      stopTrafficAlertSpeech();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, [stopPlayback, stopSpeechRecognition, stopTimer, stopVisualizer, releaseMediaStream]);

  const startSpeechRecognition = useCallback(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;

    try {
      const rec = new Ctor();
      rec.lang = 'fa-IR';
      rec.continuous = true;
      rec.interimResults = true;
      shouldRestartSpeechRef.current = true;

      rec.onresult = (event) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const item = event.results[i];
          const text = item?.[0]?.transcript ?? '';
          if (item?.isFinal) {
            finalChunk += `${text} `;
          } else {
            interimChunk += text;
          }
        }
        if (finalChunk.trim()) {
          setTranscript((prev) =>
            `${prev.trim()} ${finalChunk.trim()}`.trim().slice(0, VOICE_REPORT_BOUNDS.transcriptMax)
          );
        }
        setInterimTranscript(interimChunk.trim());
      };

      rec.onerror = () => {
        setInterimTranscript('');
      };

      rec.onend = () => {
        if (shouldRestartSpeechRef.current && recognitionRef.current === rec) {
          try {
            rec.start();
          } catch {
            shouldRestartSpeechRef.current = false;
          }
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      // Gracefully fall back to server-side Gemini transcription
    }
  }, []);

  const stopRecording = useCallback(() => {
    stopTimer();
    stopSpeechRecognition();
    stopVisualizer();
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
  }, [stopSpeechRecognition, stopTimer, stopVisualizer]);

  const startVisualizer = useCallback((stream: MediaStream) => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(data);
        const bars = Array.from({ length: 24 }, (_, idx) => {
          const val = data[idx % data.length] ?? 0;
          return Math.max(8, Math.min(100, Math.round((val / 255) * 100)));
        });
        setLevels(bars);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Visualizer is decorative; ignore failures on restricted devices
    }
  }, []);

  const resetAudioDraft = useCallback(() => {
    stopTimer();
    stopSpeechRecognition();
    stopVisualizer();
    releaseMediaStream();
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl);
    }
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    elapsedRef.current = 0;
    setElapsedSec(0);
    setAudioDataUrl('');
    setAudioPreviewUrl('');
    setAudioSizeBytes(0);
    setAudioMimeType('audio/webm');
    setTranscribeModel(null);
    setRecorderStatus('idle');
    setFeedback(null);
  }, [audioPreviewUrl, releaseMediaStream, stopSpeechRecognition, stopTimer, stopVisualizer]);

  const startRecording = async () => {
    setFeedback(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setFeedback({
        kind: 'err',
        text: 'مرورگر شما از ضبط میکروفون پشتیبانی نمی‌کند. می‌توانید فایل صوتی آماده را بارگذاری کنید.',
      });
      return;
    }

    resetAudioDraft();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const chosenMime = pickSupportedRecorderMime();
      const recorder = new MediaRecorder(
        stream,
        chosenMime
          ? { mimeType: chosenMime, audioBitsPerSecond: 24000 }
          : { audioBitsPerSecond: 24000 }
      );
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mime = (recorder.mimeType || chosenMime || 'audio/webm').split(';')[0];
        const blob = new Blob(chunksRef.current, { type: mime });
        releaseMediaStream();

        if (blob.size === 0) {
          setRecorderStatus('idle');
          setFeedback({ kind: 'err', text: 'صدایی دریافت نشد؛ لطفاً دوباره ضبط کنید.' });
          return;
        }
        if (blob.size > VOICE_REPORT_BOUNDS.maxAudioBytes) {
          setRecorderStatus('idle');
          setFeedback({
            kind: 'err',
            text: `حجم فایل صوتی (${formatBytesKb(blob.size)}) بیش از سقف مجاز ۴۸۰ کیلوبایت است. لطفاً گزارش کوتاه‌تری ضبط کنید.`,
          });
          return;
        }

        const preview = URL.createObjectURL(blob);
        setAudioPreviewUrl(preview);
        setAudioMimeType(mime);
        setAudioSizeBytes(blob.size);
        setRecorderStatus('ready');

        void blobToDataUrl(blob)
          .then((dataUrl) => setAudioDataUrl(dataUrl))
          .catch((err) => {
            setFeedback({
              kind: 'err',
              text: err instanceof Error ? err.message : 'خطا در آماده‌سازی فایل صوتی.',
            });
          });
      };

      recorder.start(250);
      setRecorderStatus('recording');
      startVisualizer(stream);
      startSpeechRecognition();

      elapsedRef.current = 0;
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        if (mediaRecorderRef.current?.state !== 'recording') return;
        elapsedRef.current += 1;
        setElapsedSec(elapsedRef.current);
        if (elapsedRef.current >= VOICE_REPORT_BOUNDS.recommendedMaxDurationSec) {
          stopRecording();
        }
      }, 1000);
    } catch {
      releaseMediaStream();
      setRecorderStatus('idle');
      setFeedback({
        kind: 'err',
        text: 'دسترسی به میکروفون رد شد یا در دسترس نیست. مجوز میکروفون مرورگر را بررسی کنید یا فایل صوتی آپلود کنید.',
      });
    }
  };

  const togglePauseRecording = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      stopSpeechRecognition();
      setRecorderStatus('paused');
    } else if (rec.state === 'paused') {
      rec.resume();
      startSpeechRecognition();
      setRecorderStatus('recording');
    }
  };

  const handleUploadAudioFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFeedback(null);
    if (!file.type.startsWith('audio/')) {
      setFeedback({ kind: 'err', text: 'لطفاً فقط فایل صوتی معتبر (MP3, WAV, WebM, OGG, M4A) انتخاب کنید.' });
      return;
    }
    if (file.size > VOICE_REPORT_BOUNDS.maxAudioBytes) {
      setFeedback({
        kind: 'err',
        text: `حجم فایل (${formatBytesKb(file.size)}) بیش از سقف مجاز ۴۸۰ کیلوبایت است.`,
      });
      return;
    }

    resetAudioDraft();
    const preview = URL.createObjectURL(file);
    const dur = await detectAudioDurationSec(preview);
    const dataUrl = await blobToDataUrl(file);
    const cleanMime = (file.type.split(';')[0] || 'audio/webm').toLowerCase();

    elapsedRef.current = dur;
    setElapsedSec(dur);
    setAudioPreviewUrl(preview);
    setAudioDataUrl(dataUrl);
    setAudioMimeType(cleanMime);
    setAudioSizeBytes(file.size);
    setRecorderStatus('ready');
    setFeedback({
      kind: 'ok',
      text: `فایل صوتی آماده شد (${formatDurationCompact(dur)} • ${formatBytesKb(file.size)}). می‌توانید تبدیل گفتار به متن را اجرا کنید.`,
    });
  };

  const handleAiTranscribe = async () => {
    if (!audioDataUrl) {
      setFeedback({ kind: 'err', text: 'ابتدا یک گزارش صوتی ضبط یا بارگذاری کنید.' });
      return;
    }
    setTranscribing(true);
    setFeedback(null);
    try {
      const { base64, mimeType } = stripDataUrlPrefix(audioDataUrl);
      const res = await fetch('/api/audio/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64: base64, mimeType }),
      });
      const data = (await res.json()) as { transcript?: string; modelUsed?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'خطا در تبدیل گفتار به متن توسط سرور.');
      }
      const nextText = (data.transcript ?? '').trim();
      if (!nextText) {
        setFeedback({ kind: 'err', text: 'گفتار واضحی در فایل صوتی تشخیص داده نشد.' });
        return;
      }
      setTranscript(nextText.slice(0, VOICE_REPORT_BOUNDS.transcriptMax));
      setTranscribeModel(data.modelUsed || 'gemini-3.5-transcribe');
      if (!title.trim()) {
        setTitle(suggestReportTitle(selectedHighway.nameFa, reportType));
      }
      setFeedback({ kind: 'ok', text: 'رونویسی فارسی با موفقیت انجام شد. قبل از ارسال می‌توانید متن را ویرایش کنید.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'تبدیل گفتار به متن ناموفق بود.',
      });
    } finally {
      setTranscribing(false);
    }
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('مرورگر از موقعیت‌یاب GPS پشتیبانی نمی‌کند.');
      return;
    }
    setGpsBusy(true);
    setGpsStatus(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lon = Number(pos.coords.longitude.toFixed(5));
        const nearest = findNearestHighway(lat, lon);
        setSelectedHighwayId(nearest.id);
        if (isInsideHormozgan(lat, lon)) {
          setCoords({ lat, lon });
          setGpsStatus(`مختصات شما ثبت شد • نزدیک‌ترین محور: ${nearest.nameFa}`);
        } else {
          setCoords({ lat: nearest.lat, lon: nearest.lon });
          setGpsStatus(`خارج از محدوده استان هرمزگان — مختصات پیش‌فرض محور ${nearest.nameFa} انتخاب شد.`);
        }
        setGpsBusy(false);
      },
      () => {
        setGpsStatus('دریافت موقعیت GPS ناموفق بود. محور را به‌صورت دستی انتخاب کنید.');
        setGpsBusy(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleHighwayChange = (id: string) => {
    setSelectedHighwayId(id);
    const hw = HORMOZGAN_HIGHWAYS.find((h) => h.id === id);
    if (hw) {
      setCoords({ lat: hw.lat, lon: hw.lon });
    }
  };

  const handleSubmitReport = async () => {
    setFeedback(null);
    if (!user) {
      setFeedback({ kind: 'err', text: 'برای ارسال گزارش صوتی به پایگاه داده زنده، ابتدا با حساب گوگل وارد شوید.' });
      return;
    }
    if (!audioDataUrl || audioSizeBytes <= 0) {
      setFeedback({ kind: 'err', text: 'ابتدا یک گزارش صوتی ضبط یا فایل صوتی بارگذاری کنید.' });
      return;
    }
    const finalTitle = (title.trim() || suggestReportTitle(selectedHighway.nameFa, reportType)).slice(
      0,
      VOICE_REPORT_BOUNDS.titleMax
    );

    setSubmitting(true);
    try {
      await createVoiceReport({
        type: reportType,
        severity,
        title: finalTitle,
        transcript: transcript.trim(),
        city: selectedHighway.nameFa,
        lat: coords.lat,
        lon: coords.lon,
        durationSec: Math.max(1, elapsedRef.current || elapsedSec || 1),
        mimeType: audioMimeType,
        audioDataUrl,
        audioSizeBytes,
      });
      setTitle('');
      setTranscript('');
      resetAudioDraft();
      setFeedback({
        kind: 'ok',
        text: 'گزارش صوتی و متن آن با موفقیت در پایگاه داده زنده و ماژول دیتای جاده‌ای استان ثبت شد.',
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'ثبت گزارش صوتی با خطا مواجه شد.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTranscript = async () => {
    if (!transcript.trim()) return;
    try {
      await navigator.clipboard.writeText(transcript.trim());
      setCopiedTranscript(true);
      window.setTimeout(() => setCopiedTranscript(false), 1800);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  // Data Module derived state
  const metrics = useMemo(() => computeVoiceModuleMetrics(voiceReports), [voiceReports]);

  const highwayOptions = useMemo(() => {
    const names = new Set<string>(HORMOZGAN_HIGHWAYS.map((h) => h.nameFa));
    voiceReports.forEach((r) => {
      if (r.city.trim()) names.add(r.city.trim());
    });
    return Array.from(names);
  }, [voiceReports]);

  const filteredReports = useMemo(
    () =>
      filterVoiceReports(voiceReports, {
        category: categoryFilter,
        highway: highwayFilter,
        search: searchQuery,
      }),
    [voiceReports, categoryFilter, highwayFilter, searchQuery]
  );

  const handlePlayReport = async (report: VoiceReport) => {
    if (playingId === report.id) {
      stopPlayback();
      return;
    }
    stopPlayback();
    stopTrafficAlertSpeech();
    setSpeakingId(null);
    setLoadingClipId(report.id);
    setRowFeedback(null);

    try {
      const dataUrl = await fetchVoiceAudioClip(report.id);
      const audio = new Audio(dataUrl);
      playbackAudioRef.current = audio;
      setPlayingId(report.id);
      audio.onended = () => {
        if (playbackAudioRef.current === audio) {
          playbackAudioRef.current = null;
          setPlayingId(null);
        }
      };
      audio.onerror = () => {
        setPlayingId(null);
        setRowFeedback({ kind: 'err', text: 'پخش این فایل صوتی در مرورگر امکان‌پذیر نیست.' });
      };
      await audio.play();
    } catch (err) {
      setPlayingId(null);
      setRowFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'دریافت فایل صوتی ناموفق بود.',
      });
    } finally {
      setLoadingClipId(null);
    }
  };

  const handleSpeakReport = (report: VoiceReport) => {
    if (speakingId === report.id) {
      stopTrafficAlertSpeech();
      setSpeakingId(null);
      return;
    }
    stopPlayback();
    setSpeakingId(report.id);
    void speakTrafficAlert(
      {
        type: report.type,
        severity: report.severity,
        title: report.title,
        city: report.city,
        description: report.transcript,
      },
      {
        playChime: true,
        onEnd: () => setSpeakingId((cur) => (cur === report.id ? null : cur)),
        onError: () => setSpeakingId((cur) => (cur === report.id ? null : cur)),
      }
    );
  };

  const handleConfirm = async (report: VoiceReport) => {
    if (!user) {
      setRowFeedback({ kind: 'err', text: 'برای تأیید مردمی گزارش، ابتدا وارد حساب گوگل شوید.' });
      return;
    }
    setBusyRowId(report.id);
    setRowFeedback(null);
    try {
      const status = await confirmVoiceReport(report.id);
      setConfirmedIds((prev) => ({ ...prev, [report.id]: true }));
      setRowFeedback({
        kind: 'ok',
        text: status === 'already_confirmed' ? 'شما پیش‌تر این گزارش را تأیید کرده‌اید.' : 'تأیید شما با موفقیت ثبت شد.',
      });
    } catch (err) {
      setRowFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'ثبت تأیید ناموفق بود.',
      });
    } finally {
      setBusyRowId(null);
    }
  };

  const handleResolve = async (report: VoiceReport) => {
    setBusyRowId(report.id);
    setRowFeedback(null);
    try {
      await resolveVoiceReport(report.id);
      setRowFeedback({ kind: 'ok', text: 'وضعیت گزارش به «رفع‌شده» تغییر یافت.' });
    } catch (err) {
      setRowFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'بستن گزارش ناموفق بود.',
      });
    } finally {
      setBusyRowId(null);
    }
  };

  const handleDelete = async (report: VoiceReport) => {
    setBusyRowId(report.id);
    setRowFeedback(null);
    try {
      if (playingId === report.id) stopPlayback();
      await deleteVoiceReport(report.id);
      setConfirmDeleteId(null);
      setRowFeedback({ kind: 'ok', text: 'گزارش صوتی با موفقیت حذف شد.' });
    } catch (err) {
      setRowFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'حذف گزارش ناموفق بود.',
      });
    } finally {
      setBusyRowId(null);
    }
  };

  const handleExportCsv = () => {
    if (filteredReports.length === 0) return;
    const csv = buildVoiceReportsCsv(filteredReports);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerBlobDownload(csv, `hormozgan-voice-traffic-${stamp}.csv`, 'text/csv;charset=utf-8;');
  };

  const handleExportJson = () => {
    if (filteredReports.length === 0) return;
    const json = buildVoiceReportsJson(filteredReports);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerBlobDownload(json, `hormozgan-voice-traffic-${stamp}.json`, 'application/json;charset=utf-8;');
  };

  const sizeRatio = Math.min(100, Math.round((audioSizeBytes / VOICE_REPORT_BOUNDS.maxAudioBytes) * 100));
  const durationRatio = Math.min(
    100,
    Math.round((elapsedSec / VOICE_REPORT_BOUNDS.recommendedMaxDurationSec) * 100)
  );
  const maxHighwayCount = metrics.byHighway[0]?.count || 1;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header Banner */}
      <section className="bg-gradient-to-l from-slate-900 via-teal-900 to-cyan-900 text-white rounded-3xl p-6 shadow-lg border border-teal-700/40 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-cyan-200 bg-white/10 border border-cyan-400/30 rounded-full px-3 py-1">
            <AudioLines className="w-3.5 h-3.5" />
            <span>ماژول دیتای صوتی حوادث و ترافیک جاده‌ای هرمزگان</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            ضبط، تبدیل گفتار به متن و پایش گزارش‌های صوتی جاده‌ها
          </h1>
          <p className="text-xs sm:text-sm text-teal-100/90 leading-relaxed">
            وضعیت ترافیک، تصادفات، مه ساحلی یا مسدودی ۱۲ محور اصلی استان هرمزگان را با صدای خود ضبط کنید، به‌صورت خودکار به متن فارسی تبدیل نمایید و در پایگاه داده زنده و نقشه استان ثبت کنید.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenTrafficCenter && (
            <button
              type="button"
              onClick={onOpenTrafficCenter}
              className="px-4 py-2.5 rounded-2xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <ShieldAlert className="w-4 h-4 text-amber-300" />
              مرکز ترافیک و هشدار خودکار
            </button>
          )}
          <div className="px-4 py-2.5 rounded-2xl bg-slate-950/50 border border-cyan-400/30 flex items-center gap-2 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{metrics.totalActive} گزارش فعال زنده</span>
          </div>
        </div>
      </section>

      {/* Recorder & Incident Submission Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Right Main Column: Recorder + Speech-to-Text */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center">
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  استودیو ضبط گزارش صوتی و رونویسی فارسی
                </h2>
                <p className="text-xs text-slate-500">
                  حداکثر زمان پیشنهادی ۴۵ ثانیه • سقف حجم ۴۸۰ کیلوبایت
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={handleUploadAudioFile}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <FileAudio className="w-3.5 h-3.5" />
                بارگذاری فایل صوتی
              </button>
            </div>
          </div>

          {/* Live Waveform Console */}
          <div className="rounded-2xl bg-slate-950 text-white p-5 space-y-4 border border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-semibold">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    recorderStatus === 'recording'
                      ? 'bg-red-500 animate-pulse'
                      : recorderStatus === 'paused'
                        ? 'bg-amber-400'
                        : recorderStatus === 'ready'
                          ? 'bg-emerald-400'
                          : 'bg-slate-500'
                  }`}
                />
                {recorderStatus === 'recording'
                  ? 'در حال ضبط زنده و تبدیل همزمان گفتار...'
                  : recorderStatus === 'paused'
                    ? 'ضبط متوقف شده است'
                    : recorderStatus === 'ready'
                      ? 'فایل صوتی آماده رونویسی و ارسال است'
                      : 'آماده شروع ضبط گزارش جاده‌ای'}
              </span>
              <span className="font-mono text-sm font-bold text-cyan-300" dir="ltr">
                {formatDurationCompact(elapsedSec)} / 0:{VOICE_REPORT_BOUNDS.recommendedMaxDurationSec}
              </span>
            </div>

            <div className="h-16 flex items-end justify-between gap-1 px-1" aria-hidden="true">
              {levels.map((lvl, idx) => (
                <div
                  key={idx}
                  className={`flex-1 rounded-full transition-all duration-100 ${
                    recorderStatus === 'recording'
                      ? 'bg-gradient-to-t from-teal-500 to-cyan-300'
                      : recorderStatus === 'ready'
                        ? 'bg-emerald-500/70'
                        : 'bg-slate-700'
                  }`}
                  style={{ height: `${recorderStatus === 'recording' ? lvl : Math.min(28, lvl)}%` }}
                />
              ))}
            </div>

            {/* Duration progress bar */}
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all ${durationRatio >= 85 ? 'bg-red-400' : 'bg-cyan-400'}`}
                style={{ width: `${durationRatio}%` }}
              />
            </div>

            {/* Recorder controls */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {recorderStatus === 'idle' && (
                <button
                  type="button"
                  onClick={startRecording}
                  className="px-5 py-2.5 rounded-2xl bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-lg cursor-pointer transition-colors"
                >
                  <Mic className="w-4 h-4" />
                  شروع ضبط گزارش صوتی
                </button>
              )}

              {(recorderStatus === 'recording' || recorderStatus === 'paused') && (
                <>
                  <button
                    type="button"
                    onClick={togglePauseRecording}
                    className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {recorderStatus === 'recording' ? (
                      <>
                        <Pause className="w-4 h-4" />
                        توقف موقت
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        ادامه ضبط
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="px-4 py-2.5 rounded-2xl bg-white text-slate-950 hover:bg-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-slate-950" />
                    پایان ضبط
                  </button>
                </>
              )}

              {recorderStatus === 'ready' && (
                <>
                  <button
                    type="button"
                    onClick={handleAiTranscribe}
                    disabled={transcribing || !audioDataUrl}
                    className="px-4 py-2.5 rounded-2xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    {transcribing ? 'در حال رونویسی دقیق...' : 'تبدیل دقیق گفتار به متن (هوش مصنوعی)'}
                  </button>
                  <button
                    type="button"
                    onClick={resetAudioDraft}
                    className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    ضبط مجدد
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Recorded audio preview + size guard */}
          {audioPreviewUrl && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-600 gap-2 flex-wrap">
                <span className="font-semibold text-slate-800">پیش‌نمایش فایل صوتی آماده ارسال</span>
                <span className="font-mono text-[11px]" dir="ltr">
                  {formatBytesKb(audioSizeBytes)} / 480 KB ({sizeRatio}%) • {audioMimeType}
                </span>
              </div>
              <audio src={audioPreviewUrl} controls className="w-full h-9" />
            </div>
          )}

          {/* Speech-to-Text Output Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label htmlFor="voice-transcript-input" className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                متن استخراج‌شده از گفتار (قابل ویرایش)
                {transcribeModel && (
                  <span className="text-[10px] font-mono bg-teal-50 text-teal-700 border border-teal-200 rounded-md px-1.5 py-0.5">
                    {transcribeModel}
                  </span>
                )}
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                {!speechSupported && (
                  <span className="text-amber-700">تبدیل زنده در مرورگر فعال نیست — از دکمه هوش مصنوعی استفاده کنید</span>
                )}
                {transcript.trim() && (
                  <button
                    type="button"
                    onClick={handleCopyTranscript}
                    className="inline-flex items-center gap-1 text-slate-600 hover:text-teal-700 font-semibold cursor-pointer"
                  >
                    {copiedTranscript ? <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedTranscript ? 'کپی شد' : 'کپی متن'}
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="voice-transcript-input"
              rows={4}
              maxLength={VOICE_REPORT_BOUNDS.transcriptMax}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="در حین ضبط، گفتار فارسی شما اینجا نوشته می‌شود یا پس از پایان ضبط روی «تبدیل دقیق گفتار به متن» بزنید..."
              className="w-full rounded-2xl border border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none p-3.5 text-sm leading-relaxed text-slate-900 bg-white resize-y"
            />

            {interimTranscript && (
              <div className="text-xs text-teal-700 bg-teal-50 border border-teal-200 rounded-xl px-3 py-1.5">
                تشخیص زنده: {interimTranscript}
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>این متن برای جست‌وجو، خوانش صوتی و خروجی CSV/JSON ذخیره می‌شود.</span>
              <span className="font-mono" dir="ltr">
                {transcript.length} / {VOICE_REPORT_BOUNDS.transcriptMax}
              </span>
            </div>
          </div>
        </section>

        {/* Metadata & GPS Submission Panel */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-teal-600" />
            اطلاعات حادثه و محور جاده‌ای
          </h2>

          {/* Report Type */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700">نوع گزارش</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {REPORT_TYPES.map((t) => {
                const meta = TRAFFIC_REPORT_TYPE_META[t];
                const active = reportType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setReportType(t)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? `${meta.bgClass} ${meta.borderClass} ring-2 ring-teal-500/30`
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {meta.shortFa}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Severity */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700">شدت وضعیت</span>
            <div className="grid grid-cols-4 gap-2">
              {SEVERITIES.map((sev) => {
                const meta = TRAFFIC_SEVERITY_META[sev];
                const active = severity === sev;
                return (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverity(sev)}
                    className={`px-2 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? `${meta.badgeClass} ring-2 ring-teal-500/30`
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {meta.labelFa}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Highway & GPS */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="voice-highway-select" className="text-xs font-bold text-slate-700">
                محور مواصلاتی استان هرمزگان
              </label>
              <button
                type="button"
                onClick={handleDetectGps}
                disabled={gpsBusy}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 cursor-pointer disabled:opacity-50"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                {gpsBusy ? 'در حال یافتن GPS...' : 'تشخیص خودکار با GPS'}
              </button>
            </div>
            <select
              id="voice-highway-select"
              value={selectedHighwayId}
              onChange={(e) => handleHighwayChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-teal-600 outline-none"
            >
              {HORMOZGAN_HIGHWAYS.map((hw) => (
                <option key={hw.id} value={hw.id}>
                  {hw.nameFa} ({hw.sectorLabelFa})
                </option>
              ))}
            </select>
            <div className="text-[11px] text-slate-500 flex items-center justify-between gap-2">
              <span>خطر متداول محور: {selectedHighway.typicalHazardFa}</span>
              <span className="font-mono shrink-0" dir="ltr">
                {coords.lat.toFixed(3)}, {coords.lon.toFixed(3)}
              </span>
            </div>
            {gpsStatus && (
              <div className="text-[11px] text-teal-800 bg-teal-50 border border-teal-200 rounded-xl px-3 py-1.5">
                {gpsStatus}
              </div>
            )}
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="voice-title-input" className="text-xs font-bold text-slate-700">
                عنوان کوتاه گزارش
              </label>
              <button
                type="button"
                onClick={() => setTitle(suggestReportTitle(selectedHighway.nameFa, reportType))}
                className="text-[11px] font-semibold text-slate-500 hover:text-teal-700 cursor-pointer"
              >
                پیشنهاد خودکار عنوان
              </button>
            </div>
            <input
              id="voice-title-input"
              type="text"
              maxLength={VOICE_REPORT_BOUNDS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`مثلاً: ${suggestReportTitle(selectedHighway.nameFa, reportType)}`}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs sm:text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
            />
          </div>

          {feedback && (
            <div
              role={feedback.kind === 'err' ? 'alert' : 'status'}
              className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border flex items-start gap-2 ${
                feedback.kind === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-red-50 text-red-800 border-red-200'
              }`}
            >
              {feedback.kind === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {!user ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2.5">
              <p className="text-xs text-amber-900 font-medium leading-relaxed">
                برای ذخیره دائمی گزارش صوتی در پایگاه داده زنده و نمایش روی نقشه استان، ابتدا با حساب گوگل وارد شوید. (ضبط و تبدیل گفتار به متن هم‌اکنون در دسترس است.)
              </p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                ورود با حساب گوگل برای ارسال گزارش
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSubmitReport}
              disabled={submitting || !audioDataUrl}
              className="w-full py-3 rounded-2xl bg-gradient-to-l from-teal-700 to-cyan-700 hover:from-teal-600 hover:to-cyan-600 disabled:opacity-50 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'در حال ثبت در پایگاه داده زنده...' : 'ارسال گزارش صوتی به نقشه و ماژول دیتا'}
            </button>
          )}
        </section>
      </div>

      {/* Road Incident Voice Data Module */}
      <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-slate-900 text-cyan-300 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                ماژول دیتای گزارش‌های صوتی جاده‌ای استان هرمزگان
              </h2>
              <p className="text-xs text-slate-500">
                پایش لحظه‌ای رکوردهای صوتی، فیلتر بر اساس محور، پخش صدا، خوانش فارسی و خروجی ساختاریافته
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredReports.length === 0}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              خروجی CSV
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={filteredReports.length === 0}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-50 hover:bg-sky-100 disabled:opacity-50 text-sky-800 border border-sky-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileJson className="w-4 h-4" />
              خروجی JSON
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs text-slate-500 font-medium">گزارش‌های صوتی فعال</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{metrics.totalActive}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {metrics.withTranscriptCount} مورد دارای متن رونویسی‌شده
            </div>
          </div>
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
            <div className="text-xs text-red-700 font-medium">موارد فوری و بحرانی</div>
            <div className="text-2xl font-extrabold text-red-700 mt-1">{metrics.urgentCount}</div>
            <div className="text-[11px] text-red-600 mt-0.5">تصادف، مسدودی و بحران</div>
          </div>
          <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4">
            <div className="text-xs text-teal-700 font-medium">مجموع مدت و حجم صوت</div>
            <div className="text-2xl font-extrabold text-teal-900 mt-1 font-mono" dir="ltr">
              {formatDurationCompact(metrics.totalDurationSec)}
            </div>
            <div className="text-[11px] text-teal-700 mt-0.5" dir="ltr">
              {formatBytesKb(metrics.totalSizeBytes)}
            </div>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <div className="text-xs text-amber-800 font-medium">مجموع تأییدهای مردمی</div>
            <div className="text-2xl font-extrabold text-amber-900 mt-1">{metrics.totalConfirmations}</div>
            <div className="text-[11px] text-amber-800 mt-0.5 truncate">
              {metrics.topHighway ? `پربسامدترین: ${metrics.topHighway.name}` : 'بدون داده'}
            </div>
          </div>
        </div>

        {/* Distribution Summary Bars */}
        {metrics.totalActive > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">توزیع بر اساس محور جاده‌ای</div>
              <div className="space-y-1.5">
                {metrics.byHighway.slice(0, 5).map((item) => (
                  <div key={item.name} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-700">
                      <span className="truncate font-medium">{item.name}</span>
                      <span className="font-mono font-bold">{item.count}</span>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-600 rounded-full"
                        style={{ width: `${Math.round((item.count / maxHighwayCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">فراوانی بر اساس نوع رویداد</div>
              <div className="grid grid-cols-2 gap-2">
                {metrics.byType.map((item) => (
                  <div
                    key={item.type}
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.labelFa}
                    </span>
                    <span className="font-mono font-bold text-slate-900">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جست‌وجو در عنوان، متن گفتار، محور یا نام گزارشگر..."
              className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-teal-600 outline-none"
            />
          </div>

          <select
            aria-label="فیلتر بر اساس محور"
            value={highwayFilter}
            onChange={(e) => setHighwayFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none"
          >
            <option value="all">همه محورهای استان</option>
            {highwayOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setCategoryFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                categoryFilter === f.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {(error || rowFeedback) && (
          <div
            role="alert"
            className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border ${
              error || rowFeedback?.kind === 'err'
                ? 'bg-red-50 text-red-800 border-red-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            {error || rowFeedback?.text}
          </div>
        )}

        {/* Live Data Table */}
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            در حال دریافت گزارش‌های صوتی زنده از پایگاه داده...
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="p-10 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl space-y-2">
            <Download className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-700">هیچ گزارش صوتی مطابق فیلتر فعلی یافت نشد.</p>
            <p className="text-xs text-slate-500">
              اولین گزارش صوتی خود را از استودیوی بالای صفحه ضبط و ارسال کنید یا فیلترها را تغییر دهید.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3 whitespace-nowrap">نوع / شدت</th>
                  <th className="py-3 px-3 whitespace-nowrap">محور / زمان</th>
                  <th className="py-3 px-3 min-w-[240px]">عنوان و متن تبدیل‌شده</th>
                  <th className="py-3 px-3 whitespace-nowrap">مشخصات صوت</th>
                  <th className="py-3 px-3 whitespace-nowrap text-center">تأیید</th>
                  <th className="py-3 px-3 whitespace-nowrap">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReports.map((report) => {
                  const typeMeta = TRAFFIC_REPORT_TYPE_META[report.type];
                  const sevMeta = TRAFFIC_SEVERITY_META[report.severity];
                  const urgent = isUrgentTrafficReport(report);
                  const isOwner = Boolean(user && user.uid === report.reporterId);
                  const isPlaying = playingId === report.id;
                  const isLoadingClip = loadingClipId === report.id;
                  const isSpeaking = speakingId === report.id;

                  return (
                    <tr
                      key={report.id}
                      className={`hover:bg-slate-50/80 transition-colors ${urgent ? 'bg-red-50/20' : ''}`}
                    >
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-start">
                          <span className={`px-2 py-0.5 rounded-lg font-bold border ${typeMeta.bgClass} ${typeMeta.borderClass}`}>
                            {typeMeta.shortFa}
                          </span>
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${sevMeta.badgeClass}`}>
                            {sevMeta.labelFa}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div className="font-bold text-slate-900">{report.city}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{formatRelativeFa(report.createdAtMs)}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{report.reporterName}</div>
                      </td>
                      <td className="py-3 px-3 align-top">
                        <div className="font-bold text-slate-900 leading-snug">{report.title}</div>
                        {report.transcript ? (
                          <p className="text-[11px] text-slate-600 mt-1 leading-relaxed line-clamp-2">
                            {report.transcript}
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-400 mt-1 italic">بدون متن رونویسی‌شده</p>
                        )}
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap font-mono text-[11px] text-slate-600" dir="ltr">
                        <div>{formatDurationCompact(report.durationSec)}</div>
                        <div className="text-slate-400">{formatBytesKb(report.audioSizeBytes)}</div>
                      </td>
                      <td className="py-3 px-3 align-top text-center">
                        <button
                          type="button"
                          onClick={() => handleConfirm(report)}
                          disabled={busyRowId === report.id || confirmedIds[report.id]}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold border cursor-pointer disabled:opacity-60 ${
                            confirmedIds[report.id]
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span className="font-mono">{report.confirmations}</span>
                        </button>
                      </td>
                      <td className="py-3 px-3 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePlayReport(report)}
                            disabled={isLoadingClip}
                            className={`px-2.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 border cursor-pointer disabled:opacity-50 ${
                              isPlaying
                                ? 'bg-teal-700 text-white border-teal-700'
                                : 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                            }`}
                          >
                            {isPlaying ? <Square className="w-3 h-3 fill-white" /> : <Play className="w-3 h-3" />}
                            {isLoadingClip ? '...' : isPlaying ? 'توقف' : 'پخش'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSpeakReport(report)}
                            title="خوانش فارسی گزارش"
                            className={`p-1.5 rounded-lg border cursor-pointer ${
                              isSpeaking
                                ? 'bg-cyan-600 text-white border-cyan-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => onFocusVoiceOnMap(report)}
                            title="نمایش روی نقشه استان"
                            className="p-1.5 rounded-lg border bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                          </button>

                          {isOwner && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleResolve(report)}
                                disabled={busyRowId === report.id}
                                title="علامت‌گذاری به‌عنوان رفع‌شده"
                                className="p-1.5 rounded-lg border bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>

                              {confirmDeleteId === report.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(report)}
                                  disabled={busyRowId === report.id}
                                  className="px-2 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
                                >
                                  تأیید حذف
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(report.id)}
                                  title="حذف گزارش"
                                  className="p-1.5 rounded-lg border bg-red-50 text-red-700 border-red-200 hover:bg-red-100 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
