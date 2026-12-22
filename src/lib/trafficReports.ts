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
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';
import {
  TRAFFIC_REPORT_BOUNDS,
  type CreateTrafficReportInput,
  type TrafficReport,
  type TrafficReportSeverity,
  type TrafficReportType,
} from '../types/trafficReport.ts';

const REPORTS_COLLECTION = 'traffic_reports';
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

function sanitizeSafeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `rpt_${Date.now()}`;
}

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return Date.now();
}

function parseReportDoc(id: string, data: Record<string, unknown>): TrafficReport | null {
  const type = data.type as TrafficReportType;
  const severity = data.severity as TrafficReportSeverity;
  if (!VALID_TYPES.has(type) || !VALID_SEVERITIES.has(severity)) return null;
  if (typeof data.lat !== 'number' || typeof data.lon !== 'number') return null;

  return {
    id,
    type,
    severity,
    title: typeof data.title === 'string' ? data.title : 'گزارش ترافیکی',
    description: typeof data.description === 'string' ? data.description : '',
    city: typeof data.city === 'string' ? data.city : 'بندرعباس',
    lat: data.lat,
    lon: data.lon,
    reporterId: typeof data.reporterId === 'string' ? data.reporterId : '',
    reporterName: typeof data.reporterName === 'string' ? data.reporterName : 'شهروند هرمزگان',
    status: data.status === 'resolved' ? 'resolved' : 'active',
    visibility: 'public',
    confirmations: typeof data.confirmations === 'number' ? data.confirmations : 1,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export function subscribeActiveTrafficReports(
  onData: (reports: TrafficReport[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const q = query(
    collection(db, REPORTS_COLLECTION),
    where('visibility', '==', 'public'),
    where('status', '==', 'active'),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: TrafficReport[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseReportDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (parsed) items.push(parsed);
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      const code = (error as { code?: string } | null)?.code;
      if (code === 'unavailable') {
        onError('ارتباط لحظه‌ای با دیتابیس موقتاً قطع است؛ سامانه در حالت آفلاین منتظر اتصال مجدد است.');
        return;
      }
      try {
        handleFirestoreError(error, OperationType.LIST, REPORTS_COLLECTION);
      } catch (wrapped) {
        onError(
          error instanceof Error
            ? error.message
            : wrapped instanceof Error
              ? wrapped.message
              : 'خطا در دریافت گزارش‌های لحظه‌ای ترافیک'
        );
      }
    }
  );
}

export async function createTrafficReport(input: CreateTrafficReportInput): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('برای ثبت گزارش مردمی ابتدا با حساب گوگل وارد شوید.');
  }

  const title = input.title.trim().slice(0, TRAFFIC_REPORT_BOUNDS.titleMax);
  if (title.length < TRAFFIC_REPORT_BOUNDS.titleMin) {
    throw new Error('عنوان گزارش باید حداقل ۳ کاراکتر باشد.');
  }

  const description = input.description.trim().slice(0, TRAFFIC_REPORT_BOUNDS.descriptionMax);
  const city = (input.city.trim() || 'بندرعباس').slice(0, TRAFFIC_REPORT_BOUNDS.cityMax);
  if (city.length < TRAFFIC_REPORT_BOUNDS.cityMin) {
    throw new Error('نام شهر یا محور معتبر نیست.');
  }

  const lat = Number(input.lat);
  const lon = Number(input.lon);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < TRAFFIC_REPORT_BOUNDS.minLat ||
    lat > TRAFFIC_REPORT_BOUNDS.maxLat ||
    lon < TRAFFIC_REPORT_BOUNDS.minLon ||
    lon > TRAFFIC_REPORT_BOUNDS.maxLon
  ) {
    throw new Error('مختصات انتخاب‌شده باید داخل محدوده استان هرمزگان باشد.');
  }

  const reportId = sanitizeSafeId(`rpt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const reporterNameRaw = (user.displayName || 'شهروند هرمزگان').trim();
  const reporterName = reporterNameRaw.slice(0, TRAFFIC_REPORT_BOUNDS.reporterNameMax) || 'شهروند هرمزگان';
  const reportPath = `${REPORTS_COLLECTION}/${reportId}`;

  try {
    await setDoc(doc(db, REPORTS_COLLECTION, reportId), {
      type: input.type,
      severity: input.severity,
      title,
      description,
      city,
      lat,
      lon,
      reporterId: user.uid,
      reporterName,
      status: 'active',
      visibility: 'public',
      confirmations: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reportId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, reportPath);
  }
}

export async function confirmTrafficReport(reportId: string): Promise<'confirmed' | 'already_confirmed'> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('برای تأیید گزارش، ابتدا با حساب گوگل وارد شوید.');
  }
  if (!ID_PATTERN.test(reportId)) {
    throw new Error('شناسه گزارش معتبر نیست.');
  }

  const reportRef = doc(db, REPORTS_COLLECTION, reportId);
  const confirmRef = doc(db, REPORTS_COLLECTION, reportId, 'confirmations', user.uid);
  const confirmPath = `${REPORTS_COLLECTION}/${reportId}/confirmations/${user.uid}`;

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
      reportId,
      userId: user.uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return 'confirmed';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, confirmPath);
  }
}

export async function resolveTrafficReport(reportId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('برای بستن گزارش ابتدا وارد حساب شوید.');
  }
  const reportPath = `${REPORTS_COLLECTION}/${reportId}`;
  try {
    await updateDoc(doc(db, REPORTS_COLLECTION, reportId), {
      status: 'resolved',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, reportPath);
  }
}

export async function deleteTrafficReport(reportId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('برای حذف گزارش ابتدا وارد حساب شوید.');
  }
  const reportPath = `${REPORTS_COLLECTION}/${reportId}`;
  try {
    await deleteDoc(doc(db, REPORTS_COLLECTION, reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, reportPath);
  }
}
