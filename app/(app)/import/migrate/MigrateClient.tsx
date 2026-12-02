'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, FileText, FolderInput, Lock, Sparkles, X } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { useLive } from '@/client/live';
import { Banner, Button, ButtonLink, Card, CardHeader, Field, IconButton, Input, Pill, Progress, Select, Switch, useToast } from '@/components/ui';
import { formatBytes, formatDateTime, formatDuration } from '@/lib/format';
import { MIGRATION_ACCEPT, MIGRATION_MAX_FILE_BYTES, MIGRATION_MAX_FILES } from '@/server/services/cs06-media/config';

/**
 * Migration Studio (APP07-F051): Otter (TXT, DOCX, SRT) and Granola (Markdown, TXT) exports first.
 * Preview → bulk import with progress → resumable and duplicate-safe. Imported meetings are labelled
 * "Migrated", private by default, and no AI runs automatically.
 */
interface Suggestion {
  project?: string;
  client?: string;
  reason: string;
}

interface BatchItem {
  id: string;
  filename: string;
  sourceApp: 'otter' | 'granola';
  format: string;
  title: string;
  date: number | null;
  durationMs: number | null;
  segmentCount: number;
  speakerCount: number;
  hasNotes: boolean;
  warnings: string[];
  selected: boolean;
  status: 'ready' | 'duplicate' | 'imported' | 'failed' | 'skipped';
  meetingId: string | null;
  error: string | null;
  project: string | null;
  client: string | null;
  suggestion: Suggestion | null;
}

interface BatchView {
  id: string;
  status: 'previewed' | 'importing' | 'completed' | 'partial';
  jobId: string | null;
  total: number;
  counts: Record<BatchItem['status'], number>;
  items: BatchItem[];
}

interface BatchResponse {
  batch: BatchView;
  job: { id: string; status: string; progress: number | null; stage: string | null; hint: string | null } | null;
}

interface Group {
  accept: boolean;
  project: string;
  client: string;
}

const STATUS_PILL: Record<BatchItem['status'], { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger' }> = {
  ready: { label: 'Ready', tone: 'info' },
  duplicate: { label: 'Already imported', tone: 'neutral' },
  imported: { label: 'Imported', tone: 'success' },
  failed: { label: 'Can’t import', tone: 'danger' },
  skipped: { label: 'Skipped', tone: 'neutral' },
};

async function toBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let bin = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) bin += String.fromCharCode(...bytes.subarray(i, i + step));
  return btoa(bin);
}

const newRequestId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

export function MigrateClient() {
  const toast = useToast();
  const qc = useQueryClient();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [files, setFiles] = React.useState<File[]>([]);
  const [hint, setHint] = React.useState<'' | 'otter' | 'granola'>('');
  const [batchId, setBatchId] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [groups, setGroups] = React.useState<Record<string, Group>>({});
  const [fileError, setFileError] = React.useState<string | null>(null);

  const batchQ = useQuery({
    queryKey: ['migration', batchId],
    enabled: !!batchId,
    queryFn: () => api<BatchResponse>(`/api/import/migrate/${batchId}`),
    refetchInterval: (q) => (q.state.data?.job && ['pending', 'running'].includes(q.state.data.job.status) ? 1500 : false),
  });
  useLive('job.updated', (d) => {
    if (batchId && d.jobId && d.jobId === batchQ.data?.batch.jobId) qc.invalidateQueries({ queryKey: ['migration', batchId] });
  });
  const batch = batchQ.data?.batch ?? null;
  const job = batchQ.data?.job ?? null;
  const running = !!job && ['pending', 'running'].includes(job.status);

  // Seed selection + accepted suggestions once per preview.
  const seeded = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!batch || seeded.current === batch.id) return;
    seeded.current = batch.id;
    setSelected(new Set(batch.items.filter((i) => i.status === 'ready').map((i) => i.id)));
    const g: Record<string, Group> = {};
    for (const i of batch.items) {
      if (i.status !== 'ready') continue;
      g[i.id] = { accept: false, project: i.suggestion?.project ?? '', client: i.suggestion?.client ?? '' };
    }
    setGroups(g);
  }, [batch]);

  function pickFiles(list: FileList) {
    const chosen = [...list];
    const tooBig = chosen.filter((f) => f.size > MIGRATION_MAX_FILE_BYTES);
    const ok = chosen.filter((f) => f.size <= MIGRATION_MAX_FILE_BYTES);
    const merged = [...files, ...ok.filter((f) => !files.some((x) => x.name === f.name && x.size === f.size))].slice(0, MIGRATION_MAX_FILES);
    setFiles(merged);
    setFileError(
      tooBig.length
        ? `${tooBig.length} file(s) are larger than ${formatBytes(MIGRATION_MAX_FILE_BYTES)} and were left out.`
        : files.length + ok.length > MIGRATION_MAX_FILES
          ? `Up to ${MIGRATION_MAX_FILES} files per batch — the rest were left out.`
          : null,
    );
  }

  const preview = useMutation({
    mutationFn: async () => {
      const payload = await Promise.all(files.map(async (f) => ({ name: f.name, data: await toBase64(f) })));
      return post<{ batch: BatchView }>('/api/import/migrate', { files: payload, sourceHint: hint || null });
    },
    onSuccess: (res) => {
      seeded.current = null;
      qc.setQueryData(['migration', res.batch.id], { batch: res.batch, job: null } satisfies BatchResponse);
      setBatchId(res.batch.id);
    },
    onError: (e) => toast(e instanceof ApiClientError ? e.message : 'The files could not be read', 'danger'),
  });

  const commit = useMutation({
    mutationFn: (itemIds: string[]) => {
      const g: Record<string, { project: string | null; client: string | null }> = {};
      for (const id of itemIds) {
        const x = groups[id];
        if (x?.accept) g[id] = { project: x.project.trim() || null, client: x.client.trim() || null };
      }
      return post<{ jobId: string; batch: BatchView }>(`/api/import/migrate/${batchId}`, { itemIds, groups: g, requestId: newRequestId() });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['migration', batchId] });
      toast('Import started');
    },
    onError: (e) => toast(e instanceof ApiClientError ? e.message : 'The import could not start', 'danger'),
  });

  const readyItems = batch?.items.filter((i) => i.status === 'ready') ?? [];
  const chosen = readyItems.filter((i) => selected.has(i.id));
  const leftover = batch && !running && batch.status !== 'previewed' ? batch.items.filter((i) => i.status === 'ready' && i.selected) : [];
  const done = batch && !running && (batch.status === 'completed' || batch.status === 'partial');
  const importedCount = batch?.counts.imported ?? 0;

  function reset() {
    setBatchId(null);
    setFiles([]);
    setSelected(new Set());
    setGroups({});
    seeded.current = null;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <Banner tone="info" title="Private by default">
          Imported meetings are labelled “Migrated” and nothing is shared.
        </Banner>
        <Banner tone="info" title="No AI runs automatically">
          Transcripts and notes are imported as they are. Generate AI notes per meeting later — budget checks apply.
        </Banner>
      </div>

      {!batch && (
        <Card as="section" aria-labelledby="mig-choose">
          <CardHeader title={<span id="mig-choose">Choose export files</span>} subtitle="Otter: TXT, DOCX or SRT from a conversation’s Export menu. Granola: notes downloaded or copied as Markdown or text." />
          <div className="flex flex-col gap-4 px-5 pb-5 pt-4">
            <Field label="Exported from" htmlFor="mig-source" hint="Auto-detect works for most files. Choose the app if a file is detected wrongly.">
              <Select id="mig-source" className="sm:max-w-xs" value={hint} onChange={(e) => setHint(e.target.value as typeof hint)}>
                <option value="">Auto-detect</option>
                <option value="otter">Otter</option>
                <option value="granola">Granola</option>
              </Select>
            </Field>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={MIGRATION_ACCEPT}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                if (e.target.files?.length) pickFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button icon={<FolderInput className="size-4" />} onClick={() => inputRef.current?.click()}>
                {files.length ? 'Add more files' : 'Choose files'}
              </Button>
              <span className="text-[13px] text-fg-2">
                Up to {MIGRATION_MAX_FILES} files, {formatBytes(MIGRATION_MAX_FILE_BYTES)} each.
              </span>
            </div>
            {fileError && (
              <p role="alert" className="text-[13px] text-danger-fg">
                {fileError}
              </p>
            )}
            {files.length > 0 && (
              <ul className="flex flex-col divide-y divide-divider rounded-2xl border border-divider">
                {files.map((f) => (
                  <li key={`${f.name}|${f.size}`} className="flex items-center gap-3 px-3 py-2">
                    <FileText className="size-4 shrink-0 text-fg-3" aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-[13.5px]">{f.name}</span>
                    <span className="shrink-0 text-[12.5px] text-fg-2">{formatBytes(f.size)}</span>
                    <IconButton label={`Remove ${f.name}`} size="sm" variant="plain" onClick={() => setFiles((xs) => xs.filter((x) => x !== f))}>
                      <X className="size-4" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex justify-end">
              <Button variant="primary" size="lg" disabled={!files.length} loading={preview.isPending} onClick={() => preview.mutate()}>
                Preview {files.length > 1 ? `${files.length} files` : 'file'}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {batch && (
        <section aria-labelledby="mig-preview" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="mig-preview" className="text-[15px] font-semibold text-fg">
                {batch.status === 'previewed' ? 'Preview' : 'Import progress'}
              </h2>
              <div className="mt-1 flex flex-wrap gap-2">
                <Pill tone="info">{batch.counts.ready} ready</Pill>
                {batch.counts.imported > 0 && <Pill tone="success">{batch.counts.imported} imported</Pill>}
                {batch.counts.duplicate > 0 && <Pill>{batch.counts.duplicate} already imported</Pill>}
                {batch.counts.failed > 0 && <Pill tone="danger">{batch.counts.failed} can’t import</Pill>}
                {batch.counts.skipped > 0 && <Pill>{batch.counts.skipped} skipped</Pill>}
              </div>
            </div>
            {!running && (
              <Button variant="ghost" onClick={reset}>
                Start over
              </Button>
            )}
          </div>

          {running && (
            <Card className="flex flex-col gap-2 px-5 py-4">
              <Progress value={job?.status === 'running' ? job.progress : null} label="Migration progress" />
              <p className="text-[13px] text-fg-2" aria-live="polite">
                {job?.status === 'pending' ? 'Queued — starting shortly' : (job?.stage ?? 'Importing')}
              </p>
            </Card>
          )}
          {job?.status === 'failed' && <Banner tone="danger" title="The import stopped">{job.hint ?? 'Something went wrong. You can continue with the remaining files.'}</Banner>}
          {done && importedCount > 0 && (
            <Banner tone="success" title={`${importedCount} meeting${importedCount === 1 ? '' : 's'} imported`} action={<ButtonLink href="/meetings" size="sm">Open meetings</ButtonLink>}>
              They are in your library labelled “Migrated”.
            </Banner>
          )}
          {leftover.length > 0 && (
            <Banner
              tone="warning"
              title="Some files were not imported yet"
              action={
                <Button size="sm" variant="primary" loading={commit.isPending} onClick={() => commit.mutate(leftover.map((i) => i.id))}>
                  Continue import
                </Button>
              }
            >
              {leftover.length} selected file(s) are still waiting. Continuing never creates duplicates.
            </Banner>
          )}

          {batch.status === 'previewed' && readyItems.length > 1 && (
            <div className="flex items-center gap-3">
              <Switch
                id="mig-select-all"
                label="Select all ready files"
                checked={chosen.length === readyItems.length}
                onChange={(v) => setSelected(v ? new Set(readyItems.map((i) => i.id)) : new Set())}
              />
              <label htmlFor="mig-select-all" className="text-[13.5px] text-fg">
                Select all ready files ({readyItems.length})
              </label>
            </div>
          )}

          <ul className="flex flex-col gap-3">
            {batch.items.map((i) => (
              <li key={i.id}>
                <ItemCard
                  item={i}
                  editable={batch.status === 'previewed' && i.status === 'ready'}
                  checked={selected.has(i.id)}
                  onCheck={(v) =>
                    setSelected((s) => {
                      const n = new Set(s);
                      if (v) n.add(i.id);
                      else n.delete(i.id);
                      return n;
                    })
                  }
                  group={groups[i.id]}
                  onGroup={(g) => setGroups((x) => ({ ...x, [i.id]: g }))}
                />
              </li>
            ))}
          </ul>

          {batch.status === 'previewed' && (
            <div className="flex flex-wrap items-center justify-end gap-3">
              <p className="text-[13px] text-fg-2">Projects and clients are simple labels for now (OQ-48).</p>
              <Button variant="primary" size="lg" disabled={!chosen.length} loading={commit.isPending} onClick={() => commit.mutate(chosen.map((i) => i.id))}>
                Import {chosen.length} selected
              </Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function ItemCard({
  item,
  editable,
  checked,
  onCheck,
  group,
  onGroup,
}: {
  item: BatchItem;
  editable: boolean;
  checked: boolean;
  onCheck: (v: boolean) => void;
  group?: Group;
  onGroup: (g: Group) => void;
}) {
  const id = `mig-${item.id}`;
  const s = STATUS_PILL[item.status];
  const meta: string[] = [];
  if (item.date) meta.push(formatDateTime(item.date, { dateStyle: 'medium' }));
  if (item.durationMs) meta.push(formatDuration(item.durationMs));
  if (item.segmentCount) meta.push(`${item.segmentCount} transcript line${item.segmentCount === 1 ? '' : 's'}`);
  if (item.speakerCount) meta.push(`${item.speakerCount} speaker${item.speakerCount === 1 ? '' : 's'}`);
  meta.push(item.hasNotes ? 'Includes notes' : 'No notes');
  const [showLabels, setShowLabels] = React.useState(false);
  const g = group ?? { accept: false, project: '', client: '' };
  const labelsOpen = g.accept || showLabels;

  return (
    <Card className="flex flex-col gap-3 px-4 py-4 sm:px-5">
      <div className="flex items-start gap-3">
        {editable ? (
          <input
            id={`${id}-check`}
            type="checkbox"
            checked={checked}
            onChange={(e) => onCheck(e.target.checked)}
            className="mt-1 size-5 shrink-0 accent-[var(--accent)]"
            aria-label={`Import ${item.title}`}
          />
        ) : (
          <FileText className="mt-0.5 size-5 shrink-0 text-fg-3" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <label htmlFor={editable ? `${id}-check` : undefined} className="block truncate text-[14px] font-medium text-fg">
            {item.title}
          </label>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-fg-2">
            <Pill tone="info">{item.sourceApp === 'otter' ? 'Otter' : 'Granola'}</Pill>
            <span>{item.format.toUpperCase()}</span>
            <span aria-hidden>·</span>
            <span className="truncate" title={item.filename}>
              {item.filename}
            </span>
          </div>
          <p className="mt-1 text-[12.5px] text-fg-2">{meta.join(' · ')}</p>
        </div>
        <Pill tone={s.tone} className="shrink-0">
          {s.label}
        </Pill>
      </div>

      {item.warnings.length > 0 && item.status !== 'failed' && (
        <ul className="list-disc pl-12 text-[12.5px] text-fg-2">
          {item.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      {item.status === 'failed' && item.error && (
        <p className="pl-8 text-[13px] text-danger-fg" role="alert">
          {item.error}
        </p>
      )}
      {item.status === 'duplicate' && (
        <p className="flex flex-wrap items-center gap-2 pl-8 text-[13px] text-fg-2">
          {item.error ?? 'This meeting was imported before, so it will not be imported again.'}
          {item.meetingId && (
            <Link href={`/meetings/${item.meetingId}`} className="inline-flex items-center gap-1 font-medium text-accent-fg hover:underline">
              Open existing meeting <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          )}
        </p>
      )}
      {item.status === 'imported' && item.meetingId && (
        <div className="flex flex-wrap items-center gap-3 pl-8">
          <Link href={`/meetings/${item.meetingId}`} className="inline-flex h-9 items-center gap-1.5 text-[13px] font-medium text-accent-fg hover:underline">
            Open meeting <ArrowRight className="size-3.5" aria-hidden />
          </Link>
          {(item.project || item.client) && (
            <span className="text-[12.5px] text-fg-2">
              {[item.project && `Project: ${item.project}`, item.client && `Client: ${item.client}`].filter(Boolean).join(' · ')}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-[12.5px] text-fg-2">
            <Lock className="size-3.5" aria-hidden /> Private
          </span>
        </div>
      )}

      {editable && (
        <div className="flex flex-col gap-3 rounded-2xl bg-surface-2 px-3 py-3">
          {item.suggestion ? (
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-2">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-accent-fg" aria-hidden />
                <div className="min-w-0 text-[13px]">
                  <div className="font-medium text-fg">
                    Suggested group:{' '}
                    {[item.suggestion.project && `project “${item.suggestion.project}”`, item.suggestion.client && `client “${item.suggestion.client}”`].filter(Boolean).join(', ')}
                  </div>
                  <div className="text-fg-2">{item.suggestion.reason}</div>
                </div>
              </div>
              <Switch id={`${id}-accept`} label={`Use suggested group for ${item.title}`} checked={g.accept} onChange={(v) => onGroup({ ...g, accept: v })} />
            </div>
          ) : (
            !labelsOpen && (
              <button type="button" className="w-fit text-[13px] font-medium text-accent-fg hover:underline" onClick={() => setShowLabels(true)}>
                Add a project or client label
              </button>
            )
          )}
          {labelsOpen && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Project" htmlFor={`${id}-project`}>
                <Input id={`${id}-project`} maxLength={80} value={g.project} onChange={(e) => onGroup({ ...g, accept: true, project: e.target.value })} />
              </Field>
              <Field label="Client" htmlFor={`${id}-client`}>
                <Input id={`${id}-client`} maxLength={80} value={g.client} onChange={(e) => onGroup({ ...g, accept: true, client: e.target.value })} />
              </Field>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
