import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { enrolProfile, listProfiles, recognitionStatus } from '@/server/services/cs08-speakers/recognition';
import { CONSENT_WORDING } from '@/server/services/cs14-consent-privacy/consent-gate';

/** APP07-F012 Speaker Profile Management — behind flag biometric_recognition (RG-02). */
export const GET = authed({}, async ({ user }) => ({ status: recognitionStatus(), profiles: listProfiles(user.id), consentWordingVersion: CONSENT_WORDING.version }));

/** Enrolment needs explicit consent (or another legal basis); refused while the flag is off. */
export const POST = authed<{ displayName: string; consentConfirmed: boolean }>(
  { body: z.object({ displayName: z.string().max(200), consentConfirmed: z.boolean() }) },
  async ({ user, body }) => enrolProfile(user.id, body),
);
