'use client';

/**
 * Per-type template settings (X-08 typed library items).
 * - Note templates (APP01-F039 + merged F040 AI instructions, F041 model, F046/F047/F049/F050): instructions,
 *   sections, level of detail, writing style, output format, structured extraction, clean-up mode, tone,
 *   Local Only default.
 * - MindNote templates (UF-01), report templates (APP12-F001), checklist scorecards (APP01-F039.2).
 */
import * as React from 'react';
import { Card, CardHeader, Field, InsetGroup, InsetRow, Select, Switch, Textarea } from '@/components/ui';
import {
  CLEANUP_LABEL,
  DETAIL_LABEL,
  STYLE_LABEL,
  TONE_LABEL,
  type ExtractionSpec,
  type MindNoteTemplateConfig,
  type NoteTemplateConfig,
  type ReportTemplateConfig,
  type ScorecardTemplateConfig,
} from '@/components/notes/template-config';
import { SectionsEditor } from './SectionsEditor';
import { ChecklistEditor } from './ChecklistEditor';
import { scoped, type FieldErrors } from './form';

function Panel({ title, subtitle, children }: { title: React.ReactNode; subtitle?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card as="section">
      <CardHeader title={title} subtitle={subtitle} />
      <div className="flex flex-col gap-4 px-5 pt-4 pb-5">{children}</div>
    </Card>
  );
}

function SelectField<T extends string>({ id, label, value, options, onChange, error, hint }: { id: string; label: string; value: T; options: Record<T, string>; onChange: (v: T) => void; error?: string; hint?: string }) {
  return (
    <Field label={label} htmlFor={id} error={error} hint={hint}>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {(Object.keys(options) as T[]).map((k) => (
          <option key={k} value={k}>
            {options[k]}
          </option>
        ))}
      </Select>
    </Field>
  );
}

function InstructionsField({ value, onChange, error, label = 'AI instructions' }: { value: string; onChange: (v: string) => void; error?: string; label?: string }) {
  const id = React.useId();
  return (
    <Field label={label} htmlFor={id} error={error} hint="Your own instructions to the AI. Text inside meetings can never change them, and the AI never invents facts, owners or dates.">
      <Textarea id={id} rows={4} maxLength={4000} value={value} onChange={(e) => onChange(e.target.value)} placeholder="e.g. Write for a client audience. Keep each section short." />
    </Field>
  );
}

function ModelNote() {
  return (
    <p className="rounded-xl bg-surface-2 px-3 py-2 text-[12.5px] text-fg-2">
      <span className="font-medium text-fg">Model:</span> Claude Opus 5.5 (default). Advanced model settings arrive in a later release.
    </p>
  );
}

const EXTRACTION_ROWS: { key: keyof ExtractionSpec; label: string; description: string }[] = [
  { key: 'decisions', label: 'Decisions', description: 'Only decisions that were actually made.' },
  { key: 'actions', label: 'Actions', description: 'Actions someone took on. Mentions never become commitments.' },
  { key: 'owners', label: 'Owners', description: 'Linked to stable speaker identities, only when stated.' },
  { key: 'deadlines', label: 'Deadlines', description: 'Exactly as stated — never inferred.' },
  { key: 'risks', label: 'Risks', description: 'Risks raised in the meeting.' },
  { key: 'dependencies', label: 'Dependencies', description: 'Things that depend on something else.' },
  { key: 'assumptions', label: 'Assumptions', description: 'Assumptions stated by speakers.' },
  { key: 'questions', label: 'Unanswered questions', description: 'Questions left open in the meeting.' },
];

const OUTPUT_FORMAT = { markdown: 'Formatted (Markdown)', plain_text: 'Plain text' } as const;
const FOCUS = { topics: 'Main topics', decisions: 'Decisions', chronology: 'Chronological order' } as const;
const DEPTH = { '2': '2 levels', '3': '3 levels', '4': '4 levels' } as const;
const LAYOUT = { horizontal: 'Horizontal tree', tree: 'Top-down tree', radial: 'Radial' } as const;
const THEME = { calm: 'Calm', mono: 'Monochrome', warm: 'Warm' } as const;

export function NoteConfigForm({ config, onChange, errors }: { config: NoteTemplateConfig; onChange: (c: NoteTemplateConfig) => void; errors: FieldErrors }) {
  const id = React.useId();
  const set = <K extends keyof NoteTemplateConfig>(k: K, v: NoteTemplateConfig[K]) => onChange({ ...config, [k]: v });
  return (
    <>
      <Panel title="Instructions" subtitle="How the AI should write notes with this template.">
        <InstructionsField value={config.instructions} onChange={(v) => set('instructions', v)} error={errors.instructions} />
        <ModelNote />
      </Panel>
      <Panel title="Sections" subtitle="The notes follow these sections in this order. Each section can be regenerated on its own later.">
        <SectionsEditor sections={config.sections} onChange={(s) => set('sections', s)} errors={scoped(errors, 'sections')} allowChecklist max={20} />
      </Panel>
      <Panel title="Writing" subtitle="Level of detail, style, format, tone and clean-up.">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField id={`${id}-detail`} label="Level of detail" value={config.detail} options={DETAIL_LABEL} onChange={(v) => set('detail', v)} error={errors.detail} />
          <SelectField id={`${id}-style`} label="Writing style" value={config.style} options={STYLE_LABEL} onChange={(v) => set('style', v)} error={errors.style} />
          <SelectField id={`${id}-format`} label="Output format" value={config.outputFormat} options={OUTPUT_FORMAT} onChange={(v) => set('outputFormat', v)} error={errors.outputFormat} />
          <SelectField id={`${id}-tone`} label="Tone" value={config.tone} options={TONE_LABEL} onChange={(v) => set('tone', v)} error={errors.tone} />
          <SelectField
            id={`${id}-cleanup`}
            label="Clean-up mode"
            value={config.cleanupMode}
            options={CLEANUP_LABEL}
            onChange={(v) => set('cleanupMode', v)}
            error={errors.cleanupMode}
            hint="Never changes figures, dates, names or commitments."
          />
        </div>
      </Panel>
      <InsetGroup title="Structured extraction" footer="Anything the template asks for that the transcript does not establish is marked as not established. Every item links to its transcript moment.">
        {EXTRACTION_ROWS.map((r) => (
          <InsetRow
            key={r.key}
            label={r.label}
            description={r.description}
            htmlFor={`${id}-ex-${r.key}`}
            control={
              <Switch id={`${id}-ex-${r.key}`} label={`Extract ${r.label.toLowerCase()}`} checked={config.extraction[r.key]} onChange={(v) => set('extraction', { ...config.extraction, [r.key]: v })} />
            }
          />
        ))}
      </InsetGroup>
      <InsetGroup title="Privacy">
        <InsetRow
          label="Local Only by default"
          description="Meetings recorded with this template start as Local Only: cloud AI stays off for them."
          htmlFor={`${id}-local`}
          control={<Switch id={`${id}-local`} label="Local Only by default" checked={config.localOnlyDefault} onChange={(v) => set('localOnlyDefault', v)} />}
        />
      </InsetGroup>
    </>
  );
}

export function MindNoteConfigForm({ config, onChange, errors }: { config: MindNoteTemplateConfig; onChange: (c: MindNoteTemplateConfig) => void; errors: FieldErrors }) {
  const id = React.useId();
  const set = <K extends keyof MindNoteTemplateConfig>(k: K, v: MindNoteTemplateConfig[K]) => onChange({ ...config, [k]: v });
  return (
    <>
      <Panel title="Instructions" subtitle="How the MindNote should be organised. Every node links to the transcript; nothing is invented.">
        <InstructionsField value={config.instructions} onChange={(v) => set('instructions', v)} error={errors.instructions} />
        <ModelNote />
      </Panel>
      <Panel title="Map">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField id={`${id}-focus`} label="Organise by" value={config.focus} options={FOCUS} onChange={(v) => set('focus', v)} error={errors.focus} />
          <SelectField id={`${id}-depth`} label="Depth" value={String(config.depth) as keyof typeof DEPTH} options={DEPTH} onChange={(v) => set('depth', Number(v))} error={errors.depth} />
          <SelectField id={`${id}-layout`} label="Default layout" value={config.defaultLayout} options={LAYOUT} onChange={(v) => set('defaultLayout', v)} error={errors.defaultLayout} />
          <SelectField id={`${id}-theme`} label="Theme" value={config.theme} options={THEME} onChange={(v) => set('theme', v)} error={errors.theme} />
        </div>
      </Panel>
      <InsetGroup title="Include">
        <InsetRow
          label="Action nodes"
          description="Linked to the Action Center."
          htmlFor={`${id}-actions`}
          control={<Switch id={`${id}-actions`} label="Include action nodes" checked={config.includeActions} onChange={(v) => set('includeActions', v)} />}
        />
        <InsetRow
          label="Question nodes"
          description="Open questions raised in the meeting."
          htmlFor={`${id}-questions`}
          control={<Switch id={`${id}-questions`} label="Include question nodes" checked={config.includeQuestions} onChange={(v) => set('includeQuestions', v)} />}
        />
        <InsetRow
          label="Discussion evolution"
          description="Proposal → alternatives → objections → clarifications → decision, with evidence."
          htmlFor={`${id}-evolution`}
          control={<Switch id={`${id}-evolution`} label="Include discussion evolution" checked={config.includeEvolution} onChange={(v) => set('includeEvolution', v)} />}
        />
      </InsetGroup>
    </>
  );
}

export function ReportConfigForm({ config, onChange, errors }: { config: ReportTemplateConfig; onChange: (c: ReportTemplateConfig) => void; errors: FieldErrors }) {
  const id = React.useId();
  const set = <K extends keyof ReportTemplateConfig>(k: K, v: ReportTemplateConfig[K]) => onChange({ ...config, [k]: v });
  return (
    <>
      <Panel title="Instructions" subtitle="Reports are built from each meeting's official notes, cite their meetings, and never rank or score people.">
        <InstructionsField value={config.instructions} onChange={(v) => set('instructions', v)} error={errors.instructions} />
        <ModelNote />
      </Panel>
      <Panel title="Sections">
        <SectionsEditor sections={config.sections} onChange={(s) => set('sections', s)} errors={scoped(errors, 'sections')} allowChecklist={false} max={12} />
      </Panel>
      <Panel title="Writing">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField id={`${id}-detail`} label="Level of detail" value={config.detail} options={DETAIL_LABEL} onChange={(v) => set('detail', v)} error={errors.detail} />
          <SelectField id={`${id}-tone`} label="Tone" value={config.tone} options={TONE_LABEL} onChange={(v) => set('tone', v)} error={errors.tone} />
        </div>
      </Panel>
    </>
  );
}

export function ScorecardConfigForm({ config, onChange, errors }: { config: ScorecardTemplateConfig; onChange: (c: ScorecardTemplateConfig) => void; errors: FieldErrors }) {
  const id = React.useId();
  return (
    <Panel title="Checklist" subtitle="Run it from a meeting's Insights tab, e.g. “6 of 8 covered”. Gaps can be sent to the Action Center.">
      <Field label="Description" htmlFor={`${id}-desc`} error={errors.description}>
        <Textarea id={`${id}-desc`} rows={2} maxLength={600} value={config.description} onChange={(e) => onChange({ ...config, description: e.target.value })} />
      </Field>
      <ChecklistEditor idPrefix={`${id}-items`} items={config.items} onChange={(items) => onChange({ ...config, items })} errors={scoped(errors, 'items')} />
    </Panel>
  );
}
