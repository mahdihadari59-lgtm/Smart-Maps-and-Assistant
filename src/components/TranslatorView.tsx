/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { speakPersianFluently } from '../utils/persianSpeech';
import {
  ArrowLeftRight,
  BookOpen,
  Database,
  Download,
  GraduationCap,
  Languages,
  Loader2,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  BANDARI_LEXICON_STATS,
  buildBandariJsonlDataset,
  retrieveBandariContext,
  type BandariLexiconEntry,
} from '../data/bandariLexicon';
import { DialectDbLearningPanel } from './DialectDbLearningPanel';

type TranslationDirection = 'bandari_to_fa' | 'fa_to_bandari';
type TranslatorSectionMode = 'translator' | 'db_learning';

const SAMPLE_BANDARI = ['دورونی', 'کنجل', 'سوراغ', 'لنج', 'لوار', 'گپ', 'بایی', 'مهیاوه'];
const SAMPLE_PERSIAN = ['قایق کوچک', 'آفتاب‌گردان', 'خرما', 'عروس دریایی', 'باد شمال', 'پدربزرگ'];

function toPersianDigits(value: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

export function TranslatorView() {
  const [sectionMode, setSectionMode] = useState<TranslatorSectionMode>('translator');
  const [inputText, setInputText] = useState('');
  const [direction, setDirection] = useState<TranslationDirection>('bandari_to_fa');
  const [isTranslating, setIsTranslating] = useState(false);
  const [aiTranslation, setAiTranslation] = useState('');
  const [aiMode, setAiMode] = useState<'idle' | 'gemini' | 'offline_lexicon'>('idle');
  const [aiNotice, setAiNotice] = useState('');
  const [matchedFromApi, setMatchedFromApi] = useState<BandariLexiconEntry[] | null>(null);

  const localMatches = useMemo(() => {
    if (!inputText.trim()) return [];
    return retrieveBandariContext(inputText, 8);
  }, [inputText]);

  const displayedMatches = matchedFromApi ?? localMatches;

  const fallbackOfflineText = useMemo(() => {
    const clean = inputText.trim();
    if (!clean) {
      return 'متن یا واژه مورد نظر را وارد کنید، از پیشنهادها انتخاب نمایید یا روی «ترجمه هوشمند» بزنید.';
    }
    if (localMatches.length === 0) {
      return `مدخل دقیقی برای «${clean}» در ۴۱۱ واژه یکتای واژه‌نامه «سیرگپ.pdf» پیدا نشد. می‌توانید روی «ترجمه هوشمند» بزنید یا واژه ساده‌تری وارد کنید.`;
    }
    return localMatches
      .slice(0, 4)
      .map((entry) =>
        direction === 'fa_to_bandari'
          ? `• ${entry.shortMeaning} ← ${entry.word} [${entry.pronunciation}] (${entry.dialect})`
          : `• ${entry.word} [${entry.pronunciation}] ← ${entry.shortMeaning} (${entry.dialect})${entry.description ? ` — ${entry.description}` : ''}`
      )
      .join('\n');
  }, [inputText, localMatches, direction]);

  const handleTranslate = async (overrideText?: string) => {
    const textToTranslate = (overrideText ?? inputText).trim();
    if (overrideText !== undefined) {
      setInputText(overrideText);
    }
    if (!textToTranslate) return;

    setIsTranslating(true);
    setAiNotice('');
    try {
      const response = await fetch('/api/dialect/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToTranslate, direction }),
      });
      const data = (await response.json()) as {
        translation?: string;
        mode?: 'gemini' | 'offline_lexicon';
        notice?: string;
        matchedEntries?: BandariLexiconEntry[];
        error?: string;
      };
      if (!response.ok) {
        setAiMode('offline_lexicon');
        setAiNotice(data.error || 'خطا در ترجمه سرور؛ نتیجه آفلاین واژه‌نامه نمایش داده شد.');
        setAiTranslation('');
        setMatchedFromApi(null);
      } else {
        setAiMode(data.mode ?? 'offline_lexicon');
        setAiTranslation(data.translation ?? '');
        setAiNotice(data.notice ?? '');
        setMatchedFromApi(Array.isArray(data.matchedEntries) ? data.matchedEntries : null);
      }
    } catch {
      setAiMode('offline_lexicon');
      setAiNotice('اتصال به سرور در دسترس نیست؛ نتیجه مستقیم از واژه‌نامه آفلاین نمایش داده شد.');
      setAiTranslation('');
      setMatchedFromApi(null);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleDownloadJsonl = () => {
    const jsonl = buildBandariJsonlDataset();
    const blob = new Blob([jsonl], { type: 'application/x-ndjson;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bandari-dialect-training.jsonl';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const activeOutput = aiTranslation || fallbackOfflineText;
  const quickSuggestions = direction === 'bandari_to_fa' ? SAMPLE_BANDARI : SAMPLE_PERSIAN;

  return (
    <div className="space-y-6 pb-20" dir="rtl">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800 mb-2">
              <Languages className="h-3.5 w-3.5 text-indigo-700" />
              مترجم و مدل زبان و گویش بندرعباس (مستند به {BANDARI_LEXICON_STATS.sourceFile})
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              مترجم هوشمند گویش بندری با پشتیبانی از {toPersianDigits(BANDARI_LEXICON_STATS.uniqueEntriesCount)} واژه یکتای اصیل
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              جستجوی فوری آفلاین در {toPersianDigits(BANDARI_LEXICON_STATS.categoriesCount)} دسته واژگان ({BANDARI_LEXICON_STATS.sourceFile}) و ترجمه هوشمند مبتنی بر RAG بدون جعل شعر یا ضرب‌المثل ناموجود.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={BANDARI_LEXICON_STATS.sourcePath}
              download={BANDARI_LEXICON_STATS.sourceFile}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-700" />
              PDF منبع
            </a>
            <button
              type="button"
              onClick={handleDownloadJsonl}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-teal-300" />
              دیتاست JSONL
            </button>
          </div>
        </div>

        {/* Mode Switcher: Translator vs SQLite DB Dialect Learning */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setSectionMode('translator')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              sectionMode === 'translator'
                ? 'bg-indigo-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Languages className="h-3.5 w-3.5" />
            مترجم هوشمند گویش بندری
          </button>
          <button
            type="button"
            onClick={() => setSectionMode('db_learning')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              sectionMode === 'db_learning'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'bg-teal-50 text-teal-900 border border-teal-200 hover:bg-teal-100'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            یادگیری گویش بندرعباسی از منابع دیتابیس
            <GraduationCap className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {sectionMode === 'db_learning' ? (
        <DialectDbLearningPanel />
      ) : (
        <>

      {/* Direction Switcher */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <button
          type="button"
          onClick={() => {
            setDirection('bandari_to_fa');
            setAiTranslation('');
            setMatchedFromApi(null);
            setAiMode('idle');
          }}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            direction === 'bandari_to_fa'
              ? 'bg-indigo-700 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          گویش بندری ← فارسی معیار
        </button>
        <button
          type="button"
          onClick={() => {
            setDirection((prev) => (prev === 'bandari_to_fa' ? 'fa_to_bandari' : 'bandari_to_fa'));
            setAiTranslation('');
            setMatchedFromApi(null);
            setAiMode('idle');
          }}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
          aria-label="جابجایی جهت ترجمه"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setDirection('fa_to_bandari');
            setAiTranslation('');
            setMatchedFromApi(null);
            setAiMode('idle');
          }}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            direction === 'fa_to_bandari'
              ? 'bg-indigo-700 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          فارسی معیار ← گویش بندری
        </button>
      </div>

      {/* Translator Panels */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Input Card */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">
              {direction === 'bandari_to_fa'
                ? 'متن یا واژه گویش بندری'
                : 'متن یا واژه فارسی معیار'}
            </span>
            <span className="rounded bg-teal-50 px-2 py-0.5 font-mono text-[10px] text-teal-800">
              آفلاین + RAG فعال
            </span>
          </div>

          <textarea
            rows={4}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              setAiTranslation('');
              setMatchedFromApi(null);
              setAiMode('idle');
              setAiNotice('');
            }}
            placeholder={
              direction === 'bandari_to_fa'
                ? 'مثال: دورونی، کنجل، سوراغ، لوار، Kanjel ...'
                : 'مثال: طناب از برگ خرما، سرمه، ماهی مرکب، باد شمال ...'
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-700/20 sm:text-sm"
            dir="auto"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={isTranslating || !inputText.trim()}
              onClick={() => void handleTranslate()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-800 disabled:opacity-50 cursor-pointer"
            >
              {isTranslating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  در حال پردازش...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  ترجمه هوشمند با RAG
                </>
              )}
            </button>

            <span className="text-[11px] text-slate-400">
              {toPersianDigits(localMatches.length)} تطابق فوری در واژه‌نامه
            </span>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <div className="text-[11px] font-semibold text-slate-500">عبارات پیشنهادی سریع:</div>
            <div className="flex flex-wrap gap-1.5">
              {quickSuggestions.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => void handleTranslate(word)}
                  className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-200 cursor-pointer"
                >
                  {word}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Output Card */}
        <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">ترجمه و مفهوم مستند</span>
              <span
                className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                  aiMode === 'gemini'
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-indigo-50 text-indigo-800'
                }`}
              >
                {aiMode === 'gemini' ? 'Gemini + RAG سیرگپ' : 'واژه‌نامه آفلاین HDP'}
              </span>
            </div>

            <div
              className="min-h-[120px] whitespace-pre-line rounded-xl bg-slate-900 p-4 text-xs font-semibold leading-relaxed text-teal-200 sm:text-sm"
              dir="auto"
            >
              {activeOutput}
            </div>

            {aiNotice && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                {aiNotice}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="font-mono text-[11px] text-slate-400">
              بانک مستند: {toPersianDigits(BANDARI_LEXICON_STATS.uniqueEntriesCount)} واژه یکتا
            </span>
            <button
              type="button"
              onClick={() => {
                const spokenText = (aiTranslation || inputText).trim();
                if (!spokenText) return;
                void speakPersianFluently(spokenText, {
                  style: 'dialect_guide',
                  language: 'fa-IR',
                  rate: 0.92,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-800 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
              پخش صوتی
            </button>
          </div>
        </div>
      </div>

      {/* Matched Lexicon Evidence Cards */}
      {displayedMatches.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">
              مدخل‌های مستند بازیابی‌شده از واژه‌نامه {BANDARI_LEXICON_STATS.sourceFile} ({toPersianDigits(displayedMatches.length)})
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {displayedMatches.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  setInputText(direction === 'fa_to_bandari' ? entry.shortMeaning : entry.word);
                  setAiTranslation('');
                }}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 text-right shadow-xs transition hover:border-indigo-300 cursor-pointer space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-extrabold text-slate-900">{entry.word}</span>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    {entry.category}
                  </span>
                </div>
                <div className="font-mono text-[10px] text-slate-400" dir="ltr">
                  [{entry.pronunciation}]
                </div>
                <div className="text-xs font-bold text-teal-800">{entry.shortMeaning}</div>
                {entry.description && (
                  <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                    {entry.description}
                  </p>
                )}
                <div className="mt-auto pt-1.5 text-[10px] font-semibold text-slate-400">
                  گویش {entry.dialect} • صفحه {toPersianDigits(entry.page)}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
        </>
      )}
    </div>
  );
}
