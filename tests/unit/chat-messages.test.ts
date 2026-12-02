import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { makeUser } from '../helpers/factories';
import { pair } from '@/server/services/cs18-chat/people';
import { createGroup, getOrCreateDirect, listConversations, markRead, removeMember } from '@/server/services/cs18-chat/conversations';
import { deleteMessage, editMessage, listMessages, postMessage, searchChat } from '@/server/services/cs18-chat/messages';
import { listActivity } from '@/server/services/cs18-chat/activity';
import { setRetentionDays, sweepRetention, RETENTION_JOB } from '@/server/services/cs18-chat/retention';
import { memoryStore, SendQueue, type QueuedMessage } from '@/client/chat/send-queue';

function connect(a: string, b: string) {
  const [x, y] = pair(a, b);
  db().run('INSERT OR IGNORE INTO chat_connections (user_a, user_b, created_at) VALUES (?, ?, ?)', [x, y, Date.now()]);
}
let seq = 0;
const cid = () => `test-client-${Date.now()}-${++seq}`;

const ana = makeUser({ name: 'Ana' });
const bo = makeUser({ name: 'Bo' });
const cy = makeUser({ name: 'Cy' });
connect(ana.id, bo.id);
connect(ana.id, cy.id);

describe('[UF-02] idempotent client_msg_id — retries never duplicate', () => {
  it('posting the same clientMsgId twice stores one message', () => {
    const dm = getOrCreateDirect(ana.id, bo.id);
    const id = cid();
    const first = postMessage({ conversationId: dm.id, senderId: ana.id, clientMsgId: id, body: 'only once' });
    const second = postMessage({ conversationId: dm.id, senderId: ana.id, clientMsgId: id, body: 'only once' });
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.message.id).toBe(first.message.id);
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM chat_messages WHERE client_msg_id = ?', [id])!.n).toBe(1);
  });

  it('the offline send queue keeps one clientMsgId across transient failures and retries', async () => {
    const dm = getOrCreateDirect(ana.id, bo.id);
    let calls = 0;
    const seen: string[] = [];
    const queue = new SendQueue(memoryStore(), async (m: QueuedMessage) => {
      calls++;
      seen.push(m.clientMsgId);
      if (calls === 1) throw new Error('offline');
      postMessage({ conversationId: m.conversationId, senderId: ana.id, clientMsgId: m.clientMsgId, body: m.body });
      // Simulate a lost response: the client retries even though the server stored it.
      if (calls === 2) throw new Error('response lost');
      return { status: 'sent' };
    });
    await queue.enqueue({ conversationId: dm.id, body: 'queued while offline' });
    await queue.flush(); // offline
    expect(await queue.list()).toHaveLength(1);
    await queue.flush(); // stored, response lost
    await queue.flush(); // retry → server returns the same message
    expect(await queue.list()).toHaveLength(0);
    expect(new Set(seen).size).toBe(1);
    expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM chat_messages WHERE body = 'queued while offline'")!.n).toBe(1);
  });

  it('permanent refusals mark the queued message failed (kept for the user to retry or discard)', async () => {
    const queue = new SendQueue(memoryStore(), async () => ({ status: 'rejected', reason: 'You can’t send messages in this conversation.' }));
    const m = await queue.enqueue({ conversationId: 'c1', body: 'x' });
    await queue.flush();
    const [stored] = await queue.list();
    expect(stored.state).toBe('failed');
    expect(stored.clientMsgId).toBe(m.clientMsgId);
    await queue.discard(m.clientMsgId);
    expect(await queue.list()).toHaveLength(0);
  });
});

describe('[UF-02] real-time delivery to every member', () => {
  it('publishes chat.message (ids only, no content) to each member', () => {
    const g = createGroup({ creatorId: ana.id, title: 'Live', memberIds: [bo.id, cy.id] });
    const before = db().get<{ id: number }>('SELECT COALESCE(MAX(id), 0) AS id FROM event_log')!.id;
    const { message } = postMessage({ conversationId: g.id, senderId: bo.id, clientMsgId: cid(), body: 'secret plan' });
    const events = db().all<{ user_id: string; payload_json: string }>("SELECT user_id, payload_json FROM event_log WHERE id > ? AND type = 'chat.message'", [before]);
    expect(events.map((e) => e.user_id).sort()).toEqual([ana.id, bo.id, cy.id].sort());
    for (const e of events) {
      expect(JSON.parse(e.payload_json)).toEqual({ conversationId: g.id, messageId: message.id });
      expect(e.payload_json).not.toContain('secret');
    }
  });

  it('unread counts and read markers', () => {
    const dm = getOrCreateDirect(ana.id, cy.id);
    postMessage({ conversationId: dm.id, senderId: ana.id, clientMsgId: cid(), body: 'one' });
    postMessage({ conversationId: dm.id, senderId: ana.id, clientMsgId: cid(), body: 'two' });
    expect(listConversations(cy.id).find((c) => c.id === dm.id)!.unread).toBe(2);
    expect(listConversations(ana.id).find((c) => c.id === dm.id)!.unread).toBe(0);
    markRead(dm.id, cy.id);
    expect(listConversations(cy.id).find((c) => c.id === dm.id)!.unread).toBe(0);
  });
});

describe('[UF-02] Activity Center — mentions', () => {
  it('records a mention only for current members chosen in the composer', () => {
    const g = createGroup({ creatorId: ana.id, title: 'Mentions', memberIds: [bo.id] });
    const outsider = makeUser();
    const { message } = postMessage({ conversationId: g.id, senderId: ana.id, clientMsgId: cid(), body: '@Bo please review', mentions: [bo.id, outsider.id, ana.id] });
    expect(message.mentions).toEqual([bo.id]);
    const act = listActivity(bo.id).find((a) => a.kind === 'mention' && a.messageId === message.id);
    expect(act?.actor?.displayName).toBe('Ana');
    expect(listActivity(outsider.id)).toHaveLength(0);
    const n = db().get<{ title: string; body: string | null }>("SELECT title, body FROM notifications WHERE user_id = ? AND kind = 'chat_mention'", [bo.id])!;
    expect(n.title).not.toContain('review');
    expect(n.body).toBeNull();
  });
});

describe('[UF-02] chat search — FTS5, members only', () => {
  it('finds messages only in conversations the viewer currently belongs to', () => {
    const g = createGroup({ creatorId: ana.id, title: 'Search', memberIds: [bo.id, cy.id] });
    postMessage({ conversationId: g.id, senderId: ana.id, clientMsgId: cid(), body: 'The narwhal launch moves to Friday' });
    const outsider = makeUser();
    expect(searchChat(bo.id, 'narwhal').results).toHaveLength(1);
    expect(searchChat(outsider.id, 'narwhal').results).toHaveLength(0);
    removeMember({ actorId: cy.id, conversationId: g.id, userId: cy.id });
    expect(searchChat(cy.id, 'narwhal').results).toHaveLength(0);
  });

  it('edits re-index and deletes remove from search', () => {
    const dm = getOrCreateDirect(ana.id, bo.id);
    const { message } = postMessage({ conversationId: dm.id, senderId: ana.id, clientMsgId: cid(), body: 'axolotl draft' });
    editMessage(message.id, ana.id, 'capybara final');
    expect(searchChat(bo.id, 'axolotl').results).toHaveLength(0);
    expect(searchChat(bo.id, 'capybara').results).toHaveLength(1);
    expect(() => editMessage(message.id, bo.id, 'not mine')).toThrow(/not found/i);
    deleteMessage(message.id, ana.id);
    expect(searchChat(bo.id, 'capybara').results).toHaveLength(0);
    const tomb = listMessages(dm.id, bo.id).messages.find((m) => m.id === message.id)!;
    expect(tomb.deleted).toBe(true);
    expect(tomb.body).toBe('');
  });
});

describe('[UF-02][OQ-54] retention placeholder — keep indefinitely unless the sender sets a limit', () => {
  it('defaults to keep; a limit schedules a daily sweep that removes the sender’s old messages', () => {
    const dm = getOrCreateDirect(ana.id, bo.id);
    const { message } = postMessage({ conversationId: dm.id, senderId: bo.id, clientMsgId: cid(), body: 'old message' });
    db().run('UPDATE chat_messages SET created_at = ? WHERE id = ?', [Date.now() - 40 * 86_400_000, message.id]);
    expect(sweepRetention(bo.id).purged).toBe(0); // default: keep indefinitely
    setRetentionDays(bo.id, 30);
    expect(db().all('SELECT id FROM schedules WHERE user_id = ? AND kind = ?', [bo.id, RETENTION_JOB])).toHaveLength(1);
    expect(sweepRetention(bo.id).purged).toBeGreaterThanOrEqual(1);
    expect(db().get<{ deleted_at: number | null }>('SELECT deleted_at FROM chat_messages WHERE id = ?', [message.id])!.deleted_at).not.toBeNull();
    setRetentionDays(bo.id, null);
    expect(db().all('SELECT id FROM schedules WHERE user_id = ? AND kind = ?', [bo.id, RETENTION_JOB])).toHaveLength(0);
  });
});
