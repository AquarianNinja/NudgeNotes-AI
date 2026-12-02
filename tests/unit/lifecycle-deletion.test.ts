import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { makeUser } from '../helpers/factories';
import { seedMeeting, SECRET_THOUGHT } from './lifecycle-fixture';
import { discardMeeting, inventoryFor, lifecycleRecord, listDiscarded, requestPermanentDeletion, restoreMeeting, runPurge, sweepDue } from '@/server/services/cs16-lifecycle/deletion';
import { combineInventories, meetingInventory } from '@/server/services/cs16-lifecycle/inventory';
import { createVersion, ensureArtifact } from '@/server/services/cs02-core/versioning';
import { descendants } from '@/server/services/cs02-core/lineage';
import { mediaRoot } from '@/server/services/cs03-storage/media-store';
import { updateSettings } from '@/server/services/cs01-identity/settings';
import { getMeeting } from '@/server/services/cs02-core/meetings';

const owner = makeUser({ name: 'Owner' });
const recipient = makeUser({ name: 'Recipient' });

function shareMeeting(meetingId: string) {
  const now = Date.now();
  const grant = newId();
  db().run(
    `INSERT INTO share_grants (id, meeting_id, owner_id, source, batch_id, recipient_email, recipient_user_id, parts_json, state, token_hash, created_at, updated_at)
     VALUES (?, ?, ?, 'invitation', ?, ?, ?, '["summary"]', 'accepted', ?, ?, ?)`,
    [grant, meetingId, owner.id, newId(), recipient.email, recipient.id, newId(), now, now],
  );
  const linkId = newId();
  db().run(
    `INSERT INTO share_links (id, meeting_id, owner_id, token_hash, token_ciphertext, token_iv, token_tag, state, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'c', 'i', 't', 'active', ?, ?)`,
    [linkId, meetingId, owner.id, newId(), now, now],
  );
  return { grant, linkId };
}

const searchCount = (meetingId: string) => db().get<{ n: number }>('SELECT COUNT(*) AS n FROM search_index WHERE meeting_id = ?', [meetingId])!.n;

describe('[APP01-F060][APP01-F060.2] discard → Recently Discarded', () => {
  it('removes from search and the Action Center, revokes shared links, and schedules the purge', () => {
    updateSettings(owner.id, { recentlyDiscardedDays: 7 });
    const fx = seedMeeting(owner.id, { audio: false });
    const s = shareMeeting(fx.meeting.id);
    expect(searchCount(fx.meeting.id)).toBeGreaterThan(0);
    const res = discardMeeting(owner.id, fx.meeting.id);
    expect(res.state).toBe('recently_discarded');
    expect(res.revoked).toBeGreaterThanOrEqual(2);
    const m = getMeeting(fx.meeting.id)!;
    expect(m.lifecycle_state).toBe('recently_discarded');
    expect(m.purge_after! - m.discarded_at!).toBe(7 * 86_400_000);
    expect(searchCount(fx.meeting.id)).toBe(0);
    expect(db().get<{ state: string }>('SELECT state FROM share_grants WHERE id = ?', [s.grant])!.state).toBe('revoked');
    expect(db().get<{ state: string }>('SELECT state FROM share_links WHERE id = ?', [s.linkId])!.state).toBe('revoked');
    expect(db().get<{ h: number | null }>('SELECT lifecycle_hidden_at AS h FROM action_items WHERE id = ?', [fx.actionId])!.h).not.toBeNull();
    expect(db().get('SELECT 1 FROM jobs WHERE kind = ? AND meeting_id = ?', ['lifecycle.purge', fx.meeting.id])).toBeTruthy();
    expect(listDiscarded(owner.id).map((d) => d.id)).toContain(fx.meeting.id);
    const transitions = db().all<{ to_state: string }>("SELECT to_state FROM state_transitions WHERE machine = 'deletion' AND entity_id = ?", [fx.meeting.id]);
    expect(transitions.map((t) => t.to_state)).toEqual(['recently_discarded']);
  });

  it('restored meetings return PRIVATE without reinstating revoked access, and come back to search', () => {
    const fx = seedMeeting(owner.id, { audio: false });
    const s = shareMeeting(fx.meeting.id);
    discardMeeting(owner.id, fx.meeting.id);
    restoreMeeting(owner.id, fx.meeting.id);
    const m = getMeeting(fx.meeting.id)!;
    expect(m.lifecycle_state).toBe('active');
    expect(m.discarded_at).toBeNull();
    expect(db().get<{ state: string }>('SELECT state FROM share_grants WHERE id = ?', [s.grant])!.state).toBe('revoked');
    expect(db().get<{ state: string }>('SELECT state FROM share_links WHERE id = ?', [s.linkId])!.state).toBe('revoked');
    expect(searchCount(fx.meeting.id)).toBeGreaterThan(0);
    expect(db().get<{ h: number | null }>('SELECT lifecycle_hidden_at AS h FROM action_items WHERE id = ?', [fx.actionId])!.h).toBeNull();
    const states = db().all<{ to_state: string }>("SELECT to_state FROM state_transitions WHERE machine = 'deletion' AND entity_id = ? ORDER BY at, rowid", [fx.meeting.id]).map((t) => t.to_state);
    expect(states).toEqual(['recently_discarded', 'restored', 'active']);
    expect(db().get<{ status: string }>("SELECT status FROM jobs WHERE kind = 'lifecycle.purge' AND meeting_id = ?", [fx.meeting.id])!.status).toBe('cancelled');
  });

  it('a not-yet-due purge job is skipped and re-scheduled', () => {
    const fx = seedMeeting(owner.id, { audio: false });
    discardMeeting(owner.id, fx.meeting.id);
    expect(runPurge(fx.meeting.id).result).toBe('not_due');
    expect(getMeeting(fx.meeting.id)).toBeTruthy();
  });
});

describe('[APP01-F060.2] content inventory before deletion', () => {
  it('lists only artifacts that exist with counts and sizes; everything else "Not Created"', () => {
    const fx = seedMeeting(owner.id);
    const inv = meetingInventory(fx.meeting.id);
    const by = Object.fromEntries(inv.map((i) => [i.key, i]));
    expect(by.audio).toMatchObject({ status: 'present', count: 2 });
    expect(by.audio.bytes).toBeGreaterThan(100_000);
    expect(by.transcripts).toMatchObject({ status: 'present', count: 2 });
    expect(by.thoughts).toMatchObject({ count: 1, fate: 'kept_unlinked' });
    expect(by.photos).toMatchObject({ status: 'not_created', bytes: null });
    expect(by.mindnote.status).toBe('not_created');
    expect(inventoryFor(owner.id, fx.meeting.id, { includeThoughts: true }).items.find((i) => i.key === 'thoughts')!.fate).toBe('deleted');
    const fx2 = seedMeeting(owner.id, { audio: false });
    const combined = combineInventories([inv, meetingInventory(fx2.meeting.id)]);
    expect(combined.find((i) => i.key === 'transcripts')!.count).toBe(4);
    expect(combined.find((i) => i.key === 'audio')!.count).toBe(2);
  });
});

describe('[APP01-F060.2][X-13] permanent deletion walks the lineage graph', () => {
  it('deletes files and rows, keeps My Thoughts unlinked, keeps independent MindNote copies unlinked', async () => {
    const fx = seedMeeting(owner.id);
    // Meeting-owned MindNote + an independent copy derived from it.
    const mn = ensureArtifact({ meetingId: fx.meeting.id, ownerId: owner.id, kind: 'mindnote' });
    const mnv = createVersion({ artifactId: mn.id, origin: 'generate', content: { nodes: ['a'] }, createdBy: null });
    const copy = ensureArtifact({ meetingId: null, ownerId: owner.id, kind: 'mindnote', forceNew: true });
    const copyV = createVersion({ artifactId: copy.id, origin: 'merge', content: { nodes: ['a'] }, createdBy: owner.id, sources: [{ kind: 'artifact_version', id: mnv.id }] });
    const refsBefore = descendants({ kind: 'meeting', id: fx.meeting.id }).length;
    expect(refsBefore).toBeGreaterThan(8);
    expect(fs.existsSync(fx.assets.originalPath!)).toBe(true);

    discardMeeting(owner.id, fx.meeting.id);
    const r = requestPermanentDeletion(owner.id, [fx.meeting.id]);
    expect(r.queued).toEqual([fx.meeting.id]);
    expect(getMeeting(fx.meeting.id)!.lifecycle_state).toBe('permanent_removal_pending');
    const res = runPurge(fx.meeting.id);
    expect(res.result).toBe('purged');

    expect(getMeeting(fx.meeting.id)).toBeUndefined();
    expect(fs.existsSync(fx.assets.originalPath!)).toBe(false);
    expect(fs.existsSync(fx.assets.canonicalPath!)).toBe(false);
    expect(fs.existsSync(path.join(mediaRoot(), owner.id, fx.meeting.id))).toBe(false);
    for (const t of ['artifacts', 'media_assets', 'anchors', 'action_items', 'speakers']) {
      expect(db().get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t} WHERE meeting_id = ?`, [fx.meeting.id])!.n).toBe(0);
    }
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM artifact_versions WHERE id IN (?, ?)', [fx.transcript.v1, fx.transcript.v2])!.n).toBe(0);
    expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM lineage_edges WHERE (from_kind = 'meeting' AND from_id = ?) OR (to_kind = 'meeting' AND to_id = ?)", [fx.meeting.id, fx.meeting.id])!.n).toBe(0);
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM search_index WHERE meeting_id = ?', [fx.meeting.id])!.n).toBe(0);
    // My Thoughts kept and unlinked by default.
    const thought = db().get<{ meeting_id: string | null; body: string }>('SELECT meeting_id, body FROM personal_notes WHERE id = ?', [fx.thoughtId])!;
    expect(thought).toEqual({ meeting_id: null, body: SECRET_THOUGHT });
    // Independent copy kept, its edge from the deleted version removed.
    expect(db().get('SELECT 1 FROM artifacts WHERE id = ?', [copy.id])).toBeTruthy();
    expect(db().get('SELECT 1 FROM artifact_versions WHERE id = ?', [copyV.id])).toBeTruthy();
    expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM lineage_edges WHERE from_kind = 'artifact_version' AND from_id = ?", [mnv.id])!.n).toBe(0);
    // Tombstone without content + full state history.
    const rec = lifecycleRecord(fx.meeting.id)!;
    expect(rec.state).toBe('permanently_deleted');
    expect(rec.summary_json).not.toContain('Quarterly');
    const states = db().all<{ to_state: string }>("SELECT to_state FROM state_transitions WHERE machine = 'deletion' AND entity_id = ? ORDER BY at, rowid", [fx.meeting.id]).map((t) => t.to_state);
    expect(states).toEqual(['recently_discarded', 'permanent_removal_pending', 'permanently_deleted']);
    expect(db().get<{ v: number }>('PRAGMA secure_delete')!).toMatchObject({ secure_delete: 1 });
  });

  it('owner-selected inclusion deletes My Thoughts too', () => {
    const fx = seedMeeting(owner.id, { audio: false });
    requestPermanentDeletion(owner.id, [fx.meeting.id], { includeThoughts: true });
    runPurge(fx.meeting.id);
    expect(db().get('SELECT 1 FROM personal_notes WHERE id = ?', [fx.thoughtId])).toBeUndefined();
    expect(db().get('SELECT 1 FROM thoughts_index WHERE note_id = ?', [fx.thoughtId])).toBeUndefined();
  });

  it('meeting-derived voice examples are removed', () => {
    const fx = seedMeeting(owner.id, { audio: false });
    const profile = newId();
    db().run("INSERT INTO speaker_profiles (id, owner_id, display_name, consent_record_id, created_at, updated_at) VALUES (?, ?, 'P', 'c1', ?, ?)", [profile, owner.id, Date.now(), Date.now()]);
    db().run('INSERT INTO speaker_profile_examples (id, profile_id, meeting_id, speaker_id, verified, created_at) VALUES (?, ?, ?, ?, 1, ?)', [newId(), profile, fx.meeting.id, fx.speakers.contact, Date.now()]);
    expect(meetingInventory(fx.meeting.id).find((i) => i.key === 'voice')!.count).toBe(1);
    requestPermanentDeletion(owner.id, [fx.meeting.id]);
    runPurge(fx.meeting.id);
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM speaker_profile_examples WHERE profile_id = ?', [profile])!.n).toBe(0);
  });
});

describe('[APP01-F060.2] legal holds are respected', () => {
  it('Removal Restricted blocks the purge and keeps every file', () => {
    const fx = seedMeeting(owner.id);
    db().run('UPDATE meetings SET legal_hold = 1 WHERE id = ?', [fx.meeting.id]);
    const r = requestPermanentDeletion(owner.id, [fx.meeting.id]);
    expect(r.restricted).toEqual([fx.meeting.id]);
    expect(getMeeting(fx.meeting.id)!.lifecycle_state).toBe('removal_restricted');
    expect(runPurge(fx.meeting.id).result).toBe('restricted');
    expect(fs.existsSync(fx.assets.originalPath!)).toBe(true);
    expect(getMeeting(fx.meeting.id)).toBeTruthy();
    // Hold lifted → the sweep finishes the requested removal.
    db().run('UPDATE meetings SET legal_hold = 0 WHERE id = ?', [fx.meeting.id]);
    expect(sweepDue()).toBeGreaterThanOrEqual(1);
    expect(runPurge(fx.meeting.id).result).toBe('purged');
    expect(fs.existsSync(fx.assets.originalPath!)).toBe(false);
  });

  it('discard of an elapsed retention with a hold becomes Removal Restricted', () => {
    const fx = seedMeeting(owner.id, { audio: false });
    discardMeeting(owner.id, fx.meeting.id);
    db().run('UPDATE meetings SET legal_hold = 1, purge_after = ? WHERE id = ?', [Date.now() - 1, fx.meeting.id]);
    expect(runPurge(fx.meeting.id).result).toBe('restricted');
    restoreMeeting(owner.id, fx.meeting.id);
    expect(getMeeting(fx.meeting.id)!.lifecycle_state).toBe('active');
  });
});

describe('[APP01-F060] guards', () => {
  it('cannot discard while recording is active', () => {
    const fx = seedMeeting(owner.id, { audio: false });
    db().run("INSERT INTO recording_sessions (id, meeting_id, owner_id, source_type, state, created_at) VALUES (?, ?, ?, 'browser', 'recording', ?)", [newId(), fx.meeting.id, owner.id, Date.now()]);
    expect(() => discardMeeting(owner.id, fx.meeting.id)).toThrow(/Stop the recording/);
  });

  it('other users cannot discard, restore or delete', () => {
    const fx = seedMeeting(owner.id, { audio: false });
    expect(() => discardMeeting(recipient.id, fx.meeting.id)).toThrow(/not found/i);
    expect(() => requestPermanentDeletion(recipient.id, [fx.meeting.id])).toThrow(/not found/i);
  });
});
