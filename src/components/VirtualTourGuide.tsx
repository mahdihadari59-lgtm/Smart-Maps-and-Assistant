/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Globe2,
  Headphones,
  MessageSquareText,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  GUIDE_LANGUAGES,
  GUIDE_UI_STRINGS,
  type GuideLanguage,
  type QuickTopicKey,
  type VirtualTourScene,
} from '../data/hormozganVirtualTour';
import { normalizePersianForSpeech } from '../utils/persianSpeech';

export interface GuideNarrationRequest {
  id: number;
  title: string;
  text: string;
  autoPlay?: boolean;
}

interface VirtualTourGuideProps {
  scene: VirtualTourScene;
  language: GuideLanguage;
  onLanguageChange: (lang: GuideLanguage) => void;
  externalRequest: GuideNarrationRequest | null;
}

const SPEED_OPTIONS = [0.85, 1, 1.2];
const QUICK_TOPICS: QuickTopicKey[] = ['bestTime', 'access', 'research', 'culture'];

export function VirtualTourGuide({
  scene,
  language,
  onLanguageChange,
  externalRequest,
}: VirtualTourGuideProps) {
  const [autoNarrate, setAutoNarrate] = useState(false);
  const [rate, setRate] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [activeTopic, setActiveTopic] = useState<QuickTopicKey | null>(null);
  const [transcriptTitle, setTranscriptTitle] = useState<string>('');
  const [transcriptText, setTranscriptText] = useState<string>('');
  const [elevenAvailable, setElevenAvailable] = useState(false);
  const [useElevenLabs, setUseElevenLabs] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const lastSceneIdRef = useRef<string>(scene.id);
  const lastExternalIdRef = useRef<number | null>(null);

  const langMeta = useMemo(
    () => GUIDE_LANGUAGES.find((l) => l.code === language) ?? GUIDE_LANGUAGES[0],
    [language]
  );
  const ui = GUIDE_UI_STRINGS[language];

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    let active = true;
    fetch('/api/settings/elevenlabs')
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg: { configured?: boolean } | null) => {
        if (!active || !cfg) return;
        const ok = Boolean(cfg.configured);
        setElevenAvailable(ok);
        setUseElevenLabs(ok);
      })
      .catch(() => {
        // Fallback to browser Web Speech API
      });
    return () => {
      active = false;
    };
  }, []);

  // Load voices list safely
  useEffect(() => {
    if (!speechSupported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) setAvailableVoices(list);
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [speechSupported]);

  const matchingVoice = useMemo(() => {
    if (availableVoices.length === 0) return null;
    const exact = availableVoices.find(
      (v) => v.lang.toLowerCase() === langMeta.bcp47.toLowerCase()
    );
    if (exact) return exact;
    const prefix = availableVoices.find((v) =>
      v.lang.toLowerCase().startsWith(langMeta.code)
    );
    return prefix ?? null;
  }, [availableVoices, langMeta]);

  const stopSpeech = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setIsLoadingAudio(false);
    setIsSpeaking(false);
    setIsPaused(false);
  }, [speechSupported]);

  const speakWithBrowser = useCallback(
    (text: string) => {
      if (!speechSupported) return;
      const normalized = normalizePersianForSpeech(text, langMeta.bcp47);
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(normalized);
      utterance.lang = langMeta.bcp47;
      utterance.rate = langMeta.bcp47.startsWith('fa') ? Math.max(0.75, rate * 0.94) : rate;
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        setIsPaused(false);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [langMeta.bcp47, matchingVoice, rate, speechSupported]
  );

  const speakText = useCallback(
    (text: string, title?: string, styleOverride?: 'dialect_guide' | 'tour_guide') => {
      if (title !== undefined) setTranscriptTitle(title);
      setTranscriptText(text);
      stopSpeech();

      const normalized = normalizePersianForSpeech(text, langMeta.bcp47);
      const endpoint =
        useElevenLabs && elevenAvailable ? '/api/tts/elevenlabs' : '/api/tts/persian';
      const ttsStyle = styleOverride ?? (language === 'bnd' ? 'dialect_guide' : 'tour_guide');
      const payload =
        endpoint === '/api/tts/elevenlabs'
          ? { text: normalized }
          : { text: normalized, style: ttsStyle, language: langMeta.bcp47 };

      setIsLoadingAudio(true);
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then(async (res) => {
          if (!res.ok) throw new Error('TTS synthesis failed');
          return await res.blob();
        })
        .then(async (blob) => {
          if (blob.size < 256) throw new Error('Empty audio payload');
          const url = URL.createObjectURL(blob);
          audioUrlRef.current = url;
          const audio = new Audio(url);
          audio.playbackRate = rate;
          audioRef.current = audio;
          audio.onended = () => {
            setIsSpeaking(false);
            setIsPaused(false);
            if (audioUrlRef.current) {
              URL.revokeObjectURL(audioUrlRef.current);
              audioUrlRef.current = null;
            }
          };
          audio.onerror = () => {
            setIsSpeaking(false);
            setIsPaused(false);
          };
          setIsLoadingAudio(false);
          setIsSpeaking(true);
          setIsPaused(false);
          await audio.play();
        })
        .catch(() => {
          setIsLoadingAudio(false);
          speakWithBrowser(normalized);
        });
    },
    [elevenAvailable, langMeta.bcp47, language, rate, speakWithBrowser, stopSpeech, useElevenLabs]
  );

  // Stop speech when unmounting
  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  // Update transcript when scene or language changes
  useEffect(() => {
    setActiveTopic(null);
    setTranscriptTitle(scene.title[language]);
    setTranscriptText(scene.narration[language]);

    const sceneChanged = lastSceneIdRef.current !== scene.id;
    lastSceneIdRef.current = scene.id;

    if (sceneChanged && autoNarrate) {
      speakText(scene.narration[language], scene.title[language]);
    } else {
      stopSpeech();
    }
  }, [scene, language, autoNarrate, speakText, stopSpeech]);

  // Handle hotspot narration trigger from 360° viewer
  useEffect(() => {
    if (!externalRequest || externalRequest.id === lastExternalIdRef.current) return;
    lastExternalIdRef.current = externalRequest.id;
    setActiveTopic(null);
    setTranscriptTitle(externalRequest.title);
    setTranscriptText(externalRequest.text);
    if (externalRequest.autoPlay !== false) {
      speakText(externalRequest.text, externalRequest.title);
    }
  }, [externalRequest, speakText]);

  const handlePlayToggle = () => {
    if (audioRef.current && isSpeaking && !isPaused) {
      audioRef.current.pause();
      setIsPaused(true);
      return;
    }
    if (audioRef.current && isSpeaking && isPaused) {
      audioRef.current.playbackRate = rate;
      void audioRef.current.play();
      setIsPaused(false);
      return;
    }
    if (speechSupported && isSpeaking && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
      return;
    }
    if (speechSupported && isSpeaking && isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      return;
    }
    speakText(transcriptText || scene.narration[language], transcriptTitle || scene.title[language]);
  };

  const handleQuickTopic = (topic: QuickTopicKey) => {
    setActiveTopic(topic);
    const answer = scene.quickAnswers[topic][language];
    const title = `${ui.topics[topic]} — ${scene.title[language]}`;
    speakText(answer, title);
  };

  const voiceMissingForSelectedLang =
    !(useElevenLabs && elevenAvailable) &&
    speechSupported &&
    availableVoices.length > 0 &&
    !matchingVoice;

  return (
    <section
      className="overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-5 text-white shadow-sm sm:p-6"
      dir={langMeta.dir}
    >
      {/* Header Row */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35">
            <Headphones className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-white">{ui.assistantTitle}</h3>
            <p className="text-xs text-indigo-200">{ui.assistantRole}</p>
          </div>
        </div>

        {/* Multilingual Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 p-1">
          <Globe2 className="mx-1.5 h-4 w-4 text-emerald-300 hidden sm:block" />
          {GUIDE_LANGUAGES.map((lang) => {
            const active = lang.code === language;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onLanguageChange(lang.code)}
                className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="font-mono text-[10px] opacity-80">{lang.shortCode}</span>
                <span>{lang.nativeName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Audio Player Controls & Live Waveform */}
      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-white/15 bg-white/5 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handlePlayToggle}
            disabled={isLoadingAudio || (!speechSupported && !(useElevenLabs && elevenAvailable))}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm transition hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
          >
            {isLoadingAudio ? (
              <span>...</span>
            ) : isSpeaking && !isPaused ? (
              <>
                <Pause className="h-4 w-4" />
                {ui.pauseBtn}
              </>
            ) : isSpeaking && isPaused ? (
              <>
                <Play className="h-4 w-4" />
                {ui.resumeBtn}
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                {ui.playBtn}
              </>
            )}
          </button>

          {elevenAvailable && (
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setUseElevenLabs((prev) => !prev);
              }}
              className={`rounded-xl border px-3 py-2 text-[11px] font-bold transition cursor-pointer ${
                useElevenLabs
                  ? 'border-purple-400/60 bg-purple-500/25 text-purple-100'
                  : 'border-white/20 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {useElevenLabs ? 'ElevenLabs HD' : 'Web Speech'}
            </button>
          )}

          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeech}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500/80 cursor-pointer"
            >
              <Square className="h-3.5 w-3.5" />
              {ui.stopBtn}
            </button>
          )}

          {/* Status & Audio Bars */}
          <div className="flex items-center gap-2 rounded-xl bg-slate-950/45 px-3 py-2 text-[11px] font-medium text-emerald-200">
            {isSpeaking && !isPaused ? (
              <div className="flex h-3.5 items-end gap-0.5" aria-hidden="true">
                <span className="h-2 w-0.5 animate-pulse rounded-full bg-emerald-400" />
                <span className="h-3.5 w-0.5 animate-pulse rounded-full bg-emerald-300" />
                <span className="h-2.5 w-0.5 animate-pulse rounded-full bg-emerald-400" />
                <span className="h-3 w-0.5 animate-pulse rounded-full bg-emerald-200" />
              </div>
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-indigo-300" />
            )}
            <span>
              {isSpeaking && !isPaused
                ? ui.speakingStatus
                : isPaused
                  ? ui.pausedStatus
                  : ui.readyStatus}
            </span>
          </div>
        </div>

        {/* Speed & Auto-Narrate Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-indigo-200">
            <span>{ui.speedLabel}:</span>
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setRate(opt)}
                className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold transition cursor-pointer ${
                  rate === opt
                    ? 'bg-indigo-400 text-slate-950'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {opt}×
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-200">
            <input
              type="checkbox"
              checked={autoNarrate}
              onChange={(e) => setAutoNarrate(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-white/30 accent-emerald-500"
            />
            {ui.autoNarrate}
          </label>
        </div>
      </div>

      {/* Honest Notice if Browser Lacks Installed Voice for Selected Language */}
      {voiceMissingForSelectedLang && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-2.5 text-[11px] text-amber-100">
          <VolumeX className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
          <p>{ui.noVoiceNotice}</p>
        </div>
      )}

      {/* Teleprompter Live Script */}
      <div className="mt-4 rounded-2xl border border-white/15 bg-slate-950/60 p-4 sm:p-5">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold text-emerald-300">
          <MessageSquareText className="h-4 w-4 shrink-0" />
          <span>{transcriptTitle || scene.title[language]}</span>
        </div>
        <p className="text-sm leading-7 text-slate-100">
          {transcriptText || scene.narration[language]}
        </p>
      </div>

      {/* Quick Assistant Question Buttons */}
      <div className="mt-4 space-y-2">
        <div className="text-[11px] font-bold text-indigo-200">
          {ui.quickTopicsTitle}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {QUICK_TOPICS.map((topic) => {
            const isSelected = activeTopic === topic;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => handleQuickTopic(topic)}
                className={`hdp-card-lift rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                  isSelected
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/15 bg-white/5 text-slate-100 hover:border-emerald-400/50 hover:bg-white/10'
                }`}
              >
                {ui.topics[topic]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Local Hormozgan / Bandari Dialect Mini-Glossary */}
      {scene.localGlossary.length > 0 && (
        <div className="mt-5 border-t border-white/10 pt-4 space-y-2.5" dir="rtl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-bold text-amber-200">
              واژه‌نامه محلی و گویش بندری این صحنه (برای شنیدن تلفظ کلیک کنید):
            </div>
            {language !== 'bnd' && (
              <button
                type="button"
                onClick={() => onLanguageChange('bnd')}
                className="text-[11px] font-bold text-emerald-300 underline decoration-emerald-400/50 underline-offset-4 hover:text-emerald-200 cursor-pointer"
              >
                تغییر تور لیدر به گویش بندری
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {scene.localGlossary.map((entry) => (
              <button
                key={entry.term}
                type="button"
                onClick={() =>
                  speakText(
                    `${entry.term}. یعنی: ${entry.meaningFa}. مثال: ${entry.sampleSentenceFa}`,
                    `واژه محلی: ${entry.term}`,
                    'dialect_guide'
                  )
                }
                className="hdp-card-lift group text-right rounded-2xl border border-white/15 bg-white/5 p-3 hover:border-amber-300/60 hover:bg-white/10 cursor-pointer"
              >
                <span className="hdp-sheen-layer" aria-hidden="true" />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-amber-200">{entry.term}</span>
                  <Volume2 className="hdp-icon-nudge h-3.5 w-3.5 shrink-0 text-emerald-300" />
                </div>
                <div className="mt-1 text-[11px] font-medium text-slate-200 leading-snug">
                  {entry.meaningFa}
                </div>
                <div className="mt-1.5 text-[10px] text-indigo-200/90 leading-relaxed line-clamp-2">
                  «{entry.sampleSentenceFa}»
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
