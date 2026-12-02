import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { makeUser } from '../helpers/factories';
import { CONSENT_WORDING } from '@/server/services/cs14-consent-privacy/consent-gate';
import { changeSessionState, createRecordingSession, discardSegment, getSession, restoreSegment } from '@/server/services/cs04-capture/sessions';
import { addBookmark, listBookmarks, removeBookmark, updateBookmark } from '@/server/services/cs04-capture/bookmarks';
import { addPhotoMoment, deletePhotoMoment, listPhotoMoments, photoFile, updatePhotoMoment } from '@/server/services/cs04-capture/photos';
import { addSessionThought, listSessionThoughts } from '@/server/services/cs04-capture/thoughts';
import { descendants } from '@/server/services/cs02-core/lineage';

const consent = { wordingVersion: CONSENT_WORDING.version };
let n = 0;
const rid = () => `anc${Date.now().toString(36)}x${++n}`;
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 7), Buffer.from([0xff, 0xd9])]);

function live(userId: string) {
  const s = createRecordingSession({ userId, mode: 'new', clientRequestId: rid(), consent, deviceKind: 'computer', allowConcurrent: true });
  return changeSessionState(userId, s.id, { to: 'recording', tMs: 0, clientAtMs: Date.now() });
}

const searchHits = (q: string, ownerId: string) =>
  db().all<{ doc_id: string; doc_kind: string }>("SELECT doc_id, doc_kind FROM search_index WHERE search_index MATCH ? AND owner_id = ?", [q, ownerId]);

describe('[APP01-F059] bookmarks as anchors', () => {
  it('stores tap-to-bookmark markers, idempotent per client id, and lists them in timeline order', () => {
    const u = makeUser();
    const s = live(u.id);
    const b1 = addBookmark({ userId: u.id, meetingId: s.meeting_id, tMs: 65_000, clientId: 'client-bookmark-1' });
    const again = addBookmark({ userId: u.id, meetingId: s.meeting_id, tMs: 65_000, clientId: 'client-bookmark-1' });
    expect(again.id).toBe(b1.id);
    // A remote (e.g. a Watch client) may omit the timestamp: the live timeline is used.
    const b2 = addBookmark({ userId: u.id, meetingId: s.meeting_id, source: 'watch' });
    expect(b2.tMs).toBeGreaterThanOrEqual(0);
    expect(b2.source).toBe('watch');
    expect(listBookmarks(u.id, s.meeting_id).map((b) => b.id)).toEqual([b2.id, b1.id]);
    expect(updateBookmark(u.id, s.meeting_id, b1.id, { label: 'Pricing decision' }).label).toBe('Pricing decision');
    removeBookmark(u.id, s.meeting_id, b1.id);
    expect(listBookmarks(u.id, s.meeting_id)).toHaveLength(1);
    const other = makeUser();
    expect(() => addBookmark({ userId: other.id, meetingId: s.meeting_id, tMs: 1 })).toThrow(/not found/i);
  });

  it('needs a timestamp when the meeting is not recording', () => {
    const u = makeUser();
    const s = live(u.id);
    changeSessionState(u.id, s.id, { to: 'saved', channels: [] });
    expect(() => addBookmark({ userId: u.id, meetingId: s.meeting_id })).toThrow(/needs a timestamp/);
  });
});

describe('[APP13-F001] photo moments', () => {
  it('pins a photo to the timeline with OCR text that becomes searchable, with lineage', () => {
    const u = makeUser();
    const s = live(u.id);
    const p = addPhotoMoment({ userId: u.id, meetingId: s.meeting_id, bytes: JPEG, tMs: 120_000, clientId: 'client-photo-01', width: 640, height: 480 });
    expect(p).toMatchObject({ tMs: 120_000, ocrStatus: 'pending', mime: 'image/jpeg', width: 640 });
    expect(addPhotoMoment({ userId: u.id, meetingId: s.meeting_id, bytes: JPEG, tMs: 1, clientId: 'client-photo-01' }).id).toBe(p.id);
    const updated = updatePhotoMoment(u.id, s.meeting_id, p.id, { ocrText: 'Q3 roadmap\nLaunch in Lisbon' });
    expect(updated.ocrStatus).toBe('done');
    expect(searchHits('lisbon', u.id)).toEqual([{ doc_id: p.id, doc_kind: 'photo_ocr' }]);
    const refs = descendants({ kind: 'meeting', id: s.meeting_id }).map((r) => `${r.kind}:${r.id}`);
    expect(refs).toContain(`anchor:${p.id}`);
    const f = photoFile(u.id, s.meeting_id, p.id);
    expect(fs.readFileSync(f.absPath).equals(JPEG)).toBe(true);
    expect(listPhotoMoments(u.id, s.meeting_id)).toHaveLength(1);
    deletePhotoMoment(u.id, s.meeting_id, p.id);
    expect(fs.existsSync(f.absPath)).toBe(false);
    expect(searchHits('lisbon', u.id)).toHaveLength(0);
    expect(listPhotoMoments(u.id, s.meeting_id)).toHaveLength(0);
  });

  it('refuses non-images regardless of the declared type', () => {
    const u = makeUser();
    const s = live(u.id);
    expect(() => addPhotoMoment({ userId: u.id, meetingId: s.meeting_id, bytes: Buffer.from('<svg onload=alert(1)>'), declaredMime: 'image/jpeg', tMs: 1 })).toThrow(/JPEG, PNG or WebP/);
  });
});

describe('[APP07-F024 via recorder] My Thoughts box', () => {
  it('writes timestamped my_thought notes to the personal store, idempotent per client id', () => {
    const u = makeUser();
    const s = live(u.id);
    const t = addSessionThought({ userId: u.id, sessionId: s.id, body: 'Ask about the budget', tMs: 42_000, clientId: 'client-thought-1' });
    expect(addSessionThought({ userId: u.id, sessionId: s.id, body: 'Ask about the budget', tMs: 42_000, clientId: 'client-thought-1' }).id).toBe(t.id);
    addSessionThought({ userId: u.id, sessionId: s.id, body: 'Earlier idea', tMs: 1000 });
    expect(listSessionThoughts(u.id, s.id).map((x) => x.tMs)).toEqual([1000, 42_000]);
    const row = db().get<{ kind: string; meeting_id: string }>('SELECT kind, meeting_id FROM personal_notes WHERE id = ?', [t.id]);
    expect(row).toEqual({ kind: 'my_thought', meeting_id: s.meeting_id });
    // Owner-only index, never the shared search index.
    expect(searchHits('budget', u.id)).toHaveLength(0);
  });
});

describe('[APP01-F060.1][APP07-F023] short resumed segment Keep/Discard', () => {
  it('discards only the resumed segment and can restore it', () => {
    const u = makeUser();
    const s = live(u.id);
    changeSessionState(u.id, s.id, { to: 'saved', channels: [] });
    expect(() => discardSegment(u.id, s.id)).toThrow(/Only a resumed part/);
    const r = createRecordingSession({ userId: u.id, mode: 'resume', resumeMeetingId: s.meeting_id, clientRequestId: rid(), consent, deviceKind: 'computer' });
    db().run('UPDATE capture_session_meta SET base_sample = 16000 WHERE session_id = ?', [r.id]);
    changeSessionState(u.id, r.id, { to: 'recording', tMs: 1000 });
    expect(db().all("SELECT * FROM recording_gaps WHERE meeting_id = ? AND reason = 'resumed'", [s.meeting_id])).toHaveLength(1);
    discardSegment(u.id, r.id);
    expect(db().get<{ discarded_at: number | null }>('SELECT discarded_at FROM capture_uploads WHERE session_id = ?', [r.id])!.discarded_at).toBeTruthy();
    expect(db().all("SELECT * FROM recording_gaps WHERE meeting_id = ? AND reason = 'resumed'", [s.meeting_id])).toHaveLength(0);
    restoreSegment(u.id, r.id);
    expect(db().get<{ discarded_at: number | null }>('SELECT discarded_at FROM capture_uploads WHERE session_id = ?', [r.id])!.discarded_at).toBeNull();
    expect(getSession(r.id)!.state).toBe('recording');
  });
});
