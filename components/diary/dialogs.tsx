'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { patch, post, ApiClientError } from '@/lib/api';
import { formatClock } from '@/lib/format';
import { Banner, Button, Dialog, Field, Input, Spinner, Textarea, useToast } from '@/components/ui';
import { parseClock, type Thought } from './diary-api';

const errText = (err: unknown) => (err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');

/** Mount a dialog's body only while it is open, so its form starts from the current note every time. */
function whenOpen<P extends { open: boolean }>(Body: React.ComponentType<P>) {
  function Gated(props: P) {
    return props.open ? <Body {...props} /> : null;
  }
  return Gated;
}

export const EditThoughtDialog = whenOpen(EditThoughtDialogBody);
function EditThoughtDialogBody({ open, thought, categories, onClose }: { open: boolean; thought: Thought; categories: string[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [title, setTitle] = React.useState(thought.title ?? '');
  const [body, setBody] = React.useState(thought.body);
  const [category, setCategory] = React.useState(thought.category ?? '');
  const [clock, setClock] = React.useState(thought.tMs != null ? formatClock(thought.tMs) : '');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const ids = React.useId();
  const tMs = parseClock(clock);

  async function save() {
    if (Number.isNaN(tMs)) {
      setError('Use a time like 12:30 or 1:02:15.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await patch(`/api/thoughts/${thought.id}`, {
        title: title || null,
        body,
        category: category || null,
        ...(thought.meetingId ? { tMs } : {}),
      });
      qc.invalidateQueries({ queryKey: ['diary'] });
      onClose();
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }

  async function unlink() {
    setBusy(true);
    try {
      await patch(`/api/thoughts/${thought.id}`, { meetingId: null });
      qc.invalidateQueries({ queryKey: ['diary'] });
      onClose();
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title="Edit thought"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} disabled={!body.trim() && !title.trim()} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <Banner tone="danger">{error}</Banner>}
        <Field label="Title" htmlFor={`${ids}-t`}>
          <Input id={`${ids}-t`} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
        </Field>
        <Field label="Thought" htmlFor={`${ids}-b`}>
          <Textarea id={`${ids}-b`} value={body} onChange={(e) => setBody(e.target.value)} rows={8} maxLength={20_000} />
        </Field>
        <Field label="Category" htmlFor={`${ids}-c`}>
          <Input id={`${ids}-c`} value={category} onChange={(e) => setCategory(e.target.value)} maxLength={40} list={`${ids}-cl`} />
        </Field>
        <datalist id={`${ids}-cl`}>
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        {thought.meetingId && (
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-40">
              <Field label="Timestamp" htmlFor={`${ids}-k`} error={Number.isNaN(tMs) ? 'Invalid time' : undefined}>
                <Input id={`${ids}-k`} value={clock} onChange={(e) => setClock(e.target.value)} placeholder="mm:ss" inputMode="numeric" />
              </Field>
            </div>
            <Button variant="ghost" size="sm" onClick={unlink} disabled={busy}>
              Unlink from {thought.meetingTitle ?? 'meeting'}
            </Button>
          </div>
        )}
      </div>
    </Dialog>
  );
}

function defaultLocal(daysAhead = 1, hour = 9) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** APP07-F024: convert to a personal reminder, a follow-up, or an individual action. */
export const ConvertDialog = whenOpen(ConvertDialogBody);
function ConvertDialogBody({ open, mode, thought, onClose }: { open: boolean; mode: 'reminder' | 'follow_up' | 'action'; thought: Thought; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [when, setWhen] = React.useState(() => defaultLocal());
  const [label, setLabel] = React.useState('');
  const [title, setTitle] = React.useState(() => thought.title || (thought.body.split('\n').find((l) => l.trim()) ?? '').slice(0, 200));
  const [due, setDue] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const ids = React.useId();

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      if (mode === 'action') {
        const dueAt = due ? new Date(`${due}T17:00`).getTime() : null;
        await post(`/api/thoughts/${thought.id}/convert`, { to: 'action', title, dueAt, dueText: due || null });
        toast('Added to Action Center as a personal action.', 'success');
      } else {
        const remindAt = new Date(when).getTime();
        if (!Number.isFinite(remindAt)) throw new Error('Pick a date and time.');
        await post(`/api/thoughts/${thought.id}/convert`, { to: mode, remindAt, label: label || null });
        toast(mode === 'follow_up' ? 'Follow-up scheduled.' : 'Reminder set.', 'success');
      }
      qc.invalidateQueries({ queryKey: ['diary'] });
      onClose();
    } catch (err) {
      setError(err instanceof Error && !(err instanceof ApiClientError) ? err.message : errText(err));
    } finally {
      setBusy(false);
    }
  }

  const heading = { reminder: 'Remind me', follow_up: 'Add a follow-up', action: 'Convert to action' }[mode];
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={heading}
      description={
        mode === 'action'
          ? 'Creates a personal action in Action Center (Needs Review), owned by you. It stays private — it’s never added to the meeting’s shared actions. Your thought is kept.'
          : 'You’ll get an in-app notification (and push, if enabled) at this time. Your thought itself is never shown in the notification.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} disabled={mode === 'action' ? !title.trim() : !when} onClick={submit}>
            {mode === 'action' ? 'Create action' : 'Schedule'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <Banner tone="danger">{error}</Banner>}
        {mode === 'action' ? (
          <>
            <Field label="Action title" htmlFor={`${ids}-title`}>
              <Input id={`${ids}-title`} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
            </Field>
            <Field label="Due date (optional)" htmlFor={`${ids}-due`}>
              <Input id={`${ids}-due`} type="date" value={due} onChange={(e) => setDue(e.target.value)} />
            </Field>
          </>
        ) : (
          <>
            <Field label="When" htmlFor={`${ids}-when`}>
              <Input id={`${ids}-when`} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </Field>
            <Field
              label={mode === 'follow_up' ? 'Follow up on (optional)' : 'Notification text (optional)'}
              htmlFor={`${ids}-label`}
              hint="Shown in the notification, so keep it non-sensitive. Leave blank for a generic message."
            >
              <Input id={`${ids}-label`} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={140} placeholder={mode === 'follow_up' ? 'e.g. Check in with Sam' : 'e.g. Review my notes'} />
            </Field>
          </>
        )}
      </div>
    </Dialog>
  );
}

interface Estimate {
  available: boolean;
  hint?: string;
  noteCount: number;
  wallet?: 'pro' | 'byok';
  unit?: 'credits' | 'tokens' | 'audio_seconds';
  amount?: number;
  withinBudget?: boolean;
  reasons?: string[];
}

const ACTIONS = {
  organise: { title: 'Organise with AI', verb: 'Organise', text: 'Groups the selected thoughts into themed notes.' },
  summarise: { title: 'Summarise with AI', verb: 'Summarise', text: 'Writes one summary note of the selected thoughts.' },
  rewrite: { title: 'Rewrite with AI', verb: 'Rewrite', text: 'Rewrites each selected thought for clarity.' },
} as const;

/**
 * Optional AI organise / summarise / rewrite (APP07-F024). Explicit action; the cost estimate is shown
 * first (X-15); results are saved as new notes and the originals are kept.
 */
export function AiAssistDialog({ open, action, noteIds, onClose, onDone }: { open: boolean; action: keyof typeof ACTIONS; noteIds: string[]; onClose: () => void; onDone: (created: Thought[]) => void }) {
  const qc = useQueryClient();
  const [running, setRunning] = React.useState(false);
  const [runError, setError] = React.useState<string | null>(null);
  const abort = React.useRef<AbortController | null>(null);
  // Free pre-call estimate (no provider call); always fresh for the current selection.
  const estimate = useQuery({
    queryKey: ['diary', 'ai-estimate', action, noteIds.join(',')],
    queryFn: () => post<{ estimate: Estimate }>('/api/diary/ai', { mode: 'estimate', action, noteIds }).then((r) => r.estimate),
    enabled: open,
    gcTime: 0,
    staleTime: 0,
    retry: false,
  });
  const est = estimate.data ?? null;
  const loading = estimate.isLoading;
  const error = runError ?? (estimate.error ? errText(estimate.error) : null);

  async function run() {
    setRunning(true);
    setError(null);
    abort.current = new AbortController();
    try {
      const r = await fetch('/api/diary/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'run', action, noteIds, approved: true }),
        credentials: 'same-origin',
        signal: abort.current.signal,
      });
      const j = (await r.json().catch(() => null)) as { created?: Thought[]; error?: { message?: string } } | null;
      if (!r.ok) throw new Error(j?.error?.message ?? 'The AI request failed. Your notes are unchanged.');
      qc.invalidateQueries({ queryKey: ['diary'] });
      onDone(j?.created ?? []);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setError((err as Error).message);
    } finally {
      setRunning(false);
      abort.current = null;
    }
  }

  const meta = ACTIONS[action];
  const cost = est?.available ? (est.unit === 'credits' ? `about ${est.amount} credits from your Pro allowance` : `about ${est.amount?.toLocaleString()} tokens on your own API key`) : null;
  return (
    <Dialog
      open={open}
      onClose={() => {
        abort.current?.abort();
        onClose();
      }}
      title={meta.title}
      description={`${meta.text} Results are saved as new notes — your originals don’t change.`}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              abort.current?.abort();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button variant="primary" icon={<Sparkles className="size-4" aria-hidden />} loading={running} disabled={!est?.available || loading} onClick={run}>
            {meta.verb} {noteIds.length} {noteIds.length === 1 ? 'note' : 'notes'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3" aria-live="polite">
        {loading && (
          <p className="flex items-center gap-2 text-[14px] text-fg-2">
            <Spinner className="size-4" label="Calculating estimate" /> Calculating estimate…
          </p>
        )}
        {error && <Banner tone="danger">{error}</Banner>}
        {est && !est.available && (
          <Banner tone="warning" title="AI isn’t set up">
            {est.hint}
          </Banner>
        )}
        {est?.available && (
          <>
            <div className="rounded-2xl bg-surface-2 p-4 text-[14px]">
              <p>
                Estimated cost: <strong>{cost}</strong>.
              </p>
              <p className="mt-1 text-[12.5px] text-fg-2">This is an estimate; the actual amount is recorded in Plan & usage. Your private notes are sent to the AI provider only for this request.</p>
            </div>
            {!est.withinBudget && est.reasons?.length ? (
              <Banner tone="warning" title="Over a budget you set">
                {est.reasons.join(' ')} Running now counts as your approval.
              </Banner>
            ) : null}
          </>
        )}
        {running && <p className="text-[13px] text-fg-2">Working… this can take a little while.</p>}
      </div>
    </Dialog>
  );
}
