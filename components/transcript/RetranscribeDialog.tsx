'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Cloud, Laptop } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { Banner, Button, Dialog, Pill, Skeleton, useToast } from '@/components/ui';
import { ACCURACY_LABEL, SPEED_LABEL } from '@/client/transcription/engines';
import { cn } from '@/lib/cn';
import type { EnginesResponse, EngineWithStatus, Estimate } from './types';

/**
 * "Re-transcribe with…" (APP01-F008, APP01-F002): pick an engine, see the cost estimate FIRST
 * (APP07-F022 — local engines are marked free), then confirm. Every run becomes a new version.
 */
export function RetranscribeDialog({
  open,
  onClose,
  meetingId,
  localOnly,
  initialEngine,
  onDevice,
  onQueued,
}: {
  open: boolean;
  onClose: () => void;
  meetingId: string;
  localOnly: boolean;
  initialEngine?: string | null;
  onDevice: (engine: string) => void;
  onQueued: () => void;
}) {
  const toast = useToast();
  const engines = useQuery({ queryKey: ['transcription', 'engines'], queryFn: () => api<EnginesResponse>('/api/transcription/engines'), enabled: open, staleTime: 60_000 });
  const [chosen, setEngine] = React.useState<string | null>(initialEngine ?? null);
  const [busy, setBusy] = React.useState(false);
  // Until the user picks one, the meeting's engine (or the account default) is preselected.
  const engine = chosen ?? engines.data?.defaults.engine ?? null;

  const estimate = useQuery({
    queryKey: ['meeting', meetingId, 'transcripts', 'estimate', engine],
    queryFn: () => api<{ estimate: Estimate }>(`/api/meetings/${meetingId}/transcripts/estimate?engine=${encodeURIComponent(engine!)}`),
    enabled: open && !!engine,
  });
  const selected = engines.data?.engines.find((e) => e.id === engine);
  const blocked = !!selected && selected.privacy === 'cloud' && (localOnly || !selected.status.configured);
  const est = estimate.data?.estimate;

  async function confirm() {
    if (!selected || busy) return;
    setBusy(true);
    // One id per confirmation: the server de-duplicates retries of this click (never queues or charges twice).
    const requestId = newRequestId();
    try {
      const res = await post<{ mode: 'device' | 'cloud' }>(`/api/meetings/${meetingId}/transcripts/retranscribe`, { engine: selected.id, requestId, approved: true });
      onClose();
      if (res.mode === 'device') onDevice(selected.id);
      else {
        toast(`Transcribing with ${selected.name}. A new version appears here when it is ready.`);
        onQueued();
      }
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not start transcription', 'danger');
    } finally {
      setBusy(false);
    }
  }

  const groups: { title: string; icon: React.ReactNode; items: EngineWithStatus[] }[] = [
    { title: 'On this device', icon: <Laptop className="size-4" aria-hidden />, items: engines.data?.engines.filter((e) => e.privacy === 'on_device') ?? [] },
    { title: 'Cloud', icon: <Cloud className="size-4" aria-hidden />, items: engines.data?.engines.filter((e) => e.privacy === 'cloud') ?? [] },
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title="Re-transcribe with…"
      description="Each run is saved as a new version. Your current transcript and its edits stay as they are."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={confirm} loading={busy} disabled={!selected || blocked || !est || (!est.local && !est.configured) || est.audioSeconds <= 0}>
            {est && !est.local && !est.withinBudget ? 'Approve and transcribe' : selected?.privacy === 'on_device' ? 'Transcribe on this device' : 'Transcribe'}
          </Button>
        </>
      }
    >
      {engines.isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : engines.isError ? (
        <Banner tone="danger">The engine list could not be loaded. Try again.</Banner>
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map((g) => (
            <fieldset key={g.title} className="flex flex-col gap-2">
              <legend className="label-caps mb-1 flex items-center gap-1.5">
                {g.icon}
                {g.title}
              </legend>
              {g.title === 'Cloud' && localOnly && <Banner tone="info">This meeting is Local Only, so cloud engines are not available for it.</Banner>}
              {g.items.map((e) => {
                const disabled = e.privacy === 'cloud' && (localOnly || !e.status.configured);
                return (
                  <label
                    key={e.id}
                    className={cn(
                      'flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border px-3.5 py-3 transition-colors',
                      engine === e.id ? 'border-accent bg-accent-soft' : 'border-divider bg-surface hover:bg-surface-2',
                      disabled && 'cursor-not-allowed opacity-60',
                    )}
                  >
                    <input type="radio" name="engine" value={e.id} checked={engine === e.id} disabled={disabled} onChange={() => setEngine(e.id)} className="mt-1 size-4 accent-[var(--accent)]" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 text-[14px] font-medium text-fg">
                        {e.name}
                        {e.englishOnly && <Pill>English only</Pill>}
                        {e.diarization && <Pill tone="info">Speaker labels</Pill>}
                      </span>
                      <span className="mt-0.5 block text-[12.5px] text-fg-2">
                        Accuracy: {ACCURACY_LABEL[e.accuracy]} · Speed: {SPEED_LABEL[e.speed]} — {e.summary}
                      </span>
                      {e.privacy === 'cloud' && !e.status.configured && (
                        <span className="mt-1 block text-[12.5px] text-warning">
                          Not configured. {e.status.hint}{' '}
                          <Link href="/settings/keys" className="underline">
                            Add a key
                          </Link>
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          ))}
          <section aria-live="polite" className="rounded-2xl bg-surface-2 px-4 py-3">
            <h3 className="text-[13px] font-semibold text-fg">Estimate before you start</h3>
            {!engine || estimate.isLoading ? (
              <Skeleton className="mt-2 h-4 w-2/3" />
            ) : estimate.isError ? (
              <p className="mt-1 text-[13px] text-danger-fg">The estimate could not be calculated.</p>
            ) : est ? (
              <div className="mt-1 flex flex-col gap-1 text-[13px] text-fg-2">
                <p>{est.audioSeconds > 0 ? est.summary : 'There is no audio for this meeting yet.'}</p>
                {est.channels > 1 && <p>{est.channels} channels are transcribed separately and merged in time order.</p>}
                {!est.local && est.wallet === 'byok' && <p>Billed by the provider to your own key — not app credits.</p>}
                {est.reasons.map((r) => (
                  <p key={r} className="text-warning">
                    {r}
                  </p>
                ))}
              </div>
            ) : null}
          </section>
        </div>
      )}
    </Dialog>
  );
}

function newRequestId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
