import 'server-only';
import type { SharePart } from './policy';

/**
 * CS-15 configuration. Values the spec leaves unspecified are explicit, configurable placeholders
 * (listed in docs/open-questions/sharing.md) — never invented product answers.
 */

/** Every part a person can be given (APP07-F032). Order = display order. */
export const SHAREABLE_PARTS: readonly SharePart[] = ['summary', 'notes', 'actions', 'transcript', 'audio'];

/**
 * Never shareable through ANY path (APP02-F022, APP07-F024 / X-07): the owner's AI chats, the owner's
 * My Thoughts and private personal summary, and other people's recipient notes. These are not SharePart
 * values at all; the runtime guard below exists for callers that pass untyped strings (chat, rooms, API).
 */
export const NEVER_SHAREABLE = ['ai_chat', 'my_thoughts', 'personal_summary', 'recipient_note', 'mindnote_annotation', 'pin_note', 'action_note'] as const;

/** A public link only ever shows the summary (APP07-F031, APP07-F032, APP08-F002). Not configurable. */
export const PUBLIC_LINK_PARTS: readonly SharePart[] = ['summary'];

/** 'Ask After Each Meeting' preselects summary only (C-10). */
export const DEFAULT_SHARE_PARTS: readonly SharePart[] = ['summary'];

export function isSharePart(p: unknown): p is SharePart {
  return typeof p === 'string' && (SHAREABLE_PARTS as readonly string[]).includes(p);
}

export const SHARING_LIMITS = {
  /** Placeholder: minimum password length for links (APP08-F002 does not specify). */
  passwordMinLength: 8,
  /** Placeholder: wrong password attempts before lockout (APP08-F002 "limits on wrong attempts"). */
  passwordMaxAttempts: 5,
  /** Placeholder: lockout duration after too many wrong attempts. */
  passwordLockoutMs: 15 * 60_000,
  /** How long an unlocked public link stays unlocked in one browser (bounded by link expiry). */
  unlockTtlMs: 12 * 3600_000,
  /** Recipients per confirmation (abuse guard). */
  maxRecipientsPerShare: 50,
  /** Anonymous public-summary page views per IP per minute (R-10). */
  publicViewsPerMinute: 60,
  /** Password attempts per IP per minute, on top of the per-link lockout. */
  unlockAttemptsPerMinute: 10,
  /** Invitation acceptances per user per minute. */
  acceptAttemptsPerMinute: 20,
  /** Invitations sent per owner per hour (anti-spam). */
  invitesPerHour: 200,
} as const;

/**
 * OQ-46 (open): does confirming a share while the meeting is still processing also deliver the
 * remaining parts when they are ready? Placeholder default: NO — only ready parts are shared; the
 * rest is kept as a deferred preference that the owner must confirm again.
 */
export const DEFERRED_PARTS_MODE = 'owner_reconfirms' as const; // the 'deliver when ready' alternative is not built
