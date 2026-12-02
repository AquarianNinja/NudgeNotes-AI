import 'server-only';
import { db } from '@/server/db';
import { notFound } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { listSpeakers } from '@/server/services/cs02-core/speakers';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { currentTranscriptVersionId } from '@/server/services/cs09-text/derive';
import { listClaims, speakerRoots, type EvidenceExcerpt } from './identity';
import { latestClueRun } from './clues';
import { identityReminder } from './warnings';
import { namingPlan } from './situations';
import { recognitionStatus } from './recognition';

/** Owner-only view model for the meeting Speakers tab (APP01-F016). Contact names appear here because the viewer is the owner. */
export function speakersOverview(meetingId: string, ownerId: string) {
  const m = getOwnedMeeting(meetingId, ownerId);
  const settings = getSettings(ownerId);
  const versionId = currentTranscriptVersionId(meetingId);
  const segs = versionId ? getSegments(versionId) : [];
  const rootOf = speakerRoots(meetingId);
  const stats = new Map<string, { lines: number; talkMs: number; firstMs: number }>();
  for (const s of segs) {
    const root = rootOf(s.speakerId);
    if (!root) continue;
    const st = stats.get(root) ?? { lines: 0, talkMs: 0, firstMs: s.startMs };
    st.lines++;
    st.talkMs += Math.max(0, s.endMs - s.startMs);
    st.firstMs = Math.min(st.firstMs, s.startMs);
    stats.set(root, st);
  }
  const all = listSpeakers(meetingId, { includeMerged: true });
  const active = all.filter((s) => !s.merged_into && stats.has(s.id)).sort((a, b) => stats.get(a.id)!.firstMs - stats.get(b.id)!.firstMs);
  const activeIds = new Set(active.map((s) => s.id));
  const unattributed = segs.filter((s) => !rootOf(s.speakerId)).length;
  const pending = listClaims(meetingId, { statuses: ['suggested', 'auto_applied'] }).filter((c) => activeIds.has(c.speaker_id));
  const job = db().get<{ status: string; wait_reason: string | null; last_error_code: string | null; last_error_hint: string | null; updated_at: number }>(
    "SELECT status, wait_reason, last_error_code, last_error_hint, updated_at FROM jobs WHERE meeting_id = ? AND kind = 'speakers.suggest' ORDER BY created_at DESC LIMIT 1",
    [meetingId],
  );
  const audio = db().get<{ id: string }>(
    "SELECT id FROM media_assets WHERE meeting_id = ? AND role IN ('canonical','enhanced','original','extracted') AND mime LIKE 'audio/%' ORDER BY CASE role WHEN 'canonical' THEN 0 WHEN 'enhanced' THEN 1 WHEN 'extracted' THEN 2 ELSE 3 END LIMIT 1",
    [meetingId],
  );
  return {
    meetingId,
    transcriptVersionId: versionId,
    localOnly: !!m.local_only,
    source: m.source,
    settings: {
      clueSuggestions: settings.speakerClueSuggestions,
      clueAutoApply: settings.speakerClueAutoApply,
      contactMatching: settings.contactMatchingEnabled,
      contactNameExportDefault: settings.contactNameExportDefault,
    },
    speakers: active.map((s) => ({
      id: s.id,
      label: s.display_label,
      autoLabel: s.auto_label,
      source: s.label_source,
      ownerOnly: s.label_visibility === 'owner_only',
      colorIndex: s.color_index,
      lines: stats.get(s.id)!.lines,
      talkMs: stats.get(s.id)!.talkMs,
      firstMs: stats.get(s.id)!.firstMs,
    })),
    merged: all
      .filter((s) => s.merged_into)
      .map((s) => ({ id: s.id, autoLabel: s.auto_label, label: s.display_label, mergedInto: rootOf(s.id) })),
    unattributedLines: unattributed,
    suggestions: pending.map((c) => ({
      id: c.id,
      speakerId: c.speaker_id,
      source: c.source,
      label: c.label,
      status: c.status,
      confidence: c.confidence,
      basis: c.basis,
      ambiguous: !!c.ambiguous,
      ownerOnly: c.visibility === 'owner_only',
      evidence: JSON.parse(c.evidence_json) as EvidenceExcerpt[],
    })),
    clueRun: latestClueRun(meetingId),
    clueJob: job ? { status: job.status, waitReason: job.wait_reason, errorCode: job.last_error_code, hint: job.last_error_hint, at: job.updated_at } : null,
    warning: identityReminder(meetingId),
    situation: namingPlan(m.source),
    recognition: recognitionStatus(),
    audioAvailable: !!audio,
  };
}

export type SpeakersOverview = ReturnType<typeof speakersOverview>;

/** Lines of one speaker in the current transcript (split and "this line only" rename). */
export function speakerLines(meetingId: string, ownerId: string, speakerId: string) {
  getOwnedMeeting(meetingId, ownerId);
  const versionId = currentTranscriptVersionId(meetingId);
  if (!versionId) throw notFound('This meeting has no transcript yet');
  const rootOf = speakerRoots(meetingId);
  const lines = getSegments(versionId)
    .filter((s) => rootOf(s.speakerId) === speakerId)
    .slice(0, 1000)
    .map((s) => ({ id: s.id, segKey: s.segKey, startMs: s.startMs, endMs: s.endMs, text: s.text }));
  return { transcriptVersionId: versionId, lines };
}
