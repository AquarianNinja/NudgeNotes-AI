import 'server-only';
import { db } from '@/server/db';
import { ApiError, notFound } from '@/server/lib/http';
import type { NotesContent, Segment, TranscriptContent } from '@/lib/contracts';
import { getOwnedMeeting, parseTags, type MeetingRow } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { listSpeakers, type SpeakerRow } from '@/server/services/cs02-core/speakers';
import { listAnchors } from '@/server/services/cs02-core/anchors';
import { currentVersion, getVersion, versionContent, type VersionRow } from '@/server/services/cs02-core/versioning';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { getUserById } from '@/server/services/cs01-identity/auth';

/**
 * Export content loader (CS-16, APP01-F023). Resolves what an export may contain for the OWNER:
 * transcript version (original or corrected), speaker labels (APP07-F010 contact-only names),
 * notes in template order, actions, bookmarks (APP01-F023.4), user notes and — only on explicit
 * opt-in — My Thoughts (never automatically).
 */
export type ContactNameChoice = 'contact' | 'speaker_n';
export type Audience = 'me' | 'others';

export interface LabelOptions {
  /** How owner-only (contact) speaker names appear (APP07-F010). */
  contactNames?: ContactNameChoice;
  /** Keep "(You)" markers. OFF by default (APP01-F023). */
  youLabels?: boolean;
}

export interface TranscriptOptions extends LabelOptions {
  /** 'corrected' (default: the meeting's primary / current version), 'original' (first engine output) or a version id. */
  version?: string;
  includeNames?: boolean;
  includeTimestamps?: boolean;
  /** Merge consecutive lines of the same speaker into paragraphs. */
  paragraphs?: boolean;
  /** Optional section of the timeline, in meeting ms. */
  fromMs?: number | null;
  toMs?: number | null;
}

export interface ExportRow {
  segKey: string;
  startMs: number;
  endMs: number;
  speakerId: string | null;
  speaker: string;
  channelId: string | null;
  channel: string | null;
  text: string;
  words?: Segment['words'];
  confidence?: number | null;
}

export interface TranscriptBundle {
  versionId: string;
  versionNo: number;
  label: string;
  engine: string | null;
  kind: string;
  language: string;
  channels: { id: string; label: string }[];
  rows: ExportRow[];
}

export interface MeetingInfo {
  id: string;
  title: string;
  startedAt: number | null;
  endedAt: number | null;
  durationMs: number;
  language: string;
  source: string;
  tags: string[];
  project: string | null;
  client: string | null;
  templateName: string | null;
  participants: string[];
  ownerName: string;
}

const YOU_RE = /\s*[([]\s*(you|me)\s*[)\]]\s*$/i;

/** "(You)" labels are dropped by default (APP01-F023, APP01-F023.1). */
export function stripYou(label: string, ownerName: string): string {
  const trimmed = label.replace(YOU_RE, '').trim();
  if (/^(you|me)$/i.test(trimmed)) return ownerName || 'Speaker';
  return trimmed || label;
}

export function hasOwnerOnlyLabels(meetingId: string): boolean {
  return !!db().get("SELECT 1 FROM speakers WHERE meeting_id = ? AND label_visibility = 'owner_only' AND merged_into IS NULL LIMIT 1", [meetingId]);
}

/**
 * Resolve the contact-name choice. With owner-only labels present and the setting on 'ask', the
 * caller MUST pass a choice (the UI prompts at export time — APP07-F010; default OQ-39 placeholder).
 */
export function resolveContactChoice(userId: string, meetingId: string, requested?: ContactNameChoice | null): ContactNameChoice {
  if (requested) return requested;
  if (!hasOwnerOnlyLabels(meetingId)) return 'speaker_n';
  const def = getSettings(userId).contactNameExportDefault;
  if (def === 'speaker_n') return 'speaker_n';
  throw new ApiError(409, 'contact_names_choice_required', 'Choose how private contact names appear in this export.');
}

function resolveMerged(byId: Map<string, SpeakerRow>, s: SpeakerRow) {
  let cur = s;
  for (let i = 0; i < 10 && cur.merged_into; i++) {
    const next = byId.get(cur.merged_into);
    if (!next) break;
    cur = next;
  }
  return cur;
}

export function speakerLabeller(meetingId: string, ownerName: string, opts: LabelOptions) {
  const all = listSpeakers(meetingId, { includeMerged: true });
  const byId = new Map(all.map((s) => [s.id, s]));
  const cache = new Map<string, string>();
  return (speakerId: string | null): string => {
    if (!speakerId) return 'Speaker';
    const hit = cache.get(speakerId);
    if (hit) return hit;
    const s = byId.get(speakerId);
    let label = 'Speaker';
    if (s) {
      const t = resolveMerged(byId, s);
      // APP07-F010: contact-only names are never exported as shared labels unless the owner chose so.
      label = t.label_visibility === 'owner_only' && opts.contactNames !== 'contact' ? t.auto_label : t.display_label;
      if (!opts.youLabels) label = stripYou(label, ownerName);
    }
    cache.set(speakerId, label);
    return label;
  };
}

export function meetingInfo(m: MeetingRow, labels: (id: string | null) => string, templateName: string | null): MeetingInfo {
  const owner = getUserById(m.owner_id);
  const participants = listSpeakers(m.id).map((s) => labels(s.id));
  return {
    id: m.id,
    title: m.title,
    startedAt: m.started_at,
    endedAt: m.ended_at,
    durationMs: m.duration_ms,
    language: m.language,
    source: m.source,
    tags: parseTags(m),
    project: m.project,
    client: m.client,
    templateName,
    participants: [...new Set(participants)],
    ownerName: owner?.display_name ?? '',
  };
}

export function loadOwnedMeeting(userId: string, meetingId: string) {
  return getOwnedMeeting(meetingId, userId);
}

/** Every transcript version of the meeting, newest first (for the "original or corrected" picker). */
export function transcriptVersions(meetingId: string) {
  return db().all<VersionRow & { artifact_id: string }>(
    `SELECT v.id, v.artifact_id, v.version_no, v.parent_version_id, v.origin, v.engine, v.template_version_id, v.is_draft, v.label,
            NULL AS content_json, v.content_path, v.content_hash, v.created_by, v.created_at
       FROM artifact_versions v JOIN artifacts a ON a.id = v.artifact_id
      WHERE a.meeting_id = ? AND a.kind = 'transcript' AND a.deleted_at IS NULL
      ORDER BY v.created_at DESC, v.version_no DESC`,
    [meetingId],
  );
}

function pickTranscriptVersion(m: MeetingRow, which: string | undefined): VersionRow | null {
  const versions = transcriptVersions(m.id);
  if (!versions.length) return null;
  if (which && which !== 'corrected' && which !== 'original') {
    const v = versions.find((x) => x.id === which);
    if (!v) throw notFound('Transcript version not found');
    return getVersion(v.id) ?? null;
  }
  if (which === 'original') {
    const originals = versions.filter((v) => ['engine', 'live', 'import'].includes(v.origin));
    const first = (originals.length ? originals : versions).at(-1)!;
    return getVersion(first.id) ?? null;
  }
  if (m.primary_transcript_version_id) {
    const v = getVersion(m.primary_transcript_version_id);
    if (v) return v;
  }
  const cur = currentVersion(m.id, 'transcript');
  return cur?.version ?? getVersion(versions[0].id) ?? null;
}

export function loadTranscript(m: MeetingRow, labels: (id: string | null) => string, opts: TranscriptOptions): TranscriptBundle | null {
  const v = pickTranscriptVersion(m, opts.version);
  if (!v) return null;
  const content = versionContent<TranscriptContent>(v);
  const channelLabels = new Map((content?.channels ?? []).map((c) => [c.id, c.label]));
  let segs = getSegments(v.id);
  if (opts.fromMs != null) segs = segs.filter((s) => s.endMs > opts.fromMs!);
  if (opts.toMs != null) segs = segs.filter((s) => s.startMs < opts.toMs!);
  let rows: ExportRow[] = segs.map((s) => ({
    segKey: s.segKey,
    startMs: s.startMs,
    endMs: s.endMs,
    speakerId: s.speakerId,
    speaker: labels(s.speakerId),
    channelId: s.channelId,
    channel: s.channelId ? (channelLabels.get(s.channelId) ?? null) : null,
    text: s.text,
    words: s.words,
    confidence: s.confidence ?? null,
  }));
  if (opts.paragraphs) rows = mergeParagraphs(rows);
  return {
    versionId: v.id,
    versionNo: v.version_no,
    label: v.label ?? `Version ${v.version_no}`,
    engine: v.engine ?? content?.engine ?? null,
    kind: content?.kind ?? v.origin,
    language: content?.language ?? m.language,
    channels: content?.channels ?? [],
    rows,
  };
}

/** Consecutive lines by the same speaker on the same channel become one paragraph. */
export function mergeParagraphs(rows: ExportRow[], maxGapMs = 2500): ExportRow[] {
  const out: ExportRow[] = [];
  for (const r of rows) {
    const prev = out.at(-1);
    if (prev && prev.speakerId === r.speakerId && prev.channelId === r.channelId && r.startMs - prev.endMs <= maxGapMs) {
      prev.endMs = Math.max(prev.endMs, r.endMs);
      prev.text = `${prev.text} ${r.text}`.trim();
      prev.words = prev.words && r.words ? [...prev.words, ...r.words] : undefined;
    } else {
      out.push({ ...r });
    }
  }
  return out;
}

export function loadNotes(m: MeetingRow, which: 'current' | 'published' = 'current'): { versionId: string; content: NotesContent } | null {
  const cur = currentVersion(m.id, 'notes');
  if (!cur) return null;
  const vid = which === 'published' ? cur.artifact.published_version_id : cur.artifact.current_version_id;
  if (!vid) return null;
  const v = getVersion(vid);
  const content = versionContent<NotesContent>(v);
  return content && v ? { versionId: v.id, content } : null;
}

export interface ActionRow {
  id: string;
  category: string;
  title: string;
  detail: string | null;
  owner_speaker_id: string | null;
  owner_display: string | null;
  due_text: string | null;
  status: string;
  evidence_json: string;
}

export function loadActions(m: MeetingRow): ActionRow[] {
  return db().all<ActionRow>(
    `SELECT id, category, title, detail, owner_speaker_id, owner_display, due_text, status, evidence_json
       FROM action_items WHERE meeting_id = ? AND owner_id = ? AND status <> 'dismissed' ORDER BY created_at`,
    [m.id, m.owner_id],
  );
}

export function actionEvidenceKeys(a: Pick<ActionRow, 'evidence_json'>): string[] {
  try {
    const ev = JSON.parse(a.evidence_json) as { segKey?: string }[];
    return ev.map((e) => e.segKey).filter((k): k is string => !!k);
  } catch {
    return [];
  }
}

export interface KeyMoment {
  tMs: number;
  label: string;
  excerpt: string;
}

/** Key moments digest — built ONLY from Bookmarks (APP01-F023.4). */
export function loadKeyMoments(m: MeetingRow, transcript: TranscriptBundle | null): KeyMoment[] {
  const bookmarks = listAnchors(m.id, m.owner_id, ['bookmark']);
  return bookmarks.map((b) => {
    const t = b.t_ms ?? 0;
    const row = transcript?.rows.find((r) => r.startMs <= t && r.endMs >= t) ?? transcript?.rows.find((r) => r.startMs >= t);
    const raw = row?.text ?? '';
    const excerpt = raw.length > 140 ? `${raw.slice(0, 137).trimEnd()}…` : raw;
    return { tMs: t, label: b.label?.trim() || b.category?.trim() || 'Bookmark', excerpt };
  });
}

export interface UserNote {
  tMs: number | null;
  label: string;
  note: string;
}

/**
 * "Eligible user notes" (APP01-F023.1) = notes the owner wrote on their own bookmarks, pins and saved
 * passages. Private My Thoughts / Personal Summaries are NOT user notes (separate opt-in).
 */
export function loadUserNotes(m: MeetingRow): UserNote[] {
  return listAnchors(m.id, m.owner_id, ['bookmark', 'saved_passage', 'pin'])
    .filter((a) => a.note && a.note.trim())
    .map((a) => ({ tMs: a.t_ms, label: a.label?.trim() || a.type.replace('_', ' '), note: a.note!.trim() }));
}

export interface Thought {
  id: string;
  tMs: number | null;
  title: string | null;
  body: string;
  createdAt: number;
}

/** My Thoughts — loaded ONLY when the owner explicitly opts in (never automatically, APP01-F023). */
export function loadThoughts(m: MeetingRow): Thought[] {
  return db()
    .all<{ id: string; t_ms: number | null; title: string | null; body: string; created_at: number }>(
      `SELECT id, t_ms, title, body, created_at FROM personal_notes
        WHERE owner_id = ? AND meeting_id = ? AND kind = 'my_thought' AND deleted_at IS NULL
        ORDER BY COALESCE(t_ms, 0), created_at`,
      [m.owner_id, m.id],
    )
    .map((r) => ({ id: r.id, tMs: r.t_ms, title: r.title, body: r.body, createdAt: r.created_at }));
}
