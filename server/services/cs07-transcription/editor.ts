import 'server-only';
import { diffWords } from 'diff';
import { badRequest, notFound } from '@/server/lib/http';
import type { TranscriptContent } from '@/lib/contracts';
import { getOwnedMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { findArtifact, getVersion, versionContent } from '@/server/services/cs02-core/versioning';
import { getSegments } from '@/server/services/cs02-core/segments';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { recordCorrection } from '@/server/services/cs09-text/vocabulary';
import { storeTranscript } from './store';

/**
 * Transcript editor (APP01-F021): inline edits become a new tracked 'edit' version; the edited-from
 * version and every earlier version are preserved (X-09). `expectedCurrentVersionId` prevents silent
 * overwrites when another device or the pipeline added a version meanwhile (409 with the current id).
 * Word-level corrections feed personal vocabulary learning (APP01-F011 via CS-09 recordCorrection).
 */
export interface SegmentEdit {
  segKey: string;
  text: string;
}

/** Changed phrases between two texts, for vocabulary learning. Pure — exported for tests. */
export function correctionPairs(before: string, after: string): { before: string; after: string }[] {
  const parts = diffWords(before, after);
  const out: { before: string; after: string }[] = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.removed) {
      const next = parts[i + 1];
      if (next?.added) {
        const b = p.value.trim();
        const a = next.value.trim();
        if (b && a && b !== a && b.split(/\s+/).length <= 6 && a.split(/\s+/).length <= 6) out.push({ before: b, after: a });
        i++;
      }
    }
  }
  return out;
}

export function saveTranscriptEdits(input: { meetingId: string; userId: string; baseVersionId: string; expectedCurrentVersionId: string | null; edits: SegmentEdit[] }) {
  const m = getOwnedMeeting(input.meetingId, input.userId);
  const art = findArtifact(m.id, 'transcript');
  const base = getVersion(input.baseVersionId);
  if (!art || !base || base.artifact_id !== art.id) throw notFound('Transcript version not found');
  const content = versionContent<TranscriptContent>(base);
  const edits = new Map(input.edits.map((e) => [e.segKey, e.text.replace(/\s+/g, ' ').trim()]));
  const segs = getSegments(base.id);
  const keys = new Set(segs.map((s) => s.segKey));
  for (const k of edits.keys()) if (!keys.has(k)) throw badRequest('An edited line is not in this version', { segKey: k });

  let changed = 0;
  const corrections: { before: string; after: string }[] = [];
  const next = segs.map((s) => {
    const t = edits.get(s.segKey);
    if (t === undefined || t === s.text) return { ...s, speakerKey: null };
    if (!t) throw badRequest('A line cannot be empty. Keep at least one word.');
    changed++;
    corrections.push(...correctionPairs(s.text, t));
    return {
      ...s,
      speakerKey: null,
      text: t,
      // Word timings no longer match edited text; segment timing is kept.
      words: undefined,
      flags: { ...(s.flags ?? {}), edited: true },
    };
  });
  if (!changed) throw badRequest('No changes to save');

  const v = storeTranscript({
    meetingId: m.id,
    ownerId: m.owner_id,
    engine: base.engine ?? content?.engine ?? 'edit',
    kind: 'edit',
    origin: 'edit',
    language: content?.language ?? m.language,
    durationMs: content?.durationMs ?? m.duration_ms,
    segments: next.map((s) => ({
      segKey: s.segKey,
      channelId: s.channelId,
      speakerKey: null,
      speakerId: s.speakerId,
      startMs: s.startMs,
      endMs: s.endMs,
      text: s.text,
      words: s.words,
      confidence: s.confidence ?? null,
      flags: s.flags,
    })),
    createdBy: input.userId,
    sources: [{ kind: 'artifact_version', id: base.id }],
    label: `Edited from v${base.version_no}`,
    notes: [`${changed} line(s) edited by you. The original version v${base.version_no} is preserved.`],
    expectedCurrentVersionId: input.expectedCurrentVersionId,
    parentVersionId: base.id,
    handoff: 'none',
  });
  // The edit is the transcript to build on: re-index search, keep notes as they are (no automatic regeneration).
  updateMeeting(m.id, { primary_transcript_version_id: v.id });
  enqueue({ kind: JOB_KINDS.indexMeeting, userId: m.owner_id, meetingId: m.id, lane: 'maintenance', payload: { meetingId: m.id }, idempotencyKey: `index:${v.id}` });
  for (const c of corrections.slice(0, 50)) recordCorrection(input.userId, m.id, c.before, c.after);
  return { version: v, changed, corrections: corrections.length };
}
