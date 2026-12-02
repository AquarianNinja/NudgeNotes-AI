'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { EngineDef } from '@/client/transcription/engines';

/** Engine catalogue with honest per-provider status (GET /api/transcription/engines, APP01-F001/F002). */
export interface EngineWithStatus extends EngineDef {
  status: { configured: boolean; route: 'device' | 'byok' | 'pro' | null; hint: string | null };
}

export interface EnginesResponse {
  engines: EngineWithStatus[];
  languages: { code: string; label: string }[];
  defaults: { engine: string; liveEngine: string; processing: string; language: string; prewarm: boolean; autoGenerateNotes: boolean };
}

export function useEngines() {
  return useQuery({ queryKey: ['transcription', 'engines'], queryFn: () => api<EnginesResponse>('/api/transcription/engines'), staleTime: 60_000 });
}

/** Default engine for imports: the user's default when usable, otherwise the first on-device engine. */
export function usableDefault(data: EnginesResponse | undefined): string | null {
  if (!data) return null;
  const def = data.engines.find((e) => e.id === data.defaults.engine);
  if (def?.status.configured) return def.id;
  return data.engines.find((e) => e.privacy === 'on_device')?.id ?? data.engines.find((e) => e.status.configured)?.id ?? null;
}

export function engineOptionLabel(e: EngineWithStatus) {
  const where = e.privacy === 'on_device' ? 'On this device' : 'Cloud';
  return `${e.name} · ${where}${e.status.configured ? '' : ' · not configured'}`;
}
