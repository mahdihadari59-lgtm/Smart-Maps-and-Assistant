/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { speakPersianFluently } from '../utils/persianSpeech';
import {
  AudioLines,
  Check,
  Copy,
  FileAudio,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Route as RouteIcon,
  Send,
  Square,
  Volume2,
  VolumeX,
  Sliders,
  Music,
  Waves,
} from 'lucide-react';
import { GeminiChatPanel } from './GeminiChatPanel.tsx';
import { DriverVoiceShortcutsPanel } from './DriverVoiceShortcutsPanel.tsx';
import { auth } from '../lib/firebase.ts';
import {
  executeDriverShortcut,
  matchDriverShortcut,
  subscribeDriverShortcuts,
} from '../lib/driverShortcuts.ts';
import type { ChatMessage, ComputedRoutePlan, GeoRecord } from '../types/geo.ts';
import type { DriverVoiceShortcut } from '../types/voiceShortcut.ts';

interface VoiceStudioViewProps {
  records: GeoRecord[];
  activeRoute: ComputedRoutePlan | null;
  chatMessages: ChatMessage[];
  onChatMessagesChange: (next: ChatMessage[]) => void;
  chatDraft: string;
  onChatDraftChange: (val: string) => void;
  onSendTranscriptToRouting: (text: string) => void;
}

type LiveVoiceOption = 'Zephyr' | 'Kore' | 'Puck' | 'Charon' | 'Fenrir';

interface LiveTurnLog {
  id: string;
  speaker: 'you' | 'assistant';
  text: string;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i += 1) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function pcm16Base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const float32 = new Float32Array(bytes.byteLength / 2);
  for (let i = 0; i < float32.length; i += 1) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = () => reject(new Error('Failed to encode audio file.'));
    reader.readAsDataURL(blob);
  });
}

export function VoiceStudioView({
  records,
  activeRoute,
  chatMessages,
  onChatMessagesChange,
  chatDraft,
  onChatDraftChange,
  onSendTranscriptToRouting,
}: VoiceStudioViewProps) {
  const envPreset = (import.meta.env.VITE_VOICE_DEFAULT_PRESET as string | undefined)?.trim();
  const initialVoice: LiveVoiceOption =
    envPreset === 'Zephyr' ||
    envPreset === 'Kore' ||
    envPreset === 'Puck' ||
    envPreset === 'Charon' ||
    envPreset === 'Fenrir'
      ? envPreset
      : 'Zephyr';
  const envRate = Number(import.meta.env.VITE_VOICE_DEFAULT_RATE);
  const initialRate = Number.isFinite(envRate) ? Math.max(0.8, Math.min(1.4, envRate)) : 1.0;
  const envWsPathRaw = (import.meta.env.VITE_VOICE_LIVE_WS_PATH as string | undefined)?.trim();
  const initialWsPath =
    envWsPathRaw && envWsPathRaw.startsWith('/api/') ? envWsPathRaw : '/api/live-ws';

  // Live Voice API State (configured via backend env)
  const [voice, setVoice] = useState<LiveVoiceOption>(initialVoice);
  const [liveWsPath, setLiveWsPath] = useState<string>(initialWsPath);
  const [liveEnabled, setLiveEnabled] = useState<boolean>(true);
  const [liveStatus, setLiveStatus] = useState<'disconnected' | 'connecting' | 'connected'>(
    'disconnected'
  );
  const [micMuted, setMicMuted] = useState(false);
  const [liveLogs, setLiveLogs] = useState<LiveTurnLog[]>([]);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveTextNudge, setLiveTextNudge] = useState('');

  // Advanced Audio & Radio Bandar Settings State
  const [voiceVolume, setVoiceVolume] = useState<number>(85); // 0-100%
  const [radioVolume, setRadioVolume] = useState<number>(60); // 0-100%
  const [radioActive, setRadioActive] = useState<boolean>(false);
  const [seaWavesEffect, setSeaWavesEffect] = useState<boolean>(true);
  const [speedWarningBeep, setSpeedWarningBeep] = useState<boolean>(true);
  const [speechRate, setSpeechRate] = useState<number>(initialRate); // 0.8 - 1.4
  const [speechPitch, setSpeechPitch] = useState<number>(1.0); // 0.5 - 2.0
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [speechDebugLog, setSpeechDebugLog] = useState<string>('آماده برای تست سلامت Web Speech API و بلندگو.');

  useEffect(() => {
    let active = true;
    fetch('/api/settings/voice')
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg: { defaultVoice?: string; wsPath?: string; liveEnabled?: boolean } | null) => {
        if (!active || !cfg) return;
        if (
          cfg.defaultVoice === 'Zephyr' ||
          cfg.defaultVoice === 'Kore' ||
          cfg.defaultVoice === 'Puck' ||
          cfg.defaultVoice === 'Charon' ||
          cfg.defaultVoice === 'Fenrir'
        ) {
          setVoice(cfg.defaultVoice);
        }
        if (typeof cfg.wsPath === 'string' && cfg.wsPath.startsWith('/api/')) {
          setLiveWsPath(cfg.wsPath);
        }
        if (typeof cfg.liveEnabled === 'boolean') {
          setLiveEnabled(cfg.liveEnabled);
        }
      })
      .catch(() => {
        // Retain env/default fallbacks if offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if ('speechSynthesis' in window) {
      const updateVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        setAvailableVoices(voices);
        if (voices.length > 0 && !selectedVoiceUri) {
          const persian = voices.find(v => v.lang.includes('fa') || v.lang.includes('IR'));
          setSelectedVoiceUri((persian || voices[0]).voiceURI);
        }
      };
      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, [selectedVoiceUri]);

  // Web Speech API Live Recognition State & Regional Dialects
  const [isWebSpeechRecognizing, setIsWebSpeechRecognizing] = useState(false);
  const [selectedDialect, setSelectedDialect] = useState<string>('fa-IR');
  const [autoExecuteDriverShortcut, setAutoExecuteDriverShortcut] = useState(true);
  const [verifiedUid, setVerifiedUid] = useState<string | null>(
    auth.currentUser?.emailVerified ? auth.currentUser.uid : null
  );
  const [driverShortcuts, setDriverShortcuts] = useState<DriverVoiceShortcut[]>([]);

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

  const toggleWebSpeechRecognition = () => {
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      setTranscribeError('مرورگر شما از Web Speech API پشتیبانی نمی‌کند.');
      return;
    }

    if (isWebSpeechRecognizing) {
      setIsWebSpeechRecognizing(false);
      return;
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = selectedDialect.startsWith('fa') ? 'fa-IR' : selectedDialect;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      let latestFinal = '';

      recognition.onstart = () => {
        setIsWebSpeechRecognizing(true);
        setTranscribeError(null);
      };

      recognition.onresult = (event: any) => {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += transcript;
            latestFinal += ` ${transcript}`;
          } else {
            interim += transcript;
          }
        }
        const text = final || interim;
        setTranscriptText(text);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsWebSpeechRecognizing(false);
      };

      recognition.onend = () => {
        setIsWebSpeechRecognizing(false);
        const clean = latestFinal.trim();
        if (clean && autoExecuteDriverShortcut) {
          const matched = matchDriverShortcut(clean, driverShortcuts);
          if (matched) {
            void executeDriverShortcut({ shortcut: matched.shortcut }).then((res) => {
              setSpeechDebugLog(`میانبر «${matched.shortcut.keyword}»: ${res.spokenText}`);
              void speakPersianFluently(res.spokenText, {
                voice,
                style: 'navigation',
                language: 'fa-IR',
                rate: speechRate,
                pitch: speechPitch,
                volume: voiceVolume / 100,
                preferredBrowserVoiceUri: selectedVoiceUri || undefined,
              });
            });
          }
        }
      };

      recognition.start();
    } catch (e: unknown) {
      setTranscribeError(e instanceof Error ? e.message : 'تشخیص گفتار فعال نشد.');
      setIsWebSpeechRecognizing(false);
    }
  };

  // Audio spectrum visualizer bars state
  const [spectrumBars, setSpectrumBars] = useState<number[]>([30, 60, 40, 80, 50, 70, 90, 45, 65, 35]);

  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const captureCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const micMutedRef = useRef(false);

  // Audio Transcription State (gemini-3.5-transcribe)
  const [recordingClip, setRecordingClip] = useState(false);
  const [transcribingClip, setTranscribingClip] = useState(false);
  const [transcriptText, setTranscriptText] = useState('');
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  const clipRecorderRef = useRef<MediaRecorder | null>(null);
  const clipChunksRef = useRef<Blob[]>([]);
  const clipStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    micMutedRef.current = micMuted;
  }, [micMuted]);

  // Animated spectrum bars when connected
  useEffect(() => {
    if (liveStatus !== 'connected') return;
    const interval = setInterval(() => {
      setSpectrumBars(
        Array.from({ length: 12 }, () => Math.floor(20 + Math.random() * 80))
      );
    }, 120);
    return () => clearInterval(interval);
  }, [liveStatus]);

  const stopAllLiveResources = () => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Ignore already stopped sources
      }
    });
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (captureCtxRef.current) {
      void captureCtxRef.current.close();
      captureCtxRef.current = null;
    }

    if (playbackCtxRef.current) {
      void playbackCtxRef.current.close();
      playbackCtxRef.current = null;
    }

    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }

    setLiveStatus('disconnected');
  };

  useEffect(() => {
    return () => {
      stopAllLiveResources();
      clipStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const appendLiveLog = (speaker: 'you' | 'assistant', text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setLiveLogs((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker) {
        return [...prev.slice(0, -1), { ...last, text: `${last.text} ${clean}` }];
      }
      return [...prev, { id: `${speaker}-${Date.now()}-${Math.random()}`, speaker, text: clean }];
    });
  };

  const schedulePcmPlayback = (base64Pcm: string) => {
    const ctx = playbackCtxRef.current;
    if (!ctx) return;
    const samples = pcm16Base64ToFloat32(base64Pcm);
    if (samples.length === 0) return;

    const buffer = ctx.createBuffer(1, samples.length, 24000);
    const channelData = buffer.getChannelData(0);
    const volumeMultiplier = (voiceVolume / 100);
    for (let i = 0; i < samples.length; i++) {
      channelData[i] = samples[i] * volumeMultiplier;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startTime = Math.max(nextStartTimeRef.current, ctx.currentTime);
    source.start(startTime);
    nextStartTimeRef.current = startTime + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
  };

  const handleStartLiveSession = async () => {
    if (liveStatus !== 'disconnected') {
      stopAllLiveResources();
      return;
    }

    setLiveError(null);
    setLiveStatus('connecting');

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const playbackCtx = new AudioCtx({ sampleRate: 24000 });
      playbackCtxRef.current = playbackCtx;
      nextStartTimeRef.current = 0;

      let micStream: MediaStream | null = null;
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          micStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              sampleRate: 16000,
              channelCount: 1,
              echoCancellation: true,
              noiseSuppression: true,
            },
          });
        }
      } catch {
        setLiveError('Microphone permission unavailable — you can still send text prompts over the Live session.');
      }

      streamRef.current = micStream;

      if (!liveEnabled) {
        setLiveError('دستیار صوتی زنده در متغیرهای محیطی غیرفعال شده است (VOICE_LIVE_ENABLED=false).');
        setLiveStatus('disconnected');
        return;
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const contextSummary = records
        .slice(0, 10)
        .map((r) => `${r.name} (${r.city}, ${r.tableName})`)
        .join('; ');
      const wsUrl = `${protocol}//${window.location.host}${liveWsPath}?voice=${encodeURIComponent(voice)}&context=${encodeURIComponent(contextSummary)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (micStream) {
          const captureCtx = new AudioCtx({ sampleRate: 16000 });
          captureCtxRef.current = captureCtx;
          const source = captureCtx.createMediaStreamSource(micStream);
          const processor = captureCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;

          processor.onaudioprocess = (ev) => {
            if (micMutedRef.current || ws.readyState !== WebSocket.OPEN) return;
            const inputData = ev.inputBuffer.getChannelData(0);
            const pcmBase64 = float32ToPcm16Base64(inputData);
            ws.send(JSON.stringify({ audio: pcmBase64 }));
          };

          source.connect(processor);
          processor.connect(captureCtx.destination);
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            status?: string;
            audio?: string;
            inputTranscript?: string;
            outputTranscript?: string;
            interrupted?: boolean;
            error?: string;
          };

          if (msg.status === 'connected') {
            setLiveStatus('connected');
          } else if (msg.status === 'closed') {
            stopAllLiveResources();
          }

          if (msg.error) {
            setLiveError(msg.error);
          }
          if (msg.inputTranscript) {
            appendLiveLog('you', msg.inputTranscript);
          }
          if (msg.outputTranscript) {
            appendLiveLog('assistant', msg.outputTranscript);
          }
          if (msg.interrupted) {
            activeSourcesRef.current.forEach((s) => {
              try {
                s.stop();
              } catch {
                // Ignore
              }
            });
            activeSourcesRef.current.clear();
            nextStartTimeRef.current = 0;
          }
          if (msg.audio) {
            schedulePcmPlayback(msg.audio);
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onerror = () => {
        setLiveError('Live WebSocket connection error.');
        stopAllLiveResources();
      };

      ws.onclose = () => {
        stopAllLiveResources();
      };
    } catch (err: unknown) {
      setLiveError(err instanceof Error ? err.message : 'Unable to start Live Voice session.');
      stopAllLiveResources();
    }
  };

  const handleSendLiveText = (e: FormEvent) => {
    e.preventDefault();
    const text = liveTextNudge.trim();
    if (!text || wsRef.current?.readyState !== WebSocket.OPEN) return;
    appendLiveLog('you', text);
    wsRef.current.send(JSON.stringify({ text }));
    setLiveTextNudge('');
  };

  // Audio Transcription Handlers (gemini-3.5-transcribe)
  const submitAudioForTranscription = async (blob: Blob, mimeTypeOverride?: string) => {
    setTranscribingClip(true);
    setTranscribeError(null);
    try {
      const audioBase64 = await blobToBase64(blob);
      const res = await fetch('/api/audio/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: mimeTypeOverride || blob.type || 'audio/webm',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Audio transcription failed.');
      }
      setTranscriptText(data.transcript || '');
    } catch (err: unknown) {
      setTranscribeError(err instanceof Error ? err.message : 'Unable to transcribe audio.');
    } finally {
      setTranscribingClip(false);
    }
  };

  const handleToggleClipRecord = async () => {
    if (recordingClip) {
      clipRecorderRef.current?.stop();
      setRecordingClip(false);
      return;
    }

    setTranscribeError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setTranscribeError('Microphone recording is unavailable here. Upload an audio file below instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      clipStreamRef.current = stream;
      clipChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      clipRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) clipChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        clipStreamRef.current?.getTracks().forEach((t) => t.stop());
        clipStreamRef.current = null;
        const blob = new Blob(clipChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size > 0) {
          void submitAudioForTranscription(blob, recorder.mimeType || 'audio/webm');
        }
      };

      recorder.start();
      setRecordingClip(true);
    } catch (err: unknown) {
      setTranscribeError(err instanceof Error ? err.message : 'Microphone access denied.');
    }
  };

  const handleAudioFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void submitAudioForTranscription(file, file.type || 'audio/mp3');
    e.target.value = '';
  };

  const handleCopyTranscript = async () => {
    if (!transcriptText) return;
    try {
      await navigator.clipboard.writeText(transcriptText);
      setCopiedTranscript(true);
      setTimeout(() => setCopiedTranscript(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" dir="rtl">
      {/* Left Column: Real-Time Live Voice + Advanced Audio & Radio Settings + Speech Transcription */}
      <div className="lg:col-span-6 space-y-6">
        {/* Panel A: Real-Time Live Voice Conversation (gemini-3.8-live) */}
        <section
          aria-label="Live Voice Conversation"
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs relative overflow-hidden"
        >
          {/* Smooth pulse glow background when connected */}
          {liveStatus === 'connected' && (
            <div className="absolute inset-0 bg-teal-500/5 animate-pulse pointer-events-none" />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-2">
              <div className="relative flex items-center justify-center">
                {liveStatus === 'connected' && (
                  <span className="absolute w-6 h-6 rounded-full bg-emerald-400/40 animate-ping" />
                )}
                <Radio
                  className={`w-5 h-5 ${
                    liveStatus === 'connected' ? 'text-emerald-600' : 'text-teal-700'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  گفتگوی صوتی زنده (Gemini Live API)
                </h2>
                <p className="text-xs text-slate-500">
                  کانال صوتی بلادرنگ دوطرفه PCM16 · با قابلیت انیمیشن پالس و اسپکتروم صوتی
                </p>
              </div>
            </div>

            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                liveStatus === 'connected'
                  ? 'bg-emerald-100 text-emerald-800'
                  : liveStatus === 'connecting'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-600'
              }`}
            >
              {liveStatus === 'connected'
                ? 'میکروفون زنده متصل'
                : liveStatus === 'connecting'
                  ? 'در حال اتصال...'
                  : 'قطع ارتباط'}
            </span>
          </div>

          {/* Audio Spectrum Visualizer Bars */}
          <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col items-center justify-center gap-3 relative z-10">
            <div className="flex items-center gap-1.5 h-12 w-full justify-center px-4" dir="ltr">
              {spectrumBars.map((height, i) => (
                <div
                  key={i}
                  className={`w-2 rounded-full transition-all duration-100 ${
                    liveStatus === 'connected' ? 'bg-gradient-to-t from-teal-500 to-sky-400' : 'bg-slate-700'
                  }`}
                  style={{
                    height: liveStatus === 'connected' ? `${height}%` : '15%',
                  }}
                />
              ))}
            </div>
            <div className="text-[11px] text-slate-400 font-mono">
              {liveStatus === 'connected' ? 'سیگنال صوتی بلادرنگ فعال است' : 'آماده شروع گفتگوی صوتی زنده'}
            </div>
          </div>

          {/* Advanced Audio & Radio Bandar Settings Panel */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4 relative z-10">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-teal-700" />
                تنظیمات پیشرفته صوتی و رادیو بندر
              </span>
              <span className="text-[10px] font-mono bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full font-bold">
                حرفه ای
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Voice Assistant Volume */}
              <div className="space-y-1.5">
                <div className="flex justify-between font-medium text-slate-700">
                  <span className="flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5 text-teal-600" />
                    ولوم صدای دستیار:
                  </span>
                  <span className="font-mono font-bold text-teal-700">{voiceVolume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={voiceVolume}
                  onChange={(e) => setVoiceVolume(Number(e.target.value))}
                  className="w-full accent-teal-700 cursor-pointer"
                />
              </div>

              {/* Radio Bandar Volume */}
              <div className="space-y-1.5">
                <div className="flex justify-between font-medium text-slate-700">
                  <span className="flex items-center gap-1">
                    <Music className="w-3.5 h-3.5 text-red-600" />
                    ولوم رادیو بندر:
                  </span>
                  <span className="font-mono font-bold text-red-700">{radioVolume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={radioVolume}
                  onChange={(e) => setRadioVolume(Number(e.target.value))}
                  className="w-full accent-red-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Voice Selection & Speech Pitch Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 text-xs">
              <div className="space-y-1">
                <label className="block font-medium text-slate-700">انتخاب صدای TTS (مرورگر):</label>
                <select
                  value={selectedVoiceUri}
                  onChange={(e) => setSelectedVoiceUri(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                >
                  {availableVoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between font-medium text-slate-700">
                  <span>زیروبم صدا (Pitch):</span>
                  <span className="font-mono font-bold text-teal-700">{speechPitch}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.1"
                  value={speechPitch}
                  onChange={(e) => setSpeechPitch(Number(e.target.value))}
                  className="w-full accent-teal-700 cursor-pointer"
                />
              </div>
            </div>

            {/* Radio Bandar & Driving Audio Effects Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setRadioActive(!radioActive)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  radioActive ? 'bg-red-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                {radioActive ? 'رادیو بندر (پخش فعال)' : 'رادیو بندر (خاموش)'}
              </button>

              <button
                type="button"
                onClick={() => setSeaWavesEffect(!seaWavesEffect)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  seaWavesEffect ? 'bg-cyan-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                <Waves className="w-3.5 h-3.5" />
                {seaWavesEffect ? 'افکت موج دریا (روشن)' : 'افکت موج دریا (خاموش)'}
              </button>

              <button
                type="button"
                onClick={() => setSpeedWarningBeep(!speedWarningBeep)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  speedWarningBeep ? 'bg-amber-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                <AudioLines className="w-3.5 h-3.5" />
                {speedWarningBeep ? 'بوق هشدار سرعت' : 'بی‌صدا'}
              </button>
            </div>

            {/* Embedded Radio Bandar YouTube Stream if active */}
            {radioActive && (
              <div className="relative w-full h-28 bg-slate-900 rounded-xl overflow-hidden border border-slate-800">
                <iframe
                  className="absolute inset-0 w-full h-full"
                  src="https://www.youtube.com/embed/live_stream?channel=UC_x5XG1OV2P6uZZ5FSM9Ttw&autoplay=1"
                  title="Radio Bandar Advanced Stream"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const text =
                      'سلام و خوش آمدید. دستیار صوتی هرمزگان هوشمند با لحن فارسی روان آماده خواندن راهنمای مسیر و اطلاعات بومی است.';
                    setSpeechDebugLog('وضعیت: در حال آماده‌سازی گفتار فارسی روان...');
                    void speakPersianFluently(text, {
                      voice,
                      style: 'instruction',
                      language: 'fa-IR',
                      rate: speechRate,
                      pitch: speechPitch,
                      volume: voiceVolume / 100,
                      preferredBrowserVoiceUri: selectedVoiceUri || undefined,
                      onStart: (engine) => {
                        const label =
                          engine === 'gemini-tts'
                            ? 'صدای فارسی روان Gemini'
                            : engine === 'elevenlabs'
                              ? 'صدای ElevenLabs'
                              : 'صدای فارسی مرورگر';
                        setSpeechDebugLog(`وضعیت: در حال پخش با ${label}...`);
                      },
                      onEnd: () => setSpeechDebugLog('وضعیت: پخش صوتی روان با موفقیت پایان یافت.'),
                      onError: (msg) => setSpeechDebugLog(msg),
                    });
                  }}
                  className="flex-1 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  🔊 تست گفتار فارسی روان و بلندگو
                </button>
              </div>
              <div className="bg-slate-900 text-teal-300 font-mono text-[11px] p-2.5 rounded-xl border border-slate-800 truncate">
                {speechDebugLog}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 relative z-10">
            <div className="flex-1 min-w-[160px]">
              <label htmlFor="live-voice-select" className="block text-xs font-bold text-slate-700 mb-1">
                انتخاب لحن و صدا (Voice Persona)
              </label>
              <select
                id="live-voice-select"
                value={voice}
                disabled={liveStatus !== 'disconnected'}
                onChange={(e) => setVoice(e.target.value as LiveVoiceOption)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              >
                {(['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'] as const).map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2 pt-5">
              {liveStatus === 'connected' && (
                <button
                  type="button"
                  onClick={() => setMicMuted((m) => !m)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    micMuted
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {micMuted ? (
                    <>
                      <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                      میکروفون بسته
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                      میکروفون باز
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleStartLiveSession}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs ${
                  liveStatus === 'disconnected'
                    ? 'bg-teal-700 hover:bg-teal-800 text-white'
                    : 'bg-red-600 hover:bg-red-700 text-white'
                }`}
              >
                {liveStatus === 'connecting' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    لغو
                  </>
                ) : liveStatus === 'connected' ? (
                  <>
                    <PhoneOff className="w-3.5 h-3.5" aria-hidden="true" />
                    پایان جلسه زنده
                  </>
                ) : (
                  <>
                    <AudioLines className="w-3.5 h-3.5" aria-hidden="true" />
                    شروع گفتگوی صوتی زنده
                  </>
                )}
              </button>
            </div>
          </div>

          {liveError && (
            <div
              role="alert"
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2"
            >
              {liveError}
            </div>
          )}

          {/* Live Transcript Log */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 min-h-[160px] max-h-[220px] overflow-y-auto space-y-2 relative z-10">
            {liveLogs.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                جلسه صوتی زنده را شروع کنید تا مستقیماً با دستیار هوشمند هرمزگان به زبان فارسی گفتگو کنید.
              </p>
            ) : (
              liveLogs.map((entry) => (
                <div key={entry.id} className="text-xs">
                  <span
                    className={`font-bold ml-1.5 ${
                      entry.speaker === 'you' ? 'text-slate-700' : 'text-teal-800'
                    }`}
                  >
                    {entry.speaker === 'you' ? 'شما:' : 'دستیار:'}
                  </span>
                  <span className="text-slate-800" dir="auto">
                    {entry.text}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Optional Text Nudge While Connected */}
          <form onSubmit={handleSendLiveText} className="flex items-center gap-2 relative z-10">
            <input
              type="text"
              value={liveTextNudge}
              disabled={liveStatus !== 'connected'}
              onChange={(e) => setLiveTextNudge(e.target.value)}
              dir="auto"
              placeholder={
                liveStatus === 'connected'
                  ? 'پیام متنی خود را در جلسه صوتی زنده ارسال کنید...'
                  : 'برای ارسال پیام، ابتدا اتصال صوتی را برقرار کنید'
              }
              className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            <button
              type="submit"
              disabled={liveStatus !== 'connected' || liveTextNudge.trim().length === 0}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-40 rounded-xl cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              ارسال
            </button>
          </form>
        </section>

        {/* Panel B: Audio Transcription (gemini-3.5-transcribe) */}
        <section
          aria-label="Audio Transcription Studio"
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs"
        >
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              تبدیل گفتار به متن (Audio Transcription)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ضبط یادداشت صوتی یا آپلود فایل صوتی · gemini-3.5-transcribe
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">انتخاب گویش و لهجه منطقه‌ای (Regional Dialects):</label>
              <select
                value={selectedDialect}
                onChange={(e) => setSelectedDialect(e.target.value)}
                className="w-full sm:w-72 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              >
                <option value="fa-IR">فارسی معیار (استان هرمزگان)</option>
                <option value="fa-BND">گویش بندری (بندرعباس و قشم)</option>
                <option value="fa-MIN">گویش مینابی (میناب)</option>
                <option value="fa-BST">گویش بستکی / اچمی</option>
                <option value="fa-BAL">بلوچی مکرانی (جسک و بشاگرد)</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleClipRecord}
                disabled={transcribingClip}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  recordingClip
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-teal-700 hover:bg-teal-800 text-white'
                }`}
              >
                {recordingClip ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    توقف ضبط
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                    ضبط یادداشت صوتی
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={toggleWebSpeechRecognition}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isWebSpeechRecognizing
                    ? 'bg-amber-600 hover:bg-amber-700 text-white animate-pulse'
                    : 'bg-cyan-700 hover:bg-cyan-800 text-white'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                {isWebSpeechRecognizing ? 'در حال گوش دادن (Web Speech API)...' : '🗣️ تشخیص گفتار زنده (Web Speech API)'}
              </button>

              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                <FileAudio className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                آپلود فایل صوتی
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleAudioFileUpload}
                  className="sr-only"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-bold text-teal-900 bg-teal-50 border border-teal-200 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoExecuteDriverShortcut}
                  onChange={(e) => setAutoExecuteDriverShortcut(e.target.checked)}
                  className="accent-teal-700"
                />
                اجرای خودکار میانبر راننده
              </label>
            </div>

            {transcribingClip && (
              <span className="inline-flex items-center gap-1.5 text-xs text-teal-800 font-semibold">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                در حال پردازش صوت...
              </span>
            )}
          </div>

          {transcribeError && (
            <div
              role="alert"
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2"
            >
              {transcribeError}
            </div>
          )}

          <div>
            <label htmlFor="transcript-output" className="block text-xs font-bold text-slate-700 mb-1">
              متن پیاده‌شده (قابل ویرایش)
            </label>
            <textarea
              id="transcript-output"
              rows={3}
              value={transcriptText}
              onChange={(e) => setTranscriptText(e.target.value)}
              dir="auto"
              placeholder="متن استخراج‌شده از صوت اینجا نمایش داده می‌شود..."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={transcriptText.trim().length === 0}
              onClick={() => onSendTranscriptToRouting(transcriptText)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-40 rounded-xl cursor-pointer"
            >
              <RouteIcon className="w-3.5 h-3.5" aria-hidden="true" />
              ارسال به مسیریاب RAG
            </button>
            <button
              type="button"
              disabled={transcriptText.trim().length === 0}
              onClick={() => onChatDraftChange(transcriptText)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-xl cursor-pointer"
            >
              ارسال به چت‌بات
            </button>
            <button
              type="button"
              disabled={transcriptText.trim().length === 0}
              onClick={handleCopyTranscript}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
            >
              {copiedTranscript ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  کپی شد
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  کپی متن
                </>
              )}
            </button>
          </div>
        </section>

        {/* Panel C: Driver Voice Shortcuts */}
        <DriverVoiceShortcutsPanel
          compact
          speechRate={speechRate}
          speechVolume={voiceVolume / 100}
          preferredVoiceUri={selectedVoiceUri}
          onSpokenOutput={(text) => setSpeechDebugLog(text)}
        />
      </div>

      {/* Right Column: Multi-Turn Gemini Chatbot */}
      <div className="lg:col-span-6">
        <GeminiChatPanel
          records={records}
          activeRoute={activeRoute}
          messages={chatMessages}
          onMessagesChange={onChatMessagesChange}
          draftInput={chatDraft}
          onDraftInputChange={onChatDraftChange}
        />
      </div>
    </div>
  );
}
