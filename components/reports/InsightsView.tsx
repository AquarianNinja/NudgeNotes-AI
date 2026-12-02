'use client';

/**
 * Insights tab (CS-10): checklist scorecards (APP01-F039.2 / APP06-F002) and the infographic (APP13-F002).
 * Honest states: AI not configured, Local Only, no transcript yet; jobs show real progress / approval / failure.
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardCheck, FileText, ShieldCheck } from 'lucide-react';
import { Banner, Card, CardHeader, EmptyState, Skeleton } from '@/components/ui';
import { AiJobBanner, AiNotConfiguredBanner, LocalOnlyBanner } from '@/components/notes/AiStatus';
import { api, ApiClientError } from '@/lib/api';
import { ScorecardCard } from './ScorecardCard';
import { ScorecardRunner } from './ScorecardRunner';
import { InfographicPanel } from './InfographicPanel';
import type { InsightsViewDTO } from './types';
import type { AiJobDTO } from '@/components/notes/types';

const ACTIVE = new Set(['pending', 'running']);

/** Show a job banner only when it is newer than the latest result (old failures are not shown forever). */
function relevant(jobs: AiJobDTO[], kind: string, latestResultAt: number | null) {
  const j = jobs.find((x) => x.kind === kind);
  if (!j) return null;
  if (ACTIVE.has(j.status) || j.status === 'waiting' || j.status === 'paused') return j;
  if (j.status === 'failed' && (latestResultAt === null || j.updatedAt > latestResultAt)) return j;
  return null;
}

export function InsightsView({ meetingId }: { meetingId: string }) {
  const q = useQuery({
    queryKey: ['meeting', meetingId, 'insights'],
    queryFn: () => api<InsightsViewDTO>(`/api/meetings/${meetingId}/insights`),
    refetchInterval: (query) => (query.state.data?.jobs.some((j) => ACTIVE.has(j.status)) ? 2500 : false),
  });

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-40 w-full rounded-[20px]" />
        <Skeleton className="h-64 w-full rounded-[20px]" />
      </div>
    );
  }
  if (q.isError || !q.data) {
    return (
      <Banner tone="danger" title="Could not load insights">
        {q.error instanceof ApiClientError ? q.error.message : 'Please reload the page.'}
      </Banner>
    );
  }

  const d = q.data;
  const blocked = !d.ai.available || d.meeting.localOnly || !d.meeting.hasTranscript;
  const latestScorecardAt = d.scorecards.length ? Math.max(...d.scorecards.map((s) => s.createdAt)) : null;
  const scorecardJob = relevant(d.jobs, 'scorecard.generate', latestScorecardAt);
  const infographicJob = relevant(d.jobs, 'infographic.generate', d.infographic?.createdAt ?? null);
  const refetch = () => void q.refetch();

  return (
    <div className="flex flex-col gap-6">
      {d.meeting.localOnly ? <LocalOnlyBanner /> : <AiNotConfiguredBanner ai={d.ai} />}
      {!d.meeting.hasTranscript && !d.meeting.localOnly && (
        <Banner tone="info" title="No transcript yet">
          Insights are built from the transcript once it is ready.
        </Banner>
      )}

      <section aria-labelledby="scorecards-heading" className="flex flex-col gap-4">
        <Card>
          <CardHeader
            title={<span id="scorecards-heading">Checklist scorecards</span>}
            subtitle="Did this meeting cover what it should? Each item is checked against the transcript."
          />
          <div className="flex flex-col gap-4 px-5 pb-5 pt-4">
            <p className="flex items-start gap-2 rounded-2xl bg-mint px-3.5 py-2.5 text-[13px] font-medium text-fg">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              Grades meeting coverage only — never people.
            </p>
            <ScorecardRunner meetingId={meetingId} templates={d.scorecardTemplates} disabled={blocked} busy={!!scorecardJob && ACTIVE.has(scorecardJob.status)} />
            <AiJobBanner job={scorecardJob} label="Checklist scorecard" onChanged={refetch} />
          </div>
        </Card>
        {d.scorecards.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="size-5" aria-hidden />}
            title="No scorecards yet"
            description="Choose a checklist above to see how many of its items this meeting covered, with links to the moments in the transcript."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {d.scorecards.map((s) => (
              <ScorecardCard key={s.artifactId} meetingId={meetingId} artifactId={s.artifactId} createdAt={s.createdAt} content={s.content} speakers={d.speakers} />
            ))}
          </div>
        )}
      </section>

      <section aria-label="Infographic" className="flex flex-col gap-3">
        <AiJobBanner job={infographicJob} label="Infographic" onChanged={refetch} />
        <InfographicPanel meetingId={meetingId} infographic={d.infographic} speakers={d.speakers} sharedSpeakers={d.sharedSpeakers} disabled={blocked} busy={!!infographicJob && ACTIVE.has(infographicJob.status)} />
      </section>

      <p className="flex items-center gap-1.5 text-[12px] text-fg-3">
        <FileText className="size-3.5" aria-hidden /> Insights are private to you until you share the meeting. They complement your MindNote and notes.
      </p>
    </div>
  );
}
