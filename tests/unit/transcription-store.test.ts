import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/server/db';
import { createSession } from '@/server/services/cs01-identity/auth';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { listSpeakers } from '@/server/services/cs02-core/speakers';
import { getSegments } from '@/server/services/cs02-core/segments';
import { findArtifact, getVersion, versionContent } from '@/server/services/cs02-core/versioning';
import type { TranscriptContent } from '@/lib/contracts';
import { POST as postTranscript, GET as listTranscripts } from '@/app/api/meetings/[meetingId]/transcripts/route';
import { POST as postEdit } from '@/app/api/meetings/[meetingId]/transcripts/edit/route';
import { correctionPairs, saveTranscriptEdits } from '@/server/services/cs07-transcription/editor';
import { makeMeeting, makeUser } from '../helpers/factories';
import { addCanonicalChannel } from './media-helpers';

const owner = makeUser({ name: 'Owner' });
const token = createSession(owner.id);
const ORIGIN = 'http://localhost:3002';

function req(path: string, body?: unknown, method = 'POST') {
  return new NextRequest(`${ORIGIN}${path}`, {
    method,
    headers: { origin: ORIGIN, cookie: `nudge_session=${token}`, 'content-type': 'application/json' },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}
const ctx = (meetingId: string) => ({ params: Promise.resolve({ meetingId }) });

describe('[APP01-F006][APP01-F008] POST /api/meetings/[id]/transcripts stores a version', () => {
  it('stores a live transcript as its own version with stable speakers per speakerKey and hands off downstream', async () => {
    const m = makeMeeting(owner.id);
    const res = await postTranscript(
      req(`/api/meetings/${m.id}/transcripts`, {
        engine: 'live:deepgram:nova-3',
        kind: 'live',
        language: 'en',
        durationMs: 9000,
        segments: [
          { segKey: 'd00002', startMs: 4000, endMs: 6000, text: 'Second line', speakerKey: 'deepgram:live:1' },
          { segKey: 'd00001', startMs: 0, endMs: 3000, text: 'First line', speakerKey: 'deepgram:live:0', confidence: 0.9, words: [{ w: 'First', s: 0, e: 400 }] },
          { segKey: 'd00003', startMs: 6500, endMs: 8000, text: 'Back to me', speakerKey: 'deepgram:live:0' },
        ],
      }),
      ctx(m.id),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { versionId: string; versionNo: number };
    expect(body.versionNo).toBe(1);
    const v = getVersion(body.versionId)!;
    expect(v.origin).toBe('live');
    expect(v.engine).toBe('live:deepgram:nova-3');
    const content = versionContent<TranscriptContent>(v)!;
    expect(content).toMatchObject({ kind: 'live', language: 'en', segmentCount: 3, durationMs: 9000 });
    const segs = getSegments(v.id);
    expect(segs.map((s) => s.segKey)).toEqual(['d00001', 'd00002', 'd00003']);
    expect(segs[0].words).toEqual([{ w: 'First', s: 0, e: 400 }]);
    const speakers = listSpeakers(m.id);
    expect(speakers.map((s) => s.display_label)).toEqual(['Speaker 1', 'Speaker 2']);
    expect(segs[0].speakerId).toBe(segs[2].speakerId);
    expect(segs[0].speakerId).not.toBe(segs[1].speakerId);
    expect(getMeeting(m.id)!.status).toBe('transcript_ready');
    // onTranscriptStored → text pipeline job queued with the version id.
    const job = db().get<{ payload_json: string }>("SELECT payload_json FROM jobs WHERE kind = 'text.post_transcription' AND meeting_id = ?", [m.id]);
    expect(JSON.parse(job!.payload_json).transcriptVersionId).toBe(v.id);
  });

  it('a later on-device run is a new version; one speaker per channel on multichannel meetings', async () => {
    const m = makeMeeting(owner.id);
    const a = addCanonicalChannel(owner.id, m.id, [{ tone: 300, sec: 1 }], { kind: 'mic' });
    const b = addCanonicalChannel(owner.id, m.id, [{ tone: 300, sec: 1 }], { kind: 'phone_mic' });
    const post = (engine: string) =>
      postTranscript(
        req(`/api/meetings/${m.id}/transcripts`, {
          engine,
          kind: 'post',
          language: 'en',
          durationMs: 2000,
          segments: [
            { segKey: 'c2-1', channelId: b.channel.id, startMs: 500, endMs: 900, text: 'From the phone' },
            { segKey: 'c1-1', channelId: a.channel.id, startMs: 0, endMs: 400, text: 'From the laptop' },
          ],
        }),
        ctx(m.id),
      );
    const r1 = (await (await post('browser-whisper:base.en')).json()) as { versionNo: number };
    const r2 = (await (await post('browser-whisper:small.en')).json()) as { versionId: string; versionNo: number };
    expect([r1.versionNo, r2.versionNo]).toEqual([1, 2]);
    const segs = getSegments(r2.versionId);
    expect(segs.map((s) => s.channelId)).toEqual([a.channel.id, b.channel.id]);
    expect(new Set(segs.map((s) => s.speakerId)).size).toBe(2);
    expect(findArtifact(m.id, 'transcript')!.current_version_id).toBe(r2.versionId);
    // Lineage: the version derives from the meeting's canonical audio.
    const edges = db().all<{ from_id: string }>("SELECT from_id FROM lineage_edges WHERE to_id = ? AND from_kind = 'media_asset'", [r2.versionId]);
    expect(edges.map((e) => e.from_id).sort()).toEqual([a.asset.id, b.asset.id].sort());
  });

  it('rejects unknown channels, duplicate segKeys and unknown engines', async () => {
    const m = makeMeeting(owner.id);
    const base = { kind: 'post', language: 'en', durationMs: 1000 };
    const unknownChannel = await postTranscript(req(`/api/meetings/${m.id}/transcripts`, { ...base, engine: 'browser-whisper:tiny.en', segments: [{ segKey: 'a', channelId: 'nope', startMs: 0, endMs: 1, text: 'x' }] }), ctx(m.id));
    expect(unknownChannel.status).toBe(400);
    const dup = await postTranscript(req(`/api/meetings/${m.id}/transcripts`, { ...base, engine: 'browser-whisper:tiny.en', segments: [{ segKey: 'a', startMs: 0, endMs: 1, text: 'x' }, { segKey: 'a', startMs: 2, endMs: 3, text: 'y' }] }), ctx(m.id));
    expect(dup.status).toBe(400);
    const engine = await postTranscript(req(`/api/meetings/${m.id}/transcripts`, { ...base, engine: 'made-up:model', segments: [] }), ctx(m.id));
    expect(engine.status).toBe(400);
    const other = makeUser();
    const theirs = makeMeeting(other.id);
    const forbidden = await postTranscript(req(`/api/meetings/${theirs.id}/transcripts`, { ...base, engine: 'browser-whisper:tiny.en', segments: [] }), ctx(theirs.id));
    expect(forbidden.status).toBe(404);
  });

  it('GET lists versions newest first with speakers and the playback asset', async () => {
    const m = makeMeeting(owner.id);
    const ch = addCanonicalChannel(owner.id, m.id, [{ tone: 300, sec: 1 }]);
    await postTranscript(req(`/api/meetings/${m.id}/transcripts`, { engine: 'browser-whisper:base.en', kind: 'post', language: 'en', durationMs: 1000, segments: [{ segKey: 's1', startMs: 0, endMs: 900, text: 'Hi' }] }), ctx(m.id));
    const res = await listTranscripts(req(`/api/meetings/${m.id}/transcripts`, undefined, 'GET'), ctx(m.id));
    const body = (await res.json()) as { versions: { versionNo: number; isCurrent: boolean; segmentCount: number }[]; playback: { assetId: string } };
    expect(body.versions[0]).toMatchObject({ versionNo: 1, isCurrent: true, segmentCount: 1 });
    expect(body.playback.assetId).toBe(ch.asset.id);
  });
});

describe('[APP01-F021] transcript editor — tracked edit versions, originals preserved', () => {
  it('creates an edit version, keeps the original, and refuses a stale save (no silent overwrite)', async () => {
    const m = makeMeeting(owner.id);
    const first = (await (
      await postTranscript(
        req(`/api/meetings/${m.id}/transcripts`, {
          engine: 'browser-whisper:base.en',
          kind: 'post',
          language: 'en',
          durationMs: 4000,
          segments: [
            { segKey: 's1', startMs: 0, endMs: 1500, text: 'We met with a cme today', speakerKey: 'x:A' },
            { segKey: 's2', startMs: 1600, endMs: 3000, text: 'Next steps tomorrow' },
          ],
        }),
        ctx(m.id),
      )
    ).json()) as { versionId: string };
    const res = await postEdit(req(`/api/meetings/${m.id}/transcripts/edit`, { baseVersionId: first.versionId, expectedCurrentVersionId: first.versionId, edits: [{ segKey: 's1', text: 'We met with Acme today' }] }), ctx(m.id));
    expect(res.status).toBe(200);
    const edited = (await res.json()) as { versionId: string; versionNo: number; changed: number };
    expect(edited).toMatchObject({ versionNo: 2, changed: 1 });
    const v = getVersion(edited.versionId)!;
    expect(v.origin).toBe('edit');
    expect(v.parent_version_id).toBe(first.versionId);
    const segs = getSegments(v.id);
    expect(segs[0]).toMatchObject({ segKey: 's1', text: 'We met with Acme today', flags: { edited: true } });
    expect(segs[1].text).toBe('Next steps tomorrow');
    expect(segs[0].speakerId).toBe(getSegments(first.versionId)[0].speakerId);
    // Original preserved.
    expect(getSegments(first.versionId)[0].text).toBe('We met with a cme today');
    expect(getMeeting(m.id)!.primary_transcript_version_id).toBe(v.id);
    // Stale writer (still thinks v1 is current) → 409.
    const stale = await postEdit(req(`/api/meetings/${m.id}/transcripts/edit`, { baseVersionId: first.versionId, expectedCurrentVersionId: first.versionId, edits: [{ segKey: 's2', text: 'Next steps on Monday' }] }), ctx(m.id));
    expect(stale.status).toBe(409);
    expect(() => saveTranscriptEdits({ meetingId: m.id, userId: owner.id, baseVersionId: v.id, expectedCurrentVersionId: v.id, edits: [{ segKey: 's2', text: '' }] })).toThrow(/cannot be empty/);
  });

  it('extracts word corrections for vocabulary learning (APP01-F011)', () => {
    expect(correctionPairs('We met with a cme today', 'We met with Acme today')).toEqual([{ before: 'a cme', after: 'Acme' }]);
    expect(correctionPairs('same text', 'same text')).toEqual([]);
  });
});
