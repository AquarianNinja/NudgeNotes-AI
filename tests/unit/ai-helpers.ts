/**
 * CS-10 test helpers: users with a BYOK Anthropic key (so metering routes without network),
 * transcripts with stable speakers, and a fake generateStructured result. The model is ALWAYS mocked.
 */
import { makeMeeting, makeUser } from '../helpers/factories';
import { storeKey } from '@/server/services/cs01-identity/vault';
import { createVersion, ensureArtifact } from '@/server/services/cs02-core/versioning';
import { insertSegments } from '@/server/services/cs02-core/segments';
import { ensureSpeaker } from '@/server/services/cs02-core/speakers';
import { updateMeeting } from '@/server/services/cs02-core/meetings';
import { db } from '@/server/db';
import type { Segment } from '@/lib/contracts';

export function makeAiUser(opts: { key?: boolean } = {}) {
  const u = makeUser();
  if (opts.key !== false) storeKey(u.id, 'anthropic', 'sk-ant-test-key-0000');
  return u;
}

export interface TestTranscript {
  versionId: string;
  segs: Omit<Segment, 'id'>[];
  speakerIds: string[];
}

/** lines: [speakerKey, text]; segKeys s0000…; 10 s per segment. Sets the meeting's primary transcript. */
export function addTranscript(meetingId: string, ownerId: string, lines: [string, string][], opts: { setPrimary?: boolean } = {}): TestTranscript {
  const art = ensureArtifact({ meetingId, ownerId, kind: 'transcript' });
  const v = createVersion({
    artifactId: art.id,
    origin: 'engine',
    content: { engine: 'test', language: 'en', segmentCount: lines.length, durationMs: lines.length * 10_000, channels: [], kind: 'post' },
    createdBy: null,
  });
  const speakerIds: string[] = [];
  const segs = lines.map(([spk, text], i) => {
    const sp = ensureSpeaker(meetingId, spk);
    if (!speakerIds.includes(sp.id)) speakerIds.push(sp.id);
    return { segKey: `s${String(i).padStart(4, '0')}`, channelId: null, speakerId: sp.id, startMs: i * 10_000, endMs: i * 10_000 + 9_000, text };
  });
  insertSegments(v.id, segs);
  if (opts.setPrimary !== false) updateMeeting(meetingId, { primary_transcript_version_id: v.id, status: 'transcript_ready' });
  return { versionId: v.id, segs, speakerIds };
}

export function meetingWithTranscript(ownerId: string, lines: [string, string][], title?: string) {
  const m = makeMeeting(ownerId, { title: title ?? 'Planning sync' });
  const t = addTranscript(m.id, ownerId, lines);
  return { meeting: m, transcript: t };
}

export function fakeResult<T>(data: T, removedLinks = 0) {
  return { data, usage: { inputTokens: 1000, outputTokens: 500 }, model: 'claude-opus-5-5', removedLinks };
}

export function jobsOf(userId: string) {
  return db().all<{ id: string; kind: string; status: string; wait_reason: string | null; payload_json: string; last_error_code: string | null }>(
    'SELECT id, kind, status, wait_reason, payload_json, last_error_code FROM jobs WHERE user_id = ? ORDER BY created_at',
    [userId],
  );
}

export const SAMPLE_LINES: [string, string][] = [
  ['A', 'Welcome everyone, today we need to decide on the vendor for the new billing system.'],
  ['B', 'I propose we go with Acme because their API is the most complete.'],
  ['A', 'Beta Corp is cheaper though, should we consider them as an alternative?'],
  ['B', 'Beta Corp had outages last quarter, that is a real risk for us.'],
  ['A', 'Fair point. Let us decide: we go with Acme.'],
  ['B', 'I will send the contract draft to legal by Friday.'],
  ['A', 'We still need to confirm the budget with Finance, that stays open for now.'],
];
