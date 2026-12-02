import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { publish } from '@/server/lib/events';
import { flagEnabled } from '@/server/config/flags';
import { listSpeakers, type SpeakerRow } from '@/server/services/cs02-core/speakers';

/**
 * Identity Resolution service (CS-08, X-14). Seven naming sources feed one precedence rule:
 *   Manual (incl. summary assignment APP07-F009 and owner-confirmed suggestions)
 *   > consented recognition (APP07-F012, flag-gated) > meeting-window names (APP07-F002, desktop
 *   only — slot kept) > high-confidence conversation clues (APP07-F008) > "Speaker N".
 * Unconfirmed suggestions never resolve: unresolved speakers stay "Speaker N" (APP07-F004).
 * Contact-derived names (APP07-F003.1) are owner-confirmed and always owner-only (APP07-F010).
 * Speaker IDs never change; only display labels do (APP01-F017.2).
 */
export type NameSource = 'manual' | 'summary' | 'contact' | 'recognition' | 'meeting_window' | 'clue';
export type ClaimStatus = 'suggested' | 'confirmed' | 'auto_applied' | 'rejected' | 'superseded';
export type Visibility = 'shared' | 'owner_only';

/** X-14 precedence for automatically applied names. Anything the owner confirmed ranks as Manual. */
export const SOURCE_RANK: Record<NameSource, number> = {
  manual: 100,
  summary: 100,
  contact: 100,
  recognition: 80,
  meeting_window: 70,
  clue: 60,
};
const CONFIRMED_RANK = 100;

/** OQ-38 placeholder: confidence at/above which a clue may be auto-applied — only when settings.speakerClueAutoApply is on (off by default). */
export const CLUE_AUTO_APPLY_THRESHOLD = 0.9;

export interface ClaimLite {
  id: string;
  source: NameSource;
  label: string;
  status: ClaimStatus;
  visibility: Visibility;
  confidence: number | null;
  ambiguous?: boolean;
  updatedAt: number;
}

export interface Resolution {
  label: string;
  source: NameSource | 'auto';
  visibility: Visibility;
  claimId: string | null;
  /** The owner confirmed this name (manual rename, accepted suggestion, assigned contact). */
  confirmed: boolean;
}

/** Pure precedence rule (X-14 / APP07-F004). */
export function resolveIdentity(claims: ClaimLite[], autoLabel: string, opts: { recognitionEnabled: boolean }): Resolution {
  const eligible = claims.filter((c) => {
    if (c.status === 'confirmed') return c.source !== 'recognition' || opts.recognitionEnabled;
    if (c.status !== 'auto_applied') return false;
    if (c.source === 'contact' || c.source === 'manual' || c.source === 'summary') return false; // contacts are evidence, never proof
    if (c.source === 'recognition') return opts.recognitionEnabled;
    if (c.source === 'clue') return !c.ambiguous && (c.confidence ?? 0) >= CLUE_AUTO_APPLY_THRESHOLD;
    return true; // meeting_window
  });
  const rank = (c: ClaimLite) => (c.status === 'confirmed' ? CONFIRMED_RANK : SOURCE_RANK[c.source]);
  eligible.sort((a, b) => rank(b) - rank(a) || b.updatedAt - a.updatedAt);
  const top = eligible[0];
  if (!top) return { label: autoLabel, source: 'auto', visibility: 'shared', claimId: null, confirmed: false };
  // Contact names are owner-only no matter how they were confirmed (APP07-F010).
  const visibility: Visibility = top.source === 'contact' ? 'owner_only' : top.visibility;
  return { label: top.label, source: top.source, visibility, claimId: top.id, confirmed: top.status === 'confirmed' };
}

// ───────────── Storage ─────────────
export interface ClaimRow {
  id: string;
  meeting_id: string;
  speaker_id: string;
  source: NameSource;
  label: string;
  status: ClaimStatus;
  visibility: Visibility;
  confidence: number | null;
  basis: string | null;
  ambiguous: number;
  evidence_json: string;
  contact_id: string | null;
  profile_id: string | null;
  transcript_version_id: string | null;
  created_by: string | null;
  created_at: number;
  updated_at: number;
}

export interface EvidenceExcerpt {
  segKey: string;
  startMs: number;
  speakerId: string | null;
  quote: string;
}

const toLite = (r: ClaimRow): ClaimLite => ({
  id: r.id,
  source: r.source,
  label: r.label,
  status: r.status,
  visibility: r.visibility,
  confidence: r.confidence,
  ambiguous: !!r.ambiguous,
  updatedAt: r.updated_at,
});

export function listClaims(meetingId: string, opts: { speakerId?: string; statuses?: ClaimStatus[]; sources?: NameSource[] } = {}): ClaimRow[] {
  const where = ['meeting_id = ?'];
  const params: string[] = [meetingId];
  if (opts.speakerId) {
    where.push('speaker_id = ?');
    params.push(opts.speakerId);
  }
  if (opts.statuses?.length) {
    where.push(`status IN (${opts.statuses.map(() => '?').join(',')})`);
    params.push(...opts.statuses);
  }
  if (opts.sources?.length) {
    where.push(`source IN (${opts.sources.map(() => '?').join(',')})`);
    params.push(...opts.sources);
  }
  return db().all<ClaimRow>(`SELECT * FROM speaker_name_claims WHERE ${where.join(' AND ')} ORDER BY created_at`, params);
}

export function getClaim(meetingId: string, claimId: string) {
  return db().get<ClaimRow>('SELECT * FROM speaker_name_claims WHERE id = ? AND meeting_id = ?', [claimId, meetingId]);
}

export interface NewClaim {
  meetingId: string;
  speakerId: string;
  source: NameSource;
  label: string;
  status: ClaimStatus;
  visibility?: Visibility;
  confidence?: number | null;
  basis?: string | null;
  ambiguous?: boolean;
  evidence?: EvidenceExcerpt[];
  contactId?: string | null;
  profileId?: string | null;
  transcriptVersionId?: string | null;
  createdBy?: string | null;
}

export function insertClaim(c: NewClaim): string {
  if (c.source === 'contact' && c.status === 'auto_applied') throw new Error('contact_claims_need_confirmation');
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO speaker_name_claims (id, meeting_id, speaker_id, source, label, status, visibility, confidence, basis, ambiguous, evidence_json, contact_id, profile_id, transcript_version_id, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      c.meetingId,
      c.speakerId,
      c.source,
      c.label,
      c.status,
      c.source === 'contact' ? 'owner_only' : (c.visibility ?? 'shared'),
      c.confidence ?? null,
      c.basis ?? null,
      c.ambiguous ? 1 : 0,
      JSON.stringify(c.evidence ?? []),
      c.contactId ?? null,
      c.profileId ?? null,
      c.transcriptVersionId ?? null,
      c.createdBy ?? null,
      now,
      now,
    ],
  );
  return id;
}

export function setClaimStatus(claimId: string, status: ClaimStatus) {
  db().run('UPDATE speaker_name_claims SET status = ?, updated_at = ? WHERE id = ?', [status, Date.now(), claimId]);
}

/** Keep one owner decision per speaker: earlier confirmations become history. */
export function supersedeConfirmed(speakerId: string, exceptClaimId?: string) {
  db().run("UPDATE speaker_name_claims SET status = 'superseded', updated_at = ? WHERE speaker_id = ? AND status IN ('confirmed','auto_applied') AND id != ?", [
    Date.now(),
    speakerId,
    exceptClaimId ?? '',
  ]);
}

export function getSpeaker(meetingId: string, speakerId: string) {
  return db().get<SpeakerRow>('SELECT * FROM speakers WHERE id = ? AND meeting_id = ?', [speakerId, meetingId]);
}

/** Re-resolve one speaker and write the denormalised display label (core speakerMap reads it). */
export function recomputeSpeaker(speakerId: string): { changed: boolean; before: SpeakerRow | undefined; resolution: Resolution | null } {
  const s = db().get<SpeakerRow>('SELECT * FROM speakers WHERE id = ?', [speakerId]);
  if (!s) return { changed: false, before: undefined, resolution: null };
  const claims = db().all<ClaimRow>("SELECT * FROM speaker_name_claims WHERE speaker_id = ? AND status IN ('confirmed','auto_applied')", [speakerId]).map(toLite);
  const r = resolveIdentity(claims, s.auto_label, { recognitionEnabled: flagEnabled('biometric_recognition') });
  // label_source: automatic sources keep their name; owner-confirmed suggestions become e.g. "clue_confirmed".
  const source = r.confirmed && (r.source === 'clue' || r.source === 'recognition' || r.source === 'meeting_window') ? `${r.source}_confirmed` : r.source;
  const changed = s.display_label !== r.label || s.label_source !== source || s.label_visibility !== r.visibility;
  if (changed) {
    db().run('UPDATE speakers SET display_label = ?, label_source = ?, label_visibility = ?, updated_at = ? WHERE id = ?', [r.label, source, r.visibility, Date.now(), speakerId]);
  }
  return { changed, before: s, resolution: r };
}

export function recomputeMeeting(meetingId: string) {
  let changed = 0;
  for (const s of listSpeakers(meetingId, { includeMerged: true })) if (recomputeSpeaker(s.id).changed) changed++;
  return changed;
}

/** Instant propagation (APP01-F017.1): notes, actions and transcript resolve labels from speaker ids at render time. */
export function notifySpeakersChanged(ownerId: string, meetingId: string) {
  publish(ownerId, 'meeting.updated', { meetingId, fields: ['speakers'] });
}

/** Record a label correction in the history (speaker_label_events). */
export function recordLabelEvent(e: { speakerId: string; meetingId: string; actorId: string | null; oldLabel: string | null; newLabel: string; scope: 'line' | 'everywhere'; segmentId?: string | null; source: string }) {
  db().run(
    'INSERT INTO speaker_label_events (id, speaker_id, meeting_id, actor_id, old_label, new_label, scope, segment_id, source, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [newId(), e.speakerId, e.meetingId, e.actorId, e.oldLabel, e.newLabel, e.scope, e.segmentId ?? null, e.source, Date.now()],
  );
}

/** Root of a merge chain (merged speakers display as their target). */
export function speakerRoots(meetingId: string): (id: string | null) => string | null {
  const all = listSpeakers(meetingId, { includeMerged: true });
  const byId = new Map(all.map((s) => [s.id, s]));
  return (id) => {
    let cur = id ? byId.get(id) : undefined;
    for (let i = 0; i < 10 && cur?.merged_into; i++) cur = byId.get(cur.merged_into);
    return cur?.id ?? id;
  };
}
