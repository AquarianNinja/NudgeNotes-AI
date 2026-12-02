import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/server/db';
import { ApiError } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { speakerMap } from '@/server/services/cs02-core/speakers';
import { currentVersion } from '@/server/services/cs02-core/versioning';
import { absolutePath, tmpDir, type MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { aiAvailability } from '@/server/services/cs10-ai/gateway';
import { ffmpegAvailable, ffmpegStdout } from '@/server/services/cs16-lifecycle/ffmpeg';
import { assetOffsetMs } from './audio';
import { REASONS } from './service';

/**
 * Redaction Studio data (APP05-F003 stages 1–2): the transcript to select from, the audio to
 * refine against, and waveform peaks. Peaks come from the stored peaks file when the audio module
 * produced one, otherwise they are computed once with ffmpeg and cached by content hash (so a
 * redacted file gets fresh peaks automatically).
 */
export function studioAudioAsset(meetingId: string): MediaAssetRow | null {
  for (const role of ['canonical', 'original', 'enhanced']) {
    const a = db().get<MediaAssetRow>("SELECT * FROM media_assets WHERE meeting_id = ? AND role = ? AND (mime LIKE 'audio/%' OR mime LIKE 'video/%') ORDER BY created_at LIMIT 1", [meetingId, role]);
    if (a) {
      try {
        if (fs.existsSync(absolutePath(a.path))) return a;
      } catch {
        /* outside media root */
      }
    }
  }
  return null;
}

export function studioSource(userId: string, meetingId: string) {
  const m = getOwnedMeeting(meetingId, userId);
  const vid = m.primary_transcript_version_id ?? currentVersion(m.id, 'transcript')?.version.id ?? null;
  const labels = speakerMap(m.id, 'owner');
  const segments = vid
    ? getSegments(vid).map((s) => ({
        segKey: s.segKey,
        startMs: s.startMs,
        endMs: s.endMs,
        speaker: (s.speakerId && labels.get(s.speakerId)?.label) || 'Speaker',
        text: s.text,
        hasWords: !!s.words?.length,
        words: s.words?.map((w) => ({ w: w.w, s: w.s, e: w.e })),
        redacted: !!s.flags?.redacted,
      }))
    : [];
  const asset = studioAudioAsset(m.id);
  const audioCount = db().get<{ n: number }>("SELECT COUNT(*) AS n FROM media_assets WHERE meeting_id = ? AND (mime LIKE 'audio/%' OR mime LIKE 'video/%')", [m.id])?.n ?? 0;
  const settings = getSettings(userId);
  const ai = aiAvailability(userId);
  return {
    meeting: { id: m.id, title: m.title, durationMs: m.duration_ms, localOnly: !!m.local_only, legalHold: !!m.legal_hold },
    transcriptVersionId: vid,
    segments,
    audio: asset ? { assetId: asset.id, mime: asset.mime, durationMs: asset.duration_ms ?? m.duration_ms, offsetMs: assetOffsetMs(asset), files: audioCount } : null,
    converter: ffmpegAvailable(),
    reasons: REASONS,
    suggestions: { enabled: settings.sensitiveSuggestions, aiAvailable: ai.available && !m.local_only, aiHint: m.local_only ? 'Local Only meetings never use cloud AI.' : ai.available ? null : ai.hint },
  };
}

const PEAK_BUCKETS = 1600;
const PEAK_RATE = 4000;

export async function studioPeaks(userId: string, meetingId: string) {
  getOwnedMeeting(meetingId, userId);
  const a = studioAudioAsset(meetingId);
  if (!a) throw new ApiError(404, 'no_audio', 'This meeting has no audio.');
  if (a.peaks_path) {
    try {
      const raw = JSON.parse(fs.readFileSync(absolutePath(a.peaks_path), 'utf8')) as number[] | { peaks?: number[]; data?: number[] };
      const peaks = Array.isArray(raw) ? raw : (raw.peaks ?? raw.data);
      if (peaks?.length) return { peaks: peaks.map((p) => Math.min(1, Math.abs(Number(p)) || 0)), durationMs: a.duration_ms, source: 'stored' as const };
    } catch {
      /* unreadable peaks file → compute */
    }
  }
  const cache = path.join(tmpDir(), `peaks-${a.sha256 ?? a.id}.json`);
  if (fs.existsSync(cache)) return JSON.parse(fs.readFileSync(cache, 'utf8')) as { peaks: number[]; durationMs: number; source: 'computed' };
  if (!ffmpegAvailable()) throw new ApiError(503, 'converter_not_configured', 'The waveform needs ffmpeg, which is not available. You can still use the time fields.');
  const pcm = await ffmpegStdout(['-i', absolutePath(a.path), '-vn', '-ac', '1', '-ar', String(PEAK_RATE), '-f', 's16le', '-'], { timeoutMs: 10 * 60_000 });
  const samples = Math.floor(pcm.length / 2);
  const per = Math.max(1, Math.floor(samples / PEAK_BUCKETS));
  const peaks: number[] = [];
  for (let i = 0; i < samples; i += per) {
    let max = 0;
    for (let j = i; j < Math.min(samples, i + per); j++) max = Math.max(max, Math.abs(pcm.readInt16LE(j * 2)));
    peaks.push(Math.round((max / 32768) * 1000) / 1000);
  }
  const out = { peaks, durationMs: Math.round((samples / PEAK_RATE) * 1000), source: 'computed' as const };
  fs.writeFileSync(cache, JSON.stringify(out));
  return out;
}
