'use client';

/**
 * Official AI notes document (APP01-F022 / APP01-F039): summary, template sections, extracted items with
 * owners (stable speaker ids resolved at render time — APP01-F017.2), deadlines, "not established" /
 * "unresolved" marks, checklist scorecards (APP01-F039.2, coverage only) and evidence chips that jump to the
 * transcript. Section regeneration is non-destructive (APP07-F043).
 */
import * as React from 'react';
import { AssignSpeakerMenu } from '@/components/speakers/AssignSpeakerMenu';
import {
  CalendarClock,
  CircleHelp,
  FileText,
  Gavel,
  Lightbulb,
  Link2,
  ListChecks,
  RefreshCw,
  Square,
  SquareCheckBig,
  TriangleAlert,
  CheckSquare,
  Dot,
} from 'lucide-react';
import type { NoteItem, NoteItemKind, NoteSection, NotesContent } from '@/lib/contracts';
import { Button, Pill, useToast } from '@/components/ui';
import { post, ApiClientError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { NotesMarkdown } from '@/components/notes/NotesMarkdown';
import { EvidenceList } from '@/components/notes/EvidenceChip';
import { resolveSpeakerTokens } from '@/components/notes/tokens';
import type { SpeakerLabelDTO } from '@/components/notes/types';
import { ITEM_KIND_LABEL } from './labels';
import { ConfirmGenerateDialog } from './ConfirmGenerateDialog';

const KIND_ICON: Record<NoteItemKind, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  decision: Gavel,
  action: CheckSquare,
  question: CircleHelp,
  risk: TriangleAlert,
  dependency: Link2,
  assumption: Lightbulb,
  deadline: CalendarClock,
  point: Dot,
  requirement: ListChecks,
  checklist: ListChecks,
};

function ownerLabel(item: NoteItem, speakers: Record<string, SpeakerLabelDTO>) {
  if (item.ownerSpeakerId) return speakers[item.ownerSpeakerId]?.label ?? 'Unknown speaker';
  return item.ownerText ?? null;
}

function ItemRow({ item, meetingId, speakers }: { item: NoteItem; meetingId: string; speakers: Record<string, SpeakerLabelDTO> }) {
  const label = (id: string) => speakers[id]?.label;
  const text = resolveSpeakerTokens(item.text, label, 'a speaker');
  const owner = ownerLabel(item, speakers);
  if (item.kind === 'checklist') {
    const Icon = item.covered ? SquareCheckBig : Square;
    return (
      <li className="flex items-start gap-3 py-2.5">
        <Icon className={cn('mt-0.5 size-5 shrink-0', item.covered ? 'text-success' : 'text-fg-3')} aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] text-fg">
            {text}
            <span className="sr-only">{item.covered ? ' — covered' : ' — not covered'}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Pill tone={item.covered ? 'success' : 'neutral'}>{item.covered ? 'Covered' : 'Not covered or not established'}</Pill>
            <EvidenceList meetingId={meetingId} evidence={item.evidence} speakers={speakers} />
          </div>
        </div>
      </li>
    );
  }
  const Icon = KIND_ICON[item.kind] ?? Dot;
  return (
    <li className="flex items-start gap-3 py-2.5">
      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-fg-2" title={ITEM_KIND_LABEL[item.kind]}>
        <Icon className="size-3.5" aria-hidden />
        <span className="sr-only">{ITEM_KIND_LABEL[item.kind]}:</span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[14.5px] leading-relaxed text-fg">{text}</div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-fg-2">
          {owner && (item.kind === 'action' || item.kind === 'deadline' || item.ownerSpeakerId) && (
            <span className="inline-flex items-center gap-1">
              <span className="text-fg-3">Owner </span>
              {item.ownerSpeakerId ? (
                // APP07-F009: name the speaker from the summary. The item keeps its stable speaker id (APP01-F017.2).
                <AssignSpeakerMenu meetingId={meetingId} speakerId={item.ownerSpeakerId} itemId={item.id} label={owner} />
              ) : (
                <span className="font-medium text-fg">{owner}</span>
              )}
            </span>
          )}
          {item.due && (
            <span>
              <span className="text-fg-3">Due </span>
              <span className="font-medium text-fg">{item.due}</span>
            </span>
          )}
          {item.status === 'not_established' && <Pill tone="warning">Not established in the transcript</Pill>}
          {item.status === 'unresolved' && <Pill tone="info">Left unresolved</Pill>}
          <EvidenceList meetingId={meetingId} evidence={item.evidence} speakers={speakers} />
        </div>
      </div>
    </li>
  );
}

function SectionBlock({
  section,
  meetingId,
  speakers,
  edited,
  canRegenerate,
  onRegenerate,
  regenerating,
}: {
  section: NoteSection;
  meetingId: string;
  speakers: Record<string, SpeakerLabelDTO>;
  edited: boolean;
  canRegenerate: boolean;
  onRegenerate: () => void;
  regenerating: boolean;
}) {
  const items = section.items ?? [];
  const empty = !section.markdown?.trim() && !items.length;
  return (
    <section aria-labelledby={`sec-${section.key}`} className="border-t border-divider pt-5 first:border-t-0 first:pt-0">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id={`sec-${section.key}`} className="text-[17px] font-semibold text-fg">
            {section.title}
          </h2>
          {section.score && (
            <Pill tone={section.score.covered === section.score.total ? 'success' : 'info'}>
              {section.score.covered} of {section.score.total} covered
            </Pill>
          )}
          {edited && <Pill>Edited by you</Pill>}
        </div>
        {canRegenerate && (
          <Button size="sm" variant="ghost" icon={<RefreshCw className="size-3.5" aria-hidden />} onClick={onRegenerate} loading={regenerating} aria-label={`Regenerate section ${section.title}`}>
            Regenerate section
          </Button>
        )}
      </div>
      {section.markdown?.trim() && <NotesMarkdown markdown={section.markdown} speakers={speakers} />}
      {items.length > 0 && (
        <ul className="divide-y divide-divider" aria-label={`${section.title} items`}>
          {items.map((i) => (
            <ItemRow key={i.id} item={i} meetingId={meetingId} speakers={speakers} />
          ))}
        </ul>
      )}
      {section.kind === 'scorecard' && (
        <p className="mt-2 text-[12px] text-fg-3">Checklist of what the meeting covered — never a score of any person.</p>
      )}
      {empty && <p className="text-[14px] text-fg-2 italic">Nothing established in the transcript for this section.</p>}
    </section>
  );
}

export function NotesDocument({
  meetingId,
  content,
  speakers,
  canRegenerate,
  regeneratingSection,
  onChanged,
}: {
  meetingId: string;
  content: NotesContent;
  speakers: Record<string, SpeakerLabelDTO>;
  /** False when regeneration is not possible right now (no AI, Local Only, job running). */
  canRegenerate: boolean;
  regeneratingSection: string | null;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [section, setSection] = React.useState<NoteSection | null>(null);
  const [busy, setBusy] = React.useState(false);
  const edited = new Set(content.editedSections ?? []);

  async function regenerate() {
    if (!section) return;
    setBusy(true);
    try {
      await post(`/api/meetings/${meetingId}/notes/generate`, { sectionKey: section.key });
      toast(`Regenerating “${section.title}”…`, 'success');
      setSection(null);
      onChanged();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not regenerate the section', 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="flex flex-col gap-5" aria-label="AI meeting notes">
      <section aria-labelledby="notes-summary">
        <div className="mb-2 flex items-center gap-2">
          <h2 id="notes-summary" className="text-[17px] font-semibold text-fg">
            Summary
          </h2>
          {edited.has('summary') && <Pill>Edited by you</Pill>}
        </div>
        {content.summary?.trim() ? (
          <NotesMarkdown markdown={content.summary} speakers={speakers} className="text-[15.5px]" />
        ) : (
          <p className="text-[14px] italic text-fg-2">No summary was established.</p>
        )}
      </section>
      {content.sections.map((s) => (
        <SectionBlock
          key={s.key}
          section={s}
          meetingId={meetingId}
          speakers={speakers}
          edited={edited.has(s.key)}
          canRegenerate={canRegenerate}
          regenerating={regeneratingSection === s.key}
          onRegenerate={() => setSection(s)}
        />
      ))}
      {!!content.notEstablished?.length && (
        <section aria-labelledby="notes-not-established" className="rounded-2xl bg-warning-soft px-4 py-3">
          <h2 id="notes-not-established" className="mb-1 flex items-center gap-2 text-[14px] font-semibold text-fg">
            <FileText className="size-4 text-warning" aria-hidden />
            Not established in the transcript
          </h2>
          <ul className="list-disc pl-5 text-[13.5px] text-fg-2">
            {content.notEstablished.map((n, i) => (
              <li key={i}>{resolveSpeakerTokens(n, (id) => speakers[id]?.label, 'a speaker')}</li>
            ))}
          </ul>
        </section>
      )}
      <ConfirmGenerateDialog
        open={!!section}
        onClose={() => setSection(null)}
        meetingId={meetingId}
        sectionKey={section?.key ?? null}
        title={section ? `Regenerate “${section.title}”?` : 'Regenerate section'}
        description="Only this section is rewritten, as a new version. The rest of your notes — including your edits — stays as it is."
        confirmLabel="Regenerate section"
        onConfirm={() => void regenerate()}
        busy={busy}
      />
    </article>
  );
}
