import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { db } from '@/server/db';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { listAssets } from '@/server/services/cs03-storage/media-store';
import { getEngine } from '@/client/transcription/engines';
import { mergeChannels } from '@/server/services/cs07-transcription/merge';
import { listTranscriptVersions, speakersForClient, storeTranscript } from '@/server/services/cs07-transcription/store';
import { listChannels, channelLabel } from '@/server/services/cs06-media/assets';

type P = { meetingId: string };

/**
 * HTTP contract owned by CS-07 (docs/CONVENTIONS.md):
 *   POST /api/meetings/[meetingId]/transcripts
 *   { engine, kind: 'live'|'post', language, durationMs, segments: [{ segKey, channelId?, speakerKey?, startMs, endMs, text, words?, confidence? }] }
 * Segment times are meeting time (ms since the meeting started; multichannel callers add the channel offset).
 * Stores a new transcript version (APP01-F006 live kept as its own version, APP01-F008), ensures a stable
 * speaker per speakerKey (APP01-F017.2), sets the meeting status and hands off via onTranscriptStored().
 * Additive optional fields: `label`, `gaps` (labelled gaps of an approved partial on-device run, APP02-F033).
 */
const Word = z.object({ w: z.string().max(200), s: z.number().min(0), e: z.number().min(0), c: z.number().min(0).max(1).optional() });
const SegmentIn = z.object({
  segKey: z.string().trim().min(1).max(40),
  channelId: z.string().max(64).nullable().optional(),
  speakerKey: z.string().max(160).nullable().optional(),
  startMs: z.number().min(0).max(7 * 24 * 3600_000),
  endMs: z.number().min(0).max(7 * 24 * 3600_000),
  text: z.string().max(20_000),
  words: z.array(Word).max(5000).optional(),
  confidence: z.number().min(0).max(1).nullable().optional(),
});
const Body = z.object({
  engine: z.string().trim().min(3).max(100),
  kind: z.enum(['live', 'post']),
  language: z.string().trim().min(2).max(12).default('en'),
  durationMs: z.number().min(0).max(7 * 24 * 3600_000),
  segments: z.array(SegmentIn).max(50_000),
  label: z.string().trim().max(80).optional(),
  gaps: z.array(z.object({ startMs: z.number().min(0), endMs: z.number().min(0), channelId: z.string().max(64).nullable().optional() })).max(5000).optional(),
});

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  if (!getEngine(body.engine) && !/^live:browser-whisper$/.test(body.engine)) throw badRequest('Unknown transcription engine');
  const keys = new Set<string>();
  for (const s of body.segments) {
    if (keys.has(s.segKey)) throw badRequest('Each segment needs a unique segKey', { segKey: s.segKey });
    keys.add(s.segKey);
  }
  const gaps = (body.gaps ?? []).map((g, i) => ({
    segKey: `gap${i + 1}`,
    startMs: g.startMs,
    endMs: Math.max(g.startMs, g.endMs),
    text: '[Gap — this part was not transcribed]',
    flags: { gap: true },
    channelId: g.channelId ?? null,
  }));
  // Group by channel so the shared merge orders lines chronologically and keeps channel ids (APP01-F020).
  const byChannel = new Map<string | null, typeof body.segments>();
  for (const s of body.segments) {
    const k = s.channelId ?? null;
    byChannel.set(k, [...(byChannel.get(k) ?? []), s]);
  }
  for (const g of gaps) if (!byChannel.has(g.channelId)) byChannel.set(g.channelId, []);
  const multi = listChannels(m.id).length > 1;
  const merged = mergeChannels(
    [...byChannel.entries()].map(([channelId, segs]) => ({
      channelId,
      offsetMs: 0,
      speakerMode: 'diarized' as const,
      speakerNamespace: 'client',
      segments: [
        ...segs.map((s) => ({ ...s, speaker: s.speakerKey ?? null, endMs: Math.max(s.startMs, s.endMs) })),
        ...gaps.filter((g) => g.channelId === channelId),
      ],
    })),
    { keepKeys: true, dedupe: false },
  );
  // Client speaker keys are used as given; without one, a multichannel meeting gets one speaker per channel.
  const byKey = new Map(body.segments.map((x) => [x.segKey, x]));
  const keyed = merged.segments.map((s) => {
    const orig = byKey.get(s.segKey);
    const speakerKey = orig?.speakerKey ? orig.speakerKey : s.channelId && multi && !s.flags?.gap ? `channel:${s.channelId}` : null;
    return { ...s, speakerKey };
  });
  const v = storeTranscript({
    meetingId: m.id,
    ownerId: user.id,
    engine: body.engine,
    kind: body.kind,
    origin: body.kind === 'live' ? 'live' : 'engine',
    language: body.language,
    durationMs: body.durationMs,
    segments: keyed,
    createdBy: user.id,
    label: body.label ?? null,
    notes: gaps.length ? [`${gaps.length} part(s) were not transcribed and are marked as gaps (approved by you).`] : undefined,
  });
  return { versionId: v.id, versionNo: v.version_no, segmentCount: keyed.length };
});

/** List transcript versions + speakers + the latest cloud transcription job state for honest UI. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const list = listTranscriptVersions(m.id);
  const job = db().get<{ id: string; status: string; progress: number | null; stage: string | null; wait_reason: string | null; last_error_hint: string | null; last_error_code: string | null; payload_json: string; eta_ms: number | null }>(
    "SELECT * FROM jobs WHERE meeting_id = ? AND kind = 'transcription.run' ORDER BY created_at DESC LIMIT 1",
    [m.id],
  );
  const canon = listAssets(m.id, ['canonical']);
  const playback = canon[0] ?? listAssets(m.id, ['original']).find((a) => /^(audio|video)\//.test(a.mime));
  const channels = listChannels(m.id).map((c, i) => ({ id: c.id, label: channelLabel(c, i), kind: c.kind }));
  return {
    meeting: {
      id: m.id,
      status: m.status,
      language: m.language,
      durationMs: m.duration_ms,
      localOnly: !!m.local_only,
      processingMode: m.processing_mode,
      transcriptionEngine: m.transcription_engine,
      primaryTranscriptVersionId: m.primary_transcript_version_id,
    },
    ...list,
    speakers: speakersForClient(m.id),
    channels,
    playback: playback ? { assetId: playback.id, mime: playback.mime, durationMs: playback.duration_ms } : null,
    job: job
      ? {
          id: job.id,
          status: job.status,
          progress: job.progress,
          stage: job.stage,
          etaMs: job.eta_ms,
          waitReason: job.wait_reason,
          hint: job.last_error_hint,
          errorCode: job.last_error_code,
          engine: (JSON.parse(job.payload_json || '{}') as { engine?: string }).engine ?? null,
        }
      : null,
  };
});
