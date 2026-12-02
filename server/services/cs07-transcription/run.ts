import 'server-only';
import { db } from '@/server/db';
import { log } from '@/server/lib/log';
import { authorize, MeteringError, release, resolveRoute, settle, type MeteringTicket } from '@/server/services/cs01-identity/metering';
import { getMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { absolutePath, getAsset, listAssets, type MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import { getProviderVocabulary } from '@/server/services/cs09-text/vocabulary';
import { FatalJobError, RetryableJobError, WaitJobError, type JobContext } from '@/server/jobs/types';
import { getEngine, type EngineDef } from '@/client/transcription/engines';
import { assetSilences, channelOffsetMs, ensureCanonical, listChannels, type ChannelRow } from '@/server/services/cs06-media/assets';
import { chooseTranscriptionAsset } from '@/server/services/cs06-media/enhance';
import { onImportNeedsApproval } from '@/server/services/cs06-media/imports';
import { planForLimit } from '@/server/services/cs06-media/sections';
import { FfmpegError } from '@/server/services/cs06-media/ffmpeg';
import { adapterFor } from './adapters';
import { AudioRef, ProviderHttpError, type ProviderSegment } from './adapters/types';
import { mergeChannels, type ChannelInput, type ChannelSegmentIn } from './merge';
import { storeTranscript } from './store';

/**
 * Job `transcription.run` (cloud engines). Payload `{ meetingId, engine, reason?, userApproved? }`.
 * - Each channel is transcribed independently (APP01-F020), cut into sections only where the provider's
 *   request limit requires it; progress is reported per channel/section.
 * - Idempotent: the run id is the job id; finished parts keep their mapped result and are skipped on
 *   re-lease, and each part settles with its own idempotency key — charges are never duplicated (X-15).
 * - Missing key → waiting state `stt_not_configured` with a hint; budget above limit → waiting for approval.
 * - Failed sections → the transcript is stored only after the user approves a partial result (APP02-F033).
 */
interface PartRow {
  run_id: string;
  channel_key: string;
  part_idx: number;
  asset_id: string;
  start_ms: number;
  end_ms: number;
  status: 'pending' | 'done' | 'failed';
  result_json: string | null;
  audio_seconds: number | null;
  error_code: string | null;
}

interface Unit {
  channelKey: string;
  channel: ChannelRow | null;
  asset: MediaAssetRow;
}

const ROOM_KINDS = new Set(['mic', 'bot_mixed', 'import']);

function ensureRun(runId: string, meetingId: string, ownerId: string, engine: string) {
  const now = Date.now();
  db().run(
    `INSERT OR IGNORE INTO stt_runs (id, meeting_id, owner_id, job_id, engine, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'running', ?, ?)`,
    [runId, meetingId, ownerId, runId, engine, now, now],
  );
  return db().get<{ id: string; status: string; partial_approved: number; version_id: string | null }>('SELECT * FROM stt_runs WHERE id = ?', [runId])!;
}

async function transcriptionUnits(meetingId: string, signal: AbortSignal): Promise<Unit[]> {
  const channels = listChannels(meetingId);
  let canon = listAssets(meetingId, ['canonical']);
  if (!canon.length) {
    // Recorder originals (e.g. WebM per channel) → canonical WAV first.
    for (const o of listAssets(meetingId, ['original'])) {
      if (!/^(audio|video)\//.test(o.mime)) continue;
      await ensureCanonical(o, signal);
    }
    canon = listAssets(meetingId, ['canonical']);
  }
  const order = new Map(channels.map((c, i) => [c.id, i]));
  canon.sort((a, b) => (order.get(a.channel_id ?? '') ?? 99) - (order.get(b.channel_id ?? '') ?? 99));
  const seen = new Set<string>();
  const units: Unit[] = [];
  for (const a of canon) {
    const key = a.channel_id ?? '';
    if (seen.has(key)) continue;
    seen.add(key);
    units.push({ channelKey: key, channel: channels.find((c) => c.id === a.channel_id) ?? null, asset: chooseTranscriptionAsset(meetingId, a).asset });
  }
  return units;
}

function providerName(def: EngineDef) {
  return def.name.split(' ')[0] === 'OpenAI' ? 'OpenAI' : def.name.replace(/ (Nova-3|Chirp \d)$/, '');
}

function mapProviderError(def: EngineDef, err: ProviderHttpError): Error | 'part_failed' {
  const name = providerName(def);
  switch (err.kind) {
    case 'auth':
      return new WaitJobError('stt_key_rejected', `${name} rejected the key. Update it in Settings → Your API keys, then resume.`);
    case 'billing':
      return new WaitJobError('stt_provider_billing', `${name} reports a billing problem on this account. Resolve it with ${name}, then resume.`);
    case 'rate_limited':
      return new RetryableJobError('stt_rate_limited', `${name} is busy. Retrying shortly.`, err.retryAfterMs);
    case 'server':
    case 'network':
    case 'timeout':
      return new RetryableJobError(`stt_${err.kind}`, `Could not reach ${name}. Retrying automatically.`);
    default:
      return 'part_failed';
  }
}

function meteringToJobError(err: MeteringError): Error {
  if (err.code === 'not_configured') return new WaitJobError('stt_not_configured', err.hint);
  if (err.code === 'insufficient_credits') return new WaitJobError('insufficient_credits', err.hint);
  return new WaitJobError(`needs_approval:${err.estimate ? `${err.estimate.amount} ${err.estimate.unit}` : ''}`, err.hint);
}

export async function runTranscriptionJob(ctx: JobContext) {
  const meetingId = String(ctx.payload.meetingId ?? '');
  const engineId = String(ctx.payload.engine ?? '');
  const userApproved = ctx.payload.userApproved === true;
  const m = getMeeting(meetingId);
  if (!m || m.lifecycle_state !== 'active') throw new FatalJobError('meeting_unavailable', 'This meeting is no longer available.', false);
  const def = getEngine(engineId);
  if (!def || def.privacy === 'on_device' || !def.vaultProvider) {
    throw new FatalJobError('engine_not_cloud', 'This engine runs on your device. Open the meeting in your browser to transcribe it there.', false);
  }
  if (m.local_only) throw new FatalJobError('local_only', 'This meeting is Local Only, so its audio is never sent to cloud engines.', false);
  const adapter = adapterFor(def.provider);
  if (!adapter) throw new FatalJobError('engine_unavailable', 'This engine is not available in this build.', false);
  const route = resolveRoute(m.owner_id, def.vaultProvider);
  if (!route.ok) throw new WaitJobError('stt_not_configured', route.hint);

  const run = ensureRun(ctx.job.id, m.id, m.owner_id, def.id);
  if (run.version_id) return { versionId: run.version_id, reused: true };

  let units: Unit[];
  try {
    units = await transcriptionUnits(m.id, ctx.signal);
  } catch (err) {
    if (err instanceof FfmpegError && err.code !== 'aborted') throw new FatalJobError('conversion_failed', 'The meeting audio could not be prepared for transcription.', true);
    throw err;
  }
  if (!units.length) throw new FatalJobError('no_audio', 'There is no audio for this meeting yet.', true);

  // Plan parts once (INSERT OR IGNORE keeps an earlier plan on re-lease).
  for (const u of units) {
    const dur = u.asset.duration_ms ?? 0;
    const silences = def.maxRequestMs && dur > def.maxRequestMs ? await assetSilences(u.asset, ctx.signal) : [];
    const plan = planForLimit(dur, silences, def.maxRequestMs);
    db().tx(() => {
      for (const p of plan) {
        db().run(
          `INSERT OR IGNORE INTO stt_parts (run_id, channel_key, part_idx, asset_id, start_ms, end_ms, status, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
          [run.id, u.channelKey, p.idx, u.asset.id, p.startMs, p.endMs, Date.now()],
        );
      }
    });
  }
  if (!run.partial_approved) db().run("UPDATE stt_parts SET status = 'pending', error_code = NULL WHERE run_id = ? AND status = 'failed'", [run.id]);

  const parts = () => db().all<PartRow>('SELECT * FROM stt_parts WHERE run_id = ? ORDER BY channel_key, part_idx', [run.id]);
  const vocab = getProviderVocabulary(m.owner_id, m.id, def.vaultProvider, def.vocabularyLimit);
  const multi = units.length > 1;
  const diarizeFor = (u: Unit) => def.diarization && (!multi || !u.channel || ROOM_KINDS.has(u.channel.kind));
  const all = parts();
  const totalParts = all.length;
  const started = Date.now();
  let doneThisRun = 0;

  for (const p of all) {
    if (p.status !== 'pending') continue;
    if (ctx.signal.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
    const u = units.find((x) => x.channelKey === p.channel_key);
    const asset = getAsset(p.asset_id);
    if (!u || !asset) {
      db().run("UPDATE stt_parts SET status = 'failed', error_code = 'audio_missing', updated_at = ? WHERE run_id = ? AND channel_key = ? AND part_idx = ?", [Date.now(), run.id, p.channel_key, p.part_idx]);
      continue;
    }
    const done = all.filter((x) => x.status === 'done').length + doneThisRun;
    const chIdx = units.indexOf(u) + 1;
    const chParts = all.filter((x) => x.channel_key === p.channel_key).length;
    const avg = doneThisRun >= 2 ? (Date.now() - started) / doneThisRun : null;
    ctx.progress({
      progress: totalParts ? done / totalParts : null,
      stage: `${units.length > 1 ? `Channel ${chIdx} of ${units.length} · ` : ''}${chParts > 1 ? `section ${p.part_idx + 1} of ${chParts}` : 'transcribing'}`,
      etaMs: avg ? Math.round(avg * (totalParts - done)) : null,
    });
    const audioSeconds = (p.end_ms - p.start_ms) / 1000;
    let ticket: MeteringTicket;
    try {
      ticket = authorize({ userId: m.owner_id, activity: 'transcription', provider: def.vaultProvider, quantities: { audioSeconds }, meetingId: m.id, jobId: ctx.job.id, userApproved });
    } catch (err) {
      if (err instanceof MeteringError) {
        if (err.code === 'needs_approval') updateMeeting(m.id, { status: 'needs_approval' });
        throw meteringToJobError(err);
      }
      throw err;
    }
    let segments: ProviderSegment[];
    let billed: number;
    let model: string;
    try {
      const r = await adapter.transcribe({
        ticket,
        model: def.model,
        audio: new AudioRef(absolutePath(asset.path), p.start_ms, p.end_ms),
        language: m.language || 'en',
        vocabulary: vocab.terms,
        diarize: diarizeFor(u),
        signal: ctx.signal,
      });
      segments = r.segments;
      billed = r.audioSeconds;
      model = r.model;
    } catch (err) {
      release(ticket);
      if ((err as { name?: string })?.name === 'AbortError' || ctx.signal.aborted) throw err;
      if (err instanceof ProviderHttpError) {
        const mapped = mapProviderError(def, err);
        if (mapped !== 'part_failed') throw mapped;
        db().run("UPDATE stt_parts SET status = 'failed', error_code = ?, updated_at = ? WHERE run_id = ? AND channel_key = ? AND part_idx = ?", [
          `${err.kind}_${err.status}`,
          Date.now(),
          run.id,
          p.channel_key,
          p.part_idx,
        ]);
        log.warn('stt.part_failed', { jobId: ctx.job.id, provider: def.provider, kind: err.kind, status: err.status });
        continue;
      }
      throw err;
    }
    // Settle + mark done atomically: a crash can never leave a charged part that is not marked done.
    db().tx(() => {
      settle(ticket, { audioSeconds: billed, model, idempotencyKey: `stt:${run.id}:${p.channel_key}:${p.part_idx}` });
      db().run(
        "UPDATE stt_parts SET status = 'done', result_json = ?, audio_seconds = ?, error_code = NULL, updated_at = ? WHERE run_id = ? AND channel_key = ? AND part_idx = ?",
        [JSON.stringify(segments), billed, Date.now(), run.id, p.channel_key, p.part_idx],
      );
      db().run('UPDATE stt_runs SET audio_seconds = audio_seconds + ?, updated_at = ? WHERE id = ?', [billed, Date.now(), run.id]);
    });
    doneThisRun++;
    ctx.heartbeat();
  }

  const final = parts();
  const failed = final.filter((p) => p.status === 'failed');
  const fresh = db().get<{ partial_approved: number }>('SELECT partial_approved FROM stt_runs WHERE id = ?', [run.id])!;
  if (failed.length && !fresh.partial_approved) {
    const hint = `${failed.length} of ${final.length} sections could not be transcribed. Approve a transcript with the gaps labelled, or retry.`;
    db().run("UPDATE stt_runs SET status = 'needs_approval', updated_at = ? WHERE id = ?", [Date.now(), run.id]);
    onImportNeedsApproval(m.id, hint);
    updateMeeting(m.id, { status: 'needs_approval' });
    throw new WaitJobError('partial_needs_approval', hint);
  }

  ctx.progress({ progress: 0.98, stage: 'Consolidating transcript' });
  const inputs: ChannelInput[] = units.map((u) => {
    const segs: ChannelSegmentIn[] = [];
    for (const p of final.filter((x) => x.channel_key === u.channelKey)) {
      if (p.status === 'failed') {
        segs.push({ startMs: p.start_ms, endMs: p.end_ms, text: '[Gap — this section could not be transcribed]', flags: { gap: true } });
        continue;
      }
      for (const s of JSON.parse(p.result_json ?? '[]') as ProviderSegment[]) {
        segs.push({
          startMs: s.startMs + p.start_ms,
          endMs: s.endMs + p.start_ms,
          text: s.text,
          speaker: s.speaker,
          confidence: s.confidence,
          words: s.words?.map((w) => ({ ...w, s: w.s + p.start_ms, e: w.e + p.start_ms })),
        });
      }
    }
    return {
      channelId: u.channel?.id ?? null,
      offsetMs: u.channel ? channelOffsetMs(u.channel) : 0,
      speakerMode: diarizeFor(u) ? 'diarized' : multi ? 'per_channel' : 'none',
      speakerNamespace: def.provider,
      segments: segs,
    };
  });
  const merged = mergeChannels(inputs);
  const notes: string[] = [];
  if (merged.duplicatesMerged) notes.push(`${merged.duplicatesMerged} line(s) heard by two microphones were kept once.`);
  if (failed.length) notes.push(`${failed.length} section(s) could not be transcribed and are marked as gaps (approved partial transcript).`);
  if (vocab.dropped.length) notes.push(`${vocab.dropped.length} dictionary term(s) did not fit ${providerName(def)}'s limit of ${def.vocabularyLimit}; the full list is used in the post-meeting pass.`);
  const durationMs = Math.max(0, ...units.map((u) => (u.asset.duration_ms ?? 0) + (u.channel ? channelOffsetMs(u.channel) : 0)));
  const version = storeTranscript({
    meetingId: m.id,
    ownerId: m.owner_id,
    engine: def.id,
    kind: 'post',
    origin: 'engine',
    language: m.language || 'en',
    durationMs,
    segments: merged.segments,
    createdBy: null,
    sources: units.map((u) => ({ kind: 'media_asset' as const, id: u.asset.id })),
    notes,
  });
  db().run("UPDATE stt_runs SET status = 'completed', version_id = ?, updated_at = ? WHERE id = ?", [version.id, Date.now(), run.id]);
  return { versionId: version.id, segments: merged.segments.length, parts: final.length, gaps: failed.length };
}
