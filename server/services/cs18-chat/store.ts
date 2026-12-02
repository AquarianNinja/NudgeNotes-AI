import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, conflict, notFound } from '@/server/lib/http';
import { publish, type LiveEventType } from '@/server/lib/events';
import type { ConversationKind, MessageKind } from './dto';
import { areConnected, blockedEitherWay } from './people';

/** Team Chat storage primitives (CS-18). Membership is the only key to a conversation. */
export interface ConversationRow {
  id: string;
  kind: ConversationKind;
  title: string | null;
  meeting_id: string | null;
  direct_key: string | null;
  created_by: string | null;
  last_message_at: number | null;
  created_at: number;
  updated_at: number;
}

export interface MemberRow {
  conversation_id: string;
  user_id: string;
  role: 'owner' | 'member';
  added_by: string | null;
  joined_at: number;
  last_read_at: number;
  left_at: number | null;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  client_msg_id: string;
  kind: MessageKind;
  body: string;
  data_json: string | null;
  created_at: number;
  edited_at: number | null;
  deleted_at: number | null;
}

export const MAX_MESSAGE_CHARS = 4000;

export function getConversation(id: string) {
  return db().get<ConversationRow>('SELECT * FROM chat_conversations WHERE id = ?', [id]);
}

/** Current members only. Non-members (or people who left) get 404 — existence is never revealed. */
export function requireMember(conversationId: string, userId: string): { conv: ConversationRow; member: MemberRow } {
  const conv = getConversation(conversationId);
  const member = conv
    ? db().get<MemberRow>('SELECT * FROM chat_members WHERE conversation_id = ? AND user_id = ? AND left_at IS NULL', [conversationId, userId])
    : undefined;
  if (!conv || !member) throw notFound('Conversation not found');
  return { conv, member };
}

export function currentMemberIds(conversationId: string): string[] {
  return db()
    .all<{ user_id: string }>('SELECT user_id FROM chat_members WHERE conversation_id = ? AND left_at IS NULL', [conversationId])
    .map((r) => r.user_id);
}

/** Real-time delivery: one live event per current member (payload carries ids only, never content). */
export function fanout(conversationId: string, type: LiveEventType, payload: Record<string, unknown>, opts: { exclude?: string[] } = {}) {
  for (const uid of currentMemberIds(conversationId)) {
    if (opts.exclude?.includes(uid)) continue;
    publish(uid, type, { conversationId, ...payload });
  }
}

/** Why the user cannot post here (null = can post). Direct chats refuse posting when either side blocked the other. */
export function postBlockReason(conv: ConversationRow, userId: string): string | null {
  if (conv.kind !== 'direct') return null;
  const other = currentMemberIds(conv.id).find((u) => u !== userId);
  if (!other) return 'This conversation has no other member.';
  if (blockedEitherWay(userId, other)) return 'You can’t send messages in this conversation.';
  if (!areConnected(userId, other)) return 'You’re no longer connected with this person. Invite them again to keep chatting.';
  return null;
}

export function assertCanPost(conv: ConversationRow, userId: string) {
  const reason = postBlockReason(conv, userId);
  if (reason) throw new ApiError(403, 'cannot_post', reason);
}

export function findByClientId(senderId: string, clientMsgId: string) {
  return db().get<MessageRow>('SELECT * FROM chat_messages WHERE sender_id = ? AND client_msg_id = ?', [senderId, clientMsgId]);
}

/**
 * Idempotent insert keyed by (sender, client_msg_id): offline retries and double submits return the
 * stored message instead of creating a duplicate (UF-02 offline drafts / send queue).
 */
export function insertMessage(input: {
  conversationId: string;
  senderId: string;
  clientMsgId?: string;
  kind: MessageKind;
  body?: string;
  data?: Record<string, unknown> | null;
  searchText?: string | null;
}): { message: MessageRow; created: boolean } {
  const clientMsgId = input.clientMsgId ?? `srv:${newId()}`;
  const existing = findByClientId(input.senderId, clientMsgId);
  if (existing) {
    if (existing.conversation_id !== input.conversationId) throw conflict('This message id was already used in another conversation.');
    return { message: existing, created: false };
  }
  const id = newId();
  const now = Date.now();
  const res = db().tx(() => {
    const r = db().run(
      `INSERT INTO chat_messages (id, conversation_id, sender_id, client_msg_id, kind, body, data_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(sender_id, client_msg_id) DO NOTHING`,
      [id, input.conversationId, input.senderId, clientMsgId, input.kind, input.body ?? '', input.data ? JSON.stringify(input.data) : null, now],
    );
    if (Number(r.changes) === 0) return false;
    if (input.searchText?.trim()) {
      db().run('INSERT INTO chat_search (body, message_id, conversation_id) VALUES (?, ?, ?)', [input.searchText, id, input.conversationId]);
    }
    db().run('UPDATE chat_conversations SET last_message_at = ?, updated_at = ? WHERE id = ?', [now, now, input.conversationId]);
    return true;
  });
  if (!res) return { message: findByClientId(input.senderId, clientMsgId)!, created: false };
  return { message: db().get<MessageRow>('SELECT * FROM chat_messages WHERE id = ?', [id])!, created: true };
}

export function systemMessage(conversationId: string, actorId: string, event: 'created' | 'added' | 'removed' | 'left' | 'renamed', targetIds: string[] = []) {
  return insertMessage({ conversationId, senderId: actorId, kind: 'system', data: { event, actorId, targetIds } }).message;
}

export function removeFromSearch(messageId: string) {
  db().run('DELETE FROM chat_search WHERE message_id = ?', [messageId]);
}
