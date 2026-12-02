import 'server-only';
import { SEARCH_KINDS, SEARCH_SOURCES, type MatchMode, type SearchKind, type SearchSource } from '@/components/search/model';
import type { SearchFilters } from './search';

/** Parse search query-string parameters (unknown values are ignored, never echoed into SQL). */
const SOURCES = new Set<string>(SEARCH_SOURCES.map((s) => s.value));
const KINDS = new Set<string>(SEARCH_KINDS.map((k) => k.value));

function list(sp: URLSearchParams, key: string) {
  return sp
    .getAll(key)
    .flatMap((v) => v.split(','))
    .map((v) => v.trim())
    .filter(Boolean);
}

function time(v: string | null, endOfDay = false): number | undefined {
  if (!v) return undefined;
  if (/^\d{10,14}$/.test(v)) return Number(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const t = Date.parse(`${v}T00:00:00Z`);
    return Number.isFinite(t) ? t + (endOfDay ? 86_400_000 - 1 : 0) : undefined;
  }
  const t = Date.parse(v);
  return Number.isFinite(t) ? t : undefined;
}

export function parseSearchParams(sp: URLSearchParams): { q: string; mode: MatchMode; filters: SearchFilters; meetingId: string | null } {
  const q = (sp.get('q') ?? '').slice(0, 200);
  const mode: MatchMode = sp.get('mode') === 'exact' ? 'exact' : 'approximate';
  const filters: SearchFilters = {
    sources: list(sp, 'source').filter((s) => SOURCES.has(s)) as SearchSource[],
    kinds: list(sp, 'kind').filter((k) => KINDS.has(k)) as SearchKind[],
    tags: list(sp, 'tag').slice(0, 10).map((t) => t.slice(0, 40)),
    from: time(sp.get('from')),
    to: time(sp.get('to'), true),
    speaker: sp.get('speaker')?.slice(0, 80) || undefined,
    speakerId: sp.get('speakerId')?.slice(0, 64) || undefined,
  };
  return { q, mode, filters, meetingId: sp.get('meetingId')?.slice(0, 64) || null };
}
