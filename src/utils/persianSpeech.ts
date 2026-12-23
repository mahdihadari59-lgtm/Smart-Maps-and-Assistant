/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PersianSpeechStyle = 'navigation' | 'instruction' | 'tour_guide' | 'dialect_guide';
export type PersianSpeechEngine = 'gemini-tts' | 'elevenlabs' | 'browser';

export interface SpeakPersianOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  voice?: string;
  preferredBrowserVoiceUri?: string;
  language?: string;
  style?: PersianSpeechStyle;
  preferElevenLabs?: boolean;
  onStart?: (engine: PersianSpeechEngine) => void;
  onEnd?: (engine: PersianSpeechEngine) => void;
  onError?: (message: string) => void;
}

const PERSIAN_UNITS_MAP: Array<[RegExp, string]> = [
  [/\bkm\/h\b/gi, 'کیلومتر بر ساعت'],
  [/\bkmh\b/gi, 'کیلومتر بر ساعت'],
  [/\bkm\b/gi, 'کیلومتر'],
  [/\bک\.?\s?م\b/g, 'کیلومتر'],
  [/\bGPS\b/gi, 'جی‌پی‌اس'],
  [/\bCNG\b/gi, 'سی‌ان‌جی'],
  [/\bPOI\b/gi, 'مکان شهری'],
  [/\bHDP\b/gi, 'هرمزگان هوشمند'],
  [/\bAPI\b/gi, 'ای‌پی‌آی'],
  [/\bTTS\b/gi, 'تبدیل متن به گفتار'],
  [/\bRAG\b/gi, 'دانش‌بنیان'],
  [/\bPDF\b/gi, 'پی‌دی‌اف'],
  [/\bWeb Speech API\b/gi, 'موتور صوتی مرورگر'],
  [/(\d)\s*%/g, '$1 درصد'],
  [/(\d)\s*°\s*/g, '$1 درجه '],
];

const PERSIAN_ABBREV_MAP: Array<[RegExp, string]> = [
  [/(^|\s)خ\.\s*/g, '$1خیابان '],
  [/(^|\s)م\.\s*/g, '$1میدان '],
  [/(^|\s)ب\.\s*/g, '$1بلوار '],
  [/(^|\s)ک\.\s*/g, '$1کوچه '],
  [/(^|\s)ش\.\s*/g, '$1شهرک '],
  [/(^|\s)ت\.\s*/g, '$1تقاطع '],
  [/(^|\s)م\s*م\s*/g, '$1متری '],
];

const EMOJI_PATTERN =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]+/gu;

const ENGLISH_TO_PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

function toPersianDigitsForSpeech(value: string): string {
  return value.replace(/\d/g, (digit) => ENGLISH_TO_PERSIAN_DIGITS[Number(digit)] ?? digit);
}

/**
 * Normalizes Persian text so TTS engines (Gemini TTS, ElevenLabs, and browser voices)
 * read instructions smoothly without literal symbols, broken abbreviations, or harsh pauses.
 */
export function normalizePersianForSpeech(rawText: string, language = 'fa-IR'): string {
  if (!rawText) return '';

  let text = rawText;

  // Normalize Arabic variants to standard Persian letters for accurate pronunciation
  text = text
    .replace(/\u064A/g, 'ی')
    .replace(/\u0643/g, 'ک')
    .replace(/\u0629/g, 'ه')
    .replace(/\u0640/g, ''); // tatweel

  // Remove emojis and decorative symbols that engines spell out literally
  text = text.replace(EMOJI_PATTERN, ' ');
  text = text.replace(/[•·▪▸▹►◀◁←→↑↓↔⇒⇐✓✔✕✖✗★☆♦♥♠♣]/g, '، ');
  text = text.replace(/[*_~`#|^]/g, ' ');
  text = text.replace(/[«»“”"]/g, ' ');
  text = text.replace(/\[([^\]]+)\]/g, ' $1 ');
  text = text.replace(/\(([^)]+)\)/g, '، $1، ');

  if (language.toLowerCase().startsWith('fa')) {
    for (const [pattern, replacement] of PERSIAN_UNITS_MAP) {
      text = text.replace(pattern, replacement);
    }
    for (const [pattern, replacement] of PERSIAN_ABBREV_MAP) {
      text = text.replace(pattern, replacement);
    }

    // Read standalone slashes and dashes smoothly as brief pauses
    text = text.replace(/\s*\/\s*/g, ' یا ');
    text = text.replace(/\s+[–—-]\s+/g, '، ');
    text = text.replace(/\s*:\s*/g, '، ');
    text = text.replace(/\s*؛\s*/g, '؛ ');
    text = text.replace(/\s*;\s*/g, '؛ ');

    // Smooth decimal numbers in Persian ("27.5" -> "۲۷ ممیز ۵")
    text = text.replace(/(\d+|[۰-۹]+)\.(\d+|[۰-۹]+)/g, '$1 ممیز $2');
    text = toPersianDigitsForSpeech(text);

    // Strip leftover isolated Latin punctuation noise
    text = text.replace(/\.{2,}/g, '، ');
    text = text.replace(/،\s*،+/g, '، ');
    text = text.replace(/^[،\s]+|[،\s]+$/g, '');
  } else {
    text = text.replace(/\s+/g, ' ');
  }

  // Collapse whitespace & lines into natural sentence breaks
  text = text
    .replace(/\r?\n+/g, '. ')
    .replace(/\.\s*\./g, '.')
    .replace(/،\s*\./g, '.')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (text && !/[.!؟?!]$/.test(text)) {
    text += '.';
  }

  return text;
}

/**
 * Splits long text into natural sentence chunks so browser speechSynthesis
 * does not clip or stall mid-instruction.
 */
function splitIntoSentences(text: string, maxChunkLen = 190): string[] {
  const parts = text
    .split(/(?<=[.!؟?!؛])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  for (const part of parts) {
    if (!current) {
      current = part;
    } else if (current.length + part.length + 1 <= maxChunkLen) {
      current = `${current} ${part}`;
    } else {
      chunks.push(current);
      current = part;
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text];
}

// Shared active playback controller so instructions never talk over each other.
let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeAbortController: AbortController | null = null;
let activeRunToken = 0;

export function stopPersianSpeech(): void {
  activeRunToken += 1;

  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }

  if (activeAudioEl) {
    activeAudioEl.onended = null;
    activeAudioEl.onerror = null;
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl = null;
  }

  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser teardown errors
    }
  }
}

export function pausePersianSpeech(): boolean {
  if (activeAudioEl && !activeAudioEl.paused) {
    activeAudioEl.pause();
    return true;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.pause();
    return true;
  }
  return false;
}

export function resumePersianSpeech(rate?: number): boolean {
  if (activeAudioEl && activeAudioEl.paused) {
    if (rate !== undefined) {
      activeAudioEl.playbackRate = Math.max(0.65, Math.min(1.8, rate));
    }
    void activeAudioEl.play();
    return true;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.resume();
    return true;
  }
  return false;
}

export function setActivePersianSpeechRate(rate: number): void {
  if (activeAudioEl) {
    activeAudioEl.playbackRate = Math.max(0.65, Math.min(1.8, rate));
  }
}

function pickBestPersianBrowserVoice(
  voices: SpeechSynthesisVoice[],
  language: string,
  preferredUri?: string
): SpeechSynthesisVoice | undefined {
  if (preferredUri) {
    const exact = voices.find((v) => v.voiceURI === preferredUri);
    if (exact) return exact;
  }

  const lowerLang = language.toLowerCase();
  const isPersian = lowerLang.startsWith('fa');

  if (isPersian) {
    const scored = voices
      .filter((v) => {
        const vl = v.lang.toLowerCase();
        const vn = v.name.toLowerCase();
        return (
          vl.startsWith('fa') ||
          vl.includes('ir') ||
          vn.includes('persian') ||
          vn.includes('farsi')
        );
      })
      .sort((a, b) => {
        const score = (v: SpeechSynthesisVoice) => {
          const n = v.name.toLowerCase();
          let s = 0;
          if (v.lang.toLowerCase() === 'fa-ir') s += 4;
          if (n.includes('natural') || n.includes('neural') || n.includes('online')) s += 5;
          if (n.includes('google')) s += 3;
          if (!v.localService) s += 2;
          return s;
        };
        return score(b) - score(a);
      });
    if (scored[0]) return scored[0];
  }

  const prefix = lowerLang.split('-')[0];
  return (
    voices.find((v) => v.lang.toLowerCase() === lowerLang) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix))
  );
}

function speakWithBrowserQueue(
  normalizedText: string,
  options: SpeakPersianOptions,
  runToken: number
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onError?.('مرورگر شما از پخش صوتی پشتیبانی نمی‌کند.');
    return;
  }

  const language = options.language || 'fa-IR';
  const chunks = splitIntoSentences(normalizedText, 180);
  const voices = window.speechSynthesis.getVoices();
  const bestVoice = pickBestPersianBrowserVoice(
    voices,
    language,
    options.preferredBrowserVoiceUri
  );
  // Slightly calmer default pace makes Persian voices noticeably clearer & less rushed
  const targetRate = Math.max(
    0.72,
    Math.min(1.75, options.rate !== undefined ? options.rate : 0.94)
  );
  const targetPitch = Math.max(0.7, Math.min(1.4, options.pitch ?? 1.0));
  const targetVolume = Math.max(0, Math.min(1, options.volume ?? 1.0));

  try {
    window.speechSynthesis.resume();
    window.speechSynthesis.cancel();
  } catch {
    // Ignore resume errors
  }

  let index = 0;
  let started = false;

  const speakNext = () => {
    if (runToken !== activeRunToken) return;
    if (index >= chunks.length) {
      options.onEnd?.('browser');
      return;
    }

    const chunk = chunks[index];
    index += 1;

    const utterance = new SpeechSynthesisUtterance(chunk);
    utterance.lang = language;
    utterance.rate = targetRate;
    utterance.pitch = targetPitch;
    utterance.volume = targetVolume;
    if (bestVoice) {
      utterance.voice = bestVoice;
    }

    utterance.onstart = () => {
      if (runToken !== activeRunToken) return;
      if (!started) {
        started = true;
        options.onStart?.('browser');
      }
    };
    utterance.onend = () => {
      if (runToken !== activeRunToken) return;
      speakNext();
    };
    utterance.onerror = (event) => {
      if (runToken !== activeRunToken) return;
      if (event.error === 'interrupted' || event.error === 'canceled') return;
      options.onError?.(`خطای پخش صوتی مرورگر: ${event.error}`);
    };

    window.speechSynthesis.speak(utterance);
  };

  speakNext();
}

async function playAudioBlob(
  blob: Blob,
  engine: PersianSpeechEngine,
  options: SpeakPersianOptions,
  runToken: number
): Promise<void> {
  if (runToken !== activeRunToken) return;

  const url = URL.createObjectURL(blob);
  activeAudioUrl = url;
  const audio = new Audio(url);
  audio.playbackRate = Math.max(0.65, Math.min(1.8, options.rate ?? 1.0));
  audio.volume = Math.max(0, Math.min(1, options.volume ?? 1.0));
  activeAudioEl = audio;

  audio.onended = () => {
    if (runToken !== activeRunToken) return;
    if (activeAudioUrl) {
      URL.revokeObjectURL(activeAudioUrl);
      activeAudioUrl = null;
    }
    activeAudioEl = null;
    options.onEnd?.(engine);
  };

  audio.onerror = () => {
    if (runToken !== activeRunToken) return;
    if (activeAudioUrl) {
      URL.revokeObjectURL(activeAudioUrl);
      activeAudioUrl = null;
    }
    activeAudioEl = null;
    options.onError?.('خطا در پخش فایل صوتی تولیدشده.');
  };

  options.onStart?.(engine);
  await audio.play();
}

/**
 * Speaks Persian (or localized) instructions fluently:
 * 1) Optional ElevenLabs when explicitly preferred and configured
 * 2) Gemini 3.8 Flash-Lite TTS (/api/tts/persian) for natural, fluid Persian narration
 * 3) Graceful fallback to enhanced, sentence-chunked browser SpeechSynthesis
 */
export async function speakPersianFluently(
  rawText: string,
  options: SpeakPersianOptions = {}
): Promise<PersianSpeechEngine | null> {
  const language = options.language || 'fa-IR';
  const normalized = normalizePersianForSpeech(rawText, language);
  if (!normalized) return null;

  stopPersianSpeech();
  const runToken = activeRunToken;
  const abortController = new AbortController();
  activeAbortController = abortController;

  const tryFetchAudio = async (
    url: string,
    body: Record<string, unknown>,
    engine: PersianSpeechEngine
  ): Promise<boolean> => {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: abortController.signal,
      });
      if (!response.ok) return false;
      const blob = await response.blob();
      if (blob.size < 256 || runToken !== activeRunToken) return false;
      activeAbortController = null;
      await playAudioBlob(blob, engine, options, runToken);
      return true;
    } catch {
      return false;
    }
  };

  if (options.preferElevenLabs) {
    const ok = await tryFetchAudio(
      '/api/tts/elevenlabs',
      { text: normalized },
      'elevenlabs'
    );
    if (ok) return 'elevenlabs';
    if (runToken !== activeRunToken) return null;
  }

  const geminiOk = await tryFetchAudio(
    '/api/tts/persian',
    {
      text: normalized,
      voice: options.voice,
      style: options.style || 'instruction',
      language,
    },
    'gemini-tts'
  );
  if (geminiOk) return 'gemini-tts';
  if (runToken !== activeRunToken) return null;

  activeAbortController = null;
  speakWithBrowserQueue(normalized, options, runToken);
  return 'browser';
}
