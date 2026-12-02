import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { publish } from '@/server/lib/events';
import { notify } from '@/server/services/cs20-notify/notifications';
import type { ActivityDto } from './dto';
import { people } from './people';

/**
 * Activity Center (UF-02 R1): mentions, invitations, accepted connections, meeting shares and being
 * added to groups/rooms. Each item also raises one notification (X-17) whose preview never includes
 * message text or names — only a generic sentence and a link.
 */
export type ActivityKind = ActivityDto['kind'];

const TITLES: Record<ActivityKind, string> = {
  mention: 'You were mentioned in Team Chat',
  invitation: 'New Team Chat invitation',
  connection: 'Your Team Chat invitation was accepted',
  share: 'Meeting content was shared with you in Team Chat',
  room_added: 'You were added to a Meeting Room',
  group_added: 'You were added to a group chat',
};

export function addActivity(input: { userId: string; kind: ActivityKind; actorId?: string | null; conversationId?: string | null; messageId?: string | null; invitationId?: string | null }) {
  const id = newId();
  db().run(
    'INSERT INTO chat_activity (id, user_id, kind, actor_id, conversation_id, message_id, invitation_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, input.userId, input.kind, input.actorId ?? null, input.conversationId ?? null, input.messageId ?? null, input.invitationId ?? null, Date.now()],
  );
  notify({
    userId: input.userId,
    kind: `chat_${input.kind}`,
    title: TITLES[input.kind],
    link: input.conversationId ? `/chat/${input.conversationId}` : '/chat/activity',
    dedupeKey: input.messageId ? `chat:${input.kind}:${input.messageId}` : input.invitationId ? `chat:${input.kind}:${input.invitationId}` : undefined,
  });
  publish(input.userId, 'chat.updated', { activity: true });
  return id;
}

export function listActivity(userId: string, limit = 100): ActivityDto[] {
  const rows = db().all<{
    id: string;
    kind: ActivityKind;
    actor_id: string | null;
    conversation_id: string | null;
    message_id: string | null;
    invitation_id: string | null;
    created_at: number;
    read_at: number | null;
    conv_title: string | null;
    conv_kind: string | null;
    is_member: number | null;
    inv_status: string | null;
    inv_expires: number | null;
  }>(
    `SELECT a.*, c.title AS conv_title, c.kind AS conv_kind,
            (SELECT 1 FROM chat_members m WHERE m.conversation_id = a.conversation_id AND m.user_id = a.user_id AND m.left_at IS NULL) AS is_member,
            i.status AS inv_status, i.expires_at AS inv_expires
       FROM chat_activity a
       LEFT JOIN chat_conversations c ON c.id = a.conversation_id
       LEFT JOIN chat_invitations i ON i.id = a.invitation_id
      WHERE a.user_id = ?
      ORDER BY a.created_at DESC LIMIT ?`,
    [userId, limit],
  );
  const ppl = people(
    rows.map((r) => r.actor_id),
    userId,
  );
  return rows.map((r) => {
    // Conversation details only while the viewer is still a member.
    const member = r.is_member === 1;
    let invitationStatus = r.inv_status;
    if (invitationStatus === 'pending' && r.inv_expires != null && r.inv_expires < Date.now()) invitationStatus = 'expired';
    return {
      id: r.id,
      kind: r.kind,
      actor: r.actor_id ? (ppl.get(r.actor_id) ?? null) : null,
      conversationId: member ? r.conversation_id : null,
      conversationTitle: member ? (r.conv_kind === 'direct' ? (r.actor_id ? (ppl.get(r.actor_id)?.displayName ?? null) : null) : r.conv_title) : null,
      messageId: member ? r.message_id : null,
      invitationId: r.invitation_id,
      invitationStatus,
      createdAt: r.created_at,
      read: r.read_at !== null,
    };
  });
}

export function markActivityRead(userId: string, ids: string[] | 'all') {
  const now = Date.now();
  if (ids === 'all') db().run('UPDATE chat_activity SET read_at = ? WHERE user_id = ? AND read_at IS NULL', [now, userId]);
  else for (const id of ids) db().run('UPDATE chat_activity SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL', [now, id, userId]);
  publish(userId, 'chat.updated', { activity: true });
}

export function unreadActivityCount(userId: string) {
  return db().get<{ n: number }>('SELECT COUNT(*) AS n FROM chat_activity WHERE user_id = ? AND read_at IS NULL', [userId])?.n ?? 0;
}
