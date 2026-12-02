'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Lock, Sparkles, UserRound, Users } from 'lucide-react';
import { api, post } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Button, Dialog, Field, Input, Skeleton, useToast } from '@/components/ui';
import { BASIS_LABEL, confidenceLabel, initials, speakersKey, swatch, type SpeakersOverviewDto } from './speaker-ui';

/**
 * Assign speakers from the summary (APP07-F009). Embeddable anywhere a speaker name is shown (the
 * summary page owned by CS-10 embeds it next to action/decision owners).
 * Assigning NAMES the speaker: the item keeps its stable speaker id and its owner never changes
 * (APP01-F017.2). Options: type a name · accept a suggestion · pick a private contact (owner-only,
 * APP07-F010) · "same person as" another speaker (merge, APP07-F006).
 */
export interface AssignSpeakerMenuProps {
  meetingId: string;
  speakerId: string;
  /** Summary item (action, decision…) the menu was opened from — audit context only. */
  itemId?: string;
  /** Current label to show on the trigger (falls back to the speakers list). */
  label?: string;
  className?: string;
  /** Called after a successful assignment. */
  onAssigned?: (speakerId: string) => void;
}

interface Contact {
  id: string;
  name: string;
}

export function AssignSpeakerMenu({ meetingId, speakerId, itemId, label, className, onAssigned }: AssignSpeakerMenuProps) {
  const [open, setOpen] = React.useState(false);
  const qc = useQueryClient();
  const toast = useToast();
  const ov = useQuery({ queryKey: speakersKey(meetingId), queryFn: () => api<SpeakersOverviewDto>(`/api/meetings/${meetingId}/speakers`), enabled: open || !label });
  const contacts = useQuery({ queryKey: ['speakers', 'contacts'], queryFn: () => api<{ contacts: Contact[] }>('/api/speakers/contacts'), enabled: open });
  const speaker = ov.data?.speakers.find((s) => s.id === speakerId);
  const shown = label ?? speaker?.label ?? 'Speaker';
  const suggestions = ov.data?.suggestions.filter((s) => s.speakerId === speakerId) ?? [];
  const others = ov.data?.speakers.filter((s) => s.id !== speakerId) ?? [];
  // Contact names are owner-only, so they are never pre-filled as a shared name.
  const initialName = speaker && speaker.source !== 'auto' && !speaker.ownerOnly ? speaker.label : '';

  const assign = useMutation({
    mutationFn: (body: Record<string, unknown>) => post(`/api/meetings/${meetingId}/speakers/${speakerId}/assign`, { ...body, itemId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
      setOpen(false);
      toast('Speaker updated everywhere in this meeting', 'success');
      onAssigned?.(speakerId);
    },
    onError: (e: Error) => toast(e.message || 'Could not update the speaker', 'danger'),
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Change who “${shown}” is`}
        className={cn('inline-flex min-h-8 items-center gap-1.5 rounded-full border border-divider bg-surface px-2.5 text-[13px] font-medium text-fg hover:bg-surface-2', className)}
      >
        <UserRound className="size-3.5 text-fg-2" aria-hidden />
        <span className="max-w-[14rem] truncate">{shown}</span>
        <ChevronDown className="size-3.5 text-fg-3" aria-hidden />
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Who is ${speaker?.autoLabel ?? shown}?`}
        description="This changes the name shown for this speaker everywhere in the meeting. It never changes who owns an action or decision."
      >
        {ov.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <div className="flex flex-col gap-6">
            <NameForm key={`${speakerId}:${initialName}`} initial={initialName} saving={assign.isPending} onSave={(n) => assign.mutate({ label: n })} />

            {suggestions.length > 0 && (
              <section aria-labelledby="assign-suggestions">
                <h3 id="assign-suggestions" className="label-caps mb-2 flex items-center gap-1.5">
                  <Sparkles className="size-3.5" aria-hidden /> Suggestions
                </h3>
                <ul className="flex flex-col gap-2">
                  {suggestions.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface-2 px-3 py-2">
                      <div className="min-w-0 text-[13.5px]">
                        <span className="font-medium">{s.label}</span>
                        <span className="text-fg-2">
                          {' '}
                          · {BASIS_LABEL[s.basis ?? ''] ?? 'Suggestion'} · {confidenceLabel(s.confidence)}
                          {s.ownerOnly ? ' · only you see this name' : ''}
                        </span>
                      </div>
                      <Button size="sm" onClick={() => assign.mutate({ claimId: s.id })} disabled={assign.isPending}>
                        Use this
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="assign-contacts">
              <h3 id="assign-contacts" className="label-caps mb-2 flex items-center gap-1.5">
                <Lock className="size-3.5" aria-hidden /> Your private contacts
              </h3>
              {contacts.isLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : contacts.data?.contacts.length ? (
                <>
                  <p className="mb-2 text-[12.5px] text-fg-2">Only you see contact names. Everyone else keeps seeing “{speaker?.autoLabel ?? 'Speaker N'}”.</p>
                  <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
                    {contacts.data.contacts.map((c) => (
                      <Button key={c.id} size="sm" variant="secondary" onClick={() => assign.mutate({ contactId: c.id })} disabled={assign.isPending}>
                        {c.name}
                      </Button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-[13px] text-fg-2">No private contacts yet. Add them in Settings → Speakers.</p>
              )}
            </section>

            {others.length > 0 && (
              <section aria-labelledby="assign-same">
                <h3 id="assign-same" className="label-caps mb-2 flex items-center gap-1.5">
                  <Users className="size-3.5" aria-hidden /> Same person as…
                </h3>
                <p className="mb-2 text-[12.5px] text-fg-2">Merges the two speakers. You can undo this from the Speakers tab.</p>
                <div className="flex flex-wrap gap-2">
                  {others.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => assign.mutate({ sameAsSpeakerId: o.id })}
                      disabled={assign.isPending}
                      className="inline-flex min-h-9 items-center gap-2 rounded-full border border-divider bg-surface px-3 text-[13px] hover:bg-surface-2 disabled:opacity-50"
                    >
                      <span className={cn('flex size-6 items-center justify-center rounded-full text-[11px] font-semibold text-fg', swatch(o.colorIndex))} aria-hidden>
                        {initials(o.label)}
                      </span>
                      {o.label}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </Dialog>
    </>
  );
}

function NameForm({ initial, saving, onSave }: { initial: string; saving: boolean; onSave: (name: string) => void }) {
  const [name, setName] = React.useState(initial);
  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSave(name);
      }}
    >
      <div className="flex-1">
        <Field label="Name" htmlFor="assign-speaker-name" hint="Shared with people you share the meeting with.">
          <Input id="assign-speaker-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </Field>
      </div>
      <Button type="submit" variant="primary" loading={saving} disabled={!name.trim()}>
        Save name
      </Button>
    </form>
  );
}
