import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { makeUser } from '../helpers/factories';
import { seedMeeting, SECRET_THOUGHT, zipEntries } from './lifecycle-fixture';
import { ARCHIVE_FOLDERS, buildArchive, requestArchive, archiveDownload } from '@/server/services/cs16-lifecycle/archive';
import { closureStatus, purgeAccount, requestClosure, restoreAccount } from '@/server/services/cs16-lifecycle/closure';
import { mediaRoot } from '@/server/services/cs03-storage/media-store';

const PASSWORD = 'test-password-123';

function addVoiceProfile(ownerId: string, meetingId: string) {
  const id = newId();
  db().run("INSERT INTO speaker_profiles (id, owner_id, display_name, consent_record_id, created_at, updated_at) VALUES (?, ?, 'Priya', 'consent-1', ?, ?)", [id, ownerId, Date.now(), Date.now()]);
  db().run("INSERT INTO speaker_profile_versions (id, profile_id, version_no, centroid_ciphertext, centroid_iv, centroid_tag, dims, created_at) VALUES (?, ?, 1, 'SECRET-CENTROID', 'iv', 'tag', 192, ?)", [newId(), id, Date.now()]);
  db().run('INSERT INTO speaker_profile_examples (id, profile_id, meeting_id, verified, created_at) VALUES (?, ?, ?, 1, ?)', [newId(), id, meetingId, Date.now()]);
  return id;
}

describe('[APP01-F023.3] full account data archive', () => {
  it('ZIP has START-HERE.html, Archive-Manifest.json, Export-Report.pdf and folders 01–13; folder 06 by default; no voice fingerprints', async () => {
    const owner = makeUser({ name: 'Archivist' });
    const fx = seedMeeting(owner.id);
    addVoiceProfile(owner.id, fx.meeting.id);
    const other = makeUser({ name: 'Someone else' });
    seedMeeting(other.id, { title: 'Not mine', audio: false });

    const req = requestArchive(owner.id);
    expect(req.status).toBe('queued');
    const progress: string[] = [];
    const done = await buildArchive(req.id, (_p, stage) => progress.push(stage));
    expect(done.status).toBe('ready');
    expect(progress).toContain('Meetings');
    const entries = await zipEntries(archiveDownload(owner.id, req.id).path);
    const names = [...entries.keys()];
    expect(names).toEqual(expect.arrayContaining(['START-HERE.html', 'Archive-Manifest.json', 'Export-Report.pdf']));
    expect(entries.get('Export-Report.pdf')!.subarray(0, 5).toString()).toBe('%PDF-');
    const manifest = JSON.parse(entries.get('Archive-Manifest.json')!.toString('utf8'));
    expect(manifest.folders.map((f: { folder: string }) => f.folder)).toEqual(ARCHIVE_FOLDERS.map((f) => f.dir));
    expect(manifest.folders).toHaveLength(13);
    expect(manifest.meetings.map((m: { title: string }) => m.title)).toEqual(['Quarterly planning']); // owner's own content only
    // Folders that have no store yet are reported, not silently empty.
    expect(manifest.folders.find((f: { folder: string }) => f.folder === '08-AI-Chats').notes.join(' ')).toMatch(/No ai chats store/i);
    // Recordings, transcripts, notes, diary.
    expect(names.some((n) => n.startsWith('02-Recordings/') && n.endsWith('.wav'))).toBe(true);
    expect(names.some((n) => n.startsWith('03-Transcripts/') && n.endsWith('transcript.json'))).toBe(true);
    expect(names.some((n) => n.startsWith('04-Notes/') && n.endsWith('notes.md'))).toBe(true);
    expect(entries.get('06-Office-Diary/my-thoughts.md')!.toString()).toContain(SECRET_THOUGHT);
    // Voice profiles listed with consent records only.
    const voice = entries.get('13-Consent-and-Privacy/voice-profiles.json')!.toString();
    expect(voice).toContain('consent-1');
    expect(voice).not.toContain('SECRET-CENTROID');
    expect(voice).not.toMatch(/centroid/i);
    // Secrets never exported.
    const everything = [...entries.values()].map((b) => b.toString('latin1')).join('\n');
    expect(everything).not.toContain('password_hash');
    expect(everything).not.toMatch(/"token_hash"/);
    expect(everything).not.toContain('Not mine');
    expect(entries.get('START-HERE.html')!.toString()).toContain('01-Account');
  }, 120_000);

  it('the owner can exclude folder 06 (My Thoughts, Personal Summaries)', async () => {
    const owner = makeUser({ name: 'Private' });
    seedMeeting(owner.id, { audio: false });
    const req = requestArchive(owner.id, { includePrivate: false });
    await buildArchive(req.id);
    const entries = await zipEntries(archiveDownload(owner.id, req.id).path);
    expect([...entries.keys()].some((n) => n.startsWith('06-Office-Diary/'))).toBe(false);
    expect([...entries.values()].map((b) => b.toString('utf8')).join('\n')).not.toContain(SECRET_THOUGHT);
    const other = makeUser();
    expect(() => archiveDownload(other.id, req.id)).toThrow(/not found/i);
  }, 120_000);
});

describe('[APP02-F036] account closure', () => {
  it('revokes links, MCP tokens and calendar connections and deletes voice profiles immediately; 30-day grace with restore', () => {
    const owner = makeUser({ name: 'Closer' });
    const fx = seedMeeting(owner.id, { audio: false });
    const now = Date.now();
    db().run("INSERT INTO share_links (id, meeting_id, owner_id, token_hash, token_ciphertext, token_iv, token_tag, state, created_at, updated_at) VALUES (?, ?, ?, ?, 'c', 'i', 't', 'active', ?, ?)", [newId(), fx.meeting.id, owner.id, newId(), now, now]);
    db().run("INSERT INTO mcp_personal_tokens (id, user_id, name, token_hash, prefix, scopes, created_at) VALUES (?, ?, 'pat', ?, 'nn_', 'read', ?)", [newId(), owner.id, newId(), now]);
    db().run(
      "INSERT INTO integration_connections (id, user_id, provider, ciphertext, iv, tag, status, created_at, updated_at) VALUES (?, ?, 'google', 'c', 'i', 't', 'connected', ?, ?)",
      [newId(), owner.id, now, now],
    );
    addVoiceProfile(owner.id, fx.meeting.id);

    expect(() => requestClosure(owner.id, 'wrong-password')).toThrow(/not correct/);
    const st = requestClosure(owner.id, PASSWORD);
    expect(st.status).toBe('closing');
    expect(st.graceUntil! - st.requestedAt!).toBe(30 * 86_400_000);
    expect(db().get<{ state: string }>('SELECT state FROM share_links WHERE meeting_id = ?', [fx.meeting.id])!.state).toBe('revoked');
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM mcp_personal_tokens WHERE user_id = ? AND revoked_at IS NULL', [owner.id])!.n).toBe(0);
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM integration_connections WHERE user_id = ?', [owner.id])!.n).toBe(0);
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM speaker_profiles WHERE owner_id = ?', [owner.id])!.n).toBe(0);
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?', [owner.id])!.n).toBe(0);
    expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM email_outbox WHERE related_user_id = ? AND kind = 'account_closure_requested'", [owner.id])!.n).toBe(1);
    // Cancelling the plan / closing never deleted data during grace.
    expect(db().get('SELECT 1 FROM meetings WHERE id = ?', [fx.meeting.id])).toBeTruthy();

    const restored = restoreAccount(owner.id);
    expect(restored.status).toBe('active');
    expect(db().get<{ state: string }>('SELECT state FROM share_links WHERE meeting_id = ?', [fx.meeting.id])!.state).toBe('revoked');
    expect(closureStatus(owner.id).canRestore).toBe(false);
  }, 60_000);

  it('after grace, permanent deletion includes files, then a completion email', () => {
    const owner = makeUser({ name: 'Leaver' });
    const fx = seedMeeting(owner.id);
    requestClosure(owner.id, PASSWORD);
    expect(purgeAccount(owner.id).result).toBe('not_due');
    db().run('UPDATE users SET grace_until = ? WHERE id = ?', [Date.now() - 1, owner.id]);
    const res = purgeAccount(owner.id);
    expect(res.result).toBe('purged');
    expect(db().get('SELECT 1 FROM users WHERE id = ?', [owner.id])).toBeUndefined();
    expect(db().get('SELECT 1 FROM meetings WHERE id = ?', [fx.meeting.id])).toBeUndefined();
    expect(db().get('SELECT 1 FROM personal_notes WHERE id = ?', [fx.thoughtId])).toBeUndefined();
    expect(fs.existsSync(fx.assets.originalPath!)).toBe(false);
    expect(fs.existsSync(path.join(mediaRoot(), owner.id))).toBe(false);
    expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM email_outbox WHERE to_email = ? AND kind = 'account_deleted'", [owner.email])!.n).toBe(1);
    expect(db().get<{ status: string }>('SELECT status FROM account_closures WHERE user_id = ?', [owner.id])!.status).toBe('purged');
  }, 120_000);

  it('a legal hold keeps the held meeting and an anonymised, closed account', () => {
    const owner = makeUser({ name: 'Held' });
    const fx = seedMeeting(owner.id, { audio: false });
    db().run('UPDATE meetings SET legal_hold = 1 WHERE id = ?', [fx.meeting.id]);
    requestClosure(owner.id, PASSWORD);
    db().run('UPDATE users SET grace_until = ? WHERE id = ?', [Date.now() - 1, owner.id]);
    expect(purgeAccount(owner.id).result).toBe('restricted');
    expect(db().get('SELECT 1 FROM meetings WHERE id = ?', [fx.meeting.id])).toBeTruthy();
    const u = db().get<{ status: string; email: string }>('SELECT status, email FROM users WHERE id = ?', [owner.id])!;
    expect(u.status).toBe('closed');
    expect(u.email).not.toBe(owner.email);
  });
});
