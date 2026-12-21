import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  createGeoRecordForUser,
  deleteGeoRecordForUser,
  getGeoRecordById,
  listEnrichmentLogsForUser,
  listGeoRecordsForUser,
  logEnrichmentForUser,
  resetUserRecordsToSeed,
  updateGeoRecordForUser,
} from './src/db/geoRecords.ts';
import {
  attachLiveVoiceWebSocket,
  formatGeminiApiError,
  queryGeoRagWithMapsGrounding,
  reverseGeocodeWithMapsGrounding,
  sendMultiTurnChat,
  synthesizeRouteNarrative,
  transcribeAudioBuffer,
} from './src/lib/gemini.ts';
import { INITIAL_HORMOZGAN_RECORDS } from './src/data/hormozganSeed.ts';
import { isUnnamedRecord, validateCoordinates } from './src/utils/geoRules.ts';
import { computeOptimalRoute, retrieveRelevantStops } from './src/utils/routingEngine.ts';
import type {
  ChatModelChoice,
  ComputedRoutePlan,
  GeoRecord,
  GeoStatus,
  GeoTable,
} from './src/types/geo.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_TABLES = new Set<GeoTable>(['pois', 'markets', 'schools']);
const VALID_CHAT_MODELS = new Set<ChatModelChoice>([
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
]);

async function resolveRoutingDataset(
  req: express.Request,
  fallbackRecords: unknown
): Promise<GeoRecord[]> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1];
    const decoded = await adminAuth.verifyIdToken(token);
    const dbUser = await getOrCreateUser(
      decoded.uid,
      decoded.email || `${decoded.uid}@firebase.local`
    );
    return await listGeoRecordsForUser(dbUser.id);
  }

  if (Array.isArray(fallbackRecords) && fallbackRecords.length > 0) {
    return (fallbackRecords as GeoRecord[]).slice(0, 100);
  }

  return INITIAL_HORMOZGAN_RECORDS.map((item, idx) => ({
    ...item,
    id: idx + 1,
  }));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/settings/config', (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'replace_with_a_Gemini_API_key'
    );
    const rawMapbox = (process.env.MAPBOX_ACCESS_TOKEN || process.env.VITE_MAPBOX_ACCESS_TOKEN || '').trim();
    const publicMapboxToken = rawMapbox.startsWith('pk.') ? rawMapbox : '';
    res.json({
      geminiConfigured: hasKey,
      mapboxConfigured: Boolean(publicMapboxToken),
      mapboxToken: publicMapboxToken,
      cloudHost: process.env.SQL_HOST ?? '127.0.0.1',
      dbName: process.env.SQL_DB_NAME ?? 'hormozgan_offline_rag.db',
      activeModels: ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'],
    });
  });

  app.post('/api/settings/key', (req, res) => {
    const { apiKey } = req.body ?? {};
    if (typeof apiKey !== 'string' || apiKey.trim().length < 8) {
      res.status(400).json({ error: 'Valid API key string is required.' });
      return;
    }
    process.env.GEMINI_API_KEY = apiKey.trim();
    res.json({ success: true, message: 'Gemini API key updated successfully in backend environment.' });
  });

  app.post('/api/local-knowledge/answer', async (req, res) => {
    const endpoint =
      process.env.LOCAL_KNOWLEDGE_API_URL ??
      'http://127.0.0.1:8000/api/knowledge/answer';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body ?? {}),
        signal: AbortSignal.timeout(20000),
      });
      const payload: unknown = await response.json();
      res.status(response.status).json(payload);
    } catch (error: unknown) {
      console.error('Local knowledge request failed:', error);
      res.status(503).json({
        error:
          'Local knowledge services are unavailable. Start the local stack on ports 8000 and 8001.',
      });
    }
  });

  // =========================================================================
  // Authenticated Cloud SQL Geospatial Endpoints (requireAuth enforced)
  // =========================================================================

  app.get('/api/pois', requireAuth, async (req: AuthRequest, res) => {
    try {
      const records = await listGeoRecordsForUser(req.dbUser!.id);
      res.json({ records, userEmail: req.dbUser!.email });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to fetch geospatial records';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/pois', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { tableName, name, address, description, lat, lon, city } = req.body ?? {};
      if (!VALID_TABLES.has(tableName)) {
        res.status(400).json({ error: 'Invalid tableName. Expected pois, markets, or schools.' });
        return;
      }

      const numLat = Number(lat);
      const numLon = Number(lon);
      const coordCheck = validateCoordinates(numLat, numLon);
      if (!coordCheck.valid) {
        res.status(400).json({ error: coordCheck.error });
        return;
      }

      const cleanName = typeof name === 'string' && name.trim().length > 0 ? name.trim() : 'بدون نام';
      const status: GeoStatus = isUnnamedRecord(cleanName) ? 'unnamed' : 'manual';

      const created = await createGeoRecordForUser(req.dbUser!.id, {
        tableName,
        name: cleanName,
        address: typeof address === 'string' ? address.trim() : '',
        description: typeof description === 'string' ? description.trim() : '',
        lat: numLat,
        lon: numLon,
        city: typeof city === 'string' && city.trim().length > 0 ? city.trim() : 'بندرعباس',
        status,
      });

      res.status(201).json({ record: created });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to create record';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/pois/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const recordId = Number(req.params.id);
      if (!Number.isInteger(recordId) || recordId <= 0) {
        res.status(400).json({ error: 'Invalid record ID.' });
        return;
      }

      const { name, address, description, city } = req.body ?? {};
      const cleanName = typeof name === 'string' ? name.trim() : undefined;
      const status: GeoStatus | undefined =
        cleanName !== undefined ? (isUnnamedRecord(cleanName) ? 'unnamed' : 'manual') : undefined;

      const updated = await updateGeoRecordForUser(req.dbUser!.id, recordId, {
        name: cleanName !== undefined ? cleanName || 'بدون نام' : undefined,
        address: typeof address === 'string' ? address.trim() : undefined,
        description: typeof description === 'string' ? description.trim() : undefined,
        city: typeof city === 'string' ? city.trim() : undefined,
        status,
      });

      if (!updated) {
        res.status(404).json({ error: 'Record not found.' });
        return;
      }

      res.json({ record: updated });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update record';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/pois/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const recordId = Number(req.params.id);
      if (!Number.isInteger(recordId) || recordId <= 0) {
        res.status(400).json({ error: 'Invalid record ID.' });
        return;
      }

      const deleted = await deleteGeoRecordForUser(req.dbUser!.id, recordId);
      if (!deleted) {
        res.status(404).json({ error: 'Record not found.' });
        return;
      }

      res.json({ deleted: true, id: recordId });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete record';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/pois/:id/enrich', requireAuth, async (req: AuthRequest, res) => {
    try {
      const recordId = Number(req.params.id);
      if (!Number.isInteger(recordId) || recordId <= 0) {
        res.status(400).json({ error: 'Invalid record ID.' });
        return;
      }

      const existing = await getGeoRecordById(req.dbUser!.id, recordId);
      if (!existing) {
        res.status(404).json({ error: 'Record not found.' });
        return;
      }

      const grounded = await reverseGeocodeWithMapsGrounding(
        existing.lat,
        existing.lon,
        existing.tableName
      );

      const updated = await updateGeoRecordForUser(req.dbUser!.id, recordId, {
        name: grounded.name,
        address: grounded.address,
        description: grounded.description,
        status: 'enriched',
        mapsUri: grounded.mapsUri,
      });

      const logEntry = await logEnrichmentForUser(req.dbUser!.id, {
        recordId,
        tableName: existing.tableName,
        previousName: existing.name,
        resolvedName: grounded.name,
        resolvedAddress: grounded.address,
        mapsUri: grounded.mapsUri,
        outcome: 'updated',
      });

      res.json({
        record: {
          ...updated,
          groundingSources: grounded.groundingSources,
        },
        log: logEntry,
        groundingSources: grounded.groundingSources,
      });
    } catch (error: unknown) {
      console.error('Enrichment failed:', error);
      const formatted = formatGeminiApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/pois/reset-demo', requireAuth, async (req: AuthRequest, res) => {
    try {
      const records = await resetUserRecordsToSeed(req.dbUser!.id);
      res.json({ records });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to reset dataset';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/enrichment-logs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const logs = await listEnrichmentLogsForUser(req.dbUser!.id);
      res.json({ logs });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load enrichment logs';
      res.status(500).json({ error: message });
    }
  });

  // =========================================================================
  // Native Database-Driven Intelligent Routing RAG Endpoint
  // =========================================================================

  app.post('/api/routing/plan', async (req, res) => {
    try {
      const {
        originLat,
        originLon,
        originLabel,
        tableFilter,
        cityFilter,
        queryText,
        maxStops,
        stopIds,
        model,
        previewRecords,
      } = req.body ?? {};

      const lat = Number(originLat ?? 27.1832);
      const lon = Number(originLon ?? 56.2666);
      const coordCheck = validateCoordinates(lat, lon);
      if (!coordCheck.valid) {
        res.status(400).json({ error: coordCheck.error });
        return;
      }

      let dataset: GeoRecord[];
      try {
        dataset = await resolveRoutingDataset(req, previewRecords);
      } catch (authErr) {
        res.status(401).json({
          error: authErr instanceof Error ? authErr.message : 'Unauthorized database access.',
        });
        return;
      }

      let chosenStops: GeoRecord[] = [];
      if (Array.isArray(stopIds) && stopIds.length > 0) {
        const idSet = new Set(stopIds.map((id) => Number(id)));
        chosenStops = dataset.filter((r) => idSet.has(r.id));
      } else {
        const safeTable =
          tableFilter === 'pois' || tableFilter === 'markets' || tableFilter === 'schools'
            ? tableFilter
            : 'all';
        chosenStops = retrieveRelevantStops(dataset, {
          originLat: lat,
          originLon: lon,
          tableFilter: safeTable,
          cityFilter: typeof cityFilter === 'string' ? cityFilter : '',
          queryText: typeof queryText === 'string' ? queryText : '',
          maxStops: Math.min(Math.max(Number(maxStops) || 4, 1), 8),
        });
      }

      const solved = computeOptimalRoute(lat, lon, chosenStops);
      const safeModel: ChatModelChoice = VALID_CHAT_MODELS.has(model)
        ? model
        : 'gemini-4-hydrogen';

      const plan: ComputedRoutePlan = {
        originLabel: typeof originLabel === 'string' && originLabel.trim() ? originLabel.trim() : 'Bandar Abbas',
        originLat: lat,
        originLon: lon,
        stops: solved.stops,
        totalDistanceKm: solved.totalDistanceKm,
        totalDurationMin: solved.totalDurationMin,
        polyline: solved.polyline,
        modelUsed: safeModel,
      };

      if (solved.stops.length > 0) {
        try {
          plan.narrative = await synthesizeRouteNarrative(
            plan,
            typeof queryText === 'string' ? queryText : '',
            safeModel
          );
        } catch (aiError: unknown) {
          const formatted = formatGeminiApiError(aiError);
          plan.narrativeNotice = formatted.message;
        }
      }

      res.json({ plan, retrievedCount: chosenStops.length });
    } catch (error: unknown) {
      console.error('Routing plan failed:', error);
      res.status(500).json({ error: 'Unable to compute route plan.' });
    }
  });

  // =========================================================================
  // Multi-Turn Gemini Chatbot & Audio Transcription Endpoints
  // =========================================================================

  app.post('/api/chat', async (req, res) => {
    try {
      const { model, history, message, dbContext } = req.body ?? {};
      if (typeof message !== 'string' || message.trim().length === 0) {
        res.status(400).json({ error: 'Chat message is required.' });
        return;
      }

      const safeModel: ChatModelChoice = VALID_CHAT_MODELS.has(model)
        ? model
        : 'gemini-4-hydrogen';

      const safeHistory = Array.isArray(history)
        ? history
            .filter(
              (h): h is { role: 'user' | 'model'; text: string } =>
                Boolean(h) &&
                (h.role === 'user' || h.role === 'model') &&
                typeof h.text === 'string' &&
                h.text.trim().length > 0
            )
            .slice(-16)
        : [];

      const reply = await sendMultiTurnChat({
        model: safeModel,
        history: safeHistory,
        message: message.trim(),
        dbContext: typeof dbContext === 'string' ? dbContext.slice(0, 4000) : '',
      });

      res.json({ reply, modelUsed: safeModel });
    } catch (error: unknown) {
      console.error('Chat request failed:', error);
      const formatted = formatGeminiApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/audio/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType } = req.body ?? {};
      if (typeof audioBase64 !== 'string' || audioBase64.length < 16) {
        res.status(400).json({ error: 'Audio payload is empty or missing.' });
        return;
      }

      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('audio/')
          ? mimeType.split(';')[0]
          : 'audio/webm';

      const transcript = await transcribeAudioBuffer(audioBase64, safeMime);
      res.json({ transcript });
    } catch (error: unknown) {
      console.error('Audio transcription failed:', error);
      const formatted = formatGeminiApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // =========================================================================
  // Stateless Gemini Maps Grounding Endpoints (no Cloud SQL access)
  // =========================================================================

  app.post('/api/grounding/reverse-geocode', async (req, res) => {
    try {
      const { lat, lon, tableName } = req.body ?? {};
      const numLat = Number(lat);
      const numLon = Number(lon);
      const coordCheck = validateCoordinates(numLat, numLon);
      if (!coordCheck.valid) {
        res.status(400).json({ error: coordCheck.error });
        return;
      }

      const safeTable: GeoTable = VALID_TABLES.has(tableName) ? tableName : 'pois';
      const grounded = await reverseGeocodeWithMapsGrounding(numLat, numLon, safeTable);
      res.json(grounded);
    } catch (error: unknown) {
      console.error('Stateless reverse geocode failed:', error);
      const formatted = formatGeminiApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/grounding/ask', async (req, res) => {
    try {
      const { query, lat, lon, contextSummary } = req.body ?? {};
      if (typeof query !== 'string' || query.trim().length === 0) {
        res.status(400).json({ error: 'Query text is required.' });
        return;
      }

      const numLat = Number(lat ?? 27.1832);
      const numLon = Number(lon ?? 56.2666);
      const coordCheck = validateCoordinates(numLat, numLon);
      if (!coordCheck.valid) {
        res.status(400).json({ error: coordCheck.error });
        return;
      }

      const result = await queryGeoRagWithMapsGrounding(
        query.trim(),
        numLat,
        numLon,
        typeof contextSummary === 'string' ? contextSummary.slice(0, 2000) : undefined
      );
      res.json(result);
    } catch (error: unknown) {
      console.error('Geo-RAG grounding query failed:', error);
      const formatted = formatGeminiApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // =========================================================================
  // Vite Middleware (Dev) or Static Assets (Production)
  // =========================================================================

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.get('/.well-known/assetlinks.json', (_req, res) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.sendFile(path.join(distPath, '.well-known', 'assetlinks.json'));
    });
    app.use(express.static(distPath, { dotfiles: 'allow' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  attachLiveVoiceWebSocket(httpServer);

  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }
  const host = process.env.HOST ?? '0.0.0.0';
  httpServer.listen(port, host, () => {
    console.log(`Hormozgan Geo Workbench listening on http://${host}:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
