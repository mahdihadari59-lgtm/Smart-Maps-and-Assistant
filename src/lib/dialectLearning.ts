/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';
import type { BandariLexiconEntry } from '../data/bandariLexicon.ts';

const PROGRESS_COLLECTION = 'dialect_learning_progress';
const LOCAL_STORAGE_KEY = 'hdp_dialect_learning_progress_v1';

export interface DialectInfoRecord {
  code: string;
  nameFa: string;
  nameEn: string;
  region: string;
  populationEstimate: number;
  isVerified: boolean;
  wordCount: number;
  notes: string;
}

export interface BandariPhraseRecord {
  id: number;
  phraseBandari: string;
  phrasePersian: string;
  phraseEnglish: string;
  category: string;
  context: string;
  dialectCode: string;
  confidenceScore: number;
  sourceReference: string;
}

export interface BandariFtsRecord {
  chunkId: string;
  bandariRaw: string;
  bandariNormalized: string;
  persianMeaning: string;
  keywords: string;
}

export interface DialectQuizCard {
  id: string;
  word: string;
  pronunciation: string;
  category: string;
  dialect: string;
  correctMeaning: string;
  options: string[];
  description: string;
  source: string;
}

export interface DialectDbTableSummary {
  table: string;
  titleFa: string;
  rowCount: number;
}

export interface DialectLearningBundle {
  database: {
    engine: string;
    file: string;
    schemaReference: string;
    totalRows: number;
    tables: DialectDbTableSummary[];
  };
  dialects: DialectInfoRecord[];
  categories: Array<{ category: string; count: number }>;
  vocabularyTotal: number;
  vocabulary: BandariLexiconEntry[];
  phrases: BandariPhraseRecord[];
  poeticAndMaritime: BandariFtsRecord[];
  quizCards: DialectQuizCard[];
}

export interface DialectLearningProgress {
  masteredWordIds: string[];
  masteredCount: number;
  quizCorrect: number;
  quizAttempts: number;
  lastCategory: string;
}

const DEFAULT_PROGRESS: DialectLearningProgress = {
  masteredWordIds: [],
  masteredCount: 0,
  quizCorrect: 0,
  quizAttempts: 0,
  lastCategory: '',
};

export function loadLocalDialectProgress(): DialectLearningProgress {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<DialectLearningProgress>;
    const ids = Array.isArray(parsed.masteredWordIds)
      ? parsed.masteredWordIds.filter((x): x is string => typeof x === 'string')
      : [];
    const masteredCount =
      typeof parsed.masteredCount === 'number' && Number.isFinite(parsed.masteredCount)
        ? Math.max(ids.length, Math.floor(parsed.masteredCount))
        : ids.length;
    return {
      masteredWordIds: ids,
      masteredCount,
      quizCorrect:
        typeof parsed.quizCorrect === 'number' && Number.isFinite(parsed.quizCorrect)
          ? Math.max(0, Math.floor(parsed.quizCorrect))
          : 0,
      quizAttempts:
        typeof parsed.quizAttempts === 'number' && Number.isFinite(parsed.quizAttempts)
          ? Math.max(0, Math.floor(parsed.quizAttempts))
          : 0,
      lastCategory: typeof parsed.lastCategory === 'string' ? parsed.lastCategory.slice(0, 80) : '',
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveLocalDialectProgress(progress: DialectLearningProgress): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function subscribeDialectLearningProgress(
  userId: string | null,
  onData: (progress: DialectLearningProgress) => void
): Unsubscribe {
  const local = loadLocalDialectProgress();
  if (!userId) {
    onData(local);
    return () => undefined;
  }

  const ref = doc(db, PROGRESS_COLLECTION, userId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(local);
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      const remoteCount =
        typeof data.masteredCount === 'number' && Number.isFinite(data.masteredCount)
          ? Math.max(0, Math.floor(data.masteredCount))
          : local.masteredCount;
      const merged: DialectLearningProgress = {
        masteredWordIds: local.masteredWordIds,
        masteredCount: Math.max(remoteCount, local.masteredWordIds.length),
        quizCorrect:
          typeof data.quizCorrect === 'number' && Number.isFinite(data.quizCorrect)
            ? Math.max(0, Math.floor(data.quizCorrect))
            : local.quizCorrect,
        quizAttempts:
          typeof data.quizAttempts === 'number' && Number.isFinite(data.quizAttempts)
            ? Math.max(0, Math.floor(data.quizAttempts))
            : local.quizAttempts,
        lastCategory:
          typeof data.lastCategory === 'string' ? data.lastCategory.slice(0, 80) : local.lastCategory,
      };
      saveLocalDialectProgress(merged);
      onData(merged);
    },
    (error) => {
      const code = (error as { code?: string } | null)?.code;
      if (code === 'unavailable' || code === 'permission-denied') {
        onData(local);
        return;
      }
      try {
        handleFirestoreError(error, OperationType.GET, `${PROGRESS_COLLECTION}/${userId}`);
      } catch {
        onData(local);
      }
    }
  );
}

export async function saveDialectLearningProgress(
  next: DialectLearningProgress
): Promise<DialectLearningProgress> {
  const clean: DialectLearningProgress = {
    masteredWordIds: Array.from(new Set(next.masteredWordIds)),
    masteredCount: Math.max(next.masteredWordIds.length, Math.floor(next.masteredCount)),
    quizCorrect: Math.max(0, Math.floor(next.quizCorrect)),
    quizAttempts: Math.max(0, Math.floor(next.quizAttempts)),
    lastCategory: (next.lastCategory ?? '').trim().slice(0, 80),
  };
  saveLocalDialectProgress(clean);

  const user = auth.currentUser;
  if (user && user.emailVerified) {
    try {
      await setDoc(doc(db, PROGRESS_COLLECTION, user.uid), {
        ownerId: user.uid,
        masteredCount: clean.masteredCount,
        quizCorrect: clean.quizCorrect,
        quizAttempts: clean.quizAttempts,
        lastCategory: clean.lastCategory,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking remote sync; local progress remains preserved
    }
  }

  return clean;
}

export async function fetchDialectLearningBundle(params: {
  query?: string;
  category?: string;
  dialect?: string;
  limit?: number;
}): Promise<DialectLearningBundle> {
  const search = new URLSearchParams();
  if (params.query?.trim()) search.set('query', params.query.trim());
  if (params.category && params.category !== 'all') search.set('category', params.category);
  if (params.dialect && params.dialect !== 'all') search.set('dialect', params.dialect);
  if (params.limit) search.set('limit', String(params.limit));

  const res = await fetch(`/api/dialect/learn?${search.toString()}`);
  if (!res.ok) {
    throw new Error('خطا در دریافت داده‌های گویش بندرعباس از دیتابیس.');
  }
  return (await res.json()) as DialectLearningBundle;
}
