import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, conflict, notFound } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { ensureSpeaker, listSpeakers } from '@/server/services/cs02-core/speakers';
import { currentTranscriptVersionId, deriveTranscriptVersion } from '@/server/services/cs09-text/derive';
import { audit } from './audit';
import {
  getSpeaker,
  insertClaim,
  notifySpeakersChanged,
  recomputeSpeaker,
  recordLabelEvent,
  speakerRoots,
  supersedeConfirmed,
} from './identity';

/**
 * Rename speakers (APP01-F017, F017.1 scope + propagation, F017.2 stable ids).
 * - "Everywhere": a Manual claim → display label changes; ids, actions, decisions, owners untouched.
 *   Propagation is instant because notes/actions/transcript reference speaker ids.
 * - "This line only": the one line is attributed to the speaker with that name (an existing one or a
 *   new speaker) in a tracked transcript edit version (originals preserved).
 * Every change writes speaker_label_events (correction history) and audit_log (ids only).
 */
export const LABEL_MAX = 60;

export function validateLabel(raw: string): string {
  const label = (raw ?? '').replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
  if (!label) throw badRequest('Enter a name.');
  if (label.length > LABEL_MAX) throw badRequest(`Names can be at most ${LABEL_MAX} characters.`);
  return label;
}

function activeSpeaker(meetingId: string, speakerId: string) {
  const s = getSpeaker(meetingId, speakerId);
  if (!s) throw notFound('Speaker not found');
  if (s.merged_into) throw conflict('This speaker was merged into another speaker. Rename that speaker instead, or undo the merge.');
  return s;
}

export function renameSpeaker(input: { meetingId: string; ownerId: string; actorId: string; speakerId: string; label: string; source?: 'manual' | 'summary'; itemId?: string | null }) {
  getOwnedMeeting(input.meetingId, input.ownerId);
  const s = activeSpeaker(input.meetingId, input.speakerId);
  const label = validateLabel(input.label);
  const source = input.source ?? 'manual';
  const claimId = db().tx(() => {
    const id = insertClaim({ meetingId: input.meetingId, speakerId: s.id, source, label, status: 'confirmed', visibility: 'shared', createdBy: input.actorId });
    supersedeConfirmed(s.id, id);
    return id;
  });
  recomputeSpeaker(s.id);
  recordLabelEvent({ speakerId: s.id, meetingId: input.meetingId, actorId: input.actorId, oldLabel: s.display_label, newLabel: label, scope: 'everywhere', source });
  audit({ userId: input.ownerId, actorId: input.actorId, action: 'speaker.rename', targetKind: 'speaker', targetId: s.id, data: { scope: 'everywhere', source, claimId, itemId: input.itemId ?? null } });
  notifySpeakersChanged(input.ownerId, input.meetingId);
  return { speakerId: s.id, label };
}

/** Back to "Speaker N": every confirmed or automatic name for this speaker becomes history. */
export function revertSpeakerToAuto(input: { meetingId: string; ownerId: string; actorId: string; speakerId: string }) {
  getOwnedMeeting(input.meetingId, input.ownerId);
  const s = activeSpeaker(input.meetingId, input.speakerId);
  supersedeConfirmed(s.id);
  recomputeSpeaker(s.id);
  recordLabelEvent({ speakerId: s.id, meetingId: input.meetingId, actorId: input.actorId, oldLabel: s.display_label, newLabel: s.auto_label, scope: 'everywhere', source: 'revert' });
  audit({ userId: input.ownerId, actorId: input.actorId, action: 'speaker.revert', targetKind: 'speaker', targetId: s.id });
  notifySpeakersChanged(input.ownerId, input.meetingId);
  return { speakerId: s.id, label: s.auto_label };
}

/** "This line only" (APP01-F017.1): tracked edit version that attributes one line to the named speaker. */
export function renameLine(input: { meetingId: string; ownerId: string; actorId: string; segmentId: string; label: string; expectedVersionId?: string }) {
  getOwnedMeeting(input.meetingId, input.ownerId);
  const label = validateLabel(input.label);
  const current = currentTranscriptVersionId(input.meetingId);
  if (!current) throw notFound('This meeting has no transcript yet');
  if (input.expectedVersionId && input.expectedVersionId !== current) throw conflict('The transcript changed elsewhere. Reload before renaming this line.');
  const seg = db().get<{ id: string; seg_key: string; speaker_id: string | null; version_id: string }>(
    'SELECT id, seg_key, speaker_id, version_id FROM transcript_segments WHERE id = ? AND version_id = ?',
    [input.segmentId, current],
  );
  if (!seg) throw conflict('That line is not in the latest transcript. Reload and try again.');
  const rootOf = speakerRoots(input.meetingId);
  const fromSpeakerId = rootOf(seg.speaker_id);
  const fromSpeaker = fromSpeakerId ? getSpeaker(input.meetingId, fromSpeakerId) : undefined;
  // An existing (non-merged) speaker already shown with this name, else a new speaker.
  const existing = listSpeakers(input.meetingId).find((s) => s.display_label.toLowerCase() === label.toLowerCase());
  if (existing && existing.id === fromSpeakerId) throw badRequest('This line is already attributed to that speaker.');
  let targetId = existing?.id;
  let createdSpeaker = false;
  if (!targetId) {
    const created = ensureSpeaker(input.meetingId, `manual:${newId()}`);
    const claimId = insertClaim({ meetingId: input.meetingId, speakerId: created.id, source: 'manual', label, status: 'confirmed', createdBy: input.actorId });
    supersedeConfirmed(created.id, claimId);
    recomputeSpeaker(created.id);
    targetId = created.id;
    createdSpeaker = true;
  }
  const v = deriveTranscriptVersion({
    meetingId: input.meetingId,
    actorId: input.actorId,
    fromVersionId: current,
    origin: 'edit',
    label: 'Speaker changed on one line',
    kind: 'edit',
    transform: (s) => (s.segKey === seg.seg_key ? { ...s, speakerId: targetId! } : s),
    expectCurrent: true,
    followPrimary: true,
  });
  recordLabelEvent({
    speakerId: fromSpeakerId ?? targetId,
    meetingId: input.meetingId,
    actorId: input.actorId,
    oldLabel: fromSpeaker?.display_label ?? null,
    newLabel: label,
    scope: 'line',
    segmentId: seg.id,
    source: 'manual',
  });
  audit({
    userId: input.ownerId,
    actorId: input.actorId,
    action: 'speaker.rename_line',
    targetKind: 'speaker',
    targetId: fromSpeakerId ?? targetId,
    data: { scope: 'line', segKey: seg.seg_key, toSpeakerId: targetId, fromVersionId: current, toVersionId: v.id, createdSpeaker },
  });
  notifySpeakersChanged(input.ownerId, input.meetingId);
  return { versionId: v.id, speakerId: targetId, createdSpeaker };
}

export interface LabelEventDto {
  id: string;
  speakerId: string;
  oldLabel: string | null;
  newLabel: string;
  scope: 'line' | 'everywhere';
  source: string;
  at: number;
  byYou: boolean;
}

/** Correction history (APP01-F017.2). Owner-only view: labels may include private contact names. */
export function labelHistory(meetingId: string, ownerId: string): LabelEventDto[] {
  getOwnedMeeting(meetingId, ownerId);
  return db()
    .all<{ id: string; speaker_id: string; old_label: string | null; new_label: string; scope: 'line' | 'everywhere'; source: string; at: number; actor_id: string | null }>(
      'SELECT * FROM speaker_label_events WHERE meeting_id = ? ORDER BY at DESC LIMIT 200',
      [meetingId],
    )
    .map((r) => ({ id: r.id, speakerId: r.speaker_id, oldLabel: r.old_label, newLabel: r.new_label, scope: r.scope, source: r.source, at: r.at, byYou: r.actor_id === ownerId }));
}
