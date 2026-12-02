'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import { api, ApiClientError, post } from '@/lib/api';
import { Banner, Button, Card, CardHeader, Progress, Select, StatusBadge, Switch, useToast } from '@/components/ui';
import { useSettings } from '@/components/app/useSettings';
import { cn } from '@/lib/cn';
import { HealthCard } from './HealthCard';
import { QualityReport } from './QualityReport';
import { ERROR_TEXT, FALLBACK_MODE_INFO, SAVED_MODES, type EnhancementMode, type MediaSummary } from './types';

/**
 * Audio Enhancement Studio (APP09-F001 Part A): health check, mode choice, enhanced versions that never
 * replace the original, Audio Quality Report, Focused Listening (playback only) and the smart
 * transcription-source choice. Processing runs on this server with ffmpeg and uses no credits.
 */
const newRequestId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

const SOURCE_OPTIONS: { value: 'auto' | 'original' | 'enhanced'; label: string; description: string }[] = [
  { value: 'auto', label: 'Automatic (recommended)', description: 'Keeps the original unless its health is poor and an enhanced version exists.' },
  { value: 'original', label: 'Original audio', description: 'Always transcribe the audio exactly as recorded.' },
  { value: 'enhanced', label: 'Enhanced audio', description: 'Transcribe the latest enhanced version where one exists.' },
];

export function EnhancementStudio({
  meetingId,
  data,
  focusedListening,
  onFocusedListeningChange,
}: {
  meetingId: string;
  data: MediaSummary;
  focusedListening: boolean;
  onFocusedListeningChange: (v: boolean) => void;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const { settings } = useSettings();
  const e = data.enhancement;
  const modeInfo = { ...FALLBACK_MODE_INFO, ...(e.modes ?? {}) };
  const defaultMode = (settings?.enhancementMode as EnhancementMode | undefined) ?? 'automatic';
  const [mode, setMode] = React.useState<EnhancementMode | null>(null);
  const chosenMode: EnhancementMode = mode ?? (SAVED_MODES.includes(defaultMode) ? defaultMode : 'automatic');
  const [channel, setChannel] = React.useState<string>('all');
  const ids = React.useId();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'media'] });

  const channelName = (id: string | null) => data.channels.find((c) => c.id === id)?.label ?? 'Meeting audio';
  const job = data.job && (data.job.kind === 'media.enhance' || data.job.kind === 'media.assess') ? data.job : null;
  const jobActive = !!job && ['pending', 'running'].includes(job.status);

  const assess = useMutation({
    mutationFn: () => post(`/api/media/meetings/${meetingId}/assess`),
    onSuccess: () => invalidate(),
    onError: (err) => toast(err instanceof ApiClientError ? err.message : 'Could not start the health check', 'danger'),
  });
  const enhance = useMutation({
    mutationFn: () => post(`/api/media/meetings/${meetingId}/enhance`, { mode: chosenMode, channelId: channel === 'all' ? null : channel, requestId: newRequestId() }),
    onSuccess: () => {
      toast('Creating an enhanced version — your original stays as it is');
      void invalidate();
    },
    onError: (err) => toast(err instanceof ApiClientError ? err.message : 'Could not start enhancement', 'danger'),
  });
  const source = useMutation({
    mutationFn: (value: 'auto' | 'original' | 'enhanced') => api(`/api/media/meetings/${meetingId}/source`, { method: 'PUT', json: { source: value } }),
    onSuccess: () => {
      toast('Transcription source saved');
      void invalidate();
    },
    onError: (err) => toast(err instanceof ApiClientError ? err.message : 'Could not save', 'danger'),
  });

  const hasEnhanced = data.channels.some((c) => c.assets.some((a) => a.role === 'enhanced')) || data.unassigned.some((a) => a.role === 'enhanced');
  const latestRunFor = (canonicalAssetId: string) => e.runs.filter((r) => r.sourceAssetId === canonicalAssetId).sort((a, b) => b.createdAt - a.createdAt)[0];

  return (
    <Card as="section" aria-labelledby={`${ids}-title`}>
      <CardHeader
        title={
          <span id={`${ids}-title`} className="flex items-center gap-2">
            <Wand2 className="size-4 text-fg-2" aria-hidden /> Audio Enhancement Studio
          </span>
        }
        subtitle="Cleans up noise and evens out voices in a separate copy. Runs on this server and uses no credits."
        actions={<StatusBadge machine="enhancement" state={e.state} />}
      />
      <div className="flex flex-col gap-6 px-5 pb-5 pt-4">
        {jobActive && job && (
          <div className="flex flex-col gap-1.5" aria-live="polite">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-fg">{job.stage ?? (job.kind === 'media.assess' ? 'Checking audio health' : 'Enhancing audio')}</span>
              {job.progress != null && <span className="tabular-nums text-fg-2">{Math.round(job.progress * 100)}%</span>}
            </div>
            <Progress value={job.status === 'pending' ? null : job.progress} label={job.kind === 'media.assess' ? 'Audio health check progress' : 'Enhancement progress'} />
          </div>
        )}
        {job && job.status === 'failed' && (
          <Banner tone="danger" title="That didn't work">
            {job.hint ?? 'The audio could not be processed.'} Your original audio is unchanged.
          </Banner>
        )}

        {/* Health */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold text-fg">Audio health</h3>
            {e.assessments.some((a) => a.assessment) && (
              <Button size="sm" variant="ghost" icon={<RefreshCw className="size-3.5" aria-hidden />} onClick={() => assess.mutate()} loading={assess.isPending} disabled={jobActive}>
                Check again
              </Button>
            )}
          </div>
          {e.assessments.length === 0 ? (
            <p className="text-[13px] text-fg-2">The health check becomes available once the audio has been converted.</p>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {e.assessments.map((a) => (
                <HealthCard key={a.assetId} channelLabel={channelName(a.channelId)} assessment={a.assessment} onAssess={() => assess.mutate()} assessing={assess.isPending || (jobActive && job?.kind === 'media.assess')} canAssess={!jobActive} />
              ))}
            </div>
          )}
        </div>

        {/* Modes */}
        <fieldset className="flex flex-col gap-3" disabled={jobActive || e.assessments.length === 0}>
          <legend className="mb-1 text-[14px] font-semibold text-fg">Create an enhanced version</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {SAVED_MODES.map((m) => {
              const id = `${ids}-mode-${m}`;
              const checked = chosenMode === m;
              return (
                <label
                  key={m}
                  htmlFor={id}
                  className={cn(
                    'flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)]',
                    checked ? 'border-accent bg-accent-soft' : 'border-divider hover:bg-surface-2',
                  )}
                >
                  <input id={id} type="radio" name={`${ids}-mode`} value={m} checked={checked} onChange={() => setMode(m)} className="mt-1 size-4 shrink-0 accent-[var(--accent)]" />
                  <span>
                    <span className="block text-[13.5px] font-medium text-fg">
                      {modeInfo[m]?.name ?? m}
                      {m === 'automatic' && <span className="ml-1.5 text-[12px] font-normal text-fg-2">(default)</span>}
                    </span>
                    <span className="block text-[12.5px] text-fg-2">{modeInfo[m]?.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            {data.channels.length > 1 && (
              <div className="flex flex-col gap-1.5 sm:w-64">
                <label htmlFor={`${ids}-channel`} className="text-[13px] font-medium text-fg">
                  Channels
                </label>
                <Select id={`${ids}-channel`} value={channel} onChange={(ev) => setChannel(ev.target.value)}>
                  <option value="all">All channels</option>
                  {data.channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            <Button variant="primary" icon={<Sparkles className="size-4" aria-hidden />} onClick={() => enhance.mutate()} loading={enhance.isPending || (jobActive && job?.kind === 'media.enhance')}>
              Create enhanced version
            </Button>
          </div>
          <p className="text-[12.5px] text-fg-2">
            Treatments are conservative: no gating or silence removal, so quieter participants are never treated as noise. Accents and voices are preserved.
            {!e.rnnoiseAvailable && ' The speech-trained noise model (RNNoise) is not installed on this server, so Strong mode uses spectral noise reduction instead.'}
          </p>
        </fieldset>

        {/* Focused Listening */}
        <div className="flex items-start justify-between gap-4 rounded-xl border border-divider px-4 py-3">
          <div>
            <label htmlFor={`${ids}-focus`} className="block text-[14px] font-medium text-fg">
              {modeInfo.focused_listening?.name ?? 'Focused Listening'}
            </label>
            <p className="mt-0.5 text-[12.5px] text-fg-2">Playback only — makes voices clearer while you listen. Nothing is saved and no file is created.</p>
          </div>
          <Switch id={`${ids}-focus`} label="Focused Listening (playback only)" checked={focusedListening} onChange={onFocusedListeningChange} />
        </div>

        {/* Reports + failures */}
        {e.assessments.map((a) => {
          const run = latestRunFor(a.assetId);
          if (!run) return null;
          if (run.state === 'failed') {
            return (
              <Banner key={run.id} tone="danger" title={`Enhancement failed · ${channelName(a.channelId)}`}>
                {ERROR_TEXT[run.errorCode ?? ''] ?? 'The enhanced version could not be created.'} Your original audio is unchanged.
              </Banner>
            );
          }
          if (!run.report) return null;
          return <QualityReport key={run.id} report={run.report} createdAt={run.createdAt} channelLabel={data.channels.length > 1 ? channelName(a.channelId) : undefined} />;
        })}

        {/* Smart transcription-source choice */}
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-[14px] font-semibold text-fg">Audio used for transcription</legend>
          <p className="text-[12.5px] text-fg-2">Cleaner sound doesn&apos;t always mean a better transcript — Automatic keeps the original unless its health is poor.</p>
          <div className="flex flex-col gap-2">
            {SOURCE_OPTIONS.map((o) => {
              const id = `${ids}-src-${o.value}`;
              const disabled = o.value === 'enhanced' && !hasEnhanced;
              const checked = e.transcriptionSource === o.value;
              return (
                <label
                  key={o.value}
                  htmlFor={id}
                  className={cn(
                    'flex min-h-11 items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)]',
                    checked ? 'border-accent bg-accent-soft' : 'border-divider',
                    disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-surface-2',
                  )}
                >
                  <input
                    id={id}
                    type="radio"
                    name={`${ids}-src`}
                    value={o.value}
                    checked={checked}
                    disabled={disabled || source.isPending}
                    onChange={() => source.mutate(o.value)}
                    className="mt-1 size-4 shrink-0 accent-[var(--accent)]"
                  />
                  <span>
                    <span className="block text-[13.5px] font-medium text-fg">{o.label}</span>
                    <span className="block text-[12.5px] text-fg-2">{disabled ? 'Create an enhanced version first.' : o.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {e.sources.length > 0 && (
            <ul className="flex flex-col gap-1 text-[12.5px] text-fg-2" aria-live="polite">
              {e.sources.map((s) => (
                <li key={s.canonicalAssetId}>
                  {data.channels.length > 1 && <span className="font-medium text-fg">{channelName(s.channelId)}: </span>}
                  {s.reason}
                </li>
              ))}
            </ul>
          )}
          <div>
            <Link href={`/meetings/${meetingId}/transcript?retranscribe=1`} className="inline-flex min-h-11 items-center text-[13.5px] font-medium text-accent-fg underline-offset-4 hover:underline">
              Re-transcribe with this audio
            </Link>
          </div>
        </fieldset>
      </div>
    </Card>
  );
}
