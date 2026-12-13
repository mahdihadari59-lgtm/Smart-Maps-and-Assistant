import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Loader2, MessageSquare, Mic, RotateCcw, Send, Square } from 'lucide-react';
import type {
  ChatMessage,
  ChatModelChoice,
  ComputedRoutePlan,
  GeoRecord,
} from '../types/geo.ts';

interface GeminiChatPanelProps {
  records: GeoRecord[];
  activeRoute?: ComputedRoutePlan | null;
  messages: ChatMessage[];
  onMessagesChange: (next: ChatMessage[]) => void;
  draftInput?: string;
  onDraftInputChange?: (val: string) => void;
}

const STARTER_PROMPTS = [
  'Summarize unnamed records remaining in Bandar Abbas and Qeshm',
  'کدام بازارهای سنتی در مسیر فعلی یا پایگاه داده ثبت شده‌اند؟',
  'Suggest a half-day route connecting historic POIs and markets in Bandar Abbas',
];

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to encode audio blob.'));
    reader.readAsDataURL(blob);
  });
}

export function GeminiChatPanel({
  records,
  activeRoute = null,
  messages,
  onMessagesChange,
  draftInput,
  onDraftInputChange,
}: GeminiChatPanelProps) {
  const [localInput, setLocalInput] = useState('');
  const [model, setModel] = useState<ChatModelChoice>('gemini-4-hydrogen');
  const [sending, setSending] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const inputValue = draftInput !== undefined ? draftInput : localInput;
  const setInputValue = (val: string) => {
    if (onDraftInputChange) {
      onDraftInputChange(val);
    } else {
      setLocalInput(val);
    }
  };

  const dbContext = useMemo(() => {
    const summaryLines = records
      .slice(0, 24)
      .map(
        (r) =>
          `[${r.sourceId}] (${r.tableName}, ${r.status}) ${r.name} — ${r.city} (${r.lat.toFixed(4)}, ${r.lon.toFixed(4)})${r.address ? ` — ${r.address}` : ''}`
      );
    const routeBlock =
      activeRoute && activeRoute.stops.length > 0
        ? [
            '',
            `Active Computed Route from ${activeRoute.originLabel} (${activeRoute.totalDistanceKm} km, ${activeRoute.totalDurationMin} min):`,
            ...activeRoute.stops.map(
              (s) =>
                `Stop ${s.order}: ${s.record.name} [${s.record.sourceId}] (${s.legDistanceKm} km, ${s.legDurationMin} min)`
            ),
          ].join('\n')
        : '';

    return `Total records: ${records.length}\n${summaryLines.join('\n')}${routeBlock}`;
  }, [records, activeRoute]);

  const sendMessageText = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    onMessagesChange(nextHistory);
    setInputValue('');
    setSending(true);
    setError(null);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          message: text,
          dbContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Chat request failed.');
      }
      const replyMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: data.reply || 'No response received.',
        modelUsed: (data.modelUsed as ChatModelChoice) || model,
        createdAt: new Date().toISOString(),
      };
      onMessagesChange([...nextHistory, replyMsg]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to send chat message.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await sendMessageText(inputValue);
  };

  const toggleVoiceDictation = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is not supported in this browser environment.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size === 0) return;

        setTranscribing(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const res = await fetch('/api/audio/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType: blob.type || 'audio/webm',
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Audio transcription failed.');
          }
          if (data.transcript) {
            setInputValue(inputValue ? `${inputValue.trim()} ${data.transcript}` : data.transcript);
          }
        } catch (err: unknown) {
          setError(err instanceof Error ? err.message : 'Transcription failed.');
        } finally {
          setTranscribing(false);
        }
      };

      recorder.start();
      setRecording(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to access microphone.');
      setRecording(false);
    }
  };

  return (
    <section
      aria-label="Multi-Turn Gemini Geo & Routing Assistant"
      className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
    >
      {/* Header + Model Selector */}
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Hormozgan Geo &amp; Routing Chat
            </h3>
            <p className="text-[11px] text-slate-500">
              Multi-turn assistant grounded in {records.length} database records
              {activeRoute && activeRoute.stops.length > 0
                ? ` · ${activeRoute.stops.length}-stop active route`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Select Gemini chat model"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setModel('gemini-4-hydrogen')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                model === 'gemini-4-hydrogen'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hydrogen
            </button>
            <button
              type="button"
              onClick={() => setModel('gemini-3.1-flash-lite')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                model === 'gemini-3.1-flash-lite'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Flash-Lite
            </button>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onMessagesChange([]);
                setError(null);
              }}
              title="Reset conversation thread"
              aria-label="Reset conversation thread"
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Conversation Thread */}
      <div className="p-4 space-y-3 min-h-[240px] max-h-[380px] overflow-y-auto bg-slate-50/50">
        {messages.length === 0 ? (
          <div className="space-y-3 py-4">
            <p className="text-xs text-slate-600">
              Ask multi-turn questions about Hormozgan POIs, unnamed records, or your computed route:
            </p>
            <div className="grid grid-cols-1 gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessageText(prompt)}
                  dir="auto"
                  className="text-left px-3 py-2 text-xs text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-800'
                }`}
                dir="auto"
              >
                {msg.text}
              </div>
              <span className="text-[10px] text-slate-400 mt-1 px-1">
                {msg.role === 'user'
                  ? 'You'
                  : `Assistant · ${msg.modelUsed || model}`}
              </span>
            </div>
          ))
        )}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-700" aria-hidden="true" />
            <span>Thinking with {model}...</span>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mx-4 mt-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
        >
          {error}
        </div>
      )}

      {/* Composer with Voice Dictation */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-slate-200 bg-white flex items-end gap-2"
      >
        <div className="flex-1">
          <label htmlFor="gemini-chat-input" className="sr-only">
            Message the Hormozgan Geo Assistant
          </label>
          <textarea
            id="gemini-chat-input"
            rows={2}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessageText(inputValue);
              }
            }}
            dir="auto"
            placeholder="Ask a follow-up question in Persian or English..."
            className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 resize-none"
          />
        </div>

        <button
          type="button"
          onClick={toggleVoiceDictation}
          disabled={transcribing || sending}
          title={recording ? 'Stop voice dictation' : 'Dictate message via microphone'}
          aria-label={recording ? 'Stop voice dictation' : 'Dictate message via microphone'}
          className={`p-2.5 rounded-lg border transition-colors shrink-0 cursor-pointer ${
            recording
              ? 'bg-red-50 border-red-300 text-red-700'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {transcribing ? (
            <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
          ) : recording ? (
            <Square className="w-4 h-4 fill-current" />
          ) : (
            <Mic className="w-4 h-4" />
          )}
        </button>

        <button
          type="submit"
          disabled={sending || inputValue.trim().length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          Send
        </button>
      </form>
    </section>
  );
}
