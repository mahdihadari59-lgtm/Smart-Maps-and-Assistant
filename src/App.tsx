/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { INITIAL_HORMOZGAN_RECORDS } from './data/hormozganSeed.ts';
import { useAuth } from './context/AuthContext.tsx';
import { isUnnamedRecord } from './utils/geoRules.ts';
import { saveOfflineDatabaseCache, loadOfflineDatabaseCache } from './utils/offlineCache.ts';
import { TopBar, type WorkspaceTab } from './components/TopBar.tsx';
import { BottomBar } from './components/BottomBar.tsx';
import { QuickSideToolbox } from './components/QuickSideToolbox.tsx';
import { PwaInstallBanner } from './components/PwaInstallBanner.tsx';
import { AddPoiModal } from './components/AddPoiModal.tsx';
import { PopupModalManager } from './components/PopupModalManager.tsx';
import { FloatingVoiceRecorder } from './components/FloatingVoiceRecorder.tsx';
import { GlobalSearchModal } from './components/GlobalSearchModal.tsx';
import { subscribeActiveVoiceReports } from './lib/voiceReports.ts';
import {
  initGoogleWebTools,
  trackAnalyticsEvent,
  trackAnalyticsPageView,
} from './utils/googleAnalytics.ts';
import type { BusinessMapFocus, GlobalSearchItem, GpsTarget } from './utils/globalSearch.ts';
import type { StatusFilter, TableFilter } from './components/PoiTable.tsx';

const HormozganMap = lazy(() =>
  import('./components/HormozganMap.tsx').then((m) => ({ default: m.HormozganMap }))
);
const PoiTable = lazy(() =>
  import('./components/PoiTable.tsx').then((m) => ({ default: m.PoiTable }))
);
const PoiInspector = lazy(() =>
  import('./components/PoiInspector.tsx').then((m) => ({ default: m.PoiInspector }))
);
const BatchEnrichView = lazy(() =>
  import('./components/BatchEnrichView.tsx').then((m) => ({ default: m.BatchEnrichView }))
);
const RoutingAssistantView = lazy(() =>
  import('./components/RoutingAssistantView.tsx').then((m) => ({ default: m.RoutingAssistantView }))
);
const VoiceStudioView = lazy(() =>
  import('./components/VoiceStudioView.tsx').then((m) => ({ default: m.VoiceStudioView }))
);
const AnalyticsDashboard = lazy(() =>
  import('./components/AnalyticsDashboard.tsx').then((m) => ({ default: m.AnalyticsDashboard }))
);
const DashboardView = lazy(() =>
  import('./components/DashboardView.tsx').then((m) => ({ default: m.DashboardView }))
);
const DrivingView = lazy(() =>
  import('./components/DrivingView.tsx').then((m) => ({ default: m.DrivingView }))
);
const LiveGpsRoutingView = lazy(() =>
  import('./components/LiveGpsRoutingView.tsx').then((m) => ({ default: m.LiveGpsRoutingView }))
);
const TrafficView = lazy(() =>
  import('./components/TrafficView.tsx').then((m) => ({ default: m.TrafficView }))
);
const VoiceIncidentReportView = lazy(() =>
  import('./components/VoiceIncidentReportView.tsx').then((m) => ({
    default: m.VoiceIncidentReportView,
  }))
);
const RoadsView = lazy(() =>
  import('./components/RoadsView.tsx').then((m) => ({ default: m.RoadsView }))
);
const GraphView = lazy(() =>
  import('./components/GraphView.tsx').then((m) => ({ default: m.GraphView }))
);
const PipelineView = lazy(() =>
  import('./components/PipelineView.tsx').then((m) => ({ default: m.PipelineView }))
);
const TourismView = lazy(() =>
  import('./components/TourismView.tsx').then((m) => ({ default: m.TourismView }))
);
const CultureView = lazy(() =>
  import('./components/CultureView.tsx').then((m) => ({ default: m.CultureView }))
);
const BusinessView = lazy(() =>
  import('./components/BusinessView.tsx').then((m) => ({ default: m.BusinessView }))
);
const DatabaseView = lazy(() =>
  import('./components/DatabaseView.tsx').then((m) => ({ default: m.DatabaseView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView.tsx').then((m) => ({ default: m.SettingsView }))
);
const CountiesKnowledgeView = lazy(() =>
  import('./components/CountiesKnowledgeView.tsx').then((m) => ({ default: m.CountiesKnowledgeView }))
);
const NeighborhoodView = lazy(() =>
  import('./components/NeighborhoodView.tsx').then((m) => ({ default: m.NeighborhoodView }))
);
const TranslatorView = lazy(() =>
  import('./components/TranslatorView.tsx').then((m) => ({ default: m.TranslatorView }))
);
const PremiumView = lazy(() =>
  import('./components/PremiumView.tsx').then((m) => ({ default: m.PremiumView }))
);
const WeatherForecastView = lazy(() =>
  import('./components/WeatherForecastView.tsx').then((m) => ({ default: m.WeatherForecastView }))
);
const EmergencyView = lazy(() =>
  import('./components/EmergencyView.tsx').then((m) => ({ default: m.EmergencyView }))
);
import type { VoiceReport } from './types/voiceReport.ts';
import type {
  ChatMessage,
  ComputedRoutePlan,
  EnrichmentLogEntry,
  GeoRecord,
  GeoTable,
  GroundedReverseGeocodeResult,
} from './types/geo.ts';

function buildPreviewSeed(): GeoRecord[] {
  const cached = loadOfflineDatabaseCache();
  if (cached && cached.length > 0) return cached;
  return INITIAL_HORMOZGAN_RECORDS.map((item, index) => ({
    ...item,
    id: index + 1,
  }));
}

export default function App() {
  const { user, loading: authLoading, authError, signInWithGoogle, signOutUser, getFreshToken } =
    useAuth();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(() => {
    if (typeof window === 'undefined') return 'dashboard';
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    const validTabs: WorkspaceTab[] = [
      'dashboard', 'emergency', 'weather', 'neighborhoods', 'translator', 'premium',
      'ai', 'driving', 'gps-route', 'workbench', 'traffic', 'voice-reports', 'roads', 'graph',
      'pipeline', 'tourism', 'culture', 'business', 'analytics', 'database',
      'batch', 'voice', 'counties', 'settings',
    ];
    return tabParam && validTabs.includes(tabParam as WorkspaceTab)
      ? (tabParam as WorkspaceTab)
      : 'dashboard';
  });
  const [records, setRecords] = useState<GeoRecord[]>(() => buildPreviewSeed());
  const [logs, setLogs] = useState<EnrichmentLogEntry[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<number | null>(2);
  const [searchQuery, setSearchQuery] = useState('');
  const [tableFilter, setTableFilter] = useState<TableFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [enrichingId, setEnrichingId] = useState<number | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [inspectorError, setInspectorError] = useState<string | null>(null);

  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addingRecord, setAddingRecord] = useState(false);

  const [activeRoute, setActiveRoute] = useState<ComputedRoutePlan | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [pendingRoutingGoal, setPendingRoutingGoal] = useState('');
  const [toolboxOpen, setToolboxOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [pendingGpsTarget, setPendingGpsTarget] = useState<GpsTarget | null>(null);
  const [pendingBusinessFocus, setPendingBusinessFocus] = useState<BusinessMapFocus | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = window.localStorage.getItem('hdp_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('hdp_theme', isDarkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [isDarkMode]);

  const toggleTheme = useCallback(() => {
    setIsDarkMode((prev) => !prev);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    initGoogleWebTools();
  }, []);

  useEffect(() => {
    trackAnalyticsPageView(activeTab);
  }, [activeTab]);

  const handleNavigateGps = useCallback((target: Omit<GpsTarget, 'nonce'>) => {
    trackAnalyticsEvent('start_gps_route', { destination: target.label, city: target.city });
    setPendingGpsTarget({ ...target, nonce: Date.now() });
    setActiveTab('gps-route');
  }, []);

  const handleOpenBusinessMap = useCallback((focus?: { city?: string; businessId?: string }) => {
    setPendingBusinessFocus(focus ? { ...focus, nonce: Date.now() } : { nonce: Date.now() });
    setActiveTab('business');
  }, []);

  const handleSelectGlobalSearch = useCallback(
    (item: GlobalSearchItem) => {
      setGlobalSearchOpen(false);
      if (item.kind === 'stay') {
        handleOpenBusinessMap({ city: item.city, businessId: item.businessId });
        return;
      }
      if (item.kind === 'business') {
        handleOpenBusinessMap({ city: item.city, businessId: item.businessId });
        return;
      }
      setActiveTab(item.tab);
    },
    [handleOpenBusinessMap]
  );

  // Global real-time Firestore voice reports (single shared listener)
  const [voiceReports, setVoiceReports] = useState<VoiceReport[]>([]);
  const [voiceLoading, setVoiceLoading] = useState<boolean>(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [focusVoiceTarget, setFocusVoiceTarget] = useState<{
    id: string;
    lat: number;
    lon: number;
    nonce: number;
  } | null>(null);
  const [voiceOpenRequest, setVoiceOpenRequest] = useState<{
    tab: 'record' | 'feed';
    nonce: number;
  } | null>(null);

  useEffect(() => {
    setVoiceLoading(true);
    setVoiceError(null);
    const unsub = subscribeActiveVoiceReports(
      (items) => {
        setVoiceReports(items);
        setVoiceLoading(false);
        setVoiceError(null);
      },
      (msg) => {
        setVoiceLoading(false);
        setVoiceError(msg);
      }
    );
    return () => unsub();
  }, []);

  // Persist records to offline SQLite local cache whenever updated
  useEffect(() => {
    if (records.length > 0) {
      saveOfflineDatabaseCache(records);
    }
  }, [records]);

  const fetchAuthenticatedWorkspace = useCallback(async () => {
    const token = await getFreshToken();
    if (!token) return;

    setDataLoading(true);
    setDataError(null);
    try {
      const [poisRes, logsRes] = await Promise.all([
        fetch('/api/pois', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/enrichment-logs', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const poisData = await poisRes.json();
      if (!poisRes.ok) {
        throw new Error(poisData.error || 'Failed to load geospatial records');
      }
      const nextRecords = (poisData.records || []) as GeoRecord[];
      setRecords(nextRecords);
      if (nextRecords.length > 0) {
        const firstUnnamed = nextRecords.find((r) => isUnnamedRecord(r.name));
        setSelectedId((firstUnnamed ?? nextRecords[0]).id);
      }

      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setLogs((logsData.logs || []) as EnrichmentLogEntry[]);
      }
    } catch (error: unknown) {
      // Fallback to offline cached SQLite records if network fetch fails
      const cached = loadOfflineDatabaseCache();
      if (cached && cached.length > 0) {
        setRecords(cached);
        setDataError('ارتباط اینترنت برقرار نشد؛ داده‌ها از حافظه محلی مرورگر (localStorage) بارگذاری شدند.');
      } else {
        setDataError(error instanceof Error ? error.message : 'Unable to load workspace data.');
      }
    } finally {
      setDataLoading(false);
    }
  }, [getFreshToken]);

  useEffect(() => {
    if (user) {
      fetchAuthenticatedWorkspace();
    } else if (!authLoading) {
      const cached = loadOfflineDatabaseCache();
      setRecords(cached && cached.length > 0 ? cached : buildPreviewSeed());
      setLogs([]);
      setSelectedId(2);
      setDataError(null);
    }
  }, [user, authLoading, fetchAuthenticatedWorkspace]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (tableFilter !== 'all' && rec.tableName !== tableFilter) return false;
      const unnamed = isUnnamedRecord(rec.name) || rec.status === 'unnamed';
      if (statusFilter === 'unnamed' && !unnamed) return false;
      if (statusFilter === 'enriched' && unnamed) return false;

      if (!q) return true;
      return (
        rec.name.toLowerCase().includes(q) ||
        rec.city.toLowerCase().includes(q) ||
        rec.address.toLowerCase().includes(q) ||
        rec.sourceId.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, tableFilter, statusFilter]);

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedId) ?? null,
    [records, selectedId]
  );

  const handleEnrichRecord = async (record: GeoRecord) => {
    setEnrichingId(record.id);
    setInspectorError(null);

    try {
      if (user) {
        const token = await getFreshToken();
        const res = await fetch(`/api/pois/${record.id}/enrich`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Enrichment request failed');
        }
        const updated = data.record as GeoRecord;
        setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        if (data.log) {
          setLogs((prev) => [data.log as EnrichmentLogEntry, ...prev]);
        }
      } else {
        const res = await fetch('/api/grounding/reverse-geocode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lat: record.lat,
            lon: record.lon,
            tableName: record.tableName,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Reverse geocoding failed');
        }
        const grounded = data as GroundedReverseGeocodeResult;
        const updated: GeoRecord = {
          ...record,
          name: grounded.name,
          address: grounded.address,
          description: grounded.description,
          status: 'enriched',
          mapsUri: grounded.mapsUri,
          groundingSources: grounded.groundingSources,
        };
        setRecords((prev) => prev.map((r) => (r.id === record.id ? updated : r)));
        setLogs((prev) => [
          {
            id: Date.now(),
            recordId: record.id,
            tableName: record.tableName,
            previousName: record.name,
            resolvedName: grounded.name,
            resolvedAddress: grounded.address,
            mapsUri: grounded.mapsUri,
            outcome: 'updated',
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
    } catch (error: unknown) {
      setInspectorError(
        error instanceof Error ? error.message : 'Unable to resolve place metadata.'
      );
    } finally {
      setEnrichingId(null);
    }
  };

  const handleSaveManual = async (
    recordId: number,
    updates: { name: string; address: string; description: string; city: string }
  ) => {
    setSavingId(recordId);
    setInspectorError(null);
    try {
      if (user) {
        const token = await getFreshToken();
        const res = await fetch(`/api/pois/${recordId}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updates),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to save changes');
        }
        const updated = data.record as GeoRecord;
        setRecords((prev) => prev.map((r) => (r.id === recordId ? updated : r)));
      } else {
        const cleanName = updates.name.trim() || 'بدون نام';
        setRecords((prev) =>
          prev.map((r) =>
            r.id === recordId
              ? {
                  ...r,
                  name: cleanName,
                  address: updates.address.trim(),
                  description: updates.description.trim(),
                  city: updates.city.trim() || r.city,
                  status: isUnnamedRecord(cleanName) ? 'unnamed' : 'manual',
                }
              : r
          )
        );
      }
    } catch (error: unknown) {
      setInspectorError(error instanceof Error ? error.message : 'Unable to save record.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteRecord = async (recordId: number) => {
    setInspectorError(null);
    try {
      if (user) {
        const token = await getFreshToken();
        const res = await fetch(`/api/pois/${recordId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to delete record');
        }
      }
      setRecords((prev) => {
        const remaining = prev.filter((r) => r.id !== recordId);
        if (selectedId === recordId) {
          setSelectedId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
    } catch (error: unknown) {
      setInspectorError(error instanceof Error ? error.message : 'Unable to delete record.');
    }
  };

  const handleAddRecord = async (payload: {
    tableName: GeoTable;
    lat: number;
    lon: number;
    city: string;
    name: string;
  }) => {
    setAddingRecord(true);
    setDataError(null);
    try {
      if (user) {
        const token = await getFreshToken();
        const res = await fetch('/api/pois', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to add coordinate');
        }
        const created = data.record as GeoRecord;
        setRecords((prev) => [created, ...prev]);
        setSelectedId(created.id);
      } else {
        const prefix =
          payload.tableName === 'markets'
            ? 'MKT'
            : payload.tableName === 'schools'
              ? 'SCH'
              : 'POI';
        const created: GeoRecord = {
          id: Date.now(),
          sourceId: `${prefix}-${Math.floor(400 + Math.random() * 599)}`,
          tableName: payload.tableName,
          name: payload.name,
          address: '',
          description: '',
          lat: payload.lat,
          lon: payload.lon,
          city: payload.city,
          status: isUnnamedRecord(payload.name) ? 'unnamed' : 'manual',
          mapsUri: '',
        };
        setRecords((prev) => [created, ...prev]);
        setSelectedId(created.id);
      }
      setAddModalOpen(false);
    } catch (error: unknown) {
      setDataError(error instanceof Error ? error.message : 'Unable to add record.');
    } finally {
      setAddingRecord(false);
    }
  };

  const handleRunBatch = async () => {
    const queue = records
      .filter((r) => (isUnnamedRecord(r.name) || r.status === 'unnamed') && r.lat !== 0 && r.lon !== 0)
      .slice(0, 5);

    if (queue.length === 0) return;

    setBatchRunning(true);
    setBatchProgress({ current: 0, total: queue.length });

    for (let i = 0; i < queue.length; i += 1) {
      setBatchProgress({ current: i + 1, total: queue.length });
      await handleEnrichRecord(queue[i]);
    }

    setBatchRunning(false);
  };

  const handleResetDemo = async () => {
    if (!user) {
      setRecords(buildPreviewSeed());
      setLogs([]);
      return;
    }
    setDataLoading(true);
    try {
      const token = await getFreshToken();
      const res = await fetch('/api/pois/reset-demo', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset dataset');
      setRecords((data.records || []) as GeoRecord[]);
      setLogs([]);
    } catch (error: unknown) {
      setDataError(error instanceof Error ? error.message : 'Reset failed.');
    } finally {
      setDataLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-950 font-sans" dir="rtl">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        authLoading={authLoading}
        onSignIn={signInWithGoogle}
        onSignOut={signOutUser}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
        onOpenGlobalSearch={() => setGlobalSearchOpen(true)}
      />
      <PwaInstallBanner />

      <main className="flex-1 max-w-[1520px] w-full mx-auto px-4 sm:px-6 pt-6 pb-24 space-y-6">
        {(authError || dataError) && (
          <div
            role="alert"
            className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 font-medium"
          >
            {authError || dataError}
          </div>
        )}

        <Suspense
          fallback={
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              در حال بارگذاری بخش...
            </div>
          }
        >
        {dataLoading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            در حال بارگذاری اطلاعات ژئواسپاشال و پایگاه داده هرمزگان...
          </div>
        ) : activeTab === 'dashboard' ? (
          <DashboardView records={records} logs={logs} onNavigateTab={(tab) => setActiveTab(tab as WorkspaceTab)} />
        ) : activeTab === 'emergency' ? (
          <EmergencyView />
        ) : activeTab === 'weather' ? (
          <WeatherForecastView />
        ) : activeTab === 'neighborhoods' ? (
          <NeighborhoodView onOpenCityRouting={() => setActiveTab('gps-route')} />
        ) : activeTab === 'translator' ? (
          <TranslatorView />
        ) : activeTab === 'premium' ? (
          <PremiumView />
        ) : activeTab === 'driving' ? (
          <DrivingView
            records={records}
            activeRoute={activeRoute}
            onSelectRouteDestination={(dest) => {
              setSelectedId(dest.id);
              setActiveTab('workbench');
            }}
          />
        ) : activeTab === 'gps-route' ? (
          <LiveGpsRoutingView records={records} initialDestination={pendingGpsTarget} />
        ) : activeTab === 'traffic' ? (
          <TrafficView />
        ) : activeTab === 'voice-reports' ? (
          <VoiceIncidentReportView
            voiceReports={voiceReports}
            loading={voiceLoading}
            error={voiceError}
            onFocusVoiceOnMap={(report) => {
              setFocusVoiceTarget({
                id: report.id,
                lat: report.lat,
                lon: report.lon,
                nonce: Date.now(),
              });
              setActiveTab('workbench');
            }}
            onOpenTrafficCenter={() => setActiveTab('traffic')}
          />
        ) : activeTab === 'roads' ? (
          <RoadsView />
        ) : activeTab === 'graph' ? (
          <GraphView />
        ) : activeTab === 'pipeline' ? (
          <PipelineView />
        ) : activeTab === 'tourism' ? (
          <TourismView
            onOpenBusinessMap={handleOpenBusinessMap}
            onNavigateGps={handleNavigateGps}
          />
        ) : activeTab === 'culture' ? (
          <CultureView />
        ) : activeTab === 'business' ? (
          <BusinessView
            initialFocus={pendingBusinessFocus}
            onNavigateGps={handleNavigateGps}
          />
        ) : activeTab === 'database' ? (
          <DatabaseView />
        ) : activeTab === 'counties' ? (
          <CountiesKnowledgeView
            onOpenBusinessMap={handleOpenBusinessMap}
            onNavigateGps={handleNavigateGps}
          />
        ) : activeTab === 'settings' ? (
          <SettingsView
            user={user}
            authLoading={authLoading}
            recordsCount={records.length}
            logsCount={logs.length}
            onSignIn={signInWithGoogle}
            onSignOut={signOutUser}
            onResetDemo={handleResetDemo}
          />
        ) : activeTab === 'workbench' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-6">
              <HormozganMap
                records={filteredRecords}
                selectedId={selectedId}
                onSelectRecord={(rec) => setSelectedId(rec.id)}
                activeRoute={activeRoute}
                voiceReports={voiceReports}
                focusVoiceTarget={focusVoiceTarget}
                onOpenVoiceRecorder={() =>
                  setVoiceOpenRequest({ tab: 'feed', nonce: Date.now() })
                }
              />
              <PoiTable
                records={filteredRecords}
                selectedId={selectedId}
                searchQuery={searchQuery}
                tableFilter={tableFilter}
                statusFilter={statusFilter}
                onSearchChange={setSearchQuery}
                onTableFilterChange={setTableFilter}
                onStatusFilterChange={setStatusFilter}
                onSelectRecord={(rec) => setSelectedId(rec.id)}
                onOpenAddModal={() => setAddModalOpen(true)}
              />
            </div>

            <div className="lg:col-span-5 lg:sticky lg:top-20">
              <PoiInspector
                record={selectedRecord}
                enrichingId={enrichingId}
                savingId={savingId}
                errorMessage={inspectorError}
                isAuthenticated={Boolean(user)}
                onEnrichRecord={handleEnrichRecord}
                onSaveManual={handleSaveManual}
                onDeleteRecord={handleDeleteRecord}
              />
            </div>
          </div>
        ) : activeTab === 'analytics' ? (
          <AnalyticsDashboard records={records} />
        ) : activeTab === 'ai' ? (
          <RoutingAssistantView
            records={records}
            activeRoute={activeRoute}
            onRouteComputed={setActiveRoute}
            onInspectRecord={(rec) => {
              setSelectedId(rec.id);
              setActiveTab('workbench');
            }}
            getFreshToken={getFreshToken}
            isAuthenticated={Boolean(user)}
            chatMessages={chatMessages}
            onChatMessagesChange={setChatMessages}
            chatDraft={chatDraft}
            onChatDraftChange={setChatDraft}
            initialGoal={pendingRoutingGoal}
            onConsumeInitialGoal={() => setPendingRoutingGoal('')}
          />
        ) : activeTab === 'batch' ? (
          <BatchEnrichView
            records={records}
            logs={logs}
            batchRunning={batchRunning}
            batchProgress={batchProgress}
            isAuthenticated={Boolean(user)}
            onRunBatch={handleRunBatch}
            onResetDemo={handleResetDemo}
          />
        ) : (
          <VoiceStudioView
            records={records}
            activeRoute={activeRoute}
            chatMessages={chatMessages}
            onChatMessagesChange={setChatMessages}
            chatDraft={chatDraft}
            onChatDraftChange={setChatDraft}
            onSendTranscriptToRouting={(text) => {
              setPendingRoutingGoal(text);
              setActiveTab('ai');
            }}
          />
        )}
        </Suspense>
      </main>

      <AddPoiModal
        open={addModalOpen}
        submitting={addingRecord}
        onClose={() => setAddModalOpen(false)}
        onSubmit={handleAddRecord}
      />
      <PopupModalManager records={records} />
      <FloatingVoiceRecorder
        voiceReports={voiceReports}
        loading={voiceLoading}
        error={voiceError}
        externalOpenRequest={voiceOpenRequest}
        onFocusVoiceOnMap={(report) => {
          setFocusVoiceTarget({
            id: report.id,
            lat: report.lat,
            lon: report.lon,
            nonce: Date.now(),
          });
          setActiveTab('workbench');
        }}
      />
      <QuickSideToolbox
        open={toolboxOpen}
        activeTab={activeTab}
        onToggle={() => setToolboxOpen((prev) => !prev)}
        onClose={() => setToolboxOpen(false)}
        onSelectTab={setActiveTab}
      />
      <BottomBar
        activeTab={activeTab}
        toolboxOpen={toolboxOpen}
        onSelectTab={setActiveTab}
        onToggleToolbox={() => setToolboxOpen((prev) => !prev)}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
      />
      <GlobalSearchModal
        open={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
        onSelectResult={handleSelectGlobalSearch}
        onNavigateGps={(item) => {
          setGlobalSearchOpen(false);
          if (item.lat != null && item.lon != null) {
            handleNavigateGps({
              id: item.id,
              label: item.title,
              city: item.city ?? 'هرمزگان',
              lat: item.lat,
              lon: item.lon,
            });
          } else {
            setActiveTab(item.tab);
          }
        }}
      />
    </div>
  );
}
