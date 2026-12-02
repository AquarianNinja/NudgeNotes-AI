import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, conflict, notFound } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { ensureSpeaker } from '@/server/services/cs02-core/speakers';
import { currentTranscriptVersionId, deriveTranscriptVersion } from '@/server/services/cs09-text/derive';
import { audit } from './audit';
import { getSpeaker, insertClaim, notifySpeakersChanged, recomputeSpeaker, speakerRoots, supersedeConfirmed } from './identity';
import { validateLabel } from './rename';

/**
 * Split and merge speakers (APP07-F006), saved as tracked edits (new transcript versions).
 * Merge: duplicate speaker → target (sets merged_into; lines re-attributed in a new version).
 * Split: selected lines of a speaker that were really someone else → a new "Speaker N".
 * Stable ids (APP01-F017.2): no speaker id is deleted or reused; action owners are not reassigned —
 * a merged speaker simply displays as its target. Re-analysis for Local Only meetings runs on-device
 * (client/workers/diarize.worker.ts); nothing here calls a cloud service.
 */
function requireTranscript(meetingId: string) {
  const v = currentTranscriptVersionId(meetingId);
  if (!v) throw notFound('This meeting has no transcript yet');
  return v;
}

export function mergeSpeakers(input: { meetingId: string; ownerId: string; actorId: string; sourceId: string; targetId: string }) {
  getOwnedMeeting(input.meetingId, input.ownerId);
  if (input.sourceId === input.targetId) throw badRequest('Choose two different speakers.');
  const source = getSpeaker(input.meetingId, input.sourceId);
  const target = getSpeaker(input.meetingId, input.targetId);
  if (!source || !target) throw notFound('Speaker not found');
  if (source.merged_into || target.merged_into) throw conflict('One of these speakers was already merged. Reload and try again.');
  const from = requireTranscript(input.meetingId);
  const v = db().tx(() => {
    db().run('UPDATE speakers SET merged_into = ?, updated_at = ? WHERE id = ?', [target.id, Date.now(), source.id]);
    const rootOf = speakerRoots(input.meetingId);
    return deriveTranscriptVersion({
      meetingId: input.meetingId,
      actorId: input.actorId,
      fromVersionId: from,
      origin: 'edit',
      label: 'Speakers merged',
      kind: 'edit',
      transform: (s) => (s.speakerId && rootOf(s.speakerId) === target.id && s.speakerId !== target.id ? { ...s, speakerId: target.id } : s),
      expectCurrent: true,
      followPrimary: true,
    });
  });
  audit({
    userId: input.ownerId,
    actorId: input.actorId,
    action: 'speaker.merge',
    targetKind: 'speaker',
    targetId: source.id,
    data: { intoSpeakerId: target.id, fromVersionId: from, toVersionId: v.id },
  });
  notifySpeakersChanged(input.ownerId, input.meetingId);
  return { versionId: v.id, targetId: target.id };
}

/** Undo a merge: the speaker gets its own lines back (those it had before the merge) in a new version. */
export function unmergeSpeaker(input: { meetingId: string; ownerId: string; actorId: string; speakerId: string }) {
  getOwnedMeeting(input.meetingId, input.ownerId);
  const s = getSpeaker(input.meetingId, input.speakerId);
  if (!s) throw notFound('Speaker not found');
  if (!s.merged_into) throw badRequest('This speaker is not merged.');
  const rec = db().get<{ data_json: string }>(
    "SELECT data_json FROM audit_log WHERE action = 'speaker.merge' AND target_kind = 'speaker' AND target_id = ? ORDER BY at DESC LIMIT 1",
    [s.id],
  );
  const data = rec ? (JSON.parse(rec.data_json) as { fromVersionId?: string; intoSpeakerId?: string }) : {};
  const from = requireTranscript(input.meetingId);
  const v = db().tx(() => {
    db().run('UPDATE speakers SET merged_into = NULL, updated_at = ? WHERE id = ?', [Date.now(), s.id]);
    const rootOf = speakerRoots(input.meetingId);
    const keys = new Set(
      data.fromVersionId
        ? getSegments(data.fromVersionId)
            .filter((x) => x.speakerId && rootOf(x.speakerId) === s.id)
            .map((x) => x.segKey)
        : [],
    );
    return deriveTranscriptVersion({
      meetingId: input.meetingId,
      actorId: input.actorId,
      fromVersionId: from,
      origin: 'edit',
      label: 'Speaker merge undone',
      kind: 'edit',
      transform: (x) => (keys.has(x.segKey) ? { ...x, speakerId: s.id } : x),
      expectCurrent: true,
      followPrimary: true,
    });
  });
  audit({ userId: input.ownerId, actorId: input.actorId, action: 'speaker.unmerge', targetKind: 'speaker', targetId: s.id, data: { toVersionId: v.id } });
  notifySpeakersChanged(input.ownerId, input.meetingId);
  return { versionId: v.id };
}

/** Split: move the selected lines (segment ids in the current version) to a new speaker. */
export function splitSpeaker(input: { meetingId: string; ownerId: string; actorId: string; speakerId: string; segmentIds: string[]; label?: string | null }) {
  getOwnedMeeting(input.meetingId, input.ownerId);
  const s = getSpeaker(input.meetingId, input.speakerId);
  if (!s) throw notFound('Speaker not found');
  if (s.merged_into) throw conflict('This speaker was merged into another speaker. Undo the merge first.');
  if (!input.segmentIds.length) throw badRequest('Select at least one line to move.');
  const label = input.label ? validateLabel(input.label) : null;
  const from = requireTranscript(input.meetingId);
  const rootOf = speakerRoots(input.meetingId);
  const segs = getSegments(from);
  const own = segs.filter((x) => rootOf(x.speakerId) === s.id);
  const picked = new Set(input.segmentIds);
  const moving = own.filter((x) => picked.has(x.id));
  if (moving.length !== picked.size) throw conflict('Some selected lines are no longer in the latest transcript or belong to another speaker. Reload and try again.');
  if (moving.length === own.length) throw badRequest('Leave at least one line with this speaker. To give all lines a different name, rename the speaker instead.');
  const keys = new Set(moving.map((x) => x.segKey));
  const result = db().tx(() => {
    const created = ensureSpeaker(input.meetingId, `split:${newId()}`, { channelId: s.channel_id });
    if (label) {
      const claimId = insertClaim({ meetingId: input.meetingId, speakerId: created.id, source: 'manual', label, status: 'confirmed', createdBy: input.actorId });
      supersedeConfirmed(created.id, claimId);
      recomputeSpeaker(created.id);
    }
    const v = deriveTranscriptVersion({
      meetingId: input.meetingId,
      actorId: input.actorId,
      fromVersionId: from,
      origin: 'edit',
      label: 'Speaker split',
      kind: 'edit',
      transform: (x) => (keys.has(x.segKey) ? { ...x, speakerId: created.id } : x),
      expectCurrent: true,
      followPrimary: true,
    });
    return { newSpeakerId: created.id, versionId: v.id };
  });
  audit({
    userId: input.ownerId,
    actorId: input.actorId,
    action: 'speaker.split',
    targetKind: 'speaker',
    targetId: s.id,
    data: { newSpeakerId: result.newSpeakerId, lines: keys.size, fromVersionId: from, toVersionId: result.versionId },
  });
  notifySpeakersChanged(input.ownerId, input.meetingId);
  return result;
}
