/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Compass,
  Edit3,
  Fuel,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  PhoneCall,
  Plus,
  ShieldAlert,
  Sparkles,
  Square,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Volume2,
  Waves,
} from 'lucide-react';
import { auth } from '../lib/firebase.ts';
import {
  executeDriverShortcut,
  matchDriverShortcut,
  removeDriverShortcut,
  saveDriverShortcut,
  subscribeDriverShortcuts,
  toggleDriverShortcut,
} from '../lib/driverShortcuts.ts';
import {
  DRIVER_SHORTCUT_ACTION_LABELS,
  type DriverShortcutActionType,
  type DriverShortcutResolution,
  type DriverVoiceShortcut,
} from '../types/voiceShortcut.ts';
import { speakPersianFluently, stopPersianSpeech } from '../utils/persianSpeech.ts';

interface DriverVoiceShortcutsPanelProps {
  userLat?: number;
  userLon?: number;
  speechRate?: number;
  speechVolume?: number;
  preferredVoiceUri?: string;
  compact?: boolean;
  onSpokenOutput?: (text: string, resolution?: DriverShortcutResolution) => void;
  onSelectTarget?: (target: { name: string; lat: number; lon: number; city: string }) => void;
}

function toPersianDigits(value: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

function actionIcon(actionType: DriverShortcutActionType) {
  switch (actionType) {
    case 'nearest_fuel':
      return Fuel;
    case 'emergency':
      return ShieldAlert;
    case 'marine_weather':
      return Waves;
    case 'nearest_police':
      return Compass;
    case 'traffic_status':
      return Navigation;
    case 'navigate_target':
      return MapPin;
    case 'dialect_phrase':
      return Volume2;
    default:
      return Sparkles;
  }
}

function actionTone(actionType: DriverShortcutActionType): string {
  switch (actionType) {
    case 'nearest_fuel':
      return 'border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100';
    case 'emergency':
      return 'border-rose-200 bg-rose-50/80 text-rose-900 hover:bg-rose-100';
    case 'marine_weather':
      return 'border-cyan-200 bg-cyan-50/80 text-cyan-900 hover:bg-cyan-100';
    case 'nearest_police':
      return 'border-indigo-200 bg-indigo-50/70 text-indigo-900 hover:bg-indigo-100';
    case 'traffic_status':
      return 'border-amber-200 bg-amber-50/80 text-amber-900 hover:bg-amber-100';
    default:
      return 'border-teal-200 bg-teal-50/70 text-teal-900 hover:bg-teal-100';
  }
}

export function DriverVoiceShortcutsPanel({
  userLat = 27.1832,
  userLon = 56.2666,
  speechRate = 0.96,
  speechVolume = 1,
  preferredVoiceUri,
  compact = false,
  onSpokenOutput,
  onSelectTarget,
}: DriverVoiceShortcutsPanelProps) {
  const [verifiedUid, setVerifiedUid] = useState<string | null>(
    auth.currentUser?.emailVerified ? auth.currentUser.uid : null
  );
  const [shortcuts, setShortcuts] = useState<DriverVoiceShortcut[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [commandInput, setCommandInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [activeResolution, setActiveResolution] = useState<DriverShortcutResolution | null>(null);
  const [matchNotice, setMatchNotice] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Create / Edit Form
  const [showEditor, setShowEditor] = useState(false);
  const [showManageList, setShowManageList] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [editingIsPreset, setEditingIsPreset] = useState(false);
  const [formKeyword, setFormKeyword] = useState('');
  const [formAliases, setFormAliases] = useState('');
  const [formAction, setFormAction] = useState<DriverShortcutActionType>('nearest_fuel');
  const [formTargetQuery, setFormTargetQuery] = useState('');
  const [formCustomResponse, setFormCustomResponse] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const recognitionRef = useRef<{ stop?: () => void } | null>(null);

  useEffect(() => {
    const unsubAuth = auth.onAuthStateChanged((user) => {
      setVerifiedUid(user?.emailVerified ? user.uid : null);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    const unsub = subscribeDriverShortcuts(
      verifiedUid,
      (list) => {
        setShortcuts(list);
        setSyncError(null);
      },
      (err) => {
        setSyncError(err);
      }
    );
    return () => unsub();
  }, [verifiedUid]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const speakResolution = useCallback(
    (text: string, resolution?: DriverShortcutResolution) => {
      onSpokenOutput?.(text, resolution);
      void speakPersianFluently(text, {
        style: 'navigation',
        language: 'fa-IR',
        rate: Math.max(0.75, Math.min(1.65, speechRate)),
        volume: Math.max(0, Math.min(1, speechVolume)),
        preferredBrowserVoiceUri: preferredVoiceUri || undefined,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    },
    [onSpokenOutput, preferredVoiceUri, speechRate, speechVolume]
  );

  const runShortcut = useCallback(
    async (shortcut: DriverVoiceShortcut, matchedLabel?: string) => {
      setExecutingId(shortcut.id);
      setMatchNotice(
        matchedLabel
          ? `کلیدواژه «${matchedLabel}» شناسایی و اجرا شد.`
          : `میانبر «${shortcut.keyword}» اجرا شد.`
      );
      try {
        const res = await executeDriverShortcut({
          shortcut,
          lat: userLat,
          lon: userLon,
        });
        setActiveResolution(res);
        if (!verifiedUid) {
          setShortcuts((prev) =>
            prev.map((s) =>
              s.id === shortcut.id ? { ...s, usageCount: s.usageCount + 1 } : s
            )
          );
        }
        speakResolution(res.spokenText, res);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'خطا در اجرای میانبر صوتی.';
        setMatchNotice(msg);
      } finally {
        setExecutingId(null);
      }
    },
    [speakResolution, userLat, userLon, verifiedUid]
  );

  const processVoiceOrTextPhrase = useCallback(
    async (phrase: string) => {
      const clean = phrase.trim();
      if (!clean) return;

      const matched = matchDriverShortcut(clean, shortcuts);
      if (matched) {
        await runShortcut(matched.shortcut, matched.matchedPhrase);
        return;
      }

      setMatchNotice(
        `میانبر فعالی برای «${clean}» تعریف نشده است. می‌توانید هم‌اکنون آن را به عنوان کلیدواژه جدید ذخیره کنید.`
      );
      setFormKeyword(clean);
      setFormAliases('');
      setEditingId(undefined);
      setEditingIsPreset(false);
    },
    [runShortcut, shortcuts]
  );

  const handleCommandSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    void processVoiceOrTextPhrase(commandInput);
  };

  const toggleVoiceListener = () => {
    type SpeechRecognitionCtor = new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onstart: (() => void) | null;
      onresult: ((ev: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
      onerror: ((ev: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setMatchNotice('تشخیص گفتار مرورگر در این محیط پشتیبانی نمی‌شود؛ دستور صوتی را تایپ کنید یا روی دکمه‌های میانبر بزنید.');
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // Ignore stop error
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'fa-IR';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      let finalTranscript = '';

      recognition.onstart = () => {
        setIsListening(true);
        setMatchNotice('میکروفون فعال است؛ مثال: «پمپ بنزین نزدیک»، «اورژانس» یا «هواشناسی دریا»...');
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const chunk = event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) {
            finalTranscript += ` ${chunk}`;
          } else {
            interim += chunk;
          }
        }
        const combined = (finalTranscript || interim).trim();
        if (combined) {
          setCommandInput(combined);
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMatchNotice('دسترسی میکروفون مجاز نیست؛ از کادر متنی یا دکمه‌های میانبر استفاده کنید.');
        } else if (event.error !== 'aborted') {
          setMatchNotice('صدایی دریافت نشد؛ دوباره امتحان کنید یا کلیدواژه را بنویسید.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        const clean = finalTranscript.trim();
        if (clean) {
          void processVoiceOrTextPhrase(clean);
        }
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setMatchNotice('خطا در راه‌اندازی تشخیص گفتار مرورگر.');
    }
  };

  const resetForm = () => {
    setEditingId(undefined);
    setEditingIsPreset(false);
    setFormKeyword('');
    setFormAliases('');
    setFormAction('nearest_fuel');
    setFormTargetQuery('');
    setFormCustomResponse('');
    setFormError(null);
  };

  const openEditShortcut = (sc: DriverVoiceShortcut) => {
    setEditingId(sc.id);
    setEditingIsPreset(sc.isPreset);
    setFormKeyword(sc.keyword);
    setFormAliases(sc.aliasesText);
    setFormAction(sc.actionType);
    setFormTargetQuery(sc.targetQuery);
    setFormCustomResponse(sc.customResponse);
    setFormError(null);
    setFormSuccess(null);
    setShowEditor(true);
  };

  const handleSaveShortcut = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setIsSaving(true);
    try {
      const next = await saveDriverShortcut(
        {
          id: editingId,
          keyword: formKeyword,
          aliasesText: formAliases,
          actionType: formAction,
          targetQuery: formTargetQuery,
          customResponse: formCustomResponse,
          enabled: true,
          isPreset: editingIsPreset,
        },
        shortcuts
      );
      if (!verifiedUid) {
        setShortcuts(next);
      }
      setFormSuccess(
        editingId
          ? `کلیدواژه «${formKeyword.trim()}» بروزرسانی شد.`
          : `کلیدواژه میانبر «${formKeyword.trim()}» با موفقیت اضافه شد.`
      );
      resetForm();
      setShowEditor(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'خطا در ذخیره کلیدواژه.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleEnabled = async (sc: DriverVoiceShortcut) => {
    try {
      const next = await toggleDriverShortcut(sc, shortcuts);
      if (!verifiedUid) setShortcuts(next);
    } catch (err) {
      setMatchNotice(err instanceof Error ? err.message : 'خطا در تغییر وضعیت میانبر.');
    }
  };

  const handleDeleteShortcut = async (sc: DriverVoiceShortcut) => {
    try {
      const next = await removeDriverShortcut(sc, shortcuts);
      if (!verifiedUid) setShortcuts(next);
      if (editingId === sc.id) {
        resetForm();
        setShowEditor(false);
      }
    } catch (err) {
      setMatchNotice(err instanceof Error ? err.message : 'خطا در حذف میانبر.');
    }
  };

  const enabledShortcuts = shortcuts.filter((s) => s.enabled);

  return (
    <section
      aria-label="کلیدواژه‌های میانبر صوتی رانندگان"
      className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
      dir="rtl"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 mb-1.5">
            <Mic className="w-3.5 h-3.5 text-teal-700" />
            فرمان‌های صوتی سریع رانندگان هرمزگان
            <span className="text-[10px] font-mono text-teal-600">
              ({verifiedUid ? 'همگام با حساب کاربری' : 'ذخیره محلی'})
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
            کلیدواژه‌های میانبر صوتی (پمپ بنزین نزدیک، اورژانس، هواشناسی دریا و موارد سفارشی)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (showEditor && !editingId) {
                setShowEditor(false);
              } else {
                resetForm();
                setShowEditor(true);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            تعریف کلیدواژه جدید
          </button>
          <button
            type="button"
            onClick={() => setShowManageList((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            مدیریت ({toPersianDigits(shortcuts.length)})
          </button>
        </div>
      </div>

      {/* Spoken / Typed Command Bar */}
      <form onSubmit={handleCommandSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder="فرمان صوتی را بگویید یا بنویسید (مثال: پمپ بنزین نزدیک، اورژانس، هواشناسی دریا)..."
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleVoiceListener}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              isListening
                ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-4 h-4" />
                توقف شنود
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-teal-300" />
                فرمان صوتی با میکروفون
              </>
            )}
          </button>
          <button
            type="submit"
            disabled={!commandInput.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-cyan-700 hover:bg-cyan-800 disabled:opacity-40 text-white transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            اجرا
          </button>
        </div>
      </form>

      {/* Shortcut Trigger Chips */}
      <div className="flex flex-wrap gap-2">
        {enabledShortcuts.map((sc) => {
          const Icon = actionIcon(sc.actionType);
          const isRunning = executingId === sc.id;
          return (
            <button
              key={sc.id}
              type="button"
              disabled={Boolean(executingId)}
              onClick={() => void runShortcut(sc)}
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer disabled:opacity-60 ${actionTone(sc.actionType)}`}
              title={DRIVER_SHORTCUT_ACTION_LABELS[sc.actionType]}
            >
              {isRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Icon className="w-3.5 h-3.5" />
              )}
              <span>{sc.keyword}</span>
              {sc.usageCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-white/80 text-[10px] font-mono text-slate-700">
                  {toPersianDigits(sc.usageCount)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Notices */}
      {(matchNotice || formSuccess || syncError) && (
        <div
          className={`rounded-xl px-3.5 py-2.5 text-xs border flex items-center justify-between gap-2 ${
            syncError
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-teal-50/70 border-teal-200 text-teal-900'
          }`}
        >
          <span>{syncError || formSuccess || matchNotice}</span>
          {isSpeaking && (
            <button
              type="button"
              onClick={() => {
                stopPersianSpeech();
                setIsSpeaking(false);
              }}
              className="inline-flex items-center gap-1 text-rose-700 font-bold hover:underline shrink-0 cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              توقف صدا
            </button>
          )}
        </div>
      )}

      {/* Create / Edit Shortcut Form */}
      {showEditor && (
        <form
          onSubmit={handleSaveShortcut}
          className="rounded-2xl border border-teal-200 bg-slate-50 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
              {editingId ? 'ویرایش کلیدواژه میانبر راننده' : 'تعریف کلیدواژه میانبر صوتی جدید'}
            </h4>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowEditor(false);
              }}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              انصراف
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                کلیدواژه اصلی صوتی *
              </label>
              <input
                type="text"
                required
                value={formKeyword}
                onChange={(e) => setFormKeyword(e.target.value)}
                placeholder="مثال: اسکله شهید حقانی یا گاز سی‌ان‌جی نزدیک"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                نوع عملیات هوشمند
              </label>
              <select
                value={formAction}
                onChange={(e) => setFormAction(e.target.value as DriverShortcutActionType)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              >
                {(Object.keys(DRIVER_SHORTCUT_ACTION_LABELS) as DriverShortcutActionType[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {DRIVER_SHORTCUT_ACTION_LABELS[key]}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              عبارات هم‌معنی یا گفتاری (جداشده با ویرگول)
            </label>
            <input
              type="text"
              value={formAliases}
              onChange={(e) => setFormAliases(e.target.value)}
              placeholder="مثال: پمپ گاز، جایگاه CNG، سوخت بندر"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          {(formAction === 'navigate_target' ||
            formAction === 'dialect_phrase' ||
            formAction === 'nearest_fuel') && (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {formAction === 'dialect_phrase'
                  ? 'موضوع یا واژه جستجو در عبارات بندری دیتابیس'
                  : 'مقصد یا فیلتر جستجو (اختیاری)'}
              </label>
              <input
                type="text"
                value={formTargetQuery}
                onChange={(e) => setFormTargetQuery(e.target.value)}
                placeholder={
                  formAction === 'dialect_phrase'
                    ? 'مثال: ترافیک، لنج، بلوار هرمز، غلغلن'
                    : 'مثال: اسکله شهید حقانی، بندرعباس، CNG'
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              پاسخ صوتی سفارشی هنگام اجرا (اختیاری — برای عملیات سفارشی الزامی)
            </label>
            <textarea
              rows={2}
              value={formCustomResponse}
              onChange={(e) => setFormCustomResponse(e.target.value)}
              placeholder="متن فارسی روان که با فعال شدن این کلیدواژه برای راننده خوانده شود..."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          {formError && (
            <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              {editingId ? 'ذخیره تغییرات' : 'ثبت کلیدواژه میانبر'}
            </button>
          </div>
        </form>
      )}

      {/* Manage Shortcuts List */}
      {showManageList && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 divide-y divide-slate-200 overflow-hidden">
          {shortcuts.map((sc) => (
            <div
              key={sc.id}
              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-slate-900">{sc.keyword}</span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-700">
                    {DRIVER_SHORTCUT_ACTION_LABELS[sc.actionType]}
                  </span>
                  {sc.isPreset && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-[10px] font-bold text-amber-800">
                      پیش‌فرض بومی
                    </span>
                  )}
                </div>
                {sc.aliasesText && (
                  <p className="text-[11px] text-slate-500 truncate">
                    هم‌معنی‌ها: {sc.aliasesText}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleToggleEnabled(sc)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold cursor-pointer ${
                    sc.enabled
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {sc.enabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                  {sc.enabled ? 'فعال' : 'غیرفعال'}
                </button>
                <button
                  type="button"
                  onClick={() => openEditShortcut(sc)}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                  title="ویرایش"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                {!sc.isPreset && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteShortcut(sc)}
                    className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active Resolution Output Card */}
      {activeResolution && (
        <div className="rounded-2xl border border-slate-800 bg-gradient-to-l from-slate-950 via-teal-950 to-slate-900 text-white p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold">
                {activeResolution.badge}
              </span>
              <h4 className="text-sm font-extrabold">{activeResolution.headline}</h4>
            </div>
            <div className="flex items-center gap-2">
              {activeResolution.primaryPhone && (
                <a
                  href={`tel:${activeResolution.primaryPhone}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  تماس {toPersianDigits(activeResolution.primaryPhone)}
                </a>
              )}
              <button
                type="button"
                onClick={() => speakResolution(activeResolution.spokenText, activeResolution)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                تکرار صوت
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed text-slate-100 bg-white/10 rounded-xl p-3">
            {activeResolution.spokenText}
          </p>

          {activeResolution.suggestedTarget && onSelectTarget && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (activeResolution.suggestedTarget) {
                    onSelectTarget(activeResolution.suggestedTarget);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                تنظیم «{activeResolution.suggestedTarget.name}» به عنوان مقصد ناوبری
              </button>
            </div>
          )}

          {!compact && activeResolution.items.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
              {activeResolution.items.map((item, idx) => (
                <div
                  key={`${item.title}-${idx}`}
                  className="rounded-xl bg-white/10 border border-white/10 p-3 space-y-1 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-white">{item.title}</span>
                    {typeof item.distanceKm === 'number' && (
                      <span className="font-mono text-[10px] bg-teal-500/20 text-teal-200 px-2 py-0.5 rounded-md shrink-0">
                        {toPersianDigits(item.distanceKm)} ک‌م
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-teal-200">{item.subtitle}</div>
                  {item.address && <div className="text-[11px] text-slate-300">{item.address}</div>}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {item.phone ? (
                      <a
                        href={`tel:${item.phone}`}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300 hover:underline"
                      >
                        <PhoneCall className="w-3 h-3" />
                        {toPersianDigits(item.phone)}
                      </a>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-mono">
                        {item.source || ''}
                      </span>
                    )}
                    {onSelectTarget &&
                      typeof item.lat === 'number' &&
                      typeof item.lon === 'number' && (
                        <button
                          type="button"
                          onClick={() =>
                            onSelectTarget({
                              name: item.title,
                              lat: item.lat as number,
                              lon: item.lon as number,
                              city: activeResolution.city,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[10px] font-bold cursor-pointer"
                        >
                          مسیر‌یابی
                        </button>
                      )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="text-[10px] font-mono text-slate-400 border-t border-white/10 pt-2">
            منبع داده‌ها: {activeResolution.sourceSummary}
          </div>
        </div>
      )}
    </section>
  );
}
