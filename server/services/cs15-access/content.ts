import 'server-only';
import fs from 'node:fs';
import { db } from '@/server/db';
import type { MeetingRow } from '@/server/services/cs02-core/meetings';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { findArtifact, getArtifact, getVersion, versionContent, type ArtifactRow, type VersionRow } from '@/server/services/cs02-core/versioning';
import { getSegments } from '@/server/services/cs02-core/segments';
import { listSpeakers, speakerMap } from '@/server/services/cs02-core/speakers';
import { absolutePath, type MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import { eventForMeeting } from '@/server/services/cs13-calendar/now';
import type { NotesContent, NoteItem, NoteSection } from '@/lib/contracts';
import { resolveSpeakerTokens } from '@/components/notes/tokens';
import { SHAREABLE_PARTS } from './config';
import type { AccessDecision, SharePart } from './policy';
import type { PartReadiness, PublicSummaryView, RecipientView, ViewerItem, ViewerSection } from './types';

/**
 * Recipient content builder (APP07-F035). Recipients ALWAYS get the PUBLISHED notes version
 * (artifacts.published_version_id) and the published / primary transcript — never drafts, never the
 * owner's current working copy. Each part is built independently so one part never leaks another (APP07-F032).
 */

// ───────────── Published sources ─────────────

export function publishedNotes(meetingId: string): { artifact: ArtifactRow; version: VersionRow; content: NotesContent } | null {
  const art = findArtifact(meetingId, 'notes');
  if (!art?.published_version_id) return null;
  const v = getVersion(art.published_version_id);
  // Drafts are never visible to recipients, even if a published pointer were mis-set (APP07-F043).
  if (!v || v.artifact_id !== art.id || v.is_draft) return null;
  const content = versionContent<NotesContent>(v);
  if (!content || typeof content !== 'object') return null;
  return { artifact: art, version: v, content };
}

export function publishedTranscript(meetingId: string): { version: VersionRow } | null {
  const m = getMeeting(meetingId);
  if (!m) return null;
  const art = findArtifact(meetingId, 'transcript');
  const versionId = art?.published_version_id ?? m.primary_transcript_version_id;
  if (!versionId) return null;
  const v = getVersion(versionId);
  if (!v || v.is_draft) return null;
  const owner = getArtifact(v.artifact_id);
  if (!owner || owner.meeting_id !== meetingId || owner.kind !== 'transcript') return null;
  return { version: v };
}

/** Audio for recipients: redacted if a redaction exists, else the canonical mix. Raw originals are never served. */
export function shareableAudio(meetingId: string): MediaAssetRow | null {
  const row = db().get<MediaAssetRow>(
    `SELECT * FROM media_assets WHERE meeting_id = ? AND role IN ('redacted','canonical') AND mime LIKE 'audio/%'
      ORDER BY CASE role WHEN 'redacted' THEN 0 ELSE 1 END, created_at DESC LIMIT 1`,
    [meetingId],
  );
  if (!row) return null;
  try {
    return fs.existsSync(absolutePath(row.path)) ? row : null;
  } catch {
    return null;
  }
}

function actionItems(content: NotesContent): NoteItem[] {
  const out: NoteItem[] = [];
  for (const s of content.sections ?? []) for (const it of s.items ?? []) if (it.kind === 'action') out.push(it);
  return out;
}

/** Honest per-part readiness (unfinished outputs are never shared as complete — APP07-F033.2). */
export function partReadiness(meetingId: string): Record<SharePart, PartReadiness> {
  const notes = publishedNotes(meetingId);
  const transcript = publishedTranscript(meetingId);
  const audio = shareableAudio(meetingId);
  const notesMsg = 'Notes have not been published yet.';
  return {
    summary: notes?.content.summary?.trim() ? { ready: true, message: `Published version ${notes.version.version_no}` } : { ready: false, message: notes ? 'The published notes have no summary.' : notesMsg },
    notes: notes && (notes.content.sections ?? []).length ? { ready: true, message: `Published version ${notes.version.version_no}` } : { ready: false, message: notes ? 'The published notes have no detailed sections.' : notesMsg },
    actions: notes ? { ready: true, message: `${actionItems(notes.content).length} action items in the published notes` } : { ready: false, message: notesMsg },
    transcript: transcript ? { ready: true, message: `Transcript version ${transcript.version.version_no}` } : { ready: false, message: 'No published transcript yet.' },
    audio: audio ? { ready: true, message: audio.role === 'redacted' ? 'Redacted audio' : 'Meeting audio' } : { ready: false, message: 'Shareable audio is not ready.' },
  };
}

export function readyParts(meetingId: string): SharePart[] {
  const r = partReadiness(meetingId);
  return SHAREABLE_PARTS.filter((p) => r[p].ready);
}

// ───────────── Name privacy (APP07-F032.1) ─────────────

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Replace owner-only (private contact) speaker names with their shareable label in AI-written text.
 * Private contact names are never shared, even when the notes generator wrote them into prose.
 */
export function makeNameScrubber(meetingId: string): (text: string) => string {
  const rules: { re: RegExp; to: string }[] = [];
  for (const s of listSpeakers(meetingId, { includeMerged: true })) {
    const name = s.display_label?.trim();
    if (s.label_visibility !== 'owner_only' || !name || name.length < 2 || name === s.auto_label) continue;
    rules.push({ re: new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegex(name)}(?![\\p{L}\\p{N}])`, 'giu'), to: s.auto_label });
  }
  rules.sort((a, b) => b.re.source.length - a.re.source.length);
  if (!rules.length) return (t) => t;
  return (text: string) => rules.reduce((acc, r) => acc.replace(r.re, r.to), text ?? '');
}

const escapeMd = (s: string) => s.replace(/([\\`*_[\]<>#|])/g, '\\$1');

export interface RecipientText {
  /** Plain-text fields (item text, titles): speaker tokens → shareable labels, private names scrubbed. */
  plain: (t: string) => string;
  /** Markdown fields (summary, section bodies): same, with labels Markdown-escaped. */
  md: (t: string) => string;
}

/**
 * Resolve `{{speaker:<id>}}` tokens for the RECIPIENT audience (APP01-F017.1, APP07-F032.1) and scrub
 * owner-only contact names from prose. Speaker ids never leave the server in recipient payloads.
 */
export function recipientText(meetingId: string, labels = speakerMap(meetingId, 'recipient')): RecipientText {
  const scrub = makeNameScrubber(meetingId);
  return {
    plain: (t) => scrub(resolveSpeakerTokens(t ?? '', (id) => labels.get(id)?.label, 'a speaker')),
    md: (t) => scrub(resolveSpeakerTokens(t ?? '', (id) => {
      const l = labels.get(id)?.label;
      return l === undefined ? undefined : escapeMd(l);
    }, 'a speaker')),
  };
}

// ───────────── Builders ─────────────

function toViewerItem(it: NoteItem, labels: Map<string, { label: string; color: number }>, tx: RecipientText, withEvidence: boolean): ViewerItem {
  const owner = it.ownerSpeakerId ? (labels.get(it.ownerSpeakerId)?.label ?? null) : it.ownerText ? tx.plain(it.ownerText) : null;
  return {
    id: it.id,
    kind: it.kind,
    text: tx.plain(it.text),
    owner,
    due: it.due ?? null,
    status: it.status ?? null,
    ...(withEvidence ? { evidence: (it.evidence ?? []).map((e) => ({ startMs: e.startMs, endMs: e.endMs })) } : {}),
  };
}

function ownerName(m: MeetingRow) {
  return db().get<{ display_name: string }>('SELECT display_name FROM users WHERE id = ?', [m.owner_id])?.display_name ?? 'The owner';
}

export interface BuildOpts {
  /** Viewer holds a named (invitation) grant — may see the recipient list (APP07-F032.1). */
  namedInvitee: boolean;
  preview: boolean;
  expiresAt: number | null;
  recipients: () => { name: string; email: string; external: boolean }[];
  /** Parts with a download right (computed per part by the policy engine). */
  downloadable?: SharePart[];
}

export function buildRecipientView(m: MeetingRow, decision: AccessDecision, opts: BuildOpts): RecipientView {
  const parts = new Set(decision.parts);
  const labels = speakerMap(m.id, 'recipient');
  const tx = recipientText(m.id, labels);
  const transcriptLevel = parts.has('transcript');
  const view: RecipientView = {
    meeting: { id: m.id, title: m.title, startedAt: m.started_at, durationMs: m.duration_ms, language: m.language, ownerName: ownerName(m) },
    access: {
      parts: decision.parts,
      rights: decision.rights,
      via: decision.via,
      onlineOnly: !!decision.onlineOnly,
      expiresAt: opts.expiresAt,
      downloadable: decision.onlineOnly ? [] : (opts.downloadable ?? []).filter((p) => parts.has(p)),
      preview: opts.preview,
    },
    participants: [],
    recipients: null,
  };

  const notes = parts.has('summary') || parts.has('notes') || parts.has('actions') ? publishedNotes(m.id) : null;
  const notReady = { status: 'unavailable' as const, message: 'The owner has not published notes for this meeting yet.' };

  if (parts.has('summary')) {
    view.summary = notes?.content.summary?.trim() ? { status: 'ready', data: { text: tx.md(notes.content.summary), versionNo: notes.version.version_no } } : notReady;
  }
  if (parts.has('notes')) {
    if (!notes) view.notes = notReady;
    else {
      const sections: ViewerSection[] = [];
      for (const s of notes.content.sections ?? []) {
        // Sharing one part never exposes another: summary and actions sections travel only with their own parts.
        if (s.kind === 'summary' && !parts.has('summary')) continue;
        if (s.kind === 'actions' && !parts.has('actions')) continue;
        const items = (s.items ?? []).filter((it) => it.kind !== 'action' || parts.has('actions'));
        sections.push(sectionFor(s, items, labels, tx, transcriptLevel));
      }
      view.notes = { status: 'ready', data: { templateName: notes.content.templateName ?? 'Notes', sections, versionNo: notes.version.version_no } };
    }
  }
  if (parts.has('actions')) {
    view.actions = notes ? { status: 'ready', data: { items: actionItems(notes.content).map((it) => toViewerItem(it, labels, tx, transcriptLevel)) } } : notReady;
  }
  if (parts.has('transcript')) {
    const t = publishedTranscript(m.id);
    view.transcript = t
      ? {
          status: 'ready',
          data: {
            language: m.language,
            // Speaker labels resolved for the RECIPIENT audience: owner-only contact names become "Speaker N".
            segments: getSegments(t.version.id).map((s) => ({
              id: s.id,
              startMs: s.startMs,
              endMs: s.endMs,
              speaker: s.speakerId ? (labels.get(s.speakerId) ?? null) : null,
              text: s.text,
            })),
          },
        }
      : { status: 'unavailable', message: 'The transcript has not been published yet.' };
  }
  if (parts.has('audio')) {
    const a = shareableAudio(m.id);
    view.audio = a ? { status: 'ready', data: { durationMs: a.duration_ms ?? m.duration_ms ?? null, mime: a.mime } } : { status: 'unavailable', message: 'Audio is not available yet.' };
  }

  // APP07-F032.1 identity detail by access level.
  const seen = new Set<string>();
  for (const s of listSpeakers(m.id)) {
    const label = labels.get(s.id)?.label;
    if (label && !seen.has(label)) {
      seen.add(label);
      view.participants.push({ label });
    }
  }
  if (transcriptLevel) {
    for (const a of eventForMeeting(m.id)?.attendees ?? []) {
      view.participants.push({ label: a.name?.trim() || a.email, email: a.email });
    }
  }
  if (opts.namedInvitee || opts.preview) {
    view.recipients = opts.recipients().map((r) => (transcriptLevel ? r : { name: r.name, external: r.external }));
  }
  return view;
}

function sectionFor(s: NoteSection, items: NoteItem[], labels: Map<string, { label: string; color: number }>, tx: RecipientText, withEvidence: boolean): ViewerSection {
  return {
    key: s.key,
    title: tx.plain(s.title),
    kind: s.kind,
    markdown: tx.md(s.markdown ?? ''),
    ...(items.length ? { items: items.map((it) => toViewerItem(it, labels, tx, withEvidence)) } : {}),
  };
}

/** Public link payload: SUMMARY ONLY. No speakers, participants, transcript, audio or detailed notes (APP07-F031). */
export function buildPublicSummary(m: MeetingRow): PublicSummaryView | null {
  const notes = publishedNotes(m.id);
  if (!notes?.content.summary?.trim()) return null;
  return { meeting: { title: m.title, startedAt: m.started_at }, summary: recipientText(m.id).md(notes.content.summary), versionNo: notes.version.version_no };
}

/** Plain-text/Markdown rendering of a recipient view, for permitted downloads. */
export function recipientMarkdown(view: RecipientView, part: SharePart): string {
  const lines: string[] = [`# ${view.meeting.title}`, ''];
  const fmt = (ms: number) => {
    const t = Math.floor(ms / 1000);
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  };
  if (part === 'summary' && view.summary?.status === 'ready') lines.push('## Summary', '', view.summary.data.text);
  if (part === 'notes' && view.notes?.status === 'ready') {
    for (const s of view.notes.data.sections) {
      lines.push(`## ${s.title}`, '', s.markdown, '');
    }
  }
  if (part === 'actions' && view.actions?.status === 'ready') {
    lines.push('## Action items', '');
    for (const it of view.actions.data.items) lines.push(`- ${it.text}${it.owner ? ` — ${it.owner}` : ''}${it.due ? ` (due ${it.due})` : ''}`);
  }
  if (part === 'transcript' && view.transcript?.status === 'ready') {
    lines.push('## Transcript', '');
    for (const s of view.transcript.data.segments) lines.push(`[${fmt(s.startMs)}] ${s.speaker?.label ?? 'Speaker'}: ${s.text}`);
  }
  return lines.join('\n').trim() + '\n';
}
