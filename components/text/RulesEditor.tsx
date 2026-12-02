'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { api, del, patch, post } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Banner, Button, Card, Dialog, EmptyState, Field, IconButton, Input, InsetGroup, Pill, Select, SegmentedTabs, Skeleton, Switch, Textarea, useToast } from '@/components/ui';
import { SettingSwitch } from '@/components/app/SettingControls';
import type { Change, Conflict, RuleMode, RuleStage, RuleValidation, Skip } from '@/lib/text/replace-engine';

/**
 * Word replacements (APP01-F028 personal rules, F029 variants, F030 Simple / Advanced Regex, dynamic
 * replacements, case, whole word, priorities, conflict detection, live preview, undo, validation, safe
 * execution, per-rule on/off; F031 timing stages and the factual-meaning guard — OQ-19).
 */
interface Rule {
  id: string;
  name: string;
  mode: RuleMode;
  variants: string[];
  replacement: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  preserveCase: boolean;
  priority: number;
  enabled: boolean;
  stage: RuleStage;
  factualAck: boolean;
  disabledReason: string | null;
  warnings: RuleValidation['warnings'];
}

interface Draft {
  id?: string;
  name: string;
  mode: RuleMode;
  variantsText: string;
  replacement: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  preserveCase: boolean;
  priority: number;
  stage: RuleStage;
  factualAck: boolean;
}

interface Preview {
  validation: RuleValidation;
  output: string;
  changes: Change[];
  skipped: Skip[];
  timedOut: boolean;
  combinedOutput: string | null;
  conflicts: Conflict[];
}

const STAGE_LABEL: Record<RuleStage, string> = { before_ai: 'Before AI', after_ai: 'After AI', both: 'Both stages' };
const EMPTY: Draft = { name: '', mode: 'simple', variantsText: '', replacement: '', caseSensitive: false, wholeWord: true, preserveCase: true, priority: 0, stage: 'before_ai', factualAck: false };

const toBody = (d: Draft) => ({
  ...(d.id ? { id: d.id } : {}),
  name: d.name.trim() || 'Untitled rule',
  mode: d.mode,
  variants: d.variantsText.split('\n').map((v) => v.trim()).filter(Boolean),
  replacement: d.replacement,
  caseSensitive: d.caseSensitive,
  wholeWord: d.wholeWord,
  preserveCase: d.mode === 'simple' && d.preserveCase,
  priority: d.priority,
  stage: d.stage,
  factualAck: d.factualAck,
});

export function RulesEditor() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['dictionary', 'rules'], queryFn: () => api<{ rules: Rule[]; conflicts: Conflict[] }>('/api/dictionary/rules') });
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ['dictionary', 'rules'] });
  const toggle = useMutation({
    mutationFn: (v: { id: string; enabled: boolean }) => patch(`/api/dictionary/rules/${v.id}`, { enabled: v.enabled }),
    onSuccess: refresh,
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const restore = useMutation({ mutationFn: (id: string) => post(`/api/dictionary/rules/${id}`, { action: 'restore' }), onSuccess: refresh });
  const remove = useMutation({
    mutationFn: (id: string) => del(`/api/dictionary/rules/${id}`),
    onSuccess: (_d, id) => {
      refresh();
      toast(
        <span className="flex items-center gap-3">
          Rule deleted
          <button type="button" className="font-semibold underline underline-offset-2" onClick={() => restore.mutate(id)}>
            Undo
          </button>
        </span>,
      );
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });

  const rules = q.data?.rules ?? [];
  return (
    <div className="flex flex-col gap-6">
      <InsetGroup title="When replacements run" footer="Before AI is the default: notes are generated from corrected text. The after-AI stage is applied to notes only when you preview and confirm it (meeting → Text processing). Each stage switches on or off independently.">
        <SettingSwitch k="replacementsBeforeAi" label="After transcription, before AI" description="Corrects every new transcript automatically. The original is kept as an earlier version." />
        <SettingSwitch k="replacementsAfterAi" label="After AI (optional)" description="Lets you apply rules marked “After AI” to generated notes, with a preview and undo." />
      </InsetGroup>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-[13.5px] text-fg-2">Rules run in priority order (highest first). Several spellings can share one rule. Replacements that would change a number, date, amount or “not” are skipped unless you allow it.</p>
        <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setDraft({ ...EMPTY })}>
          New rule
        </Button>
      </div>

      {q.data && q.data.conflicts.length > 0 && (
        <Banner tone="warning" title={`${q.data.conflicts.length} possible conflict${q.data.conflicts.length === 1 ? '' : 's'} between rules`}>
          <ul className="mt-1 list-disc pl-5">
            {q.data.conflicts.slice(0, 8).map((c, i) => (
              <li key={i}>{c.detail}</li>
            ))}
          </ul>
        </Banner>
      )}

      {q.isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : !rules.length ? (
        <EmptyState title="No replacement rules yet" description="Fix words your transcripts keep getting wrong — for example “cooper netties” → “Kubernetes”." />
      ) : (
        <ul className="flex flex-col gap-2">
          {rules.map((r) => (
            <li key={r.id}>
              <Card className={cn('flex flex-wrap items-center gap-3 px-4 py-3', !r.enabled && 'opacity-80')}>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14.5px] font-medium">{r.name}</span>
                    <Pill>{r.mode === 'regex' ? 'Advanced regex' : 'Simple'}</Pill>
                    <Pill tone="info">{STAGE_LABEL[r.stage]}</Pill>
                    {r.priority !== 0 && <Pill>Priority {r.priority}</Pill>}
                    {r.disabledReason === 'timeout' && <Pill tone="danger">Switched off: took too long</Pill>}
                    {r.warnings.some((w) => w.code === 'factual') && !r.factualAck && (
                      <Pill tone="warning" icon={<AlertTriangle className="size-3" aria-hidden />}>
                        Facts protected
                      </Pill>
                    )}
                  </div>
                  <div className="mt-1 truncate font-mono text-[12.5px] text-fg-2">
                    {r.variants.join(' · ')} → {r.replacement || '(remove)'}
                  </div>
                </div>
                <Switch label={`Use rule ${r.name}`} checked={r.enabled} onChange={(v) => toggle.mutate({ id: r.id, enabled: v })} />
                <Button
                  size="sm"
                  onClick={() =>
                    setDraft({
                      id: r.id,
                      name: r.name,
                      mode: r.mode,
                      variantsText: r.variants.join('\n'),
                      replacement: r.replacement,
                      caseSensitive: r.caseSensitive,
                      wholeWord: r.wholeWord,
                      preserveCase: r.preserveCase,
                      priority: r.priority,
                      stage: r.stage,
                      factualAck: r.factualAck,
                    })
                  }
                >
                  Edit
                </Button>
                <IconButton label={`Delete rule ${r.name}`} size="sm" variant="plain" onClick={() => remove.mutate(r.id)}>
                  <Trash2 className="size-4" />
                </IconButton>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <RuleDialog draft={draft} setDraft={setDraft} onSaved={refresh} />
    </div>
  );
}

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function Highlighted({ text, changes }: { text: string; changes: Change[] }) {
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  [...changes]
    .sort((a, b) => a.outIndex - b.outIndex)
    .forEach((c, i) => {
      if (c.outIndex < cursor) return;
      parts.push(text.slice(cursor, c.outIndex));
      parts.push(
        <mark key={i} className="rounded bg-mint px-0.5 text-fg" title={`was “${c.before}”`}>
          {text.slice(c.outIndex, c.outIndex + c.after.length) || '⌫'}
        </mark>,
      );
      cursor = c.outIndex + c.after.length;
    });
  parts.push(text.slice(cursor));
  return <>{parts}</>;
}

function RuleDialog({ draft, setDraft, onSaved }: { draft: Draft | null; setDraft: (d: Draft | null) => void; onSaved: () => void }) {
  const toast = useToast();
  const [sample, setSample] = React.useState('We moved the cooper netties cluster to Azure on Monday, and the budget is still $5,000.');
  const body = draft ? toBody(draft) : null;
  const debounced = useDebounced(JSON.stringify({ body, sample }), 300);
  const preview = useQuery({
    queryKey: ['dictionary', 'preview', debounced],
    queryFn: () => {
      const p = JSON.parse(debounced) as { body: ReturnType<typeof toBody>; sample: string };
      return post<Preview>('/api/dictionary/rules/preview', { rule: p.body, sample: p.sample });
    },
    enabled: !!draft && !!body && body.variants.length > 0,
    placeholderData: (prev) => prev,
  });
  const loadSample = useMutation({
    mutationFn: () => api<{ text: string; title: string | null }>('/api/dictionary/sample'),
    onSuccess: (d) => (d.text ? setSample(d.text) : toast('No transcripts yet to take lines from')),
  });
  const save = useMutation({
    mutationFn: () => {
      const b = toBody(draft!);
      const { id, ...rest } = b as ReturnType<typeof toBody> & { id?: string };
      return id ? patch(`/api/dictionary/rules/${id}`, rest) : post('/api/dictionary/rules', rest);
    },
    onSuccess: () => {
      onSaved();
      toast(draft?.id ? 'Rule updated. New transcripts use it; reprocess a meeting to apply it there.' : 'Rule created', 'success');
      setDraft(null);
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  if (!draft) return <Dialog open={false} onClose={() => setDraft(null)} title="Rule" />;
  const set = (p: Partial<Draft>) => setDraft({ ...draft, ...p });
  const v = preview.data?.validation;
  const factual = v?.warnings.some((w) => w.code === 'factual');
  return (
    <Dialog
      open
      onClose={() => setDraft(null)}
      size="xl"
      title={draft.id ? 'Edit rule' : 'New replacement rule'}
      footer={
        <>
          <Button variant="ghost" onClick={() => setDraft(null)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => save.mutate()} loading={save.isPending} disabled={!body?.variants.length || (v && !v.ok)}>
            {draft.id ? 'Save changes' : 'Create rule'}
          </Button>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Field label="Rule name" htmlFor="rule-name">
            <Input id="rule-name" value={draft.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} />
          </Field>
          <SegmentedTabs
            ariaLabel="Rule mode"
            value={draft.mode}
            onChange={(m) => set({ mode: m })}
            tabs={[
              { value: 'simple', label: 'Simple' },
              { value: 'regex', label: 'Advanced regex' },
            ]}
          />
          <Field
            label={draft.mode === 'regex' ? 'Patterns (one per line)' : 'Replace these words (one per line)'}
            htmlFor="rule-variants"
            hint={draft.mode === 'regex' ? 'JavaScript regular expressions. Each runs with a 50 ms safety limit.' : 'Spelling variants of the same thing. Spaces match any spacing.'}
          >
            <Textarea id="rule-variants" rows={3} className="font-mono text-[14px]" value={draft.variantsText} onChange={(e) => set({ variantsText: e.target.value })} />
          </Field>
          <Field label="With" htmlFor="rule-replacement" hint={draft.mode === 'regex' ? 'Use $1, $<name>, $& and {{upper:$1}}, {{lower:…}}, {{title:…}}.' : 'Leave empty to remove the words.'}>
            <Input id="rule-replacement" className="font-mono" value={draft.replacement} onChange={(e) => set({ replacement: e.target.value })} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <ToggleRow label="Whole words only" checked={draft.wholeWord} onChange={(x) => set({ wholeWord: x })} />
            <ToggleRow label="Match capitals exactly" checked={draft.caseSensitive} onChange={(x) => set({ caseSensitive: x })} />
            {draft.mode === 'simple' && <ToggleRow label="Keep original capitals" checked={draft.preserveCase} onChange={(x) => set({ preserveCase: x })} />}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="When" htmlFor="rule-stage">
              <Select id="rule-stage" value={draft.stage} onChange={(e) => set({ stage: e.target.value as RuleStage })}>
                <option value="before_ai">Before AI (default)</option>
                <option value="after_ai">After AI</option>
                <option value="both">Both</option>
              </Select>
            </Field>
            <Field label="Priority" htmlFor="rule-priority" hint="Higher runs first.">
              <Input id="rule-priority" type="number" min={-1000} max={1000} value={draft.priority} onChange={(e) => set({ priority: Math.round(Number(e.target.value) || 0) })} />
            </Field>
          </div>
          {factual && (
            <label className="flex items-start gap-3 rounded-2xl bg-warning-soft px-3 py-2.5 text-[13px]">
              <input type="checkbox" className="mt-0.5 size-5 accent-[var(--accent)]" checked={draft.factualAck} onChange={(e) => set({ factualAck: e.target.checked })} />
              <span>
                Allow this rule to change numbers, dates, amounts or negations. Without this, such changes are skipped so a replacement never changes what was said (the exact definition is still open — OQ-19).
              </span>
            </label>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <Field label="Try it on" htmlFor="rule-sample">
            <Textarea id="rule-sample" rows={4} value={sample} onChange={(e) => setSample(e.target.value)} />
          </Field>
          <div>
            <Button size="sm" variant="ghost" onClick={() => loadSample.mutate()} loading={loadSample.isPending}>
              Use lines from my latest meeting
            </Button>
          </div>
          <div className="rounded-2xl border border-divider bg-surface-2 p-3" aria-live="polite">
            <div className="label-caps mb-1.5">Preview</div>
            {!body?.variants.length ? (
              <p className="text-[13px] text-fg-2">Add a word or pattern to see the result.</p>
            ) : preview.isError ? (
              <p className="text-[13px] text-danger-fg">{(preview.error as Error).message}</p>
            ) : !preview.data ? (
              <Skeleton className="h-12 w-full" />
            ) : (
              <>
                <p className="whitespace-pre-wrap text-[14px]">
                  <Highlighted text={preview.data.output} changes={preview.data.changes} />
                </p>
                <p className="mt-2 text-[12.5px] text-fg-2">
                  {preview.data.changes.length} change{preview.data.changes.length === 1 ? '' : 's'}
                  {preview.data.skipped.filter((s) => s.reason === 'factual').length ? ` · ${preview.data.skipped.filter((s) => s.reason === 'factual').length} skipped to protect facts` : ''}
                </p>
                {preview.data.combinedOutput !== null && preview.data.combinedOutput !== preview.data.output && (
                  <div className="mt-3 border-t border-divider pt-2">
                    <div className="text-[12.5px] font-medium">With your other rules</div>
                    <p className="whitespace-pre-wrap text-[13.5px] text-fg-2">{preview.data.combinedOutput}</p>
                  </div>
                )}
              </>
            )}
          </div>
          {v && !v.ok && (
            <Banner tone="danger" title="Fix this rule">
              {v.errors.join(' ')}
            </Banner>
          )}
          {preview.data?.timedOut && <Banner tone="danger" title="This pattern took too long">It exceeded the 50 ms safety limit and would be skipped. Simplify it (avoid nested repeats like (a+)+).</Banner>}
          {v?.warnings
            .filter((w) => w.code !== 'factual')
            .map((w) => (
              <Banner key={w.code} tone="warning">
                {w.message}
              </Banner>
            ))}
          {preview.data && preview.data.conflicts.length > 0 && (
            <Banner tone="warning" title="Conflicts with your rules">
              <ul className="list-disc pl-5">
                {preview.data.conflicts.map((c, i) => (
                  <li key={i}>
                    {c.detail}
                  </li>
                ))}
              </ul>
            </Banner>
          )}
        </div>
      </div>
    </Dialog>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-divider px-3">
      <span className="text-[13.5px]">{label}</span>
      <Switch label={label} checked={checked} onChange={onChange} />
    </div>
  );
}
