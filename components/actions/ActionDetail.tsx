'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Play } from 'lucide-react';
import { api, patch, ApiClientError } from '@/lib/api';
import { formatClock, formatDateTime } from '@/lib/format';
import { stateLabel } from '@/lib/states';
import { Banner, Button, Dialog, Field, Input, SegmentedTabs, Select, Skeleton, StatusBadge, Textarea, useToast } from '@/components/ui';
import { ACTION_CATEGORIES, categoryLabel, type ActionCategory, type ActionView } from './model';
import { DraftPanel, type DraftView } from './DraftPanel';
import { ReassignPanel } from './ReassignPanel';

type Tab = 'overview' | 'draft' | 'owner' | 'note' | 'history';

interface Detail {
  action: ActionView;
  events: { id: string; kind: string; data: Record<string, unknown> | null; at: number; byMe: boolean }[];
  draft: DraftView | null;
  note: { id: string; body: string; updatedAt: number } | null;
}

function eventText(e: Detail['events'][number]) {
  const d = e.data ?? {};
  switch (e.kind) {
    case 'created':
      return 'Created by you';
    case 'accepted':
      return 'You accepted this commitment';
    case 'status':
      return `Status: ${stateLabel('action', String(d.from)).label} → ${stateLabel('action', String(d.to)).label}`;
    case 'edited':
      return `Edited (${(d.fields as string[] | undefined)?.map((f) => f.replace('_', ' ')).join(', ') ?? 'details'})`;
    case 'draft_generated':
      return 'AI draft prepared';
    case 'draft_saved':
      return 'Draft saved';
    case 'draft_copied':
      return 'Draft copied by you';
    case 'draft_opened_in_mail':
      return 'Draft opened in your email app';
    case 'reassignment_requested':
      return 'Owner change requested';
    case 'reassigned':
      return 'Owner changed (authorised by you)';
    case 'reassignment_cancelled':
      return 'Owner change cancelled';
    case 'note_saved':
      return 'Personal note updated';
    default:
      return e.kind;
  }
}

const toDateInput = (ms: number | null) => (ms ? new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 10) : '');
const fromDateInput = (v: string) => (v ? new Date(`${v}T17:00:00`).getTime() : null);

export function ActionDetail({ actionId, initialTab = 'overview', onClose }: { actionId: string; initialTab?: string; onClose: () => void }) {
  const [tab, setTab] = React.useState<Tab>((['overview', 'draft', 'owner', 'note', 'history'] as Tab[]).includes(initialTab as Tab) ? (initialTab as Tab) : 'overview');
  const q = useQuery({ queryKey: ['action', actionId], queryFn: () => api<Detail>(`/api/actions/${actionId}`) });
  const a = q.data?.action;
  return (
    <Dialog open onClose={onClose} size="lg" title={a ? a.title : 'Action'} description={a ? categoryLabel(a.category) : undefined}>
      {q.isLoading && <Skeleton className="h-48 w-full" />}
      {q.isError && <Banner tone="danger" title="This item couldn't load">{(q.error as Error).message}</Banner>}
      {q.data && a && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge machine="action" state={a.status} />
            {a.meeting && (
              <Link href={`/meetings/${a.meeting.id}`} className="text-[13px] text-accent-fg hover:underline">
                {a.meeting.title}
              </Link>
            )}
          </div>
          <SegmentedTabs<Tab>
            ariaLabel="Action sections"
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'overview', label: 'Overview' },
              { value: 'draft', label: 'Draft' },
              { value: 'owner', label: 'Owner' },
              { value: 'note', label: 'My note' },
              { value: 'history', label: 'History' },
            ]}
          />
          <div role="tabpanel" aria-label={tab}>
            {tab === 'overview' && <Overview action={a} />}
            {tab === 'draft' && <DraftPanel key={q.data.draft?.versionId ?? 'none'} actionId={a.id} title={a.title} draft={q.data.draft} />}
            {tab === 'owner' && <ReassignPanel action={a} />}
            {tab === 'note' && <NotePanel actionId={a.id} note={q.data.note} />}
            {tab === 'history' && (
              <ol className="flex flex-col gap-2 text-[13.5px]">
                {q.data.events.map((e) => (
                  <li key={e.id} className="flex flex-wrap gap-x-2">
                    <span className="tabular text-fg-2">{formatDateTime(e.at)}</span>
                    <span>{eventText(e)}</span>
                  </li>
                ))}
                {!q.data.events.length && <li className="text-fg-2">No changes yet. This item was found in the meeting{a.origin === 'ai' ? ' by AI' : ''}.</li>}
              </ol>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}

function Overview({ action }: { action: ActionView }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [title, setTitle] = React.useState(action.title);
  const [detail, setDetail] = React.useState(action.detail ?? '');
  const [due, setDue] = React.useState(toDateInput(action.dueAt));
  const [category, setCategory] = React.useState<ActionCategory>(action.category);
  const [busy, setBusy] = React.useState(false);
  const dirty = title !== action.title || detail !== (action.detail ?? '') || due !== toDateInput(action.dueAt) || category !== action.category;
  async function save() {
    setBusy(true);
    try {
      await patch(`/api/actions/${action.id}`, {
        ...(title !== action.title ? { title } : {}),
        ...(detail !== (action.detail ?? '') ? { detail: detail || null } : {}),
        ...(due !== toDateInput(action.dueAt) ? { dueAt: fromDateInput(due) } : {}),
        ...(category !== action.category ? { category } : {}),
      });
      qc.invalidateQueries({ queryKey: ['action', action.id] });
      qc.invalidateQueries({ queryKey: ['actions'] });
      toast('Saved');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not save', 'danger');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <Field label="Title" htmlFor={`t-${action.id}`}>
          <Input id={`t-${action.id}`} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} />
        </Field>
        <Field label="Details" htmlFor={`d-${action.id}`}>
          <Textarea id={`d-${action.id}`} rows={3} value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={4000} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Due date" htmlFor={`due-${action.id}`} hint={action.dueText ? `Said in the meeting: “${action.dueText}”` : undefined}>
            <Input id={`due-${action.id}`} type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </Field>
          <Field label="Category" htmlFor={`c-${action.id}`}>
            <Select id={`c-${action.id}`} value={category} onChange={(e) => setCategory(e.target.value as ActionCategory)}>
              {ACTION_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div>
          <Button variant="primary" onClick={save} disabled={!dirty || !title.trim()} loading={busy}>
            Save changes
          </Button>
        </div>
        <p className="text-[12.5px] text-fg-2">To change who owns this item, use the Owner tab — it’s a separate step you confirm.</p>
      </div>
      <div className="flex flex-col gap-2">
        <h4 className="label-caps">Evidence</h4>
        {!action.evidence.length && <p className="text-[13px] text-fg-2">{action.origin === 'manual' ? 'You added this item yourself.' : 'No transcript evidence was attached.'}</p>}
        {action.evidence.map((e, i) => (
          <figure key={i} className="rounded-2xl bg-surface-2 px-4 py-3">
            <blockquote className="text-[13.5px]">{e.excerpt ? `“${e.excerpt}”` : 'The transcript changed since this was found.'}</blockquote>
            <figcaption className="mt-1 flex flex-wrap gap-x-2 text-[12.5px] text-fg-2">
              {e.speaker && <span>{e.speaker}</span>}
              {e.href && e.startMs != null && (
                <Link href={e.href} className="inline-flex min-h-8 items-center gap-1 font-medium text-accent-fg hover:underline">
                  <Play className="size-3" aria-hidden /> Play from {formatClock(e.startMs)}
                </Link>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="text-[12.5px] text-fg-2">
        {action.statedUrgency ? `Urgency stated in the meeting: ${action.statedUrgency}. ` : 'No urgency was stated in the meeting. '}
        {action.aiPriority ? `AI-suggested priority: ${action.aiPriority} (a suggestion, not something anyone said).` : ''}
      </div>
    </div>
  );
}

function NotePanel({ actionId, note }: { actionId: string; note: Detail['note'] }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [body, setBody] = React.useState(note?.body ?? '');
  const [busy, setBusy] = React.useState(false);
  async function save() {
    setBusy(true);
    try {
      await api(`/api/actions/${actionId}/note`, { method: 'PUT', json: { body } });
      qc.invalidateQueries({ queryKey: ['action', actionId] });
      qc.invalidateQueries({ queryKey: ['actions'] });
      toast(body.trim() ? 'Note saved' : 'Note removed');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not save the note', 'danger');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-3">
      <Field label="Personal note" htmlFor={`note-${actionId}`} hint="Only you can see this. It's never shared, exported to recipients or given to AI tools.">
        <Textarea id={`note-${actionId}`} rows={6} value={body} onChange={(e) => setBody(e.target.value)} maxLength={10000} />
      </Field>
      <div className="flex items-center gap-3">
        <Button variant="primary" onClick={save} loading={busy} disabled={body === (note?.body ?? '')} icon={<Lock className="size-4" />}>
          Save note
        </Button>
        {note && <span className="text-[12.5px] text-fg-2">Last saved {formatDateTime(note.updatedAt)}</span>}
      </div>
    </div>
  );
}
