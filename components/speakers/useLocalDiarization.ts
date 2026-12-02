'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { post } from '@/lib/api';
import type { DiarizeIn, DiarizeOut } from '@/client/workers/diarize.worker';
import { SAMPLE_RATE } from './diarize-core';

/**
 * Runs on-device speaker detection (APP01-F018 local engine) and applies the resulting speaker turns
 * as a new tracked transcript version. Audio is decoded and analysed in this browser only.
 */
export type DiarizationStage = 'idle' | 'loading_audio' | 'loading_model' | 'segmenting' | 'clustering' | 'applying' | 'done' | 'error';

/** Browser memory limit for decoding (16 kHz mono float ≈ 230 MB per hour). */
export const MAX_LOCAL_MINUTES = 120;

export function useLocalDiarization(meetingId: string) {
  const qc = useQueryClient();
  const [stage, setStage] = React.useState<DiarizationStage>('idle');
  const [progress, setProgress] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<{ speakers: number } | null>(null);
  const workerRef = React.useRef<Worker | null>(null);

  React.useEffect(() => () => workerRef.current?.terminate(), []);

  const cancel = React.useCallback(() => {
    workerRef.current?.postMessage({ type: 'cancel' } satisfies DiarizeIn);
    workerRef.current?.terminate();
    workerRef.current = null;
    setStage('idle');
    setProgress(null);
  }, []);

  const run = React.useCallback(
    async (opts: { transcriptVersionId: string; file?: File | null; numSpeakers?: number | null }) => {
      setError(null);
      setResult(null);
      setStage('loading_audio');
      setProgress(null);
      try {
        let bytes: ArrayBuffer;
        if (opts.file) bytes = await opts.file.arrayBuffer();
        else {
          const res = await fetch(`/api/meetings/${meetingId}/speakers/diarization/audio`, { credentials: 'same-origin' });
          if (!res.ok) throw new Error(res.status === 404 ? 'No audio is stored for this meeting. Choose the recording from this device instead.' : 'The audio could not be loaded.');
          bytes = await res.arrayBuffer();
        }
        const Offline = window.OfflineAudioContext ?? (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
        if (!Offline) throw new Error('This browser cannot decode audio for on-device detection.');
        const decoded = await new Offline(1, 1, SAMPLE_RATE).decodeAudioData(bytes);
        if (decoded.duration > MAX_LOCAL_MINUTES * 60) {
          throw new Error(`Recordings longer than ${MAX_LOCAL_MINUTES} minutes are too large to analyse in the browser. Use a cloud engine with speaker labels instead.`);
        }
        // decodeAudioData already resampled to 16 kHz; mix down to mono.
        const mono = new Float32Array(decoded.length);
        for (let c = 0; c < decoded.numberOfChannels; c++) {
          const ch = decoded.getChannelData(c);
          for (let i = 0; i < ch.length; i++) mono[i] += ch[i] / decoded.numberOfChannels;
        }
        setStage('loading_model');
        const worker = new Worker(new URL('../../client/workers/diarize.worker.ts', import.meta.url), { type: 'module' });
        workerRef.current = worker;
        const out = await new Promise<Extract<DiarizeOut, { type: 'result' }>>((resolve, reject) => {
          worker.onmessage = (e: MessageEvent<DiarizeOut>) => {
            const m = e.data;
            if (m.type === 'progress') {
              setStage(m.stage);
              setProgress(m.progress);
            } else if (m.type === 'result') resolve(m);
            else reject(new Error(m.message));
          };
          worker.onerror = () => reject(new Error('Speaker detection stopped unexpectedly on this device.'));
          worker.postMessage({ type: 'run', audio: mono, numSpeakers: opts.numSpeakers ?? null } satisfies DiarizeIn, [mono.buffer]);
        });
        worker.terminate();
        workerRef.current = null;
        setStage('applying');
        setProgress(null);
        const applied = await post<{ versionId: string; speakers: number }>(`/api/meetings/${meetingId}/speakers/diarization`, {
          transcriptVersionId: opts.transcriptVersionId,
          engine: out.engine,
          turns: out.turns,
        });
        setResult({ speakers: applied.speakers });
        setStage('done');
        qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
      } catch (e) {
        workerRef.current?.terminate();
        workerRef.current = null;
        setError((e as Error).message || 'Speaker detection failed.');
        setStage('error');
      }
    },
    [meetingId, qc],
  );

  return { stage, progress, error, result, run, cancel, busy: !['idle', 'done', 'error'].includes(stage) };
}
