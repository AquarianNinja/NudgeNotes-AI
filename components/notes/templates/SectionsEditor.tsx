'use client';

/**
 * Sections editor (APP01-F039 "per template: sections, custom prompts"): add, remove, reorder; each section has
 * a key (auto-slug from the title until edited), a title, a kind and an optional custom prompt. Note templates
 * may include checklist-scorecard sections (APP01-F039.2); report templates may not.
 */
import * as React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button, Field, IconButton, Input, Select, Textarea } from '@/components/ui';
import { SECTION_KINDS, SECTION_KIND_LABEL, type SectionKind, type SectionSpec } from '@/components/notes/template-config';
import { ChecklistEditor } from './ChecklistEditor';
import { keyInput, move, nextKeyForTitle, scoped, uniqueKey, type FieldErrors } from './form';

export function SectionsEditor({
  sections,
  onChange,
  errors,
  allowChecklist,
  max,
}: {
  sections: SectionSpec[];
  onChange: (sections: SectionSpec[]) => void;
  /** Errors scoped to "sections". */
  errors: FieldErrors;
  allowChecklist: boolean;
  max: number;
}) {
  const kinds = SECTION_KINDS.filter((k) => allowChecklist || k !== 'scorecard');
  const update = (i: number, patch: Partial<SectionSpec>) => onChange(sections.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const add = () => {
    const key = uniqueKey(`section_${sections.length + 1}`, sections.map((s) => s.key));
    onChange([...sections, { key, title: '', kind: 'list', prompt: '', checklist: [] }]);
  };

  return (
    <div className="flex flex-col gap-3">
      {errors[''] && (
        <p className="text-[12px] text-danger-fg" role="alert">
          {errors['']}
        </p>
      )}
      <ol className="flex flex-col gap-3">
        {sections.map((s, i) => {
          const id = `section-${i}`;
          const n = i + 1;
          return (
            <li key={i} className="rounded-2xl border border-divider bg-surface p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-fg">
                  {n}. {s.title || 'Untitled section'}
                </span>
                <div className="flex items-center gap-1">
                  <IconButton type="button" size="sm" variant="plain" label={`Move section ${n} up`} disabled={i === 0} onClick={() => onChange(move(sections, i, i - 1))}>
                    <ArrowUp className="size-4" aria-hidden />
                  </IconButton>
                  <IconButton type="button" size="sm" variant="plain" label={`Move section ${n} down`} disabled={i === sections.length - 1} onClick={() => onChange(move(sections, i, i + 1))}>
                    <ArrowDown className="size-4" aria-hidden />
                  </IconButton>
                  <IconButton type="button" size="sm" variant="plain" label={`Remove section ${n}`} disabled={sections.length <= 1} onClick={() => onChange(sections.filter((_, j) => j !== i))}>
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Title" htmlFor={`${id}-title`} error={errors[`${i}.title`]}>
                  <Input
                    id={`${id}-title`}
                    value={s.title}
                    maxLength={80}
                    placeholder="e.g. Decisions"
                    onChange={(e) => update(i, { title: e.target.value, key: nextKeyForTitle(s.title, s.key, e.target.value, `section_${n}`) })}
                  />
                </Field>
                <Field label="Key" htmlFor={`${id}-key`} hint="Used to regenerate this section on its own" error={errors[`${i}.key`]}>
                  <Input id={`${id}-key`} value={s.key} maxLength={40} className="font-mono text-[14px]" onChange={(e) => update(i, { key: keyInput(e.target.value) })} />
                </Field>
                <Field label="Section type" htmlFor={`${id}-kind`} error={errors[`${i}.kind`]}>
                  <Select
                    id={`${id}-kind`}
                    value={s.kind}
                    onChange={(e) => {
                      const kind = e.target.value as SectionKind;
                      update(i, { kind, checklist: kind === 'scorecard' ? (s.checklist.length ? s.checklist : [{ key: 'item_1', label: '', guidance: '' }]) : s.checklist });
                    }}
                  >
                    {kinds.map((k) => (
                      <option key={k} value={k}>
                        {SECTION_KIND_LABEL[k]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <div className="mt-3">
                <Field label="Custom prompt (optional)" htmlFor={`${id}-prompt`} hint="Tell the AI what this section should contain. It never invents facts." error={errors[`${i}.prompt`]}>
                  <Textarea id={`${id}-prompt`} rows={2} value={s.prompt} maxLength={2000} onChange={(e) => update(i, { prompt: e.target.value })} />
                </Field>
              </div>
              {allowChecklist && s.kind === 'scorecard' && (
                <div className="mt-3">
                  <ChecklistEditor idPrefix={id} items={s.checklist} onChange={(checklist) => update(i, { checklist })} errors={scoped(errors, `${i}.checklist`)} legend="Scorecard checklist" />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div>
        <Button type="button" icon={<Plus className="size-4" aria-hidden />} onClick={add} disabled={sections.length >= max}>
          Add section
        </Button>
        {sections.length >= max && <span className="ml-2 text-[12px] text-fg-2">Up to {max} sections.</span>}
      </div>
    </div>
  );
}
