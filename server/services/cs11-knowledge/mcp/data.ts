import 'server-only';
import { db } from '@/server/db';
import { getMeeting, parseTags, type MeetingRow } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { speakerMap } from '@/server/services/cs02-core/speakers';
import { findArtifact, getVersion, versionContent } from '@/server/services/cs02-core/versioning';
import type { NotesContent } from '@/lib/contracts';
import { formatClock } from '@/lib/format';
import { upcomingEvents } from '@/server/services/cs13-calendar/now';
import { listActions } from '@/server/services/cs12-actions/actions';
import { categoryLabel } from '@/components/actions/model';
import { stateLabel } from '@/lib/states';
import { effectiveTranscriptVersionId } from '../indexer';
import { searchLibrary } from '../search';

/**
 * Read-only data for MCP tools/resources (APP01-F077). Owner's own meetings only, never Local Only,
 * never discarded, never raw audio. Speaker labels use the recipient audience so contact-only names
 * never leave through integrations (APP07-F010).
 */
export function mcpMeeting(userId: string, meetingId: string): MeetingRow | null {
  const m = getMeeting(meetingId);
  if (!m || m.owner_id !== userId || m.lifecycle_state !== 'active' || m.local_only) return null;
  return m;
}

export function mcpListMeetings(userId: string, opts: { limit?: number; from?: number; to?: number; source?: string }) {
  const where = ["owner_id = ?", "lifecycle_state = 'active'", 'local_only = 0'];
  const params: (string | number)[] = [userId];
  if (opts.from) {
    where.push('COALESCE(started_at, created_at) >= ?');
    params.push(opts.from);
  }
  if (opts.to) {
    where.push('COALESCE(started_at, created_at) <= ?');
    params.push(opts.to);
  }
  if (opts.source) {
    where.push('source = ?');
    params.push(opts.source);
  }
  params.push(Math.min(Math.max(opts.limit ?? 25, 1), 100));
  return db()
    .all<MeetingRow>(`SELECT * FROM meetings WHERE ${where.join(' AND ')} ORDER BY COALESCE(started_at, created_at) DESC LIMIT ?`, params)
    .map((m) => ({
      meetingId: m.id,
      title: m.title,
      startedAt: m.started_at ? new Date(m.started_at).toISOString() : null,
      durationMinutes: Math.round(m.duration_ms / 60000),
      source: m.source,
      tags: parseTags(m),
      hasNotes: !!findArtifact(m.id, 'notes')?.current_version_id,
      hasTranscript: !!effectiveTranscriptVersionId(m),
    }));
}

function notesOf(m: MeetingRow) {
  const art = findArtifact(m.id, 'notes');
  return art?.current_version_id ? versionContent<NotesContent>(getVersion(art.current_version_id)) : null;
}

export function mcpSummary(m: MeetingRow) {
  const n = notesOf(m);
  return {
    meetingId: m.id,
    title: m.title,
    startedAt: m.started_at ? new Date(m.started_at).toISOString() : null,
    summary: n?.summary ?? null,
    note: n ? undefined : 'No AI notes have been generated for this meeting yet.',
  };
}

export function mcpNotes(m: MeetingRow) {
  const n = notesOf(m);
  return {
    meetingId: m.id,
    title: m.title,
    startedAt: m.started_at ? new Date(m.started_at).toISOString() : null,
    template: n?.templateName ?? null,
    summary: n?.summary ?? null,
    sections: (n?.sections ?? []).map((s) => ({ title: s.title, markdown: s.markdown })),
    notEstablished: n?.notEstablished ?? [],
    note: n ? undefined : 'No AI notes have been generated for this meeting yet.',
  };
}

export function mcpNotesMarkdown(m: MeetingRow) {
  const n = mcpNotes(m);
  if (!n.sections.length && !n.summary) return `# ${m.title}\n\n_No AI notes yet._`;
  return [`# ${m.title}`, n.summary ? `## Summary\n\n${n.summary}` : '', ...n.sections.map((s) => `## ${s.title}\n\n${s.markdown}`)].filter(Boolean).join('\n\n');
}

export function mcpTranscript(m: MeetingRow, opts: { fromMs?: number; toMs?: number; maxSegments?: number }) {
  const v = effectiveTranscriptVersionId(m);
  if (!v) return { meetingId: m.id, title: m.title, segments: [], nextFromMs: null, note: 'This meeting has no transcript yet.' };
  const labels = speakerMap(m.id, 'recipient');
  const max = Math.min(Math.max(opts.maxSegments ?? 400, 1), 1000);
  const all = getSegments(v).filter((s) => !s.flags?.redacted && s.endMs >= (opts.fromMs ?? 0) && (opts.toMs == null || s.startMs <= opts.toMs));
  const page = all.slice(0, max);
  return {
    meetingId: m.id,
    title: m.title,
    segments: page.map((s) => ({ at: formatClock(s.startMs), startMs: s.startMs, speaker: s.speakerId ? (labels.get(s.speakerId)?.label ?? 'Speaker') : 'Speaker', text: s.text })),
    nextFromMs: all.length > max ? all[max].startMs : null,
  };
}

export function mcpTranscriptText(m: MeetingRow) {
  const t = mcpTranscript(m, { maxSegments: 1000 });
  return [`# ${m.title} — transcript`, ...t.segments.map((s) => `[${s.at}] ${s.speaker}: ${s.text}`), t.nextFromMs != null ? '\n…(truncated; use get_transcript with fromMs to continue)' : ''].join('\n');
}

export function mcpActions(userId: string, opts: { status?: 'open' | 'closed' | 'all'; meetingId?: string; limit?: number }) {
  const { items } = listActions(userId, { view: opts.status === 'closed' ? 'closed' : opts.status === 'all' ? 'all' : 'open', meetingId: opts.meetingId, limit: Math.min(opts.limit ?? 50, 200) }, { audience: 'recipient' });
  return items
    .filter((v) => !v.meeting || mcpMeeting(userId, v.meeting.id))
    .map((v) => ({
      actionId: v.id,
      title: v.title,
      detail: v.detail,
      category: categoryLabel(v.category),
      status: stateLabel('action', v.status).label,
      accepted: v.accepted,
      owner: v.owner.label,
      due: v.dueText ?? (v.dueAt ? new Date(v.dueAt).toISOString() : null),
      statedUrgency: v.statedUrgency,
      aiSuggestedPriority: v.aiPriority,
      meeting: v.meeting ? { meetingId: v.meeting.id, title: v.meeting.title } : null,
    }));
}

/** Minimal, privacy-safe calendar view (titles + times + attendee count; no emails). */
export function mcpUpcoming(userId: string, days: number) {
  return upcomingEvents(userId, Math.min(Math.max(days, 1), 14)).map((e) => ({
    title: e.title,
    startsAt: new Date(e.startsAt).toISOString(),
    endsAt: new Date(e.endsAt).toISOString(),
    attendeeCount: e.attendees.length,
    isOrganizer: e.isOrganizer,
    provider: e.provider,
  }));
}

export function mcpSearch(userId: string, q: string, opts: { exact?: boolean; limit?: number; scopes: Set<string> }) {
  const allowed = ['meeting_title'];
  if (opts.scopes.has('notes:read') || opts.scopes.has('summary:read')) allowed.push('notes');
  if (opts.scopes.has('transcript:read')) allowed.push('segment', 'saved_passage');
  if (opts.scopes.has('actions:read')) allowed.push('action');
  const res = searchLibrary(userId, {
    q,
    mode: opts.exact ? 'exact' : 'approximate',
    allowedDocKinds: allowed,
    includeShared: false,
    speakerAudience: 'recipient',
    limitGroups: Math.min(opts.limit ?? 10, 25),
    hitsPerGroup: 5,
  });
  const notesFull = opts.scopes.has('notes:read');
  return res.groups
    .filter((g) => g.meetingId && mcpMeeting(userId, g.meetingId))
    .map((g) => ({
      meetingId: g.meetingId,
      title: g.meetingTitle,
      startedAt: g.at ? new Date(g.at).toISOString() : null,
      hits: g.hits
        // summary:read without notes:read → summary docs only
        .filter((h) => h.docKind !== 'notes' || notesFull || h.docId.endsWith(':summary'))
        .map((h) => ({
          kind: h.docKind,
          at: h.tMs != null ? formatClock(h.tMs) : null,
          startMs: h.tMs,
          speaker: h.speaker,
          section: h.label,
          snippet: h.snippet.map((p) => (p.hit ? `**${p.text}**` : p.text)).join(''),
        })),
    }))
    .filter((g) => g.hits.length);
}
