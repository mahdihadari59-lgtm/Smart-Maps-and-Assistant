import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  type LiveServerMessage,
} from '@google/genai';
import type { Server as HttpServer } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { parseGroundedReverseGeocode } from '../utils/geoRules.ts';
import type {
  ChatModelChoice,
  ComputedRoutePlan,
  GeoRagResponse,
  GeoTable,
  GroundedReverseGeocodeResult,
  GroundingSource,
} from '../types/geo.ts';
import {
  BANDARI_LEXICON_STATS,
  formatBandariRagPromptBlock,
  retrieveBandariContext,
  type BandariLexiconEntry,
} from '../data/bandariLexicon.ts';

export function formatGeminiApiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  let parsedCode: number | undefined;
  let parsedStatus = '';
  let parsedMsg = '';

  if (raw.trim().startsWith('{')) {
    try {
      const obj = JSON.parse(raw) as {
        error?: { code?: number; status?: string; message?: string };
      };
      parsedCode = obj.error?.code;
      parsedStatus = obj.error?.status || '';
      parsedMsg = obj.error?.message || '';
    } catch {
      // Ignore malformed JSON
    }
  }

  const combined = `${raw} ${parsedStatus} ${parsedMsg}`;

  if (parsedCode === 429 || combined.includes('429') || combined.includes('RESOURCE_EXHAUSTED') || combined.includes('quota')) {
    return {
      status: 429,
      message:
        'Gemini API quota reached (429 RESOURCE_EXHAUSTED). Select a billing-enabled API key in Settings > Secrets, or rely on the native database route metrics.',
    };
  }
  if (parsedCode === 403 || combined.includes('403') || combined.includes('PERMISSION_DENIED') || combined.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'Gemini API key is missing or unauthorized. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (parsedCode === 404 || combined.includes('404') || combined.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: parsedMsg || 'Requested Gemini model or endpoint was not found.',
    };
  }
  if (
    parsedCode === 503 ||
    parsedCode === 504 ||
    combined.includes('503') ||
    combined.includes('UNAVAILABLE') ||
    combined.includes('timeout') ||
    combined.includes('AbortError') ||
    combined.includes('timed out')
  ) {
    return {
      status: 504,
      message:
        'AI response is temporarily unavailable or timed out. Native database route and filtering features remain active.',
    };
  }
  return {
    status: parsedCode && parsedCode >= 400 && parsedCode < 600 ? parsedCode : 500,
    message: parsedMsg || (raw && !raw.startsWith('{') ? raw : 'Gemini request failed. Please try again.'),
  };
}

function getGeminiClient(timeoutMs = 10000): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment variables.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: timeoutMs,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Dedicated module-scope v1beta client for TTS & speech models (SDK >= 3.0.0 defaults to v1).
let cachedAudioAi: GoogleGenAI | null = null;
let cachedAudioAiKey: string | null = null;

function getAudioAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment variables.');
  }
  if (!cachedAudioAi || cachedAudioAiKey !== apiKey) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        timeout: 20000,
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedAudioAiKey = apiKey;
  }
  return cachedAudioAi;
}

interface RawGroundingChunk {
  maps?: {
    uri?: string;
    title?: string;
    placeAnswerSources?: {
      reviewSnippets?: Array<{
        content?: string;
        authorAttribution?: { displayName?: string };
      }>;
    };
  };
}

function extractMapsGroundingSources(chunks: unknown): GroundingSource[] {
  if (!Array.isArray(chunks)) return [];
  const sources: GroundingSource[] = [];
  const seen = new Set<string>();

  for (const raw of chunks as RawGroundingChunk[]) {
    if (!raw?.maps?.uri) continue;
    const uri = raw.maps.uri;
    if (seen.has(uri)) continue;
    seen.add(uri);

    const firstSnippet = raw.maps.placeAnswerSources?.reviewSnippets?.[0]?.content;
    sources.push({
      title: raw.maps.title || 'Google Maps Location',
      uri,
      snippet: firstSnippet,
    });
  }
  return sources;
}

export async function reverseGeocodeWithMapsGrounding(
  lat: number,
  lon: number,
  tableName: GeoTable
): Promise<GroundedReverseGeocodeResult> {
  const ai = getGeminiClient();

  const categoryLabelFa =
    tableName === 'markets'
      ? 'بازار یا مرکز تجاری (Market)'
      : tableName === 'schools'
        ? 'مدرسه یا مرکز آموزشی (School)'
        : 'نقطه مورد علاقه شهری یا جاذبه (POI)';

  const prompt = [
    `Identify the nearest real-world place in Hormozgan Province, Iran for coordinates (${lat.toFixed(6)}, ${lon.toFixed(6)}) matching category: ${categoryLabelFa}.`,
    'Reply strictly in Persian using these three labeled lines without extra preamble:',
    'نام مکان: <official Persian place name>',
    'آدرس: <formatted Persian address in Hormozgan>',
    'توضیحات: <brief 1-sentence factual Persian description>',
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      tools: [{ googleMaps: {} }],
      toolConfig: {
        retrievalConfig: {
          latLng: {
            latitude: lat,
            longitude: lon,
          },
        },
      },
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.LOW,
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  const groundingSources = extractMapsGroundingSources(chunks);
  const parsed = parseGroundedReverseGeocode(rawText, groundingSources[0]?.title);

  return {
    name: parsed.name,
    address: parsed.address,
    description: parsed.description,
    mapsUri: groundingSources[0]?.uri || '',
    groundingSources,
    rawText,
  };
}

export async function queryGeoRagWithMapsGrounding(
  query: string,
  lat: number,
  lon: number,
  contextSummary?: string
): Promise<GeoRagResponse> {
  const ai = getGeminiClient();

  const systemInstruction = [
    'You are the Hormozgan Digital Platform (HDP) Geospatial RAG Assistant.',
    'Answer user questions about places, markets, schools, ports, landmarks, and routes in Hormozgan Province using verified Google Maps grounding data.',
    'Respond clearly in the same language as the user query (Persian or English), using clean Markdown headings and bullet lists.',
    contextSummary ? `Local dataset summary:\n${contextSummary}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: query,
    config: {
      systemInstruction,
      tools: [{ googleMaps: {} }],
      toolConfig: {
        retrievalConfig: {
          latLng: {
            latitude: lat,
            longitude: lon,
          },
        },
      },
    },
  });

  const answer = (response.text ?? 'No grounded response available for this coordinate.').trim();
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  const groundingSources = extractMapsGroundingSources(chunks);

  return {
    answer,
    groundingSources,
    anchorLat: lat,
    anchorLon: lon,
  };
}

export async function synthesizeRouteNarrative(
  plan: ComputedRoutePlan,
  userGoal: string,
  model: ChatModelChoice = 'gemini-4-hydrogen'
): Promise<string> {
  const ai = getGeminiClient(6000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  const stopsSummary = plan.stops
    .map(
      (s) =>
        `${s.order}. [${s.record.sourceId}] ${s.record.name} (${s.record.tableName}, ${s.record.city}) — ${s.legDistanceKm} km / ~${s.legDurationMin} min — (${s.record.lat.toFixed(4)}, ${s.record.lon.toFixed(4)})${s.record.address ? ` — ${s.record.address}` : ''}`
    )
    .join('\n');

  const prompt = [
    `Origin: ${plan.originLabel} (${plan.originLat.toFixed(4)}, ${plan.originLon.toFixed(4)})`,
    `Total distance: ${plan.totalDistanceKm} km | Estimated travel time: ${plan.totalDurationMin} min`,
    `User routing goal: ${userGoal || 'Optimal multi-stop tour across retrieved Hormozgan database records'}`,
    '',
    'Database-verified ordered stops:',
    stopsSummary,
    '',
    'Provide a concise, practical leg-by-leg route guide grounded strictly in the stops and distances above. Match the language of the user goal (Persian or English).',
  ].join('\n');

  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          abortSignal: controller.signal,
          systemInstruction:
            'You are the HDP Native Routing RAG Specialist for Hormozgan Province. Only reference the retrieved database stops, coordinates, and distances provided in the prompt.',
        },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini narrative request timed out')), 6200)
      ),
    ]);

    return (response.text ?? '').trim();
  } finally {
    clearTimeout(timer);
  }
}

export async function sendMultiTurnChat(params: {
  model: ChatModelChoice;
  history: Array<{ role: 'user' | 'model'; text: string }>;
  message: string;
  dbContext: string;
}): Promise<string> {
  const ai = getGeminiClient(12000);
  const dialectMatches = retrieveBandariContext(params.message, 10);
  const dialectBlock = formatBandariRagPromptBlock(dialectMatches);

  const systemInstruction = [
    'You are the Hormozgan Geo Assistant & Bandar Abbas Dialect Specialist (HDP RAG & Intelligent Routing Co-Pilot).',
    'Help users explore, filter, enrich, and plan multi-stop routes across Hormozgan Province POIs, traditional markets, and schools, and answer questions about authentic Bandari dialect vocabulary.',
    'Ground all place recommendations and route distances in the active database context below. Respond clearly in Persian or English matching the user.',
    `Verified Bandari lexicon loaded: ${BANDARI_LEXICON_STATS.uniqueEntriesCount} unique entries (${BANDARI_LEXICON_STATS.categoriesCount} categories, dialects: بندر / پارسیان / قشم) extracted from ${BANDARI_LEXICON_STATS.sourceFile} (strictly a vocabulary dictionary; never fabricate proverbs, poems, singers, or writers not present in the source).`,
    dialectBlock
      ? `\nRelevant Verified Bandari Lexicon Entries:\n${dialectBlock}`
      : '',
    '',
    'Active Database & Route Context:',
    params.dbContext,
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  const formattedHistory = params.history.map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }],
  }));

  const chat = ai.chats.create({
    model: params.model,
    history: formattedHistory,
    config: {
      systemInstruction,
    },
  });

  const response = await Promise.race([
    chat.sendMessage({ message: params.message }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Gemini chat request timed out')), 12200)
    ),
  ]);
  return (response.text ?? '').trim();
}

export type DialectTranslationDirection = 'bandari_to_fa' | 'fa_to_bandari';

export interface DialectTranslationResult {
  translation: string;
  matchedEntries: BandariLexiconEntry[];
  mode: 'gemini';
  modelUsed: string;
}

export async function translateBandariDialect(params: {
  text: string;
  direction: DialectTranslationDirection;
}): Promise<DialectTranslationResult> {
  const matchedEntries = retrieveBandariContext(params.text, 12);
  const lexiconBlock = formatBandariRagPromptBlock(matchedEntries);
  const ai = getGeminiClient(12000);

  const directionDesc =
    params.direction === 'fa_to_bandari'
      ? 'از فارسی معیار به گویش اصیل بندرعباس (بندری)'
      : 'از گویش اصیل بندرعباس / هرمزگان (بندری، پارسیان یا قشم) به فارسی معیار';

  const systemInstruction = [
    'تو مترجم و متخصص زبان و گویش بندرعباس و استان هرمزگان در سامانه HDP هستی.',
    `وظیفه: متن کاربر را ${directionDesc} ترجمه یا معنا کن.`,
    'منبع مستند فعلی: واژه‌نامه بومی «سیرگپ.pdf» شامل ۴۱۱ واژه یکتای اصیل در ۲۹ دسته (بدون ضرب‌المثل، شعر، خواننده یا نویسنده).',
    'اگر واژه‌هایی از واژه‌نامه در زیر آمده‌اند، دقیقاً بر اساس آن‌ها ترجمه کن و تلفظ لاتین آن‌ها را نیز در صورت نیاز ذکر کن. هیچ واژه، ضرب‌المثل یا شعری را جعل نکن.',
    'پاسخ را کوتاه، دقیق، خوانا و به زبان فارسی بنویس.',
    lexiconBlock ? `\nمدخل‌های مرتبط از واژه‌نامه مستند سیرگپ:\n${lexiconBlock}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await Promise.race([
    ai.interactions.create({
      model: 'gemini-helium',
      input: params.text,
      system_instruction: systemInstruction,
      store: false,
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Dialect translation request timed out')), 12200)
    ),
  ]);

  return {
    translation: (interaction.output_text ?? '').trim(),
    matchedEntries,
    mode: 'gemini',
    modelUsed: 'gemini-helium',
  };
}

export const VALID_VOICE_NAMES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'] as const;
export type ValidVoiceName = (typeof VALID_VOICE_NAMES)[number];
const VALID_VOICES = new Set<string>(VALID_VOICE_NAMES);

export const ALLOWED_LIVE_MODELS = ['gemini-3.8-live', 'gemini-3.5-live'] as const;
export const ALLOWED_TRANSCRIBE_MODELS = [
  'gemini-3.5-transcribe',
  'gemini-3.1-flash-lite',
] as const;
export const ALLOWED_VOICE_LANGUAGES = ['fa-IR', 'en-US', 'ar-SA', 'de-DE', 'fr-FR'] as const;

export interface VoiceRuntimeConfig {
  liveEnabled: boolean;
  liveModel: string;
  transcribeModel: string;
  defaultVoice: ValidVoiceName;
  systemLanguage: string;
  timeoutMs: number;
  maxAudioMb: number;
  wsPath: string;
  allowedVoices: readonly ValidVoiceName[];
  allowedLiveModels: readonly string[];
  allowedTranscribeModels: readonly string[];
  allowedLanguages: readonly string[];
}

function clampInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function getVoiceRuntimeConfig(): VoiceRuntimeConfig {
  const rawEnabled = (process.env.VOICE_LIVE_ENABLED ?? 'true').trim().toLowerCase();
  const liveEnabled = rawEnabled !== 'false' && rawEnabled !== '0' && rawEnabled !== 'no';

  const rawLiveModel = (process.env.GEMINI_LIVE_MODEL ?? 'gemini-3.8-live').trim();
  const liveModel = (ALLOWED_LIVE_MODELS as readonly string[]).includes(rawLiveModel)
    ? rawLiveModel
    : 'gemini-3.8-live';

  const rawTranscribeModel = (process.env.GEMINI_TRANSCRIBE_MODEL ?? 'gemini-3.5-transcribe').trim();
  const transcribeModel = (ALLOWED_TRANSCRIBE_MODELS as readonly string[]).includes(rawTranscribeModel)
    ? rawTranscribeModel
    : 'gemini-3.5-transcribe';

  const rawVoice = (process.env.VOICE_DEFAULT_NAME ?? 'Zephyr').trim();
  const defaultVoice: ValidVoiceName = VALID_VOICES.has(rawVoice)
    ? (rawVoice as ValidVoiceName)
    : 'Zephyr';

  const rawLang = (process.env.VOICE_SYSTEM_LANGUAGE ?? 'fa-IR').trim();
  const systemLanguage = (ALLOWED_VOICE_LANGUAGES as readonly string[]).includes(rawLang)
    ? rawLang
    : 'fa-IR';

  const timeoutMs = clampInt(process.env.VOICE_AUDIO_TIMEOUT_MS, 12000, 3000, 60000);
  const maxAudioMb = clampInt(process.env.VOICE_MAX_AUDIO_MB, 10, 1, 25);

  const rawWsPath = (process.env.VOICE_LIVE_WS_PATH ?? '/api/live-ws').trim();
  const wsPath = rawWsPath.startsWith('/api/') && /^\/api\/[a-zA-Z0-9/_-]+$/.test(rawWsPath)
    ? rawWsPath
    : '/api/live-ws';

  return {
    liveEnabled,
    liveModel,
    transcribeModel,
    defaultVoice,
    systemLanguage,
    timeoutMs,
    maxAudioMb,
    wsPath,
    allowedVoices: VALID_VOICE_NAMES,
    allowedLiveModels: ALLOWED_LIVE_MODELS,
    allowedTranscribeModels: ALLOWED_TRANSCRIBE_MODELS,
    allowedLanguages: ALLOWED_VOICE_LANGUAGES,
  };
}

export async function transcribeAudioBuffer(
  base64Audio: string,
  mimeType: string
): Promise<string> {
  const voiceCfg = getVoiceRuntimeConfig();
  const ai = getGeminiClient(voiceCfg.timeoutMs);

  const response = await Promise.race([
    ai.models.generateContent({
      model: voiceCfg.transcribeModel,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Audio,
            },
          },
          {
            text: `Transcribe this audio accurately in its spoken language (preferred language: ${voiceCfg.systemLanguage}; Persian or English supported). Output only the transcription text.`,
          },
        ],
      },
    }),
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error('Audio transcription request timed out')),
        voiceCfg.timeoutMs + 200
      )
    ),
  ]);

  return (response.text ?? '').trim();
}

export type PersianTtsStyle = 'navigation' | 'instruction' | 'tour_guide' | 'dialect_guide';

const PERSIAN_TTS_STYLE_PROMPTS: Record<PersianTtsStyle, string> = {
  navigation:
    'Warm, calm, ultra-clear native Iranian Persian navigation guide. Read directions smoothly with natural conversational rhythm, crisp pronunciation of Hormozgan city and street names, short natural pauses at commas, and reassuring even pacing. Never sound robotic or rushed.',
  instruction:
    'Fluent, articulate, natural native Iranian Persian voice assistant. Speak with smooth connected phrasing, gentle intonation, clear diction on every syllable, and brief natural breathing pauses between clauses and sentences. Avoid clipped or monotone delivery.',
  tour_guide:
    'Expressive, engaging, culturally knowledgeable Iranian Persian documentary narrator and tour guide. Read with warmth, fluid melody, graceful pacing, and authentic pronunciation of Persian Gulf, Qeshm, Hormuz, and Bandar Abbas heritage names.',
  dialect_guide:
    'Warm, hospitable, expressive Iranian Persian storyteller and cultural guide from Bandar Abbas and the Persian Gulf coast. Speak with natural coastal warmth and lively melody, pronouncing local Bandari and Hormozgan dialect words distinctly and naturally so travelers feel welcomed by a friendly local guide.',
};

export const MAX_PERSIAN_TTS_CHARS = 1800;

export async function synthesizePersianSpeech(params: {
  text: string;
  voice?: string;
  style?: PersianTtsStyle;
  language?: string;
}): Promise<{ audioBuffer: Buffer; mimeType: string; voice: ValidVoiceName; model: string }> {
  const voiceCfg = getVoiceRuntimeConfig();
  const cleanText = params.text.trim();
  if (!cleanText || cleanText.length > MAX_PERSIAN_TTS_CHARS) {
    throw Object.assign(
      new Error(`Text must be between 1 and ${MAX_PERSIAN_TTS_CHARS} characters.`),
      { status: 400 }
    );
  }

  const requestedVoice = (params.voice ?? voiceCfg.defaultVoice).trim();
  const voice: ValidVoiceName = VALID_VOICES.has(requestedVoice)
    ? (requestedVoice as ValidVoiceName)
    : voiceCfg.defaultVoice;

  const requestedLang = (params.language ?? voiceCfg.systemLanguage).trim();
  const language = (ALLOWED_VOICE_LANGUAGES as readonly string[]).includes(requestedLang)
    ? requestedLang
    : 'fa-IR';

  const styleKey: PersianTtsStyle =
    params.style && params.style in PERSIAN_TTS_STYLE_PROMPTS ? params.style : 'instruction';
  const stylePrompt = language.startsWith('fa')
    ? PERSIAN_TTS_STYLE_PROMPTS[styleKey]
    : 'Clear, warm, natural, well-paced spoken narrator with smooth phrasing and natural pauses.';

  const audioAi = getAudioAiClient();
  const interaction = await Promise.race([
    audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style: stylePrompt,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language,
            voice,
          },
        ],
      },
      store: false,
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Persian TTS synthesis timed out')), 18000)
    ),
  ]);

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('Gemini TTS returned no audio payload.');
  }

  return {
    audioBuffer: Buffer.from(audio.data, 'base64'),
    mimeType: audio.mime_type || 'audio/wav',
    voice,
    model: 'gemini-3.8-flash-lite-tts',
  };
}

export function attachLiveVoiceWebSocket(httpServer: HttpServer) {
  const startupCfg = getVoiceRuntimeConfig();
  const wss = new WebSocketServer({
    server: httpServer,
    path: startupCfg.wsPath,
    maxPayload: 2 * 1024 * 1024,
  });

  wss.on('connection', async (clientWs: WebSocket, req) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let closed = false;

    const sendJson = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      const voiceCfg = getVoiceRuntimeConfig();
      if (!voiceCfg.liveEnabled) {
        sendJson({ error: 'Live voice assistant is currently disabled by environment settings.' });
        clientWs.close();
        return;
      }

      const url = new URL(req.url || voiceCfg.wsPath, 'http://localhost');
      const voiceParam = url.searchParams.get('voice') || voiceCfg.defaultVoice;
      const voiceName = VALID_VOICES.has(voiceParam) ? voiceParam : voiceCfg.defaultVoice;
      const contextParam = url.searchParams.get('context') || '';

      const voiceDialectMatches = contextParam
        ? retrieveBandariContext(contextParam, 6)
        : [];
      const voiceDialectBlock = formatBandariRagPromptBlock(voiceDialectMatches);

      const ai = getGeminiClient(voiceCfg.timeoutMs);
      liveSession = await ai.live.connect({
        model: voiceCfg.liveModel,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName } },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: [
            'You are the Hormozgan Geo Live Voice Assistant & Bandar Abbas Dialect Guide.',
            `Preferred default locale: ${voiceCfg.systemLanguage}.`,
            'When speaking Persian, use smooth, natural, idiomatic spoken Iranian Persian (فارسی روان و صمیمی) with calm pacing, clear articulation, and natural short pauses between phrases.',
            'Pronounce numbers, distances, and units naturally in Persian (for example say «کیلومتر بر ساعت» instead of «km/h» and «جی‌پی‌اس» instead of «GPS»). Never read Markdown symbols, emojis, bullet points, or raw coordinates aloud.',
            'Pronounce Hormozgan place names and Bandari dialect terms accurately and gently. Keep spoken instructions concise, helpful, and easy to follow while driving or exploring.',
            `Grounded Bandari lexicon available: ${BANDARI_LEXICON_STATS.uniqueEntriesCount} unique entries from ${BANDARI_LEXICON_STATS.sourceFile} (vocabulary only; do not invent proverbs or poems).`,
            voiceDialectBlock ? `Relevant Bandari terms:\n${voiceDialectBlock}` : '',
            contextParam ? `Current dataset summary: ${contextParam.slice(0, 800)}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
        },
        callbacks: {
          onopen: () => {
            sendJson({ status: 'connected', voice: voiceName });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              sendJson({ inputTranscript: content.inputTranscription.text });
            }
            if (content?.outputTranscription?.text) {
              sendJson({ outputTranscript: content.outputTranscription.text });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendJson({ audio: part.inlineData.data });
              }
            }
            if (content?.interrupted) {
              sendJson({ interrupted: true });
            }
            if (content?.turnComplete) {
              sendJson({ turnComplete: true });
            }
          },
          onerror: (err: unknown) => {
            const formatted = formatGeminiApiError(err);
            sendJson({ error: formatted.message });
          },
          onclose: () => {
            if (!closed) {
              sendJson({ status: 'closed' });
            }
          },
        },
      });
    } catch (error: unknown) {
      const formatted = formatGeminiApiError(error);
      sendJson({ error: formatted.message });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!liveSession) return;
      try {
        const msg = JSON.parse(raw.toString()) as { audio?: unknown; text?: unknown };
        if (typeof msg.audio === 'string' && msg.audio.length > 0 && msg.audio.length <= 1_500_000) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (typeof msg.text === 'string' && msg.text.trim().length > 0) {
          liveSession.sendRealtimeInput({
            text: msg.text.trim().slice(0, 2000),
          });
        }
      } catch (err) {
        console.error('Failed to forward Live API client message:', err);
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        liveSession?.close();
      } catch {
        // Ignore close errors
      }
    });
  });

  return wss;
}
