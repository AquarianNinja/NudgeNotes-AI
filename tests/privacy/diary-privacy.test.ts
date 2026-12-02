import { describe, expect, it, vi } from 'vitest';
import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';
import { createThought, updateThought, searchDiary, purgeAllPersonalNotes } from '@/server/services/cs17-personal/notes';
import { convertToAction } from '@/server/services/cs17-personal/convert';
import { createReminder } from '@/server/services/cs17-personal/reminders';

const owner = makeUser({ name: 'Owner' });

describe('[APP07-F024] private by default — never in shared indexes, meeting actions or logs', () => {
  it('thought text is written only to the owner-only thoughts_index, never to the shared search index', () => {
    const m = makeMeeting(owner.id);
    const t = createThought({ ownerId: owner.id, title: 'Quokka', body: 'quokkasecret about the merger', meetingId: m.id, tMs: 5000 });
    updateThought(t.id, owner.id, { body: 'quokkasecret about the merger, updated' });
    for (const table of ['search_index', 'search_exact']) {
      const rows = db().all(`SELECT * FROM ${table} WHERE ${table} MATCH 'quokkasecret'`);
      expect(rows).toHaveLength(0);
    }
    const own = db().all<{ owner_id: string }>("SELECT owner_id FROM thoughts_index WHERE thoughts_index MATCH 'quokkasecret'");
    expect(own).toHaveLength(1);
    expect(own[0].owner_id).toBe(owner.id);
  });

  it('a meeting-linked thought converted to an action never joins the meeting’s (shareable) actions', () => {
    const m = makeMeeting(owner.id);
    const t = createThought({ ownerId: owner.id, body: 'private follow-up', meetingId: m.id });
    convertToAction({ ownerId: owner.id, noteId: t.id });
    expect(db().all('SELECT id FROM action_items WHERE meeting_id = ?', [m.id])).toHaveLength(0);
  });

  it('a meeting’s lineage never reaches personal notes (so shares/exports walking it cannot include them)', () => {
    const m = makeMeeting(owner.id);
    const t = createThought({ ownerId: owner.id, body: 'mine', meetingId: m.id });
    const edge = db().get("SELECT 1 AS ok FROM lineage_edges WHERE from_kind = 'meeting' AND from_id = ? AND to_kind = 'personal_note' AND to_id = ?", [m.id, t.id]);
    expect(edge).toBeUndefined();
  });

  it('privacy-safe logs: note content, labels and search terms are never logged', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const prev = process.env.NUDGE_LOG_QUIET;
    process.env.NUDGE_LOG_QUIET = '0';
    try {
      const t = createThought({ ownerId: owner.id, body: 'wombatcontent deeply private' });
      createReminder({ ownerId: owner.id, noteId: t.id, kind: 'reminder', remindAt: Date.now() + 3600_000, label: 'wombatlabel' });
      searchDiary(owner.id, 'wombatcontent');
      convertToAction({ ownerId: owner.id, noteId: t.id });
      const all = [...spy.mock.calls, ...warn.mock.calls, ...err.mock.calls].flat().join('\n');
      expect(all).not.toMatch(/wombat/);
    } finally {
      process.env.NUDGE_LOG_QUIET = prev;
      spy.mockRestore();
      warn.mockRestore();
      err.mockRestore();
    }
  });

  it('[APP02-F036] account-closure hook removes every personal note, index row and reminder schedule', () => {
    const u = makeUser();
    const t = createThought({ ownerId: u.id, body: 'closurecheck text' });
    createReminder({ ownerId: u.id, noteId: t.id, kind: 'reminder', remindAt: Date.now() + 3600_000 });
    purgeAllPersonalNotes(u.id);
    expect(db().all('SELECT id FROM personal_notes WHERE owner_id = ?', [u.id])).toHaveLength(0);
    expect(db().all("SELECT note_id FROM thoughts_index WHERE thoughts_index MATCH 'closurecheck'")).toHaveLength(0);
    expect(db().all("SELECT id FROM schedules WHERE user_id = ? AND kind = 'reminder.fire'", [u.id])).toHaveLength(0);
  });

  it('no audio is ever stored for dictated thoughts (dictation is text-only)', () => {
    const before = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM media_assets')!.n;
    createThought({ ownerId: owner.id, body: 'dictated words', source: 'dictated' });
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM media_assets')!.n).toBe(before);
  });
});
