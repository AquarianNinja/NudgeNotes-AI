'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Cpu, History, Lock, MoreHorizontal, Sparkles, Undo2, Users } from 'lucide-react';
import { api, patch, post } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatDateTime, formatDuration } from '@/lib/format';
import { Banner, Button, Card, CardHeader, Dialog, EmptyState, Field, IconButton, Input, Menu, Pill, Select, Skeleton, Spinner, useToast } from '@/components/ui';
import { IdentityWarning } from './IdentityWarning';
import { LocalDiarizationPanel } from './LocalDiarizationPanel';
import { SpeakerLinesDialog } from './SpeakerLinesDialog';
import { SuggestionsReview } from './SuggestionsReview';
import { SituationCard } from './SituationCard';
import { SOURCE_LABEL, initials, speakersKey, swatch, type SpeakerDto, type SpeakersOverviewDto } from './speaker-ui';

/**
 * Meeting → Speakers tab (CS-08): APP01-F016 identification, APP01-F017 rename (scopes), APP07-F006
 * split/merge, APP07-F008 suggestions review, APP07-F003.1 contacts, APP07-F011 warning,
 * APP07-F014 situation rules, APP01-F018 on-device detection. Renames propagate instantly because
 * notes and actions reference speaker ids.
 */
interface Contact {
  id: string;
  name: string;
}

export function SpeakersView({ meetingId }: { meetingId: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: speakersKey(meetingId), queryFn: () => api<SpeakersOverviewDto>(`/api/meetings/${meetingId}/speakers`) });
  const contacts = useQuery({ queryKey: ['speakers', 'contacts'], queryFn: () => api<{ contacts: Contact[] }>('/api/speakers/contacts') });
  const [rename, setRename] = React.useState<SpeakerDto | null>(null);
  const [merge, setMerge] = React.useState<SpeakerDto | null>(null);
  const [lines, setLines] = React.useState<SpeakerDto | null>(null);
  const [contactFor, setContactFor] = React.useState<SpeakerDto | null>(null);
  const [detect, setDetect] = React.useState(false);
  const [historyOpen, setHistoryOpen] = React.useState(false);

  const refresh = () => qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
  const fail = (e: Error) => toast(e.message || 'Something went wrong', 'danger');
  const action = useMutation({
    mutationFn: (v: { speakerId: string; action: 'revert' | 'unmerge' | 'unlink_contact' }) => post(`/api/meetings/${meetingId}/speakers/${v.speakerId}`, { action: v.action }),
    onSuccess: () => {
      refresh();
      toast('Speaker updated', 'success');
    },
    onError: fail,
  });
  const runSources = useMutation({
    mutationFn: (a: 'run_clues' | 'match_contacts') => post<{ suggested?: number; jobId?: string }>(`/api/meetings/${meetingId}/speakers/suggestions`, { action: a }),
    onSuccess: (d, a) => {
      refresh();
      qc.invalidateQueries({ queryKey: ['jobs'] });
      toast(a === 'match_contacts' ? `${d.suggested ?? 0} contact match${d.suggested === 1 ? '' : 'es'} suggested` : 'Looking for names in the conversation…');
    },
    onError: fail,
  });

  if (q.isLoading) return <Skeleton className="h-64 w-full" />;
  if (q.isError || !q.data) return <Banner tone="danger" title="Speakers could not be loaded">{(q.error as Error)?.message}</Banner>;
  const d = q.data;
  const job = d.clueJob;
  const hasContacts = (contacts.data?.contacts.length ?? 0) > 0;

  return (
    <div className="flex flex-col gap-5">
      <IdentityWarning meetingId={meetingId} reminder={d.warning} />

      <Card>
        <CardHeader
          title="Speakers"
          subtitle={
            d.speakers.length
              ? `${d.speakers.length} speaker${d.speakers.length === 1 ? '' : 's'} in the latest transcript${d.unattributedLines ? ` · ${d.unattributedLines} line${d.unattributedLines === 1 ? '' : 's'} without a speaker` : ''}`
              : 'No speakers detected yet'
          }
          actions={
            <div className="flex flex-wrap justify-end gap-2">
              <Button size="sm" icon={<Cpu className="size-4" />} onClick={() => setDetect(true)} disabled={!d.transcriptVersionId}>
                Detect on this device
              </Button>
              {d.settings.clueSuggestions && !d.localOnly && (
                <Button size="sm" icon={<Sparkles className="size-4" />} onClick={() => runSources.mutate('run_clues')} loading={runSources.isPending && runSources.variables === 'run_clues'} disabled={!d.transcriptVersionId}>
                  Find names
                </Button>
              )}
              {d.settings.contactMatching && hasContacts && (
                <Button size="sm" icon={<Lock className="size-4" />} onClick={() => runSources.mutate('match_contacts')} loading={runSources.isPending && runSources.variables === 'match_contacts'}>
                  Match my contacts
                </Button>
              )}
            </div>
          }
        />
        <div className="px-5 pb-5 pt-3">
          <ClueStatus job={job} enabled={d.settings.clueSuggestions} localOnly={d.localOnly} />
          {!d.speakers.length ? (
            <EmptyState
              className="mt-3"
              icon={<Users className="size-5" />}
              title={d.transcriptVersionId ? 'No speakers in this transcript' : 'No transcript yet'}
              description={d.transcriptVersionId ? 'Run detection on this device, or transcribe with a cloud engine that labels speakers.' : 'Speakers appear here after the meeting is transcribed.'}
            />
          ) : (
            <ul className="mt-2 divide-y divide-divider">
              {d.speakers.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-3">
                  <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-fg', swatch(s.colorIndex))} aria-hidden>
                    {initials(s.label)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[15px] font-medium">{s.label}</span>
                      {s.label !== s.autoLabel && <span className="text-[12.5px] text-fg-3">({s.autoLabel})</span>}
                      <Pill tone={s.source === 'auto' ? 'neutral' : s.ownerOnly ? 'info' : ['clue', 'recognition', 'meeting_window'].includes(s.source) ? 'warning' : 'success'} icon={s.ownerOnly ? <Lock className="size-3" aria-hidden /> : undefined}>
                        {SOURCE_LABEL[s.source] ?? s.source}
                      </Pill>
                    </div>
                    <div className="mt-0.5 text-[12.5px] text-fg-2">
                      {s.lines} line{s.lines === 1 ? '' : 's'} · {formatDuration(s.talkMs)} talking
                    </div>
                  </div>
                  <Button size="sm" className="hidden sm:inline-flex" onClick={() => setRename(s)}>
                    Rename
                  </Button>
                  <Menu
                    trigger={(p) => (
                      <IconButton label={`More actions for ${s.label}`} size="md" variant="plain" {...p}>
                        <MoreHorizontal className="size-5" />
                      </IconButton>
                    )}
                    items={[
                      { label: 'Rename everywhere…', onSelect: () => setRename(s) },
                      { label: 'View lines · split · rename one line…', onSelect: () => setLines(s) },
                      { label: 'Merge into another speaker…', onSelect: () => setMerge(s), disabled: d.speakers.length < 2 },
                      ...(hasContacts ? [{ label: 'This is one of my contacts…', icon: <Lock className="size-4" aria-hidden />, onSelect: () => setContactFor(s) }] : []),
                      ...(s.ownerOnly ? [{ label: 'Remove contact name', onSelect: () => action.mutate({ speakerId: s.id, action: 'unlink_contact' }) }] : []),
                      'separator' as const,
                      { label: `Back to “${s.autoLabel}”`, onSelect: () => action.mutate({ speakerId: s.id, action: 'revert' }), disabled: s.source === 'auto' },
                    ]}
                  />
                </li>
              ))}
            </ul>
          )}
          {d.merged.length > 0 && (
            <div className="mt-3 rounded-2xl bg-surface-2 px-4 py-3">
              <div className="text-[13px] font-medium">Merged speakers</div>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {d.merged.map((m) => {
                  const target = d.speakers.find((s) => s.id === m.mergedInto);
                  return (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-fg-2">
                      <span>
                        {m.autoLabel} → {target?.label ?? 'another speaker'}
                      </span>
                      <Button size="sm" variant="ghost" icon={<Undo2 className="size-4" />} onClick={() => action.mutate({ speakerId: m.id, action: 'unmerge' })} disabled={action.isPending}>
                        Undo merge
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <p className="mt-4 text-[12.5px] text-fg-2">
            Renaming changes the name shown in the transcript, notes and actions straight away. It never changes who owns an action or a decision.
          </p>
        </div>
      </Card>

      <SuggestionsReview meetingId={meetingId} suggestions={d.suggestions} speakers={d.speakers} mentioned={d.clueRun?.mentioned ?? []} />

      <SituationCard situation={d.situation} recognition={d.recognition} />

      <div>
        <Button variant="ghost" size="sm" icon={<History className="size-4" />} aria-expanded={historyOpen} onClick={() => setHistoryOpen((o) => !o)}>
          {historyOpen ? 'Hide correction history' : 'Show correction history'}
        </Button>
        {historyOpen && <SpeakerHistory meetingId={meetingId} speakers={d.speakers} />}
      </div>

      <RenameDialog key={`rename-${rename?.id ?? 'none'}`} meetingId={meetingId} speaker={rename} onClose={() => setRename(null)} />
      <MergeDialog key={`merge-${merge?.id ?? 'none'}`} meetingId={meetingId} speaker={merge} speakers={d.speakers} onClose={() => setMerge(null)} />
      <ContactDialog meetingId={meetingId} speaker={contactFor} contacts={contacts.data?.contacts ?? []} onClose={() => setContactFor(null)} />
      <SpeakerLinesDialog key={`lines-${lines?.id ?? 'none'}`} meetingId={meetingId} speaker={lines} open={!!lines} onClose={() => setLines(null)} />
      <LocalDiarizationPanel meetingId={meetingId} transcriptVersionId={d.transcriptVersionId} audioAvailable={d.audioAvailable} open={detect} onClose={() => setDetect(false)} />
    </div>
  );
}

function ClueStatus({ job, enabled, localOnly }: { job: SpeakersOverviewDto['clueJob']; enabled: boolean; localOnly: boolean }) {
  if (localOnly) return <p className="text-[12.5px] text-fg-2">This meeting is Local Only, so name suggestions from the conversation (which use cloud AI) are not run.</p>;
  if (!enabled) return <p className="text-[12.5px] text-fg-2">Name suggestions from the conversation are switched off in Settings → Speakers.</p>;
  if (!job) return null;
  if (job.status === 'pending' || job.status === 'running')
    return (
      <div className="flex items-center gap-2 text-[13px] text-fg-2" role="status">
        <Spinner className="size-4" label="Finding names" /> Looking for names in the conversation…
      </div>
    );
  if (job.status === 'waiting')
    return (
      <Banner tone="warning" title="Name suggestions are waiting">
        {job.hint ?? 'This needs your action before it can run.'}
      </Banner>
    );
  if (job.status === 'failed')
    return (
      <Banner tone="danger" title="Name suggestions could not be created">
        {job.hint ?? 'Try again with “Find names”.'}
      </Banner>
    );
  return null;
}

function RenameDialog({ meetingId, speaker, onClose }: { meetingId: string; speaker: SpeakerDto | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  // Keyed by speaker id in the parent, so the initial name is set once per opening.
  const [name, setName] = React.useState(speaker && speaker.source !== 'auto' && !speaker.ownerOnly ? speaker.label : '');
  const m = useMutation({
    mutationFn: () => patch(`/api/meetings/${meetingId}/speakers/${speaker!.id}`, { label: name }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
      toast('Renamed everywhere in this meeting', 'success');
      onClose();
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  return (
    <Dialog
      open={!!speaker}
      onClose={onClose}
      size="sm"
      title={`Rename ${speaker?.autoLabel ?? 'speaker'}`}
      description="Everywhere in this meeting. To change a single line, use “View lines”."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" form="rename-speaker" type="submit" loading={m.isPending} disabled={!name.trim()}>
            Rename
          </Button>
        </>
      }
    >
      <form
        id="rename-speaker"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) m.mutate();
        }}
      >
        <Field label="Name" htmlFor="rename-speaker-name" hint="Shared with people you share this meeting with. Use “This is one of my contacts” for a name only you see.">
          <Input id="rename-speaker-name" value={name} maxLength={60} autoFocus onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </Field>
      </form>
    </Dialog>
  );
}

function MergeDialog({ meetingId, speaker, speakers, onClose }: { meetingId: string; speaker: SpeakerDto | null; speakers: SpeakerDto[]; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const others = speakers.filter((s) => s.id !== speaker?.id);
  const [target, setTarget] = React.useState(others[0]?.id ?? '');
  const m = useMutation({
    mutationFn: () => post(`/api/meetings/${meetingId}/speakers/merge`, { sourceId: speaker!.id, targetId: target }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
      toast('Speakers merged. You can undo this here.', 'success');
      onClose();
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  return (
    <Dialog
      open={!!speaker}
      onClose={onClose}
      size="sm"
      title={`Merge ${speaker?.label ?? ''}`}
      description="Use this when one person was detected as two speakers. All their lines move to the speaker you choose; a new transcript version is saved."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => m.mutate()} loading={m.isPending} disabled={!target}>
            Merge
          </Button>
        </>
      }
    >
      <Field label="Merge into" htmlFor="merge-target">
        <Select id="merge-target" value={target} onChange={(e) => setTarget(e.target.value)}>
          {others.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </Select>
      </Field>
    </Dialog>
  );
}

function ContactDialog({ meetingId, speaker, contacts, onClose }: { meetingId: string; speaker: SpeakerDto | null; contacts: Contact[]; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [filter, setFilter] = React.useState('');
  const m = useMutation({
    mutationFn: (contactId: string) => post(`/api/meetings/${meetingId}/speakers/contacts`, { speakerId: speaker!.id, contactId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
      toast('Contact name applied — only you see it', 'success');
      onClose();
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const list = contacts.filter((c) => c.name.toLowerCase().includes(filter.trim().toLowerCase())).slice(0, 100);
  return (
    <Dialog open={!!speaker} onClose={onClose} title={`Which contact is ${speaker?.autoLabel ?? 'this speaker'}?`} description="Contact names are private: shared copies, exports and AI requests keep showing “Speaker N”.">
      <div className="flex flex-col gap-3">
        <Field label="Search your contacts" htmlFor="contact-filter">
          <Input id="contact-filter" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </Field>
        <ul className="max-h-72 divide-y divide-divider overflow-y-auto rounded-2xl border border-divider">
          {list.map((c) => (
            <li key={c.id}>
              <button type="button" className="flex min-h-11 w-full items-center px-4 text-left text-[14px] hover:bg-surface-2 disabled:opacity-50" onClick={() => m.mutate(c.id)} disabled={m.isPending}>
                {c.name}
              </button>
            </li>
          ))}
          {!list.length && <li className="px-4 py-3 text-[13px] text-fg-2">No matching contacts.</li>}
        </ul>
      </div>
    </Dialog>
  );
}

interface LabelEvent {
  id: string;
  speakerId: string;
  oldLabel: string | null;
  newLabel: string;
  scope: 'line' | 'everywhere';
  source: string;
  at: number;
  byYou: boolean;
}

function SpeakerHistory({ meetingId, speakers }: { meetingId: string; speakers: SpeakerDto[] }) {
  const q = useQuery({ queryKey: ['meeting', meetingId, 'speakers', 'history'], queryFn: () => api<{ events: LabelEvent[] }>(`/api/meetings/${meetingId}/speakers/history`) });
  if (q.isLoading) return <Skeleton className="mt-2 h-20 w-full" />;
  if (!q.data?.events.length) return <p className="mt-2 text-[13px] text-fg-2">No name changes yet.</p>;
  const byId = new Map(speakers.map((s) => [s.id, s]));
  return (
    <ol className="mt-2 divide-y divide-divider rounded-[20px] border border-divider bg-surface px-4">
      {q.data.events.map((e) => (
        <li key={e.id} className="py-2.5 text-[13px]">
          <span className="font-medium">{e.oldLabel ?? byId.get(e.speakerId)?.autoLabel ?? 'Speaker'}</span> → <span className="font-medium">{e.newLabel}</span>
          <span className="text-fg-2">
            {' '}
            · {e.scope === 'line' ? 'one line' : 'everywhere'} · {e.byYou ? 'you' : 'system'} · {formatDateTime(e.at)}
          </span>
        </li>
      ))}
    </ol>
  );
}
