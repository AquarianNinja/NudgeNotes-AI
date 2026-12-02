import { beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { NextRequest } from 'next/server';
import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';

vi.mock('@/server/services/cs15-access/policy', () => ({
  shareMeetingParts: vi.fn(() => ({ grantIds: ['grant-1'], created: ['grant-1'], updated: [], deferredParts: [], batchId: 'b1', emailsQueued: 0 })),
  evaluateAccess: vi.fn(() => ({ allowed: false, parts: [], rights: { view: false, download: false, copy: false }, via: 'none' })),
  liveGrantsFor: vi.fn(() => []),
  revokeSourceShares: vi.fn(() => 0),
}));

import { liveGrantsFor, revokeSourceShares, shareMeetingParts } from '@/server/services/cs15-access/policy';
import { createSession } from '@/server/services/cs01-identity/auth';
import { pair } from '@/server/services/cs18-chat/people';
import { createGroup, createRoom, getOrCreateDirect, conversationDetail } from '@/server/services/cs18-chat/conversations';
import { fileForDownload, listFiles, MAX_FILE_BYTES, uploadChatFile } from '@/server/services/cs18-chat/files';
import { listMessages } from '@/server/services/cs18-chat/messages';
import { shareIntoConversation } from '@/server/services/cs18-chat/share';
import { removeMember } from '@/server/services/cs18-chat/conversations';
import * as fileRoute from '@/app/api/chat/files/[fileId]/route';
import * as shareRoute from '@/app/api/chat/conversations/[conversationId]/share/route';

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

const own = makeUser({ name: 'Owner' });
const mem = makeUser({ name: 'Member' });
const out = makeUser({ name: 'Outsider' });
connect(own.id, mem.id);

const share = vi.mocked(shareMeetingParts);
beforeEach(() => share.mockClear());

describe('[UF-02] Files — ≤ 25 MB, stored as attachment assets, download requires membership', () => {
  it('uploads once per clientMsgId and serves the file only to members', async () => {
    const dm = getOrCreateDirect(own.id, mem.id);
    const id = cid();
    const bytes = new TextEncoder().encode('hello file');
    const up = uploadChatFile({ conversationId: dm.id, uploaderId: own.id, clientMsgId: id, name: '../../evil<name>.txt', mime: 'text/plain', bytes });
    expect(up.created).toBe(true);
    expect(up.message.file!.name).toBe('evil_name_.txt');
    const again = uploadChatFile({ conversationId: dm.id, uploaderId: own.id, clientMsgId: id, name: 'x.txt', mime: 'text/plain', bytes });
    expect(again.created).toBe(false);
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM chat_files WHERE conversation_id = ?', [dm.id])!.n).toBe(1);

    const fileId = up.message.file!.id;
    const asset = db().get<{ role: string; meeting_id: string | null }>('SELECT m.role, m.meeting_id FROM media_assets m JOIN chat_files f ON f.asset_id = m.id WHERE f.id = ?', [fileId])!;
    expect(asset).toEqual({ role: 'attachment', meeting_id: null });
    expect(fs.readFileSync(fileForDownload(fileId, mem.id).absPath, 'utf8')).toBe('hello file');

    const ok = await call(fileRoute.GET, { userId: mem.id, url: `/api/chat/files/${fileId}`, params: { fileId } });
    expect(ok.status).toBe(200);
    expect(ok.headers.get('content-disposition')).toMatch(/^attachment/);
    expect(ok.headers.get('content-type')).toBe('application/octet-stream'); // non-image never renders inline
    const denied = await call(fileRoute.GET, { userId: out.id, url: `/api/chat/files/${fileId}`, params: { fileId } });
    expect(denied.status).toBe(404);
    expect(listFiles(out.id)).toHaveLength(0);
    expect(listFiles(mem.id).map((f) => f.id)).toContain(fileId);
  });

  it('refuses files over 25 MB and members who left lose file access', () => {
    const g = createGroup({ creatorId: own.id, title: 'Files', memberIds: [mem.id] });
    expect(() => uploadChatFile({ conversationId: g.id, uploaderId: own.id, clientMsgId: cid(), name: 'big.bin', mime: 'application/octet-stream', bytes: new Uint8Array(MAX_FILE_BYTES + 1) })).toThrow(/25 MB/);
    const up = uploadChatFile({ conversationId: g.id, uploaderId: own.id, clientMsgId: cid(), name: 'a.png', mime: 'image/png', bytes: new Uint8Array([1, 2, 3]) });
    removeMember({ actorId: mem.id, conversationId: g.id, userId: mem.id });
    expect(() => fileForDownload(up.message.file!.id, mem.id)).toThrow(/not found/i);
    expect(() => uploadChatFile({ conversationId: g.id, uploaderId: out.id, clientMsgId: cid(), name: 'x', mime: 'text/plain', bytes: new Uint8Array([1]) })).toThrow(/not found/i);
  });
});

describe('[UF-02][APP07-F032][X-11] sharing meeting content into chat goes through shareMeetingParts', () => {
  it('requires confirmation, then shares the chosen parts with the other members via the policy (source chat)', () => {
    const m = makeMeeting(own.id, { title: 'Pricing call' });
    const dm = getOrCreateDirect(own.id, mem.id);
    expect(() => shareIntoConversation({ ownerId: own.id, conversationId: dm.id, meetingId: m.id, parts: ['summary'], confirmed: false, clientMsgId: cid() })).toThrow(/confirm/i);
    expect(share).not.toHaveBeenCalled();

    const r = shareIntoConversation({ ownerId: own.id, conversationId: dm.id, meetingId: m.id, parts: ['summary'], confirmed: true, clientMsgId: cid() });
    expect(share).toHaveBeenCalledTimes(1);
    expect(share.mock.calls[0][0]).toEqual({ ownerId: own.id, meetingId: m.id, recipients: [{ userId: mem.id }], parts: ['summary'], source: 'chat', confirmed: true, sourceRef: dm.id });
    expect(r.message.share).toMatchObject({ meetingId: m.id, parts: ['summary'], meetingTitle: 'Pricing call', href: `/meetings/${m.id}` });
    expect(db().get<{ grant_ids_json: string }>('SELECT grant_ids_json FROM chat_shares WHERE message_id = ?', [r.message.id])!.grant_ids_json).toBe('["grant-1"]');
  });

  it('recipients are linked only to their own live grant; no grant → no link', () => {
    const m = makeMeeting(own.id);
    const dm = getOrCreateDirect(own.id, mem.id);
    const r = shareIntoConversation({ ownerId: own.id, conversationId: dm.id, meetingId: m.id, parts: ['summary'], confirmed: true, clientMsgId: cid() });
    vi.mocked(liveGrantsFor).mockImplementation((meetingId: string, userId: string) => (meetingId === m.id && userId === mem.id ? [{ id: 'grant-mem' } as never] : []));
    try {
      const asMember = listMessages(dm.id, mem.id).messages.find((x) => x.id === r.message.id)!;
      expect(asMember.share!.href).toBe('/v/grant-mem');
      const outsiderView = listMessages(dm.id, own.id).messages.find((x) => x.id === r.message.id)!;
      expect(outsiderView.share!.href).toBe(`/meetings/${m.id}`); // the owner
    } finally {
      vi.mocked(liveGrantsFor).mockImplementation(() => []);
    }
    const again = listMessages(dm.id, mem.id).messages.find((x) => x.id === r.message.id)!;
    expect(again.share!.href).toBeNull();
  });

  it('parts that are not ready are not shown as shared (OQ-46); if none are ready nothing is posted', () => {
    const m = makeMeeting(own.id);
    const dm = getOrCreateDirect(own.id, mem.id);
    share.mockReturnValueOnce({ grantIds: ['g'], created: ['g'], updated: [], deferredParts: ['transcript'], batchId: 'b', emailsQueued: 0 });
    const r = shareIntoConversation({ ownerId: own.id, conversationId: dm.id, meetingId: m.id, parts: ['summary', 'transcript'], confirmed: true, clientMsgId: cid() });
    expect(r.message.share!.parts).toEqual(['summary']);
    expect(r.deferredParts).toEqual(['transcript']);
    share.mockReturnValueOnce({ grantIds: [], created: [], updated: [], deferredParts: ['notes'], batchId: 'b', emailsQueued: 0 });
    const before = listMessages(dm.id, own.id).messages.length;
    expect(() => shareIntoConversation({ ownerId: own.id, conversationId: dm.id, meetingId: m.id, parts: ['notes'], confirmed: true, clientMsgId: cid() })).toThrow(/aren’t ready/);
    expect(listMessages(dm.id, own.id).messages.length).toBe(before);
  });

  it('leaving or being removed revokes the grants made through that conversation', () => {
    const third = makeUser({ name: 'Third' });
    connect(own.id, third.id);
    const m = makeMeeting(own.id);
    const { room } = createRoom({ ownerId: own.id, meetingId: m.id, memberIds: [mem.id, third.id] });
    removeMember({ actorId: own.id, conversationId: room.id, userId: third.id });
    expect(vi.mocked(revokeSourceShares)).toHaveBeenCalledWith({ source: 'room', sourceRef: room.id, userId: third.id });
    const g = createGroup({ creatorId: own.id, title: 'G', memberIds: [mem.id] });
    removeMember({ actorId: mem.id, conversationId: g.id, userId: mem.id });
    expect(vi.mocked(revokeSourceShares)).toHaveBeenCalledWith({ source: 'chat', sourceRef: g.id, userId: mem.id });
  });

  it('uses source room inside a Meeting Room and records shared parts on the room card', () => {
    const m = makeMeeting(own.id);
    const { room } = createRoom({ ownerId: own.id, meetingId: m.id, memberIds: [mem.id] });
    shareIntoConversation({ ownerId: own.id, conversationId: room.id, meetingId: m.id, parts: ['summary', 'actions'], confirmed: true, clientMsgId: cid() });
    expect(share.mock.calls[0][0].source).toBe('room');
    expect(conversationDetail(room.id, mem.id).room!.sharedParts).toEqual(['summary', 'actions']);
  });

  it('only the meeting owner can share it (others get 404)', () => {
    const m = makeMeeting(own.id);
    const dm = getOrCreateDirect(own.id, mem.id);
    expect(() => shareIntoConversation({ ownerId: mem.id, conversationId: dm.id, meetingId: m.id, parts: ['summary'], confirmed: true, clientMsgId: cid() })).toThrow(/not found/i);
    expect(share).not.toHaveBeenCalled();
  });

  it('if the policy is not available yet, nothing is posted and the API says so honestly', async () => {
    share.mockImplementationOnce(() => {
      throw new Error('sharing_not_implemented');
    });
    const m = makeMeeting(own.id);
    const dm = getOrCreateDirect(own.id, mem.id);
    const before = listMessages(dm.id, own.id).messages.length;
    const res = await call(shareRoute.POST, {
      userId: own.id,
      url: `/api/chat/conversations/${dm.id}/share`,
      method: 'POST',
      body: { meetingId: m.id, parts: ['summary'], confirmed: true, clientMsgId: cid() },
      params: { conversationId: dm.id },
    });
    expect(res.status).toBe(501);
    const json = (await res.json()) as { error: { code: string; message: string } };
    expect(json.error.code).toBe('sharing_unavailable');
    expect(json.error.message).toMatch(/not available yet/);
    expect(listMessages(dm.id, own.id).messages.length).toBe(before);
  });
});
