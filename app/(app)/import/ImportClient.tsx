'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, FileAudio, FileVideo, Info, Pause, Play, Upload, X } from 'lucide-react';
import { post, ApiClientError } from '@/lib/api';
import { Banner, Button, ButtonLink, Card, Field, IconButton, InsetGroup, InsetRow, Input, Pill, Progress, Select, Skeleton, StatusBadge, Switch, useToast } from '@/components/ui';
import { formatBytes, formatDuration } from '@/lib/format';
import { cn } from '@/lib/cn';
import { IMPORT_ACCEPT, IMPORT_FORMATS, IMPORT_LIMITS, maxFileBytes } from '@/server/services/cs06-media/config';
import { probeFile, titleFromFilename, type ProbedFile } from '@/client/media/probe';
import { ChunkedUpload, UploadFailure, resumableUpload, type UploadProgress, type UploadTarget } from '@/client/media/upload';
import { engineOptionLabel, usableDefault, useEngines, type EngineWithStatus } from './useEngines';
import { RecentImports, useImports } from './RecentImports';

/**
 * Import audio and video (APP01-F014), batch transcription (APP01-F015) and intelligent large media
 * import (APP02-F033): Smart Import Preview → chunked resumable upload → one meeting per file.
 */
interface Item {
  key: string;
  probe: ProbedFile | null;
  file: File;
  title: string;
  titleEdited: boolean;
  engine: string | null;
  split: boolean;
  target?: UploadTarget;
  progress?: UploadProgress;
  meetingId?: string;
  error?: string;
  resumed?: boolean;
}

interface EstimateFile {
  filename: string;
  format: string | null;
  kind: 'audio' | 'video' | null;
  problems: string[];
  estimate: { summary: string; configured: boolean; hint: string | null; withinBudget: boolean; reasons: string[]; local: boolean } | null;
}

interface EstimateResponse {
  limits: { perFileBytes: number; perBatchBytes: number; advanced: boolean };
  batch: { totalBytes: number; overBatchLimit: boolean; durationKnownFor: number; estimate: { summary: string } | null };
  files: EstimateFile[];
}

const UPLOAD_LABEL: Record<UploadProgress['phase'], string> = {
  queued: 'Waiting to upload',
  checking: 'Checking what has already arrived',
  uploading: 'Uploading',
  waiting_for_connection: 'Waiting for connection',
  paused: 'Paused',
  completing: 'Finishing upload',
  done: 'Uploaded — processing',
  failed: 'Upload stopped',
  cancelled: 'Cancelled',
};

const FORMAT_LIST = (kind: 'audio' | 'video') =>
  IMPORT_FORMATS.filter((f) => f.kind === kind)
    .map((f) => f.label)
    .filter((l, i, a) => a.indexOf(l) === i)
    .join(', ');

export function ImportClient() {
  const engines = useEngines();
  const imports = useImports();
  const qc = useQueryClient();
  const toast = useToast();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [items, setItems] = React.useState<Item[]>([]);
  const [batchEngineChoice, setBatchEngine] = React.useState<string | null>(null);
  const [languageChoice, setLanguage] = React.useState<string | null>(null);
  const [advanced, setAdvanced] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [starting, setStarting] = React.useState(false);
  const uploaders = React.useRef(new Map<string, ChunkedUpload>());
  const queue = React.useRef<string[]>([]);
  const running = React.useRef<string | null>(null);
  const limitsId = React.useId();

  // Defaults come from the user's settings until they choose (APP01-F002 per-meeting choice).
  const batchEngine = batchEngineChoice ?? usableDefault(engines.data);
  const language = languageChoice ?? engines.data?.defaults.language ?? 'en';

  const engineById = React.useMemo(() => new Map((engines.data?.engines ?? []).map((e) => [e.id, e])), [engines.data]);
  const update = React.useCallback((key: string, patch: Partial<Item>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...patch } : x))), []);

  // ── Adding files (probe locally; nothing is uploaded yet) ──
  async function addFiles(list: FileList | File[]) {
    const have = new Set(items.map((x) => x.key));
    const fresh: Item[] = [];
    for (const f of [...list]) {
      const key = `${f.name}|${f.size}|${f.lastModified}`;
      if (have.has(key)) continue;
      have.add(key);
      fresh.push({ key, file: f, probe: null, title: titleFromFilename(f.name), titleEdited: false, engine: null, split: false });
    }
    if (!fresh.length) return;
    setItems((xs) => [...xs, ...fresh.filter((f) => !xs.some((x) => x.key === f.key))]);
    for (const it of fresh) {
      const [probe, saved] = await Promise.all([probeFile(it.file), resumableUpload(it.file)]);
      update(it.key, { probe, ...(saved ? { target: saved, resumed: true } : {}) });
    }
  }

  // ── Estimate (APP07-F022): per engine group, before anything is uploaded ──
  const pendingItems = items.filter((i) => !i.target || i.resumed);
  const effectiveEngine = (i: Item) => i.engine ?? batchEngine;
  const groups = React.useMemo(() => {
    const g = new Map<string, Item[]>();
    for (const i of items) {
      const e = i.engine ?? batchEngine;
      if (!e || !i.probe) continue;
      g.set(e, [...(g.get(e) ?? []), i]);
    }
    return [...g.entries()];
  }, [items, batchEngine]);
  const estimateKey = groups.map(([e, xs]) => `${e}:${xs.map((x) => `${x.key}:${x.probe?.durationMs ?? 'u'}`).join(',')}`).join('|');
  const estimate = useQuery({
    queryKey: ['import-estimate', advanced, estimateKey],
    enabled: groups.length > 0,
    queryFn: async () => {
      const out = new Map<string, EstimateFile>();
      const totals: { engine: string; summary: string | null }[] = [];
      await Promise.all(
        groups.map(async ([engine, xs]) => {
          const r = await post<EstimateResponse>('/api/import/estimate', {
            engine,
            advanced,
            files: xs.map((x) => ({ filename: x.file.name, bytes: x.file.size, durationMs: x.probe?.durationMs ?? null })),
          });
          r.files.forEach((f, idx) => out.set(xs[idx].key, f));
          totals.push({ engine, summary: r.batch.estimate?.summary ?? null });
        }),
      );
      return { files: out, totals };
    },
  });

  const totalBytes = items.reduce((a, i) => a + i.file.size, 0);
  const perFile = maxFileBytes(advanced);
  const overBatch = totalBytes > IMPORT_LIMITS.perBatchBytes;
  const fileProblems = (i: Item) => {
    const p: string[] = [];
    if (i.probe && !i.probe.format) p.push('This file type is not supported.');
    if (i.file.size > perFile) p.push(advanced ? `Larger than ${formatBytes(perFile)} (Advanced mode limit).` : `Larger than ${formatBytes(perFile)} — turn on Advanced mode for files up to ${formatBytes(IMPORT_LIMITS.perFileAdvancedBytes)}.`);
    if (i.file.size === 0) p.push('The file is empty.');
    const eid = effectiveEngine(i);
    const e = eid ? engineById.get(eid) : undefined;
    if (e && !e.status.configured) p.push(`${e.name} is not configured.`);
    return p;
  };
  const ready = pendingItems.filter((i) => !i.progress || ['failed', 'cancelled'].includes(i.progress.phase));
  const blocked = overBatch || !batchEngine || ready.some((i) => !i.probe || fileProblems(i).length > 0);

  // ── Upload queue: one file at a time (two chunks in flight); pausing a file lets the next one go ──
  const pump = React.useCallback(async () => {
    if (running.current) return;
    while (queue.current.length) {
      const key = queue.current.shift()!;
      const up = uploaders.current.get(key);
      if (!up) continue;
      running.current = key;
      try {
        const res = await up.start();
        update(key, { meetingId: res.meetingId, error: undefined });
        qc.invalidateQueries({ queryKey: ['imports'] });
      } catch (err) {
        if (!(err instanceof UploadFailure && (err.code === 'paused' || err.code === 'cancelled'))) {
          update(key, { error: err instanceof Error ? err.message : 'The upload stopped.' });
        }
      } finally {
        running.current = null;
      }
    }
  }, [qc, update]);

  const enqueueUpload = React.useCallback(
    (item: Item, target: UploadTarget) => {
      let up = uploaders.current.get(item.key);
      if (!up || up.target.uploadId !== target.uploadId) {
        up = new ChunkedUpload(item.file, target, { onProgress: (p) => update(item.key, { progress: p }) });
        uploaders.current.set(item.key, up);
      }
      if (!queue.current.includes(item.key) && running.current !== item.key) queue.current.push(item.key);
      update(item.key, { target, error: undefined, progress: { phase: 'queued', sentBytes: item.progress?.sentBytes ?? 0, totalBytes: item.file.size } });
      void pump();
    },
    [pump, update],
  );

  async function startImport() {
    if (blocked || !ready.length) return;
    setStarting(true);
    try {
      const resumed = ready.filter((i) => i.target);
      const fresh = ready.filter((i) => !i.target);
      if (fresh.length) {
        const res = await post<{ batchId: string | null; imports: (UploadTarget & { filename: string })[] }>('/api/import', {
          files: fresh.map((i) => ({
            filename: i.file.name,
            mime: i.file.type || null,
            bytes: i.file.size,
            engine: effectiveEngine(i),
            language,
            title: i.titleEdited ? i.title.trim() || null : null,
            advanced,
            splitChannels: advanced && i.split,
            preview: { durationMs: i.probe?.durationMs ?? null, lastModified: i.probe?.lastModified ?? null, hasVideo: i.probe?.hasVideo ?? null },
          })),
        });
        res.imports.forEach((t, idx) => enqueueUpload(fresh[idx], { importId: t.importId, uploadId: t.uploadId, chunkSize: t.chunkSize, chunkCount: t.chunkCount }));
      }
      for (const i of resumed) enqueueUpload(i, i.target!);
      qc.invalidateQueries({ queryKey: ['imports'] });
      toast(ready.length === 1 ? 'Upload started' : `Uploading ${ready.length} files`);
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'The import could not start', 'danger');
    } finally {
      setStarting(false);
    }
  }

  function pause(i: Item) {
    uploaders.current.get(i.key)?.pause();
    queue.current = queue.current.filter((k) => k !== i.key);
  }
  function resume(i: Item) {
    if (i.target) enqueueUpload(i, i.target);
  }
  function cancel(i: Item) {
    uploaders.current.get(i.key)?.cancel();
    queue.current = queue.current.filter((k) => k !== i.key);
    // Discard the unfinished upload on the server too (temp file removed, import marked cancelled).
    if (i.target) void post(`/api/import/${i.target.importId}`, { action: 'cancel' }).catch(() => undefined);
  }
  function remove(i: Item) {
    if (uploaders.current.get(i.key)?.isRunning) return;
    uploaders.current.delete(i.key);
    setItems((xs) => xs.filter((x) => x.key !== i.key));
  }

  const activeImportIds = new Set(items.filter((i) => i.target && i.progress && !['done', 'cancelled', 'failed'].includes(i.progress.phase)).map((i) => i.target!.importId));
  const serverState = new Map((imports.data?.imports ?? []).map((x) => [x.id, x]));
  const languages = engines.data?.languages ?? [{ code: 'en', label: 'English' }];

  return (
    <div className="flex flex-col gap-6">
      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length) void addFiles(e.dataTransfer.files);
        }}
        className={cn(
          'flex flex-col items-center justify-center gap-3 rounded-[20px] border-2 border-dashed px-6 py-10 text-center transition-colors',
          dragging ? 'border-accent bg-accent-soft' : 'border-divider-strong bg-surface',
        )}
      >
        <div className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-fg-2">
          <Upload className="size-5" aria-hidden />
        </div>
        <div>
          <p className="text-[15px] font-semibold text-fg">Drop audio or video files here</p>
          <p className="mt-1 max-w-xl text-[13px] text-fg-2" id={limitsId}>
            Audio: {FORMAT_LIST('audio')}. Video: {FORMAT_LIST('video')}. Up to {formatBytes(IMPORT_LIMITS.perFileBytes)} per file ({formatBytes(IMPORT_LIMITS.perFileAdvancedBytes)} in Advanced mode) and{' '}
            {formatBytes(IMPORT_LIMITS.perBatchBytes)} per batch. No length limit.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={IMPORT_ACCEPT}
          className="sr-only"
          aria-describedby={limitsId}
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            if (e.target.files?.length) void addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <Button variant="primary" size="lg" icon={<Upload className="size-4" />} onClick={() => inputRef.current?.click()} aria-describedby={limitsId}>
          Choose files
        </Button>
      </div>

      {items.length > 0 && (
        <>
          <InsetGroup title="Batch settings" footer="Every file becomes its own meeting. Long recordings are split into sections at natural pauses only behind the scenes, then joined into one transcript with continuous timestamps.">
            <InsetRow
              htmlFor="batch-engine"
              label="Transcription engine"
              description="On this device: audio never leaves your computer. Cloud: faster and can label speakers; uses credits or your own key."
              control={
                engines.isLoading ? (
                  <Skeleton className="h-10 w-56" />
                ) : (
                  <EngineSelect id="batch-engine" engines={engines.data?.engines ?? []} value={batchEngine ?? ''} onChange={setBatchEngine} />
                )
              }
            />
            <InsetRow
              htmlFor="batch-language"
              label="Language"
              description="English in this release; the language is stored with each meeting."
              control={
                <Select id="batch-language" className="h-10 w-auto min-w-36" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  {languages.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </Select>
              }
            />
            <InsetRow
              htmlFor="advanced-mode"
              label="Advanced mode"
              description={`Allows files up to ${formatBytes(IMPORT_LIMITS.perFileAdvancedBytes)} and lets you split stereo recordings into two channels. Large files take longer to upload and convert.`}
              control={<Switch id="advanced-mode" label="Advanced mode" checked={advanced} onChange={setAdvanced} />}
            />
          </InsetGroup>

          {engines.data && batchEngine && !engineById.get(batchEngine)?.status.configured && (
            <Banner tone="warning" title="This engine is not configured" action={<ButtonLink href="/settings/keys" size="sm">Add a key</ButtonLink>}>
              {engineById.get(batchEngine)?.status.hint}
            </Banner>
          )}

          <section aria-labelledby="preview-title" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 id="preview-title" className="text-[15px] font-semibold text-fg">
                Smart Import Preview
              </h2>
              <p className="text-[13px] text-fg-2">
                {items.length} {items.length === 1 ? 'file' : 'files'} · {formatBytes(totalBytes)}
                {estimate.data?.totals.map((t) => (t.summary ? ` · ${t.summary}` : '')).join('')}
              </p>
            </div>
            {overBatch && (
              <Banner tone="danger" title="This batch is too large">
                The files add up to {formatBytes(totalBytes)}; the batch limit is {formatBytes(IMPORT_LIMITS.perBatchBytes)}. Import them in smaller batches.
              </Banner>
            )}
            <ul className="flex flex-col gap-3">
              {items.map((i) => (
                <li key={i.key}>
                  <PreviewCard
                    item={i}
                    engines={engines.data?.engines ?? []}
                    batchEngine={batchEngine}
                    advanced={advanced}
                    estimate={estimate.data?.files.get(i.key) ?? null}
                    estimateLoading={estimate.isFetching}
                    problems={fileProblems(i)}
                    serverState={i.target ? serverState.get(i.target.importId)?.state : undefined}
                    onChange={(p) => update(i.key, p)}
                    onPause={() => pause(i)}
                    onResume={() => resume(i)}
                    onCancel={() => cancel(i)}
                    onRemove={() => remove(i)}
                  />
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-end gap-3">
              {blocked && ready.length > 0 && <p className="text-[13px] text-fg-2">Fix the issues above to continue.</p>}
              <Button variant="ghost" onClick={() => inputRef.current?.click()}>
                Add more files
              </Button>
              <Button variant="primary" size="lg" disabled={blocked || !ready.length} loading={starting} onClick={() => void startImport()}>
                {ready.length > 1 ? `Import ${ready.length} files` : 'Import file'}
              </Button>
            </div>
          </section>
        </>
      )}

      <RecentImports activeImportIds={activeImportIds} />

      <Card className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[14px] font-medium text-fg">Bring meetings from Otter or Granola</p>
          <p className="text-[13px] text-fg-2">Import exported transcripts and notes with Migration Studio. Duplicates are skipped automatically.</p>
        </div>
        <ButtonLink href="/import/migrate" icon={<ArrowRight className="size-4" />}>
          Open Migration Studio
        </ButtonLink>
      </Card>
    </div>
  );
}

function EngineSelect({ id, engines, value, onChange, includeBatch, batchLabel }: { id: string; engines: EngineWithStatus[]; value: string; onChange: (v: string) => void; includeBatch?: boolean; batchLabel?: string }) {
  const device = engines.filter((e) => e.privacy === 'on_device');
  const cloud = engines.filter((e) => e.privacy === 'cloud');
  return (
    <Select id={id} className="h-10 w-auto min-w-56 max-w-full" value={value} onChange={(e) => onChange(e.target.value)}>
      {includeBatch && <option value="">{batchLabel ?? 'Same as batch'}</option>}
      <optgroup label="On this device">
        {device.map((e) => (
          <option key={e.id} value={e.id}>
            {engineOptionLabel(e)}
          </option>
        ))}
      </optgroup>
      <optgroup label="Cloud">
        {cloud.map((e) => (
          <option key={e.id} value={e.id} disabled={!e.status.configured}>
            {engineOptionLabel(e)}
          </option>
        ))}
      </optgroup>
    </Select>
  );
}

function PreviewCard({
  item,
  engines,
  batchEngine,
  advanced,
  estimate,
  estimateLoading,
  problems,
  serverState,
  onChange,
  onPause,
  onResume,
  onCancel,
  onRemove,
}: {
  item: Item;
  engines: EngineWithStatus[];
  batchEngine: string | null;
  advanced: boolean;
  estimate: EstimateFile | null;
  estimateLoading: boolean;
  problems: string[];
  serverState?: string;
  onChange: (p: Partial<Item>) => void;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  onRemove: () => void;
}) {
  const base = `file-${item.key.replace(/[^a-z0-9]/gi, '').slice(0, 40)}`;
  const p = item.progress;
  const phase = p?.phase;
  const locked = !!phase && !['failed', 'cancelled'].includes(phase);
  const Icon = item.probe?.hasVideo ? FileVideo : FileAudio;
  const pct = p && p.totalBytes ? p.sentBytes / p.totalBytes : null;
  const batchName = engines.find((e) => e.id === batchEngine)?.name;
  const allProblems = [...new Set([...problems, ...(estimate?.problems ?? [])])];
  const uploadState =
    phase === 'done' ? (serverState ?? 'extracting') : phase === 'paused' ? 'paused' : phase === 'failed' ? 'failed' : phase && phase !== 'cancelled' ? 'uploading' : 'preview';

  return (
    <Card className="flex flex-col gap-4 px-4 py-4 sm:px-5">
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 size-5 shrink-0 text-fg-3" aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-medium text-fg" title={item.file.name}>
            {item.file.name}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-fg-2">
            {item.probe?.format ? <Pill>{item.probe.format.label}</Pill> : item.probe ? <Pill tone="danger">Unsupported</Pill> : <Skeleton className="h-5 w-12 rounded-full" />}
            <span>{formatBytes(item.file.size)}</span>
            <span aria-hidden>·</span>
            {item.probe ? <span>{item.probe.durationMs ? formatDuration(item.probe.durationMs) : 'Duration unknown until processed'}</span> : <span>Reading file details…</span>}
            {item.resumed && !phase && <Pill tone="info">Can resume earlier upload</Pill>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StatusBadge machine="import" state={uploadState} />
          {!locked && (
            <IconButton label={`Remove ${item.file.name}`} size="sm" variant="plain" onClick={onRemove}>
              <X className="size-4" />
            </IconButton>
          )}
        </div>
      </div>

      {!locked && phase !== 'done' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Meeting title" htmlFor={`${base}-title`}>
            <Input id={`${base}-title`} value={item.title} maxLength={200} onChange={(e) => onChange({ title: e.target.value, titleEdited: true })} />
          </Field>
          <Field label="Engine for this file" htmlFor={`${base}-engine`}>
            <EngineSelect
              id={`${base}-engine`}
              engines={engines}
              value={item.engine ?? ''}
              onChange={(v) => onChange({ engine: v || null })}
              includeBatch
              batchLabel={batchName ? `Same as batch (${batchName})` : 'Same as batch'}
            />
          </Field>
          {advanced && (
            <div className="sm:col-span-2">
              <InsetRow
                className="rounded-2xl border border-divider px-3"
                htmlFor={`${base}-split`}
                label="Split stereo channels into two speakers"
                description="For call recordings where each side is on its own channel. Mono files are unaffected."
                control={<Switch id={`${base}-split`} label="Split stereo channels into two speakers" checked={item.split} onChange={(v) => onChange({ split: v })} />}
              />
            </div>
          )}
        </div>
      )}

      {!phase && (
        <p className="flex items-start gap-2 text-[13px] text-fg-2" aria-live="polite">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {estimateLoading && !estimate ? 'Estimating…' : estimate?.estimate ? estimate.estimate.summary : item.probe?.durationMs ? 'Estimate unavailable.' : 'The estimate appears after the file is processed, because its length is not known yet.'}
        </p>
      )}
      {estimate?.estimate && !estimate.estimate.withinBudget && !phase && (
        <Banner tone="warning" title="Above your budget">
          {estimate.estimate.reasons.join(' ')} Transcription will wait for your approval before it is charged.
        </Banner>
      )}
      {allProblems.length > 0 && !locked && (
        <Banner tone="danger" title="Can’t import this file yet">
          <ul className="list-disc pl-4">
            {allProblems.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Banner>
      )}

      {phase && (
        <div className="flex flex-col gap-2">
          <Progress value={phase === 'checking' || phase === 'completing' ? null : pct} label={`Upload of ${item.file.name}`} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] text-fg-2" aria-live="polite">
              {UPLOAD_LABEL[phase]}
              {phase === 'uploading' || phase === 'paused' ? ` · ${formatBytes(p!.sentBytes)} of ${formatBytes(p!.totalBytes)}` : ''}
              {p?.message && phase !== 'uploading' ? ` — ${p.message}` : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              {['uploading', 'checking', 'queued', 'waiting_for_connection'].includes(phase) && (
                <Button size="sm" icon={<Pause className="size-3.5" />} onClick={onPause}>
                  Pause
                </Button>
              )}
              {['paused', 'failed'].includes(phase) && (
                <Button size="sm" variant="primary" icon={<Play className="size-3.5" />} onClick={onResume}>
                  Resume
                </Button>
              )}
              {!['done', 'cancelled', 'completing'].includes(phase) && (
                <Button size="sm" variant="ghost" onClick={onCancel}>
                  Cancel upload
                </Button>
              )}
              {item.meetingId && (
                <Link href={`/meetings/${item.meetingId}`} className="inline-flex h-9 items-center gap-1.5 rounded-full px-2 text-[13px] font-medium text-accent-fg hover:underline">
                  Open meeting <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              )}
            </div>
          </div>
          {item.error && phase === 'failed' && (
            <p role="alert" className="text-[13px] text-danger-fg">
              {item.error}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
