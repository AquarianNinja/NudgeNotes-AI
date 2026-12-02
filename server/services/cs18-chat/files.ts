import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, badRequest, notFound } from '@/server/lib/http';
import { absolutePath, assetDir, extFor, getAsset, registerAsset } from '@/server/services/cs03-storage/media-store';
import { link } from '@/server/services/cs02-core/lineage';
import type { FileDto } from './dto';
import { toMessageDto, validateClientMsgId } from './messages';
import { people } from './people';
import { assertCanPost, fanout, findByClientId, insertMessage, requireMember } from './store';

/**
 * Chat Files (UF-02 R1). Small-file upload in one request (no chunking), at most 25 MB, stored as a
 * media asset with role 'attachment'. Downloads require current membership of the file's conversation.
 */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MIME_RE = /^[a-z0-9][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+-]*$/i;
/** Types safe to show inline (images only). Everything else downloads as an attachment. */
export const INLINE_SAFE = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export function safeFileName(name: string) {
  const base = path.basename(name.replace(/\\/g, '/'));
  const cleaned = base.replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '_').trim();
  return (cleaned || 'file').slice(0, 180);
}

export function uploadChatFile(input: { conversationId: string; uploaderId: string; clientMsgId: string; name: string; mime: string; bytes: Uint8Array }) {
  validateClientMsgId(input.clientMsgId);
  const { conv } = requireMember(input.conversationId, input.uploaderId);
  assertCanPost(conv, input.uploaderId);
  const existing = findByClientId(input.uploaderId, input.clientMsgId);
  if (existing) {
    if (existing.conversation_id !== conv.id) throw badRequest('This message id was already used.');
    return { message: toMessageDto(existing), created: false };
  }
  if (!input.bytes.byteLength) throw badRequest('The file is empty.');
  if (input.bytes.byteLength > MAX_FILE_BYTES) throw new ApiError(413, 'file_too_large', 'Files can be up to 25 MB.');
  const name = safeFileName(input.name);
  const mime = MIME_RE.test(input.mime) ? input.mime.toLowerCase() : 'application/octet-stream';
  const fileId = newId();
  const assetId = newId();
  const abs = path.join(assetDir(input.uploaderId, null), `chat-${assetId}.${extFor(mime, name)}`);
  fs.writeFileSync(abs, input.bytes);
  try {
    const result = db().tx(() => {
      registerAsset({ id: assetId, ownerId: input.uploaderId, meetingId: null, role: 'attachment', mime, absPath: abs, label: name, data: { source: 'chat', conversationId: conv.id, fileId } });
      const r = insertMessage({
        conversationId: conv.id,
        senderId: input.uploaderId,
        clientMsgId: input.clientMsgId,
        kind: 'file',
        data: { fileId, name, mime, bytes: input.bytes.byteLength },
        searchText: name,
      });
      if (!r.created) throw new ApiError(409, 'duplicate', 'Already uploaded.');
      db().run(
        'INSERT INTO chat_files (id, conversation_id, message_id, asset_id, uploader_id, name, mime, bytes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [fileId, conv.id, r.message.id, assetId, input.uploaderId, name, mime, input.bytes.byteLength, Date.now()],
      );
      link({ kind: 'chat_message', id: r.message.id }, { kind: 'media_asset', id: assetId }, 'contains');
      return r;
    });
    fanout(conv.id, 'chat.message', { messageId: result.message.id });
    return { message: toMessageDto(result.message), created: true };
  } catch (err) {
    fs.rmSync(abs, { force: true });
    if (err instanceof ApiError && err.code === 'duplicate') {
      const again = findByClientId(input.uploaderId, input.clientMsgId);
      if (again) return { message: toMessageDto(again), created: false };
    }
    throw err;
  }
}

interface ChatFileRow {
  id: string;
  conversation_id: string;
  message_id: string | null;
  asset_id: string;
  uploader_id: string | null;
  name: string;
  mime: string;
  bytes: number;
  created_at: number;
  deleted_at: number | null;
}

/** Download gate: the file must exist, not be deleted, and the viewer must be a current member. */
export function fileForDownload(fileId: string, userId: string) {
  const f = db().get<ChatFileRow>('SELECT * FROM chat_files WHERE id = ? AND deleted_at IS NULL', [fileId]);
  if (!f) throw notFound('File not found');
  requireMember(f.conversation_id, userId);
  const asset = getAsset(f.asset_id);
  if (!asset) throw notFound('File not found');
  return { name: f.name, mime: f.mime, bytes: f.bytes, absPath: absolutePath(asset.path) };
}

export function listFiles(userId: string, conversationId?: string) {
  if (conversationId) requireMember(conversationId, userId);
  const rows = db().all<ChatFileRow & { conv_title: string | null; conv_kind: string; direct_key: string | null }>(
    `SELECT f.*, c.title AS conv_title, c.kind AS conv_kind, c.direct_key
       FROM chat_files f
       JOIN chat_conversations c ON c.id = f.conversation_id
       JOIN chat_members cm ON cm.conversation_id = f.conversation_id AND cm.user_id = ? AND cm.left_at IS NULL
      WHERE f.deleted_at IS NULL ${conversationId ? 'AND f.conversation_id = ?' : ''}
      ORDER BY f.created_at DESC LIMIT 300`,
    conversationId ? [userId, conversationId] : [userId],
  );
  const ids = new Set<string>();
  for (const r of rows) {
    if (r.uploader_id) ids.add(r.uploader_id);
    r.direct_key?.split(':').forEach((x) => ids.add(x));
  }
  const ppl = people(ids, userId);
  return rows.map((r) => {
    const otherId = r.conv_kind === 'direct' ? r.direct_key?.split(':').find((x) => x !== userId) : undefined;
    const file: FileDto = { id: r.id, name: r.name, mime: r.mime, bytes: r.bytes, url: `/api/chat/files/${r.id}` };
    return {
      ...file,
      conversationId: r.conversation_id,
      conversationTitle: r.conv_kind === 'direct' ? (otherId ? (ppl.get(otherId)?.displayName ?? 'Direct chat') : 'Direct chat') : (r.conv_title ?? 'Group'),
      uploader: r.uploader_id ? (ppl.get(r.uploader_id) ?? null) : null,
      createdAt: r.created_at,
    };
  });
}
