/**
 * Transcription engine catalogue (CS-07). Isomorphic data — imported by server routing/estimates and by
 * client UI — so it has no 'use client' and no server-only imports.
 *
 * APP01-F001: plain accuracy/speed ratings + privacy level (on-device vs cloud).
 * APP01-F010: English-only flags; the meeting stores its language so more can be added later (C-09).
 * Ratings are indicative vendor characteristics, NOT our own meeting-audio benchmarks (the benchmark-based
 * labels are a pending AI recommendation and are deliberately not implemented).
 */
export type EngineProvider = 'browser-whisper' | 'openai' | 'assemblyai' | 'deepgram' | 'google-chirp';
/** Vault provider id used for keys/metering (mirrors cs01-identity/vault ProviderId). */
export type EngineVaultProvider = 'openai' | 'assemblyai' | 'deepgram' | 'google_stt';
export type Rating = 1 | 2 | 3 | 4 | 5;

export interface EngineDef {
  id: string;
  provider: EngineProvider;
  model: string;
  name: string;
  /** Short plain-language summary shown in pickers. */
  summary: string;
  privacy: 'on_device' | 'cloud';
  accuracy: Rating;
  speed: Rating;
  englishOnly: boolean;
  /** Languages offered in this release (C-09 English first). */
  languages: string[];
  /** Speaker labels inside one channel (provider diarization). */
  diarization: boolean;
  /** Can stream a live transcript while recording (APP01-F006). */
  live: boolean;
  /** Vault provider whose key pays; null for on-device engines. */
  vaultProvider: EngineVaultProvider | null;
  /** Approximate model download size for on-device engines (MB). */
  downloadMb?: number;
  /** Hugging Face model id for on-device engines. */
  hfModel?: string;
  /** Longest audio per provider request (ms); longer audio is cut at natural pauses. */
  maxRequestMs: number | null;
  /** Max dictionary terms the provider accepts as hints (APP01-F026/F027). */
  vocabularyLimit: number;
}

const EN = ['en'];

export const ENGINES: EngineDef[] = [
  {
    id: 'browser-whisper:tiny.en',
    provider: 'browser-whisper',
    model: 'tiny.en',
    name: 'Whisper Tiny (English)',
    summary: 'Fastest on this device; good for quick notes and live captions.',
    privacy: 'on_device',
    accuracy: 2,
    speed: 5,
    englishOnly: true,
    languages: EN,
    diarization: false,
    live: true,
    vaultProvider: null,
    downloadMb: 40,
    hfModel: 'onnx-community/whisper-tiny.en',
    maxRequestMs: null,
    vocabularyLimit: 0,
  },
  {
    id: 'browser-whisper:base.en',
    provider: 'browser-whisper',
    model: 'base.en',
    name: 'Whisper Base (English)',
    summary: 'Balanced accuracy and speed; audio never leaves this device.',
    privacy: 'on_device',
    accuracy: 3,
    speed: 4,
    englishOnly: true,
    languages: EN,
    diarization: false,
    live: true,
    vaultProvider: null,
    downloadMb: 80,
    hfModel: 'onnx-community/whisper-base.en',
    maxRequestMs: null,
    vocabularyLimit: 0,
  },
  {
    id: 'browser-whisper:small.en',
    provider: 'browser-whisper',
    model: 'small.en',
    name: 'Whisper Small (English)',
    summary: 'Most accurate on-device option; slower on older computers.',
    privacy: 'on_device',
    accuracy: 4,
    speed: 2,
    englishOnly: true,
    languages: EN,
    diarization: false,
    live: false,
    vaultProvider: null,
    downloadMb: 250,
    hfModel: 'onnx-community/whisper-small.en',
    maxRequestMs: null,
    vocabularyLimit: 0,
  },
  {
    id: 'openai:gpt-4o-transcribe',
    provider: 'openai',
    model: 'gpt-4o-transcribe',
    name: 'OpenAI GPT-4o Transcribe',
    summary: 'Very accurate cloud model. Timestamps per section; one speaker per channel.',
    privacy: 'cloud',
    accuracy: 5,
    speed: 3,
    englishOnly: false,
    languages: EN,
    diarization: false,
    live: false,
    vaultProvider: 'openai',
    maxRequestMs: 30_000,
    vocabularyLimit: 60,
  },
  {
    id: 'openai:whisper-1',
    provider: 'openai',
    model: 'whisper-1',
    name: 'OpenAI Whisper',
    summary: 'Reliable cloud Whisper with word timestamps; one speaker per channel.',
    privacy: 'cloud',
    accuracy: 4,
    speed: 3,
    englishOnly: false,
    languages: EN,
    diarization: false,
    live: false,
    vaultProvider: 'openai',
    maxRequestMs: 10 * 60_000,
    vocabularyLimit: 40,
  },
  {
    id: 'assemblyai:universal',
    provider: 'assemblyai',
    model: 'universal',
    name: 'AssemblyAI',
    summary: 'Accurate cloud transcription with speaker labels.',
    privacy: 'cloud',
    accuracy: 5,
    speed: 3,
    englishOnly: false,
    languages: EN,
    diarization: true,
    live: false,
    vaultProvider: 'assemblyai',
    maxRequestMs: null,
    vocabularyLimit: 200,
  },
  {
    id: 'deepgram:nova-3',
    provider: 'deepgram',
    model: 'nova-3',
    name: 'Deepgram Nova-3',
    summary: 'Fast cloud transcription with speaker labels and live streaming.',
    privacy: 'cloud',
    accuracy: 4,
    speed: 5,
    englishOnly: false,
    languages: EN,
    diarization: true,
    live: true,
    vaultProvider: 'deepgram',
    maxRequestMs: null,
    vocabularyLimit: 100,
  },
  {
    id: 'google-chirp:chirp_2',
    provider: 'google-chirp',
    model: 'chirp_2',
    name: 'Google Chirp 2',
    summary: 'Google Cloud speech model; one speaker per channel.',
    privacy: 'cloud',
    accuracy: 4,
    speed: 3,
    englishOnly: false,
    languages: EN,
    diarization: false,
    live: false,
    vaultProvider: 'google_stt',
    maxRequestMs: 55_000,
    vocabularyLimit: 500,
  },
  {
    id: 'google-chirp:chirp_3',
    provider: 'google-chirp',
    model: 'chirp_3',
    name: 'Google Chirp 3',
    summary: 'Newest Google Cloud speech model; one speaker per channel.',
    privacy: 'cloud',
    accuracy: 5,
    speed: 3,
    englishOnly: false,
    languages: EN,
    diarization: false,
    live: false,
    vaultProvider: 'google_stt',
    maxRequestMs: 55_000,
    vocabularyLimit: 1000,
  },
];

export const DEFAULT_ENGINE = 'browser-whisper:base.en';
export const DEFAULT_LIVE_ENGINE = 'browser-whisper:tiny.en';

/** Languages offered in R1 (C-09). Stored per meeting so more can be added later (APP01-F010). */
export const LANGUAGES = [{ code: 'en', label: 'English' }] as const;

export const ACCURACY_LABEL: Record<Rating, string> = { 1: 'Basic', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' };
export const SPEED_LABEL: Record<Rating, string> = { 1: 'Slow', 2: 'Moderate', 3: 'Steady', 4: 'Fast', 5: 'Fastest' };

/** Strip the optional `live:` prefix used for live transcript versions. */
export function baseEngineId(id: string) {
  return id.startsWith('live:') ? id.slice(5) : id;
}

export function getEngine(id: string | null | undefined): EngineDef | undefined {
  if (!id) return undefined;
  const base = baseEngineId(id);
  return ENGINES.find((e) => e.id === base);
}

export function isOnDevice(id: string | null | undefined) {
  return !!id && baseEngineId(id).startsWith('browser-');
}

/** Human label for any engine id stored on a version (falls back to the raw id). */
export function engineLabel(id: string | null | undefined): string {
  if (!id) return 'Unknown engine';
  const live = id.startsWith('live:');
  const e = getEngine(id);
  const name = e?.name ?? baseEngineId(id);
  return live ? `Live · ${name}` : name;
}
