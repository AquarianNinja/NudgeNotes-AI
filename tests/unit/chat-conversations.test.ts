import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';
import { createSession } from '@/server/services/cs01-identity/auth';
import { pair } from '@/server/services/cs18-chat/people';
import { addMembers, conversationDetail, createGroup, createRoom, getOrCreateDirect, listConversations, removeMember } from '@/server/services/cs18-chat/conversations';
import { listMessages, postMessage } from '@/server/services/cs18-chat/messages';
import { blockUser, removeConnection, unblockUser } from '@/server/services/cs18-chat/connections';
import { shareIntoConversation } from '@/server/services/cs18-chat/share';
import { purgeAllChatData } from '@/server/services/cs18-chat/retention';
import { evaluateAccess } from '@/server/services/cs15-access/policy';
import * as messagesRoute from '@/app/api/chat/conversations/[conversationId]/messages/route';
import * as convRoute from '@/app/api/chat/conversations/[conversationId]/route';

type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;
function call(handler: unknown, opts: { userId: string; url: string; method?: string; body?: unknown; params?: Record<string, string> }) {
  const token = createSession(opts.userId);
  const req = new NextRequest(`http://localhost:3002${opts.url}`, {
    method: opts.method ?? 'GET',
    headers: { cookie: `nudge_session=${token}`, origin: 'http://localhost:3002', 'content-type': 'application/json' },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  return (handler as Handler)(req, { params: Promise.resolve(opts.params ?? {}) });
}

function connect(a: string, b: string) {
  const [x, y] = pair(a, b);
  db().run('INSERT OR IGNORE INTO chat_connections (user_a, user_b, created_at) VALUES (?, ?, ?)', [x, y, Date.now()]);
}

let seq = 0;
const cid = () => `test-client-${Date.now()}-${++seq}`;

const ann = makeUser({ name: 'Ann' });
const ben = makeUser({ name: 'Ben' });
const cat = makeUser({ name: 'Cat' });
const dan = makeUser({ name: 'Dan' });
connect(ann.id, ben.id);
connect(ann.id, cat.id);

describe('[UF-02] direct messages and group chats — only members read or post', () => {
  it('members read and post; non-members get 404 from the API', async () => {
    const dm = getOrCreateDirect(ann.id, ben.id);
    expect(getOrCreateDirect(ben.id, ann.id).id).toBe(dm.id); // one DM per pair
    postMessage({ conversationId: dm.id, senderId: ann.id, clientMsgId: cid(), body: 'hi Ben' });
    expect(listMessages(dm.id, ben.id).messages.map((m) => m.body)).toEqual(['hi Ben']);

    const params = { conversationId: dm.id };
    const read = await call(messagesRoute.GET, { userId: cat.id, url: `/api/chat/conversations/${dm.id}/messages`, params });
    expect(read.status).toBe(404);
    const post = await call(messagesRoute.POST, { userId: cat.id, url: `/api/chat/conversations/${dm.id}/messages`, method: 'POST', body: { clientMsgId: cid(), body: 'sneaky' }, params });
    expect(post.status).toBe(404);
    const detail = await call(convRoute.GET, { userId: cat.id, url: `/api/chat/conversations/${dm.id}`, params });
    expect(detail.status).toBe(404);
    const ok = await call(messagesRoute.POST, { userId: ben.id, url: `/api/chat/conversations/${dm.id}/messages`, method: 'POST', body: { clientMsgId: cid(), body: 'hello Ann' }, params });
    expect(ok.status).toBe(201);
  });

  it('DMs and groups are only possible with connections', () => {
    expect(() => getOrCreateDirect(ann.id, dan.id)).toThrow(/connected/);
    expect(() => createGroup({ creatorId: ann.id, title: 'Team', memberIds: [ben.id, dan.id] })).toThrow(/connected/);
    const g = createGroup({ creatorId: ann.id, title: 'Launch team', memberIds: [ben.id, cat.id] });
    expect(conversationDetail(g.id, cat.id).members).toHaveLength(3);
    // Ben is not connected to Cat, but sees her name (not her email) as a co-member.
    const catSeenByBen = conversationDetail(g.id, ben.id).members.find((m) => m.id === cat.id)!;
    expect(catSeenByBen.displayName).toBe('Cat');
    expect(catSeenByBen.email).toBeUndefined();
  });

  it('people who leave lose access', () => {
    const g = createGroup({ creatorId: ann.id, title: 'Temp', memberIds: [ben.id, cat.id] });
    removeMember({ actorId: cat.id, conversationId: g.id, userId: cat.id });
    expect(() => listMessages(g.id, cat.id)).toThrow(/not found/i);
    expect(listConversations(cat.id).find((c) => c.id === g.id)).toBeUndefined();
    expect(() => removeMember({ actorId: ben.id, conversationId: g.id, userId: ann.id })).toThrow(/owner/i);
  });
});

describe('[UF-02][OQ-53] blocked users can’t message', () => {
  it('a block stops DMs both ways and hides the blocked person’s group messages from the blocker', () => {
    const x = makeUser({ name: 'X' });
    const y = makeUser({ name: 'Y' });
    connect(x.id, y.id);
    connect(x.id, ann.id);
    connect(y.id, ann.id);
    const dm = getOrCreateDirect(x.id, y.id);
    const group = createGroup({ creatorId: ann.id, title: 'Mixed', memberIds: [x.id, y.id] });
    postMessage({ conversationId: group.id, senderId: y.id, clientMsgId: cid(), body: 'from y before block' });

    blockUser(x.id, y.id);
    expect(() => postMessage({ conversationId: dm.id, senderId: y.id, clientMsgId: cid(), body: 'hello?' })).toThrow(/can’t send/);
    expect(() => postMessage({ conversationId: dm.id, senderId: x.id, clientMsgId: cid(), body: 'hello?' })).toThrow(/can’t send/);
    expect(conversationDetail(dm.id, y.id).canPost).toBe(false);
    // Blocking removes the connection, so neither can start a new DM or add the other to groups.
    expect(() => createGroup({ creatorId: x.id, title: 'g', memberIds: [y.id] })).toThrow();
    // In shared groups the blocker no longer sees the blocked person's messages; others still do.
    expect(listMessages(group.id, x.id).messages.filter((m) => m.kind === 'text')).toHaveLength(0);
    expect(listMessages(group.id, ann.id).messages.filter((m) => m.kind === 'text')).toHaveLength(1);

    unblockUser(x.id, y.id);
    // Unblocking does not restore the connection — a fresh invitation is needed.
    expect(() => postMessage({ conversationId: dm.id, senderId: y.id, clientMsgId: cid(), body: 'hi' })).toThrow(/no longer connected/);
  });

  it('removing a connection stops new DM messages', () => {
    const p = makeUser();
    const q = makeUser();
    connect(p.id, q.id);
    const dm = getOrCreateDirect(p.id, q.id);
    removeConnection(p.id, q.id);
    expect(() => postMessage({ conversationId: dm.id, senderId: q.id, clientMsgId: cid(), body: 'hi' })).toThrow(/no longer connected/);
  });
});

describe('[UF-02] Meeting Rooms linked to meetings', () => {
  it('one room per meeting, created by the owner, members are people the owner adds', () => {
    const m = makeMeeting(ann.id, { title: 'Quarterly planning' });
    const { room, created } = createRoom({ ownerId: ann.id, meetingId: m.id, memberIds: [ben.id] });
    expect(created).toBe(true);
    expect(room.kind).toBe('room');
    expect(room.title).toBe('Quarterly planning');
    expect(createRoom({ ownerId: ann.id, meetingId: m.id }).created).toBe(false);
    // Non-owners can't create a room for someone else's meeting.
    expect(() => createRoom({ ownerId: ben.id, meetingId: m.id })).toThrow(/not found/i);
    // Only the owner adds members.
    expect(() => addMembers({ actorId: ben.id, conversationId: room.id, userIds: [cat.id] })).toThrow(/owner/i);
    addMembers({ actorId: ann.id, conversationId: room.id, userIds: [cat.id] });
    const card = conversationDetail(room.id, cat.id).room!;
    expect(card.viewerIsOwner).toBe(false);
    // Room membership alone grants no meeting access — the access policy decides (stub: none).
    expect(card.access.allowed).toBe(false);
    expect(conversationDetail(room.id, ann.id).room!.access.allowed).toBe(true);
    // Activity for added members.
    expect(db().all("SELECT id FROM chat_activity WHERE user_id = ? AND kind = 'room_added' AND conversation_id = ?", [cat.id, room.id])).toHaveLength(1);
  });

  it('with the real access policy, the chat card and the policy always agree (X-11)', () => {
    const m = makeMeeting(ann.id, { title: 'Policy check' });
    const dm = getOrCreateDirect(ann.id, ben.id);
    const before = listMessages(dm.id, ben.id).messages.length;
    let posted = false;
    try {
      shareIntoConversation({ ownerId: ann.id, conversationId: dm.id, meetingId: m.id, parts: ['summary'], confirmed: true, clientMsgId: cid() });
      posted = true;
    } catch (err) {
      // e.g. nothing ready to share yet — then nothing may be posted.
      expect((err as { status?: number }).status).toBeGreaterThanOrEqual(400);
    }
    const after = listMessages(dm.id, ben.id).messages;
    if (posted) {
      expect(evaluateAccess({ userId: ben.id, meetingId: m.id }).allowed).toBe(true);
      expect(after.find((x) => x.kind === 'share')!.share!.href).toMatch(/^\/v\//);
    } else {
      expect(after.length).toBe(before);
      expect(evaluateAccess({ userId: ben.id, meetingId: m.id }).allowed).toBe(false);
    }
  });

  it('[APP02-F036] account-closure hook removes what the user sent and their chat relationships', () => {
    const z = makeUser({ name: 'Zed' });
    connect(ann.id, z.id);
    const dm = getOrCreateDirect(ann.id, z.id);
    postMessage({ conversationId: dm.id, senderId: z.id, clientMsgId: cid(), body: 'goodbye text' });
    purgeAllChatData(z.id);
    const msgs = listMessages(dm.id, ann.id).messages.filter((x) => x.kind === 'text');
    expect(msgs.every((x) => x.deleted && x.body === '')).toBe(true);
    expect(db().all('SELECT 1 FROM chat_connections WHERE user_a = ? OR user_b = ?', [z.id, z.id])).toHaveLength(0);
    expect(() => listMessages(dm.id, z.id)).toThrow(/not found/i);
  });

  it('a room for a discarded meeting shows as unavailable', () => {
    const m = makeMeeting(ann.id);
    const { room } = createRoom({ ownerId: ann.id, meetingId: m.id, memberIds: [ben.id] });
    db().run("UPDATE meetings SET lifecycle_state = 'recently_discarded' WHERE id = ?", [m.id]);
    const card = conversationDetail(room.id, ben.id).room!;
    expect(card.available).toBe(false);
    expect(card.meetingId).toBeNull();
  });
});
