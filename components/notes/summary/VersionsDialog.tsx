'use client';

/**
 * Mount this dialog only while it is open (initial tab / comparison come from the props at mount).
 * Versions, comparison, selective merge and restore (APP07-F043; APP01-F050 original and AI side by side;
 * APP01-F039 template versioning visible per version). History is never rewritten: restore and merge always
 * create a new draft version.
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { diffWords } from 'diff';
import { GitCompare, GitMerge, RotateCcw } from 'lucide-react';
import type { NoteSection, NotesContent } from '@/lib/contracts';
import { Button, ConfirmDialog, Dialog, Field, Pill, SegmentedTabs, Select, Skeleton, useToast } from '@/components/ui';
import { api, post, ApiClientError } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { sectionToMarkdown } from '@/components/notes/markdown';
import { resolveSpeakerTokens } from '@/components/notes/tokens';
import type { NotesVersionDTO, NotesVersionMeta, NotesViewDTO, SpeakerLabelDTO } from '@/components/notes/types';
import { ORIGIN_LABEL } from './labels';

type Notes = NonNullable<NotesViewDTO['notes']>;

function versionName(v: NotesVersionMeta) {
  return `v${v.versionNo} · ${v.label ?? ORIGIN_LABEL[v.origin] ?? v.origin}`;
}

export function VersionPills({ v }: { v: NotesVersionMeta }) {
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {v.isCurrent && <Pill tone="info">Current</Pill>}
      {v.isPublished ? <Pill tone="success">Published</Pill> : <Pill>Draft</Pill>}
    </span>
  );
}

function useVersion(meetingId: string, id: string | null) {
  return useQuery({
    queryKey: ['meeting', meetingId, 'notes-version', id],
    queryFn: () => api<NotesVersionDTO>(`/api/meetings/${meetingId}/notes/versions/${id}`),
    enabled: !!id,
    staleTime: Infinity,
  });
}

function DiffText({ a, b }: { a: string; b: string }) {
  const parts = React.useMemo(() => diffWords(a, b), [a, b]);
  if (a === b) return <p className="whitespace-pre-wrap text-[13.5px] text-fg-2">{a || <em>Empty</em>}</p>;
  return (
    <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-fg">
      {parts.map((p, i) =>
        p.added ? (
          <ins key={i} className="rounded bg-success-soft px-0.5 no-underline">
            <span className="sr-only">[added] </span>
            {p.value}
          </ins>
        ) : p.removed ? (
          <del key={i} className="rounded bg-danger-soft px-0.5 text-fg-2 line-through">
            <span className="sr-only">[removed] </span>
            {p.value}
          </del>
        ) : (
          <span key={i}>{p.value}</span>
        ),
      )}
    </p>
  );
}

function sectionText(s: NoteSection | undefined, labelFor: (id: string) => string | undefined) {
  if (!s) return '';
  return sectionToMarkdown(s, { labelFor }).replace(/^## .*\n\n/, '');
}

function Compare({ meetingId, notes, speakers, initialB, onMerged }: { meetingId: string; notes: Notes; speakers: Record<string, SpeakerLabelDTO>; initialB: string | null; onMerged: () => void }) {
  const toast = useToast();
  const versions = notes.versions;
  const [aId, setA] = React.useState(notes.current.meta.id);
  const [bId, setB] = React.useState(initialB ?? versions.find((v) => v.id !== notes.current.meta.id)?.id ?? notes.current.meta.id);
  const a = useVersion(meetingId, aId);
  const b = useVersion(meetingId, bId);
  // Picks belong to one A/B pair; changing either version starts fresh.
  const pair = `${aId}|${bId}`;
  const [pickState, setPickState] = React.useState<{ pair: string; picks: Record<string, 'base' | 'other'> }>({ pair, picks: {} });
  const picks = pickState.pair === pair ? pickState.picks : {};
  const setPicks = (fn: (p: Record<string, 'base' | 'other'>) => Record<string, 'base' | 'other'>) => setPickState({ pair, picks: fn(picks) });
  const [merging, setMerging] = React.useState(false);
  const labelFor = (id: string) => speakers[id]?.label;

  const ca: NotesContent | undefined = a.data?.content;
  const cb: NotesContent | undefined = b.data?.content;
  const keys = ca && cb ? [...new Set([...ca.sections.map((s) => s.key), ...cb.sections.map((s) => s.key)])] : [];
  const titleOf = (k: string) => ca?.sections.find((s) => s.key === k)?.title ?? cb?.sections.find((s) => s.key === k)?.title ?? k;

  async function merge() {
    setMerging(true);
    try {
      await post(`/api/meetings/${meetingId}/notes/merge`, {
        baseVersionId: aId,
        otherVersionId: bId,
        summaryFrom: picks.summary ?? 'base',
        sections: keys.map((k) => ({ key: k, from: picks[k] ?? 'base' })),
      });
      toast('Merged into a new draft version', 'success');
      onMerged();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not merge', 'danger');
    } finally {
      setMerging(false);
    }
  }

  const pickRow = (key: string, label: string) => (
    <div role="radiogroup" aria-label={`Keep ${label} from`} className="flex flex-wrap gap-3 text-[13px]">
      {(['base', 'other'] as const).map((side) => (
        <label key={side} className="inline-flex min-h-9 cursor-pointer items-center gap-2">
          <input type="radio" name={`pick-${key}`} className="size-4 accent-accent" checked={(picks[key] ?? 'base') === side} onChange={() => setPicks((p) => ({ ...p, [key]: side }))} />
          Keep {side === 'base' ? 'A' : 'B'}
        </label>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Version A (base)" htmlFor="cmp-a">
          <Select id="cmp-a" value={aId} onChange={(e) => setA(e.target.value)}>
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                {versionName(v)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Version B" htmlFor="cmp-b">
          <Select id="cmp-b" value={bId} onChange={(e) => setB(e.target.value)}>
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                {versionName(v)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <p className="text-[12.5px] text-fg-2">
        Showing changes from A to B: <ins className="rounded bg-success-soft px-1 no-underline">added in B</ins> · <del className="rounded bg-danger-soft px-1 line-through">only in A</del>. Choose which version to keep for each part, then merge into a new draft.
      </p>
      {(a.isLoading || b.isLoading) && <Skeleton className="h-40 w-full rounded-2xl" />}
      {ca && cb && (
        <ol className="flex flex-col gap-3">
          <li className="rounded-2xl border border-divider p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold">Summary</h3>
              {aId !== bId && pickRow('summary', 'Summary')}
            </div>
            <DiffText a={resolveSpeakerTokens(ca.summary, labelFor, 'a speaker')} b={resolveSpeakerTokens(cb.summary, labelFor, 'a speaker')} />
          </li>
          {keys.map((k) => (
            <li key={k} className="rounded-2xl border border-divider p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[14px] font-semibold">{titleOf(k)}</h3>
                {aId !== bId && pickRow(k, titleOf(k))}
              </div>
              <DiffText a={sectionText(ca.sections.find((s) => s.key === k), labelFor)} b={sectionText(cb.sections.find((s) => s.key === k), labelFor)} />
            </li>
          ))}
        </ol>
      )}
      <div className="flex justify-end">
        <Button variant="primary" icon={<GitMerge className="size-4" aria-hidden />} onClick={() => void merge()} loading={merging} disabled={aId === bId || !ca || !cb}>
          Merge into new version
        </Button>
      </div>
    </div>
  );
}

export function VersionsDialog({
  open,
  onClose,
  meetingId,
  notes,
  speakers,
  initialCompareId,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  meetingId: string;
  notes: Notes;
  speakers: Record<string, SpeakerLabelDTO>;
  initialCompareId: string | null;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [tab, setTab] = React.useState<'history' | 'compare'>(initialCompareId ? 'compare' : 'history');
  const [compareB, setCompareB] = React.useState<string | null>(initialCompareId);
  const [restore, setRestore] = React.useState<NotesVersionMeta | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function doRestore() {
    if (!restore) return;
    setBusy(true);
    try {
      await post(`/api/meetings/${meetingId}/notes/versions/${restore.id}/restore`);
      toast(`Restored v${restore.versionNo} as a new draft`, 'success');
      setRestore(null);
      onChanged();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not restore', 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} size="xl" title="Note versions" description="Every generation and edit is kept. Recipients only ever see the published version.">
      <SegmentedTabs
        ariaLabel="Version views"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'history', label: 'History', count: notes.versions.length },
          { value: 'compare', label: 'Compare & merge' },
        ]}
        className="mb-4"
      />
      {tab === 'history' ? (
        <ul className="divide-y divide-divider">
          {notes.versions.map((v) => (
            <li key={v.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-semibold text-fg">{versionName(v)}</span>
                  <VersionPills v={v} />
                </div>
                <div className="mt-0.5 text-[12.5px] text-fg-2">
                  {formatDateTime(v.createdAt)} · {v.createdByOwner ? 'by you' : 'by AI'}
                  {v.templateName ? ` · ${v.templateName}` : ''}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                {!v.isCurrent && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<GitCompare className="size-3.5" aria-hidden />}
                    onClick={() => {
                      setCompareB(v.id);
                      setTab('compare');
                    }}
                    aria-label={`Compare v${v.versionNo} with current`}
                  >
                    Compare
                  </Button>
                )}
                {!v.isCurrent && (
                  <Button size="sm" variant="ghost" icon={<RotateCcw className="size-3.5" aria-hidden />} onClick={() => setRestore(v)} aria-label={`Restore v${v.versionNo}`}>
                    Restore
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Compare
          key={compareB ?? 'none'}
          meetingId={meetingId}
          notes={notes}
          speakers={speakers}
          initialB={compareB}
          onMerged={() => {
            onChanged();
            setTab('history');
          }}
        />
      )}
      <ConfirmDialog
        open={!!restore}
        onClose={() => setRestore(null)}
        onConfirm={() => void doRestore()}
        loading={busy}
        title={restore ? `Restore v${restore.versionNo}?` : 'Restore'}
        description="A copy of this version becomes a new draft. Nothing is deleted, and the published version does not change until you publish."
        confirmLabel="Restore as new draft"
      />
      <span className={cn('sr-only')} aria-live="polite">
        {tab === 'compare' ? 'Compare view' : 'History view'}
      </span>
    </Dialog>
  );
}
