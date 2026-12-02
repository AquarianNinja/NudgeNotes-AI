'use client';

/** Reports library (APP12-F001): saved multi-meeting and recurring reports. Private by default. */
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, FileBarChart, Plus } from 'lucide-react';
import { Banner, ButtonLink, Card, EmptyState, PageHeader, Pill, Skeleton } from '@/components/ui';
import { api, ApiClientError } from '@/lib/api';
import { formatRelative } from '@/lib/format';
import { humaniseRule } from './schedule';
import type { ReportDefinitionDTO, ReportRunDTO } from './types';

export const RUN_STATUS: Record<ReportRunDTO['status'], { label: string; tone: 'neutral' | 'progress' | 'success' | 'warning' | 'danger' }> = {
  running: { label: 'Running', tone: 'progress' },
  waiting: { label: 'Needs your approval', tone: 'warning' },
  completed: { label: 'Ready', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  skipped: { label: 'Skipped', tone: 'neutral' },
};

export function ReportsList() {
  const q = useQuery({ queryKey: ['reports'], queryFn: () => api<{ reports: ReportDefinitionDTO[] }>('/api/reports') });
  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Cited reports across several meetings — by date, client, project, series or tag — on demand or on a schedule. Private to you; never ranks or scores people."
        actions={
          <ButtonLink href="/reports/new" variant="primary" icon={<Plus className="size-4" aria-hidden />}>
            New report
          </ButtonLink>
        }
      />
      {q.isLoading ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-24 w-full rounded-[20px]" />
          <Skeleton className="h-24 w-full rounded-[20px]" />
        </div>
      ) : q.isError ? (
        <Banner tone="danger" title="Could not load reports">
          {q.error instanceof ApiClientError ? q.error.message : 'Please reload the page.'}
        </Banner>
      ) : !q.data?.reports.length ? (
        <EmptyState
          icon={<FileBarChart className="size-5" aria-hidden />}
          title="No reports yet"
          description="Build a report from several meetings’ AI notes — for example a weekly client digest or a decision register for a project."
          action={
            <ButtonLink href="/reports/new" variant="primary" icon={<Plus className="size-4" aria-hidden />}>
              New report
            </ButtonLink>
          }
        />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {q.data.reports.map((r) => {
            const last = r.lastRun ? RUN_STATUS[r.lastRun.status] : null;
            return (
              <li key={r.id}>
                <Card className="h-full transition-colors hover:bg-surface-2">
                  <Link href={`/reports/${r.id}`} className="flex h-full flex-col gap-2 rounded-[20px] p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-[16px] font-semibold text-fg">{r.name}</h2>
                      {last ? <Pill tone={last.tone}>{last.label}</Pill> : <Pill>Not run yet</Pill>}
                    </div>
                    <p className="text-[13px] text-fg-2">{r.templateName ?? 'Report template'}</p>
                    <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-fg-2">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="size-3.5" aria-hidden />
                        {humaniseRule(r.scheduleRule)}
                      </span>
                      {r.nextRunAt && <span>Next {formatRelative(r.nextRunAt)}</span>}
                      {r.lastRun && <span>Last run {formatRelative(r.lastRun.createdAt)}</span>}
                    </p>
                  </Link>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
