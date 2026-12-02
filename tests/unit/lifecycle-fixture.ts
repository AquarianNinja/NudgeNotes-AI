import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import type { NotesContent, TranscriptContent } from '@/lib/contracts';
import { makeMeeting } from '../helpers/factories';
import { ensureSpeaker } from '@/server/services/cs02-core/speakers';
import { createVersion, ensureArtifact } from '@/server/services/cs02-core/versioning';
import { insertSegments } from '@/server/services/cs02-core/segments';
import { updateMeeting } from '@/server/services/cs02-core/meetings';
import { createAnchor } from '@/server/services/cs02-core/anchors';
import { link } from '@/server/services/cs02-core/lineage';
import { assetDir, registerAsset } from '@/server/services/cs03-storage/media-store';
import { indexDocs, indexThought } from '@/server/services/cs11-knowledge/index-writer';

/**
 * Shared fixture for CS-16 / CS-14 redaction tests: a 6-second meeting with two transcript versions,
 * an owner-only (contact) speaker label, a "(You)" label, notes, an action, a bookmark, a My Thought,
 * search docs and real WAV audio (440 Hz tone) as original + canonical assets.
 */
export const CARD = '4111 1111 1111 1111';
export const SECRET_THOUGHT = 'Private worry about the budget owner';

export function makeTone(absPath: string, seconds = 6, freq = 440) {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  const r = spawnSync(ffmpegPath!, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', `sine=frequency=${freq}:duration=${seconds}`, '-ar', '16000', '-ac', '1', '-y', absPath]);
  if (r.status !== 0) throw new Error('tone generation failed');
  return absPath;
}

export function seedMeeting(ownerId: string, opts: { title?: string; audio?: boolean } = {}) {
  const m = makeMeeting(ownerId, { title: opts.title ?? 'Quarterly planning' });
  const you = ensureSpeaker(m.id, 'A');
  const contact = ensureSpeaker(m.id, 'B');
  db().run("UPDATE speakers SET display_label = 'Sam (You)', label_source = 'manual' WHERE id = ?", [you.id]);
  db().run("UPDATE speakers SET display_label = 'Priya Shah', label_visibility = 'owner_only', label_source = 'contact' WHERE id = ?", [contact.id]);

  const tArt = ensureArtifact({ meetingId: m.id, ownerId, kind: 'transcript' });
  const tc: TranscriptContent = { engine: 'test:engine', language: 'en', segmentCount: 3, durationMs: 6000, channels: [{ id: 'ch1', label: 'Mic' }], kind: 'post' };
  const v1 = createVersion({ artifactId: tArt.id, origin: 'engine', content: tc, createdBy: null, engine: 'test:engine' });
  const words = [
    { w: 'My', s: 2000, e: 2150 },
    { w: 'card', s: 2150, e: 2350 },
    { w: 'is', s: 2350, e: 2450 },
    { w: '4111', s: 2450, e: 2650 },
    { w: '1111', s: 2650, e: 2850 },
    { w: '1111', s: 2850, e: 3050 },
    { w: '1111', s: 3050, e: 3250 },
    { w: 'thanks.', s: 3250, e: 3600 },
  ];
  const segs = (edited: boolean) => [
    { segKey: 's0001', channelId: 'ch1', speakerId: you.id, startMs: 0, endMs: 2000, text: edited ? 'Welcome everyone to the planning call.' : 'welcome everyone to the planning call' },
    { segKey: 's0002', channelId: 'ch1', speakerId: contact.id, startMs: 2000, endMs: 4000, text: `My card is ${CARD} thanks.`, words },
    { segKey: 's0003', channelId: 'ch1', speakerId: you.id, startMs: 4000, endMs: 6000, text: 'Great, let us agree the budget = 40k.' },
  ];
  insertSegments(v1.id, segs(false));
  const v2 = createVersion({ artifactId: tArt.id, origin: 'edit', content: { ...tc, kind: 'edit' }, createdBy: ownerId });
  insertSegments(v2.id, segs(true));
  updateMeeting(m.id, { primary_transcript_version_id: v2.id, duration_ms: 6000, ended_at: Date.now() });

  const nArt = ensureArtifact({ meetingId: m.id, ownerId, kind: 'notes' });
  const notes: NotesContent = {
    templateId: null,
    templateVersionId: null,
    templateName: 'General meeting',
    summary: 'The team agreed the budget.',
    sections: [
      { key: 'decisions', title: 'Decisions', kind: 'decisions', markdown: '- Budget agreed at 40k\n- Card on file ends 1111', items: [] },
      { key: 'notes', title: 'Discussion', kind: 'paragraphs', markdown: `Priya read out card ${CARD}. <script>alert(1)</script>`, items: [] },
    ],
    sourceTranscriptVersionId: v2.id,
    engine: 'test',
    generatedAt: Date.now(),
  };
  const nv = createVersion({ artifactId: nArt.id, origin: 'generate', content: notes, createdBy: null, sources: [{ kind: 'artifact_version', id: v2.id }] });

  const actionId = newId();
  db().run(
    `INSERT INTO action_items (id, owner_id, meeting_id, category, title, owner_speaker_id, status, evidence_json, created_at, updated_at)
     VALUES (?, ?, ?, 'action', 'Send the budget sheet', ?, 'needs_review', ?, ?, ?)`,
    [actionId, ownerId, m.id, contact.id, JSON.stringify([{ segKey: 's0003', startMs: 4000, endMs: 6000 }]), Date.now(), Date.now()],
  );
  link({ kind: 'meeting', id: m.id }, { kind: 'action_item', id: actionId }, 'contains');
  createAnchor({ ownerId, meetingId: m.id, type: 'bookmark', tMs: 4500, label: 'Budget decision', note: 'Follow up with finance' });

  const thoughtId = newId();
  db().run(
    `INSERT INTO personal_notes (id, owner_id, kind, meeting_id, body, created_at, updated_at) VALUES (?, ?, 'my_thought', ?, ?, ?, ?)`,
    [thoughtId, ownerId, m.id, SECRET_THOUGHT, Date.now(), Date.now()],
  );
  indexThought({ id: thoughtId, ownerId, meetingId: m.id, title: null, body: SECRET_THOUGHT });
  link({ kind: 'meeting', id: m.id }, { kind: 'personal_note', id: thoughtId }, 'contains');

  indexDocs([
    { kind: 'meeting_title', id: m.id, meetingId: m.id, ownerId, title: m.title, body: m.title },
    { kind: 'segment', id: `seg-${m.id}-2`, meetingId: m.id, ownerId, title: '', body: `My card is ${CARD} thanks.`, tMs: 2000 },
  ]);

  const assets: { original?: string; canonical?: string; originalPath?: string; canonicalPath?: string } = {};
  if (opts.audio !== false) {
    const dir = assetDir(ownerId, m.id);
    const o = makeTone(path.join(dir, 'original.wav'));
    const c = makeTone(path.join(dir, 'canonical.wav'));
    const oa = registerAsset({ ownerId, meetingId: m.id, role: 'original', mime: 'audio/wav', absPath: o, durationMs: 6000, sampleRate: 16000, channelsCount: 1 });
    const ca = registerAsset({ ownerId, meetingId: m.id, role: 'canonical', mime: 'audio/wav', absPath: c, durationMs: 6000, sampleRate: 16000, channelsCount: 1, parentAssetId: oa.id });
    assets.original = oa.id;
    assets.canonical = ca.id;
    assets.originalPath = o;
    assets.canonicalPath = c;
  }
  return { meeting: m, speakers: { you: you.id, contact: contact.id }, transcript: { artifactId: tArt.id, v1: v1.id, v2: v2.id }, notes: { artifactId: nArt.id, versionId: nv.id }, actionId, thoughtId, assets };
}

/** Minimal ZIP reader for tests (yauzl). */
export async function zipEntries(file: string | Buffer): Promise<Map<string, Buffer>> {
  const yauzl = await import('yauzl');
  const buf = typeof file === 'string' ? fs.readFileSync(file) : file;
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buf, { lazyEntries: true }, (err, zip) => {
      if (err || !zip) return reject(err);
      const out = new Map<string, Buffer>();
      zip.readEntry();
      zip.on('entry', (entry: import('yauzl').Entry) => {
        if (/\/$/.test(entry.fileName)) return zip.readEntry();
        zip.openReadStream(entry, (e, stream) => {
          if (e || !stream) return reject(e);
          const chunks: Buffer[] = [];
          stream.on('data', (c: Buffer) => chunks.push(c));
          stream.on('end', () => {
            out.set(entry.fileName, Buffer.concat(chunks));
            zip.readEntry();
          });
        });
      });
      zip.on('end', () => resolve(out));
      zip.on('error', reject);
    });
  });
}
