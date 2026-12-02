import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { flagEnabled } from '@/server/config/flags';
import { ApiError } from '@/server/lib/http';

/**
 * Consent Gate (X-16, APP07-F016). Called before ANY capture starts: browser recording, joining a
 * meeting as a mic channel, resume, bot join. Rule A by default: consent is confirmed before audio
 * capture. Rule C (standing consent) stays disabled until formal legal/privacy approval.
 * Consent is never assumed from templates, past meetings or client relationships; post-recording
 * confirmation never substitutes. Recording consent is distinct from biometric consent (APP07-F012).
 *
 * Wording is a legal placeholder pending CF-03 review — versioned so records show what was agreed.
 */
export const CONSENT_WORDING = {
  version: 'draft-2026-12-01',
  recording:
    'Everyone in this conversation knows it is being recorded and transcribed, and has agreed where the law requires it.',
  botNotice: 'This meeting is being recorded and transcribed by an AI notetaker on behalf of a participant.',
  legalStatus: 'Placeholder wording — pending legal review (CF-03).',
} as const;

declare const grantBrand: unique symbol;
export type ConsentGrant = { readonly [grantBrand]: true; id: string; userId: string; meetingId: string | null };

export type ConsentMethod = 'confirm_dialog' | 'bot_chat_notice' | 'calendar_notice';

export function grantRecordingConsent(input: {
  userId: string;
  meetingId: string | null;
  sessionId?: string | null;
  method: ConsentMethod;
  confirmedWordingVersion: string;
}): ConsentGrant {
  if (input.confirmedWordingVersion !== CONSENT_WORDING.version) {
    throw new ApiError(409, 'consent_wording_changed', 'The consent wording changed. Please review and confirm again.');
  }
  const id = newId();
  db().run(
    `INSERT INTO consent_records (id, user_id, meeting_id, session_id, kind, wording_version, method, created_at)
     VALUES (?, ?, ?, ?, 'recording', ?, ?, ?)`,
    [id, input.userId, input.meetingId, input.sessionId ?? null, CONSENT_WORDING.version, input.method, Date.now()],
  );
  return { id, userId: input.userId, meetingId: input.meetingId } as ConsentGrant;
}

/** Look up an existing grant (e.g. resume re-checks consent: APP07-F023). */
export function getGrant(consentId: string, userId: string): ConsentGrant | null {
  const row = db().get<{ id: string; user_id: string; meeting_id: string | null; wording_version: string }>(
    "SELECT id, user_id, meeting_id, wording_version FROM consent_records WHERE id = ? AND user_id = ? AND kind = 'recording'",
    [consentId, userId],
  );
  if (!row || row.wording_version !== CONSENT_WORDING.version) return null;
  return { id: row.id, userId: row.user_id, meetingId: row.meeting_id } as ConsentGrant;
}

export function standingConsentAvailable() {
  return flagEnabled('standing_consent');
}

export function grantBiometricConsent(input: { userId: string; subject: string; meetingId?: string | null }) {
  const id = newId();
  db().run(
    `INSERT INTO consent_records (id, user_id, meeting_id, kind, wording_version, method, subject, created_at)
     VALUES (?, ?, ?, 'biometric', ?, 'confirm_dialog', ?, ?)`,
    [id, input.userId, input.meetingId ?? null, CONSENT_WORDING.version, input.subject, Date.now()],
  );
  return id;
}
