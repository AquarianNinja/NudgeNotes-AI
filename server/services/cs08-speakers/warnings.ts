import 'server-only';
import { db } from '@/server/db';
import { listSpeakers } from '@/server/services/cs02-core/speakers';

/**
 * Speaker identity warning (APP07-F011): notice in the transcript/speakers view and a reminder
 * before export or share. Export (CS-16) and Share (CS-15) call identityReminder(meetingId).
 */
export const IDENTITY_WARNING =
  'Speaker names are worked out automatically and can be wrong. Check who said what before you rely on it, share it or export it.';

export interface IdentityReminder {
  /** Show the reminder (any speaker whose name you have not confirmed, or any private contact name). */
  show: boolean;
  speakers: number;
  /** Still "Speaker N". */
  unresolved: number;
  /** Named automatically (clues / recognition / meeting window), not confirmed by you. */
  automatic: number;
  /** Suggestions waiting for review. */
  pendingSuggestions: number;
  /** Private contact names (shown to you only; recipients see Speaker N — APP07-F010). */
  ownerOnly: number;
  message: string;
}

export function identityReminder(meetingId: string): IdentityReminder {
  const speakers = listSpeakers(meetingId);
  const unresolved = speakers.filter((s) => s.label_source === 'auto').length;
  const automatic = speakers.filter((s) => ['clue', 'recognition', 'meeting_window'].includes(s.label_source)).length;
  const ownerOnly = speakers.filter((s) => s.label_visibility === 'owner_only').length;
  const pendingSuggestions = db().get<{ n: number }>("SELECT COUNT(*) AS n FROM speaker_name_claims WHERE meeting_id = ? AND status = 'suggested'", [meetingId])?.n ?? 0;
  const parts: string[] = [];
  if (unresolved) parts.push(`${unresolved} speaker${unresolved === 1 ? ' is' : 's are'} still unnamed`);
  if (automatic) parts.push(`${automatic} name${automatic === 1 ? ' was' : 's were'} added automatically`);
  if (pendingSuggestions) parts.push(`${pendingSuggestions} suggestion${pendingSuggestions === 1 ? '' : 's'} to review`);
  if (ownerOnly) parts.push(`${ownerOnly} private contact name${ownerOnly === 1 ? '' : 's'} will show as “Speaker N” to others`);
  return {
    show: speakers.length > 0 && (unresolved > 0 || automatic > 0 || pendingSuggestions > 0 || ownerOnly > 0),
    speakers: speakers.length,
    unresolved,
    automatic,
    pendingSuggestions,
    ownerOnly,
    message: parts.length ? `${IDENTITY_WARNING} ${parts.join('; ')}.` : IDENTITY_WARNING,
  };
}
