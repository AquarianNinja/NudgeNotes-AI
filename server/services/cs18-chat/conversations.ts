import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, badRequest, forbidden } from '@/server/lib/http';
import { getMeeting, getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { evaluateAccess, revokeSourceShares } from '@/server/services/cs15-access/policy';
import { meetingHrefFor } from './links';
import { log } from '@/server/lib/log';
import { publish } from '@/server/lib/events';
import { addActivity } from './activity';
import type { ConversationDetail, ConversationListItem, MessageKind, RoomCardDto, SharePartDto } from './dto';
import { areConnected, blockedByViewer, blockedEitherWay, pair, people } from './people';
import { currentMemberIds, fanout, getConversation, postBlockReason, requireMember, systemMessage, type ConversationRow, type MemberRow } from './store';

/**
 * Conversations (UF-02 R1): direct messages, group chats and Meeting Rooms linked to meetings.
 * No workspaces or channels in R1 (T-13.3). Only connected people can be messaged or added.
 */
export const MAX_GROUP_MEMBERS = 50;
export const ALL_PARTS: SharePartDto[] = ['summary', 'notes', 'actions', 'transcript', 'audio'];

function cleanTitle(title: string | null | undefined, fallback?: string) {
  const t = (title ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
  return t || fallback || null;
}

function addMemberRow(conversationId: string, userId: string, role: 'owner' | 'member', addedBy: string | null) {
  const now = Date.now();
  db().run(
    `INSERT INTO chat_members (conversation_id, user_id, role, added_by, joined_at, last_read_at) VALUES (?, ?, ?, ?, ?, 0)
     ON CONFLICT(conversation_id, user_id) DO UPDATE SET left_at = NULL, joined_at = excluded.joined_at, added_by = excluded.added_by`,
    [conversationId, userId, role, addedBy, now],
  );
}

/** Each new member must be an active, connected, unblocked person (owner-chosen membership). */
function assertAddable(actorId: string, userIds: string[]) {
  for (const uid of userIds) {
    if (uid === actorId) continue;
    const u = db().get<{ status: string }>('SELECT status FROM users WHERE id = ?', [uid]);
    if (!u || u.status === 'closed') throw badRequest('One of the selected people is no longer available.');
    if (!areConnected(actorId, uid)) throw badRequest('You can only add people you are connected with. Invite them by email first.');
    if (blockedEitherWay(actorId, uid)) throw badRequest('One of the selected people can’t be added.');
  }
}

export function getOrCreateDirect(userId: string, otherId: string): ConversationRow {
  if (userId === otherId) throw badRequest('You can’t start a chat with yourself.');
  const key = pair(userId, otherId).join(':');
  // The key contains both ids, so the caller is always a member of an existing pair chat (history stays
  // readable; posting is gated by postBlockReason — connection + blocks).
  const existing = db().get<ConversationRow>('SELECT * FROM chat_conversations WHERE direct_key = ?', [key]);
  if (existing) return existing;
  if (!areConnected(userId, otherId)) throw badRequest('You can only message people you are connected with. Invite them by email first.');
  if (blockedEitherWay(userId, otherId)) throw new ApiError(403, 'cannot_post', 'You can’t message this person.');
  const id = newId();
  const now = Date.now();
  db().tx(() => {
    db().run(
      "INSERT INTO chat_conversations (id, kind, title, direct_key, created_by, created_at, updated_at) VALUES (?, 'direct', NULL, ?, ?, ?, ?)",
      [id, key, userId, now, now],
    );
    addMemberRow(id, userId, 'member', userId);
    addMemberRow(id, otherId, 'member', userId);
  });
  return getConversation(id)!;
}

export function createGroup(input: { creatorId: string; title: string; memberIds: string[] }): ConversationRow {
  const memberIds = [...new Set(input.memberIds.filter((m) => m !== input.creatorId))];
  if (!memberIds.length) throw badRequest('Add at least one person.');
  if (memberIds.length + 1 > MAX_GROUP_MEMBERS) throw badRequest(`Groups can have up to ${MAX_GROUP_MEMBERS} people.`);
  const title = cleanTitle(input.title);
  if (!title) throw badRequest('Give the group a name.');
  assertAddable(input.creatorId, memberIds);
  const id = newId();
  const now = Date.now();
  db().tx(() => {
    db().run("INSERT INTO chat_conversations (id, kind, title, created_by, created_at, updated_at) VALUES (?, 'group', ?, ?, ?, ?)", [id, title, input.creatorId, now, now]);
    addMemberRow(id, input.creatorId, 'owner', input.creatorId);
    for (const m of memberIds) addMemberRow(id, m, 'member', input.creatorId);
    systemMessage(id, input.creatorId, 'created', memberIds);
  });
  for (const m of memberIds) addActivity({ userId: m, kind: 'group_added', actorId: input.creatorId, conversationId: id });
  fanout(id, 'chat.updated', { conversation: true });
  return getConversation(id)!;
}

/** One Meeting Room per meeting, created by the meeting owner; members are people the owner adds. */
export function createRoom(input: { ownerId: string; meetingId: string; title?: string | null; memberIds?: string[] }): { room: ConversationRow; created: boolean } {
  const meeting = getOwnedMeeting(input.meetingId, input.ownerId);
  const existing = db().get<ConversationRow>("SELECT * FROM chat_conversations WHERE kind = 'room' AND meeting_id = ?", [meeting.id]);
  if (existing) return { room: existing, created: false };
  const memberIds = [...new Set((input.memberIds ?? []).filter((m) => m !== input.ownerId))];
  if (memberIds.length + 1 > MAX_GROUP_MEMBERS) throw badRequest(`Rooms can have up to ${MAX_GROUP_MEMBERS} people.`);
  assertAddable(input.ownerId, memberIds);
  const id = newId();
  const now = Date.now();
  db().tx(() => {
    db().run("INSERT INTO chat_conversations (id, kind, title, meeting_id, created_by, created_at, updated_at) VALUES (?, 'room', ?, ?, ?, ?, ?)", [
      id,
      cleanTitle(input.title, meeting.title),
      meeting.id,
      input.ownerId,
      now,
      now,
    ]);
    addMemberRow(id, input.ownerId, 'owner', input.ownerId);
    for (const m of memberIds) addMemberRow(id, m, 'member', input.ownerId);
    systemMessage(id, input.ownerId, 'created', memberIds);
  });
  for (const m of memberIds) addActivity({ userId: m, kind: 'room_added', actorId: input.ownerId, conversationId: id });
  fanout(id, 'chat.updated', { conversation: true });
  log.info('chat.room_created', { conversationId: id, meetingId: meeting.id, members: memberIds.length + 1 });
  return { room: getConversation(id)!, created: true };
}

export function roomForMeeting(meetingId: string, ownerId: string) {
  getOwnedMeeting(meetingId, ownerId);
  return db().get<ConversationRow>("SELECT * FROM chat_conversations WHERE kind = 'room' AND meeting_id = ?", [meetingId]) ?? null;
}

export function addMembers(input: { actorId: string; conversationId: string; userIds: string[] }) {
  const { conv, member } = requireMember(input.conversationId, input.actorId);
  if (conv.kind === 'direct') throw badRequest('Start a group to chat with more people.');
  if (conv.kind === 'room' && member.role !== 'owner') throw forbidden('Only the room owner can add people.');
  const current = new Set(currentMemberIds(conv.id));
  const toAdd = [...new Set(input.userIds)].filter((u) => !current.has(u));
  if (!toAdd.length) return { added: [] as string[] };
  if (current.size + toAdd.length > MAX_GROUP_MEMBERS) throw badRequest(`Conversations can have up to ${MAX_GROUP_MEMBERS} people.`);
  assertAddable(input.actorId, toAdd);
  db().tx(() => {
    for (const u of toAdd) addMemberRow(conv.id, u, 'member', input.actorId);
    systemMessage(conv.id, input.actorId, 'added', toAdd);
  });
  for (const u of toAdd) addActivity({ userId: u, kind: conv.kind === 'room' ? 'room_added' : 'group_added', actorId: input.actorId, conversationId: conv.id });
  fanout(conv.id, 'chat.updated', { conversation: true });
  return { added: toAdd };
}

/** Leave (self) or remove (owner removes a member). Direct chats cannot be left. */
export function removeMember(input: { actorId: string; conversationId: string; userId: string }) {
  const { conv, member } = requireMember(input.conversationId, input.actorId);
  if (conv.kind === 'direct') throw badRequest('Direct chats can’t be left. Block the person instead if needed.');
  const self = input.userId === input.actorId;
  if (!self && member.role !== 'owner') throw forbidden('Only the owner can remove people.');
  const target = db().get<MemberRow>('SELECT * FROM chat_members WHERE conversation_id = ? AND user_id = ? AND left_at IS NULL', [conv.id, input.userId]);
  if (!target) return { removed: false };
  if (self && member.role === 'owner' && conv.kind === 'room') throw badRequest('The room owner can’t leave the room.');
  const before = currentMemberIds(conv.id);
  db().tx(() => {
    db().run('UPDATE chat_members SET left_at = ? WHERE conversation_id = ? AND user_id = ?', [Date.now(), conv.id, input.userId]);
    // A group whose owner leaves hands ownership to the longest-standing member.
    if (self && member.role === 'owner') {
      const heir = db().get<{ user_id: string }>('SELECT user_id FROM chat_members WHERE conversation_id = ? AND left_at IS NULL ORDER BY joined_at LIMIT 1', [conv.id]);
      if (heir) db().run("UPDATE chat_members SET role = 'owner' WHERE conversation_id = ? AND user_id = ?", [conv.id, heir.user_id]);
    }
    systemMessage(conv.id, input.actorId, self ? 'left' : 'removed', self ? [] : [input.userId]);
    // Meeting content shared through this conversation stops being visible to the person who left (X-11).
    // Same transaction: if revocation fails, the membership change is rolled back too.
    revokeSourceShares({ source: conv.kind === 'room' ? 'room' : 'chat', sourceRef: conv.id, userId: input.userId });
  });
  // Includes the person who left so their open views refresh (and then get 404).
  for (const uid of before) publish(uid, 'chat.updated', { conversationId: conv.id, conversation: true });
  return { removed: true };
}

export function renameConversation(input: { actorId: string; conversationId: string; title: string }) {
  const { conv, member } = requireMember(input.conversationId, input.actorId);
  if (conv.kind === 'direct') throw badRequest('Direct chats use the other person’s name.');
  if (conv.kind === 'room' && member.role !== 'owner') throw forbidden('Only the room owner can rename the room.');
  const title = cleanTitle(input.title);
  if (!title) throw badRequest('Give it a name.');
  db().run('UPDATE chat_conversations SET title = ?, updated_at = ? WHERE id = ?', [title, Date.now(), conv.id]);
  systemMessage(conv.id, input.actorId, 'renamed');
  fanout(conv.id, 'chat.updated', { conversation: true });
}

export function markRead(conversationId: string, userId: string) {
  requireMember(conversationId, userId);
  db().run('UPDATE chat_members SET last_read_at = ? WHERE conversation_id = ? AND user_id = ?', [Date.now(), conversationId, userId]);
}

function previewOf(kind: MessageKind, body: string, deleted: boolean) {
  if (deleted) return 'Message deleted';
  if (kind === 'file') return 'Shared a file';
  if (kind === 'share') return 'Shared meeting content';
  if (kind === 'system') return 'Conversation updated';
  return body.replace(/\s+/g, ' ').slice(0, 120);
}

export function listConversations(userId: string): ConversationListItem[] {
  const blocked = [...blockedByViewer(userId)];
  const blockedSql = blocked.length ? `AND (m.sender_id IS NULL OR m.sender_id NOT IN (${blocked.map(() => '?').join(',')}))` : '';
  const rows = db().all<ConversationRow & { role: 'owner' | 'member'; last_read_at: number; member_count: number }>(
    `SELECT c.*, me.role, me.last_read_at,
            (SELECT COUNT(*) FROM chat_members x WHERE x.conversation_id = c.id AND x.left_at IS NULL) AS member_count
       FROM chat_conversations c JOIN chat_members me ON me.conversation_id = c.id AND me.user_id = ? AND me.left_at IS NULL
      ORDER BY COALESCE(c.last_message_at, c.created_at) DESC LIMIT 300`,
    [userId],
  );
  const directOthers = new Map<string, string>();
  for (const r of rows) {
    if (r.kind !== 'direct' || !r.direct_key) continue;
    const other = r.direct_key.split(':').find((x) => x !== userId);
    if (other) directOthers.set(r.id, other);
  }
  const ppl = people(directOthers.values(), userId);
  return rows.map((r) => {
    const last = db().get<{ sender_id: string | null; kind: MessageKind; body: string; deleted_at: number | null }>(
      `SELECT sender_id, kind, body, deleted_at FROM chat_messages m WHERE m.conversation_id = ? ${blockedSql} ORDER BY m.created_at DESC LIMIT 1`,
      [r.id, ...blocked],
    );
    const unread =
      db().get<{ n: number }>(
        `SELECT COUNT(*) AS n FROM chat_messages m WHERE m.conversation_id = ? AND m.created_at > ? AND m.deleted_at IS NULL AND m.kind != 'system'
            AND (m.sender_id IS NULL OR m.sender_id != ?) ${blockedSql}`,
        [r.id, r.last_read_at, userId, ...blocked],
      )?.n ?? 0;
    const otherId = directOthers.get(r.id);
    const other = otherId ? (ppl.get(otherId) ?? null) : null;
    return {
      id: r.id,
      kind: r.kind,
      title: r.kind === 'direct' ? (other?.displayName ?? 'Direct chat') : (r.title ?? (r.kind === 'room' ? 'Meeting Room' : 'Group')),
      meetingId: r.kind === 'room' ? r.meeting_id : null,
      memberCount: r.member_count,
      myRole: r.role,
      otherUser: other,
      lastMessageAt: r.last_message_at,
      lastMessage: last ? { senderId: last.sender_id, kind: last.kind, preview: previewOf(last.kind, last.body, !!last.deleted_at) } : null,
      unread,
      blocked: r.kind === 'direct' && !!otherId && blockedEitherWay(userId, otherId),
    };
  });
}

function sharedPartsInRoom(conversationId: string, meetingId: string): SharePartDto[] {
  const rows = db().all<{ parts_json: string }>('SELECT parts_json FROM chat_shares WHERE conversation_id = ? AND meeting_id = ?', [conversationId, meetingId]);
  const set = new Set<SharePartDto>();
  for (const r of rows) for (const p of JSON.parse(r.parts_json) as SharePartDto[]) set.add(p);
  return ALL_PARTS.filter((p) => set.has(p));
}

function roomCard(conv: ConversationRow, viewerId: string): RoomCardDto {
  const meeting = conv.meeting_id ? getMeeting(conv.meeting_id) : undefined;
  const ownerId = meeting?.owner_id ?? conv.created_by;
  const ownerName = ownerId ? (people([ownerId], viewerId).get(ownerId)?.displayName ?? 'Owner') : 'Owner';
  const available = !!meeting && meeting.lifecycle_state === 'active';
  const viewerIsOwner = !!meeting && meeting.owner_id === viewerId;
  let access: RoomCardDto['access'] = { allowed: false, parts: [] };
  if (available && viewerIsOwner) access = { allowed: true, parts: ALL_PARTS };
  else if (available && meeting) {
    // Members see only what the access policy grants them (X-11). Never assumed from room membership.
    try {
      const d = evaluateAccess({ userId: viewerId, meetingId: meeting.id });
      access = { allowed: d.allowed, parts: d.allowed ? d.parts : [] };
    } catch (err) {
      log.errorOf('chat.room_access_failed', err, { conversationId: conv.id });
    }
  }
  return {
    meetingId: available ? conv.meeting_id : null,
    available,
    // The room title was chosen by the owner when creating the room; the meeting record itself is not exposed.
    title: conv.title ?? 'Meeting Room',
    startedAt: available ? (meeting?.started_at ?? null) : null,
    durationMs: available && viewerIsOwner ? (meeting?.duration_ms ?? null) : null,
    ownerName,
    viewerIsOwner,
    access,
    sharedParts: available && conv.meeting_id ? sharedPartsInRoom(conv.id, conv.meeting_id) : [],
    href: available && meeting && access.allowed ? meetingHrefFor(meeting.id, meeting.owner_id, viewerId) : null,
  };
}

export function conversationDetail(conversationId: string, userId: string): ConversationDetail {
  const { conv, member } = requireMember(conversationId, userId);
  const members = db().all<{ user_id: string; role: 'owner' | 'member' }>(
    'SELECT user_id, role FROM chat_members WHERE conversation_id = ? AND left_at IS NULL ORDER BY role DESC, joined_at',
    [conv.id],
  );
  const ppl = people(
    members.map((m) => m.user_id),
    userId,
  );
  const other = conv.kind === 'direct' ? members.find((m) => m.user_id !== userId) : undefined;
  const blockedReason = postBlockReason(conv, userId);
  return {
    id: conv.id,
    kind: conv.kind,
    title: conv.kind === 'direct' ? (other ? (ppl.get(other.user_id)?.displayName ?? 'Direct chat') : 'Direct chat') : (conv.title ?? 'Group'),
    myRole: member.role,
    members: members.map((m) => ({ ...(ppl.get(m.user_id) ?? { id: m.user_id, displayName: 'Unknown' }), role: m.role })),
    canPost: !blockedReason,
    blockedReason,
    room: conv.kind === 'room' ? roomCard(conv, userId) : null,
    lastReadAt: member.last_read_at,
  };
}
