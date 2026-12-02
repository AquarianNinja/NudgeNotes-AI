'use client';

/**
 * Honest AI states shared by every CS-10 page: "AI not configured" (link to keys), Local Only, cost estimate
 * text (always labelled as an estimate, APP07-F022) and the job banner (progress without fake ETAs,
 * needs-approval with Approve, failure with reason and Retry — APP01-F007.2 / F007.5).
 */
import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Loader2, Lock } from 'lucide-react';
import { Banner, Button, ButtonLink, Pill, Progress, Spinner, StatusBadge, useToast } from '@/components/ui';
import { api, post, ApiClientError } from '@/lib/api';
import type { AiAvailabilityDTO, AiJobDTO, EstimateDTO } from './types';

export function AiNotConfiguredBanner({ ai, className }: { ai: AiAvailabilityDTO; className?: string }) {
  if (ai.available) return null;
  return (
    <Banner
      tone="warning"
      className={className}
      title="AI not configured — add a key or upgrade"
      action={
        <ButtonLink href="/settings/keys" size="sm" variant="secondary" icon={<KeyRound className="size-4" aria-hidden />}>
          Add a key
        </ButtonLink>
      }
    >
      {ai.hint ?? 'Cloud AI needs your own API key (BYOK) or the Pro plan.'} Your transcript is unaffected; nothing is generated until AI is set up.
    </Banner>
  );
}

export function LocalOnlyBanner({ className }: { className?: string }) {
  return (
    <Banner tone="info" className={className} title="Local Only meeting">
      <span className="inline-flex items-start gap-1.5">
        <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        Cloud AI is off for this meeting. On-device AI notes are not available in the web app yet.
      </span>
    </Banner>
  );
}

const UNIT_LABEL = { credits: 'credits', tokens: 'tokens', audio_seconds: 'audio seconds' } as const;

export function formatEstimate(e: Extract<EstimateDTO, { available: true }>) {
  const amount = e.unit === 'credits' ? e.amount.toLocaleString(undefined, { maximumFractionDigits: 2 }) : Math.round(e.amount).toLocaleString();
  const wallet = e.wallet === 'pro' ? 'Pro credits' : 'your own key (BYOK, billed by the provider)';
  return `About ${amount} ${UNIT_LABEL[e.unit]} · ${wallet}`;
}

/** One-line estimate with budget state. Estimates are never presented as exact. */
export function EstimateLine({ estimate, loading }: { estimate: EstimateDTO | undefined | null; loading?: boolean }) {
  if (loading) return <span className="inline-flex items-center gap-2 text-[13px] text-fg-2"><Spinner className="size-4" label="Calculating estimate" /> Calculating estimate…</span>;
  if (!estimate) return null;
  if (!estimate.available) return <span className="text-[13px] text-fg-2">{estimate.hint}</span>;
  return (
    <span className="flex flex-col gap-0.5 text-[13px]">
      <span className="text-fg">
        <span className="label-caps mr-1.5">Estimate</span>
        {formatEstimate(estimate)}
      </span>
      {!estimate.withinBudget && (
        <span className={estimate.blocked ? 'text-danger-fg' : 'text-warning'}>
          {estimate.reasons.join(' ')} {estimate.blocked ? 'There are not enough credits — no automatic purchases are made.' : 'Running it now counts as your approval.'}
        </span>
      )}
    </span>
  );
}

export function useEstimate(key: unknown[], url: string | null) {
  return useQuery({ queryKey: ['estimate', ...key], queryFn: () => api<EstimateDTO>(url!), enabled: !!url, staleTime: 30_000 });
}

/** Status banner for a CS-10 job with Approve (above budget) and Retry. */
export function AiJobBanner({
  job,
  label,
  onChanged,
  className,
  notesState = false,
}: {
  job: AiJobDTO | null | undefined;
  label: string;
  onChanged?: () => void;
  className?: string;
  /** Use the registry's "Generating Notes" status (notes jobs only). */
  notesState?: boolean;
}) {
  const toast = useToast();
  const qc = useQueryClient();
  const [busy, setBusy] = React.useState(false);
  if (!job || job.status === 'completed' || job.status === 'cancelled') return null;

  async function act(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try {
      await fn();
      toast(ok, 'success');
      onChanged?.();
      void qc.invalidateQueries({ queryKey: ['jobs'] });
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Something went wrong', 'danger');
    } finally {
      setBusy(false);
    }
  }

  if (job.needsApproval) {
    const amount = job.waitReason?.split(':')[1]?.trim();
    return (
      <Banner
        tone="warning"
        className={className}
        title={<span className="inline-flex items-center gap-2">{label} <StatusBadge machine="processing" state="needs_approval" /></span>}
        action={
          <Button size="sm" variant="primary" loading={busy} onClick={() => act(() => post(`/api/notes/jobs/${job.id}/approve`), 'Approved — generating now')}>
            Approve and run
          </Button>
        }
      >
        {job.hint ?? 'This would go above your budget, so it was paused for your review.'}
        {amount ? ` Estimate: about ${amount}.` : ''}
      </Banner>
    );
  }
  if (job.status === 'waiting') {
    return (
      <Banner tone="warning" className={className} title={`${label} is waiting`}>
        {job.hint ?? 'Waiting for something you need to do.'}
      </Banner>
    );
  }
  if (job.status === 'failed') {
    return (
      <Banner
        tone="danger"
        className={className}
        title={`${label} failed`}
        action={
          <Button size="sm" variant="secondary" loading={busy} onClick={() => act(() => post(`/api/jobs/${job.id}`, { action: 'retry' }), 'Retrying')}>
            Retry
          </Button>
        }
      >
        {job.hint ?? 'Something went wrong. Your transcript is unaffected.'}
      </Banner>
    );
  }
  if (job.status === 'paused') {
    return (
      <Banner tone="info" className={className} title={`${label} paused`}>
        Resume it from Processing when you are ready.
      </Banner>
    );
  }
  return (
    <div className={className} role="status" aria-live="polite">
      <div className="mb-1.5 flex items-center justify-between gap-3 text-[13px]">
        <span className="font-medium text-fg">{job.stage ?? label}</span>
        {job.status === 'pending' ? (
          <StatusBadge machine="processing" state="waiting_to_start" />
        ) : notesState ? (
          <StatusBadge machine="processing" state="generating_notes" />
        ) : (
          <Pill tone="progress" icon={<Loader2 className="size-3 animate-spin" aria-hidden />}>
            In progress
          </Pill>
        )}
      </div>
      <Progress value={job.status === 'pending' ? null : job.progress} label={`${label} progress`} />
    </div>
  );
}
