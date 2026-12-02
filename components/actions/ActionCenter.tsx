'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckSquare, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Banner, Button, Card, Chip, EmptyState, Field, Input, SegmentedTabs, Select, Skeleton, useToast } from '@/components/ui';
import { MACHINES, stateLabel } from '@/lib/states';
import { SEARCH_SOURCES } from '@/components/search/model';
import { ACTION_CATEGORIES, type ActionView } from './model';
import { ActionCard } from './ActionCard';
import { ActionDetail } from './ActionDetail';
import { NewActionDialog } from './NewActionDialog';
import { BriefingCard } from './BriefingCard';

type View = 'attention' | 'open' | 'closed' | 'all';

interface ListResponse {
  items: ActionView[];
  total: number;
  counts: { attention: number; open: number; closed: number; all: number; byCategory: Record<string, number> };
  facets: { meetings: { id: string; title: string }[]; clients: string[]; projects: string[]; sources: string[] };
}

interface Filters {
  category: string;
  meetingId: string;
  client: string;
  project: string;
  source: string;
  priority: string;
  due: string;
  status: string;
  q: string;
}

const EMPTY: Filters = { category: '', meetingId: '', client: '', project: '', source: '', priority: '', due: '', status: '', q: '' };
const SOURCE_LABEL = Object.fromEntries(SEARCH_SOURCES.map((s) => [s.value, s.label]));

/**
 * Unified AI Action and Follow-Up Center (APP01-F052): one centre for attended, bot-attended and
 * imported meetings; My Attention Required; categories; status machine; evidence; filters; drafts that
 * are never sent; protected owners; Personal Follow-Up Briefing.
 */
export function ActionCenter({ meetingId, initialView, focusId }: { meetingId?: string; initialView?: View; focusId?: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [view, setView] = React.useState<View>(initialView ?? (meetingId ? 'open' : 'attention'));
  const [filters, setFilters] = React.useState<Filters>(EMPTY);
  const [qDraft, setQDraft] = React.useState('');
  const [showFilters, setShowFilters] = React.useState(false);
  const [openItem, setOpenItem] = React.useState<{ id: string; tab?: string } | null>(focusId ? { id: focusId } : null);
  const [creating, setCreating] = React.useState(false);
  const set = (p: Partial<Filters>) => setFilters((f) => ({ ...f, ...p }));

  React.useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.q === qDraft.trim() ? f : { ...f, q: qDraft.trim() })), 300);
    return () => clearTimeout(t);
  }, [qDraft]);

  const params = new URLSearchParams({ view });
  for (const [k, v] of Object.entries(filters)) if (v) params.set(k, v);
  if (meetingId) params.set('meetingId', meetingId);
  const list = useQuery({ queryKey: ['actions', 'list', params.toString()], queryFn: () => api<ListResponse>(`/api/actions?${params}`), placeholderData: (p) => p });

  const mutate = useMutation({
    mutationFn: (m: { id: string; kind: 'accept' } | { id: string; kind: 'status'; to: string }) =>
      m.kind === 'accept' ? post(`/api/actions/${m.id}/accept`) : post(`/api/actions/${m.id}/status`, { to: m.to }),
    onSuccess: (_d, m) => {
      qc.invalidateQueries({ queryKey: ['actions'] });
      qc.invalidateQueries({ queryKey: ['action', m.id] });
      toast(m.kind === 'accept' ? 'Accepted — it’s now your commitment' : `Marked as ${stateLabel('action', m.to).label}`, 'success');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });

  const data = list.data;
  const activeFilters = Object.entries(filters).filter(([k, v]) => v && k !== 'category' && k !== 'q').length;

  return (
    <div className="flex flex-col gap-5">
      {!meetingId && <BriefingCard />}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedTabs<View>
            ariaLabel="Action views"
            value={view}
            onChange={setView}
            className="min-w-0 flex-1"
            tabs={[
              { value: 'attention', label: 'My Attention Required', count: data?.counts.attention },
              { value: 'open', label: 'All open', count: data?.counts.open },
              { value: 'closed', label: 'Done & dismissed', count: data?.counts.closed },
              { value: 'all', label: 'Everything', count: data?.counts.all },
            ]}
          />
          <Button variant="primary" size="md" icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
            New action
          </Button>
        </div>

        <div role="group" aria-label="Category" className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
          <Chip selected={!filters.category} onClick={() => set({ category: '' })}>
            All categories
          </Chip>
          {ACTION_CATEGORIES.map((c) => (
            <Chip key={c.key} selected={filters.category === c.key} onClick={() => set({ category: filters.category === c.key ? '' : c.key })} className="shrink-0">
              {c.label}
              {data?.counts.byCategory[c.key] ? <span className="rounded-full bg-surface-2 px-1.5 text-[11px] text-fg-2">{data.counts.byCategory[c.key]}</span> : null}
            </Chip>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-52 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden />
            <Input value={qDraft} onChange={(e) => setQDraft(e.target.value)} placeholder="Filter by words" aria-label="Filter actions by words" className="pl-10" />
          </div>
          <Button variant="ghost" size="sm" icon={<SlidersHorizontal className="size-4" />} aria-expanded={showFilters} aria-controls="action-filters" onClick={() => setShowFilters((s) => !s)}>
            Filters{activeFilters ? ` (${activeFilters})` : ''}
          </Button>
          {(activeFilters > 0 || filters.category || filters.q) && (
            <Button
              variant="ghost"
              size="sm"
              icon={<X className="size-4" />}
              onClick={() => {
                setFilters(EMPTY);
                setQDraft('');
              }}
            >
              Clear
            </Button>
          )}
        </div>

        {showFilters && data && (
          <Card id="action-filters" className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
            {!meetingId && (
              <Field label="Meeting" htmlFor="af-meeting">
                <Select id="af-meeting" value={filters.meetingId} onChange={(e) => set({ meetingId: e.target.value })}>
                  <option value="">Any meeting</option>
                  {data.facets.meetings.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Client" htmlFor="af-client" hint={!data.facets.clients.length ? 'Set a client on a meeting to filter by it.' : undefined}>
              <Select id="af-client" value={filters.client} onChange={(e) => set({ client: e.target.value })}>
                <option value="">Any client</option>
                {data.facets.clients.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Project" htmlFor="af-project">
              <Select id="af-project" value={filters.project} onChange={(e) => set({ project: e.target.value })}>
                <option value="">Any project</option>
                {data.facets.projects.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            {!meetingId && (
              <Field label="Source" htmlFor="af-source">
                <Select id="af-source" value={filters.source} onChange={(e) => set({ source: e.target.value })}>
                  <option value="">Any source</option>
                  {data.facets.sources.map((s) => (
                    <option key={s} value={s}>
                      {SOURCE_LABEL[s] ?? s}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Priority" htmlFor="af-priority" hint="Matches stated urgency or AI-suggested priority.">
              <Select id="af-priority" value={filters.priority} onChange={(e) => set({ priority: e.target.value })}>
                <option value="">Any priority</option>
                <option value="urgent">Stated as urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium / normal</option>
                <option value="low">Low</option>
              </Select>
            </Field>
            <Field label="Due" htmlFor="af-due">
              <Select id="af-due" value={filters.due} onChange={(e) => set({ due: e.target.value })}>
                <option value="">Any time</option>
                <option value="overdue">Overdue</option>
                <option value="today">Due today</option>
                <option value="week">Next 7 days</option>
                <option value="none">No due date</option>
              </Select>
            </Field>
            <Field label="Status" htmlFor="af-status">
              <Select id="af-status" value={filters.status} onChange={(e) => set({ status: e.target.value })}>
                <option value="">Any status</option>
                {Object.keys(MACHINES.action.states).map((s) => (
                  <option key={s} value={s}>
                    {stateLabel('action', s).label}
                  </option>
                ))}
              </Select>
            </Field>
          </Card>
        )}
      </div>

      {list.isLoading && (
        <div className="flex flex-col gap-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      )}
      {list.isError && <Banner tone="danger" title="The Action Center couldn't load">{(list.error as Error).message}</Banner>}
      {data && data.items.length === 0 && (
        <EmptyState
          icon={<CheckSquare className="size-5" />}
          title={view === 'attention' ? 'Nothing needs your attention' : 'No items here'}
          description={
            data.counts.all === 0
              ? 'Questions, decisions, approvals and actions from your meetings appear here once notes are generated. You can also add your own.'
              : 'Try another view or clear the filters.'
          }
        />
      )}
      {data && data.items.length > 0 && (
        <ul className="flex flex-col gap-3" aria-label="Action items">
          {data.items.map((item) => (
            <li key={item.id}>
              <ActionCard
                item={item}
                showMeeting={!meetingId}
                highlighted={item.id === focusId}
                busy={mutate.isPending && mutate.variables?.id === item.id}
                onOpen={(tab) => setOpenItem({ id: item.id, tab })}
                onAccept={() => mutate.mutate({ id: item.id, kind: 'accept' })}
                onTransition={(to) => mutate.mutate({ id: item.id, kind: 'status', to })}
              />
            </li>
          ))}
          {data.total > data.items.length && <li className="text-[12.5px] text-fg-2">Showing {data.items.length} of {data.total}. Narrow the filters to see the rest.</li>}
        </ul>
      )}

      {openItem && <ActionDetail actionId={openItem.id} initialTab={openItem.tab} onClose={() => setOpenItem(null)} />}
      {creating && <NewActionDialog open onClose={() => setCreating(false)} meetingId={meetingId} meetings={data?.facets.meetings ?? []} />}
    </div>
  );
}
