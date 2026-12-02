import 'server-only';

/**
 * Privacy-safe logger (T-1.3; APP01-F074 rule applied app-wide):
 * logs never contain audio, transcripts, notes, names, emails or keys.
 * Only ids, short codes, numbers and booleans pass through; any other string becomes a length marker.
 */
type Safe = string | number | boolean | null | undefined;
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE_RE = /^[A-Za-z0-9_.:\-/]{1,48}$/;
const SECRETISH_RE = /^(sk-|sk_|key|tok|bearer|eyJ)/i;

export function scrub(value: unknown): Safe {
  if (value === null || value === undefined) return value as Safe;
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    if (ID_RE.test(value)) return value;
    if (CODE_RE.test(value) && !SECRETISH_RE.test(value) && value.length <= 32) return value;
    return `[redacted:${value.length}]`;
  }
  return '[redacted:object]';
}

function emit(level: 'info' | 'warn' | 'error', event: string, fields: Record<string, unknown> = {}) {
  const safe: Record<string, Safe> = {};
  for (const [k, v] of Object.entries(fields)) safe[k] = scrub(v);
  const line = JSON.stringify({ t: new Date().toISOString(), level, event, ...safe });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else if (process.env.NUDGE_LOG_QUIET !== '1') console.log(line);
}

export const log = {
  info: (event: string, fields?: Record<string, unknown>) => emit('info', event, fields),
  warn: (event: string, fields?: Record<string, unknown>) => emit('warn', event, fields),
  error: (event: string, fields?: Record<string, unknown>) => emit('error', event, fields),
  /** Errors are reduced to name + code + status: messages may contain meeting content. */
  errorOf: (event: string, err: unknown, fields?: Record<string, unknown>) => {
    const e = err as { name?: string; code?: string; status?: number } | undefined;
    emit('error', event, { ...fields, errName: e?.name ?? 'Error', errCode: e?.code ?? null, status: e?.status ?? null });
  },
};
