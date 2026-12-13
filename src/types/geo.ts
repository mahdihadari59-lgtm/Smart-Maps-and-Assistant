export type GeoTable = 'pois' | 'markets' | 'schools';
export type GeoStatus = 'unnamed' | 'enriched' | 'manual';

export interface GroundingSource {
  title: string;
  uri: string;
  snippet?: string;
}

export interface GeoRecord {
  id: number;
  sourceId: string;
  tableName: GeoTable;
  name: string;
  address: string;
  description: string;
  lat: number;
  lon: number;
  city: string;
  status: GeoStatus;
  mapsUri: string;
  groundingSources?: GroundingSource[];
  updatedAt?: string;
}

export interface EnrichmentLogEntry {
  id: number;
  recordId: number;
  tableName: GeoTable;
  previousName: string;
  resolvedName: string;
  resolvedAddress: string;
  mapsUri: string;
  outcome: 'updated' | 'skipped' | 'error';
  createdAt: string;
}

export interface GroundedReverseGeocodeResult {
  name: string;
  address: string;
  description: string;
  mapsUri: string;
  groundingSources: GroundingSource[];
  rawText: string;
}

export interface GeoRagResponse {
  answer: string;
  groundingSources: GroundingSource[];
  anchorLat: number | null;
  anchorLon: number | null;
  mode?: 'offline' | 'online';
  answerType?: 'extractive' | 'generated';
  retrievedCount?: number;
  evidence?: Array<{
    id: string;
    title: string;
    content: string;
    category: string;
    city: string;
    source: string;
    score: number;
    lat: number | null;
    lon: number | null;
    sourceId?: string;
    tableName?: string;
    address?: string;
  }>;
}

export interface RouteStop {
  order: number;
  record: GeoRecord;
  legDistanceKm: number;
  legDurationMin: number;
  cumulativeDistanceKm: number;
}

export interface ComputedRoutePlan {
  originLabel: string;
  originLat: number;
  originLon: number;
  stops: RouteStop[];
  totalDistanceKm: number;
  totalDurationMin: number;
  polyline: Array<[number, number]>;
  narrative?: string;
  narrativeNotice?: string;
  modelUsed?: string;
}

export type ChatModelChoice = 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  modelUsed?: ChatModelChoice;
  createdAt: string;
}
