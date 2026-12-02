import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, badRequest, notFound } from '@/server/lib/http';
import { seal, unseal } from '@/server/lib/crypto';
import { flagEnabled, gatePassed } from '@/server/config/flags';
import { grantBiometricConsent } from '@/server/services/cs14-consent-privacy/consent-gate';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { audit } from './audit';
import { insertClaim, listClaims, notifySpeakersChanged, recomputeSpeaker } from './identity';
import { validateLabel } from './rename';

/**
 * Cross-meeting speaker recognition and continuous learning (APP07-F012) — BEHIND the
 * `biometric_recognition` flag (OFF; release gate RG-02 legal/privacy sign-off). While the flag is
 * off: no enrolment, no learning, NO MATCHING. Withdrawal and deletion always work.
 *
 * Data model: speaker_profiles (enrolled person + consent record), speaker_profile_versions
 * (encrypted centroid built from VERIFIED examples only; versions + rollback; no shared-model
 * training), speaker_profile_examples (which verified meeting speaker contributed — no audio, no
 * per-meeting embeddings). Recognition only SUGGESTS; uncertain speakers stay unknown.
 */
export const RECOGNITION_CALIBRATION = {
  /** Placeholder thresholds — calibration pending (needs evaluation data before RG-02 sign-off). */
  minSimilarity: 0.78,
  minMargin: 0.06,
  maxDims: 1024,
} as const;

export function recognitionStatus() {
  const enabled = flagEnabled('biometric_recognition');
  return {
    enabled,
    gate: 'RG-02' as const,
    gatePassed: gatePassed('RG-02'),
    message: enabled
      ? 'Recognition of enrolled, consenting speakers is switched on.'
      : 'Recognising returning speakers across meetings uses voice characteristics (biometric data). It stays unavailable until legal and privacy sign-off (RG-02) is complete.',
  };
}

function requireRecognition() {
  if (!flagEnabled('biometric_recognition')) {
    throw new ApiError(403, 'biometric_unavailable', 'Speaker recognition is not available yet. It needs legal and privacy sign-off (RG-02) before it can be switched on.');
  }
}

interface ProfileRow {
  id: string;
  owner_id: string;
  display_name: string;
  consent_record_id: string;
  status: 'enrolled' | 'withdrawn';
  current_version_id: string | null;
  created_at: number;
  updated_at: number;
}

export function listProfiles(ownerId: string) {
  if (!flagEnabled('biometric_recognition')) return [];
  return db()
    .all<ProfileRow & { examples: number; versions: number }>(
      `SELECT p.*, (SELECT COUNT(*) FROM speaker_profile_examples e WHERE e.profile_id = p.id) AS examples,
              (SELECT COUNT(*) FROM speaker_profile_versions v WHERE v.profile_id = p.id) AS versions
         FROM speaker_profiles p WHERE p.owner_id = ? AND p.status = 'enrolled' ORDER BY p.display_name COLLATE NOCASE`,
      [ownerId],
    )
    .map((p) => ({ id: p.id, name: p.display_name, examples: p.examples, versions: p.versions, currentVersionId: p.current_version_id, createdAt: p.created_at }));
}

/** Enrolment requires notice + explicit consent (recorded separately from recording consent — APP07-F016). */
export function enrolProfile(ownerId: string, input: { displayName: string; consentConfirmed: boolean; meetingId?: string | null }) {
  requireRecognition();
  if (!input.consentConfirmed) throw badRequest('Enrolment needs the person’s consent or another legal basis. Confirm it before enrolling.');
  const name = validateLabel(input.displayName);
  const consentId = grantBiometricConsent({ userId: ownerId, subject: name, meetingId: input.meetingId ?? null });
  const id = newId();
  const now = Date.now();
  db().run('INSERT INTO speaker_profiles (id, owner_id, display_name, consent_record_id, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    id,
    ownerId,
    name,
    consentId,
    'enrolled',
    now,
    now,
  ]);
  audit({ userId: ownerId, action: 'recognition.enrol', targetKind: 'speaker_profile', targetId: id, data: { consentId } });
  return { id };
}

function ownProfile(ownerId: string, id: string) {
  const p = db().get<ProfileRow>('SELECT * FROM speaker_profiles WHERE id = ? AND owner_id = ?', [id, ownerId]);
  if (!p) throw notFound('Profile not found');
  return p;
}

function readCentroid(profileId: string, versionId: string | null): number[] | null {
  if (!versionId) return null;
  const v = db().get<{ centroid_ciphertext: string; centroid_iv: string; centroid_tag: string }>('SELECT * FROM speaker_profile_versions WHERE id = ? AND profile_id = ?', [versionId, profileId]);
  if (!v) return null;
  return JSON.parse(unseal({ ciphertext: v.centroid_ciphertext, iv: v.centroid_iv, tag: v.centroid_tag }, `speaker_profile:${profileId}`)) as number[];
}

function checkEmbedding(e: number[]) {
  if (!Array.isArray(e) || !e.length || e.length > RECOGNITION_CALIBRATION.maxDims || e.some((x) => !Number.isFinite(x))) throw badRequest('Invalid voice example.');
}

/** Incremental learning from a VERIFIED example only: new encrypted centroid version (rollback keeps old ones). */
export function addVerifiedExample(ownerId: string, profileId: string, input: { meetingId: string; speakerId: string; embedding: number[]; verified: boolean }) {
  requireRecognition();
  if (!input.verified) throw badRequest('Only examples you have verified can refine a profile.');
  checkEmbedding(input.embedding);
  getOwnedMeeting(input.meetingId, ownerId);
  const p = ownProfile(ownerId, profileId);
  if (p.status !== 'enrolled') throw badRequest('This profile was withdrawn.');
  const prev = readCentroid(p.id, p.current_version_id);
  const count = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM speaker_profile_examples WHERE profile_id = ? AND verified = 1', [p.id])?.n ?? 0;
  const next = prev && prev.length === input.embedding.length ? prev.map((x, i) => (x * count + input.embedding[i]) / (count + 1)) : [...input.embedding];
  const sealed = seal(JSON.stringify(next), `speaker_profile:${p.id}`);
  const versionNo = (db().get<{ n: number }>('SELECT COALESCE(MAX(version_no), 0) + 1 AS n FROM speaker_profile_versions WHERE profile_id = ?', [p.id])?.n ?? 1) as number;
  const vid = newId();
  const now = Date.now();
  db().tx(() => {
    db().run(
      'INSERT INTO speaker_profile_versions (id, profile_id, version_no, centroid_ciphertext, centroid_iv, centroid_tag, dims, example_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [vid, p.id, versionNo, sealed.ciphertext, sealed.iv, sealed.tag, next.length, count + 1, now],
    );
    db().run('INSERT INTO speaker_profile_examples (id, profile_id, meeting_id, speaker_id, verified, created_at) VALUES (?, ?, ?, ?, 1, ?)', [newId(), p.id, input.meetingId, input.speakerId, now]);
    db().run('UPDATE speaker_profiles SET current_version_id = ?, updated_at = ? WHERE id = ?', [vid, now, p.id]);
  });
  audit({ userId: ownerId, action: 'recognition.learn', targetKind: 'speaker_profile', targetId: p.id, data: { versionNo } });
  return { versionId: vid, versionNo };
}

export function rollbackProfile(ownerId: string, profileId: string, versionId: string) {
  requireRecognition();
  const p = ownProfile(ownerId, profileId);
  const v = db().get('SELECT 1 FROM speaker_profile_versions WHERE id = ? AND profile_id = ?', [versionId, p.id]);
  if (!v) throw notFound('Version not found');
  db().run('UPDATE speaker_profiles SET current_version_id = ?, updated_at = ? WHERE id = ?', [versionId, Date.now(), p.id]);
  audit({ userId: ownerId, action: 'recognition.rollback', targetKind: 'speaker_profile', targetId: p.id, data: { versionId } });
}

/** Withdrawal and deletion always work, flag or not: voice data is erased, recognition names removed. */
export function withdrawProfile(ownerId: string, profileId: string) {
  const p = ownProfile(ownerId, profileId);
  const claims = db().all<{ speaker_id: string; meeting_id: string }>("SELECT speaker_id, meeting_id FROM speaker_name_claims WHERE profile_id = ? AND source = 'recognition'", [p.id]);
  db().tx(() => {
    db().run('DELETE FROM speaker_profile_versions WHERE profile_id = ?', [p.id]);
    db().run('DELETE FROM speaker_profile_examples WHERE profile_id = ?', [p.id]);
    db().run("DELETE FROM speaker_name_claims WHERE profile_id = ? AND source = 'recognition'", [p.id]);
    db().run("UPDATE speaker_profiles SET status = 'withdrawn', current_version_id = NULL, updated_at = ? WHERE id = ?", [Date.now(), p.id]);
  });
  const meetings = new Set<string>();
  for (const c of claims) {
    recomputeSpeaker(c.speaker_id);
    meetings.add(c.meeting_id);
  }
  for (const m of meetings) notifySpeakersChanged(ownerId, m);
  audit({ userId: ownerId, action: 'recognition.withdraw', targetKind: 'speaker_profile', targetId: p.id });
}

export function cosine(a: number[], b: number[]) {
  if (a.length !== b.length || !a.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** Calibrated decision: best match only when similar enough AND clearly better than the runner-up. */
export function matchEmbedding(embedding: number[], profiles: { id: string; centroid: number[] }[], cal = RECOGNITION_CALIBRATION) {
  const scored = profiles.map((p) => ({ id: p.id, score: cosine(embedding, p.centroid) })).sort((a, b) => b.score - a.score);
  const [best, second] = scored;
  if (!best || best.score < cal.minSimilarity) return null;
  if (second && best.score - second.score < cal.minMargin) return null;
  return best;
}

/**
 * Match this meeting's speakers against enrolled profiles. The embeddings are transient (computed
 * on-device, used for this call only, never stored). Returns without doing anything while the flag is off.
 */
export function matchReturningSpeakers(ownerId: string, meetingId: string, candidates: { speakerId: string; embedding: number[] }[]) {
  if (!flagEnabled('biometric_recognition')) return { ran: false as const, reason: 'flag_off' as const, suggested: 0 };
  getOwnedMeeting(meetingId, ownerId);
  const profiles = db()
    .all<ProfileRow>("SELECT * FROM speaker_profiles WHERE owner_id = ? AND status = 'enrolled' AND current_version_id IS NOT NULL", [ownerId])
    .map((p) => ({ id: p.id, name: p.display_name, centroid: readCentroid(p.id, p.current_version_id) ?? [] }))
    .filter((p) => p.centroid.length);
  let suggested = 0;
  const existing = listClaims(meetingId, { sources: ['recognition'] });
  for (const c of candidates.slice(0, 50)) {
    checkEmbedding(c.embedding);
    const best = matchEmbedding(c.embedding, profiles);
    if (!best) continue; // uncertain → stays unknown
    const prof = profiles.find((p) => p.id === best.id)!;
    if (existing.some((e) => e.speaker_id === c.speakerId && e.profile_id === prof.id)) continue;
    insertClaim({ meetingId, speakerId: c.speakerId, source: 'recognition', label: prof.name, status: 'suggested', confidence: best.score, basis: 'voice_match', profileId: prof.id, createdBy: ownerId });
    suggested++;
  }
  if (suggested) notifySpeakersChanged(ownerId, meetingId);
  return { ran: true as const, reason: null, suggested };
}
