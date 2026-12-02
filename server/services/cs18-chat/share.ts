import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, badRequest } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { link } from '@/server/services/cs02-core/lineage';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { shareMeetingParts, type SharePart } from '@/server/services/cs15-access/policy';
import { addActivity } from './activity';
import { ALL_PARTS } from './conversations';
import { toMessageDto, validateClientMsgId } from './messages';
import { blockedEitherWay } from './people';
import { assertCanPost, currentMemberIds, fanout, findByClientId, insertMessage, requireMember } from './store';

/**
 * Sharing meeting content into chat (UF-02 R1 → APP07-F032/F033, X-11).
 * - Strictly through the one access policy: `shareMeetingParts({ source: 'chat' | 'room' })`.
 *   Chat never grants access itself; the share card only points at what the policy granted.
 * - Owner-only (non-owners get 404 from getOwnedMeeting), per-part, summary-only suggested in the UI.
 * - Requires explicit confirmation (`confirmed: true`); nothing is shared otherwise.
 * - If the policy is unavailable, nothing is posted and the caller gets an honest 501.
 */
export const SUGGESTED_PARTS: SharePart[] = ['summary'];

export function shareIntoConversation(input: { ownerId: string; conversationId: string; meetingId: string; parts: SharePart[]; confirmed: boolean; clientMsgId: string }) {
  validateClientMsgId(input.clientMsgId);
  const { conv } = requireMember(input.conversationId, input.ownerId);
  if (!input.confirmed) throw new ApiError(400, 'confirmation_required', 'Review what will be shared and confirm first.');
  const parts = ALL_PARTS.filter((p) => input.parts.includes(p));
  if (!parts.length) throw badRequest('Choose at least one part to share.');
  const meeting = getOwnedMeeting(input.meetingId, input.ownerId);
  assertCanPost(conv, input.ownerId);

  const existing = findByClientId(input.ownerId, input.clientMsgId);
  if (existing) return { message: toMessageDto(existing, input.ownerId), created: false, deferredParts: [] as SharePart[] };

  const recipients = currentMemberIds(conv.id).filter((u) => u !== input.ownerId && !blockedEitherWay(input.ownerId, u));
  if (!recipients.length) throw badRequest('Nobody else in this conversation can receive it.');
  const source = conv.kind === 'room' ? ('room' as const) : ('chat' as const);

  let grantIds: string[];
  let deferred: SharePart[];
  try {
    const result = shareMeetingParts({
      ownerId: input.ownerId,
      meetingId: meeting.id,
      recipients: recipients.map((userId) => ({ userId })),
      parts,
      source,
      confirmed: true,
      // Lets CS-15 revoke exactly these grants when someone leaves or is removed from this conversation.
      sourceRef: conv.id,
    });
    grantIds = result.grantIds;
    deferred = result.deferredParts ?? [];
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof Error && err.message === 'sharing_not_implemented') {
      throw new ApiError(501, 'sharing_unavailable', 'Sharing is not available yet. Nothing was shared.');
    }
    log.errorOf('chat.share_failed', err, { conversationId: conv.id, meetingId: meeting.id });
    throw new ApiError(503, 'sharing_unavailable', 'Sharing is not available right now. Nothing was shared.');
  }

  // Unfinished outputs are never shared as complete (APP07-F033.2 / OQ-46): the card lists only what was shared.
  const sharedParts = parts.filter((p) => !deferred.includes(p));
  if (!sharedParts.length) throw new ApiError(409, 'parts_not_ready', 'The selected parts aren’t ready yet, so nothing was shared. Try again when processing finishes.');

  const shareId = newId();
  const result = db().tx(() => {
    const r = insertMessage({
      conversationId: conv.id,
      senderId: input.ownerId,
      clientMsgId: input.clientMsgId,
      kind: 'share',
      // The owner explicitly chose to show this title to the conversation by confirming the share.
      data: { shareId, meetingId: meeting.id, meetingTitle: meeting.title, meetingStartedAt: meeting.started_at, parts: sharedParts, ownerId: input.ownerId },
      searchText: meeting.title,
    });
    db().run(
      'INSERT INTO chat_shares (id, conversation_id, message_id, meeting_id, owner_id, parts_json, grant_ids_json, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [shareId, conv.id, r.message.id, meeting.id, input.ownerId, JSON.stringify(sharedParts), JSON.stringify(grantIds), source, Date.now()],
    );
    link({ kind: 'meeting', id: meeting.id }, { kind: 'chat_message', id: r.message.id }, 'share_snapshot');
    return r;
  });
  fanout(conv.id, 'chat.message', { messageId: result.message.id });
  for (const uid of recipients) addActivity({ userId: uid, kind: 'share', actorId: input.ownerId, conversationId: conv.id, messageId: result.message.id });
  log.info('chat.meeting_shared', { conversationId: conv.id, meetingId: meeting.id, parts: sharedParts.length, deferred: deferred.length, recipients: recipients.length });
  return { message: toMessageDto(result.message, input.ownerId), created: true, deferredParts: deferred };
}
