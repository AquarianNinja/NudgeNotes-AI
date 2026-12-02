'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button, ButtonLink, StatusBadge, useToast } from '@/components/ui';
import { formatClock, formatRelative } from '@/lib/format';
import { findRecoverable, recoverRecording, type RecoverableRecording } from '@/client/offline/recovery';
import { liveEngineKeys } from '@/client/audio/engine';
import { onCaptureChange } from '@/client/offline/db';
import { ensureUploadAgent } from '@/client/offline/uploader';
import { useActiveEngine } from '@/client/audio/hooks';
import { recordingStateFor } from './shared';

/**
 * "Recovery Available" notice on reopen (APP01-F007.4). Exported for the app shell as well: mount
 * <RecoveryNotice ownerId=…/> anywhere to surface crashed recordings. The microphone is never
 * reactivated here — recovering saves and uploads the audio already on this device.
 */
export function useRecoverable(ownerId: string) {
  const [items, setItems] = React.useState<RecoverableRecording[]>([]);
  const load = React.useCallback(() => {
    findRecoverable(ownerId, liveEngineKeys())
      .then(setItems)
      .catch(() => setItems([]));
  }, [ownerId]);
  React.useEffect(() => {
    load();
    const off = onCaptureChange(() => load());
    const t = setInterval(load, 10_000);
    return () => {
      off();
      clearInterval(t);
    };
  }, [load]);
  return { items, reload: load };
}

export function RecoveryNotice({ ownerId, compact }: { ownerId: string; compact?: boolean }) {
  const { items, reload } = useRecoverable(ownerId);
  const toast = useToast();
  const [busy, setBusy] = React.useState<string | null>(null);
  React.useEffect(() => {
    ensureUploadAgent();
  }, []);
  if (!items.length) return null;
  return (
    <section aria-label="Recovery available" className="flex flex-col gap-2">
      {items.map((r) => (
        <div key={r.rec.key} role="status" className="flex flex-col gap-3 rounded-2xl bg-warning-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge machine="recovery" state={r.unavailable ? 'recovery_unavailable' : 'recovery_available'} />
              <span className="truncate text-[14px] font-semibold text-fg">{r.rec.title}</span>
            </div>
            <p className="mt-1 text-[13px] text-fg-2">
              {r.unavailable
                ? 'The browser cleared this recording’s audio from this device. Anything already uploaded is kept on the server.'
                : `Stopped unexpectedly ${formatRelative(r.rec.lastHeartbeat)}. ${formatClock(r.recordedMs)} is safe on this device. The microphone stays off.`}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            {!r.unavailable && (
              <Button
                size="sm"
                variant="primary"
                loading={busy === r.rec.key}
                onClick={async () => {
                  setBusy(r.rec.key);
                  try {
                    await recoverRecording(r);
                    toast('Recovered — saving and uploading');
                    reload();
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                Recover and save
              </Button>
            )}
            {!compact && (
              <ButtonLink size="sm" variant="ghost" href="/processing#recovery">
                Review
              </ButtonLink>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}

/** Small "recording in progress" pill for any page (the shell owner may mount it). */
export function ActiveRecordingPill() {
  const [engine, snap] = useActiveEngine();
  if (!engine || !snap) return null;
  const href = `/record/${snap.sessionId ?? engine.key}`;
  return (
    <Link href={href} className="inline-flex h-9 items-center gap-2 rounded-full bg-recording-soft px-3.5 text-[13px] font-medium text-recording-fg">
      <span className={snap.state === 'recording' ? 'recording-dot block size-2 rounded-full bg-recording-fg' : 'block size-2 rounded-full bg-divider-strong'} aria-hidden />
      <span className="tabular">{formatClock(snap.timelineMs)}</span>
      <span className="sr-only">
        Recording in progress, state {recordingStateFor(snap.state)}. Return to the recorder.
      </span>
    </Link>
  );
}
