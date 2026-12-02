'use client';

import * as React from 'react';
import Link from 'next/link';
import { BookmarkPlus, Check, FileText, Image as ImageIcon, ListChecks, Mic, Bookmark, Type, Network } from 'lucide-react';
import { IconButton, Pill, useToast } from '@/components/ui';
import { post, ApiClientError } from '@/lib/api';
import { formatClock } from '@/lib/format';
import { DOC_KIND_LABEL, jumpHref, type SearchHit } from './model';
import { Snippet } from './Snippet';

const ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  segment: Mic,
  notes: FileText,
  meeting_title: Type,
  photo_ocr: ImageIcon,
  saved_passage: Bookmark,
  action: ListChecks,
  mindnote: Network,
};

/** One search hit: kind, speaker, timestamp (jump to audio), snippet, and "Save passage" for transcript hits. */
export function HitRow({ hit, meetingId, query, shared, groupHref, onSaved }: { hit: SearchHit; meetingId: string | null; query: string; shared: boolean; groupHref: string; onSaved?: () => void }) {
  const toast = useToast();
  const [saved, setSaved] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const Icon = ICON[hit.docKind] ?? FileText;
  // Shared meetings open in the read-only viewer (group link); own meetings jump to the moment.
  const href = shared
    ? groupHref
    : hit.docKind === 'action'
      ? `/actions?focus=${hit.docId}`
      : meetingId && hit.tMs != null && hit.docKind !== 'notes'
        ? jumpHref(meetingId, hit.tMs)
        : meetingId && (hit.docKind === 'notes' || hit.docKind === 'meeting_title')
          ? `/meetings/${meetingId}`
          : meetingId
            ? jumpHref(meetingId, null)
            : groupHref;

  async function savePassage() {
    if (!meetingId) return;
    setSaving(true);
    try {
      await post('/api/passages', {
        meetingId,
        tMs: hit.tMs,
        endMs: hit.endMs,
        text: hit.snippet.map((p) => p.text).join('').replace(/^…|…$/g, '').trim(),
        query,
      });
      setSaved(true);
      toast('Saved to Saved passages', 'success');
      onSaved?.();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not save this passage', 'danger');
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="flex items-start gap-3 px-5 py-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-fg-2" aria-hidden>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-fg-2">
          <span className="font-medium text-fg">{DOC_KIND_LABEL[hit.docKind] ?? hit.docKind}</span>
          {hit.label && <span>· {hit.label}</span>}
          {hit.speaker && <span>· {hit.speaker}</span>}
          {hit.tMs != null && hit.docKind !== 'notes' && !shared && (
            <Link href={href} className="tabular inline-flex items-center gap-1 rounded-full text-accent-fg underline-offset-2 hover:underline">
              · <span>Play from {formatClock(hit.tMs)}</span>
            </Link>
          )}
        </div>
        <Link href={href} className="mt-0.5 block rounded-lg hover:bg-surface-2/60">
          <Snippet parts={hit.snippet} />
        </Link>
      </div>
      {hit.docKind === 'segment' && meetingId && !shared && (
        <IconButton label={saved ? 'Saved as a passage' : 'Save passage'} size="sm" variant="plain" onClick={savePassage} disabled={saved || saving}>
          {saved ? <Check className="size-4" /> : <BookmarkPlus className="size-4" />}
        </IconButton>
      )}
      {shared && <Pill className="shrink-0">Shared</Pill>}
    </li>
  );
}
