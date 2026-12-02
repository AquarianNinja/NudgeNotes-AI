'use client';

import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Lock, Pencil, X } from 'lucide-react';
import { post } from '@/lib/api';
import { formatClock } from '@/lib/format';
import { Button, Card, CardHeader, Input, Pill, useToast } from '@/components/ui';
import { BASIS_LABEL, SUGGESTION_SOURCE, confidenceLabel, type SpeakerDto, type SuggestionDto } from './speaker-ui';

/**
 * Review screen (APP07-F008): every suggestion with its source, confidence and supporting excerpts.
 * Nothing is applied until you accept it (auto-apply is off by default; OQ-38 threshold unresolved).
 */
export function SuggestionsReview({ meetingId, suggestions, speakers, mentioned }: { meetingId: string; suggestions: SuggestionDto[]; speakers: SpeakerDto[]; mentioned: string[] }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = React.useState<string | null>(null);
  const [name, setName] = React.useState('');
  const byId = new Map(speakers.map((s) => [s.id, s]));
  const decide = useMutation({
    mutationFn: (v: { id: string; decision: 'accept' | 'reject'; label?: string }) => post(`/api/meetings/${meetingId}/speakers/suggestions/${v.id}`, { decision: v.decision, label: v.label ?? null }),
    onSuccess: (_d, v) => {
      setEditing(null);
      qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
      toast(v.decision === 'accept' ? 'Name applied everywhere in this meeting' : 'Suggestion dismissed', v.decision === 'accept' ? 'success' : 'info');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });

  if (!suggestions.length && !mentioned.length) return null;
  return (
    <Card>
      <CardHeader title="Name suggestions" subtitle="Check each suggestion against the excerpts. Nothing changes until you accept it." />
      <div className="flex flex-col gap-3 px-5 pb-5 pt-4">
        {suggestions.map((s) => {
          const sp = byId.get(s.speakerId);
          return (
            <article key={s.id} className="rounded-2xl border border-divider p-4" aria-label={`Suggestion: ${sp?.label ?? 'speaker'} may be ${s.label}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[14.5px]">
                    <span className="font-medium">{sp?.label ?? 'A speaker'}</span> may be <span className="font-semibold">{s.label}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Pill tone="info">{SUGGESTION_SOURCE[s.source] ?? s.source}</Pill>
                    {s.basis && <Pill>{BASIS_LABEL[s.basis] ?? s.basis}</Pill>}
                    <Pill tone={(s.confidence ?? 0) >= 0.85 ? 'success' : (s.confidence ?? 0) >= 0.6 ? 'info' : 'warning'}>{confidenceLabel(s.confidence)}</Pill>
                    {s.ambiguous && <Pill tone="warning">Same name suggested for another speaker</Pill>}
                    {s.ownerOnly && (
                      <Pill icon={<Lock className="size-3" aria-hidden />}>Only you see this name</Pill>
                    )}
                    {s.status === 'auto_applied' && <Pill tone="warning">Applied automatically</Pill>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="primary" icon={<Check className="size-4" />} onClick={() => decide.mutate({ id: s.id, decision: 'accept' })} disabled={decide.isPending}>
                    {s.status === 'auto_applied' ? 'Keep' : 'Accept'}
                  </Button>
                  {s.source !== 'contact' && (
                    <Button
                      size="sm"
                      icon={<Pencil className="size-4" />}
                      onClick={() => {
                        setEditing(s.id);
                        setName(s.label);
                      }}
                    >
                      Edit
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" icon={<X className="size-4" />} onClick={() => decide.mutate({ id: s.id, decision: 'reject' })} disabled={decide.isPending}>
                    {s.status === 'auto_applied' ? 'Undo' : 'Dismiss'}
                  </Button>
                </div>
              </div>
              {s.evidence.length > 0 && (
                <ul className="mt-3 flex flex-col gap-1.5" aria-label="Supporting excerpts">
                  {s.evidence.map((e, i) => (
                    <li key={i} className="rounded-xl bg-surface-2 px-3 py-2 text-[13px] text-fg-2">
                      <span className="tabular mr-2 text-fg-3">{formatClock(e.startMs)}</span>
                      <span className="text-fg-3">{byId.get(e.speakerId ?? '')?.label ?? 'Speaker'}:</span> “{e.quote}”
                    </li>
                  ))}
                </ul>
              )}
              {editing === s.id && (
                <form
                  className="mt-3 flex flex-col gap-2 sm:flex-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (name.trim()) decide.mutate({ id: s.id, decision: 'accept', label: name });
                  }}
                >
                  <label htmlFor={`sug-${s.id}`} className="sr-only">
                    Name
                  </label>
                  <Input id={`sug-${s.id}`} value={name} maxLength={60} autoFocus onChange={(e) => setName(e.target.value)} className="sm:max-w-xs" />
                  <Button type="submit" variant="primary" disabled={!name.trim()} loading={decide.isPending}>
                    Save name
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                </form>
              )}
            </article>
          );
        })}
        {mentioned.length > 0 && (
          <div className="rounded-2xl bg-surface-2 px-4 py-3">
            <div className="text-[13px] font-medium">Mentioned, but not shown speaking</div>
            <p className="mt-0.5 text-[12.5px] text-fg-2">These people were talked about. They are not suggested as speakers.</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {mentioned.map((n) => (
                <Pill key={n}>{n}</Pill>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
