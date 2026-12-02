import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, conflict, notFound } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { ensureSpeaker } from '@/server/services/cs02-core/speakers';
import { currentTranscriptVersionId, deriveTranscriptVersion } from '@/server/services/cs09-text/derive';
import type { Segment } from '@/lib/contracts';
import { audit } from './audit';
import { notifySpeakersChanged } from './identity';

/**
 * Local (on-device) speaker engine (APP01-F016 / APP01-F018). The browser worker
 * (client/workers/diarize.worker.ts) runs pyannote segmentation + in-memory clustering and sends
 * back ONLY speaker turns (start, end, cluster key). No audio features or embeddings reach the
 * server or are stored (persistent voice data is APP07-F012, flag-gated).
 * Applying turns creates a tracked transcript version; each cluster maps to a stable speaker id.
 * Online engines use provider-native labels via ensureSpeaker() in the transcription module.
 */
export const LOCAL_DIARIZATION_ENGINE = 'pyannote-segmentation-3.0';
export const MAX_TURNS = 20_000;
export const MAX_LOCAL_SPEAKERS = 20;

export interface Turn {
  startMs: number;
  endMs: number;
  /** Cluster key from the worker, e.g. "0", "1". Scoped to one run. */
  speaker: string;
  confidence?: number | null;
}

/** Pure: speaker key with the largest time overlap for each segment (null when no overlap at all). */
export function assignTurns(segments: Pick<Segment, 'segKey' | 'startMs' | 'endMs'>[], turns: Turn[], opts: { nearestWithinMs?: number } = {}): Map<string, string | null> {
  const sorted = [...turns].filter((t) => t.endMs > t.startMs).sort((a, b) => a.startMs - b.startMs);
  const nearestWithin = opts.nearestWithinMs ?? 1000;
  const out = new Map<string, string | null>();
  for (const seg of segments) {
    const overlap = new Map<string, number>();
    for (const t of sorted) {
      if (t.startMs >= seg.endMs) break;
      const o = Math.min(seg.endMs, t.endMs) - Math.max(seg.startMs, t.startMs);
      if (o > 0) overlap.set(t.speaker, (overlap.get(t.speaker) ?? 0) + o);
    }
    let best: string | null = null;
    let bestMs = 0;
    for (const [k, ms] of overlap) {
      if (ms > bestMs) {
        best = k;
        bestMs = ms;
      }
    }
    if (!best) {
      // Short or silent-looking line: nearest turn within the tolerance, else unknown (never guess wider).
      let dist = Infinity;
      for (const t of sorted) {
        const d = t.endMs <= seg.startMs ? seg.startMs - t.endMs : t.startMs >= seg.endMs ? t.startMs - seg.endMs : 0;
        if (d < dist) {
          dist = d;
          best = t.speaker;
        }
      }
      if (dist > nearestWithin) best = null;
    }
    out.set(seg.segKey, best);
  }
  return out;
}

export function applyLocalDiarization(input: { meetingId: string; ownerId: string; actorId: string; transcriptVersionId: string; engine?: string; turns: Turn[] }) {
  getOwnedMeeting(input.meetingId, input.ownerId);
  const current = currentTranscriptVersionId(input.meetingId);
  if (!current) throw notFound('This meeting has no transcript yet');
  if (current !== input.transcriptVersionId) throw conflict('The transcript changed while speakers were being detected. Run detection again.');
  if (!input.turns.length) throw badRequest('No speech was detected, so speakers were left unchanged.');
  if (input.turns.length > MAX_TURNS) throw badRequest('Too many speaker turns.');
  const keys = [...new Set(input.turns.map((t) => t.speaker))];
  if (keys.length > MAX_LOCAL_SPEAKERS) throw badRequest(`At most ${MAX_LOCAL_SPEAKERS} speakers can be detected.`);
  const segs = getSegments(current);
  const assignment = assignTurns(segs, input.turns);
  const runId = newId();
  // Clusters → stable speaker ids. Keys are run-scoped: cluster "0" in another run is a different voice grouping.
  const ids = new Map<string, string>();
  const used = new Set([...assignment.values()].filter((x): x is string => !!x));
  for (const k of keys) if (used.has(k)) ids.set(k, ensureSpeaker(input.meetingId, `local:${runId}:${k}`).id);
  const v = deriveTranscriptVersion({
    meetingId: input.meetingId,
    actorId: input.actorId,
    fromVersionId: current,
    origin: 'edit',
    label: 'Speakers detected on this device',
    kind: 'edit',
    notes: [`diarization:${(input.engine ?? LOCAL_DIARIZATION_ENGINE).slice(0, 60)}`],
    transform: (s) => {
      const k = assignment.get(s.segKey);
      return k && ids.has(k) ? { ...s, speakerId: ids.get(k)! } : s;
    },
    expectCurrent: true,
    followPrimary: true,
  });
  db().run('INSERT INTO diarization_runs (id, meeting_id, engine, input_version_id, output_version_id, speakers_found, turns, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    runId,
    input.meetingId,
    (input.engine ?? LOCAL_DIARIZATION_ENGINE).slice(0, 60),
    current,
    v.id,
    ids.size,
    input.turns.length,
    input.actorId,
    Date.now(),
  ]);
  audit({ userId: input.ownerId, actorId: input.actorId, action: 'speaker.local_diarization', targetKind: 'meeting', targetId: input.meetingId, data: { runId, speakers: ids.size, toVersionId: v.id } });
  notifySpeakersChanged(input.ownerId, input.meetingId);
  return { versionId: v.id, speakers: ids.size };
}
