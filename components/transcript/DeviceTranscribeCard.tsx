'use client';

import * as React from 'react';
import { Laptop, Square } from 'lucide-react';
import { api, ApiClientError } from '@/lib/api';
import { Banner, Button, Card, CardHeader, Field, Progress, Select, useToast } from '@/components/ui';
import { ENGINES, getEngine } from '@/client/transcription/engines';
import { onDeviceSupport } from '@/client/transcription/whisper-client';
import { prewarmOnIdle } from '@/client/transcription/prewarm';
import { runDeviceTranscription, saveDeviceTranscript, type DeviceProgress, type DeviceResult } from '@/client/transcription/device-transcribe';
import type { DevicePlanResponse } from './types';

/**
 * "Transcribe on this device" (APP01-F002 / C-07 on-device choice; meetings with status
 * awaiting_device_transcription). The audio is fetched in sections, decoded and transcribed in this browser
 * — it never goes to a cloud engine. Stopping early offers to save what is done, with gaps labelled
 * (partial results only with approval, APP02-F033).
 */
const ON_DEVICE = ENGINES.filter((e) => e.privacy === 'on_device');

export function DeviceTranscribeCard({ meetingId, language, initialEngine, onSaved, onDismiss }: { meetingId: string; language: string; initialEngine?: string | null; onSaved: (versionId: string) => void; onDismiss?: () => void }) {
  const toast = useToast();
  const [engine, setEngine] = React.useState(() => (getEngine(initialEngine)?.privacy === 'on_device' ? initialEngine! : 'browser-whisper:base.en'));
  const [progress, setProgress] = React.useState<DeviceProgress | null>(null);
  const [lines, setLines] = React.useState(0);
  const [partial, setPartial] = React.useState<DeviceResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const abort = React.useRef<AbortController | null>(null);
  const support = onDeviceSupport();
  const running = progress?.phase === 'loading' || progress?.phase === 'transcribing';
  const engineSelectId = React.useId();

  React.useEffect(() => {
    prewarmOnIdle(engine);
  }, [engine]);

  React.useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [running]);

  async function save(result: DeviceResult, approvePartial: boolean) {
    setSaving(true);
    try {
      const res = await saveDeviceTranscript(meetingId, result, { language, approvePartial });
      toast(approvePartial && !result.completed ? 'Partial transcript saved with the gaps marked.' : 'Transcript saved as a new version.', 'success');
      setPartial(null);
      setProgress(null);
      onSaved(res.versionId);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'The transcript could not be saved. Your device still has it — try saving again.');
    } finally {
      setSaving(false);
    }
  }

  async function start() {
    setError(null);
    setPartial(null);
    setLines(0);
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const { transcriptionPlan } = await api<DevicePlanResponse>(`/api/media/meetings/${meetingId}`);
      if (!transcriptionPlan.length) {
        setError('There is no converted audio for this meeting yet.');
        return;
      }
      const result = await runDeviceTranscription({
        engine,
        plan: transcriptionPlan,
        signal: ctrl.signal,
        onProgress: setProgress,
        onSegments: (s) => setLines((n) => n + s.length),
      });
      if (result.completed) await save(result, false);
      else setPartial(result);
    } catch (err) {
      setProgress(null);
      setError(err instanceof ApiClientError ? err.message : 'On-device transcription could not start in this browser. Try a smaller model or another browser.');
    } finally {
      abort.current = null;
    }
  }

  const pct = progress?.progress ?? null;
  return (
    <Card>
      <CardHeader
        title={
          <span className="inline-flex items-center gap-2">
            <Laptop className="size-4" aria-hidden /> Transcribe on this device
          </span>
        }
        subtitle="Audio stays on this device. Keep this tab open until it finishes."
      />
      <div className="flex flex-col gap-4 px-5 pb-5 pt-4">
        {!support.ok ? (
          <Banner tone="warning" title="On-device transcription is not available here">
            {support.reason} You can choose a cloud engine with “Re-transcribe with…” instead.
          </Banner>
        ) : (
          <>
            <Field label="Model" htmlFor={engineSelectId} hint={`${getEngine(engine)?.summary ?? ''} Downloads once (about ${getEngine(engine)?.downloadMb ?? '?'} MB), then works offline.`}>
              <Select id={engineSelectId} value={engine} disabled={running} onChange={(e) => setEngine(e.target.value)}>
                {ON_DEVICE.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </Select>
            </Field>
            {progress && (
              <div className="flex flex-col gap-1.5" aria-live="polite">
                <Progress value={pct} label="On-device transcription progress" />
                <p className="text-[13px] text-fg-2">
                  {progress.phase === 'loading'
                    ? (progress.message ?? 'Preparing…')
                    : progress.phase === 'transcribing'
                      ? `Section ${Math.min(progress.sectionIndex + 1, progress.sectionCount)} of ${progress.sectionCount}${progress.channelCount > 1 ? ` · channel ${progress.channelIndex + 1} of ${progress.channelCount}` : ''} · ${lines} lines so far`
                      : progress.phase === 'cancelled'
                        ? 'Stopped.'
                        : 'Done.'}
                </p>
              </div>
            )}
            {partial && (
              <Banner tone="warning" title="Save a partial transcript?">
                {partial.segments.length} lines were transcribed; {partial.gaps.length} section(s) were not. If you save now, the missing parts are clearly marked as gaps. You can run it again later for a complete version.
              </Banner>
            )}
            {error && <Banner tone="danger">{error}</Banner>}
            <div className="flex flex-wrap gap-2">
              {running ? (
                <Button variant="secondary" icon={<Square className="size-4" />} onClick={() => abort.current?.abort()}>
                  Stop
                </Button>
              ) : partial ? (
                <>
                  <Button variant="primary" loading={saving} onClick={() => void save(partial, true)}>
                    Save with gaps marked
                  </Button>
                  <Button variant="ghost" onClick={() => setPartial(null)}>
                    Discard
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="primary" onClick={() => void start()} loading={saving}>
                    Start transcription
                  </Button>
                  {onDismiss && (
                    <Button variant="ghost" onClick={onDismiss}>
                      Not now
                    </Button>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
