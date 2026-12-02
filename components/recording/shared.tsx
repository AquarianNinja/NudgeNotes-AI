'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CloudOff, HardDrive, UploadCloud, CheckCircle2, AlertTriangle, PauseCircle, Wifi } from 'lucide-react';
import { api, patch } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Pill, StatusBadge } from '@/components/ui';
import { cachePrefs, cachedPrefs, type CapturePrefs } from '@/client/offline/network';
import { DIAGNOSIS_TEXT } from '@/client/audio/policy';
import type { RecUploadStatus } from '@/client/offline/uploader';
import type { EngineState } from '@/client/audio/engine';

/** Capture preferences from /api/recordings/preferences, cached on the device for offline use. */
export function useCapturePrefs(initial?: Partial<CapturePrefs>) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['capture-prefs'],
    queryFn: async () => {
      const { preferences } = await api<{ preferences: CapturePrefs }>('/api/recordings/preferences');
      cachePrefs(preferences);
      return preferences;
    },
    initialData: initial ? { ...cachedPrefs(), ...initial } : undefined,
    staleTime: 60_000,
  });
  const update = React.useCallback(
    async (p: Partial<Pick<CapturePrefs, 'feedbackProfile' | 'uploadPreference' | 'autoResumeShortInterruptions' | 'autoResumeThresholdSeconds'>>) => {
      cachePrefs(p);
      qc.setQueryData<CapturePrefs>(['capture-prefs'], (cur) => ({ ...(cur ?? cachedPrefs()), ...p }));
      const { preferences } = await patch<{ preferences: CapturePrefs }>('/api/recordings/preferences', p);
      cachePrefs(preferences);
      qc.setQueryData(['capture-prefs'], preferences);
    },
    [qc],
  );
  return { prefs: q.data ?? cachedPrefs(), update };
}

/** Engine state → `recording` machine state for StatusBadge (X-05). */
export function recordingStateFor(s: EngineState): string {
  switch (s) {
    case 'recording':
      return 'recording';
    case 'paused':
      return 'paused';
    case 'interrupted':
      return 'interrupted';
    case 'stopping':
    case 'stopped':
      return 'saved';
    case 'failed':
      return 'failed';
    default:
      return 'ready';
  }
}

const NOTE_TEXT: Record<string, string> = {
  waiting_for_wifi: 'Waiting for Wi-Fi (your upload preference).',
  manual: 'Manual upload only — choose Upload now when you are ready.',
  data_saver: 'Data Saver is on, so uploads wait for Wi-Fi.',
  wifi_unverifiable: 'This browser cannot tell Wi-Fi from mobile data, so "Wi-Fi only" cannot be enforced here.',
  awaiting_session: 'Waiting to register the recording with the server.',
  awaiting_save: 'Saving the end of the recording…',
  consent: 'Consent needs to be confirmed again before this recording can upload.',
};

export function uploadNoteText(note: string | null) {
  return note ? (NOTE_TEXT[note] ?? null) : null;
}

/** Compact upload status for the recorder header and device lists (APP01-F007.3 statuses). */
export function UploadStatusPill({ status, online }: { status: RecUploadStatus | undefined; online: boolean }) {
  if (!status) {
    return (
      <Pill icon={<HardDrive className="size-3" aria-hidden />}>
        Saving on this device
      </Pill>
    );
  }
  const Icon =
    status.state === 'verified' ? CheckCircle2 : status.state === 'upload_failed' ? AlertTriangle : status.state === 'paused' ? PauseCircle : !online ? CloudOff : status.state === 'uploading' ? UploadCloud : Wifi;
  return (
    <span className="inline-flex items-center gap-1.5">
      <StatusBadge machine="upload" state={status.state} />
      {status.total > 0 && status.state !== 'verified' && (
        <span className="tabular text-[12px] text-fg-2">
          <Icon className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
          {status.uploaded}/{status.total} parts
        </span>
      )}
    </span>
  );
}

export function DiagnosisText({ status }: { status: RecUploadStatus | undefined }) {
  if (!status) return null;
  const d = status.diagnosis ? DIAGNOSIS_TEXT[status.diagnosis] : null;
  const note = uploadNoteText(status.note);
  if (!d && !note) return null;
  return (
    <p className="text-[12.5px] text-fg-2">
      {d && <span className="font-medium text-fg">{d.title}. </span>}
      {d?.hint ?? note}
      {d && note ? ` ${note}` : ''}
    </p>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded-md border border-divider bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-fg-2">{children}</kbd>;
}

export function TimelineStamp({ ms, className }: { ms: number | null | undefined; className?: string }) {
  if (ms == null) return null;
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  const text = h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
  return <span className={cn('tabular font-mono text-[12px] text-fg-2', className)}>{text}</span>;
}
