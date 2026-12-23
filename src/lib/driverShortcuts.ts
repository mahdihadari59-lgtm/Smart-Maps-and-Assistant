/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';
import type {
  DriverShortcutActionType,
  DriverShortcutResolution,
  DriverVoiceShortcut,
  UpsertDriverShortcutInput,
} from '../types/voiceShortcut.ts';
import { DRIVER_SHORTCUT_BOUNDS } from '../types/voiceShortcut.ts';

const SHORTCUTS_COLLECTION = 'driver_voice_shortcuts';
const LOCAL_STORAGE_KEY = 'hdp_driver_voice_shortcuts_v1';
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

const VALID_ACTIONS = new Set<DriverShortcutActionType>([
  'nearest_fuel',
  'emergency',
  'marine_weather',
  'nearest_police',
  'traffic_status',
  'dialect_phrase',
  'navigate_target',
  'custom_speech',
]);

export const DEFAULT_HORMOZGAN_DRIVER_SHORTCUTS: DriverVoiceShortcut[] = [
  {
    id: 'preset_nearest_fuel',
    ownerId: 'local',
    keyword: 'پمپ بنزین نزدیک',
    aliasesText: 'پمپ بنزین، بنزین نزدیک، نزدیک ترین پمپ بنزین، جایگاه سوخت، بنزین، گاز، cng',
    actionType: 'nearest_fuel',
    targetQuery: 'پمپ بنزین',
    customResponse: '',
    enabled: true,
    isPreset: true,
    usageCount: 0,
    createdAtMs: 1,
    updatedAtMs: 1,
  },
  {
    id: 'preset_emergency',
    ownerId: 'local',
    keyword: 'اورژانس',
    aliasesText: 'اورژانس نزدیک، آمبولانس، تصادف، کمک فوری، بیمارستان، ۱۱۵، امداد',
    actionType: 'emergency',
    targetQuery: 'اورژانس ۱۱۵',
    customResponse: '',
    enabled: true,
    isPreset: true,
    usageCount: 0,
    createdAtMs: 2,
    updatedAtMs: 2,
  },
  {
    id: 'preset_marine_weather',
    ownerId: 'local',
    keyword: 'هواشناسی دریا',
    aliasesText: 'وضعیت دریا، هوای دریا، موج، اسکله، طوفان، لوار، کوش، شناور',
    actionType: 'marine_weather',
    targetQuery: 'اسکله شهید حقانی',
    customResponse: '',
    enabled: true,
    isPreset: true,
    usageCount: 0,
    createdAtMs: 3,
    updatedAtMs: 3,
  },
  {
    id: 'preset_nearest_police',
    ownerId: 'local',
    keyword: 'کلانتری نزدیک',
    aliasesText: 'کلانتری، پلیس، پلیس راهور، ۱۱۰، امنیت',
    actionType: 'nearest_police',
    targetQuery: 'کلانتری',
    customResponse: '',
    enabled: true,
    isPreset: true,
    usageCount: 0,
    createdAtMs: 4,
    updatedAtMs: 4,
  },
  {
    id: 'preset_traffic_status',
    ownerId: 'local',
    keyword: 'ترافیک پیش رو',
    aliasesText: 'وضعیت ترافیک، ترافیک، راهبندان، مسیر جایگزین، غلغلن',
    actionType: 'traffic_status',
    targetQuery: 'ترافیک بندرعباس',
    customResponse: '',
    enabled: true,
    isPreset: true,
    usageCount: 0,
    createdAtMs: 5,
    updatedAtMs: 5,
  },
];

export function normalizeShortcutPhrase(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[يی]/g, 'ی')
    .replace(/[كک]/g, 'ک')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/\u200c/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function loadLocalDriverShortcuts(): DriverVoiceShortcut[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return DEFAULT_HORMOZGAN_DRIVER_SHORTCUTS.map((s) => ({ ...s }));
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_HORMOZGAN_DRIVER_SHORTCUTS.map((s) => ({ ...s }));
    }
    const valid: DriverVoiceShortcut[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<DriverVoiceShortcut>;
      if (typeof obj.id !== 'string' || typeof obj.keyword !== 'string') continue;
      const actionType: DriverShortcutActionType =
        typeof obj.actionType === 'string' && VALID_ACTIONS.has(obj.actionType)
          ? obj.actionType
          : 'custom_speech';
      valid.push({
        id: obj.id,
        ownerId: typeof obj.ownerId === 'string' ? obj.ownerId : 'local',
        keyword: obj.keyword.trim(),
        aliasesText: typeof obj.aliasesText === 'string' ? obj.aliasesText : '',
        actionType,
        targetQuery: typeof obj.targetQuery === 'string' ? obj.targetQuery : '',
        customResponse: typeof obj.customResponse === 'string' ? obj.customResponse : '',
        enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
        isPreset: Boolean(obj.isPreset),
        usageCount: typeof obj.usageCount === 'number' ? obj.usageCount : 0,
        createdAtMs: typeof obj.createdAtMs === 'number' ? obj.createdAtMs : Date.now(),
        updatedAtMs: typeof obj.updatedAtMs === 'number' ? obj.updatedAtMs : Date.now(),
      });
    }
    return valid.length > 0 ? valid : DEFAULT_HORMOZGAN_DRIVER_SHORTCUTS.map((s) => ({ ...s }));
  } catch {
    return DEFAULT_HORMOZGAN_DRIVER_SHORTCUTS.map((s) => ({ ...s }));
  }
}

export function saveLocalDriverShortcuts(shortcuts: DriverVoiceShortcut[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(shortcuts));
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeWithDefaultPresets(customOrSaved: DriverVoiceShortcut[]): DriverVoiceShortcut[] {
  const byId = new Map<string, DriverVoiceShortcut>();
  for (const preset of DEFAULT_HORMOZGAN_DRIVER_SHORTCUTS) {
    byId.set(preset.id, { ...preset });
  }
  for (const item of customOrSaved) {
    // Strip optional UID prefix if it represents a user override of a preset
    const matchedPreset = DEFAULT_HORMOZGAN_DRIVER_SHORTCUTS.find(
      (p) => item.id === p.id || item.id.endsWith(`__${p.id}`)
    );
    if (matchedPreset && item.isPreset) {
      byId.set(matchedPreset.id, item);
    } else {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values()).sort((a, b) => {
    if (a.isPreset !== b.isPreset) return a.isPreset ? -1 : 1;
    return a.createdAtMs - b.createdAtMs;
  });
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return Date.now();
}

export function subscribeDriverShortcuts(
  userId: string | null,
  onData: (shortcuts: DriverVoiceShortcut[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  if (!userId) {
    onData(mergeWithDefaultPresets(loadLocalDriverShortcuts()));
    return () => undefined;
  }

  const q = query(
    collection(db, SHORTCUTS_COLLECTION),
    where('ownerId', '==', userId),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const remote: DriverVoiceShortcut[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        const actionType = data.actionType as DriverShortcutActionType;
        if (!VALID_ACTIONS.has(actionType) || typeof data.keyword !== 'string') return;
        remote.push({
          id: docSnap.id,
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : userId,
          keyword: data.keyword,
          aliasesText: typeof data.aliasesText === 'string' ? data.aliasesText : '',
          actionType,
          targetQuery: typeof data.targetQuery === 'string' ? data.targetQuery : '',
          customResponse: typeof data.customResponse === 'string' ? data.customResponse : '',
          enabled: typeof data.enabled === 'boolean' ? data.enabled : true,
          isPreset: Boolean(data.isPreset),
          usageCount: typeof data.usageCount === 'number' ? data.usageCount : 0,
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        });
      });

      const merged = mergeWithDefaultPresets(remote);
      saveLocalDriverShortcuts(merged);
      onData(merged);
    },
    (error) => {
      const code = (error as { code?: string } | null)?.code;
      if (code === 'unavailable') {
        onData(mergeWithDefaultPresets(loadLocalDriverShortcuts()));
        return;
      }
      try {
        handleFirestoreError(error, OperationType.LIST, SHORTCUTS_COLLECTION);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped.message : 'خطا در همگام‌سازی میانبرهای صوتی');
      }
    }
  );
}

function makeFirestoreShortcutId(userId: string, rawId?: string): string {
  if (rawId && SAFE_ID_PATTERN.test(rawId)) {
    if (rawId.startsWith(`${userId}__`)) return rawId.slice(0, 128);
    if (rawId.startsWith('preset_')) return `${userId}__${rawId}`.slice(0, 128);
    return rawId.slice(0, 128);
  }
  return `sc_${userId.slice(0, 16)}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`.slice(0, 128);
}

export async function saveDriverShortcut(
  input: UpsertDriverShortcutInput,
  currentList: DriverVoiceShortcut[]
): Promise<DriverVoiceShortcut[]> {
  const keyword = input.keyword.trim().slice(0, DRIVER_SHORTCUT_BOUNDS.keywordMax);
  if (keyword.length < DRIVER_SHORTCUT_BOUNDS.keywordMin) {
    throw new Error('کلیدواژه میانبر باید حداقل ۲ کاراکتر باشد.');
  }
  const aliasesText = (input.aliasesText ?? '').trim().slice(0, DRIVER_SHORTCUT_BOUNDS.aliasesMax);
  const targetQuery = (input.targetQuery ?? '').trim().slice(0, DRIVER_SHORTCUT_BOUNDS.targetQueryMax);
  const customResponse = (input.customResponse ?? '').trim().slice(0, DRIVER_SHORTCUT_BOUNDS.customResponseMax);
  const enabled = input.enabled ?? true;
  const isPreset = input.isPreset ?? false;
  const actionType = VALID_ACTIONS.has(input.actionType) ? input.actionType : 'custom_speech';

  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    const id = input.id || `sc_local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = Date.now();
    const existing = currentList.find((item) => item.id === id);
    const updatedItem: DriverVoiceShortcut = {
      id,
      ownerId: 'local',
      keyword,
      aliasesText,
      actionType,
      targetQuery,
      customResponse,
      enabled,
      isPreset: existing ? existing.isPreset : isPreset,
      usageCount: existing?.usageCount ?? 0,
      createdAtMs: existing?.createdAtMs ?? now,
      updatedAtMs: now,
    };
    const nextList = existing
      ? currentList.map((s) => (s.id === id ? updatedItem : s))
      : [...currentList, updatedItem];
    const merged = mergeWithDefaultPresets(nextList);
    saveLocalDriverShortcuts(merged);
    return merged;
  }

  const docId = makeFirestoreShortcutId(user.uid, input.id);
  const existingRemote = currentList.find(
    (s) => s.id === docId || (s.ownerId === user.uid && s.id === input.id)
  );
  const ref = doc(db, SHORTCUTS_COLLECTION, docId);

  try {
    if (existingRemote && existingRemote.ownerId === user.uid) {
      await updateDoc(ref, {
        keyword,
        aliasesText,
        actionType,
        targetQuery,
        customResponse,
        enabled,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: user.uid,
        keyword,
        aliasesText,
        actionType,
        targetQuery,
        customResponse,
        enabled,
        isPreset,
        usageCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return currentList;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${SHORTCUTS_COLLECTION}/${docId}`);
  }
}

export async function toggleDriverShortcut(
  shortcut: DriverVoiceShortcut,
  currentList: DriverVoiceShortcut[]
): Promise<DriverVoiceShortcut[]> {
  return saveDriverShortcut(
    {
      id: shortcut.id,
      keyword: shortcut.keyword,
      aliasesText: shortcut.aliasesText,
      actionType: shortcut.actionType,
      targetQuery: shortcut.targetQuery,
      customResponse: shortcut.customResponse,
      enabled: !shortcut.enabled,
      isPreset: shortcut.isPreset,
    },
    currentList
  );
}

export async function removeDriverShortcut(
  shortcut: DriverVoiceShortcut,
  currentList: DriverVoiceShortcut[]
): Promise<DriverVoiceShortcut[]> {
  const user = auth.currentUser;
  if (user && user.emailVerified && shortcut.ownerId === user.uid && SAFE_ID_PATTERN.test(shortcut.id)) {
    try {
      await deleteDoc(doc(db, SHORTCUTS_COLLECTION, shortcut.id));
      return currentList;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${SHORTCUTS_COLLECTION}/${shortcut.id}`);
    }
  }

  const filtered = currentList.filter((s) => s.id !== shortcut.id);
  saveLocalDriverShortcuts(filtered);
  return filtered;
}

export async function recordShortcutUsage(shortcut: DriverVoiceShortcut): Promise<void> {
  const user = auth.currentUser;
  if (user && user.emailVerified && shortcut.ownerId === user.uid && SAFE_ID_PATTERN.test(shortcut.id)) {
    try {
      await updateDoc(doc(db, SHORTCUTS_COLLECTION, shortcut.id), {
        usageCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking usage metric
    }
  } else {
    const local = loadLocalDriverShortcuts().map((s) =>
      s.id === shortcut.id ? { ...s, usageCount: s.usageCount + 1, updatedAtMs: Date.now() } : s
    );
    saveLocalDriverShortcuts(local);
  }
}

export function matchDriverShortcut(
  spokenText: string,
  shortcuts: DriverVoiceShortcut[]
): { shortcut: DriverVoiceShortcut; matchedPhrase: string; score: number } | null {
  const normInput = normalizeShortcutPhrase(spokenText);
  if (!normInput) return null;

  let best: { shortcut: DriverVoiceShortcut; matchedPhrase: string; score: number } | null = null;

  for (const sc of shortcuts) {
    if (!sc.enabled) continue;

    const candidatePhrases = [
      sc.keyword,
      ...sc.aliasesText
        .split(/[،,;|\n]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ];

    for (const phrase of candidatePhrases) {
      const normPhrase = normalizeShortcutPhrase(phrase);
      if (!normPhrase || normPhrase.length < 2) continue;

      let score = 0;
      if (normInput === normPhrase) {
        score = 100 + normPhrase.length;
      } else if (normInput.includes(normPhrase)) {
        score = 70 + normPhrase.length;
      } else if (normPhrase.includes(normInput) && normInput.length >= 3) {
        score = 45 + normInput.length;
      } else {
        const phraseTokens = normPhrase.split(' ').filter((t) => t.length >= 2);
        const inputTokens = new Set(normInput.split(' ').filter((t) => t.length >= 2));
        if (phraseTokens.length > 0) {
          const hits = phraseTokens.filter((t) => inputTokens.has(t)).length;
          if (hits === phraseTokens.length) {
            score = 65 + phraseTokens.length * 4;
          } else if (hits > 0 && hits >= Math.ceil(phraseTokens.length * 0.6)) {
            score = 30 + hits * 6;
          }
        }
      }

      if (score > 0 && (!best || score > best.score)) {
        best = { shortcut: sc, matchedPhrase: phrase, score };
      }
    }
  }

  return best;
}

export async function executeDriverShortcut(params: {
  shortcut: DriverVoiceShortcut;
  lat?: number;
  lon?: number;
  city?: string;
}): Promise<DriverShortcutResolution> {
  const user = auth.currentUser;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (user) {
    try {
      const token = await user.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    } catch {
      // Optional bearer header
    }
  }

  const res = await fetch('/api/driver/shortcut-resolve', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      actionType: params.shortcut.actionType,
      keyword: params.shortcut.keyword,
      customResponse: params.shortcut.customResponse,
      targetQuery: params.shortcut.targetQuery,
      lat: params.lat,
      lon: params.lon,
      city: params.city,
    }),
  });

  if (!res.ok) {
    const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errPayload.error || 'خطا در اجرای میانبر صوتی');
  }

  void recordShortcutUsage(params.shortcut);
  return (await res.json()) as DriverShortcutResolution;
}
