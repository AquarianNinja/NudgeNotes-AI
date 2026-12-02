'use client';

/**
 * My Pins (UF-01.1): owner-only pins on MindNote nodes with labels, categories and private notes. Pins survive
 * layout changes and regeneration (resolved by id, label or evidence); a pin whose node is gone keeps its
 * transcript moment. Distinct from recording Bookmarks and Saved passages.
 */
import * as React from 'react';
import { Map as MapIcon, Pencil, Trash2, Pin } from 'lucide-react';
import { Button, EmptyState, Field, IconButton, Input, Pill, Textarea } from '@/components/ui';
import { EvidenceChip } from '@/components/notes/EvidenceChip';
import { api, del } from '@/lib/api';
import type { MindNoteContent, MindNoteViewDTO, PinDTO } from './types';
import { nodeText } from './useMindNote';

type Run = <T>(key: string, fn: () => Promise<T>, ok?: string) => Promise<T | undefined>;

export function PinsView({ meetingId, view, content, run, busy, onShowOnMap }: { meetingId: string; view: MindNoteViewDTO; content: MindNoteContent | null; run: Run; busy: string | null; onShowOnMap: (id: string) => void }) {
  const byId = new Map((content?.nodes ?? []).map((n) => [n.id, n]));
  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-[13px] text-fg-2">
        Pins are private markers on MindNote nodes — only you see them. They are separate from recording Bookmarks and Saved passages, and they stay when you change the layout or regenerate the MindNote.
      </p>
      {!view.pins.length ? (
        <EmptyState icon={<Pin className="size-5" aria-hidden />} title="No pins yet" description="Open a node on the map and choose Pin to keep it here." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {view.pins.map((p) => (
            <PinCard key={p.id} pin={p} meetingId={meetingId} nodeLabel={p.resolvedNodeId ? nodeText(byId.get(p.resolvedNodeId)?.label, view.speakers) : nodeText(p.nodeLabel, view.speakers)} speakers={view.speakers} run={run} busy={busy} onShowOnMap={onShowOnMap} />
          ))}
        </ul>
      )}
    </div>
  );
}

function PinCard({ pin, meetingId, nodeLabel, speakers, run, busy, onShowOnMap }: { pin: PinDTO; meetingId: string; nodeLabel: string; speakers: MindNoteViewDTO['speakers']; run: Run; busy: string | null; onShowOnMap: (id: string) => void }) {
  const [editing, setEditing] = React.useState(false);
  const [label, setLabel] = React.useState(pin.label ?? '');
  const [category, setCategory] = React.useState(pin.category ?? '');
  const [note, setNote] = React.useState(pin.note?.body ?? '');
  const ids = { label: React.useId(), cat: React.useId(), note: React.useId() };
  const url = `/api/meetings/${meetingId}/mindnote/pins/${pin.id}`;
  return (
    <li className="rounded-[20px] border border-divider bg-surface p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[14.5px] font-semibold text-fg">{pin.label || nodeLabel || 'Pinned node'}</p>
          {pin.label && nodeLabel && <p className="text-[12.5px] text-fg-2">{nodeLabel}</p>}
          {pin.category && <Pill className="mt-1.5">{pin.category}</Pill>}
        </div>
        <div className="flex shrink-0">
          <IconButton label="Edit pin" size="sm" variant="plain" onClick={() => setEditing((v) => !v)}>
            <Pencil className="size-3.5" />
          </IconButton>
          <IconButton label="Remove pin" size="sm" variant="plain" onClick={() => run(`pin-${pin.id}`, () => del(url), 'Pin removed')}>
            <Trash2 className="size-3.5" />
          </IconButton>
        </div>
      </div>
      {pin.note && !editing && <p className="mt-2 whitespace-pre-wrap text-[13.5px] text-fg-2">{pin.note.body}</p>}
      {editing && (
        <div className="mt-3 space-y-3">
          <Field label="Label" htmlFor={ids.label}>
            <Input id={ids.label} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} />
          </Field>
          <Field label="Category" htmlFor={ids.cat}>
            <Input id={ids.cat} value={category} onChange={(e) => setCategory(e.target.value)} maxLength={40} placeholder="e.g. Follow up" />
          </Field>
          <Field label="Private note" htmlFor={ids.note}>
            <Textarea id={ids.note} value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={4000} />
          </Field>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="primary"
              loading={busy === `pin-${pin.id}`}
              onClick={async () => {
                const r = await run(`pin-${pin.id}`, () => api(url, { method: 'PATCH', json: { label: label || null, category: category || null, note } }), 'Pin saved');
                if (r) setEditing(false);
              }}
            >
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {pin.tMs != null && <EvidenceChip meetingId={meetingId} evidence={{ segKey: `pin-${pin.id}`, startMs: pin.tMs, endMs: pin.tMs }} speakers={speakers} />}
        {pin.resolvedNodeId ? (
          <Button size="sm" variant="ghost" icon={<MapIcon className="size-4" aria-hidden />} onClick={() => onShowOnMap(pin.resolvedNodeId!)}>
            Show on map
          </Button>
        ) : (
          <span className="text-[12.5px] text-fg-2">Not in this version — jump to transcript</span>
        )}
      </div>
    </li>
  );
}
