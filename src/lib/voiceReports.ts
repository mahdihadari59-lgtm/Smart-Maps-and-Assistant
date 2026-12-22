/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';
import type { TrafficReportSeverity, TrafficReportType } from '../types/trafficReport.ts';
import {
  VOICE_REPORT_BOUNDS,
  type CreateVoiceReportInput,
  type VoiceReport,
} from '../types/voiceReport.ts';

const VOICE_COLLECTION = 'voice_reports';
const VALID_TYPES = new Set<TrafficReportType>([
  'congestion',
  'accident',
  'crisis',
  'road_closure',
  'hazard',
  'speed_trap',
]);
const VALID_SEVERITIES = new Set<TrafficReportSeverity>(['low', 'medium', 'high', 'critical']);
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const AUDIO_DATA_URL_PATTERN = /^data:audio\/[a-zA-Z0-9.+;=_-]+;base64,[A-Za-z0-9+/=]+$/;

// In-memory cache so repeated playbacks incur 0 extra Firestore reads
const audioClipCache = new Map<string, string>();

function sanitizeSafeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `vce_${Date.now()}`;
}

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return Date.now();
}

function parseVoiceReportDoc(id: string, data: Record<string, unknown>): VoiceReport | null {
  const type = data.type as TrafficReportType;
  const severity = data.severity as TrafficReportSeverity;
  if (!VALID_TYPES.has(type) || !VALID_SEVERITIES.has(severity)) return null;
  if (typeof data.lat !== 'number' || typeof data.lon !== 'number') return null;

  return {
    id,
    type,
    severity,
    title: typeof data.title === 'string' ? data.title : 'گزارش صوتی ترافیک',
    transcript: typeof data.transcript === 'string' ? data.transcript : '',
    city: typeof data.city === 'string' ? data.city : 'بندرعباس',
    lat: data.lat,
    lon: data.lon,
    durationSec: typeof data.durationSec === 'number' ? data.durationSec : 1,
    mimeType: typeof data.mimeType === 'string' ? data.mimeType : 'audio/webm',
    audioSizeBytes: typeof data.audioSizeBytes === 'number' ? data.audioSizeBytes : 0,
    reporterId: typeof data.reporterId === 'string' ? data.reporterId : '',
    reporterName: typeof data.reporterName === 'string' ? data.reporterName : 'راننده هرمزگان',
    status: data.status === 'resolved' ? 'resolved' : 'active',
    visibility: 'public',
    confirmations: typeof data.confirmations === 'number' ? data.confirmations : 1,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export function subscribeActiveVoiceReports(
  onData: (reports: VoiceReport[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const q = query(
    collection(db, VOICE_COLLECTION),
    where('visibility', '==', 'public'),
    where('status', '==', 'active'),
    limit(40)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: VoiceReport[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseVoiceReportDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (parsed) items.push(parsed);
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      const code = (error as { code?: string } | null)?.code;
      if (code === 'unavailable') {
        onError('ارتباط لحظه‌ای با دیتابیس صوتی موقتاً قطع است؛ سامانه در حالت آفلاین منتظر اتصال مجدد است.');
        return;
      }
      try {
        handleFirestoreError(error, OperationType.LIST, VOICE_COLLECTION);
      } catch (wrapped) {
        onError(
          error instanceof Error
            ? error.message
            : wrapped instanceof Error
              ? wrapped.message
              : 'خطا در دریافت گزارش‌های صوتی زنده'
        );
      }
    }
  );
}

export async function fetchVoiceAudioClip(voiceId: string): Promise<string> {
  if (!ID_PATTERN.test(voiceId)) {
    throw new Error('شناسه گزارش صوتی معتبر نیست.');
  }
  const cached = audioClipCache.get(voiceId);
  if (cached) return cached;

  const clipPath = `${VOICE_COLLECTION}/${voiceId}/audio/clip`;
  try {
    const snap = await getDoc(doc(db, VOICE_COLLECTION, voiceId, 'audio', 'clip'));
    if (!snap.exists()) {
      throw new Error('فایل صوتی این گزارش در پایگاه داده یافت نشد.');
    }
    const dataUrl = (snap.data() as { audioDataUrl?: unknown }).audioDataUrl;
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:audio/')) {
      throw new Error('فرمت فایل صوتی ذخیره‌شده معتبر نیست.');
    }
    audioClipCache.set(voiceId, dataUrl);
    return dataUrl;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, clipPath);
  }
}

export async function createVoiceReport(input: CreateVoiceReportInput): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('برای ثبت گزارش صوتی زنده ابتدا با حساب گوگل وارد شوید.');
  }

  const title = input.title.trim().slice(0, VOICE_REPORT_BOUNDS.titleMax);
  if (title.length < VOICE_REPORT_BOUNDS.titleMin) {
    throw new Error('عنوان گزارش صوتی باید حداقل ۳ کاراکتر باشد.');
  }

  const transcript = input.transcript.trim().slice(0, VOICE_REPORT_BOUNDS.transcriptMax);
  const city = (input.city.trim() || 'بندرعباس').slice(0, VOICE_REPORT_BOUNDS.cityMax);
  if (city.length < VOICE_REPORT_BOUNDS.cityMin) {
    throw new Error('نام شهر یا محور معتبر نیست.');
  }

  const lat = Number(input.lat);
  const lon = Number(input.lon);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < VOICE_REPORT_BOUNDS.minLat ||
    lat > VOICE_REPORT_BOUNDS.maxLat ||
    lon < VOICE_REPORT_BOUNDS.minLon ||
    lon > VOICE_REPORT_BOUNDS.maxLon
  ) {
    throw new Error('مختصات گزارش صوتی باید داخل محدوده استان هرمزگان باشد.');
  }

  const durationSec = Math.min(
    VOICE_REPORT_BOUNDS.maxDurationSec,
    Math.max(VOICE_REPORT_BOUNDS.minDurationSec, Math.round(input.durationSec))
  );
  const mimeType = (input.mimeType.split(';')[0] || 'audio/webm').trim().slice(0, 64);
  const audioDataUrl = input.audioDataUrl.trim();
  const audioSizeBytes = Math.min(
    VOICE_REPORT_BOUNDS.maxAudioBytes,
    Math.max(100, Math.round(input.audioSizeBytes))
  );

  // Strip codec params inside the data URL prefix if needed so regex validation matches cleanly
  const normalizedDataUrl = audioDataUrl.replace(
    /^data:(audio\/[a-zA-Z0-9.+-]+);codecs=[^;,]+;base64,/i,
    'data:$1;base64,'
  );

  if (
    normalizedDataUrl.length < 30 ||
    normalizedDataUrl.length > VOICE_REPORT_BOUNDS.maxAudioDataUrlChars ||
    !AUDIO_DATA_URL_PATTERN.test(normalizedDataUrl)
  ) {
    throw new Error(
      'حجم فایل صوتی بیش از حد مجاز است (حداکثر ۴۸۰ کیلوبایت). لطفاً مکالمه کوتاه‌تری ضبط کنید.'
    );
  }

  const voiceId = sanitizeSafeId(`vce_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const reporterNameRaw = (user.displayName || 'راننده هرمزگان').trim();
  const reporterName = reporterNameRaw.slice(0, VOICE_REPORT_BOUNDS.reporterNameMax) || 'راننده هرمزگان';
  const reportRef = doc(db, VOICE_COLLECTION, voiceId);
  const clipRef = doc(db, VOICE_COLLECTION, voiceId, 'audio', 'clip');

  try {
    const batch = writeBatch(db);
    batch.set(reportRef, {
      type: input.type,
      severity: input.severity,
      title,
      transcript,
      city,
      lat,
      lon,
      durationSec,
      mimeType,
      audioSizeBytes,
      reporterId: user.uid,
      reporterName,
      status: 'active',
      visibility: 'public',
      confirmations: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(clipRef, {
      voiceId,
      audioDataUrl: normalizedDataUrl,
      mimeType,
      durationSec,
      reporterId: user.uid,
      visibility: 'public',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    audioClipCache.set(voiceId, normalizedDataUrl);
    return voiceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${VOICE_COLLECTION}/${voiceId}`);
  }
}

export async function confirmVoiceReport(voiceId: string): Promise<'confirmed' | 'already_confirmed'> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('برای تأیید گزارش صوتی ابتدا با حساب گوگل وارد شوید.');
  }
  if (!ID_PATTERN.test(voiceId)) {
    throw new Error('شناسه گزارش صوتی معتبر نیست.');
  }

  const reportRef = doc(db, VOICE_COLLECTION, voiceId);
  const confirmRef = doc(db, VOICE_COLLECTION, voiceId, 'confirmations', user.uid);
  const confirmPath = `${VOICE_COLLECTION}/${voiceId}/confirmations/${user.uid}`;

  try {
    const existingConfirm = await getDoc(confirmRef);
    if (existingConfirm.exists()) {
      return 'already_confirmed';
    }

    const batch = writeBatch(db);
    batch.update(reportRef, {
      confirmations: increment(1),
      updatedAt: serverTimestamp(),
    });
    batch.set(confirmRef, {
      voiceId,
      userId: user.uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return 'confirmed';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, confirmPath);
  }
}

export async function resolveVoiceReport(voiceId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('برای بستن گزارش صوتی ابتدا وارد حساب شوید.');
  }
  try {
    await updateDoc(doc(db, VOICE_COLLECTION, voiceId), {
      status: 'resolved',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${VOICE_COLLECTION}/${voiceId}`);
  }
}

export async function deleteVoiceReport(voiceId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('برای حذف گزارش صوتی ابتدا وارد حساب شوید.');
  }
  try {
    await deleteDoc(doc(db, VOICE_COLLECTION, voiceId, 'audio', 'clip'));
    await deleteDoc(doc(db, VOICE_COLLECTION, voiceId));
    audioClipCache.delete(voiceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${VOICE_COLLECTION}/${voiceId}`);
  }
}
