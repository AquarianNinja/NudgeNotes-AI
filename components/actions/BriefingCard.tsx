'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Card, InsetRow, Select, Skeleton, Switch, useToast } from '@/components/ui';

interface Briefing {
  config: { enabled: boolean; rule: string; email: boolean; timezone: string; nextRunAt: number | null };
  summary: { attention: number; overdue: number; dueToday: number; draftsWaiting: number; awaitingClarification: number; notAccepted: number };
  preview: string;
}

const RULES = [
  { value: 'weekdays@08:30', label: 'Weekdays at 8:30' },
  { value: 'daily@08:00', label: 'Every day at 8:00' },
  { value: 'weekdays@17:00', label: 'Weekdays at 17:00' },
  { value: 'weekly:mon@09:00', label: 'Mondays at 9:00' },
];

/** Personal Follow-Up Briefing (APP01-F052): today's counts + schedule (in-app, optional email; previews never include content). */
export function BriefingCard() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['actions', 'briefing'], queryFn: () => api<Briefing>('/api/actions/briefing') });
  const save = useMutation({
    mutationFn: (body: { enabled: boolean; rule?: string; email?: boolean }) => api<{ config: Briefing['config'] }>('/api/actions/briefing', { method: 'PUT', json: body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['actions', 'briefing'] });
      toast('Briefing updated');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  if (q.isLoading) return <Skeleton className="h-28 w-full" />;
  if (!q.data) return null;
  const { config, summary } = q.data;
  const stats = [
    { label: 'Need your attention', value: summary.attention },
    { label: 'Overdue', value: summary.overdue },
    { label: 'Due today', value: summary.dueToday },
    { label: 'Drafts to review', value: summary.draftsWaiting },
  ];
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-4 px-5 py-4">
        <div className="flex items-center gap-2">
          <BellRing className="size-4 text-fg-2" aria-hidden />
          <h2 className="text-[15px] font-semibold">Your follow-up briefing</h2>
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-surface-2 px-4 py-3">
              <dt className="text-[12.5px] text-fg-2">{s.label}</dt>
              <dd className="tabular mt-0.5 text-[22px] font-semibold">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="divide-y divide-divider border-t border-divider">
        <InsetRow
          label="Send me this briefing"
          description={config.enabled && config.nextRunAt ? `Next: ${formatDateTime(config.nextRunAt)} (${config.timezone})` : 'A short in-app summary of what needs you. It only shows counts — never meeting content.'}
          control={<Switch label="Send me this briefing" checked={config.enabled} disabled={save.isPending} onChange={(v) => save.mutate({ enabled: v, rule: config.rule, email: config.email })} />}
        />
        {config.enabled && (
          <>
            <InsetRow
              htmlFor="briefing-rule"
              label="When"
              control={
                <Select id="briefing-rule" className="h-10 w-auto min-w-48" value={config.rule} onChange={(e) => save.mutate({ enabled: true, rule: e.target.value, email: config.email })}>
                  {(RULES.some((r) => r.value === config.rule) ? RULES : [{ value: config.rule, label: config.rule }, ...RULES]).map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </Select>
              }
            />
            <InsetRow
              label="Also email me"
              description="The email contains the same counts and a link — no item wording."
              control={<Switch label="Also email me" checked={config.email} disabled={save.isPending} onChange={(v) => save.mutate({ enabled: true, rule: config.rule, email: v })} />}
            />
          </>
        )}
      </div>
    </Card>
  );
}
