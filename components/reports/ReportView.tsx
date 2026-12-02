'use client';

/**
 * One report (APP12-F001): run on demand after seeing the estimate (budget check per run), approve paused
 * scheduled runs, read the latest cited report ([M1] → the meeting), run history, export Markdown or
 * print to PDF, edit settings, delete. Private report — only the owner sees it.
 */
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CalendarClock, Download, Lock, Play, Printer, Settings2, Trash2 } from 'lucide-react';
import { Banner, Button, Card, CardHeader, ConfirmDialog, Dialog, EmptyState, Pill, Skeleton, useToast } from '@/components/ui';
import { AiJobBanner, AiNotConfiguredBanner, EstimateLine, useEstimate } from '@/components/notes/AiStatus';
import { NotesMarkdown } from '@/components/notes/NotesMarkdown';
import { useLive } from '@/client/live';
import { api, del, post, ApiClientError } from '@/lib/api';
import { formatDateTime, formatRelative } from '@/lib/format';
import { cn } from '@/lib/cn';
import { humaniseRule } from './schedule';
import { RUN_STATUS } from './ReportsList';
import { ReportBuilder } from './ReportBuilder';
import type { ReportMeetingRef, ReportViewDTO } from './types';

/** [M1] → [M1](/meetings/<id>) so citations open the cited meeting in-app (internal links need no confirm). */
export function linkCitations(md: string, meetings: ReportMeetingRef[]) {
  const map = new Map(meetings.map((m) => [m.ref, m.meetingId]));
  return md.replace(/\[(M\d{1,3})\](?!\()/g, (m0, ref: string) => (map.has(ref) ? `[${ref}](/meetings/${map.get(ref)})` : m0));
}

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #report-print, #report-print * { visibility: visible !important; }
  #report-print { position: absolute; inset: 0 auto auto 0; width: 100%; border: 0 !important; }
  .report-no-print { display: none !important; }
}`;

const actionBtn =
  'inline-flex h-11 items-center justify-center gap-2 rounded-full border border-divider bg-surface px-5 text-sm font-medium text-fg transition-colors hover:bg-surface-2';

export function ReportView({ reportId }: { reportId: string }) {
  const router = useRouter();
  const toast = useToast();
  const qc = useQueryClient();
  const [confirmRun, setConfirmRun] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const q = useQuery({
    queryKey: ['reports', reportId],
    queryFn: () => api<ReportViewDTO>(`/api/reports/${reportId}`),
    refetchInterval: (query) => {
      const d = query.state.data;
      return d && (d.job?.status === 'pending' || d.job?.status === 'running' || d.runs[0]?.status === 'running') ? 2500 : false;
    },
  });
  useLive('job.updated', (d) => {
    if (d.kind === 'report.run') void qc.invalidateQueries({ queryKey: ['reports'] });
  });
  const est = useEstimate(['report', reportId], confirmRun ? `/api/reports/${reportId}/estimate` : null);
  const blocked = est.data?.available === false || (est.data?.available === true && est.data.blocked);

  async function run() {
    setBusy(true);
    try {
      await post(`/api/reports/${reportId}/run`);
      toast('Generating the report…');
      setConfirmRun(false);
      void qc.invalidateQueries({ queryKey: ['reports'] });
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not start the report', 'danger');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await del(`/api/reports/${reportId}`);
      toast('Report deleted');
      void qc.invalidateQueries({ queryKey: ['reports'] });
      router.push('/reports');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not delete the report', 'danger');
      setBusy(false);
    }
  }

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-64 w-full rounded-[20px]" />
      </div>
    );
  }
  if (q.isError || !q.data) {
    return (
      <Banner tone="danger" title="Could not load this report">
        {q.error instanceof ApiClientError ? q.error.message : 'Please reload the page.'}
      </Banner>
    );
  }

  const { report, runs, latest, job, ai } = q.data;
  const running = job?.status === 'pending' || job?.status === 'running';
  const lastRun = runs[0];

  return (
    <div className="flex flex-col gap-6">
      <style>{PRINT_CSS}</style>
      <div className="report-no-print flex flex-col gap-3">
        <Link href="/reports" className="inline-flex w-fit items-center gap-1.5 text-[13px] text-fg-2 hover:text-fg">
          <ArrowLeft className="size-4" aria-hidden /> Reports
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="font-serif text-[26px] font-semibold leading-tight tracking-tight text-fg sm:text-[30px]">{report.name}</h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-fg-2">
              <span>{report.templateName ?? 'Report template'}</span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="size-3.5" aria-hidden />
                {humaniseRule(report.scheduleRule)}
                {report.nextRunAt ? ` · next ${formatRelative(report.nextRunAt)}` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="size-3.5" aria-hidden /> Private
              </span>
              {report.deliverEmail && <Pill>Also emailed to you</Pill>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" icon={<Play className="size-4" aria-hidden />} onClick={() => setConfirmRun(true)} disabled={!ai.available || running} loading={running}>
              {running ? 'Generating…' : latest ? 'Run again' : 'Run now'}
            </Button>
            <Button variant="secondary" icon={<Settings2 className="size-4" aria-hidden />} onClick={() => setEditing(true)}>
              Settings
            </Button>
            <Button variant="ghost" icon={<Trash2 className="size-4" aria-hidden />} onClick={() => setDeleting(true)} aria-label="Delete report">
              Delete
            </Button>
          </div>
        </div>
        <p className="text-[12.5px] text-fg-2">Private report — only you can see it. Reports never rank or score people.</p>
        <AiNotConfiguredBanner ai={ai} />
        <AiJobBanner job={job} label="Report" onChanged={() => void q.refetch()} />
        {!running && lastRun?.status === 'skipped' && (
          <Banner tone="info" title="Last run was skipped">
            {lastRun.errorHint ?? 'No matching meetings had AI notes.'}
          </Banner>
        )}
      </div>

      {!latest ? (
        <EmptyState
          title="Not generated yet"
          description="Run the report to combine the AI notes of the matching meetings into one cited summary. You’ll see a cost estimate first."
          action={
            <Button variant="primary" icon={<Play className="size-4" aria-hidden />} onClick={() => setConfirmRun(true)} disabled={!ai.available || running}>
              Run now
            </Button>
          }
        />
      ) : (
        <Card as="article" id="report-print" aria-labelledby="report-title">
          <div className="flex flex-col gap-2 border-b border-divider px-5 py-5 sm:px-7">
            <h2 id="report-title" className="font-serif text-[24px] font-semibold leading-tight text-fg">
              {latest.content.title}
            </h2>
            <p className="text-[12.5px] text-fg-2">
              Generated {formatDateTime(latest.createdAt)} · {latest.content.meetings.length} meeting{latest.content.meetings.length === 1 ? '' : 's'} · template {latest.content.templateName}
            </p>
            <div className="report-no-print mt-2 flex flex-wrap gap-2">
              <a className={actionBtn} href={`/api/reports/${reportId}/export?versionId=${encodeURIComponent(latest.versionId)}`} download>
                <Download className="size-4" aria-hidden /> Export Markdown
              </a>
              <Button variant="secondary" icon={<Printer className="size-4" aria-hidden />} onClick={() => window.print()}>
                Print / save as PDF
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-6 px-5 py-6 sm:px-7">
            {latest.content.overview && <NotesMarkdown markdown={linkCitations(latest.content.overview, latest.content.meetings)} />}
            {latest.content.sections.map((s) => (
              <section key={s.key} aria-labelledby={`rs-${s.key}`}>
                <h3 id={`rs-${s.key}`} className="mb-1 text-[17px] font-semibold text-fg">
                  {s.title}
                </h3>
                <NotesMarkdown markdown={linkCitations(s.markdown, latest.content.meetings)} />
              </section>
            ))}
            <section aria-labelledby="rs-sources" className="rounded-2xl bg-surface-2 px-4 py-4">
              <h3 id="rs-sources" className="label-caps mb-2">
                Sources
              </h3>
              <ul className="flex flex-col gap-1.5 text-[14px]">
                {latest.content.meetings.map((m) => (
                  <li key={m.ref} className="flex flex-wrap items-baseline gap-2">
                    <span className="font-semibold tabular text-fg">[{m.ref}]</span>
                    <Link href={`/meetings/${m.meetingId}`} className="text-accent-fg underline underline-offset-2">
                      {m.title}
                    </Link>
                    {m.startedAt && <span className="text-[12.5px] text-fg-3">{formatDateTime(m.startedAt, { dateStyle: 'medium' })}</span>}
                  </li>
                ))}
              </ul>
              {latest.content.skipped.length > 0 && (
                <p className="mt-3 text-[12.5px] text-fg-2">
                  Not included: {latest.content.skipped.map((s) => `${s.title} (${s.reason.toLowerCase()})`).join(', ')}.
                </p>
              )}
            </section>
          </div>
        </Card>
      )}

      <Card className="report-no-print">
        <CardHeader title="Run history" subtitle="Every run is saved as a version. Scheduled runs pause for your approval when over budget." />
        <div className="px-5 pb-5 pt-3">
          {!runs.length ? (
            <p className="text-[13.5px] text-fg-2">No runs yet.</p>
          ) : (
            <ul className="divide-y divide-divider">
              {runs.map((r) => {
                const s = RUN_STATUS[r.status];
                return (
                  <li key={r.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[14px] text-fg">
                        <Pill tone={s.tone}>{s.label}</Pill>
                        <span>{formatDateTime(r.createdAt)}</span>
                        <span className="text-[12.5px] text-fg-2">
                          {r.trigger === 'schedule' ? 'Scheduled' : 'Manual'} · {r.meetingCount} meeting{r.meetingCount === 1 ? '' : 's'}
                        </span>
                      </div>
                      {r.errorHint && r.status !== 'completed' && <p className={cn('mt-1 text-[12.5px]', r.status === 'failed' ? 'text-danger-fg' : 'text-fg-2')}>{r.errorHint}</p>}
                    </div>
                    {r.versionId && (
                      <a className="text-[13px] font-medium text-accent-fg underline underline-offset-2" href={`/api/reports/${reportId}/export?versionId=${encodeURIComponent(r.versionId)}`} download>
                        Download this version
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>

      <Dialog
        open={confirmRun}
        onClose={() => setConfirmRun(false)}
        size="sm"
        title="Run this report now?"
        description="Combines the AI notes of the matching meetings into one cited report. A new version is saved."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmRun(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={run} loading={busy} disabled={blocked || est.isLoading}>
              Run report
            </Button>
          </>
        }
      >
        <EstimateLine estimate={est.data} loading={est.isLoading} />
      </Dialog>

      <Dialog open={editing} onClose={() => setEditing(false)} size="xl" title="Report settings" description="Changes apply to future runs; earlier versions are kept.">
        {editing && (
          <ReportBuilder
            initial={report}
            onCancel={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              void qc.invalidateQueries({ queryKey: ['reports'] });
            }}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        onConfirm={remove}
        tone="danger"
        loading={busy}
        title="Delete this report?"
        description="Its schedule stops. Meetings and their notes are not affected."
        confirmLabel="Delete report"
      />
    </div>
  );
}
