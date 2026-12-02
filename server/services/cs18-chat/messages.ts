import 'server-only';
import { db } from '@/server/db';
import { badRequest, notFound } from '@/server/lib/http';
import { deleteAssetFile, getAsset } from '@/server/services/cs03-storage/media-store';
import { ftsQuery, SNIPPET_CLOSE, SNIPPET_OPEN } from '@/server/services/cs17-personal/notes';
import { addActivity } from './activity';
import { meetingHrefFor } from './links';
import type { MessageDto, PersonDto, ShareDto, SharePartDto, SystemEvent } from './dto';
import { blockedByViewer, hasBlocked, people } from './people';
import {
  assertCanPost,
  currentMemberIds,
  fanout,
  insertMessage,
  MAX_MESSAGE_CHARS,
  removeFromSearch,
  requireMember,
  type MessageRow,
} from './store';

/**
 * Messages (UF-02 R1). Only current members read or post. Posting is idempotent on client_msg_id so the
 * offline send queue can retry safely. Every member gets a live `chat.message` event (ids only).
 * Not end-to-end encrypted (OQ-52 open) — the server stores readable text.
 */
const CLIENT_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

export function validateClientMsgId(id: string) {
  if (!CLIENT_ID_RE.test(id)) throw badRequest('Invalid client message id.');
}

/** `viewerId` personalises meeting links on share cards (owner → meeting, recipient → own grant only). */
export function toMessageDto(row: MessageRow, viewerId?: string): MessageDto {
  const data = (row.data_json ? JSON.parse(row.data_json) : {}) as Record<string, unknown>;
  const deleted = !!row.deleted_at;
  let file: MessageDto['file'] = null;
  let share: ShareDto | null = null;
  let system: MessageDto['system'] = null;
  if (!deleted && row.kind === 'file' && typeof data.fileId === 'string') {
    file = { id: data.fileId, name: String(data.name ?? 'file'), mime: String(data.mime ?? 'application/octet-stream'), bytes: Number(data.bytes ?? 0), url: `/api/chat/files/${data.fileId}` };
  }
  if (!deleted && row.kind === 'share' && typeof data.shareId === 'string') {
    share = {
      id: data.shareId,
      meetingId: String(data.meetingId),
      meetingTitle: String(data.meetingTitle ?? 'Meeting'),
      meetingStartedAt: typeof data.meetingStartedAt === 'number' ? data.meetingStartedAt : null,
      parts: (data.parts as SharePartDto[]) ?? [],
      ownerId: String(data.ownerId ?? row.sender_id ?? ''),
      href: viewerId ? meetingHrefFor(String(data.meetingId), String(data.ownerId ?? row.sender_id ?? ''), viewerId) : null,
    };
  }
  if (row.kind === 'system') {
    system = { event: data.event as SystemEvent, actorId: (data.actorId as string) ?? row.sender_id, targetIds: (data.targetIds as string[]) ?? [] };
  }
  return {
    id: row.id,
    clientMsgId: row.client_msg_id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    kind: row.kind,
    body: deleted ? '' : row.body,
    mentions: deleted ? [] : ((data.mentions as string[]) ?? []),
    createdAt: row.created_at,
    editedAt: row.edited_at,
    deleted,
    file,
    share,
    system,
  };
}

export function postMessage(input: { conversationId: string; senderId: string; clientMsgId: string; body: string; mentions?: string[] }) {
  validateClientMsgId(input.clientMsgId);
  const { conv } = requireMember(input.conversationId, input.senderId);
  const body = input.body.replace(/\r\n/g, '\n').trim();
  if (!body) throw badRequest('Write a message first.');
  if (body.length > MAX_MESSAGE_CHARS) throw badRequest(`Messages can be up to ${MAX_MESSAGE_CHARS} characters.`);
  assertCanPost(conv, input.senderId);
  const members = new Set(currentMemberIds(conv.id));
  // Mentions are explicit member ids chosen in the composer; anything else is ignored.
  const mentions = [...new Set(input.mentions ?? [])].filter((m) => m !== input.senderId && members.has(m)).slice(0, 20);
  const { message, created } = insertMessage({
    conversationId: conv.id,
    senderId: input.senderId,
    clientMsgId: input.clientMsgId,
    kind: 'text',
    body,
    data: mentions.length ? { mentions } : null,
    searchText: body,
  });
  if (created) {
    fanout(conv.id, 'chat.message', { messageId: message.id });
    for (const m of mentions) {
      if (hasBlocked(m, input.senderId)) continue;
      addActivity({ userId: m, kind: 'mention', actorId: input.senderId, conversationId: conv.id, messageId: message.id });
    }
  }
  return { message: toMessageDto(message), created };
}

export function listMessages(conversationId: string, viewerId: string, opts: { before?: number; limit?: number } = {}) {
  requireMember(conversationId, viewerId);
  const limit = Math.min(200, Math.max(1, opts.limit ?? 60));
  const blocked = [...blockedByViewer(viewerId)];
  const params: (string | number)[] = [conversationId];
  let sql = 'SELECT * FROM chat_messages WHERE conversation_id = ?';
  if (opts.before) {
    sql += ' AND created_at < ?';
    params.push(opts.before);
  }
  // People the viewer blocked: their messages are hidden from the viewer (OQ-53 placeholder rule).
  if (blocked.length) {
    sql += ` AND (kind = 'system' OR sender_id IS NULL OR sender_id NOT IN (${blocked.map(() => '?').join(',')}))`;
    params.push(...blocked);
  }
  sql += ' ORDER BY created_at DESC, id DESC LIMIT ?';
  params.push(limit + 1);
  const rows = db().all<MessageRow>(sql, params);
  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit).reverse();
  const messages = page.map((r) => toMessageDto(r, viewerId));
  const ids = new Set<string>();
  for (const m of messages) {
    if (m.senderId) ids.add(m.senderId);
    m.mentions.forEach((x) => ids.add(x));
    m.system?.targetIds.forEach((x) => ids.add(x));
  }
  const ppl = people(ids, viewerId);
  return { messages, people: Object.fromEntries(ppl) as Record<string, PersonDto>, hasMore };
}

function ownMessage(messageId: string, userId: string) {
  const row = db().get<MessageRow>('SELECT * FROM chat_messages WHERE id = ?', [messageId]);
  if (!row) throw notFound('Message not found');
  requireMember(row.conversation_id, userId); // non-members → 404
  if (row.sender_id !== userId || row.kind === 'system') throw notFound('Message not found');
  if (row.deleted_at) throw badRequest('This message was deleted.');
  return row;
}

export function editMessage(messageId: string, userId: string, bodyInput: string) {
  const row = ownMessage(messageId, userId);
  if (row.kind !== 'text') throw badRequest('Only text messages can be edited.');
  const body = bodyInput.replace(/\r\n/g, '\n').trim();
  if (!body) throw badRequest('A message can’t be empty. Delete it instead.');
  if (body.length > MAX_MESSAGE_CHARS) throw badRequest(`Messages can be up to ${MAX_MESSAGE_CHARS} characters.`);
  db().tx(() => {
    db().run('UPDATE chat_messages SET body = ?, edited_at = ? WHERE id = ?', [body, Date.now(), row.id]);
    removeFromSearch(row.id);
    db().run('INSERT INTO chat_search (body, message_id, conversation_id) VALUES (?, ?, ?)', [body, row.id, row.conversation_id]);
  });
  fanout(row.conversation_id, 'chat.message', { messageId: row.id, edited: true });
  return toMessageDto(db().get<MessageRow>('SELECT * FROM chat_messages WHERE id = ?', [row.id])!);
}

/** Soft delete: text and attachments are removed; a tombstone keeps the conversation readable. */
export function deleteMessage(messageId: string, userId: string) {
  const row = ownMessage(messageId, userId);
  purgeMessage(row);
  fanout(row.conversation_id, 'chat.message', { messageId: row.id, deleted: true });
}

export function purgeMessage(row: MessageRow) {
  db().tx(() => {
    db().run("UPDATE chat_messages SET body = '', data_json = NULL, deleted_at = ? WHERE id = ?", [Date.now(), row.id]);
    removeFromSearch(row.id);
    if (row.kind === 'file') {
      const files = db().all<{ id: string; asset_id: string }>('SELECT id, asset_id FROM chat_files WHERE message_id = ? AND deleted_at IS NULL', [row.id]);
      for (const f of files) {
        db().run('UPDATE chat_files SET deleted_at = ? WHERE id = ?', [Date.now(), f.id]);
        const asset = getAsset(f.asset_id);
        if (asset) {
          deleteAssetFile(asset);
          db().run('DELETE FROM media_assets WHERE id = ?', [asset.id]);
        }
      }
    }
  });
}

/** Chat search: FTS5 over message text and file names, restricted to the viewer's current conversations. */
export function searchChat(userId: string, q: string, limit = 50) {
  const match = ftsQuery(q);
  if (!match) return { results: [] };
  const blocked = [...blockedByViewer(userId)];
  const rows = db().all<{ message_id: string; snippet: string; conversation_id: string; kind: string; title: string | null; direct_key: string | null; sender_id: string | null; created_at: number }>(
    `SELECT s.message_id, snippet(chat_search, 0, '${SNIPPET_OPEN}', '${SNIPPET_CLOSE}', '…', 14) AS snippet,
            m.conversation_id, c.kind, c.title, c.direct_key, m.sender_id, m.created_at
       FROM chat_search s
       JOIN chat_messages m ON m.id = s.message_id AND m.deleted_at IS NULL
       JOIN chat_conversations c ON c.id = m.conversation_id
       JOIN chat_members cm ON cm.conversation_id = m.conversation_id AND cm.user_id = ? AND cm.left_at IS NULL
      WHERE chat_search MATCH ? ${blocked.length ? `AND (m.sender_id IS NULL OR m.sender_id NOT IN (${blocked.map(() => '?').join(',')}))` : ''}
      ORDER BY bm25(chat_search) LIMIT ?`,
    [userId, match, ...blocked, limit],
  );
  const ids = new Set<string>();
  for (const r of rows) {
    if (r.sender_id) ids.add(r.sender_id);
    if (r.direct_key) r.direct_key.split(':').forEach((x) => ids.add(x));
  }
  const ppl = people(ids, userId);
  return {
    results: rows.map((r) => {
      const otherId = r.kind === 'direct' ? r.direct_key?.split(':').find((x) => x !== userId) : undefined;
      return {
        messageId: r.message_id,
        conversationId: r.conversation_id,
        conversationTitle: r.kind === 'direct' ? (otherId ? (ppl.get(otherId)?.displayName ?? 'Direct chat') : 'Direct chat') : (r.title ?? 'Group'),
        conversationKind: r.kind,
        sender: r.sender_id ? (ppl.get(r.sender_id) ?? null) : null,
        snippet: r.snippet,
        createdAt: r.created_at,
      };
    }),
  };
}
