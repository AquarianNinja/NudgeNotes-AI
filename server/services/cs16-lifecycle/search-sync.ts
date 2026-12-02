import 'server-only';
import { removeMeetingDocs } from '@/server/services/cs11-knowledge/index-writer';
import { indexMeeting } from '@/server/services/cs11-knowledge/indexer';
import { getMeeting } from '@/server/services/cs02-core/meetings';

/**
 * Search / AI-retrieval sync for lifecycle changes (APP01-F060.2, APP05-F003).
 * - Discard / permanent deletion → `removeMeetingDocs` (both FTS tables) and the CS-11 indexer, which
 *   sees the non-active lifecycle state, purges its doc metadata and records `skipped_inactive`.
 * - Restore / redaction → the CS-11 indexer rebuilds from stored (possibly scrubbed) content.
 * Retrieval surfaces (search, MCP, Ask) already filter on `lifecycle_state = 'active'`.
 */
export function isMeetingRetrievable(meetingId: string) {
  return getMeeting(meetingId)?.lifecycle_state === 'active';
}

export function removeFromSearch(meetingId: string) {
  removeMeetingDocs(meetingId);
  try {
    indexMeeting(meetingId);
  } catch {
    /* indexer unavailable: the FTS rows are already gone */
  }
}

export function reindexMeeting(meetingId: string) {
  const m = getMeeting(meetingId);
  if (!m) {
    removeMeetingDocs(meetingId);
    return { status: 'missing' as const, docs: 0 };
  }
  return indexMeeting(meetingId);
}
