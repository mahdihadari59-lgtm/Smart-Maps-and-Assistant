import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { requireAuth, requireVerifiedUser, type AuthRequest } from './src/middleware/auth.ts';
import { getLiveWeatherForCoord } from './src/lib/weatherService.ts';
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
  ALLOWED_LIVE_MODELS,
  ALLOWED_TRANSCRIBE_MODELS,
  ALLOWED_VOICE_LANGUAGES,
  VALID_VOICE_NAMES,
  attachLiveVoiceWebSocket,
  formatGeminiApiError,
  getVoiceRuntimeConfig,
  queryGeoRagWithMapsGrounding,
  reverseGeocodeWithMapsGrounding,
  sendMultiTurnChat,
  synthesizePersianSpeech,
  synthesizeRouteNarrative,
  transcribeAudioBuffer,
  translateBandariDialect,
  type DialectTranslationDirection,
  type PersianTtsStyle,
} from './src/lib/gemini.ts';
import {
  BANDARI_LEXICON_STATS,
  buildBandariJsonlDataset,
} from './src/data/bandariLexicon.ts';
import {
  getBandarAbbasDirectoryFromDb,
  getBandarAbbasTrafficFromDb,
  getBandarLengehTrafficFromDb,
  getBandariDbStats,
  getDialectLearningFromDb,
  getSqliteDiagnostics,
  retrieveBandariDbContext,
  searchBandariPhrasesDb,
  searchBandariVocabularyDb,
  syncAndOptimizeSqliteDb,
} from './src/db/bandariSqlite.ts';
import {
  getPostgresDiagnostics,
  optimizeAndSyncPostgres,
} from './src/db/dbMaintenance.ts';
import {
  resolveDriverShortcut,
  type DriverShortcutActionType,
} from './src/db/driverResources.ts';
import {
  ALLOWED_ELEVENLABS_MODELS,
  VOICE_ID_PATTERN,
  getElevenLabsConfig,
  listElevenLabsVoices,
  synthesizeWithElevenLabs,
} from './src/lib/elevenlabs.ts';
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

function createRateLimiter(options: { windowMs: number; max: number }) {
  const hits = new Map<string, number[]>();
  const { windowMs, max } = options;

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const prev = (hits.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (prev.length >= max) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    prev.push(now);
    hits.set(key, prev);
    // Keep map bounded in memory
    if (hits.size > 500) {
      for (const [k, list] of hits.entries()) {
        const fresh = list.filter((ts) => now - ts < windowMs);
        if (fresh.length === 0) hits.delete(k);
        else hits.set(k, fresh);
      }
    }
    next();
  };
}

function isAllowedLoopbackUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    return parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost' || parsed.hostname === '::1';
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers (intentionally omitting X-Frame-Options for AI Studio iframe preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), payment=(), usb=(), geolocation=(self), microphone=(self)'
    );
    next();
  });

  app.use(express.json({ limit: '12mb' }));

  const aiRateLimit = createRateLimiter({ windowMs: 60_000, max: 30 });
  const weatherRateLimit = createRateLimiter({ windowMs: 60_000, max: 60 });
  const dbMaintenanceRateLimit = createRateLimiter({ windowMs: 60_000, max: 10 });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/database/status', weatherRateLimit, async (_req, res) => {
    try {
      const sqlite = getSqliteDiagnostics();
      const postgres = await getPostgresDiagnostics();
      const lengeh = getBandarLengehTrafficFromDb();
      const abbasTraffic = getBandarAbbasTrafficFromDb();
      const abbasDir = getBandarAbbasDirectoryFromDb();
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        checkedAt: new Date().toISOString(),
        sqlite,
        postgres,
        bandarLengehSummary: lengeh.summary,
        bandarAbbasSummary: abbasTraffic.summary,
        bandarAbbasDirectorySummary: abbasDir.summary,
      });
    } catch {
      res.status(500).json({ error: 'خطا در خواندن وضعیت پایگاه‌های داده.' });
    }
  });

  app.post(
    '/api/database/sync-optimize',
    dbMaintenanceRateLimit,
    requireAuth,
    requireVerifiedUser,
    async (req: AuthRequest, res) => {
      try {
        const sqliteResult = syncAndOptimizeSqliteDb();
        const pgResult = await optimizeAndSyncPostgres(req.dbUser?.id);
        const lengeh = getBandarLengehTrafficFromDb();
        const abbasTraffic = getBandarAbbasTrafficFromDb();
        const abbasDir = getBandarAbbasDirectoryFromDb();
        res.json({
          ok: true,
          optimizedAt: sqliteResult.optimizedAt,
          sqlite: sqliteResult.diagnostics,
          postgres: pgResult.diagnostics,
          insertedBandarLengehPois: pgResult.insertedBandarLengehPois,
          insertedBandarAbbasPois: pgResult.insertedBandarAbbasPois,
          createdPostgresIndexes: pgResult.createdIndexes,
          bandarLengehSummary: lengeh.summary,
          bandarAbbasSummary: abbasTraffic.summary,
          bandarAbbasDirectorySummary: abbasDir.summary,
        });
      } catch {
        res.status(500).json({ error: 'خطا در همگام‌سازی و بهینه‌سازی پایگاه داده.' });
      }
    }
  );

  app.get('/api/traffic/bandar-lengeh', weatherRateLimit, (req, res) => {
    try {
      const payload = getBandarLengehTrafficFromDb();
      const rawZone = typeof req.query.zone === 'string' ? req.query.zone.trim().slice(0, 40) : '';
      const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';

      const corridors = payload.corridors.filter((c) => {
        if (rawZone && rawZone !== 'all' && c.zoneType !== rawZone) return false;
        if (rawQuery && !c.nameFa.includes(rawQuery) && !c.code.toLowerCase().includes(rawQuery.toLowerCase())) {
          return false;
        }
        return true;
      });

      res.setHeader('Cache-Control', 'public, max-age=120');
      res.json({
        ...payload,
        corridors,
      });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت لایحه و لایه ترافیکی بندرلنگه.' });
    }
  });

  app.get('/api/traffic/bandar-abbas', weatherRateLimit, (req, res) => {
    try {
      const payload = getBandarAbbasTrafficFromDb();
      const rawZone = typeof req.query.zone === 'string' ? req.query.zone.trim().slice(0, 40) : '';
      const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';

      const corridors = payload.corridors.filter((c) => {
        if (rawZone && rawZone !== 'all' && c.zoneType !== rawZone) return false;
        if (rawQuery && !c.nameFa.includes(rawQuery) && !c.code.toLowerCase().includes(rawQuery.toLowerCase())) {
          return false;
        }
        return true;
      });

      res.setHeader('Cache-Control', 'public, max-age=120');
      res.json({
        ...payload,
        corridors,
      });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت لایحه و لایه ترافیکی بندرعباس.' });
    }
  });

  app.get('/api/counties/bandar-abbas/directory', weatherRateLimit, (req, res) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category.trim().slice(0, 40) : 'all';
      const specialty = typeof req.query.specialty === 'string' ? req.query.specialty.trim().slice(0, 60) : 'all';
      const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';

      const payload = getBandarAbbasDirectoryFromDb({ category, specialty, q });
      res.setHeader('Cache-Control', 'public, max-age=120');
      res.json(payload);
    } catch {
      res.status(500).json({ error: 'خطا در دریافت دایرکتوری شهرستان بندرعباس.' });
    }
  });

  app.get('/api/weather/live', weatherRateLimit, async (req, res) => {
    const rawLat = req.query.lat !== undefined ? Number(req.query.lat) : 27.1832;
    const rawLon = req.query.lon !== undefined ? Number(req.query.lon) : 56.2666;
    const city = typeof req.query.city === 'string' ? req.query.city.slice(0, 60) : 'بندرعباس';

    const check = validateCoordinates(rawLat, rawLon);
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }

    try {
      const payload = await getLiveWeatherForCoord(rawLat, rawLon, city);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(payload);
    } catch {
      res.status(502).json({ error: 'Unable to retrieve weather telemetry.' });
    }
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
      voice: getVoiceRuntimeConfig(),
    });
  });

  app.get('/api/settings/voice', (_req, res) => {
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'replace_with_a_Gemini_API_key'
    );
    res.json({
      ...getVoiceRuntimeConfig(),
      geminiConfigured,
    });
  });

  app.post('/api/settings/voice', requireAuth, requireVerifiedUser, (req, res) => {
    const body = req.body ?? {};
    const {
      liveEnabled,
      liveModel,
      transcribeModel,
      defaultVoice,
      systemLanguage,
      timeoutMs,
      maxAudioMb,
    } = body as Record<string, unknown>;

    if (liveEnabled !== undefined) {
      if (typeof liveEnabled !== 'boolean') {
        res.status(400).json({ error: 'liveEnabled must be a boolean.' });
        return;
      }
      process.env.VOICE_LIVE_ENABLED = liveEnabled ? 'true' : 'false';
    }

    if (liveModel !== undefined) {
      if (typeof liveModel !== 'string' || !(ALLOWED_LIVE_MODELS as readonly string[]).includes(liveModel)) {
        res.status(400).json({ error: 'Unsupported GEMINI_LIVE_MODEL value.' });
        return;
      }
      process.env.GEMINI_LIVE_MODEL = liveModel;
    }

    if (transcribeModel !== undefined) {
      if (
        typeof transcribeModel !== 'string' ||
        !(ALLOWED_TRANSCRIBE_MODELS as readonly string[]).includes(transcribeModel)
      ) {
        res.status(400).json({ error: 'Unsupported GEMINI_TRANSCRIBE_MODEL value.' });
        return;
      }
      process.env.GEMINI_TRANSCRIBE_MODEL = transcribeModel;
    }

    if (defaultVoice !== undefined) {
      if (
        typeof defaultVoice !== 'string' ||
        !(VALID_VOICE_NAMES as readonly string[]).includes(defaultVoice)
      ) {
        res.status(400).json({ error: 'Unsupported VOICE_DEFAULT_NAME value.' });
        return;
      }
      process.env.VOICE_DEFAULT_NAME = defaultVoice;
    }

    if (systemLanguage !== undefined) {
      if (
        typeof systemLanguage !== 'string' ||
        !(ALLOWED_VOICE_LANGUAGES as readonly string[]).includes(systemLanguage)
      ) {
        res.status(400).json({ error: 'Unsupported VOICE_SYSTEM_LANGUAGE value.' });
        return;
      }
      process.env.VOICE_SYSTEM_LANGUAGE = systemLanguage;
    }

    if (timeoutMs !== undefined) {
      const parsedTimeout = Number(timeoutMs);
      if (!Number.isFinite(parsedTimeout) || parsedTimeout < 3000 || parsedTimeout > 60000) {
        res.status(400).json({ error: 'VOICE_AUDIO_TIMEOUT_MS must be between 3000 and 60000.' });
        return;
      }
      process.env.VOICE_AUDIO_TIMEOUT_MS = String(Math.round(parsedTimeout));
    }

    if (maxAudioMb !== undefined) {
      const parsedMb = Number(maxAudioMb);
      if (!Number.isFinite(parsedMb) || parsedMb < 1 || parsedMb > 25) {
        res.status(400).json({ error: 'VOICE_MAX_AUDIO_MB must be between 1 and 25.' });
        return;
      }
      process.env.VOICE_MAX_AUDIO_MB = String(Math.round(parsedMb));
    }

    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'replace_with_a_Gemini_API_key'
    );
    res.json({
      success: true,
      config: {
        ...getVoiceRuntimeConfig(),
        geminiConfigured,
      },
    });
  });

  app.post('/api/settings/key', (_req, res) => {
    res.status(403).json({
      error:
        'Runtime API key mutation is disabled for security. Configure GEMINI_API_KEY in server environment secrets.',
    });
  });

  // =========================================================================
  // ElevenLabs Neural Multilingual TTS Proxy (API key stays server-side only)
  // =========================================================================

  app.get('/api/settings/elevenlabs', (_req, res) => {
    res.json(getElevenLabsConfig());
  });

  app.post('/api/settings/elevenlabs', requireAuth, requireVerifiedUser, (req, res) => {
    const { voiceId, modelId, stability, similarityBoost, timeoutMs } =
      (req.body ?? {}) as Record<string, unknown>;

    if (voiceId !== undefined) {
      if (typeof voiceId !== 'string' || !VOICE_ID_PATTERN.test(voiceId.trim())) {
        res.status(400).json({ error: 'Invalid ELEVENLABS_VOICE_ID format (10-40 alphanumeric chars).' });
        return;
      }
      process.env.ELEVENLABS_VOICE_ID = voiceId.trim();
    }

    if (modelId !== undefined) {
      if (
        typeof modelId !== 'string' ||
        !(ALLOWED_ELEVENLABS_MODELS as readonly string[]).includes(modelId.trim())
      ) {
        res.status(400).json({ error: 'Unsupported ELEVENLABS_MODEL_ID value.' });
        return;
      }
      process.env.ELEVENLABS_MODEL_ID = modelId.trim();
    }

    if (stability !== undefined) {
      const n = Number(stability);
      if (!Number.isFinite(n) || n < 0 || n > 1) {
        res.status(400).json({ error: 'ELEVENLABS_STABILITY must be between 0 and 1.' });
        return;
      }
      process.env.ELEVENLABS_STABILITY = String(Number(n.toFixed(2)));
    }

    if (similarityBoost !== undefined) {
      const n = Number(similarityBoost);
      if (!Number.isFinite(n) || n < 0 || n > 1) {
        res.status(400).json({ error: 'ELEVENLABS_SIMILARITY_BOOST must be between 0 and 1.' });
        return;
      }
      process.env.ELEVENLABS_SIMILARITY_BOOST = String(Number(n.toFixed(2)));
    }

    if (timeoutMs !== undefined) {
      const n = Number(timeoutMs);
      if (!Number.isFinite(n) || n < 3000 || n > 45000) {
        res.status(400).json({ error: 'ELEVENLABS_TIMEOUT_MS must be between 3000 and 45000.' });
        return;
      }
      process.env.ELEVENLABS_TIMEOUT_MS = String(Math.round(n));
    }

    res.json({ success: true, config: getElevenLabsConfig() });
  });

  app.get('/api/elevenlabs/voices', async (_req, res) => {
    try {
      const voices = await listElevenLabsVoices();
      res.json({ voices });
    } catch (error: unknown) {
      const status = (error as { status?: number })?.status ?? 502;
      const message = error instanceof Error ? error.message : 'Unable to fetch ElevenLabs voices.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/tts/elevenlabs', aiRateLimit, async (req, res) => {
    try {
      const { text, voiceId, modelId, stability, similarityBoost } =
        (req.body ?? {}) as Record<string, unknown>;
      if (typeof text !== 'string' || text.trim().length === 0) {
        res.status(400).json({ error: 'Text is required for ElevenLabs synthesis.' });
        return;
      }

      const result = await synthesizeWithElevenLabs({
        text,
        voiceId: typeof voiceId === 'string' ? voiceId : undefined,
        modelId: typeof modelId === 'string' ? modelId : undefined,
        stability: stability !== undefined ? Number(stability) : undefined,
        similarityBoost: similarityBoost !== undefined ? Number(similarityBoost) : undefined,
      });

      res.setHeader('Content-Type', result.contentType);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-ElevenLabs-Voice', result.voiceId);
      res.setHeader('X-ElevenLabs-Model', result.modelId);
      res.send(result.audioBuffer);
    } catch (error: unknown) {
      const status = (error as { status?: number })?.status ?? 502;
      const message =
        error instanceof Error ? error.message : 'ElevenLabs speech synthesis failed.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/tts/persian', aiRateLimit, async (req, res) => {
    try {
      const { text, voice, style, language } = (req.body ?? {}) as Record<string, unknown>;
      if (typeof text !== 'string' || text.trim().length === 0) {
        res.status(400).json({ error: 'Text is required for Persian speech synthesis.' });
        return;
      }

      const validStyles = new Set<PersianTtsStyle>([
        'navigation',
        'instruction',
        'tour_guide',
        'dialect_guide',
      ]);
      const safeStyle: PersianTtsStyle =
        typeof style === 'string' && validStyles.has(style as PersianTtsStyle)
          ? (style as PersianTtsStyle)
          : 'instruction';

      const result = await synthesizePersianSpeech({
        text,
        voice: typeof voice === 'string' ? voice : undefined,
        style: safeStyle,
        language: typeof language === 'string' ? language : undefined,
      });

      res.setHeader('Content-Type', result.mimeType);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-TTS-Engine', result.model);
      res.setHeader('X-TTS-Voice', result.voice);
      res.send(result.audioBuffer);
    } catch (error: unknown) {
      const explicitStatus = (error as { status?: number })?.status;
      if (explicitStatus === 400) {
        res.status(400).json({
          error: error instanceof Error ? error.message : 'Invalid Persian TTS request.',
        });
        return;
      }
      const formatted = formatGeminiApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // =========================================================================
  // Bandar Abbas Dialect Lexicon, RAG Translation & Fine-Tuning JSONL Export
  // =========================================================================

  app.get('/api/dialect/stats', (_req, res) => {
    try {
      res.json(getBandariDbStats());
    } catch (error) {
      console.error('SQLite dialect stats error:', error);
      res.json(BANDARI_LEXICON_STATS);
    }
  });

  app.get('/api/dialect/learn', (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
      const category = typeof req.query.category === 'string' ? req.query.category.slice(0, 80) : '';
      const dialect = typeof req.query.dialect === 'string' ? req.query.dialect.slice(0, 80) : '';
      const rawLimit = Number(req.query.limit ?? 30);
      const limit = Number.isFinite(rawLimit) ? Math.max(6, Math.min(Math.round(rawLimit), 120)) : 30;
      const bundle = getDialectLearningFromDb({ query: q, category, dialect, limit });
      res.json(bundle);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load SQLite dialect learning resources';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/dialect/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
    const category = typeof req.query.category === 'string' ? req.query.category.slice(0, 80) : '';
    const dialect = typeof req.query.dialect === 'string' ? req.query.dialect.slice(0, 80) : '';
    const rawLimit = Number(req.query.limit ?? 60);
    const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(Math.round(rawLimit), 500)) : 60;

    const results = searchBandariVocabularyDb({ query: q, category, dialect, limit });
    const phrases = q.trim().length > 0 ? searchBandariPhrasesDb(q, 5) : [];
    const stats = getBandariDbStats();
    res.json({
      count: results.length,
      totalUnique: stats.uniqueEntriesCount,
      databaseEngine: stats.databaseEngine,
      results,
      phrases,
    });
  });

  app.post('/api/dialect/translate', aiRateLimit, async (req, res) => {
    const { text, direction } = (req.body ?? {}) as Record<string, unknown>;
    if (typeof text !== 'string' || text.trim().length === 0) {
      res.status(400).json({ error: 'Translation text is required.' });
      return;
    }
    if (text.length > 1000) {
      res.status(400).json({ error: 'Text exceeds the 1000-character limit.' });
      return;
    }

    const safeDirection: DialectTranslationDirection =
      direction === 'fa_to_bandari' ? 'fa_to_bandari' : 'bandari_to_fa';
    const cleanText = text.trim();
    const matchedEntries = retrieveBandariDbContext(cleanText, 12);
    const matchedPhrases = searchBandariPhrasesDb(cleanText, 2);

    const buildOfflineReply = (notice?: string) => {
      if (matchedEntries.length === 0 && matchedPhrases.length === 0) {
        return {
          mode: 'offline_lexicon' as const,
          direction: safeDirection,
          matchedEntries: [],
          translation:
            'این عبارت به‌صورت مستقیم در منابع دیتابیس گویش بندرعباسی یافت نشد. کلیدواژه ساده‌تری مثل یک واژه بومی یا جمله مسیریابی را امتحان کنید.',
          ...(notice ? { notice } : {}),
        };
      }

      const topLines = matchedEntries.slice(0, 5).map((entry) =>
        safeDirection === 'fa_to_bandari'
          ? `• ${entry.shortMeaning} ← ${entry.word} [${entry.pronunciation}] (${entry.dialect} | ${entry.category})`
          : `• ${entry.word} [${entry.pronunciation}] ← ${entry.shortMeaning} (${entry.dialect} | ${entry.category})${entry.description ? ` — ${entry.description}` : ''}`
      );
      if (matchedPhrases.length > 0) {
        topLines.push(
          ...matchedPhrases.map(
            (p) => `• عبارت کاربردی دیتابیس: «${p.phraseBandari}» ← ${p.phrasePersian}`
          )
        );
      }
      return {
        mode: 'offline_lexicon' as const,
        direction: safeDirection,
        matchedEntries,
        translation: topLines.join('\n'),
        ...(notice ? { notice } : {}),
      };
    };

    const hasGeminiKey = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'replace_with_a_Gemini_API_key'
    );
    if (!hasGeminiKey) {
      res.json(
        buildOfflineReply('حالت آفلاین دیتابیس گویش بندرعباسی (SQLite) فعال است.')
      );
      return;
    }

    try {
      const result = await translateBandariDialect({
        text: cleanText,
        direction: safeDirection,
      });
      res.json({
        mode: result.mode,
        modelUsed: result.modelUsed,
        direction: safeDirection,
        translation: result.translation || buildOfflineReply().translation,
        matchedEntries: result.matchedEntries.length > 0 ? result.matchedEntries : matchedEntries,
      });
    } catch (error: unknown) {
      const formatted = formatGeminiApiError(error);
      res.json(buildOfflineReply(`پاسخ مستقیم دیتابیس گویش بندرعباسی نمایش داده شد: ${formatted.message}`));
    }
  });

  app.get('/api/dialect/export/jsonl', (_req, res) => {
    const jsonl = buildBandariJsonlDataset();
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bandari-dialect-training.jsonl"');
    res.setHeader('Cache-Control', 'no-store');
    res.send(jsonl);
  });

  const VALID_SHORTCUT_ACTIONS = new Set<DriverShortcutActionType>([
    'nearest_fuel',
    'emergency',
    'marine_weather',
    'nearest_police',
    'traffic_status',
    'dialect_phrase',
    'navigate_target',
    'custom_speech',
  ]);

  app.post('/api/driver/shortcut-resolve', async (req, res) => {
    try {
      const {
        actionType,
        keyword,
        customResponse,
        targetQuery,
        lat,
        lon,
        city,
      } = (req.body ?? {}) as Record<string, unknown>;

      const safeAction: DriverShortcutActionType =
        typeof actionType === 'string' && VALID_SHORTCUT_ACTIONS.has(actionType as DriverShortcutActionType)
          ? (actionType as DriverShortcutActionType)
          : 'custom_speech';

      const safeKeyword =
        typeof keyword === 'string' && keyword.trim().length > 0
          ? keyword.trim().slice(0, 80)
          : 'میانبر صوتی';

      let userRecords: GeoRecord[] | undefined;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const token = authHeader.slice(7).trim();
          const decoded = await adminAuth.verifyIdToken(token);
          if (decoded.email_verified && decoded.email) {
            const dbUser = await getOrCreateUser(decoded.uid, decoded.email);
            userRecords = await listGeoRecordsForUser(dbUser.id);
          }
        } catch {
          // Proceed cleanly with province public datasets if token is invalid or unavailable
        }
      }

      const resolved = resolveDriverShortcut({
        actionType: safeAction,
        keyword: safeKeyword,
        customResponse: typeof customResponse === 'string' ? customResponse.slice(0, 320) : undefined,
        targetQuery: typeof targetQuery === 'string' ? targetQuery.slice(0, 120) : undefined,
        lat: typeof lat === 'number' && Number.isFinite(lat) ? lat : undefined,
        lon: typeof lon === 'number' && Number.isFinite(lon) ? lon : undefined,
        city: typeof city === 'string' ? city.slice(0, 60) : undefined,
        userRecords,
      });

      res.json(resolved);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to resolve driver voice shortcut';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/local-knowledge/answer', aiRateLimit, async (req, res) => {
    const endpoint =
      process.env.LOCAL_KNOWLEDGE_API_URL ??
      'http://127.0.0.1:8000/api/knowledge/answer';
    if (!isAllowedLoopbackUrl(endpoint)) {
      res.status(400).json({ error: 'LOCAL_KNOWLEDGE_API_URL must target a loopback host.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const sanitizedPayload = {
      question: typeof body.question === 'string' ? body.question.trim().slice(0, 1000) : '',
      query: typeof body.query === 'string' ? body.query.trim().slice(0, 1000) : '',
      context: typeof body.context === 'string' ? body.context.slice(0, 2000) : undefined,
      limit:
        typeof body.limit === 'number' && Number.isFinite(body.limit)
          ? Math.max(1, Math.min(Math.round(body.limit), 20))
          : 5,
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedPayload),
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

      const cleanName =
        typeof name === 'string' && name.trim().length > 0
          ? name.trim().slice(0, 120)
          : 'بدون نام';
      const status: GeoStatus = isUnnamedRecord(cleanName) ? 'unnamed' : 'manual';

      const created = await createGeoRecordForUser(req.dbUser!.id, {
        tableName,
        name: cleanName,
        address: typeof address === 'string' ? address.trim().slice(0, 240) : '',
        description: typeof description === 'string' ? description.trim().slice(0, 500) : '',
        lat: numLat,
        lon: numLon,
        city:
          typeof city === 'string' && city.trim().length > 0
            ? city.trim().slice(0, 60)
            : 'بندرعباس',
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
      const cleanName = typeof name === 'string' ? name.trim().slice(0, 120) : undefined;
      const status: GeoStatus | undefined =
        cleanName !== undefined ? (isUnnamedRecord(cleanName) ? 'unnamed' : 'manual') : undefined;

      const updated = await updateGeoRecordForUser(req.dbUser!.id, recordId, {
        name: cleanName !== undefined ? cleanName || 'بدون نام' : undefined,
        address: typeof address === 'string' ? address.trim().slice(0, 240) : undefined,
        description: typeof description === 'string' ? description.trim().slice(0, 500) : undefined,
        city: typeof city === 'string' ? city.trim().slice(0, 60) : undefined,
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

  app.post('/api/routing/plan', aiRateLimit, async (req, res) => {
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

  app.post('/api/chat', aiRateLimit, async (req, res) => {
    try {
      const { model, history, message, dbContext } = req.body ?? {};
      if (typeof message !== 'string' || message.trim().length === 0) {
        res.status(400).json({ error: 'Chat message is required.' });
        return;
      }
      if (message.length > 2000) {
        res.status(400).json({ error: 'Chat message exceeds 2000 characters.' });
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

  app.post('/api/audio/transcribe', aiRateLimit, async (req, res) => {
    try {
      const { audioBase64, mimeType } = req.body ?? {};
      if (typeof audioBase64 !== 'string' || audioBase64.length < 16) {
        res.status(400).json({ error: 'Audio payload is empty or missing.' });
        return;
      }

      const voiceCfg = getVoiceRuntimeConfig();
      const approxBytes = Math.ceil((audioBase64.length * 3) / 4);
      if (approxBytes > voiceCfg.maxAudioMb * 1024 * 1024) {
        res.status(413).json({
          error: `Audio payload exceeds the configured ${voiceCfg.maxAudioMb} MB limit.`,
        });
        return;
      }

      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('audio/')
          ? mimeType.split(';')[0]
          : 'audio/webm';

      const transcript = await transcribeAudioBuffer(audioBase64, safeMime);
      res.json({ transcript, modelUsed: voiceCfg.transcribeModel });
    } catch (error: unknown) {
      console.error('Audio transcription failed:', error);
      const formatted = formatGeminiApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // =========================================================================
  // Stateless Gemini Maps Grounding Endpoints (no Cloud SQL access)
  // =========================================================================

  app.post('/api/grounding/reverse-geocode', aiRateLimit, async (req, res) => {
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

  app.post('/api/grounding/ask', aiRateLimit, async (req, res) => {
    try {
      const { query, lat, lon, contextSummary } = req.body ?? {};
      if (typeof query !== 'string' || query.trim().length === 0) {
        res.status(400).json({ error: 'Query text is required.' });
        return;
      }
      if (query.length > 500) {
        res.status(400).json({ error: 'Query exceeds 500 characters.' });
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
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in preview middlewareMode */'
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;'
          )
          .replace(
            'else throw new SendBeforeConnectError("invoke was called before connect");',
            'else return undefined;'
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.get('/.well-known/assetlinks.json', (_req, res) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.sendFile(path.join(distPath, '.well-known', 'assetlinks.json'));
    });
    app.use(express.static(distPath, { dotfiles: 'ignore' }));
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
