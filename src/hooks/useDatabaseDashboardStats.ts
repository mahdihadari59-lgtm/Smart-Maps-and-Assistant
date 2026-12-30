/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import type {
  DatabaseStatusSnapshot,
  FirestorePublicCounts,
} from '../utils/dashboardMetrics.ts';

export interface UseDatabaseDashboardStatsResult {
  status: DatabaseStatusSnapshot | null;
  firestoreCounts: FirestorePublicCounts;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useDatabaseDashboardStats(): UseDatabaseDashboardStatsResult {
  const [status, setStatus] = useState<DatabaseStatusSnapshot | null>(null);
  const [firestoreCounts, setFirestoreCounts] = useState<FirestorePublicCounts>({
    publicTrafficReports: null,
    publicVoiceReports: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);

    const backendPromise = fetch('/api/database/status', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('پاسخ نامعتبر از سرویس وضعیت پایگاه داده دریافت شد.');
        }
        return (await res.json()) as DatabaseStatusSnapshot;
      })
      .then((data) => {
        setStatus(data);
        return null;
      })
      .catch((err) => {
        return err instanceof Error
          ? err.message
          : 'ارتباط با سرویس آمار پایگاه داده برقرار نشد.';
      });

    const firestorePromise = (async () => {
      try {
        const trafficQuery = query(
          collection(db, 'traffic_reports'),
          where('visibility', '==', 'public'),
          where('status', '==', 'active')
        );
        const voiceQuery = query(
          collection(db, 'voice_reports'),
          where('visibility', '==', 'public'),
          where('status', '==', 'active')
        );
        const [trafficSnap, voiceSnap] = await Promise.all([
          getCountFromServer(trafficQuery),
          getCountFromServer(voiceQuery),
        ]);
        setFirestoreCounts({
          publicTrafficReports: trafficSnap.data().count,
          publicVoiceReports: voiceSnap.data().count,
        });
      } catch {
        // Keep null gracefully if Firestore is offline or quota-limited.
        setFirestoreCounts({
          publicTrafficReports: null,
          publicVoiceReports: null,
        });
      }
    })();

    const [backendErr] = await Promise.all([backendPromise, firestorePromise]);
    if (backendErr) {
      setError(backendErr);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return {
    status,
    firestoreCounts,
    loading,
    error,
    refresh: loadAll,
  };
}
