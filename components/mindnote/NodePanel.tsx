'use client';

/**
 * Node side panel (UF-01): evidence with transcript excerpts (audio-linked), Action Center link for
 * action/question nodes (APP01-F052), Pin/Unpin (UF-01.1), private owner annotations (X-07) and
 * non-destructive editing — every save is a new version (APP07-F043).
 */
import * as React from 'react';
import { X, Pin, PinOff, ExternalLink, Pencil, Trash2, Plus, Lock } from 'lucide-react';
import { Button, ButtonLink, ConfirmDialog, Field, IconButton, Input, Pill, Select, Textarea } from '@/components/ui';
import { EvidenceChip } from '@/components/notes/EvidenceChip';
import { api, del, post } from '@/lib/api';
import { formatRelative } from '@/lib/format';
import type { AnnotationDTO, MindNode, MindNodeKind, MindNoteEditOp, MindNoteViewDTO } from './types';
import { KIND_LABEL } from './theme';
import { nodeText } from './useMindNote';

type Run = <T>(key: string, fn: () => Promise<T>, ok?: string) => Promise<T | undefined>;

const ADDABLE: Exclude<MindNodeKind, 'root'>[] = ['topic', 'subtopic', 'point', 'decision', 'action', 'question', 'risk'];

export function NodePanel({
  meetingId,
  node,
  view,
  childNodes,
  run,
  busy,
  onClose,
  onSelect,
}: {
  meetingId: string;
  node: MindNode;
  view: MindNoteViewDTO;
  childNodes: MindNode[];
  run: Run;
  busy: string | null;
  onClose: () => void;
  onSelect: (id: string) => void;
}) {
  const speakers = view.speakers;
  const base = `/api/meetings/${meetingId}/mindnote`;
  const baseVersionId = view.mindnote?.current.meta.id ?? '';
  const pin = view.pins.find((p) => p.resolvedNodeId === node.id || p.nodeId === node.id);
  const annotations = view.annotations.filter((a) => a.nodeId === node.id);
  const action = node.actionItemId ? view.actionItems.find((a) => a.id === node.actionItemId) : undefined;
  const headingId = React.useId();

  const saveOps = (ops: MindNoteEditOp[], ok: string) => run('edit', () => api(base, { method: 'PUT', json: { baseVersionId, ops } }), ok);

  return (
    <section aria-labelledby={headingId} className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-divider px-4 py-3">
        <div className="min-w-0">
          <div className="label-caps">{KIND_LABEL[node.kind]}</div>
          <h3 id={headingId} className="mt-1 break-words text-[16px] font-semibold text-fg">
            {nodeText(node.label, speakers)}
          </h3>
        </div>
        <IconButton label="Close node details" size="sm" variant="plain" onClick={onClose}>
          <X className="size-4" />
        </IconButton>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {node.detail && <p className="text-[14px] text-fg-2">{nodeText(node.detail, speakers)}</p>}

        <div className="flex flex-wrap gap-2">
          {node.kind !== 'root' && (
            <Button
              size="sm"
              variant={pin ? 'secondary' : 'primary'}
              icon={pin ? <PinOff className="size-4" aria-hidden /> : <Pin className="size-4" aria-hidden />}
              loading={busy === 'pin'}
              onClick={() => (pin ? run('pin', () => del(`${base}/pins/${pin.id}`), 'Unpinned') : run('pin', () => post(`${base}/pins`, { nodeId: node.id }), 'Pinned to My Pins'))}
            >
              {pin ? 'Unpin' : 'Pin'}
            </Button>
          )}
          {action && (
            <ButtonLink href={`/actions?item=${encodeURIComponent(action.id)}`} size="sm" variant="secondary" icon={<ExternalLink className="size-4" aria-hidden />}>
              Open in Action Center
            </ButtonLink>
          )}
        </div>

        {node.speakerIds.length > 0 && (
          <div>
            <div className="label-caps mb-1.5">Speakers</div>
            <div className="flex flex-wrap gap-1.5">
              {node.speakerIds.map((id) => (
                <Pill key={id}>{speakers[id]?.label ?? 'Unknown speaker'}</Pill>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="label-caps mb-1.5">From the transcript</div>
          {node.evidence.length ? (
            <ul className="space-y-2.5">
              {node.evidence.map((e) => (
                <li key={`${e.segKey}-${e.startMs}`} className="rounded-xl border border-divider bg-surface-2 p-2.5">
                  <EvidenceChip meetingId={meetingId} evidence={e} speakers={speakers} />
                  {view.excerpts[e.segKey] && <p className="mt-1.5 text-[13px] text-fg-2">“{view.excerpts[e.segKey].text}”</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-fg-2">{node.kind === 'root' ? 'The central topic summarises the whole meeting.' : 'No transcript link for this node.'}</p>
          )}
        </div>

        {action && (
          <p className="text-[13px] text-fg-2">
            Action Center item: <span className="text-fg">{action.title}</span> · status {action.status.replace(/_/g, ' ')}
          </p>
        )}

        {childNodes.length > 0 && (
          <div>
            <div className="label-caps mb-1.5">Contains</div>
            <ul className="space-y-1">
              {childNodes.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => onSelect(c.id)} className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-[13.5px] hover:bg-surface-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-fg-3">{KIND_LABEL[c.kind]}</span>
                    <span className="truncate text-fg">{nodeText(c.label, speakers)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Annotations meetingId={meetingId} nodeId={node.id} items={annotations} run={run} busy={busy} />

        <EditNode node={node} speakers={speakers} onSave={saveOps} busy={busy === 'edit'} />
      </div>
    </section>
  );
}

function Annotations({ meetingId, nodeId, items, run, busy }: { meetingId: string; nodeId: string; items: AnnotationDTO[]; run: Run; busy: string | null }) {
  const base = `/api/meetings/${meetingId}/mindnote/annotations`;
  const [draft, setDraft] = React.useState('');
  const [editing, setEditing] = React.useState<string | null>(null);
  const [editText, setEditText] = React.useState('');
  const id = React.useId();
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5">
        <Lock className="size-3.5 text-fg-3" aria-hidden />
        <span className="label-caps">My private notes</span>
      </div>
      <p className="mb-2 text-[12px] text-fg-2">Only you can see these. They are never shared or used by AI.</p>
      {items.length > 0 && (
        <ul className="mb-2 space-y-2">
          {items.map((a) => (
            <li key={a.id} className="rounded-xl border border-divider px-3 py-2">
              {editing === a.id ? (
                <div className="flex flex-col gap-2">
                  <Textarea aria-label="Edit private note" value={editText} onChange={(e) => setEditText(e.target.value)} rows={3} maxLength={4000} />
                  <div className="flex gap-2">
                    <Button size="sm" variant="primary" loading={busy === `ann-${a.id}`} disabled={!editText.trim()} onClick={async () => {
                      await run(`ann-${a.id}`, () => api(`${base}/${a.id}`, { method: 'PATCH', json: { body: editText } }), 'Note saved');
                      setEditing(null);
                    }}>
                      Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="whitespace-pre-wrap break-words text-[13.5px] text-fg">{a.body}</p>
                    <p className="mt-0.5 text-[11.5px] text-fg-3">{formatRelative(a.updatedAt)}</p>
                  </div>
                  <div className="flex shrink-0">
                    <IconButton label="Edit private note" size="sm" variant="plain" onClick={() => { setEditing(a.id); setEditText(a.body); }}>
                      <Pencil className="size-3.5" />
                    </IconButton>
                    <IconButton label="Delete private note" size="sm" variant="plain" onClick={() => run(`ann-${a.id}`, () => del(`${base}/${a.id}`), 'Note deleted')}>
                      <Trash2 className="size-3.5" />
                    </IconButton>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <label htmlFor={id} className="sr-only">
        Add a private note to this node
      </label>
      <Textarea id={id} placeholder="Add a private note…" value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} maxLength={4000} />
      <Button
        className="mt-2"
        size="sm"
        variant="secondary"
        disabled={!draft.trim()}
        loading={busy === 'ann-new'}
        onClick={async () => {
          const r = await run('ann-new', () => post(base, { nodeId, body: draft }), 'Private note added');
          if (r) setDraft('');
        }}
      >
        Add note
      </Button>
    </div>
  );
}

function EditNode({ node, speakers, onSave, busy }: { node: MindNode; speakers: MindNoteViewDTO['speakers']; onSave: (ops: MindNoteEditOp[], ok: string) => Promise<unknown>; busy: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [label, setLabel] = React.useState(node.label);
  const [detail, setDetail] = React.useState(node.detail ?? '');
  const [childLabel, setChildLabel] = React.useState('');
  const [childKind, setChildKind] = React.useState<Exclude<MindNodeKind, 'root'>>('point');
  const [childEvidence, setChildEvidence] = React.useState<string[]>([]);
  const [confirmRemove, setConfirmRemove] = React.useState(false);
  // Reset local edit state when another node (or a new version of it) is shown — during render, not in an effect.
  const nodeKey = `${node.id}|${node.label}|${node.detail ?? ''}`;
  const [shownKey, setShownKey] = React.useState(nodeKey);
  if (shownKey !== nodeKey) {
    setShownKey(nodeKey);
    setLabel(node.label);
    setDetail(node.detail ?? '');
    setChildLabel('');
    setChildEvidence([]);
  }
  const ids = { label: React.useId(), detail: React.useId(), child: React.useId(), kind: React.useId() };

  if (!open) {
    return (
      <Button size="sm" variant="ghost" icon={<Pencil className="size-4" aria-hidden />} onClick={() => setOpen(true)}>
        Edit this node
      </Button>
    );
  }
  const ops: MindNoteEditOp[] = [];
  if (label.trim() && label.trim() !== node.label) ops.push({ op: 'rename', nodeId: node.id, label: label.trim() });
  if ((detail.trim() || null) !== (node.detail ?? null)) ops.push({ op: 'detail', nodeId: node.id, detail: detail.trim() || null });
  return (
    <div className="space-y-4 rounded-2xl border border-divider p-3">
      <p className="text-[12px] text-fg-2">Edits create a new version — earlier versions stay available to compare or restore.</p>
      <Field label="Label" htmlFor={ids.label}>
        <Input id={ids.label} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={140} />
      </Field>
      {node.kind !== 'root' && (
        <Field label="Detail" htmlFor={ids.detail}>
          <Textarea id={ids.detail} value={detail} onChange={(e) => setDetail(e.target.value)} rows={2} maxLength={400} />
        </Field>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" disabled={!ops.length} loading={busy} onClick={() => onSave(ops, 'Saved as a new version')}>
          Save changes
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Close editor
        </Button>
      </div>

      <div className="space-y-3 border-t border-divider pt-3">
        <div className="label-caps">Add a child node</div>
        <Field label="Label" htmlFor={ids.child}>
          <Input id={ids.child} value={childLabel} onChange={(e) => setChildLabel(e.target.value)} maxLength={140} />
        </Field>
        <Field label="Kind" htmlFor={ids.kind}>
          <Select id={ids.kind} value={childKind} onChange={(e) => setChildKind(e.target.value as Exclude<MindNodeKind, 'root'>)}>
            {ADDABLE.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </Select>
        </Field>
        {node.evidence.length > 0 && (
          <fieldset>
            <legend className="mb-1 text-[13px] font-medium text-fg">Link to transcript moments (optional)</legend>
            <div className="space-y-1">
              {node.evidence.map((e) => (
                <label key={e.segKey} className="flex min-h-9 items-center gap-2 text-[13px] text-fg-2">
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--accent)]"
                    checked={childEvidence.includes(e.segKey)}
                    onChange={(ev) => setChildEvidence((cur) => (ev.target.checked ? [...cur, e.segKey] : cur.filter((k) => k !== e.segKey)))}
                  />
                  <span className="tabular">{Math.floor(e.startMs / 60000)}:{String(Math.floor((e.startMs % 60000) / 1000)).padStart(2, '0')}</span>
                  {e.speakerId && <span>· {speakers[e.speakerId]?.label ?? 'Unknown speaker'}</span>}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <Button
          size="sm"
          variant="secondary"
          icon={<Plus className="size-4" aria-hidden />}
          disabled={!childLabel.trim()}
          loading={busy}
          onClick={async () => {
            await onSave([{ op: 'add', parentId: node.id, label: childLabel.trim(), kind: childKind, evidenceSegKeys: childEvidence }], 'Node added');
            setChildLabel('');
            setChildEvidence([]);
          }}
        >
          Add child
        </Button>
      </div>

      {node.kind !== 'root' && (
        <div className="border-t border-divider pt-3">
          <Button size="sm" variant="danger" icon={<Trash2 className="size-4" aria-hidden />} onClick={() => setConfirmRemove(true)}>
            Remove node
          </Button>
          <ConfirmDialog
            open={confirmRemove}
            onClose={() => setConfirmRemove(false)}
            onConfirm={async () => {
              setConfirmRemove(false);
              await onSave([{ op: 'remove', nodeId: node.id }], 'Node removed in a new version');
            }}
            tone="danger"
            title="Remove this node?"
            description="The node and everything under it are removed in a new version. The previous version stays in history and can be restored."
            confirmLabel="Remove"
          />
        </div>
      )}
    </div>
  );
}
