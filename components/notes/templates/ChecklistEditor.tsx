'use client';

/**
 * Checklist editor for scorecards (APP01-F039.2 / APP06-F002): the items a meeting should cover, e.g.
 * "6 of 8 covered". Grades MEETING coverage only — never people (APP04-F002.1 / APP03-F002 rules).
 */
import * as React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button, Field, IconButton, Input } from '@/components/ui';
import type { ChecklistItemSpec } from '@/components/notes/template-config';
import { keyInput, move, nextKeyForTitle, uniqueKey, type FieldErrors } from './form';

const MAX_ITEMS = 30;

export function ChecklistEditor({
  items,
  onChange,
  errors,
  idPrefix,
  legend = 'Checklist items',
}: {
  items: ChecklistItemSpec[];
  onChange: (items: ChecklistItemSpec[]) => void;
  errors: FieldErrors;
  idPrefix: string;
  legend?: string;
}) {
  const update = (i: number, patch: Partial<ChecklistItemSpec>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const add = () => {
    const key = uniqueKey(`item_${items.length + 1}`, items.map((i) => i.key));
    onChange([...items, { key, label: '', guidance: '' }]);
  };
  return (
    <fieldset className="flex flex-col gap-3 rounded-2xl border border-divider bg-surface-2 p-3 sm:p-4">
      <legend className="px-1 text-[13px] font-semibold text-fg">{legend}</legend>
      <p className="text-[12.5px] text-fg-2">
        Each item is marked covered only when the transcript shows it was discussed, with evidence. This checks the meeting&apos;s coverage of topics — it never scores
        or ranks people.
      </p>
      {errors[''] && (
        <p className="text-[12px] text-danger-fg" role="alert">
          {errors['']}
        </p>
      )}
      {!items.length && <p className="text-[13px] text-fg-2">No items yet.</p>}
      <ol className="flex flex-col gap-3">
        {items.map((it, i) => {
          const base = `${idPrefix}-item-${i}`;
          return (
            <li key={i} className="rounded-xl border border-divider bg-surface p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-fg-2">Item {i + 1}</span>
                <div className="flex items-center gap-1">
                  <IconButton type="button" size="sm" variant="plain" label={`Move item ${i + 1} up`} disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))}>
                    <ArrowUp className="size-4" aria-hidden />
                  </IconButton>
                  <IconButton type="button" size="sm" variant="plain" label={`Move item ${i + 1} down`} disabled={i === items.length - 1} onClick={() => onChange(move(items, i, i + 1))}>
                    <ArrowDown className="size-4" aria-hidden />
                  </IconButton>
                  <IconButton type="button" size="sm" variant="plain" label={`Remove item ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))}>
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
                <Field label="What should be covered" htmlFor={`${base}-label`} error={errors[`${i}.label`]}>
                  <Input
                    id={`${base}-label`}
                    value={it.label}
                    maxLength={160}
                    placeholder="e.g. Budget discussed"
                    onChange={(e) => update(i, { label: e.target.value, key: nextKeyForTitle(it.label, it.key, e.target.value, `item_${i + 1}`) })}
                  />
                </Field>
                <Field label="Key" htmlFor={`${base}-key`} hint="lower_snake_case" error={errors[`${i}.key`]}>
                  <Input id={`${base}-key`} value={it.key} maxLength={40} className="font-mono text-[14px]" onChange={(e) => update(i, { key: keyInput(e.target.value) })} />
                </Field>
              </div>
              <div className="mt-3">
                <Field label="Guidance (optional)" htmlFor={`${base}-guidance`} error={errors[`${i}.guidance`]}>
                  <Input id={`${base}-guidance`} value={it.guidance} maxLength={400} placeholder="What counts as covered" onChange={(e) => update(i, { guidance: e.target.value })} />
                </Field>
              </div>
            </li>
          );
        })}
      </ol>
      <div>
        <Button type="button" size="sm" icon={<Plus className="size-4" aria-hidden />} onClick={add} disabled={items.length >= MAX_ITEMS}>
          Add item
        </Button>
        {items.length >= MAX_ITEMS && <span className="ml-2 text-[12px] text-fg-2">Up to {MAX_ITEMS} items.</span>}
      </div>
    </fieldset>
  );
}
