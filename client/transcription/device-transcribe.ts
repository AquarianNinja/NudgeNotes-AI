'use client';

/**
 * "Transcribe on this device" (APP01-F002 on-device choice, APP01-F008 versions, APP01-F020 multichannel,
 * APP02-F033 phased): each channel's audio is fetched section by section as small WAV slices
 * (GET /api/media/[assetId]/slice), decoded in the browser and run through the Whisper worker. Results are
 * posted to the CS-07 transcripts contract with meeting-time timestamps (channel offset added).
 * Audio is processed in memory only. Stopping early returns what is done; saving it needs the user's
 * approval and the untranscribed parts are stored as labelled gaps.
 */
import { post } from '@/lib/api';
import { isNonSpeech, loadModel, modelOf, subscribeModels, transcribePcm } from './whisper-client';
import { parseWavPcm16, resample, TARGET_RATE } from './pcm';

export interface DevicePlanItem {
  channelId: string | null;
  assetId: string;
  durationMs: number;
  offsetMs: number;
  sections: { startMs: number; endMs: number }[];
}

export interface DeviceProgress {
  phase: 'loading' | 'transcribing' | 'done' | 'cancelled' | 'error';
  /** 0..1 over all sections (null while the model downloads without a known size). */
  progress: number | null;
  channelIndex: number;
  channelCount: number;
  sectionIndex: number;
  sectionCount: number;
  message?: string;
}

export interface DeviceSegment {
  segKey: string;
  channelId: string | null;
  startMs: number;
  endMs: number;
  text: string;
}

export interface DeviceResult {
  engine: string;
  segments: DeviceSegment[];
  gaps: { startMs: number; endMs: number; channelId: string | null }[];
  completed: boolean;
  durationMs: number;
}

export async function runDeviceTranscription(input: { engine: string; plan: DevicePlanItem[]; signal: AbortSignal; onProgress: (p: DeviceProgress) => void; onSegments?: (s: DeviceSegment[]) => void }): Promise<DeviceResult> {
  const model = modelOf(input.engine);
  const total = input.plan.reduce((a, p) => a + p.sections.length, 0);
  const base = { channelIndex: 0, channelCount: input.plan.length, sectionIndex: 0, sectionCount: total };
  input.onProgress({ ...base, phase: 'loading', progress: null, message: 'Preparing the on-device model…' });
  const unsub = subscribeModels((m, s) => {
    if (m === model && s.status === 'loading') input.onProgress({ ...base, phase: 'loading', progress: s.progress, message: 'Downloading the on-device model (once per browser)…' });
  });
  try {
    await loadModel(model);
  } finally {
    unsub();
  }
  const segments: DeviceSegment[] = [];
  const gaps: DeviceResult['gaps'] = [];
  let done = 0;
  let completed = true;
  const durationMs = Math.max(0, ...input.plan.map((p) => p.durationMs + p.offsetMs));
  for (let ci = 0; ci < input.plan.length; ci++) {
    const item = input.plan[ci];
    for (let si = 0; si < item.sections.length; si++) {
      const sec = item.sections[si];
      if (input.signal.aborted) {
        completed = false;
        gaps.push({ startMs: sec.startMs + item.offsetMs, endMs: sec.endMs + item.offsetMs, channelId: item.channelId });
        continue;
      }
      input.onProgress({ phase: 'transcribing', progress: done / Math.max(1, total), channelIndex: ci, channelCount: input.plan.length, sectionIndex: done, sectionCount: total });
      try {
        const res = await fetch(`/api/media/${item.assetId}/slice?startMs=${Math.floor(sec.startMs)}&endMs=${Math.ceil(sec.endMs)}`, { credentials: 'same-origin', signal: input.signal });
        if (!res.ok) throw new Error('slice_failed');
        const wav = parseWavPcm16(await res.arrayBuffer());
        const pcm = resample(wav.samples, wav.sampleRate, TARGET_RATE);
        const r = await transcribePcm(model, pcm, sec.startMs);
        const add: DeviceSegment[] = [];
        let k = 0;
        for (const c of r.chunks) {
          if (isNonSpeech(c.text)) continue;
          add.push({
            segKey: `c${ci + 1}s${String(si + 1).padStart(3, '0')}-${String(++k).padStart(3, '0')}`,
            channelId: item.channelId,
            startMs: Math.round(c.startMs + item.offsetMs),
            endMs: Math.round(Math.min(sec.endMs, Math.max(c.endMs, c.startMs)) + item.offsetMs),
            text: c.text,
          });
        }
        segments.push(...add);
        input.onSegments?.(add);
      } catch {
        // A section that could not be read or transcribed becomes a labelled gap (saved only with approval).
        gaps.push({ startMs: sec.startMs + item.offsetMs, endMs: sec.endMs + item.offsetMs, channelId: item.channelId });
        completed = false;
      }
      done++;
    }
  }
  input.onProgress({ phase: input.signal.aborted ? 'cancelled' : 'done', progress: done / Math.max(1, total), channelIndex: input.plan.length - 1, channelCount: input.plan.length, sectionIndex: done, sectionCount: total });
  segments.sort((a, b) => a.startMs - b.startMs);
  return { engine: input.engine, segments, gaps, completed: completed && gaps.length === 0, durationMs };
}

/** Store the on-device result as a new transcript version (CS-07 contract). Gaps only after approval. */
export function saveDeviceTranscript(meetingId: string, result: DeviceResult, opts: { language: string; approvePartial: boolean }) {
  if (!result.completed && !opts.approvePartial) throw new Error('partial_needs_approval');
  return post<{ versionId: string; versionNo: number; segmentCount: number }>(`/api/meetings/${meetingId}/transcripts`, {
    engine: result.engine,
    kind: 'post',
    language: opts.language,
    durationMs: result.durationMs,
    segments: result.segments,
    gaps: result.gaps,
  });
}
