'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Lock, Plus, RotateCcw, Sparkles, Search, Trash2, X } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { Banner, Button, Card, CardHeader, Field, Input, Pill, Progress, Select, Skeleton, StatusBadge, useToast } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatClock, formatDateTime } from '@/lib/format';
import { wordRangeFor } from '@/server/services/cs14-consent-privacy/redaction/scrub';
import { AudioRangeEditor, msToClock } from './AudioRangeEditor';

/**
 * Sensitive Content Redaction Studio (APP05-F003 + F003.1). Five stages; nothing is stored or
 * applied before "Authorise" — closing the page discards the selection. Authorisation needs the
 * account password (never a swipe alone). Suggestions are unconfirmed until the owner adds them.
 */
type Reason = 'credentials' | 'personal_id' | 'financial' | 'health' | 'personal_contact' | 'confidential_business' | 'legal_privilege' | 'other';
interface SegmentView {
  segKey: string;
  startMs: number;
  endMs: number;
  speaker: string;
  text: string;
  words?: { w: string; s: number; e: number }[];
  redacted: boolean;
}
interface Source {
  meeting: { id: string; title: string; durationMs: number; localOnly: boolean; legalHold: boolean };
  segments: SegmentView[];
  audio: { assetId: string; mime: string; durationMs: number; offsetMs: number; files: number } | null;
  converter: boolean;
  reasons: Reason[];
  suggestions: { enabled: boolean; aiAvailable: boolean; aiHint: string | null };
}
interface Item {
  id: string;
  segKey: string | null;
  text: string;
  wholeSegment: boolean;
  startMs: number | null;
  endMs: number | null;
  source: 'manual' | 'pattern' | 'ai';
}
interface Suggestion {
  id: string;
  segKey: string;
  text: string;
  startMs: number;
  endMs: number;
  category: string;
  kind: string;
  source: 'pattern' | 'ai';
  why?: string;
}
interface Impact {
  legalHold: boolean;
  ranges: { startMs: number; endMs: number }[];
  places: { key: string; label: string; count: number; outcome: string; note?: string }[];
  preview: { segKey: string; startMs: number; before: string; after: string }[];
  externalCopies: number;
}
interface RedactionView {
  id: string;
  status: string;
  reason: Reason;
  ranges: { startMs: number; endMs: number }[];
  itemCount: number;
  verification: Record<string, unknown> | null;
  canRetry: boolean;
  job: { status: string; progress: number | null; stage: string | null; hint: string | null } | null;
  createdAt: number;
  completedAt: number | null;
}

const REASON_LABEL: Record<Reason, string> = {
  credentials: 'Passwords, keys or access codes',
  personal_id: 'Personal ID numbers',
  financial: 'Financial details',
  health: 'Health information',
  personal_contact: 'Personal contact details',
  confidential_business: 'Confidential business information',
  legal_privilege: 'Legally privileged content',
  other: 'Other',
};
const STAGES = ['Select content', 'Refine audio range', 'Review impact', 'Authorise', 'Review status'] as const;
const TERMINAL = new Set(['verified_redaction', 'external_copy_not_recalled', 'restricted_by_retention_policy', 'review_required']);
const newKey = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random()));

export function RedactionStudio({ meetingId }: { meetingId: string }) {
  const toast = useToast();
  const qc = useQueryClient();
  const source = useQuery({ queryKey: ['meeting', meetingId, 'redaction-source'], queryFn: () => api<Source>(`/api/meetings/${meetingId}/redactions/source`) });
  const history = useQuery({ queryKey: ['meeting', meetingId, 'redactions'], queryFn: () => api<{ redactions: RedactionView[] }>(`/api/meetings/${meetingId}/redactions`) });
  const [stage, setStage] = React.useState(0);
  const [reason, setReason] = React.useState<Reason | ''>('');
  const [items, setItems] = React.useState<Item[]>([]);
  const [suggestions, setSuggestions] = React.useState<Suggestion[] | null>(null);
  const [aiNote, setAiNote] = React.useState<string | null>(null);
  const [phrase, setPhrase] = React.useState('');
  const [filter, setFilter] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [ack, setAck] = React.useState(false);
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [redactionId, setRedactionId] = React.useState<string | null>(null);
  const stageHeading = React.useRef<HTMLHeadingElement>(null);

  const hasAudio = !!source.data?.audio;
  const peaks = useQuery({
    queryKey: ['meeting', meetingId, 'redaction-peaks'],
    queryFn: () => api<{ peaks: number[]; durationMs: number }>(`/api/meetings/${meetingId}/redactions/peaks`),
    enabled: hasAudio && stage >= 1,
    retry: false,
    staleTime: Infinity,
  });
  const draft = React.useMemo(() => ({ reason: reason || 'other', items: items.map(({ segKey, text, wholeSegment, startMs, endMs, source: s }) => ({ segKey, text, wholeSegment, startMs, endMs, source: s })) }), [reason, items]);
  const impact = useQuery({ queryKey: ['meeting', meetingId, 'redaction-impact', draft], queryFn: () => post<Impact>(`/api/meetings/${meetingId}/redactions/impact`, draft), enabled: stage >= 2 && stage <= 3 && items.length > 0 });
  const status = useQuery({
    queryKey: ['redaction', redactionId],
    queryFn: () => api<{ redaction: RedactionView }>(`/api/redactions/${redactionId}`),
    enabled: !!redactionId,
    refetchInterval: (q) => (q.state.data && TERMINAL.has(q.state.data.redaction.status) ? false : 1500),
  });

  // Nothing applied by closing: warn before leaving with an unapplied selection.
  React.useEffect(() => {
    if (!items.length || stage >= 4) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [items.length, stage]);

  // Move focus to the new stage heading when the stage changes (not on first load).
  const firstRender = React.useRef(true);
  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    stageHeading.current?.focus();
  }, [stage]);

  const suggest = useMutation({
    mutationFn: (useAi: boolean) => post<{ enabled: boolean; suggestions: Suggestion[]; ai: { available: boolean; used: boolean; hint?: string; truncated?: boolean } }>(`/api/meetings/${meetingId}/redactions/suggestions`, { useAi }),
    onSuccess: (r) => {
      setSuggestions(r.suggestions);
      setAiNote(r.ai.used ? (r.ai.truncated ? 'AI checked the first part of a long transcript.' : null) : (r.ai.hint ?? null));
    },
    onError: (e: Error) => toast(e instanceof ApiClientError ? e.message : 'Suggestions are unavailable', 'danger'),
  });

  const authorise = useMutation({
    mutationFn: () => post<{ redaction: RedactionView; restricted: boolean }>(`/api/meetings/${meetingId}/redactions`, { ...draft, password, acknowledged: true }),
    onSuccess: (r) => {
      setRedactionId(r.redaction.id);
      setPassword('');
      setItems([]);
      setStage(4);
      void qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
    },
    onError: (e: Error) => setAuthError(e instanceof ApiClientError ? e.message : 'Authorisation failed. Nothing was changed.'),
  });

  const retry = useMutation({
    mutationFn: (id: string) => post<{ redaction: RedactionView }>(`/api/redactions/${id}`, { action: 'retry' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['redaction', redactionId] }),
    onError: (e: Error) => toast(e.message, 'danger'),
  });

  if (source.isLoading) return <Skeleton className="h-64 w-full rounded-[20px]" />;
  if (source.error || !source.data) return <Banner tone="danger" title="The Redaction Studio could not load">{(source.error as Error)?.message}</Banner>;
  const src = source.data;
  const segByKey = new Map(src.segments.map((s) => [s.segKey, s]));

  function addItem(it: Omit<Item, 'id'>) {
    setItems((cur) => (cur.some((c) => c.segKey === it.segKey && c.text === it.text && c.wholeSegment === it.wholeSegment) ? cur : [...cur, { ...it, id: newKey() }]));
  }
  function rangeFor(seg: SegmentView, text: string) {
    return wordRangeFor(seg.words, text) ?? { startMs: seg.startMs, endMs: seg.endMs };
  }
  function addSelection() {
    const sel = window.getSelection();
    const text = sel?.toString().trim() ?? '';
    const anchor = (sel?.anchorNode instanceof Element ? sel.anchorNode : sel?.anchorNode?.parentElement)?.closest<HTMLElement>('[data-segkey]');
    const focus = (sel?.focusNode instanceof Element ? sel.focusNode : sel?.focusNode?.parentElement)?.closest<HTMLElement>('[data-segkey]');
    if (!text || !anchor || anchor !== focus) {
      toast('Select some words inside one transcript line first (touch and hold on mobile).', 'danger');
      return;
    }
    const seg = segByKey.get(anchor.dataset.segkey!);
    if (!seg) return;
    const r = rangeFor(seg, text);
    addItem({ segKey: seg.segKey, text, wholeSegment: false, startMs: hasAudio ? r.startMs : null, endMs: hasAudio ? r.endMs : null, source: 'manual' });
    sel?.removeAllRanges();
  }
  function toggleWhole(seg: SegmentView) {
    const existing = items.find((i) => i.segKey === seg.segKey && i.wholeSegment);
    if (existing) setItems((cur) => cur.filter((i) => i.id !== existing.id));
    else addItem({ segKey: seg.segKey, text: seg.text, wholeSegment: true, startMs: hasAudio ? seg.startMs : null, endMs: hasAudio ? seg.endMs : null, source: 'manual' });
  }
  function confirmSuggestion(s: Suggestion) {
    addItem({ segKey: s.segKey, text: s.text, wholeSegment: false, startMs: hasAudio ? s.startMs : null, endMs: hasAudio ? s.endMs : null, source: s.source });
    setSuggestions((cur) => cur?.filter((x) => x.id !== s.id) ?? null);
  }
  const canNext = [items.length > 0 && !!reason, true, !!impact.data && !impact.data.legalHold, false, false][stage];
  const shown = filter.trim() ? src.segments.filter((s) => s.text.toLowerCase().includes(filter.trim().toLowerCase())) : src.segments;
  const rv = status.data?.redaction;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] font-semibold">Redaction Studio</h2>
        <p className="max-w-2xl text-[13.5px] text-fg-2">
          Permanently remove sensitive passages from every version of this meeting — transcript, audio, notes, MindNote and search — without deleting the meeting. This is different from editing: removed content
          cannot be restored.
        </p>
      </div>

      <ol className="flex flex-wrap gap-2" aria-label="Redaction stages">
        {STAGES.map((s, i) => (
          <li key={s} aria-current={i === stage ? 'step' : undefined} className={cn('inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[13px]', i === stage ? 'border-fg bg-surface font-semibold' : i < stage ? 'border-divider text-fg-2' : 'border-dashed border-divider-strong text-fg-3')}>
            <span className={cn('inline-flex size-5 items-center justify-center rounded-full text-[11px]', i < stage ? 'bg-success-soft text-success' : 'bg-surface-2')}>{i < stage ? <Check className="size-3" aria-hidden /> : i + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      {stage < 4 && (
        <Banner tone="info" title="Nothing is changed until you authorise">
          Closing this page discards your selection. Redaction needs your password in step 4.
        </Banner>
      )}
      {src.meeting.legalHold && stage < 4 && (
        <Banner tone="warning" title="Restricted by Retention Policy">
          This meeting is under a legal hold, so its content cannot be removed.
        </Banner>
      )}

      <h3 ref={stageHeading} tabIndex={-1} className="text-[15px] font-semibold outline-none">
        Step {stage + 1} of {STAGES.length}: {STAGES[stage]}
      </h3>

      {stage === 0 && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Card className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <Field label="Find in transcript" htmlFor="red-filter">
                <Input id="red-filter" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search lines" />
              </Field>
              <Button variant="secondary" icon={<Plus className="size-4" aria-hidden />} onMouseDown={(e) => e.preventDefault()} onClick={addSelection}>
                Add selected words
              </Button>
            </div>
            <p className="mt-2 text-[12.5px] text-fg-2">Select words in a line and press “Add selected words”, or remove a whole line.</p>
            {!src.segments.length ? (
              <p className="mt-6 text-[13.5px] text-fg-2">There is no transcript. You can still remove exact text below.</p>
            ) : (
              <ul className="mt-4 flex max-h-[560px] flex-col gap-1 overflow-y-auto pr-1" aria-label="Transcript lines">
                {shown.map((s) => {
                  const whole = items.some((i) => i.segKey === s.segKey && i.wholeSegment);
                  const partial = items.some((i) => i.segKey === s.segKey && !i.wholeSegment);
                  return (
                    <li key={s.segKey} className={cn('flex gap-3 rounded-xl px-2 py-2', whole ? 'bg-danger-soft' : partial ? 'bg-warning-soft' : 'hover:bg-surface-2')}>
                      <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--danger)]" checked={whole} onChange={() => toggleWhole(s)} aria-label={`Remove the whole line at ${formatClock(s.startMs)}`} />
                      <div className="min-w-0">
                        <div className="text-[12px] text-fg-2">
                          {formatClock(s.startMs)} · {s.speaker}
                          {s.redacted && <Pill className="ml-2">Already redacted</Pill>}
                        </div>
                        <p data-segkey={s.segKey} className="select-text text-[14px] leading-relaxed">
                          {s.text}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <div className="flex flex-col gap-4">
            <Card className="p-4">
              <Field label="Reason" htmlFor="red-reason" hint="Recorded in the privacy-safe audit (never the content).">
                <Select id="red-reason" value={reason} onChange={(e) => setReason(e.target.value as Reason)} required>
                  <option value="">Choose a reason…</option>
                  {src.reasons.map((r) => (
                    <option key={r} value={r}>
                      {REASON_LABEL[r]}
                    </option>
                  ))}
                </Select>
              </Field>
            </Card>

            <Card className="p-4">
              <CardHeader className="px-0 pt-0" title="Suggestions" subtitle="Unconfirmed — add only what you want removed." />
              {!src.suggestions.enabled ? (
                <p className="mt-3 text-[13px] text-fg-2">
                  Suggestions are off. Turn them on in <Link className="underline" href="/settings/privacy">Privacy & data</Link>.
                </p>
              ) : (
                <div className="mt-3 flex flex-col gap-3">
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" icon={<Search className="size-4" aria-hidden />} loading={suggest.isPending && suggest.variables === false} onClick={() => suggest.mutate(false)}>
                      Scan for patterns
                    </Button>
                    <Button size="sm" variant="secondary" icon={<Sparkles className="size-4" aria-hidden />} disabled={!src.suggestions.aiAvailable} loading={suggest.isPending && suggest.variables === true} onClick={() => suggest.mutate(true)}>
                      Also ask AI
                    </Button>
                  </div>
                  {!src.suggestions.aiAvailable && src.suggestions.aiHint && <p className="text-[12.5px] text-fg-2">AI: {src.suggestions.aiHint}</p>}
                  {aiNote && <p className="text-[12.5px] text-fg-2">{aiNote}</p>}
                  {suggestions && !suggestions.length && <p className="text-[13px] text-fg-2">Nothing found. Review the transcript yourself too.</p>}
                  <ul className="flex flex-col gap-2">
                    {suggestions?.map((s) => (
                      <li key={s.id} className="rounded-xl border border-divider p-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Pill tone="warning">Unconfirmed</Pill>
                          <Pill>{s.source === 'ai' ? 'AI' : s.kind.replace('_', ' ')}</Pill>
                          <span className="text-[12px] text-fg-2">{formatClock(s.startMs)}</span>
                        </div>
                        <p className="mt-1.5 break-words font-mono text-[13px]">{s.text}</p>
                        {s.why && <p className="text-[12px] text-fg-2">{s.why}</p>}
                        <div className="mt-2 flex gap-2">
                          <Button size="sm" variant="secondary" icon={<Check className="size-4" aria-hidden />} onClick={() => confirmSuggestion(s)}>
                            Add
                          </Button>
                          <Button size="sm" variant="ghost" icon={<X className="size-4" aria-hidden />} onClick={() => setSuggestions((cur) => cur?.filter((x) => x.id !== s.id) ?? null)}>
                            Dismiss
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>

            <Card className="p-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (phrase.trim().length < 2) return;
                  addItem({ segKey: null, text: phrase.trim(), wholeSegment: false, startMs: null, endMs: null, source: 'manual' });
                  setPhrase('');
                }}
              >
                <Field label="Remove this exact text everywhere" htmlFor="red-phrase" hint="Also finds it in notes, MindNote and action items.">
                  <div className="flex gap-2">
                    <Input id="red-phrase" value={phrase} onChange={(e) => setPhrase(e.target.value)} autoComplete="off" />
                    <Button type="submit" variant="secondary" disabled={phrase.trim().length < 2}>
                      Add
                    </Button>
                  </div>
                </Field>
              </form>
            </Card>

            <Card className="p-4">
              <CardHeader className="px-0 pt-0" title={`Selected (${items.length})`} />
              {!items.length ? (
                <p className="mt-2 text-[13px] text-fg-2">Nothing selected yet.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-2">
                  {items.map((i) => (
                    <li key={i.id} className="flex items-start justify-between gap-2 rounded-xl bg-surface-2 p-2.5">
                      <div className="min-w-0">
                        <div className="text-[12px] text-fg-2">{i.wholeSegment ? 'Whole line' : i.segKey ? 'Words in a line' : 'Exact text everywhere'}</div>
                        <p className="line-clamp-2 break-words text-[13px]">{i.text}</p>
                      </div>
                      <button type="button" className="inline-flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-surface-3" aria-label="Remove from selection" onClick={() => setItems((cur) => cur.filter((x) => x.id !== i.id))}>
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      {stage === 1 && (
        <Card className="p-5">
          <CardHeader className="px-0 pt-0" title="Refine the audio ranges" subtitle="Silence replaces the audio in each red range; the recording keeps its length. Drag the edges, or type exact times." />
          <div className="mt-4">
            {!hasAudio ? (
              <Banner tone="info">This meeting has no audio, so only text will be removed.</Banner>
            ) : !src.converter ? (
              <Banner tone="warning" title="Audio can't be silenced on this server">ffmpeg is not available. Text will be redacted; the audio step will need review.</Banner>
            ) : (
              <AudioRangeEditor
                audioUrl={`/api/meetings/${meetingId}/redactions/audio`}
                peaks={peaks.data?.peaks ?? null}
                durationMs={src.audio!.durationMs || src.meeting.durationMs}
                offsetMs={src.audio!.offsetMs}
                items={items.map((i) => ({ id: i.id, label: i.text.length > 80 ? `${i.text.slice(0, 77)}…` : i.text, startMs: i.startMs, endMs: i.endMs }))}
                onChange={(id, p) => setItems((cur) => cur.map((x) => (x.id === id ? { ...x, ...p } : x)))}
              />
            )}
            {hasAudio && src.audio!.files > 1 && <p className="mt-3 text-[12.5px] text-fg-2">The same ranges are silenced in all {src.audio!.files} audio files of this meeting, including the originals.</p>}
          </div>
        </Card>
      )}

      {stage === 2 && (
        <div className="flex flex-col gap-4">
          {impact.isLoading ? (
            <Skeleton className="h-48 w-full rounded-[20px]" />
          ) : impact.error ? (
            <Banner tone="danger" title="Impact could not be calculated">{(impact.error as Error).message}</Banner>
          ) : impact.data ? (
            <>
              {impact.data.legalHold && <Banner tone="warning" title="Restricted by Retention Policy">A legal hold prevents removal. Nothing will change.</Banner>}
              <Card className="p-5">
                <CardHeader className="px-0 pt-0" title="Where it will be removed" subtitle="Every version is included — originals too." />
                <ul className="mt-4 divide-y divide-divider overflow-hidden rounded-2xl border border-divider">
                  {impact.data.places.map((p) => (
                    <li key={p.key} className={cn('flex items-start justify-between gap-3 px-4 py-3', !p.count && p.outcome !== 'not_applicable' && 'opacity-60')}>
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium">
                          {p.label} <span className="text-fg-2">· {p.count}</span>
                        </div>
                        {p.note && <p className="mt-0.5 text-[12.5px] text-fg-2">{p.note}</p>}
                      </div>
                      {p.outcome === 'not_recalled' && p.count > 0 ? (
                        <StatusBadge machine="redaction" state="external_copy_not_recalled" />
                      ) : (
                        <Pill tone={p.count ? 'danger' : 'neutral'}>{p.count ? { redacted: 'Redacted', silenced: 'Silenced', removed: 'Removed', updated: 'Sees redacted', not_recalled: 'Not recalled', not_applicable: 'Not applicable' }[p.outcome] : 'None'}</Pill>
                      )}
                    </li>
                  ))}
                </ul>
              </Card>
              {impact.data.preview.length > 0 && (
                <Card className="p-5">
                  <CardHeader className="px-0 pt-0" title="Before and after" />
                  <ul className="mt-4 flex flex-col gap-3">
                    {impact.data.preview.map((p) => (
                      <li key={p.segKey} className="grid gap-2 sm:grid-cols-2">
                        <div className="rounded-xl bg-surface-2 p-3">
                          <div className="label-caps mb-1">Before · {formatClock(p.startMs)}</div>
                          <p className="break-words text-[13.5px]">{p.before}</p>
                        </div>
                        <div className="rounded-xl border border-divider p-3">
                          <div className="label-caps mb-1">After</div>
                          <p className="break-words text-[13.5px]">{p.after}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              {impact.data.ranges.length > 0 && (
                <p className="text-[13px] text-fg-2">
                  Audio silenced: {impact.data.ranges.map((r) => `${msToClock(r.startMs)}–${msToClock(r.endMs)}`).join(', ')}
                </p>
              )}
            </>
          ) : null}
        </div>
      )}

      {stage === 3 && (
        <Card className="p-5">
          <CardHeader className="px-0 pt-0" title="Authorise the redaction" subtitle={`${items.length} selection${items.length === 1 ? '' : 's'} · ${reason ? REASON_LABEL[reason] : ''}`} />
          <form
            className="mt-4 flex max-w-md flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              setAuthError(null);
              authorise.mutate();
            }}
          >
            {(impact.data?.externalCopies ?? 0) > 0 && (
              <Banner tone="warning" title="External copies are not recalled">
                {impact.data!.externalCopies} export{impact.data!.externalCopies === 1 ? '' : 's'} or copies were already made. Those files keep the original content.
              </Banner>
            )}
            <label className="flex min-h-11 items-start gap-3 text-[14px]">
              <input type="checkbox" className="mt-1 size-4 accent-[var(--danger)]" checked={ack} onChange={(e) => setAck(e.target.checked)} />
              <span>I understand this permanently removes the selected content from every version, including the original recording, and cannot be undone.</span>
            </label>
            <Field label="Your password" htmlFor="red-password" hint="Required to confirm it is you.">
              <Input id="red-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            {authError && <Banner tone="danger">{authError}</Banner>}
            <div>
              <Button type="submit" variant="danger" size="lg" icon={<Lock className="size-4" aria-hidden />} loading={authorise.isPending} disabled={!ack || !password}>
                Authorise redaction
              </Button>
            </div>
          </form>
        </Card>
      )}

      {stage === 4 && (
        <Card className="p-5" aria-live="polite">
          <CardHeader className="px-0 pt-0" title="Status" />
          {!rv ? (
            <Skeleton className="mt-4 h-20 w-full" />
          ) : (
            <div className="mt-4 flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge machine="redaction" state={rv.status} />
                <span className="text-[13px] text-fg-2">Authorised {formatDateTime(rv.createdAt)}</span>
              </div>
              {!TERMINAL.has(rv.status) && (
                <div>
                  <Progress value={rv.job?.progress ?? null} label="Redaction progress" />
                  <p className="mt-1 text-[12.5px] text-fg-2">{rv.job?.stage ?? 'Protected — waiting to clean up every version'}</p>
                </div>
              )}
              {rv.verification && <VerificationSummary v={rv.verification} />}
              {rv.status === 'review_required' && (
                <Banner tone="warning" title="Review required" action={rv.canRetry ? <Button size="sm" variant="secondary" icon={<RotateCcw className="size-4" aria-hidden />} loading={retry.isPending} onClick={() => retry.mutate(rv.id)}>Retry</Button> : undefined}>
                  Verification found something left to clean up. The text stays hidden in the meantime.
                </Banner>
              )}
              {rv.status === 'external_copy_not_recalled' && <Banner tone="warning">Redacted everywhere in the app. Copies exported or shared before now cannot be recalled.</Banner>}
              <div>
                <Link href={`/meetings/${meetingId}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-divider px-4 text-[14px] hover:bg-surface-2">
                  Back to the meeting
                </Link>
              </div>
            </div>
          )}
        </Card>
      )}

      {stage < 4 && (
        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="ghost" icon={<ArrowLeft className="size-4" aria-hidden />} disabled={stage === 0} onClick={() => setStage((s) => Math.max(0, s - 1))}>
            Back
          </Button>
          {stage < 3 && (
            <Button variant="primary" disabled={!canNext || src.meeting.legalHold} onClick={() => setStage((s) => s + 1)}>
              Next: {STAGES[stage + 1]} <ArrowRight className="size-4" aria-hidden />
            </Button>
          )}
        </div>
      )}

      {!!history.data?.redactions.length && (
        <section aria-labelledby="red-history" className="flex flex-col gap-2">
          <h3 id="red-history" className="label-caps">Earlier redactions</h3>
          <ul className="divide-y divide-divider overflow-hidden rounded-[20px] border border-divider bg-surface">
            {history.data.redactions.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[13.5px]">
                <span>
                  {formatDateTime(r.createdAt)} · {REASON_LABEL[r.reason] ?? r.reason} · {r.itemCount} selection{r.itemCount === 1 ? '' : 's'}
                  {r.ranges.length ? ` · ${r.ranges.length} audio range${r.ranges.length === 1 ? '' : 's'}` : ''}
                </span>
                <StatusBadge machine="redaction" state={r.status} />
              </li>
            ))}
          </ul>
          <p className="inline-flex items-center gap-1.5 text-[12px] text-fg-2">
            <AlertTriangle className="size-3.5" aria-hidden /> The audit keeps dates, ranges and counts only — never the removed content.
          </p>
        </section>
      )}
    </div>
  );
}

function VerificationSummary({ v }: { v: Record<string, unknown> }) {
  const n = (k: string) => (typeof v[k] === 'number' ? (v[k] as number) : 0);
  if (v.error) return <p className="text-[13px] text-fg-2">The job stopped before verification.</p>;
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      {[
        ['Text left anywhere', n('textRemaining') === 0 ? 'None' : String(n('textRemaining'))],
        ['Audio files silenced', `${n('audioSilenced')} of ${n('audioAssets')}`],
        ['Audio ranges verified silent', `${n('audioChecked') - n('audioFailed')} of ${n('audioChecked')}`],
        ['New redaction versions', String(n('versionsCreated'))],
        ['Voice examples removed', String(n('voiceRemoved'))],
        ['External copies (not recalled)', String(n('externalCopies'))],
      ].map(([k, val]) => (
        <div key={k} className="rounded-xl bg-surface-2 p-3">
          <dt className="text-[12px] text-fg-2">{k}</dt>
          <dd className="text-[15px] font-semibold">{val}</dd>
        </div>
      ))}
    </dl>
  );
}
