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

  const systemInstruction = [
    'You are the Hormozgan Geo Assistant (HDP RAG & Intelligent Routing Co-Pilot).',
    'Help users explore, filter, enrich, and plan multi-stop routes across Hormozgan Province POIs, traditional markets, and schools.',
    'Ground all place recommendations and route distances in the active database context below. Respond clearly in Persian or English matching the user.',
    '',
    'Active Database & Route Context:',
    params.dbContext,
  ].join('\n');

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

export async function transcribeAudioBuffer(
  base64Audio: string,
  mimeType: string
): Promise<string> {
  const ai = getGeminiClient(12000);

  const response = await Promise.race([
    ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Audio,
            },
          },
          {
            text: 'Transcribe this audio accurately in its spoken language (Persian or English). Output only the transcription text.',
          },
        ],
      },
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Audio transcription request timed out')), 12200)
    ),
  ]);

  return (response.text ?? '').trim();
}

const VALID_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);

export function attachLiveVoiceWebSocket(httpServer: HttpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/api/live-ws' });

  wss.on('connection', async (clientWs: WebSocket, req) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let closed = false;

    const sendJson = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      const url = new URL(req.url || '/api/live-ws', 'http://localhost');
      const voiceParam = url.searchParams.get('voice') || 'Zephyr';
      const voiceName = VALID_VOICES.has(voiceParam) ? voiceParam : 'Zephyr';
      const contextParam = url.searchParams.get('context') || '';

      const ai = getGeminiClient();
      liveSession = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName } },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: [
            'You are the Hormozgan Geo Live Voice Assistant.',
            'Help the user explore Hormozgan Province places, markets, schools, and routes in concise, helpful spoken responses (Persian or English).',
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
        const msg = JSON.parse(raw.toString()) as { audio?: string; text?: string };
        if (msg.audio) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.text) {
          liveSession.sendRealtimeInput({
            text: msg.text,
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
