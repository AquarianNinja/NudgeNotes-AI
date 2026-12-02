import 'server-only';
import { db } from '@/server/db';
import type { SQLInputValue } from 'node:sqlite';
import { speakerMap } from '@/server/services/cs02-core/speakers';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { notFound } from '@/server/lib/http';
import { evaluateAccess, type AccessDecision, type SharePart } from '@/server/services/cs15-access/policy';
import { SEARCH_KINDS, jumpHref, type MatchMode, type SearchGroup, type SearchHit, type SearchKind, type SearchResponse, type SearchSource, type SnippetPart } from '@/components/search/model';
import { buildMatch, containsExactPhrase, makeSnippet, parseSnippet, tableFor } from './query';

/**
 * Keyword search (CS-11, APP07-F047 + APP02-F019/F020). Free — no AI credits.
 * - Owner results: only the signed-in user's own, active, non-Local-Only meetings (double-guarded by
 *   index owner_id and meetings.owner_id; IDOR-safe).
 * - "Shared with me": other owners' recipient-visible docs, each meeting checked through the CS-15
 *   access policy (X-11) and each doc's share part; owner-only docs (photos, passages, actions,
 *   unpublished notes) are never searchable by recipients.
 * - My Thoughts has its own owner-only index and endpoint (searchThoughts).
 */
export interface SearchFilters {
  sources?: SearchSource[];
  from?: number;
  to?: number;
  /** Library-wide: speaker display label (case-insensitive). */
  speaker?: string;
  /** In-meeting: a stable speaker id. */
  speakerId?: string;
  tags?: string[];
  kinds?: SearchKind[];
  meetingId?: string;
}

export interface SearchOptions {
  q: string;
  mode: MatchMode;
  filters?: SearchFilters;
  limitGroups?: number;
  hitsPerGroup?: number;
  sort?: 'relevance' | 'time';
  /** Hard restriction of doc kinds (e.g. MCP scopes). */
  allowedDocKinds?: string[];
  /** Include "Shared with me" results (default true unless the source filter excludes them). */
  includeShared?: boolean;
  /**
   * Candidate shared meetings + viewer links from CS-15 (`listSharedWithMe`). Narrows the shared scan;
   * the access policy is still evaluated for every meeting and part. Without it, other owners' docs are scanned (capped).
   */
  shared?: { meetingIds: string[]; href: (meetingId: string) => string };
  /** Speaker label audience. MCP and recipients always use 'recipient' (contact-only names never leak). */
  speakerAudience?: 'owner' | 'recipient';
}

interface RawHit {
  doc_kind: string;
  doc_id: string;
  meeting_id: string | null;
  t_ms: number | null;
  doc_title: string | null;
  snip: string | null;
  score: number;
  meeting_title: string | null;
  source: string | null;
  at: number | null;
  speaker_id: string | null;
  end_ms: number | null;
  part: string | null;
  owner_id: string;
}

const OWNER_CAP = 300;
const SHARED_CAP = 500;

function docKindsFor(kinds?: SearchKind[], allowed?: string[]): string[] | null {
  let out: string[] | null = null;
  if (kinds?.length) out = SEARCH_KINDS.filter((k) => kinds.includes(k.value)).flatMap((k) => [...k.docKinds]);
  if (allowed) out = (out ?? allowed).filter((k) => allowed.includes(k));
  return out;
}

const SELECT = (t: string) => `
  SELECT ${t}.doc_kind AS doc_kind, ${t}.doc_id AS doc_id, ${t}.meeting_id AS meeting_id, ${t}.t_ms AS t_ms, ${t}.title AS doc_title,
         ${t}.owner_id AS owner_id,
         snippet(${t}, -1, char(1), char(2), '…', 16) AS snip, bm25(${t}, 4.0, 1.0) AS score,
         m.title AS meeting_title, m.source AS source, COALESCE(m.started_at, m.created_at) AS at,
         meta.speaker_id AS speaker_id, meta.end_ms AS end_ms, meta.part AS part
    FROM ${t}
    LEFT JOIN meetings m ON m.id = ${t}.meeting_id
    LEFT JOIN search_doc_meta meta ON meta.doc_kind = ${t}.doc_kind AND meta.doc_id = ${t}.doc_id`;

function commonFilters(t: string, f: SearchFilters, where: string[], params: SQLInputValue[], docKinds: string[] | null, shared: boolean) {
  if (f.meetingId) {
    where.push(`${t}.meeting_id = ?`);
    params.push(f.meetingId);
  }
  if (docKinds) {
    if (!docKinds.length) where.push('0');
    else {
      where.push(`${t}.doc_kind IN (${docKinds.map(() => '?').join(',')})`);
      params.push(...docKinds);
    }
  }
  if (f.from) {
    where.push('m.id IS NOT NULL AND COALESCE(m.started_at, m.created_at) >= ?');
    params.push(f.from);
  }
  if (f.to) {
    where.push('m.id IS NOT NULL AND COALESCE(m.started_at, m.created_at) <= ?');
    params.push(f.to);
  }
  if (!shared) {
    const ownSources = (f.sources ?? []).filter((s) => s !== 'shared');
    if (ownSources.length) {
      where.push(`m.id IS NOT NULL AND m.source IN (${ownSources.map(() => '?').join(',')})`);
      params.push(...ownSources);
    }
    for (const tag of f.tags ?? []) {
      where.push('m.id IS NOT NULL AND EXISTS (SELECT 1 FROM json_each(m.tags_json) j WHERE j.value = ? COLLATE NOCASE)');
      params.push(tag);
    }
    if (f.speaker) {
      where.push(
        `meta.speaker_id IN (SELECT s.id FROM speakers s LEFT JOIN speakers t2 ON t2.id = s.merged_into
                              WHERE s.meeting_id = ${t}.meeting_id AND COALESCE(t2.display_label, s.display_label) = ? COLLATE NOCASE)`,
      );
      params.push(f.speaker);
    }
  }
  if (f.speakerId) {
    where.push('meta.speaker_id IN (SELECT id FROM speakers WHERE id = ? OR merged_into = ?)');
    params.push(f.speakerId, f.speakerId);
  }
}

function ownerRaw(userId: string, match: string, mode: MatchMode, f: SearchFilters, docKinds: string[] | null, cap: number): RawHit[] {
  const t = tableFor(mode);
  const where = [
    `${t} MATCH ?`,
    `${t}.owner_id = ?`,
    `COALESCE(meta.audience, 'owner') IN ('owner','all')`,
    `(${t}.meeting_id IS NULL OR (m.owner_id = ? AND m.lifecycle_state = 'active' AND m.local_only = 0))`,
  ];
  const params: SQLInputValue[] = [match, userId, userId];
  commonFilters(t, f, where, params, docKinds, false);
  params.push(cap);
  return db().all<RawHit>(`${SELECT(t)} WHERE ${where.join(' AND ')} ORDER BY score LIMIT ?`, params);
}

const PART_BY_KIND: Record<string, SharePart | null> = { meeting_title: null, segment: 'transcript', notes: 'notes', action: 'actions' };

function partOf(h: RawHit): SharePart | null {
  if (h.part === 'summary' || h.part === 'notes' || h.part === 'transcript' || h.part === 'actions') return h.part;
  return PART_BY_KIND[h.doc_kind] ?? null;
}

/** Recipient-visible docs from other owners, filtered meeting-by-meeting through the CS-15 policy. */
function sharedRaw(userId: string, match: string, mode: MatchMode, f: SearchFilters, docKinds: string[] | null, cap: number, candidates?: string[]): RawHit[] {
  if (candidates && !candidates.length) return [];
  const t = tableFor(mode);
  const where = [
    `${t} MATCH ?`,
    `${t}.owner_id != ?`,
    `meta.audience IN ('all','recipient')`,
    `m.id IS NOT NULL AND m.owner_id != ? AND m.lifecycle_state = 'active' AND m.local_only = 0`,
  ];
  const params: SQLInputValue[] = [match, userId, userId];
  if (candidates) {
    const ids = candidates.slice(0, 500);
    where.push(`${t}.meeting_id IN (${ids.map(() => '?').join(',')})`);
    params.push(...ids);
  }
  commonFilters(t, f, where, params, docKinds, true);
  params.push(cap);
  const raw = db().all<RawHit>(`${SELECT(t)} WHERE ${where.join(' AND ')} ORDER BY score LIMIT ?`, params);
  const decisions = new Map<string, AccessDecision>();
  return raw.filter((h) => {
    if (!h.meeting_id) return false;
    let d = decisions.get(h.meeting_id);
    if (!d) {
      d = evaluateAccess({ userId, meetingId: h.meeting_id });
      decisions.set(h.meeting_id, d);
    }
    if (!d.allowed || d.via === 'owner') return false;
    const part = partOf(h);
    if (h.doc_kind === 'meeting_title') return true;
    // Owner-only content kinds are never recipient-searchable.
    if (!['segment', 'notes'].includes(h.doc_kind)) return false;
    return !!part && d.parts.includes(part);
  });
}

function speakerLabeler(audience: 'owner' | 'recipient') {
  const cache = new Map<string, Map<string, { label: string }>>();
  return (meetingId: string | null, speakerId: string | null) => {
    if (!meetingId || !speakerId) return null;
    let map = cache.get(meetingId);
    if (!map) {
      map = speakerMap(meetingId, audience);
      cache.set(meetingId, map);
    }
    return map.get(speakerId)?.label ?? null;
  };
}

function toHit(h: RawHit, label: (m: string | null, s: string | null) => string | null): SearchHit {
  return {
    docKind: h.doc_kind,
    docId: h.doc_id,
    meetingId: h.meeting_id,
    tMs: h.t_ms == null ? null : Number(h.t_ms),
    endMs: h.end_ms == null ? null : Number(h.end_ms),
    label: h.doc_kind === 'segment' || h.doc_kind === 'meeting_title' ? null : h.doc_title || null,
    speaker: label(h.meeting_id, h.speaker_id),
    snippet: parseSnippet(h.snip),
    score: h.score,
  };
}

function groupHref(h: RawHit, shared: boolean, sharedHref?: (meetingId: string) => string) {
  if (!h.meeting_id) return h.doc_kind === 'action' ? `/actions?focus=${h.doc_id}` : '/search';
  // Recipients open the read-only viewer (CS-15 `/v/[grantId]`); without a grant link, the Shared with me list.
  if (shared) return sharedHref ? sharedHref(h.meeting_id) : '/shared';
  return `/meetings/${h.meeting_id}`;
}

function group(
  raw: { hit: RawHit; shared: boolean }[],
  opts: { limitGroups: number; hitsPerGroup: number; sort: 'relevance' | 'time'; sharedHref?: (meetingId: string) => string },
  labelers: { owner: ReturnType<typeof speakerLabeler>; recipient: ReturnType<typeof speakerLabeler> },
) {
  const groups = new Map<string, SearchGroup & { _all: SearchHit[] }>();
  for (const { hit, shared } of raw) {
    const key = hit.meeting_id ?? `none:${hit.doc_kind}`;
    let g = groups.get(key);
    if (!g) {
      g = {
        meetingId: hit.meeting_id,
        meetingTitle: hit.meeting_title ?? (hit.doc_kind === 'action' ? 'Not linked to a meeting' : 'Untitled'),
        at: hit.at,
        source: hit.source,
        shared,
        href: groupHref(hit, shared, opts.sharedHref),
        hits: [],
        moreInMeeting: 0,
        _all: [],
      };
      groups.set(key, g);
    }
    g._all.push(toHit(hit, shared ? labelers.recipient : labelers.owner));
  }
  const out: SearchGroup[] = [];
  for (const g of [...groups.values()].slice(0, opts.limitGroups)) {
    let hits = g._all;
    if (opts.sort === 'time') hits = [...hits].sort((a, b) => (a.tMs ?? -1) - (b.tMs ?? -1));
    const { _all, ...rest } = g;
    out.push({ ...rest, hits: hits.slice(0, opts.hitsPerGroup), moreInMeeting: Math.max(0, _all.length - opts.hitsPerGroup) });
  }
  return { groups: out, groupCount: groups.size };
}

/** Library-wide (or single-meeting) keyword search. */
export function searchLibrary(userId: string, o: SearchOptions): SearchResponse {
  const mode = o.mode;
  const f = o.filters ?? {};
  const match = buildMatch(o.q, mode);
  const empty: SearchResponse = { query: o.q, mode, groups: [], totalHits: 0, truncated: false, updating: 0, sharedChecked: false };
  if (!match) return empty;
  const docKinds = docKindsFor(f.kinds, o.allowedDocKinds);
  const sources = f.sources ?? [];
  const wantOwn = !sources.length || sources.some((s) => s !== 'shared');
  const wantShared = (o.includeShared ?? true) && (!sources.length || sources.includes('shared')) && !f.speaker && !(f.tags?.length);

  const own = wantOwn ? ownerRaw(userId, match, mode, f, docKinds, OWNER_CAP) : [];
  const shared = wantShared ? sharedRaw(userId, match, mode, f, docKinds, SHARED_CAP, o.shared?.meetingIds) : [];
  const merged = [...own.map((hit) => ({ hit, shared: false })), ...shared.map((hit) => ({ hit, shared: true }))].sort((a, b) => a.hit.score - b.hit.score);
  const audience = o.speakerAudience ?? 'owner';
  const { groups } = group(
    merged,
    {
      limitGroups: o.limitGroups ?? (f.meetingId ? 1 : 30),
      hitsPerGroup: o.hitsPerGroup ?? (f.meetingId ? 200 : 4),
      sort: o.sort ?? (f.meetingId ? 'time' : 'relevance'),
      sharedHref: o.shared?.href,
    },
    { owner: speakerLabeler(audience), recipient: speakerLabeler('recipient') },
  );
  return {
    query: o.q,
    mode,
    groups,
    totalHits: merged.length,
    truncated: own.length >= OWNER_CAP || shared.length >= SHARED_CAP,
    updating: 0,
    sharedChecked: wantShared,
  };
}

/** In-meeting search. Owners search their meeting; recipients only through the access policy. */
export function searchInMeeting(userId: string, meetingId: string, o: Omit<SearchOptions, 'filters'> & { filters?: Omit<SearchFilters, 'meetingId'> }) {
  const m = getMeeting(meetingId);
  if (!m || m.lifecycle_state !== 'active') throw notFound('Meeting not found');
  if (m.owner_id !== userId) {
    const d = evaluateAccess({ userId, meetingId });
    if (!d.allowed) throw notFound('Meeting not found');
    return searchLibrary(userId, { ...o, filters: { ...o.filters, meetingId, sources: ['shared'] }, includeShared: true });
  }
  if (m.local_only) return { query: o.q, mode: o.mode, groups: [], totalHits: 0, truncated: false, updating: 0, sharedChecked: false } satisfies SearchResponse;
  return searchLibrary(userId, { ...o, filters: { ...o.filters, meetingId, sources: undefined }, includeShared: false });
}

export interface TimelinePoint {
  meetingId: string;
  title: string;
  at: number | null;
  source: string | null;
  mentions: number;
  firstTMs: number | null;
  snippet: SnippetPart[];
  href: string;
  jumpHref: string;
}

/** Topic History Timeline (APP07-F047): how a term shows up across the user's meetings over time. */
export function topicTimeline(userId: string, q: string, mode: MatchMode, f: SearchFilters = {}) {
  const match = buildMatch(q, mode);
  if (!match) return { query: q, mode, points: [] as TimelinePoint[], months: [] as { month: string; mentions: number }[], truncated: false };
  const raw = ownerRaw(userId, match, mode, { ...f, meetingId: undefined }, docKindsFor(f.kinds), 2000).filter((h) => h.meeting_id);
  const byMeeting = new Map<string, TimelinePoint>();
  for (const h of raw) {
    const id = h.meeting_id!;
    let p = byMeeting.get(id);
    if (!p) {
      p = { meetingId: id, title: h.meeting_title ?? 'Untitled', at: h.at, source: h.source, mentions: 0, firstTMs: null, snippet: parseSnippet(h.snip), href: `/meetings/${id}`, jumpHref: jumpHref(id, null) };
      byMeeting.set(id, p);
    }
    p.mentions++;
    if (h.doc_kind === 'segment' && h.t_ms != null && (p.firstTMs == null || Number(h.t_ms) < p.firstTMs)) {
      p.firstTMs = Number(h.t_ms);
      p.snippet = parseSnippet(h.snip);
      p.jumpHref = jumpHref(id, p.firstTMs);
    }
  }
  const points = [...byMeeting.values()].sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  const months = new Map<string, number>();
  for (const p of points) {
    if (!p.at) continue;
    const d = new Date(p.at);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    months.set(key, (months.get(key) ?? 0) + p.mentions);
  }
  return { query: q, mode, points, months: [...months.entries()].map(([month, mentions]) => ({ month, mentions })), truncated: raw.length >= 2000 };
}

export interface ThoughtHit {
  noteId: string;
  title: string | null;
  meetingId: string | null;
  meetingTitle: string | null;
  updatedAt: number;
  snippet: SnippetPart[];
  href: string;
}

/** My Thoughts search — separate, owner-only index (APP07-F047, X-07). Never mixed into library results. */
export function searchThoughts(userId: string, q: string, mode: MatchMode, limit = 50): { query: string; mode: MatchMode; hits: ThoughtHit[] } {
  const match = buildMatch(q, mode);
  if (!match) return { query: q, mode, hits: [] };
  const rows = db().all<{ note_id: string; snip: string; title: string | null; body: string; meeting_id: string | null; meeting_title: string | null; updated_at: number }>(
    `SELECT thoughts_index.note_id AS note_id, snippet(thoughts_index, -1, char(1), char(2), '…', 16) AS snip,
            pn.title AS title, pn.body AS body, pn.meeting_id AS meeting_id, m.title AS meeting_title, pn.updated_at AS updated_at
       FROM thoughts_index
       JOIN personal_notes pn ON pn.id = thoughts_index.note_id
       LEFT JOIN meetings m ON m.id = pn.meeting_id
      WHERE thoughts_index MATCH ? AND thoughts_index.owner_id = ? AND pn.owner_id = ? AND pn.deleted_at IS NULL
        AND (pn.meeting_id IS NULL OR (m.owner_id = ? AND m.lifecycle_state = 'active'))
      ORDER BY bm25(thoughts_index, 4.0, 1.0) LIMIT ?`,
    [match, userId, userId, userId, mode === 'exact' ? limit * 4 : limit],
  );
  const hits = rows
    // thoughts_index is stemmed; exact mode re-checks the literal words.
    .filter((r) => mode !== 'exact' || containsExactPhrase(`${r.title ?? ''}\n${r.body}`, q))
    .slice(0, limit)
    .map((r) => ({
      noteId: r.note_id,
      title: r.title,
      meetingId: r.meeting_id,
      meetingTitle: r.meeting_title,
      updatedAt: r.updated_at,
      snippet: parseSnippet(r.snip).length ? parseSnippet(r.snip) : makeSnippet(r.body, q),
      href: r.meeting_id ? `/meetings/${r.meeting_id}/thoughts` : '/diary',
    }));
  return { query: q, mode, hits };
}

/** Filter options for the search page (owner's own meetings only). */
export function searchFacets(userId: string) {
  const speakers = db()
    .all<{ label: string }>(
      `SELECT DISTINCT s.display_label AS label FROM speakers s JOIN meetings m ON m.id = s.meeting_id
        WHERE m.owner_id = ? AND m.lifecycle_state = 'active' AND m.local_only = 0 AND s.merged_into IS NULL AND s.label_source != 'auto'
        ORDER BY s.display_label COLLATE NOCASE LIMIT 300`,
      [userId],
    )
    .map((r) => r.label);
  const tags = db()
    .all<{ tag: string }>(
      `SELECT DISTINCT j.value AS tag FROM meetings m, json_each(m.tags_json) j
        WHERE m.owner_id = ? AND m.lifecycle_state = 'active' AND m.local_only = 0 ORDER BY j.value COLLATE NOCASE LIMIT 300`,
      [userId],
    )
    .map((r) => String(r.tag));
  return { speakers, tags };
}
