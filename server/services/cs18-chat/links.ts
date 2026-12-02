import 'server-only';
import { log } from '@/server/lib/log';
import { liveGrantsFor } from '@/server/services/cs15-access/policy';

/**
 * Where a viewer can open a meeting referenced in chat. Owners go to their meeting; anyone else only to
 * their OWN live grant in the recipient viewer (/v/<grantId>, CS-15). No grant → null (no link shown).
 */
export function meetingHrefFor(meetingId: string, ownerId: string, viewerId: string): string | null {
  if (ownerId === viewerId) return `/meetings/${meetingId}`;
  try {
    const grant = liveGrantsFor(meetingId, viewerId)[0];
    return grant ? `/v/${grant.id}` : null;
  } catch (err) {
    log.errorOf('chat.grant_lookup_failed', err, { meetingId });
    return null;
  }
}
