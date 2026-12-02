import 'server-only';
import { ENGINES, getEngine, type EngineDef } from '@/client/transcription/engines';
import { resolveRoute } from '@/server/services/cs01-identity/metering';

/**
 * Engine catalogue with honest configuration status per user (APP01-F001, APP01-F002, APP01-F005 routing).
 * Never returns keys — only whether a route exists and which wallet would pay.
 */
export interface EngineStatus {
  configured: boolean;
  /** byok = the user's own key; pro = app-provided key; device = runs locally, no charge. */
  route: 'device' | 'byok' | 'pro' | null;
  hint: string | null;
}

export function engineStatus(userId: string, e: EngineDef): EngineStatus {
  if (e.privacy === 'on_device' || !e.vaultProvider) return { configured: true, route: 'device', hint: null };
  const r = resolveRoute(userId, e.vaultProvider);
  return r.ok ? { configured: true, route: r.wallet, hint: null } : { configured: false, route: null, hint: r.hint };
}

export function catalogueFor(userId: string) {
  return ENGINES.map((e) => ({ ...e, status: engineStatus(userId, e) }));
}

export function requireEngine(id: string): EngineDef {
  const e = getEngine(id);
  if (!e) throw new Error(`unknown_engine`);
  return e;
}
