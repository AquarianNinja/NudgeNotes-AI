'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCircle2, NotebookPen, Search, Sparkles, X, Video } from 'lucide-react';
import { api, del, patch, ApiClientError } from '@/lib/api';
import { formatClock, formatDateTime, formatRelative } from '@/lib/format';
import { useLive } from '@/client/live';
import { Banner, Button, Chip, EmptyState, Input, Pill, SegmentedTabs, Skeleton, StatusBadge, useToast } from '@/components/ui';
import { Snippet } from '@/components/chat/bits';
import { ThoughtComposer } from './ThoughtComposer';
import { ThoughtCard } from './ThoughtCard';
import { AiAssistDialog } from './dialogs';
import { diaryKeys, KIND_LABELS, transcriptHref, type PersonalNoteKind, type Reminder, type Thought, type ThoughtsResponse } from './diary-api';

type Tab = 'thoughts' | 'reminders' | 'other';
type Filter = 'all' | 'favorite' | 'linked' | 'standalone';

/** Office Diary (CS-17, APP07-F024; OQ-44 scope open → X-04 proposed R1 scope minus Live takeaways). */
export function DiaryView() {
  const params = useSearchParams();
  const router = useRouter();
  const focusNote = params.get('note');
  const [tab, setTab] = React.useState<Tab>((params.get('tab') as Tab) || 'thoughts');
  const reminders = useQuery({ queryKey: diaryKeys.reminders, queryFn: () => api<{ items: Reminder[] }>('/api/diary/reminders') });
  const dueCount = reminders.data?.items.filter((r) => r.status === 'fired').length ?? 0;
  const qc = useQueryClient();

  // A fired reminder arrives as a notification; refresh the reminder list silently.
  useLive('notification.created', (d) => {
    if (d.kind === 'diary_reminder') qc.invalidateQueries({ queryKey: diaryKeys.reminders });
  });

  return (
    <div className="flex flex-col gap-5">
      <SegmentedTabs<Tab>
        ariaLabel="Office Diary sections"
        value={tab}
        onChange={(t) => {
          setTab(t);
          router.replace(t === 'thoughts' ? '/diary' : `/diary?tab=${t}`, { scroll: false });
        }}
        tabs={[
          { value: 'thoughts', label: 'My Thoughts' },
          { value: 'reminders', label: 'Reminders & follow-ups', count: reminders.data ? reminders.data.items.length : undefined },
          { value: 'other', label: 'Personal notes' },
        ]}
      />
      {dueCount > 0 && tab !== 'reminders' && (
        <Banner tone="info" title={`${dueCount} reminder${dueCount === 1 ? '' : 's'} due`} action={<Button size="sm" onClick={() => setTab('reminders')}>View</Button>} />
      )}
      {tab === 'thoughts' && <ThoughtsTab focusNote={focusNote} />}
      {tab === 'reminders' && <RemindersPanel reminders={reminders.data?.items} loading={reminders.isLoading} error={reminders.error} />}
      {tab === 'other' && <OtherNotesPanel />}
    </div>
  );
}

function ThoughtsTab({ focusNote }: { focusNote: string | null }) {
  const toast = useToast();
  const [filter, setFilter] = React.useState<Filter>('all');
  const [category, setCategory] = React.useState<string | null>(null);
  const [q, setQ] = React.useState('');
  const [term, setTerm] = React.useState('');
  const [selecting, setSelecting] = React.useState(false);
  const [selected, setSelected] = React.useState<string[]>([]);
  const [ai, setAi] = React.useState<null | 'organise' | 'summarise' | 'rewrite'>(null);

  React.useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const filters: Record<string, string> = {};
  if (filter === 'favorite') filters.favorite = '1';
  if (filter === 'linked' || filter === 'standalone') filters.linked = filter;
  if (category) filters.category = category;
  const list = useQuery({ queryKey: diaryKeys.thoughts(filters), queryFn: () => api<ThoughtsResponse>(`/api/thoughts?${new URLSearchParams(filters)}`) });
  const search = useQuery({
    queryKey: diaryKeys.search(term),
    queryFn: () => api<{ thoughts: (Thought & { snippet: string })[]; other: Thought[] }>(`/api/diary/search?q=${encodeURIComponent(term)}`),
    enabled: term.length >= 2,
  });
  const categories = list.data?.categories ?? [];
  const searching = term.length >= 2;
  const items = searching ? (search.data?.thoughts ?? []) : (list.data?.items ?? []);

  return (
    <div className="flex flex-col gap-5">
      <ThoughtComposer categories={categories.map((c) => c.name)} onCreated={() => toast('Saved to your diary.', 'success')} />

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <form role="search" className="relative min-w-0 flex-1 basis-64" onSubmit={(e) => e.preventDefault()}>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden />
            <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your diary" aria-label="Search your diary (only you)" className="pl-10" />
          </form>
          <Button
            variant={selecting ? 'primary' : 'secondary'}
            icon={<Sparkles className="size-4" aria-hidden />}
            aria-pressed={selecting}
            onClick={() => {
              setSelecting((s) => !s);
              setSelected([]);
            }}
          >
            {selecting ? 'Done selecting' : 'AI assist'}
          </Button>
        </div>
        {!searching && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter thoughts">
            {(
              [
                ['all', 'All'],
                ['favorite', 'Favourites'],
                ['linked', 'Linked to meetings'],
                ['standalone', 'Standalone'],
              ] as const
            ).map(([v, label]) => (
              <Chip key={v} selected={filter === v} onClick={() => setFilter(v)}>
                {label}
              </Chip>
            ))}
            {categories.map((c) => (
              <Chip key={c.name} selected={category === c.name} onClick={() => setCategory((cur) => (cur === c.name ? null : c.name))}>
                {c.name} <span className="text-[11px] opacity-70">{c.count}</span>
              </Chip>
            ))}
          </div>
        )}
        {selecting && (
          <div className="sticky top-20 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-divider bg-surface px-4 py-3 shadow-[var(--shadow-soft)]" role="region" aria-label="AI assist">
            <span className="mr-auto text-[13.5px]">
              {selected.length ? `${selected.length} selected` : 'Select thoughts to organise, summarise or rewrite. Results are saved as new notes.'}
            </span>
            <Button size="sm" disabled={!selected.length} onClick={() => setAi('organise')}>
              Organise
            </Button>
            <Button size="sm" disabled={!selected.length} onClick={() => setAi('summarise')}>
              Summarise
            </Button>
            <Button size="sm" disabled={!selected.length} onClick={() => setAi('rewrite')}>
              Rewrite
            </Button>
          </div>
        )}
      </div>

      {(list.isLoading || (searching && search.isLoading)) && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}
      {(list.isError || search.isError) && (
        <Banner tone="danger" title="Couldn’t load your thoughts" action={<Button size="sm" onClick={() => (searching ? search.refetch() : list.refetch())}>Retry</Button>}>
          {((list.error ?? search.error) as Error | null)?.message}
        </Banner>
      )}
      {!list.isLoading && !searching && !items.length && (
        <EmptyState
          icon={<NotebookPen className="size-5" />}
          title={filter === 'all' && !category ? 'Your diary is empty' : 'Nothing matches this filter'}
          description="Thoughts are private by default. They’re never added to shared notes, summaries, team actions or exports."
        />
      )}
      {searching && search.data && !items.length && !search.data.other.length && <p className="text-[14px] text-fg-2">Nothing in your diary matches “{term}”.</p>}

      <div className="flex flex-col gap-3">
        {items.map((t) => (
          <ThoughtCard
            key={t.id}
            t={t}
            snippet={'snippet' in t ? (t as Thought & { snippet: string }).snippet : undefined}
            selectable={selecting}
            selected={selected.includes(t.id)}
            onSelect={(v) => setSelected((cur) => (v ? [...cur, t.id] : cur.filter((x) => x !== t.id)))}
            highlight={focusNote === t.id}
            categories={categories.map((c) => c.name)}
          />
        ))}
      </div>

      {searching && !!search.data?.other.length && (
        <section aria-labelledby="other-hits" className="flex flex-col gap-2">
          <h2 id="other-hits" className="label-caps">
            In your other personal notes
          </h2>
          {search.data.other.map((n) => (
            <ReadOnlyNote key={n.id} n={n} showKind />
          ))}
        </section>
      )}

      {ai && (
        <AiAssistDialog
          open
          action={ai}
          noteIds={selected}
          onClose={() => setAi(null)}
          onDone={(created) => {
            setAi(null);
            setSelecting(false);
            setSelected([]);
            toast(`${created.length} new ${created.length === 1 ? 'note' : 'notes'} saved. Your originals are unchanged.`, 'success');
          }}
        />
      )}
    </div>
  );
}


function RemindersPanel({ reminders, loading, error }: { reminders?: Reminder[]; loading: boolean; error: unknown }) {
  const qc = useQueryClient();
  const toast = useToast();
  async function act(fn: () => Promise<unknown>, ok: string) {
    try {
      await fn();
      qc.invalidateQueries({ queryKey: ['diary'] });
      toast(ok, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Couldn’t update.', 'danger');
    }
  }
  if (loading) return <Skeleton className="h-32 w-full" />;
  if (error) return <Banner tone="danger">{(error as Error).message}</Banner>;
  if (!reminders?.length) {
    return <EmptyState icon={<Bell className="size-5" />} title="No reminders or follow-ups" description="From any thought, choose Remind me or Add follow-up. You’ll get a notification at the time you pick." />;
  }
  return (
    <ul className="divide-y divide-divider overflow-hidden rounded-[20px] border border-divider bg-surface">
      {reminders.map((r) => {
        return (
          <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge machine="reminder" state={r.status} />
                <span className="text-[12.5px] text-fg-2">{r.kind === 'follow_up' ? 'Follow-up' : 'Reminder'}</span>
                <span className="text-[12.5px] text-fg-2">· {formatDateTime(r.remindAt)}</span>
              </div>
              <p className="mt-1 truncate text-[14px] font-medium">{r.label || r.noteTitle || r.notePreview || 'Thought'}</p>
              <Link href={`/diary?note=${r.noteId}`} className="text-[12.5px] text-fg-2 underline">
                Open the thought
              </Link>
            </div>
            <div className="flex gap-2">
              {(r.status === 'fired' || r.kind === 'follow_up') && (
                <Button size="sm" icon={<CheckCircle2 className="size-4" aria-hidden />} onClick={() => act(() => patch(`/api/diary/reminders/${r.id}`, { action: 'done' }), 'Marked done.')}>
                  Done
                </Button>
              )}
              {r.status === 'scheduled' && (
                <Button size="sm" variant="ghost" icon={<X className="size-4" aria-hidden />} onClick={() => act(() => del(`/api/diary/reminders/${r.id}`), 'Cancelled.')}>
                  Cancel
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ReadOnlyNote({ n, showKind }: { n: Thought & { snippet?: string }; showKind?: boolean }) {
  return (
    <article className="rounded-[20px] border border-divider bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2 text-[12px] text-fg-2">
        {showKind && <Pill>{KIND_LABELS[n.kind].title}</Pill>}
        <span>{formatRelative(n.updatedAt)}</span>
        {n.meetingId && (
          <Link href={transcriptHref(n.meetingId, n.tMs)} className="inline-flex h-6 items-center gap-1 rounded-full bg-sky px-2.5 font-medium text-fg hover:underline">
            <Video className="size-3" aria-hidden />
            <span className="max-w-48 truncate">{n.meetingTitle ?? 'Meeting'}</span>
            {n.tMs != null && <span className="tabular">· {formatClock(n.tMs)}</span>}
          </Link>
        )}
      </div>
      {n.title && <h3 className="mt-1 text-[15px] font-semibold">{n.title}</h3>}
      <p className="mt-1 line-clamp-6 whitespace-pre-wrap break-words text-[14px]">{n.snippet ? <Snippet text={n.snippet} /> : n.body}</p>
    </article>
  );
}

/** Other personal note kinds, read-only, grouped by type (X-04 proposed scope; X-07 one store). */
function OtherNotesPanel() {
  const q = useQuery({ queryKey: diaryKeys.other, queryFn: () => api<{ groups: { kind: PersonalNoteKind; items: Thought[] }[] }>('/api/diary/notes') });
  if (q.isLoading) return <Skeleton className="h-40 w-full" />;
  if (q.isError) return <Banner tone="danger">{(q.error as Error).message}</Banner>;
  return (
    <div className="flex flex-col gap-6">
      <p className="text-[13.5px] text-fg-2">
        Everything private you write across the app lives in your diary. These notes are created where you work — on a meeting, an action, a MindNote — and are shown here read-only. Only you can see them.
      </p>
      {q.data?.groups.map((g) => (
        <section key={g.kind} aria-labelledby={`grp-${g.kind}`} className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id={`grp-${g.kind}`} className="text-[15px] font-semibold">
              {KIND_LABELS[g.kind].title} <span className="text-[13px] font-normal text-fg-2">({g.items.length})</span>
            </h2>
          </div>
          {g.items.length ? (
            g.items.map((n) => <ReadOnlyNote key={n.id} n={n} />)
          ) : (
            <p className="rounded-2xl border border-dashed border-divider-strong px-4 py-3 text-[13px] text-fg-2">None yet. {KIND_LABELS[g.kind].description}</p>
          )}
        </section>
      ))}
    </div>
  );
}
