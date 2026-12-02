import 'server-only';
import { db } from '@/server/db';
import { listAssets, type MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import { assetData, channelLabel, channelOffsetMs, listChannels } from './assets';
import { chooseTranscriptionAsset, enhancementView } from './enhance';
import { planForLimit, type PlannedSection } from './sections';

/**
 * Audio tab + on-device transcription data for one meeting (owner only — callers check ownership).
 * Sections for on-device phased transcription reuse the import's natural-pause sections when present.
 */
const DEVICE_SECTION_MS = 10 * 60_000;

function assetView(a: MediaAssetRow) {
  return {
    id: a.id,
    role: a.role,
    label: a.label,
    mime: a.mime,
    bytes: a.bytes,
    durationMs: a.duration_ms,
    sampleRate: a.sample_rate,
    channelId: a.channel_id,
    parentAssetId: a.parent_asset_id,
    hasPeaks: !!a.peaks_path,
    createdAt: a.created_at,
  };
}

function sectionsFor(canonical: MediaAssetRow): PlannedSection[] {
  const rows = db().all<{ idx: number; start_ms: number; end_ms: number; cut_reason: PlannedSection['cutReason'] }>(
    'SELECT idx, start_ms, end_ms, cut_reason FROM media_sections WHERE asset_id = ? ORDER BY idx',
    [canonical.id],
  );
  if (rows.length) return rows.map((r) => ({ idx: r.idx, startMs: r.start_ms, endMs: r.end_ms, cutReason: r.cut_reason }));
  const cached = assetData<{ silences?: [number, number][] }>(canonical).silences ?? [];
  return planForLimit(canonical.duration_ms ?? 0, cached.map(([startMs, endMs]) => ({ startMs, endMs })), DEVICE_SECTION_MS);
}

export function mediaSummary(meetingId: string) {
  const channels = listChannels(meetingId);
  const all = listAssets(meetingId);
  const audio = all.filter((a) => /^(audio|video)\//.test(a.mime));
  const canon = audio.filter((a) => a.role === 'canonical');
  const order = new Map(channels.map((c, i) => [c.id, i]));
  canon.sort((a, b) => (order.get(a.channel_id ?? '') ?? 99) - (order.get(b.channel_id ?? '') ?? 99));
  const seen = new Set<string>();
  const plan = [];
  for (const c of canon) {
    const key = c.channel_id ?? '';
    if (seen.has(key)) continue;
    seen.add(key);
    const ch = channels.find((x) => x.id === c.channel_id) ?? null;
    const chosen = chooseTranscriptionAsset(meetingId, c);
    plan.push({
      channelId: c.channel_id,
      canonicalAssetId: c.id,
      assetId: chosen.asset.id,
      role: chosen.asset.role,
      reason: chosen.reason,
      durationMs: chosen.asset.duration_ms ?? c.duration_ms ?? 0,
      offsetMs: ch ? channelOffsetMs(ch) : 0,
      sections: sectionsFor(c).map((s) => ({ startMs: s.startMs, endMs: s.endMs })),
    });
  }
  const job = db().get<{ id: string; kind: string; status: string; progress: number | null; stage: string | null; last_error_hint: string | null; last_error_code: string | null }>(
    "SELECT id, kind, status, progress, stage, last_error_hint, last_error_code FROM jobs WHERE meeting_id = ? AND kind IN ('media.enhance','media.assess','media.import') ORDER BY created_at DESC LIMIT 1",
    [meetingId],
  );
  return {
    channels: channels.map((c, i) => ({
      id: c.id,
      kind: c.kind,
      label: channelLabel(c, i),
      offsetMs: channelOffsetMs(c),
      durationMs: c.duration_ms,
      assets: audio.filter((a) => a.channel_id === c.id).map(assetView),
    })),
    unassigned: audio.filter((a) => !a.channel_id || !order.has(a.channel_id)).map(assetView),
    transcriptionPlan: plan,
    enhancement: enhancementView(meetingId),
    job: job ? { id: job.id, kind: job.kind, status: job.status, progress: job.progress, stage: job.stage, hint: job.last_error_hint, errorCode: job.last_error_code } : null,
  };
}
