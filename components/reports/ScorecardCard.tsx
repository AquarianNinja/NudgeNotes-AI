'use client';

/**
 * Checklist scorecard result (APP01-F039.2 / APP06-F002): "6 of 8 covered", evidence-linked items, gaps to
 * the Action Center as Suggested Follow-Ups (needs review). Meeting coverage only — never people.
 */
import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, CircleDashed, HelpCircle, ListPlus } from 'lucide-react';
import { Button, Card, CardHeader, Pill, useToast } from '@/components/ui';
import { EvidenceList } from '@/components/notes/EvidenceChip';
import { post, ApiClientError } from '@/lib/api';
import { formatRelative } from '@/lib/format';
import type { CoverageStatus, ScorecardContent } from './types';

const STATUS: Record<CoverageStatus, { label: string; tone: 'success' | 'neutral' | 'warning'; icon: React.ReactNode }> = {
  covered: { label: 'Covered', tone: 'success', icon: <CheckCircle2 className="size-4 text-success" aria-hidden /> },
  not_covered: { label: 'Not covered', tone: 'neutral', icon: <CircleDashed className="size-4 text-fg-3" aria-hidden /> },
  not_established: { label: 'Not established', tone: 'warning', icon: <HelpCircle className="size-4 text-warning" aria-hidden /> },
};

export function CoverageMeter({ covered, total }: { covered: number; total: number }) {
  const pct = total ? Math.round((covered / total) * 100) : 0;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        <span className="font-serif text-[34px] font-semibold leading-none tabular text-fg">
          {covered} of {total}
        </span>
        <span className="text-[14px] text-fg-2">covered</span>
      </div>
      <div
        role="meter"
        aria-label="Checklist coverage"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={covered}
        aria-valuetext={`${covered} of ${total} covered`}
        className="h-2 w-full overflow-hidden rounded-full bg-surface-3"
      >
        <div className="h-full rounded-full bg-success transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function ScorecardCard({
  meetingId,
  artifactId,
  createdAt,
  content,
  speakers,
}: {
  meetingId: string;
  artifactId: string;
  createdAt: number;
  content: ScorecardContent;
  speakers: Record<string, { label: string }>;
}) {
  const toast = useToast();
  const qc = useQueryClient();
  const [busy, setBusy] = React.useState(false);
  const gaps = content.items.filter((i) => i.status !== 'covered').length;
  const sent = content.gapActionIds?.length ?? 0;

  async function sendGaps() {
    setBusy(true);
    try {
      const r = await post<{ created: number }>(`/api/meetings/${meetingId}/insights/scorecards/${artifactId}/gaps`);
      toast(r.created ? `${r.created} follow-up${r.created === 1 ? '' : 's'} added for review in the Action Center` : 'These gaps are already in the Action Center', 'success');
      void qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'insights'] });
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not add follow-ups', 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card as="article" aria-labelledby={`sc-${artifactId}`}>
      <CardHeader
        title={<span id={`sc-${artifactId}`}>{content.title}</span>}
        subtitle={`Checked ${formatRelative(createdAt)} · meeting coverage only`}
      />
      <div className="flex flex-col gap-5 px-5 pb-5 pt-4">
        <CoverageMeter covered={content.score.covered} total={content.score.total} />
        <ul className="flex flex-col divide-y divide-divider rounded-2xl border border-divider">
          {content.items.map((item) => {
            const s = STATUS[item.status];
            return (
              <li key={item.key} className="flex flex-col gap-1.5 px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex min-w-0 items-start gap-2 text-[14px] text-fg">
                    <span className="mt-0.5 shrink-0">{s.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  <Pill tone={s.tone} className="shrink-0">
                    {s.label}
                  </Pill>
                </div>
                {item.note && <p className="pl-6 text-[13px] text-fg-2">{item.note}</p>}
                {item.status === 'covered' && item.evidence.length > 0 && (
                  <div className="pl-6">
                    <EvidenceList meetingId={meetingId} evidence={item.evidence} speakers={speakers} />
                  </div>
                )}
                {item.status === 'not_established' && <p className="pl-6 text-[12.5px] text-fg-3">The transcript does not clearly show whether this was covered.</p>}
              </li>
            );
          })}
        </ul>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12.5px] text-fg-2">
            {gaps === 0 ? 'Every item was covered.' : `${gaps} gap${gaps === 1 ? '' : 's'} — add them to the Action Center as suggested follow-ups to review.`}
          </p>
          <Button
            variant="secondary"
            icon={<ListPlus className="size-4" aria-hidden />}
            onClick={sendGaps}
            loading={busy}
            disabled={gaps === 0 || sent > 0}
          >
            {sent > 0 ? `Gaps sent to Action Center (${sent})` : gaps === 0 ? 'No gaps' : 'Send gaps to Action Center'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
