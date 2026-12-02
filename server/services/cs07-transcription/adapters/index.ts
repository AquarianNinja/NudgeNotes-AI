import 'server-only';
import type { EngineProvider } from '@/client/transcription/engines';
import type { SttAdapter } from './types';
import { openAiAdapter } from './openai';
import { assemblyAdapter } from './assemblyai';
import { deepgramAdapter } from './deepgram';
import { chirpAdapter } from './google-chirp';

const ADAPTERS: Partial<Record<EngineProvider, SttAdapter>> = {
  openai: openAiAdapter,
  assemblyai: assemblyAdapter,
  deepgram: deepgramAdapter,
  'google-chirp': chirpAdapter,
};

export function adapterFor(provider: EngineProvider): SttAdapter | undefined {
  return ADAPTERS[provider];
}
