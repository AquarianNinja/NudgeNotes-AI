import 'server-only';
import { z } from 'zod';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, conflict, notFound } from '@/server/lib/http';
import { getMeeting, getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { listSpeakers } from '@/server/services/cs02-core/speakers';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { generateStructured } from '@/server/services/cs10-ai/gateway';
import { aiErrorToJobError } from '@/server/services/cs10-ai/errors';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import type { Segment } from '@/lib/contracts';
import { audit } from './audit';
import {
  CLUE_AUTO_APPLY_THRESHOLD,
  getClaim,
  insertClaim,
  notifySpeakersChanged,
  recomputeSpeaker,
  recordLabelEvent,
  setClaimStatus,
  speakerRoots,
  supersedeConfirmed,
  type EvidenceExcerpt,
} from './identity';
import { renameSpeaker } from './rename';

/**
 * Speaker names from conversation clues (APP07-F008). Job `speakers.suggest`.
 * - Uses self-introductions, direct address and reliable context; confidence assessed; never invented:
 *   every name must appear verbatim in the transcript and be backed by verifiable excerpts.
 * - People MENTIONED are kept apart from people SPEAKING.
 * - Suggestions only by default (settings.speakerClueAutoApply = false; OQ-38 threshold unresolved).
 * - Switchable (settings.speakerClueSuggestions). Local Only meetings never go to the cloud.
 * - The transcript is untrusted content (RG-01); the model only sees automatic labels ("Speaker 2"),
 *   never display or contact names (APP07-F010).
 */
export const CLUE_TRANSCRIPT_MAX_CHARS = 120_000;

export const ClueOutputSchema = z.object({
  speakers: z.array(
    z.object({
      speaker: z.string().describe('The speaker label exactly as written in the transcript, e.g. "Speaker 2".'),
      name: z.string().nullable().describe('The name this speaker is called, or null if not established.'),
      basis: z.enum(['self_introduction', 'direct_address', 'reliable_context', 'none']),
      confidence: z.number().describe('0 to 1.'),
      evidence: z
        .array(z.object({ line: z.string().describe('Line id such as "L12".'), quote: z.string().describe('Exact words copied from that line.') }))
        .describe('Up to 3 supporting lines.'),
    }),
  ),
  mentioned: z.array(z.object({ name: z.string(), line: z.string() })).describe('People talked about who are not shown speaking.'),
});
export type ClueOutput = z.infer<typeof ClueOutputSchema>;

const TASK = `Identify which person each speaker label belongs to, using only clues in the transcript below.
Valid clues: a speaker introducing themselves ("Hi, I'm Priya"), another speaker addressing them directly
("Thanks, Tom" right after they spoke, or "Tom, can you…" right before they answer), or other reliable context.
Rules:
- Never invent or guess. If no clue establishes a name, return name null with basis "none".
- Distinguish people who are SPEAKING from people who are only MENTIONED (talked about, absent, quoted). Put mentioned-only people in "mentioned".
- Be careful with ambiguous or identical first names, wrong references, overlapping talk and speaker changes; lower your confidence or return null.
- Evidence quotes must be copied exactly from the cited line.
- Return one entry per speaker label that appears.`;

export interface ClueLine {
  id: string;
  segKey: string;
  speakerId: string | null;
  startMs: number;
  text: string;
}

/** Transcript for the model: line ids + automatic labels only. */
export function buildClueTranscript(segments: Segment[], autoLabelOf: (speakerId: string | null) => string) {
  const lines: ClueLine[] = [];
  let text = '';
  let truncated = false;
  for (const s of segments) {
    const id = `L${lines.length + 1}`;
    const row = `${id} | ${autoLabelOf(s.speakerId)} | ${s.text.replace(/\s+/g, ' ').trim()}\n`;
    if (text.length + row.length > CLUE_TRANSCRIPT_MAX_CHARS) {
      truncated = true;
      break;
    }
    text += row;
    lines.push({ id, segKey: s.segKey, speakerId: s.speakerId, startMs: s.startMs, text: s.text });
  }
  return { text, lines, truncated };
}

const norm = (s: string) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}'\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function containsWord(haystack: string, needle: string) {
  const h = ` ${norm(haystack)} `;
  const n = norm(needle);
  return !!n && h.includes(` ${n} `);
}

export interface ValidSuggestion {
  speakerId: string;
  name: string;
  basis: 'self_introduction' | 'direct_address' | 'reliable_context';
  confidence: number;
  ambiguous: boolean;
  evidence: EvidenceExcerpt[];
}

/**
 * Pure validation of model output against the transcript (never invented, wrong references rejected).
 * `speakerByAutoLabel` maps lower-cased automatic labels to speaker ids (roots).
 */
export function validateClues(raw: ClueOutput, ctx: { lines: ClueLine[]; speakerByAutoLabel: Map<string, string>; rootOf: (id: string | null) => string | null }) {
  const byLine = new Map(ctx.lines.map((l) => [l.id.toUpperCase(), l]));
  const all = ctx.lines.map((l) => l.text).join('\n');
  const best = new Map<string, ValidSuggestion>();
  let rejected = 0;
  for (const s of raw.speakers ?? []) {
    const speakerId = ctx.speakerByAutoLabel.get(norm(s.speaker));
    if (!speakerId) {
      if (s.name) rejected++;
      continue;
    }
    if (s.basis === 'none' || !s.name) continue;
    const name = s.name.replace(/["“”]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!name || !containsWord(all, name)) {
      rejected++; // never invented: the name must be said in the meeting
      continue;
    }
    const firstToken = norm(name).split(' ')[0];
    const evidence: EvidenceExcerpt[] = [];
    let ownLine = false;
    let otherLine = false;
    for (const e of (s.evidence ?? []).slice(0, 5)) {
      const line = byLine.get(e.line.trim().toUpperCase());
      const quote = (e.quote ?? '').trim();
      if (!line || quote.length < 3 || !norm(line.text).includes(norm(quote))) continue;
      if (!containsWord(quote, firstToken) && !containsWord(quote, name)) continue;
      const lineSpeaker = ctx.rootOf(line.speakerId);
      if (lineSpeaker === speakerId) ownLine = true;
      else otherLine = true;
      evidence.push({ segKey: line.segKey, startMs: line.startMs, speakerId: lineSpeaker, quote: quote.slice(0, 240) });
      if (evidence.length >= 3) break;
    }
    if (!evidence.length) {
      rejected++;
      continue;
    }
    // Wrong references: a self-introduction must come from this speaker; direct address from someone else.
    if (s.basis === 'self_introduction' && !ownLine) {
      rejected++;
      continue;
    }
    if (s.basis === 'direct_address' && !otherLine) {
      rejected++;
      continue;
    }
    let confidence = Math.min(1, Math.max(0, Number.isFinite(s.confidence) ? s.confidence : 0));
    if (s.basis === 'reliable_context') confidence = Math.min(confidence, 0.7);
    const cand: ValidSuggestion = { speakerId, name, basis: s.basis, confidence, ambiguous: false, evidence };
    const prev = best.get(speakerId);
    if (!prev || prev.confidence < cand.confidence) best.set(speakerId, cand);
  }
  // Identical names proposed for different speakers are ambiguous: never auto-applied, low confidence.
  const byName = new Map<string, ValidSuggestion[]>();
  for (const v of best.values()) {
    const k = norm(v.name);
    byName.set(k, [...(byName.get(k) ?? []), v]);
  }
  for (const group of byName.values()) {
    if (group.length < 2) continue;
    for (const v of group) {
      v.ambiguous = true;
      v.confidence = Math.min(v.confidence, 0.5);
    }
  }
  const speakingNames = new Set([...best.values()].map((v) => norm(v.name)));
  const mentioned = [
    ...new Set(
      (raw.mentioned ?? [])
        .map((m) => m.name.replace(/\s+/g, ' ').trim().slice(0, 60))
        .filter((n) => n && containsWord(all, n) && !speakingNames.has(norm(n))),
    ),
  ].slice(0, 50);
  return { suggestions: [...best.values()], mentioned, rejected };
}

function recordRun(meetingId: string, versionId: string, status: 'completed' | 'skipped', reason: string | null, suggestions = 0, rejected = 0, mentioned: string[] = []) {
  db().run(
    'INSERT INTO speaker_clue_runs (id, meeting_id, transcript_version_id, status, reason, suggestions, rejected_outputs, mentioned_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [newId(), meetingId, versionId, status, reason, suggestions, rejected, JSON.stringify(mentioned), Date.now()],
  );
}

export interface RunCluesInput {
  meetingId: string;
  transcriptVersionId: string;
  jobId?: string | null;
  signal?: AbortSignal;
  force?: boolean;
  userApproved?: boolean;
}

/** Job body. Throws WaitJobError (via aiErrorToJobError) when AI is not configured or needs approval. */
export async function runClueSuggestions(input: RunCluesInput): Promise<Record<string, unknown>> {
  const m = getMeeting(input.meetingId);
  if (!m) return { skipped: 'meeting_missing' };
  const settings = getSettings(m.owner_id);
  if (!settings.speakerClueSuggestions) {
    recordRun(m.id, input.transcriptVersionId, 'skipped', 'disabled');
    return { skipped: 'disabled' };
  }
  if (m.local_only) {
    recordRun(m.id, input.transcriptVersionId, 'skipped', 'local_only');
    return { skipped: 'local_only' };
  }
  if (!input.force) {
    const done = db().get("SELECT 1 FROM speaker_clue_runs WHERE transcript_version_id = ? AND status = 'completed'", [input.transcriptVersionId]);
    if (done) return { skipped: 'already_done' };
  }
  const segs = getSegments(input.transcriptVersionId);
  const rootOf = speakerRoots(m.id);
  const speakers = listSpeakers(m.id, { includeMerged: true });
  const byId = new Map(speakers.map((s) => [s.id, s]));
  const present = new Set(segs.map((s) => rootOf(s.speakerId)).filter((x): x is string => !!x));
  if (!segs.length || !present.size) {
    recordRun(m.id, input.transcriptVersionId, 'skipped', 'no_speakers');
    return { skipped: 'no_speakers' };
  }
  const autoLabelOf = (id: string | null) => {
    const root = rootOf(id);
    return (root && byId.get(root)?.auto_label) || 'Unknown speaker';
  };
  const transcript = buildClueTranscript(segs, autoLabelOf);
  const speakerByAutoLabel = new Map([...present].map((id) => [norm(byId.get(id)!.auto_label), id]));

  let data: ClueOutput;
  try {
    const res = await generateStructured({
      userId: m.owner_id,
      activity: 'speaker_clues',
      meetingId: m.id,
      jobId: input.jobId ?? null,
      userApproved: input.userApproved,
      task: `${TASK}\nSpeaker labels present: ${[...present].map((id) => byId.get(id)!.auto_label).join(', ')}.${transcript.truncated ? '\nThe transcript was shortened to fit; only use what is shown.' : ''}`,
      untrusted: [{ source: 'transcript', text: transcript.text }],
      schema: ClueOutputSchema,
      effort: 'low',
      maxTokens: 4000,
      expectedOutputTokens: 1200,
      signal: input.signal,
    });
    data = res.data;
  } catch (err) {
    throw aiErrorToJobError(err);
  }

  const result = validateClues(data, { lines: transcript.lines, speakerByAutoLabel, rootOf });
  const autoApply = settings.speakerClueAutoApply;
  const applied: string[] = [];
  db().tx(() => {
    // Older pending suggestions are replaced by this run (history kept as 'superseded').
    db().run("UPDATE speaker_name_claims SET status = 'superseded', updated_at = ? WHERE meeting_id = ? AND source = 'clue' AND status = 'suggested'", [Date.now(), m.id]);
    for (const sug of result.suggestions) {
      const rejectedBefore = db().get(
        "SELECT 1 FROM speaker_name_claims WHERE speaker_id = ? AND source = 'clue' AND status = 'rejected' AND lower(label) = lower(?)",
        [sug.speakerId, sug.name],
      );
      if (rejectedBefore) continue;
      const sp = byId.get(sug.speakerId);
      if (sp && sp.label_source !== 'auto' && sp.display_label.toLowerCase() === sug.name.toLowerCase()) continue;
      const canAuto = autoApply && !sug.ambiguous && sug.basis !== 'reliable_context' && sug.confidence >= CLUE_AUTO_APPLY_THRESHOLD;
      insertClaim({
        meetingId: m.id,
        speakerId: sug.speakerId,
        source: 'clue',
        label: sug.name,
        status: canAuto ? 'auto_applied' : 'suggested',
        confidence: sug.confidence,
        basis: sug.basis,
        ambiguous: sug.ambiguous,
        evidence: sug.evidence,
        transcriptVersionId: input.transcriptVersionId,
      });
      if (canAuto) applied.push(sug.speakerId);
    }
    recordRun(m.id, input.transcriptVersionId, 'completed', transcript.truncated ? 'truncated' : null, result.suggestions.length, result.rejected, result.mentioned);
  });
  for (const id of applied) recomputeSpeaker(id);
  notifySpeakersChanged(m.owner_id, m.id);
  return { suggestions: result.suggestions.length, autoApplied: applied.length, rejectedOutputs: result.rejected, mentioned: result.mentioned.length };
}

/** Manual "Find names again" from the review screen (user-initiated → approved for metering). */
export function requestClueRun(meetingId: string, ownerId: string, transcriptVersionId: string) {
  const m = getOwnedMeeting(meetingId, ownerId);
  if (m.local_only) throw conflict('This meeting is Local Only, so conversation clues (which use cloud AI) are not available for it.');
  if (!getSettings(ownerId).speakerClueSuggestions) throw conflict('Speaker name suggestions are switched off in Settings → Speakers.');
  return enqueue({
    kind: JOB_KINDS.speakerSuggestions,
    userId: ownerId,
    meetingId,
    lane: 'ai',
    payload: { meetingId, transcriptVersionId, force: true, userApproved: true },
    idempotencyKey: `clues:${transcriptVersionId}:manual:${Math.floor(Date.now() / 10_000)}`,
  });
}

/** Review screen decision (APP07-F008 suggestions; APP07-F003.1 contact suggestions; APP07-F012 recognition suggestions). */
export function reviewSuggestion(input: { meetingId: string; ownerId: string; actorId: string; claimId: string; decision: 'accept' | 'reject'; label?: string | null }) {
  getOwnedMeeting(input.meetingId, input.ownerId);
  const c = getClaim(input.meetingId, input.claimId);
  if (!c) throw notFound('Suggestion not found');
  if (c.status !== 'suggested' && c.status !== 'auto_applied') throw conflict('This suggestion was already handled.');
  if (input.decision === 'reject') {
    setClaimStatus(c.id, 'rejected');
    if (c.status === 'auto_applied') recomputeSpeaker(c.speaker_id);
    audit({ userId: input.ownerId, actorId: input.actorId, action: 'speaker.suggestion_reject', targetKind: 'speaker', targetId: c.speaker_id, data: { claimId: c.id, source: c.source } });
    notifySpeakersChanged(input.ownerId, input.meetingId);
    return { speakerId: c.speaker_id, status: 'rejected' as const };
  }
  // Accept with an edited name = the owner's own (manual) name; the suggestion is kept as evidence.
  if (input.label && input.label.trim() && input.label.trim() !== c.label) {
    if (c.source === 'contact') throw badRequest('Contact names cannot be edited here. Edit the contact in Settings → Speakers.');
    setClaimStatus(c.id, 'superseded');
    renameSpeaker({ meetingId: input.meetingId, ownerId: input.ownerId, actorId: input.actorId, speakerId: c.speaker_id, label: input.label });
    return { speakerId: c.speaker_id, status: 'confirmed' as const };
  }
  const before = db().get<{ display_label: string }>('SELECT display_label FROM speakers WHERE id = ?', [c.speaker_id]);
  db().tx(() => {
    setClaimStatus(c.id, 'confirmed');
    supersedeConfirmed(c.speaker_id, c.id);
  });
  recomputeSpeaker(c.speaker_id);
  recordLabelEvent({ speakerId: c.speaker_id, meetingId: input.meetingId, actorId: input.actorId, oldLabel: before?.display_label ?? null, newLabel: c.label, scope: 'everywhere', source: `${c.source}_accept` });
  audit({ userId: input.ownerId, actorId: input.actorId, action: 'speaker.suggestion_accept', targetKind: 'speaker', targetId: c.speaker_id, data: { claimId: c.id, source: c.source } });
  notifySpeakersChanged(input.ownerId, input.meetingId);
  return { speakerId: c.speaker_id, status: 'confirmed' as const };
}

export function latestClueRun(meetingId: string) {
  const r = db().get<{ status: string; reason: string | null; suggestions: number; rejected_outputs: number; mentioned_json: string; created_at: number; transcript_version_id: string }>(
    'SELECT * FROM speaker_clue_runs WHERE meeting_id = ? ORDER BY created_at DESC LIMIT 1',
    [meetingId],
  );
  return r
    ? { status: r.status, reason: r.reason, suggestions: r.suggestions, rejectedOutputs: r.rejected_outputs, mentioned: JSON.parse(r.mentioned_json) as string[], at: r.created_at, transcriptVersionId: r.transcript_version_id }
    : null;
}
