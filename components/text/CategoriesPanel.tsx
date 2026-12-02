'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { api, del, patch, post } from '@/lib/api';
import { Button, ConfirmDialog, EmptyState, Field, IconButton, Input, Pill, Skeleton, Switch, Textarea, useToast } from '@/components/ui';

/**
 * Vocabulary categories with toggles (APP01-F011) — ~15 built-in industry categories (APP01-F033;
 * placeholders marked "pending confirmation") plus your own categories and words.
 */
interface Category {
  id: string;
  name: string;
  description: string | null;
  builtin: boolean;
  pendingConfirmation: boolean;
  enabled: boolean;
  termCount: number;
}

export function CategoriesPanel() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['dictionary', 'categories'], queryFn: () => api<{ categories: Category[] }>('/api/dictionary/categories') });
  const [name, setName] = React.useState('');
  const [open, setOpen] = React.useState<string | null>(null);
  const [remove, setRemove] = React.useState<Category | null>(null);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['dictionary'] });
  };
  const toggle = useMutation({
    mutationFn: (v: { id: string; enabled: boolean }) => patch(`/api/dictionary/categories/${v.id}`, { enabled: v.enabled }),
    onMutate: (v) => {
      qc.setQueryData<{ categories: Category[] }>(['dictionary', 'categories'], (old) => old && { categories: old.categories.map((c) => (c.id === v.id ? { ...c, enabled: v.enabled } : c)) });
    },
    onSettled: refresh,
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const create = useMutation({
    mutationFn: () => post<{ id: string }>('/api/dictionary/categories', { name }),
    onSuccess: (d) => {
      setName('');
      setOpen(d.id);
      refresh();
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const delCat = useMutation({
    mutationFn: (id: string) => del(`/api/dictionary/categories/${id}`),
    onSuccess: () => {
      setRemove(null);
      refresh();
      toast('Category deleted');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });

  if (q.isLoading) return <Skeleton className="h-64 w-full" />;
  const cats = q.data?.categories ?? [];
  const own = cats.filter((c) => !c.builtin);
  const builtin = cats.filter((c) => c.builtin);

  const row = (c: Category) => (
    <li key={c.id} className="flex flex-col">
      <div className="flex min-h-14 items-center gap-3 px-4 py-2.5">
        <button
          type="button"
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left"
          aria-expanded={open === c.id}
          aria-controls={`cat-${c.id}`}
          onClick={() => setOpen((o) => (o === c.id ? null : c.id))}
        >
          {open === c.id ? <ChevronDown className="size-4 shrink-0 text-fg-2" aria-hidden /> : <ChevronRight className="size-4 shrink-0 text-fg-2" aria-hidden />}
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2 text-[14px] font-medium">
              {c.name}
              {c.pendingConfirmation && <Pill tone="warning">Pending confirmation</Pill>}
            </span>
            <span className="block text-[12.5px] text-fg-2">
              {c.termCount} word{c.termCount === 1 ? '' : 's'}
              {c.description && !c.pendingConfirmation ? ` · ${c.description}` : ''}
            </span>
          </span>
        </button>
        <Switch label={`Use ${c.name}`} checked={c.enabled} onChange={(v) => toggle.mutate({ id: c.id, enabled: v })} />
      </div>
      {open === c.id && (
        <div id={`cat-${c.id}`} className="border-t border-divider bg-surface-2/50 px-4 py-3">
          <CategoryTerms category={c} onChanged={refresh} />
          {!c.builtin && (
            <Button size="sm" variant="ghost" className="mt-3 text-danger-fg" icon={<Trash2 className="size-4" />} onClick={() => setRemove(c)}>
              Delete category
            </Button>
          )}
        </div>
      )}
    </li>
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2" aria-labelledby="own-cats">
        <h3 id="own-cats" className="label-caps px-1">
          Your categories
        </h3>
        <form
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) create.mutate();
          }}
        >
          <div className="flex-1">
            <Field label="New category" htmlFor="new-cat">
              <Input id="new-cat" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="e.g. Client names, Project codes" />
            </Field>
          </div>
          <Button type="submit" icon={<Plus className="size-4" />} loading={create.isPending} disabled={!name.trim()}>
            Create
          </Button>
        </form>
        {own.length ? (
          <ul className="divide-y divide-divider overflow-hidden rounded-[20px] border border-divider bg-surface">{own.map(row)}</ul>
        ) : (
          <EmptyState title="No categories of your own yet" description="Group the names, products and jargon you use so transcription recognises them." />
        )}
      </section>
      <section className="flex flex-col gap-2" aria-labelledby="builtin-cats">
        <h3 id="builtin-cats" className="label-caps px-1">
          Industry vocabularies
        </h3>
        <ul className="divide-y divide-divider overflow-hidden rounded-[20px] border border-divider bg-surface">{builtin.map(row)}</ul>
        <p className="px-1 text-[12px] text-fg-2">Categories marked “Pending confirmation” are placeholders: the full industry list for the first release is not final yet.</p>
      </section>
      <ConfirmDialog
        open={!!remove}
        onClose={() => setRemove(null)}
        onConfirm={() => remove && delCat.mutate(remove.id)}
        loading={delCat.isPending}
        tone="danger"
        title={`Delete “${remove?.name ?? ''}”?`}
        description="Its words stop being used for transcription. Transcripts you already have are not changed."
        confirmLabel="Delete"
      />
    </div>
  );
}

function CategoryTerms({ category, onChanged }: { category: Category; onChanged: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['dictionary', 'terms', category.id], queryFn: () => api<{ terms: { id: string; term: string }[] }>(`/api/dictionary/categories/${category.id}`) });
  const [text, setText] = React.useState('');
  const add = useMutation({
    mutationFn: () => post<{ added: number; rejected: string[] }>(`/api/dictionary/categories/${category.id}/terms`, { terms: text.split(/[\n,]/) }),
    onSuccess: (d) => {
      setText('');
      qc.invalidateQueries({ queryKey: ['dictionary', 'terms', category.id] });
      onChanged();
      toast(d.rejected.length ? `Added ${d.added}. ${d.rejected.length} too long to use: ${d.rejected.slice(0, 3).join(', ')}` : `Added ${d.added} word${d.added === 1 ? '' : 's'}`, d.rejected.length ? 'danger' : 'success');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const remove = useMutation({
    mutationFn: (termId: string) => del(`/api/dictionary/categories/${category.id}/terms`, { termId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dictionary', 'terms', category.id] });
      onChanged();
    },
  });
  if (q.isLoading) return <Skeleton className="h-10 w-full" />;
  const terms = q.data?.terms ?? [];
  return (
    <div className="flex flex-col gap-3">
      {terms.length ? (
        <ul className="flex flex-wrap gap-1.5" aria-label={`Words in ${category.name}`}>
          {terms.map((t) => (
            <li key={t.id} className="inline-flex h-8 items-center gap-1 rounded-full border border-divider bg-surface pl-3 pr-1 text-[13px]">
              {t.term}
              {!category.builtin && (
                <IconButton label={`Remove ${t.term}`} size="sm" variant="plain" className="size-7" onClick={() => remove.mutate(t.id)}>
                  <X className="size-3.5" />
                </IconButton>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-fg-2">No words yet.</p>
      )}
      {!category.builtin && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) add.mutate();
          }}
        >
          <Field label="Add words" htmlFor={`terms-${category.id}`} hint="One per line or separated by commas.">
            <Textarea id={`terms-${category.id}`} rows={2} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <div>
            <Button type="submit" size="sm" loading={add.isPending} disabled={!text.trim()}>
              Add words
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
