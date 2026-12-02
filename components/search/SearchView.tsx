'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal, X, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import { Banner, Button, Card, Chip, EmptyState, Field, Input, Pill, SegmentedTabs, Select, Skeleton } from '@/components/ui';
import { SEARCH_KINDS, SEARCH_SOURCES, type MatchMode, type SearchResponse } from './model';
import { MatchToggle } from './MatchToggle';
import { HitRow } from './HitRow';
import { TopicTimeline } from './TopicTimeline';
import { SavedPassages } from './SavedPassages';
import { ThoughtsResults } from './ThoughtsResults';

export type SearchTab = 'results' | 'timeline' | 'passages' | 'thoughts';

export interface SearchState {
  q: string;
  mode: MatchMode;
  tab: SearchTab;
  sources: string[];
  kinds: string[];
  tags: string[];
  from: string;
  to: string;
  speaker: string;
  meetingId: string | null;
}

const SOURCE_LABEL = Object.fromEntries(SEARCH_SOURCES.map((s) => [s.value, s.label]));

function toParams(s: SearchState, opts: { includeTab?: boolean } = {}) {
  const p = new URLSearchParams();
  if (s.q) p.set('q', s.q);
  if (s.mode === 'exact') p.set('mode', 'exact');
  if (opts.includeTab && s.tab !== 'results') p.set('tab', s.tab);
  if (s.sources.length) p.set('source', s.sources.join(','));
  if (s.kinds.length) p.set('kind', s.kinds.join(','));
  s.tags.forEach((t) => p.append('tag', t));
  if (s.from) p.set('from', s.from);
  if (s.to) p.set('to', s.to);
  if (s.speaker) p.set('speaker', s.speaker);
  if (s.meetingId) p.set('meetingId', s.meetingId);
  return p;
}

const toggle = (xs: string[], x: string) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

/** Library-wide and in-meeting keyword search (APP07-F047, APP02-F019/F020). Free: no AI credits. */
export function SearchView({ initial, scopedMeetingTitle }: { initial: SearchState; scopedMeetingTitle: string | null }) {
  const [state, setState] = React.useState<SearchState>(initial);
  const [draft, setDraft] = React.useState(initial.q);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const set = (patch: Partial<SearchState>) => setState((s) => ({ ...s, ...patch }));

  React.useEffect(() => {
    const t = setTimeout(() => setState((s) => (s.q === draft.trim() ? s : { ...s, q: draft.trim() })), 300);
    return () => clearTimeout(t);
  }, [draft]);

  // Keep the address bar shareable without a server round-trip.
  React.useEffect(() => {
    const qs = toParams(state, { includeTab: true }).toString();
    window.history.replaceState(null, '', `/search${qs ? `?${qs}` : ''}`);
  }, [state]);

  const params = toParams(state).toString();
  const facets = useQuery({ queryKey: ['search-facets'], queryFn: () => api<{ speakers: string[]; tags: string[] }>('/api/search/facets'), staleTime: 60_000 });
  const results = useQuery({
    queryKey: ['search', params],
    queryFn: () => api<SearchResponse>(`/api/search?${params}`),
    enabled: state.tab === 'results' && !!state.q,
    placeholderData: (prev) => prev,
  });

  const activeFilters = state.sources.length + state.kinds.length + state.tags.length + (state.from ? 1 : 0) + (state.to ? 1 : 0) + (state.speaker ? 1 : 0);
  const clearFilters = () => set({ sources: [], kinds: [], tags: [], from: '', to: '', speaker: '' });

  return (
    <div className="flex flex-col gap-5">
      <form
        role="search"
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          set({ q: draft.trim() });
        }}
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-fg-3" aria-hidden />
          <Input
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Search titles, transcripts, notes, actions…"
            aria-label="Search meetings"
            className="h-12 rounded-full pl-12 text-[16px]"
            maxLength={200}
            autoFocus={!initial.q}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MatchToggle value={state.mode} onChange={(mode) => set({ mode })} />
          {state.tab !== 'passages' && state.tab !== 'thoughts' && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              icon={<SlidersHorizontal className="size-4" />}
              aria-expanded={filtersOpen}
              aria-controls="search-filters"
              onClick={() => setFiltersOpen((o) => !o)}
            >
              Filters{activeFilters ? ` (${activeFilters})` : ''}
            </Button>
          )}
          {activeFilters > 0 && (
            <Button type="button" size="sm" variant="ghost" icon={<X className="size-4" />} onClick={clearFilters}>
              Clear filters
            </Button>
          )}
          <span className="ml-auto inline-flex items-center gap-1.5 text-[12.5px] text-fg-2">
            <Sparkles className="size-3.5" aria-hidden /> Keyword search is free — it never uses AI credits.
          </span>
        </div>
      </form>

      {state.meetingId && (
        <Banner
          tone="info"
          title={`Searching in “${scopedMeetingTitle ?? 'this meeting'}”`}
          action={
            <Button size="sm" variant="secondary" onClick={() => set({ meetingId: null })}>
              Search all meetings
            </Button>
          }
        />
      )}

      {filtersOpen && state.tab !== 'passages' && state.tab !== 'thoughts' && (
        <Card id="search-filters" className="flex flex-col gap-5 p-5">
          <div role="group" aria-labelledby="f-source" className="flex flex-col gap-2">
            <div id="f-source" className="label-caps">
              Source
            </div>
            <div className="flex flex-wrap gap-2">
              {SEARCH_SOURCES.map((s) => (
                <Chip key={s.value} selected={state.sources.includes(s.value)} onClick={() => set({ sources: toggle(state.sources, s.value) })}>
                  {s.label}
                </Chip>
              ))}
            </div>
          </div>
          <div role="group" aria-labelledby="f-kind" className="flex flex-col gap-2">
            <div id="f-kind" className="label-caps">
              Look in
            </div>
            <div className="flex flex-wrap gap-2">
              {SEARCH_KINDS.map((k) => (
                <Chip key={k.value} selected={state.kinds.includes(k.value)} onClick={() => set({ kinds: toggle(state.kinds, k.value) })}>
                  {k.label}
                </Chip>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="From" htmlFor="f-from">
              <Input id="f-from" type="date" value={state.from} onChange={(e) => set({ from: e.target.value })} />
            </Field>
            <Field label="To" htmlFor="f-to">
              <Input id="f-to" type="date" value={state.to} onChange={(e) => set({ to: e.target.value })} />
            </Field>
            <Field label="Speaker" htmlFor="f-speaker" hint={facets.data && !facets.data.speakers.length ? 'Name speakers in a meeting to filter by them.' : undefined}>
              <Select id="f-speaker" value={state.speaker} onChange={(e) => set({ speaker: e.target.value })}>
                <option value="">Anyone</option>
                {(facets.data?.speakers ?? []).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          {(facets.data?.tags.length ?? 0) > 0 && (
            <div role="group" aria-labelledby="f-tags" className="flex flex-col gap-2">
              <div id="f-tags" className="label-caps">
                Tags
              </div>
              <div className="flex flex-wrap gap-2">
                {facets.data!.tags.map((t) => (
                  <Chip key={t} selected={state.tags.includes(t)} onClick={() => set({ tags: toggle(state.tags, t) })}>
                    #{t}
                  </Chip>
                ))}
              </div>
            </div>
          )}
          <p className="text-[12.5px] text-fg-2">Local Only meetings are never searched here — they stay on the device that recorded them.</p>
        </Card>
      )}

      <SegmentedTabs<SearchTab>
        ariaLabel="Search views"
        value={state.tab}
        onChange={(tab) => set({ tab })}
        tabs={[
          { value: 'results', label: 'Meetings' },
          { value: 'timeline', label: 'Topic timeline' },
          { value: 'passages', label: 'Saved passages' },
          { value: 'thoughts', label: 'My Thoughts' },
        ]}
      />

      <div role="tabpanel" aria-label={state.tab}>
        {state.tab === 'results' && <Results state={state} query={results} onSearchMeeting={(id) => set({ meetingId: id })} />}
        {state.tab === 'timeline' && <TopicTimeline params={params} query={state.q} />}
        {state.tab === 'passages' && <SavedPassages />}
        {state.tab === 'thoughts' && <ThoughtsResults query={state.q} mode={state.mode} />}
      </div>
    </div>
  );
}

function Results({ state, query, onSearchMeeting }: { state: SearchState; query: ReturnType<typeof useQuery<SearchResponse>>; onSearchMeeting: (id: string) => void }) {
  if (!state.q)
    return (
      <EmptyState
        icon={<Search className="size-5" />}
        title="Search everything you've recorded"
        description="Titles, transcripts, notes, saved passages, photo text and actions. Use Exact phrase for word-for-word matches, and the topic timeline to see how a subject evolved."
      />
    );
  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
    );
  }
  if (query.isError) return <Banner tone="danger" title="Search failed">{(query.error as Error).message}</Banner>;
  const data = query.data!;
  return (
    <div className={cn('flex flex-col gap-4', query.isFetching && 'opacity-70 transition-opacity')}>
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-fg-2" aria-live="polite">
        <span>
          {data.totalHits === 0 ? 'No matches' : `${data.truncated ? `${data.totalHits}+` : data.totalHits} ${data.totalHits === 1 ? 'match' : 'matches'} in ${data.groups.length} ${data.groups.length === 1 ? 'place' : 'places'}`}
        </span>
        {data.updating > 0 && <Pill tone="progress">Updating the index for {data.updating} meeting{data.updating === 1 ? '' : 's'} — results may lag briefly</Pill>}
      </div>
      {data.totalHits === 0 && (
        <EmptyState
          icon={<Search className="size-5" />}
          title={`Nothing matches “${data.query}”`}
          description={state.mode === 'exact' ? 'Exact phrase needs these words in this order. Try Approximate matching.' : 'Check the spelling, remove filters, or try fewer words.'}
        />
      )}
      {data.groups.map((g) => (
        <Card key={`${g.meetingId ?? 'none'}:${g.hits[0]?.docId}`} as="section" aria-label={g.meetingTitle}>
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-divider px-5 py-4">
            <div className="min-w-0">
              <Link href={g.href} className="block truncate text-[15px] font-semibold hover:underline">
                {g.meetingTitle}
              </Link>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-fg-2">
                {g.at && <span>{formatDateTime(g.at, { dateStyle: 'medium' })}</span>}
                {g.source && <span>· {SOURCE_LABEL[g.source] ?? g.source}</span>}
              </div>
            </div>
            {g.shared && <Pill tone="info">Shared with me</Pill>}
          </div>
          <ul className="divide-y divide-divider">
            {g.hits.map((h) => (
              <HitRow key={`${h.docKind}:${h.docId}`} hit={h} meetingId={g.meetingId} query={data.query} shared={g.shared} groupHref={g.href} />
            ))}
          </ul>
          {g.moreInMeeting > 0 && g.meetingId && !state.meetingId && (
            <div className="border-t border-divider px-5 py-3">
              <Button size="sm" variant="ghost" onClick={() => onSearchMeeting(g.meetingId!)}>
                {g.moreInMeeting} more in this meeting
              </Button>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
