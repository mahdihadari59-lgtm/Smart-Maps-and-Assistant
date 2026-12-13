import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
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
} from 'lucide-react';
import { GeminiChatPanel } from './GeminiChatPanel.tsx';
import type { ChatMessage, ComputedRoutePlan, GeoRecord } from '../types/geo.ts';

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
  // Live Voice API State (gemini-3.8-live)
  const [voice, setVoice] = useState<LiveVoiceOption>('Zephyr');
  const [liveStatus, setLiveStatus] = useState<'disconnected' | 'connecting' | 'connected'>(
    'disconnected'
  );
  const [micMuted, setMicMuted] = useState(false);
  const [liveLogs, setLiveLogs] = useState<LiveTurnLog[]>([]);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveTextNudge, setLiveTextNudge] = useState('');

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
    buffer.getChannelData(0).set(samples);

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

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const contextSummary = records
        .slice(0, 10)
        .map((r) => `${r.name} (${r.city}, ${r.tableName})`)
        .join('; ');
      const wsUrl = `${protocol}//${window.location.host}/api/live-ws?voice=${encodeURIComponent(voice)}&context=${encodeURIComponent(contextSummary)}`;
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Real-Time Live Voice + Speech Transcription */}
      <div className="lg:col-span-6 space-y-6">
        {/* Panel A: Real-Time Live Voice Conversation (gemini-3.8-live) */}
        <section
          aria-label="Live Voice Conversation"
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Radio
                className={`w-4 h-4 ${
                  liveStatus === 'connected' ? 'text-emerald-600' : 'text-teal-700'
                }`}
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  Live Voice Conversation
                </h2>
                <p className="text-xs text-slate-500">
                  Bidirectional 16kHz/24kHz PCM voice channel · gemini-3.8-live
                </p>
              </div>
            </div>

            <span
              className={`text-xs font-medium ${
                liveStatus === 'connected'
                  ? 'text-emerald-700'
                  : liveStatus === 'connecting'
                    ? 'text-amber-700'
                    : 'text-slate-500'
              }`}
            >
              {liveStatus === 'connected'
                ? 'Live Microphone Active'
                : liveStatus === 'connecting'
                  ? 'Connecting...'
                  : 'Disconnected'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[160px]">
              <label htmlFor="live-voice-select" className="block text-xs font-medium text-slate-700 mb-1">
                Voice Persona
              </label>
              <select
                id="live-voice-select"
                value={voice}
                disabled={liveStatus !== 'disconnected'}
                onChange={(e) => setVoice(e.target.value as LiveVoiceOption)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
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
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    micMuted
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {micMuted ? (
                    <>
                      <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                      Muted
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                      Mic Live
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleStartLiveSession}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  liveStatus === 'disconnected'
                    ? 'bg-teal-700 hover:bg-teal-800 text-white'
                    : 'bg-red-600 hover:bg-red-700 text-white'
                }`}
              >
                {liveStatus === 'connecting' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    Cancel
                  </>
                ) : liveStatus === 'connected' ? (
                  <>
                    <PhoneOff className="w-3.5 h-3.5" aria-hidden="true" />
                    End Live Session
                  </>
                ) : (
                  <>
                    <AudioLines className="w-3.5 h-3.5" aria-hidden="true" />
                    Start Live Voice
                  </>
                )}
              </button>
            </div>
          </div>

          {liveError && (
            <div
              role="alert"
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
            >
              {liveError}
            </div>
          )}

          {/* Live Transcript Log */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 min-h-[160px] max-h-[220px] overflow-y-auto space-y-2">
            {liveLogs.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                Start a Live Voice session to speak directly with the Hormozgan Geo Assistant in Persian or English.
              </p>
            ) : (
              liveLogs.map((entry) => (
                <div key={entry.id} className="text-xs">
                  <span
                    className={`font-semibold mr-1.5 ${
                      entry.speaker === 'you' ? 'text-slate-700' : 'text-teal-800'
                    }`}
                  >
                    {entry.speaker === 'you' ? 'You:' : 'Assistant:'}
                  </span>
                  <span className="text-slate-800" dir="auto">
                    {entry.text}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Optional Text Nudge While Connected */}
          <form onSubmit={handleSendLiveText} className="flex items-center gap-2">
            <input
              type="text"
              value={liveTextNudge}
              disabled={liveStatus !== 'connected'}
              onChange={(e) => setLiveTextNudge(e.target.value)}
              dir="auto"
              placeholder={
                liveStatus === 'connected'
                  ? 'Send a text prompt into the active voice session...'
                  : 'Connect Live Voice to send real-time audio or text'
              }
              className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
            <button
              type="submit"
              disabled={liveStatus !== 'connected' || liveTextNudge.trim().length === 0}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-40 rounded-lg cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              Send
            </button>
          </form>
        </section>

        {/* Panel B: Audio Transcription (gemini-3.5-transcribe) */}
        <section
          aria-label="Audio Transcription Studio"
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Audio Transcription
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Record a Persian or English voice note or upload an audio clip · gemini-3.5-transcribe
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleClipRecord}
              disabled={transcribingClip}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                recordingClip
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-teal-700 hover:bg-teal-800 text-white'
              }`}
            >
              {recordingClip ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  Stop Recording
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                  Record Audio Note
                </>
              )}
            </button>

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              <FileAudio className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
              Upload Audio File
              <input
                type="file"
                accept="audio/*"
                onChange={handleAudioFileUpload}
                className="sr-only"
              />
            </label>

            {transcribingClip && (
              <span className="inline-flex items-center gap-1.5 text-xs text-teal-800">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                Transcribing...
              </span>
            )}
          </div>

          {transcribeError && (
            <div
              role="alert"
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
            >
              {transcribeError}
            </div>
          )}

          <div>
            <label htmlFor="transcript-output" className="block text-xs font-medium text-slate-700 mb-1">
              Transcript Output (Editable)
            </label>
            <textarea
              id="transcript-output"
              rows={3}
              value={transcriptText}
              onChange={(e) => setTranscriptText(e.target.value)}
              dir="auto"
              placeholder="Transcribed Persian or English speech will appear here..."
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={transcriptText.trim().length === 0}
              onClick={() => onSendTranscriptToRouting(transcriptText)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-40 rounded-lg cursor-pointer"
            >
              <RouteIcon className="w-3.5 h-3.5" aria-hidden="true" />
              Ask Routing RAG
            </button>
            <button
              type="button"
              disabled={transcriptText.trim().length === 0}
              onClick={() => onChatDraftChange(transcriptText)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-lg cursor-pointer"
            >
              Send to Chatbot
            </button>
            <button
              type="button"
              disabled={transcriptText.trim().length === 0}
              onClick={handleCopyTranscript}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
            >
              {copiedTranscript ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>
        </section>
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
