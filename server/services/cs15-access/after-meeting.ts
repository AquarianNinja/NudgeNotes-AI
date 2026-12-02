import 'server-only';
import { db } from '@/server/db';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { emailDomain, getUserById, normaliseEmail } from '@/server/services/cs01-identity/auth';
import { eventForMeeting } from '@/server/services/cs13-calendar/now';
import { publish } from '@/server/lib/events';
import { DEFAULT_SHARE_PARTS } from './config';
import { partReadiness } from './content';
import { createShares, isValidEmail, type ShareResult } from './grants';
import type { SharePart } from './policy';

/**
 * C-10 'Ask After Each Meeting' (absorbs APP02-F013): when notes are ready, prompt the owner with
 * "Add all participants" (calendar attendees), SUMMARY ONLY preselected, one-tap confirm. The prompt never
 * shares anything by itself; confirming goes through the same policy and invitation flow as the share sheet.
 */
export interface AfterMeetingPromptState {
  show: boolean;
  reason: 'ready' | 'setting_off' | 'handled' | 'not_ready' | 'local_only';
  attendees: { email: string; name: string | null; isExternal: boolean; blocked: boolean }[];
  defaultParts: SharePart[];
  externalSharingAllowed: boolean;
  /** Calendar attendees are only known when the meeting is linked to a calendar event (CS-13). */
  calendarLinked: boolean;
}

export function participantsFor(ownerId: string, meetingId: string) {
  const owner = getUserById(ownerId);
  const ownerEmail = owner ? normaliseEmail(owner.email) : '';
  const ownerDomain = owner?.email_domain.toLowerCase() ?? '';
  const allowExternal = getSettings(ownerId).externalSharingAllowed;
  const event = eventForMeeting(meetingId);
  const seen = new Set<string>();
  const attendees: AfterMeetingPromptState['attendees'] = [];
  for (const a of event?.attendees ?? []) {
    const email = normaliseEmail(a.email ?? '');
    if (!isValidEmail(email) || email === ownerEmail || seen.has(email)) continue;
    seen.add(email);
    const isExternal = emailDomain(email) !== ownerDomain;
    attendees.push({ email, name: a.name?.trim() || null, isExternal, blocked: isExternal && !allowExternal });
  }
  return { attendees, calendarLinked: !!event };
}

export function afterMeetingPrompt(ownerId: string, meetingId: string): AfterMeetingPromptState {
  const m = getOwnedMeeting(meetingId, ownerId);
  const settings = getSettings(ownerId);
  const { attendees, calendarLinked } = participantsFor(ownerId, m.id);
  const base = { attendees, defaultParts: [...DEFAULT_SHARE_PARTS], externalSharingAllowed: settings.externalSharingAllowed, calendarLinked };
  if (settings.afterMeetingSharing !== 'ask_after_each_meeting') return { ...base, show: false, reason: 'setting_off' };
  if (m.local_only) return { ...base, show: false, reason: 'local_only' };
  if (db().get('SELECT 1 FROM share_prompts WHERE meeting_id = ? AND owner_id = ?', [m.id, ownerId])) return { ...base, show: false, reason: 'handled' };
  if (!partReadiness(m.id).summary.ready) return { ...base, show: false, reason: 'not_ready' };
  return { ...base, show: true, reason: 'ready' };
}

function record(ownerId: string, meetingId: string, status: 'dismissed' | 'shared') {
  db().run(
    `INSERT INTO share_prompts (meeting_id, owner_id, status, at) VALUES (?, ?, ?, ?)
     ON CONFLICT(meeting_id) DO UPDATE SET status = excluded.status, at = excluded.at WHERE share_prompts.owner_id = excluded.owner_id`,
    [meetingId, ownerId, status, Date.now()],
  );
  publish(ownerId, 'share.updated', { meetingId });
}

export function dismissAfterMeetingPrompt(ownerId: string, meetingId: string) {
  getOwnedMeeting(meetingId, ownerId);
  record(ownerId, meetingId, 'dismissed');
}

/** One-tap confirm from the prompt: the owner has reviewed the list; `confirmed` is the tap itself. */
export function confirmAfterMeetingShare(ownerId: string, meetingId: string, input: { emails: string[]; parts?: SharePart[]; confirmed: boolean }): ShareResult {
  const result = createShares({
    ownerId,
    meetingId,
    recipients: input.emails.map((email) => ({ email })),
    parts: input.parts?.length ? input.parts : [...DEFAULT_SHARE_PARTS],
    source: 'invitation',
    confirmed: input.confirmed,
  });
  record(ownerId, meetingId, 'shared');
  return result;
}
