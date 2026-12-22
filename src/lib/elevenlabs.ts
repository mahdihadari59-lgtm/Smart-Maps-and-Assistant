/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const ALLOWED_ELEVENLABS_MODELS = [
  'eleven_multilingual_v2',
  'eleven_flash_v2_5',
  'eleven_turbo_v2_5',
] as const;

export type ElevenLabsModelId = (typeof ALLOWED_ELEVENLABS_MODELS)[number];

export const DEFAULT_ELEVENLABS_VOICE_ID = 'JBFqnCBsd6RMkjVDRZzb';
export const VOICE_ID_PATTERN = /^[a-zA-Z0-9]{10,40}$/;
export const MAX_TTS_CHARS = 2500;

export interface ElevenLabsRuntimeConfig {
  configured: boolean;
  voiceId: string;
  modelId: ElevenLabsModelId;
  stability: number;
  similarityBoost: number;
  timeoutMs: number;
  allowedModels: readonly ElevenLabsModelId[];
}

export interface ElevenLabsVoiceSummary {
  voiceId: string;
  name: string;
  category: string;
  previewUrl: string | null;
}

function clampFloat(raw: string | undefined, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Number(Math.max(min, Math.min(max, num)).toFixed(2));
}

function clampInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function getElevenLabsApiKey(): string | null {
  const raw = (process.env.ELEVENLABS_API_KEY ?? '').trim();
  if (!raw || raw === 'replace_with_your_ElevenLabs_API_key') return null;
  return raw;
}

export function getElevenLabsConfig(): ElevenLabsRuntimeConfig {
  const rawVoiceId = (process.env.ELEVENLABS_VOICE_ID ?? DEFAULT_ELEVENLABS_VOICE_ID).trim();
  const voiceId = VOICE_ID_PATTERN.test(rawVoiceId) ? rawVoiceId : DEFAULT_ELEVENLABS_VOICE_ID;

  const rawModel = (process.env.ELEVENLABS_MODEL_ID ?? 'eleven_multilingual_v2').trim();
  const modelId: ElevenLabsModelId = (ALLOWED_ELEVENLABS_MODELS as readonly string[]).includes(rawModel)
    ? (rawModel as ElevenLabsModelId)
    : 'eleven_multilingual_v2';

  return {
    configured: Boolean(getElevenLabsApiKey()),
    voiceId,
    modelId,
    stability: clampFloat(process.env.ELEVENLABS_STABILITY, 0.5, 0, 1),
    similarityBoost: clampFloat(process.env.ELEVENLABS_SIMILARITY_BOOST, 0.75, 0, 1),
    timeoutMs: clampInt(process.env.ELEVENLABS_TIMEOUT_MS, 15000, 3000, 45000),
    allowedModels: ALLOWED_ELEVENLABS_MODELS,
  };
}

export async function listElevenLabsVoices(): Promise<ElevenLabsVoiceSummary[]> {
  const apiKey = getElevenLabsApiKey();
  if (!apiKey) {
    const err = new Error('ELEVENLABS_API_KEY is not configured in server environment.');
    (err as Error & { status?: number }).status = 503;
    throw err;
  }

  const cfg = getElevenLabsConfig();
  const response = await fetch('https://api.elevenlabs.io/v1/voices', {
    method: 'GET',
    headers: {
      'xi-api-key': apiKey,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(cfg.timeoutMs),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    const err = new Error(
      `ElevenLabs voices request failed (${response.status}): ${errText.slice(0, 180) || 'upstream error'}`
    );
    (err as Error & { status?: number }).status = response.status === 401 ? 401 : 502;
    throw err;
  }

  const data = (await response.json()) as {
    voices?: Array<{
      voice_id?: string;
      name?: string;
      category?: string;
      preview_url?: string | null;
    }>;
  };

  return (data.voices ?? [])
    .filter((v) => typeof v.voice_id === 'string' && typeof v.name === 'string')
    .map((v) => ({
      voiceId: v.voice_id as string,
      name: v.name as string,
      category: typeof v.category === 'string' ? v.category : 'custom',
      previewUrl: typeof v.preview_url === 'string' ? v.preview_url : null,
    }));
}

export async function synthesizeWithElevenLabs(params: {
  text: string;
  voiceId?: string;
  modelId?: string;
  stability?: number;
  similarityBoost?: number;
}): Promise<{ audioBuffer: Buffer; contentType: string; voiceId: string; modelId: string }> {
  const apiKey = getElevenLabsApiKey();
  if (!apiKey) {
    const err = new Error('ELEVENLABS_API_KEY is not configured in server environment.');
    (err as Error & { status?: number }).status = 503;
    throw err;
  }

  const cfg = getElevenLabsConfig();
  const text = params.text.trim();
  if (!text || text.length > MAX_TTS_CHARS) {
    const err = new Error(`Text must be between 1 and ${MAX_TTS_CHARS} characters.`);
    (err as Error & { status?: number }).status = 400;
    throw err;
  }

  const requestedVoice = (params.voiceId ?? cfg.voiceId).trim();
  if (!VOICE_ID_PATTERN.test(requestedVoice)) {
    const err = new Error('Invalid ElevenLabs voiceId format.');
    (err as Error & { status?: number }).status = 400;
    throw err;
  }

  const requestedModel = (params.modelId ?? cfg.modelId).trim();
  const modelId: ElevenLabsModelId = (ALLOWED_ELEVENLABS_MODELS as readonly string[]).includes(
    requestedModel
  )
    ? (requestedModel as ElevenLabsModelId)
    : cfg.modelId;

  const stability =
    params.stability !== undefined
      ? clampFloat(String(params.stability), cfg.stability, 0, 1)
      : cfg.stability;
  const similarityBoost =
    params.similarityBoost !== undefined
      ? clampFloat(String(params.similarityBoost), cfg.similarityBoost, 0, 1)
      : cfg.similarityBoost;

  const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(requestedVoice)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: modelId,
      voice_settings: {
        stability,
        similarity_boost: similarityBoost,
      },
    }),
    signal: AbortSignal.timeout(cfg.timeoutMs),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    const status =
      response.status === 401 || response.status === 403 || response.status === 429
        ? response.status
        : 502;
    const err = new Error(
      `ElevenLabs synthesis failed (${response.status}): ${errText.slice(0, 200) || 'upstream error'}`
    );
    (err as Error & { status?: number }).status = status;
    throw err;
  }

  const arrayBuf = await response.arrayBuffer();
  return {
    audioBuffer: Buffer.from(arrayBuf),
    contentType: response.headers.get('content-type') || 'audio/mpeg',
    voiceId: requestedVoice,
    modelId,
  };
}
