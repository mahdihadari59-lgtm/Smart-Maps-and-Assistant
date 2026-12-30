/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Headphones,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import {
  HORMOZGAN_VIRTUAL_SCENES,
  type VirtualTourScene,
} from '../data/hormozganVirtualTour.ts';
import { speakPersianFluently, stopPersianSpeech } from '../utils/persianSpeech.ts';

interface HomeTourismGuidePanelProps {
  onOpenTourism: () => void;
}

type VoiceMode = 'bnd' | 'fa';

export function HomeTourismGuidePanel({ onOpenTourism }: HomeTourismGuidePanelProps) {
  const [selectedSceneId, setSelectedSceneId] = useState<string>(HORMOZGAN_VIRTUAL_SCENES[0].id);
  const [voiceMode, setVoiceMode] = useState<VoiceMode>('bnd');
  const [playingSceneId, setPlayingSceneId] = useState<string | null>(null);

  const activeScene: VirtualTourScene =
    HORMOZGAN_VIRTUAL_SCENES.find((s) => s.id === selectedSceneId) ?? HORMOZGAN_VIRTUAL_SCENES[0];

  useEffect(() => {
    return () => {
      stopPersianSpeech();
    };
  }, []);

  const handleTogglePlay = async (scene: VirtualTourScene) => {
    if (playingSceneId === scene.id) {
      stopPersianSpeech();
      setPlayingSceneId(null);
      return;
    }

    stopPersianSpeech();
    setSelectedSceneId(scene.id);
    setPlayingSceneId(scene.id);

    const script =
      voiceMode === 'bnd'
        ? scene.narration.bnd
        : scene.narration.fa;

    await speakPersianFluently(script, {
      style: voiceMode === 'bnd' ? 'dialect_guide' : 'tour_guide',
      language: 'fa-IR',
      onEnd: () => setPlayingSceneId((prev) => (prev === scene.id ? null : prev)),
      onError: () => setPlayingSceneId((prev) => (prev === scene.id ? null : prev)),
    });
  };

  const handlePlayWord = async (term: string, meaningFa: string) => {
    stopPersianSpeech();
    setPlayingSceneId(`word-${term}`);
    await speakPersianFluently(`${term}. یعنی: ${meaningFa}`, {
      style: 'dialect_guide',
      language: 'fa-IR',
      onEnd: () => setPlayingSceneId((prev) => (prev === `word-${term}` ? null : prev)),
      onError: () => setPlayingSceneId((prev) => (prev === `word-${term}` ? null : prev)),
    });
  };

  return (
    <section
      className="hdp-card-reveal hdp-delay-3 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-xs space-y-5"
      dir="rtl"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-teal-800">
            <Compass className="h-4 w-4 text-teal-700" />
            <span>راهنمای صوتی گردشگری با گویش محلی هرمزگان</span>
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
            سفر صوتی به سواحل و جزایر خلیج فارس
          </h2>
          <p className="text-xs text-slate-600">
            هر مقصد را با صدای محلی بندری یا فارسی معیار بشنوید و با واژه‌های اصیل بومی آشنا شوید.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Voice Mode Segmented Switch */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                stopPersianSpeech();
                setPlayingSceneId(null);
                setVoiceMode('bnd');
              }}
              className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                voiceMode === 'bnd'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              گویش بندری محلی
            </button>
            <button
              type="button"
              onClick={() => {
                stopPersianSpeech();
                setPlayingSceneId(null);
                setVoiceMode('fa');
              }}
              className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                voiceMode === 'fa'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              فارسی معیار
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenTourism}
            className="hdp-card-lift inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
          >
            <span>تور کامل ۳۶۰°</span>
            <ArrowLeft className="hdp-icon-nudge h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Featured Active Destination Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="group hdp-card-lift relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 lg:col-span-5 min-h-[240px]">
          <img
            key={activeScene.id}
            src={activeScene.imageUrl}
            alt={activeScene.title[voiceMode]}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
          <div className="absolute inset-x-4 bottom-4 space-y-2 text-white">
            <div className="text-[11px] font-medium text-amber-300">
              {activeScene.countyFa}
            </div>
            <h3 className="text-lg font-extrabold leading-snug">
              {activeScene.title[voiceMode]}
            </h3>
            <p className="text-xs text-slate-200 line-clamp-2">
              {activeScene.subtitle[voiceMode]}
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-slate-500">
                {voiceMode === 'bnd'
                  ? 'روایت گرم با گویش بندری'
                  : 'روایت رسمی راهنمای گردشگری'}
              </div>
              <button
                type="button"
                onClick={() => void handleTogglePlay(activeScene)}
                className={`hdp-card-lift inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer ${
                  playingSceneId === activeScene.id
                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {playingSceneId === activeScene.id ? (
                  <>
                    <Square className="h-3.5 w-3.5" />
                    توقف پخش
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    {voiceMode === 'bnd' ? 'پخش با گویش بندری' : 'پخش راهنمای صوتی'}
                  </>
                )}
              </button>
            </div>

            <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-800">
              {activeScene.narration[voiceMode]}
            </p>
          </div>

          {/* Interactive Local Dialect Vocabulary Strip */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
              <Headphones className="h-3.5 w-3.5" />
              <span>واژه‌های بومی این منطقه (برای شنیدن بزنید):</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {activeScene.localGlossary.slice(0, 3).map((item) => {
                const isWordPlaying = playingSceneId === `word-${item.term}`;
                return (
                  <button
                    key={item.term}
                    type="button"
                    onClick={() => void handlePlayWord(item.term, item.meaningFa)}
                    className={`hdp-card-lift group text-right rounded-xl border p-3 cursor-pointer ${
                      isWordPlaying
                        ? 'border-amber-400 bg-amber-50'
                        : 'border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/40'
                    }`}
                  >
                    <span className="hdp-sheen-layer" aria-hidden="true" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900">{item.term}</span>
                      <Volume2 className="hdp-icon-nudge h-3.5 w-3.5 text-teal-700" />
                    </div>
                    <div className="mt-1 text-[11px] text-slate-600 line-clamp-2">
                      {item.meaningFa}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 6-Destination Selector Strip with Smooth Hover Lift */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {HORMOZGAN_VIRTUAL_SCENES.map((scene, idx) => {
          const isSelected = scene.id === activeScene.id;
          const isPlaying = playingSceneId === scene.id;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => {
                if (scene.id !== activeScene.id) {
                  stopPersianSpeech();
                  setPlayingSceneId(null);
                  setSelectedSceneId(scene.id);
                }
              }}
              className={`hdp-card-lift hdp-card-reveal hdp-delay-${(idx % 6) + 1} group overflow-hidden rounded-2xl border text-right cursor-pointer ${
                isSelected
                  ? 'border-teal-600 ring-2 ring-teal-500/25 bg-teal-50/60'
                  : 'border-slate-200 bg-slate-50/70 hover:border-teal-400 hover:bg-white'
              }`}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                <img
                  src={scene.imageUrl}
                  alt={scene.title.fa}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                {isPlaying && (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-slate-950">
                    <Volume2 className="h-2.5 w-2.5" />
                    در حال پخش
                  </span>
                )}
              </div>
              <div className="p-2.5">
                <div className="text-[10px] font-medium text-slate-500 truncate">
                  {scene.countyFa}
                </div>
                <div className="mt-0.5 text-[11px] font-extrabold text-slate-900 line-clamp-1">
                  {scene.title[voiceMode]}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
