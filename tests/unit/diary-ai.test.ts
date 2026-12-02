import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';

vi.mock('@/server/services/cs10-ai/gateway', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/server/services/cs10-ai/gateway')>();
  return { ...orig, generateStructured: vi.fn() };
});

import { generateStructured, AiError } from '@/server/services/cs10-ai/gateway';
import { createThought, getOwnedNote, listThoughts } from '@/server/services/cs17-personal/notes';
import { estimateDiaryAi, runDiaryAi } from '@/server/services/cs17-personal/ai';
import { storeKey } from '@/server/services/cs01-identity/vault';

const gen = vi.mocked(generateStructured);
const owner = makeUser({ name: 'Owner' });
const other = makeUser({ name: 'Other' });

beforeEach(() => gen.mockReset());

describe('[APP07-F024][X-15] optional AI organise / summarise / rewrite', () => {
  it('shows an honest "not configured" estimate without calling the AI', () => {
    const t = createThought({ ownerId: owner.id, body: 'one' });
    const est = estimateDiaryAi(owner.id, 'summarise', [t.id]);
    expect(est.available).toBe(false);
    expect(gen).not.toHaveBeenCalled();
  });

  it('estimates the cost before running (BYOK tokens)', () => {
    const u = makeUser();
    storeKey(u.id, 'anthropic', 'sk-ant-test-0000');
    const t = createThought({ ownerId: u.id, body: 'A thought about budgets and timelines' });
    const est = estimateDiaryAi(u.id, 'organise', [t.id]);
    expect(est.available).toBe(true);
    if (est.available) {
      expect(est.unit).toBe('tokens');
      expect(est.amount).toBeGreaterThan(0);
    }
  });

  it('requires explicit approval', async () => {
    const t = createThought({ ownerId: owner.id, body: 'one' });
    await expect(runDiaryAi({ ownerId: owner.id, action: 'summarise', noteIds: [t.id], approved: false })).rejects.toThrow(/confirm/i);
    expect(gen).not.toHaveBeenCalled();
  });

  it('saves results as NEW notes (originals kept), metered as diary_ai, with lineage to every source', async () => {
    const m = makeMeeting(owner.id);
    const a = createThought({ ownerId: owner.id, body: 'budget is tight', meetingId: m.id, tMs: 1000 });
    const b = createThought({ ownerId: owner.id, body: 'timeline slips two weeks', meetingId: m.id, tMs: 2000 });
    gen.mockResolvedValueOnce({ data: { notes: [{ title: 'Summary', body: '- Budget tight\n- Timeline slips', category: 'Risks' }] }, usage: { inputTokens: 10, outputTokens: 10 }, model: 'x', removedLinks: 0 });
    const before = listThoughts(owner.id).length;
    const r = await runDiaryAi({ ownerId: owner.id, action: 'summarise', noteIds: [a.id, b.id], approved: true });
    expect(gen).toHaveBeenCalledTimes(1);
    const args = gen.mock.calls[0][0];
    expect(args.activity).toBe('diary_ai');
    expect(args.userApproved).toBe(true);
    // Notes are passed as untrusted content (RG-01), never as instructions.
    expect(args.untrusted.map((p) => p.source)).toEqual(['personal_note', 'personal_note']);
    expect(args.task).not.toContain('budget is tight');

    expect(r.created).toHaveLength(1);
    const created = r.created[0];
    expect(created.source).toBe('ai');
    expect(created.meeting_id).toBe(m.id);
    expect(listThoughts(owner.id).length).toBe(before + 1);
    expect(getOwnedNote(a.id, owner.id).body).toBe('budget is tight');
    const edges = db().all<{ from_id: string }>("SELECT from_id FROM lineage_edges WHERE to_kind = 'personal_note' AND to_id = ? AND relation = 'derived_from'", [created.id]);
    expect(edges.map((e) => e.from_id).sort()).toEqual([a.id, b.id].sort());
  });

  it('cannot process someone else’s notes', async () => {
    const t = createThought({ ownerId: other.id, body: 'not yours' });
    await expect(runDiaryAi({ ownerId: owner.id, action: 'rewrite', noteIds: [t.id], approved: true })).rejects.toThrow(/not found/i);
    expect(() => estimateDiaryAi(owner.id, 'rewrite', [t.id])).toThrow(/not found/i);
    expect(gen).not.toHaveBeenCalled();
  });

  it('surfaces AI gateway errors without creating notes', async () => {
    const t = createThought({ ownerId: owner.id, body: 'x' });
    gen.mockRejectedValueOnce(new AiError('not_configured', 'Add a key'));
    const before = listThoughts(owner.id).length;
    await expect(runDiaryAi({ ownerId: owner.id, action: 'rewrite', noteIds: [t.id], approved: true })).rejects.toBeInstanceOf(AiError);
    expect(listThoughts(owner.id).length).toBe(before);
  });
});
