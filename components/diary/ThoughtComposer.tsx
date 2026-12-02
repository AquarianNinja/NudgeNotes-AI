'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { formatClock } from '@/lib/format';
import { smartInsert } from '@/lib/text/smart-spacing';
import { Banner, Button, Card, Field, Input, Select } from '@/components/ui';
import { DictationButton } from './DictationButton';
import { parseClock, type Thought } from './diary-api';

/**
 * Write a thought by typing or dictation (APP07-F024). Standalone, or linked to one of your meetings with
 * an optional timestamp. Dictated text is inserted at the cursor with smart spacing (APP01-F038).
 */
export function ThoughtComposer({
  fixedMeetingId,
  categories = [],
  onCreated,
  compact,
}: {
  fixedMeetingId?: string;
  categories?: string[];
  onCreated?: (t: Thought) => void;
  compact?: boolean;
}) {
  const qc = useQueryClient();
  const [title, setTitle] = React.useState('');
  const [body, setBody] = React.useState('');
  const [category, setCategory] = React.useState('');
  const [meetingId, setMeetingId] = React.useState(fixedMeetingId ?? '');
  const [clock, setClock] = React.useState('');
  const [dictated, setDictated] = React.useState(false);
  const [dictating, setDictating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const bodyRef = React.useRef<HTMLTextAreaElement>(null);
  const ids = React.useId();
  const meetings = useQuery({
    queryKey: ['meetings', 'diary-picker'],
    queryFn: () => api<{ items: { id: string; title: string; durationMs: number }[] }>('/api/meetings?limit=100'),
    enabled: !fixedMeetingId,
  });

  const tMs = parseClock(clock);
  const clockInvalid = Number.isNaN(tMs);

  function insertDictation(text: string) {
    const el = bodyRef.current;
    const cursor = el && document.activeElement === el ? el.selectionStart : body.length;
    const r = smartInsert(body, text, cursor);
    setBody(r.text);
    setDictated(true);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(r.cursor, r.cursor);
    });
  }

  async function save(e?: React.FormEvent) {
    e?.preventDefault();
    if (!body.trim() && !title.trim()) return;
    if (clockInvalid) {
      setError('Use a time like 12:30 or 1:02:15.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await post<{ item: Thought }>('/api/thoughts', {
        body,
        title: title || null,
        category: category || null,
        meetingId: meetingId || null,
        tMs: meetingId ? tMs : null,
        source: dictated ? 'dictated' : 'typed',
      });
      setTitle('');
      setBody('');
      setClock('');
      setDictated(false);
      qc.invalidateQueries({ queryKey: ['diary'] });
      onCreated?.(r.item);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Couldn’t save. Your text is still here — try again.');
    } finally {
      setBusy(false);
    }
  }

  const selectedMeeting = meetings.data?.items.find((m) => m.id === meetingId);
  return (
    <Card as="form" onSubmit={save} className="flex flex-col gap-3 p-4 sm:p-5" aria-label="New thought">
      {error && <Banner tone="danger">{error}</Banner>}
      {!compact && (
        <>
          <label htmlFor={`${ids}-title`} className="sr-only">
            Title (optional)
          </label>
          <input
            id={`${ids}-title`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="Title (optional)"
            className="w-full bg-transparent text-[16px] font-semibold text-fg placeholder:text-fg-3 focus:outline-none"
          />
        </>
      )}
      <label htmlFor={`${ids}-body`} className="sr-only">
        Thought
      </label>
      <textarea
        id={`${ids}-body`}
        ref={bodyRef}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void save();
        }}
        rows={compact ? 2 : 3}
        maxLength={20_000}
        placeholder={dictating ? 'Listening…' : 'Write a thought, or dictate it…'}
        className="min-h-20 w-full resize-y rounded-xl border border-divider bg-surface-2 px-3.5 py-2.5 text-[15px] text-fg placeholder:text-fg-3 focus:border-accent focus:outline-none"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Category" htmlFor={`${ids}-cat`}>
          <Input id={`${ids}-cat`} value={category} onChange={(e) => setCategory(e.target.value)} maxLength={40} list={`${ids}-cats`} placeholder="e.g. Ideas, Follow-ups" />
        </Field>
        <datalist id={`${ids}-cats`}>
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        {!fixedMeetingId ? (
          <Field label="Link to a meeting (optional)" htmlFor={`${ids}-meeting`}>
            <Select id={`${ids}-meeting`} value={meetingId} onChange={(e) => setMeetingId(e.target.value)} disabled={meetings.isLoading}>
              <option value="">Standalone — not linked</option>
              {meetings.data?.items.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        {meetingId && (
          <Field
            label="Timestamp (optional)"
            htmlFor={`${ids}-clock`}
            hint={selectedMeeting?.durationMs ? `Meeting length ${formatClock(selectedMeeting.durationMs)}` : 'Minutes:seconds into the meeting'}
            error={clockInvalid ? 'Use a time like 12:30 or 1:02:15.' : undefined}
          >
            <Input id={`${ids}-clock`} value={clock} onChange={(e) => setClock(e.target.value)} inputMode="numeric" placeholder="mm:ss" aria-invalid={clockInvalid || undefined} />
          </Field>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DictationButton onText={insertDictation} onActive={setDictating} disabled={busy} />
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1 text-[12px] text-fg-2 sm:inline-flex">
            <Lock className="size-3.5" aria-hidden /> Only you can see this
          </span>
          <Button type="submit" variant="primary" loading={busy} disabled={(!body.trim() && !title.trim()) || dictating}>
            Save thought
          </Button>
        </div>
      </div>
    </Card>
  );
}
