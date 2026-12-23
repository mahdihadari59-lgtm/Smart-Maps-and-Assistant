/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Database,
  HelpCircle,
  Loader2,
  MessageSquareQuote,
  RefreshCw,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { auth } from '../lib/firebase.ts';
import {
  fetchDialectLearningBundle,
  saveDialectLearningProgress,
  subscribeDialectLearningProgress,
  type DialectLearningBundle,
  type DialectLearningProgress,
} from '../lib/dialectLearning.ts';
import { speakPersianFluently } from '../utils/persianSpeech.ts';

type LearningSubTab = 'vocab' | 'phrases' | 'quiz';

function toPersianDigits(value: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

export function DialectDbLearningPanel() {
  const [subTab, setSubTab] = useState<LearningSubTab>('vocab');
  const [queryText, setQueryText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDialect, setSelectedDialect] = useState('all');
  const [vocabLimit, setVocabLimit] = useState(24);

  const [bundle, setBundle] = useState<DialectLearningBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [verifiedUid, setVerifiedUid] = useState<string | null>(
    auth.currentUser?.emailVerified ? auth.currentUser.uid : null
  );
  const [progress, setProgress] = useState<DialectLearningProgress>({
    masteredWordIds: [],
    masteredCount: 0,
    quizCorrect: 0,
    quizAttempts: 0,
    lastCategory: '',
  });

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((user) => {
      setVerifiedUid(user?.emailVerified ? user.uid : null);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeDialectLearningProgress(verifiedUid, setProgress);
    return () => unsub();
  }, [verifiedUid]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      fetchDialectLearningBundle({
        query: queryText,
        category: selectedCategory,
        dialect: selectedDialect,
        limit: vocabLimit,
      })
        .then((data) => {
          if (!active) return;
          setBundle(data);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : 'خطا در اتصال به دیتابیس گویش.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [queryText, selectedCategory, selectedDialect, vocabLimit]);

  const handleToggleMastered = async (wordId: string, category: string) => {
    const exists = progress.masteredWordIds.includes(wordId);
    const nextIds = exists
      ? progress.masteredWordIds.filter((id) => id !== wordId)
      : [...progress.masteredWordIds, wordId];
    const next = await saveDialectLearningProgress({
      ...progress,
      masteredWordIds: nextIds,
      masteredCount: nextIds.length,
      lastCategory: category || progress.lastCategory,
    });
    setProgress(next);
  };

  const handleSpeakWord = (bandari: string, persianMeaning: string, note?: string) => {
    const text = note
      ? `${bandari}؛ به معنی ${persianMeaning}. ${note}`
      : `${bandari}؛ به معنی ${persianMeaning}`;
    void speakPersianFluently(text, {
      style: 'dialect_guide',
      language: 'fa-IR',
      rate: 0.9,
    });
  };

  const handleAnswerQuiz = async (option: string) => {
    if (!bundle || selectedAnswer !== null) return;
    const currentCard = bundle.quizCards[quizIndex];
    if (!currentCard) return;

    setSelectedAnswer(option);
    const isCorrect = option === currentCard.correctMeaning;
    const next = await saveDialectLearningProgress({
      ...progress,
      quizCorrect: progress.quizCorrect + (isCorrect ? 1 : 0),
      quizAttempts: progress.quizAttempts + 1,
      lastCategory: currentCard.category,
    });
    setProgress(next);
  };

  const masteredSet = new Set(progress.masteredWordIds);
  const currentQuizCard = bundle?.quizCards[quizIndex];
  const quizAccuracy =
    progress.quizAttempts > 0
      ? Math.round((progress.quizCorrect / progress.quizAttempts) * 100)
      : 0;

  return (
    <div className="space-y-5" dir="rtl">
      {/* Database Sources & Study Progress Banner */}
      <div className="rounded-2xl border border-teal-200 bg-gradient-to-l from-teal-50/80 via-white to-indigo-50/60 p-5 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-[11px] font-extrabold text-teal-900">
              <Database className="h-3.5 w-3.5 text-teal-700" />
              آموزش تعاملی گویش بندرعباسی مستقیماً از دیتابیس SQLite FTS5
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              بانک جامع یادگیری زبان، واژگان و عبارات کاربردی بندرعباس
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              تمامی درس‌ها، واژگان اصیل، عبارات رانندگان و آزمون‌ها به‌صورت زنده از جداول دیتابیس{' '}
              <span className="font-mono text-teal-800">{bundle?.database.file || 'hormozgan_offline_rag.db'}</span>{' '}
              بارگذاری می‌شوند.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs">
              <div className="text-[10px] font-semibold text-slate-500">واژه‌های مرور‌شده</div>
              <div className="font-extrabold text-emerald-700">
                {toPersianDigits(progress.masteredCount)} واژه
              </div>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs">
              <div className="text-[10px] font-semibold text-slate-500">امتیاز آزمون</div>
              <div className="font-extrabold text-indigo-700">
                {toPersianDigits(progress.quizCorrect)} از {toPersianDigits(progress.quizAttempts)} (
                {toPersianDigits(quizAccuracy)}٪)
              </div>
            </div>
          </div>
        </div>

        {/* SQLite Tables Summary */}
        {bundle && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {bundle.database.tables.map((tbl) => (
              <div
                key={tbl.table}
                className="rounded-xl border border-slate-200 bg-white/90 p-3 space-y-1"
              >
                <div className="text-[11px] font-extrabold text-slate-900">{tbl.titleFa}</div>
                <div className="text-sm font-extrabold text-teal-700">
                  {toPersianDigits(tbl.rowCount)} رکورد
                </div>
                <div className="font-mono text-[10px] text-slate-400 truncate" dir="ltr">
                  {tbl.table}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Dialect Families Row (dialect_info_master) */}
        {bundle && bundle.dialects.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {bundle.dialects.map((d) => (
              <div
                key={d.code}
                className="rounded-xl border border-slate-200/80 bg-white p-2.5 text-xs space-y-0.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-extrabold text-slate-900">{d.nameFa}</span>
                  <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                    {toPersianDigits(d.wordCount)} واژه
                  </span>
                </div>
                <div className="text-[10px] text-slate-500">{d.region}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2.5">
        <button
          type="button"
          onClick={() => setSubTab('vocab')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            subTab === 'vocab'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          واژه‌نامه و فلش‌کارت دیتابیس
        </button>
        <button
          type="button"
          onClick={() => setSubTab('phrases')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            subTab === 'phrases'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <MessageSquareQuote className="h-3.5 w-3.5" />
          جملات کاربردی و رانندگی بندری ({toPersianDigits(bundle?.phrases.length ?? 0)})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('quiz')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            subTab === 'quiz'
              ? 'bg-indigo-700 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          آزمون واژگان و عبارات دریایی ({toPersianDigits(bundle?.quizCards.length ?? 0)})
        </button>
      </div>

      {/* Shared DB Search & Filters (shown for vocab and phrases) */}
      {subTab !== 'quiz' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="جستجوی مستقیم در دیتابیس SQLite (مثال: لنج، کاکا، سار، غلغلن، ترافیک)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          {subTab === 'vocab' && bundle && (
            <>
              <div className="md:col-span-3">
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setVocabLimit(24);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-800"
                  aria-label="فیلتر موضوعی دیتابیس"
                >
                  <option value="all">
                    همه موضوعات ({toPersianDigits(bundle.vocabularyTotal)})
                  </option>
                  {bundle.categories.map((c) => (
                    <option key={c.category} value={c.category}>
                      {c.category} ({toPersianDigits(c.count)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3">
                <select
                  value={selectedDialect}
                  onChange={(e) => {
                    setSelectedDialect(e.target.value);
                    setVocabLimit(24);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-800"
                  aria-label="فیلتر گویش دیتابیس"
                >
                  <option value="all">همه گویش‌های ثبت‌شده</option>
                  <option value="bandar">بندرعباسی (بندر)</option>
                  <option value="parsian">پارسیانی</option>
                  <option value="qeshm">قشمی</option>
                </select>
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          {error}
        </div>
      )}

      {loading && !bundle ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 flex items-center justify-center gap-2 text-xs font-bold text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
          در حال بارگذاری منابع گویش بندرعباس از SQLite...
        </div>
      ) : null}

      {/* Sub-tab 1: Vocabulary Flashcards from bandari_vocabulary_master */}
      {subTab === 'vocab' && bundle && (
        <div className="space-y-4">
          {bundle.vocabulary.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              مدخلی مطابق این فیلتر در جدول واژگان یافت نشد.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {bundle.vocabulary.map((entry) => {
                const isMastered = masteredSet.has(entry.id);
                const isRevealed = Boolean(revealedIds[entry.id]);
                return (
                  <div
                    key={entry.id}
                    className={`rounded-2xl border p-4 space-y-3 transition shadow-xs flex flex-col ${
                      isMastered
                        ? 'border-emerald-300 bg-emerald-50/40'
                        : 'border-slate-200 bg-white hover:border-teal-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-base font-extrabold text-slate-900">{entry.word}</h4>
                        <div className="font-mono text-[11px] text-slate-400" dir="ltr">
                          [{entry.pronunciation}]
                        </div>
                      </div>
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                        {entry.category}
                      </span>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                      <div className="text-xs font-extrabold text-teal-800">
                        معنی معیار: {entry.shortMeaning}
                      </div>
                      {isRevealed && entry.description && (
                        <p className="text-[11px] leading-relaxed text-slate-600">
                          {entry.description}
                        </p>
                      )}
                      {entry.description && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedIds((prev) => ({ ...prev, [entry.id]: !prev[entry.id] }))
                          }
                          className="text-[10px] font-bold text-indigo-700 hover:underline cursor-pointer"
                        >
                          {isRevealed ? 'بستن توضیحات' : 'نمایش توضیحات و ریشه از دیتابیس'}
                        </button>
                      )}
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleSpeakWord(entry.word, entry.shortMeaning, entry.description)
                        }
                        className="inline-flex items-center gap-1 rounded-xl bg-teal-700 hover:bg-teal-800 px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        شنیدن تلفظ
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleToggleMastered(entry.id, entry.category)}
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                          isMastered
                            ? 'bg-emerald-600 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isMastered ? 'یادگرفته‌شده' : 'ثبت یادگیری'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {bundle.vocabulary.length >= vocabLimit && vocabLimit < bundle.vocabularyTotal && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setVocabLimit((prev) => Math.min(120, prev + 24))}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-extrabold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                بارگذاری واژه‌های بیشتر از SQLite
              </button>
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 2: Conversational & Driver Phrases from bandari_phrases_master */}
      {subTab === 'phrases' && bundle && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bundle.phrases.map((phrase) => (
            <div
              key={phrase.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 shadow-xs flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800">
                    {phrase.category}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    اطمینان: {toPersianDigits(phrase.confidenceScore)}٪
                  </span>
                </div>
                <p className="text-sm font-extrabold text-slate-900 leading-relaxed">
                  «{phrase.phraseBandari}»
                </p>
                <p className="text-xs font-semibold text-teal-800 leading-relaxed">
                  معنی فارسی: {phrase.phrasePersian}
                </p>
                {phrase.context && (
                  <p className="text-[11px] text-slate-600 bg-slate-50 rounded-xl px-3 py-2">
                    کاربرد: {phrase.context}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="text-[10px] font-mono text-slate-400 truncate max-w-[220px]" dir="ltr">
                  {phrase.sourceReference}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakWord(phrase.phraseBandari, phrase.phrasePersian)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 px-3 py-1.5 text-xs font-bold text-white cursor-pointer shrink-0"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  پخش جمله
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sub-tab 3: Quiz & FTS5 Maritime/Poetic Chunks */}
      {subTab === 'quiz' && bundle && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Interactive SQLite Quiz Card */}
          <div className="lg:col-span-7 rounded-2xl border border-indigo-200 bg-white p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-800">
                <HelpCircle className="h-4 w-4" />
                آزمون تشخیص معنی واژگان بندری (پرسش {toPersianDigits(quizIndex + 1)} از{' '}
                {toPersianDigits(bundle.quizCards.length)})
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuizIndex((prev) => (prev + 1) % Math.max(1, bundle.quizCards.length));
                  setSelectedAnswer(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-indigo-700 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                سؤال بعدی
              </button>
            </div>

            {currentQuizCard && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-slate-900 text-white p-5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-teal-300 font-bold mb-1">
                      واژه بندری ({currentQuizCard.category})
                    </div>
                    <div className="text-2xl font-extrabold">{currentQuizCard.word}</div>
                    <div className="font-mono text-xs text-slate-400 mt-0.5" dir="ltr">
                      [{currentQuizCard.pronunciation}]
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void speakPersianFluently(currentQuizCard.word, {
                        style: 'dialect_guide',
                        language: 'fa-IR',
                        rate: 0.88,
                      })
                    }
                    className="p-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white cursor-pointer"
                    title="شنیدن تلفظ"
                  >
                    <Volume2 className="h-5 w-5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentQuizCard.options.map((opt) => {
                    const isPicked = selectedAnswer === opt;
                    const isCorrect = opt === currentQuizCard.correctMeaning;
                    let cls =
                      'border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/50';
                    if (selectedAnswer !== null) {
                      if (isCorrect) {
                        cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-extrabold';
                      } else if (isPicked) {
                        cls = 'border-rose-400 bg-rose-50 text-rose-900';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={selectedAnswer !== null}
                        onClick={() => void handleAnswerQuiz(opt)}
                        className={`rounded-xl border px-4 py-3 text-right text-xs font-bold transition cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedAnswer !== null && (
                  <div className="rounded-xl bg-teal-50 border border-teal-200 p-3 text-xs text-teal-950 space-y-1">
                    <div className="font-extrabold">
                      {selectedAnswer === currentQuizCard.correctMeaning
                        ? 'آفرین! پاسخ درست است.'
                        : `پاسخ صحیح: «${currentQuizCard.correctMeaning}»`}
                    </div>
                    {currentQuizCard.description && (
                      <p className="text-[11px] text-slate-700">{currentQuizCard.description}</p>
                    )}
                    <div className="text-[10px] font-mono text-slate-500">
                      منبع دیتابیس: {currentQuizCard.source}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* FTS5 Literary & Maritime Expressions (bandari_rag_fts) */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full">
              <Sparkles className="h-3.5 w-3.5" />
              اصطلاحات و ابیات دریایی از شاخص FTS5
            </div>
            <div className="space-y-3">
              {bundle.poeticAndMaritime.map((item) => (
                <div
                  key={item.chunkId}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                      {item.bandariRaw}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSpeakWord(item.bandariRaw, item.persianMeaning)}
                      className="p-1.5 rounded-lg bg-teal-700 text-white hover:bg-teal-800 cursor-pointer shrink-0"
                      title="پخش صوت"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{item.persianMeaning}</p>
                  <div className="text-[10px] font-mono text-slate-400">
                    شناسه SQLite FTS5: {item.chunkId}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
