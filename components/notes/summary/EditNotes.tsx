'use client';

/**
 * Non-destructive editing (APP07-F043): saving creates a new draft version from the version you started
 * with; if the notes changed elsewhere the save is refused (409) and nothing is overwritten. Item owners are
 * read-only here — real ownership changes go through the Action Center's authorised reassignment workflow
 * (APP01-F017.2 / APP01-F039).
 */
import * as React from 'react';
import { Trash2, Info } from 'lucide-react';
import type { NotesContent } from '@/lib/contracts';
import { Banner, Button, Field, IconButton, Input, Textarea, useToast } from '@/components/ui';
import { api, ApiClientError } from '@/lib/api';
import type { NotesVersionMeta, SpeakerLabelDTO } from '@/components/notes/types';
import { ITEM_KIND_LABEL } from './labels';

interface ItemDraft {
  id: string;
  text: string;
  due: string;
  kind: string;
  owner: string | null;
  locked: boolean;
}
interface SectionDraft {
  key: string;
  title: string;
  markdown: string;
  items: ItemDraft[];
}

function initial(content: NotesContent, speakers: Record<string, SpeakerLabelDTO>): { summary: string; sections: SectionDraft[] } {
  return {
    summary: content.summary ?? '',
    sections: content.sections.map((s) => ({
      key: s.key,
      title: s.title,
      markdown: s.markdown ?? '',
      items: (s.items ?? []).map((i) => ({
        id: i.id,
        text: i.text,
        due: i.due ?? '',
        kind: i.kind,
        owner: i.ownerSpeakerId ? (speakers[i.ownerSpeakerId]?.label ?? 'Unknown speaker') : (i.ownerText ?? null),
        locked: i.kind === 'checklist',
      })),
    })),
  };
}

export function EditNotes({
  meetingId,
  base,
  speakers,
  onSaved,
  onCancel,
  onReload,
}: {
  meetingId: string;
  base: { meta: NotesVersionMeta; content: NotesContent };
  speakers: Record<string, SpeakerLabelDTO>;
  onSaved: () => void;
  onCancel: () => void;
  onReload: () => void;
}) {
  const toast = useToast();
  const [draft, setDraft] = React.useState(() => initial(base.content, speakers));
  const [saving, setSaving] = React.useState(false);
  const [conflict, setConflict] = React.useState(false);

  const setSection = (key: string, fn: (s: SectionDraft) => SectionDraft) => setDraft((d) => ({ ...d, sections: d.sections.map((s) => (s.key === key ? fn(s) : s)) }));

  async function save() {
    if (draft.sections.some((s) => s.items.some((i) => !i.locked && !i.text.trim()))) {
      toast('An item cannot be empty — remove it instead.', 'danger');
      return;
    }
    setSaving(true);
    try {
      const res = await api<{ unchanged: boolean }>(`/api/meetings/${meetingId}/notes`, {
        method: 'PUT',
        json: {
          baseVersionId: base.meta.id,
          summary: draft.summary,
          sections: draft.sections.map((s) => ({
            key: s.key,
            markdown: s.markdown,
            items: s.items.map((i) => ({ id: i.id, text: i.text.trim(), due: i.due.trim() ? i.due.trim() : null })),
          })),
        },
      });
      toast(res.unchanged ? 'No changes to save' : 'Saved as a new draft version', 'success');
      onSaved();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) setConflict(true);
      else toast(err instanceof ApiClientError ? err.message : 'Could not save your edits', 'danger');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      aria-label="Edit notes"
    >
      {conflict && (
        <Banner
          tone="danger"
          title="These notes changed elsewhere"
          action={
            <Button type="button" size="sm" variant="secondary" onClick={onReload}>
              Reload latest
            </Button>
          }
        >
          Nothing was overwritten. Copy anything you want to keep, then reload the latest version and edit again.
        </Banner>
      )}
      <p className="flex items-start gap-2 text-[13px] text-fg-2">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Saving creates a new draft version — the AI version stays in history. Owner changes happen in the Action Center reassignment workflow.
      </p>
      <Field label="Summary" htmlFor="edit-summary">
        <Textarea id="edit-summary" rows={4} value={draft.summary} maxLength={4000} onChange={(e) => setDraft((d) => ({ ...d, summary: e.target.value }))} />
      </Field>
      {draft.sections.map((s) => (
        <fieldset key={s.key} className="flex flex-col gap-3 rounded-[20px] border border-divider p-4">
          <legend className="px-1 text-[15px] font-semibold text-fg">{s.title}</legend>
          <Field label="Text" htmlFor={`edit-md-${s.key}`} hint="Markdown: **bold**, - lists, ### sub-headings.">
            <Textarea id={`edit-md-${s.key}`} rows={Math.min(12, Math.max(3, s.markdown.split('\n').length + 1))} value={s.markdown} onChange={(e) => setSection(s.key, (x) => ({ ...x, markdown: e.target.value }))} />
          </Field>
          {s.items.length > 0 && (
            <ul className="flex flex-col gap-3" aria-label={`${s.title} items`}>
              {s.items.map((i, idx) => (
                <li key={i.id} className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="label-caps">
                      {ITEM_KIND_LABEL[i.kind as keyof typeof ITEM_KIND_LABEL] ?? i.kind} {idx + 1}
                      {i.owner ? ` · owner ${i.owner}` : ''}
                    </span>
                    {!i.locked && (
                      <IconButton
                        type="button"
                        size="sm"
                        variant="plain"
                        label={`Remove ${ITEM_KIND_LABEL[i.kind as keyof typeof ITEM_KIND_LABEL] ?? 'item'} ${idx + 1}`}
                        onClick={() => setSection(s.key, (x) => ({ ...x, items: x.items.filter((y) => y.id !== i.id) }))}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </IconButton>
                    )}
                  </div>
                  {i.locked ? (
                    <p className="text-[14px] text-fg">{i.text}</p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_10rem]">
                      <Input aria-label={`Text of item ${idx + 1} in ${s.title}`} value={i.text} maxLength={1500} onChange={(e) => setSection(s.key, (x) => ({ ...x, items: x.items.map((y) => (y.id === i.id ? { ...y, text: e.target.value } : y)) }))} />
                      <Input aria-label={`Due date of item ${idx + 1} in ${s.title}`} placeholder="Due (as stated)" value={i.due} maxLength={80} onChange={(e) => setSection(s.key, (x) => ({ ...x, items: x.items.map((y) => (y.id === i.id ? { ...y, due: e.target.value } : y)) }))} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </fieldset>
      ))}
      <div className="sticky bottom-20 z-10 flex flex-wrap justify-end gap-2 rounded-full border border-divider bg-surface/95 p-2 shadow-[var(--shadow-soft)] lg:bottom-4">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={saving} disabled={conflict}>
          Save as new version
        </Button>
      </div>
    </form>
  );
}
