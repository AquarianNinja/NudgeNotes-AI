'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download, Eye, Globe2, KeyRound, MoreHorizontal, RefreshCw, Timer, Trash2, UserCog, Users, WifiOff } from 'lucide-react';
import { Banner, Button, Card, CardHeader, ConfirmDialog, Dialog, EmptyState, Field, IconButton, Input, Menu, Pill, StatusBadge, Switch, useToast } from '@/components/ui';
import { del, patch, post, ApiClientError } from '@/lib/api';
import { formatDateTime, formatRelative } from '@/lib/format';
import type { SharePart } from '@/server/services/cs15-access/policy';
import type { GrantDTO, ShareOverview } from '@/server/services/cs15-access/types';
import { ExpiryPicker } from './ExpiryPicker';
import { PartPicker } from './PartPicker';
import { partsText, SOURCE_LABEL } from './parts';

/**
 * Central access view (APP07-F033.1): who has access, modify permissions without re-inviting,
 * revoke individuals or groups, optional expiry, resend (= rotate) invitation links.
 * Recipient lists are visible only to the owner here (APP07-F032.1).
 */
export function AccessList({ overview }: { overview: ShareOverview }) {
  const qc = useQueryClient();
  const toast = useToast();
  const meetingId = overview.meeting.id;
  const live = overview.recipients.filter((r) => r.state === 'pending' || r.state === 'accepted');
  const ended = overview.recipients.filter((r) => r.state === 'revoked' || r.state === 'expired');
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [editing, setEditing] = React.useState<GrantDTO | null>(null);
  const [confirm, setConfirm] = React.useState<null | { kind: 'one'; grant: GrantDTO } | { kind: 'selected' } | { kind: 'batch'; grant: GrantDTO } | { kind: 'external' }>(null);
  const [busy, setBusy] = React.useState(false);
  const externalLive = live.filter((r) => r.isExternal);

  const refresh = () => qc.invalidateQueries({ queryKey: ['shares', meetingId] });

  async function run(fn: () => Promise<unknown>, success: string) {
    setBusy(true);
    try {
      await fn();
      toast(success, 'success');
      setSelected(new Set());
      await refresh();
    } catch (e) {
      toast(e instanceof ApiClientError ? e.message : 'Something went wrong.', 'danger');
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  const confirmText =
    confirm?.kind === 'one'
      ? `${confirm.grant.email} loses access straight away.`
      : confirm?.kind === 'selected'
        ? `${selected.size} ${selected.size === 1 ? 'person loses' : 'people lose'} access straight away.`
        : confirm?.kind === 'batch'
          ? `Everyone you shared with together with ${confirm.grant.email} loses access straight away.`
          : `${externalLive.length} external ${externalLive.length === 1 ? 'recipient loses' : 'recipients lose'} access straight away.`;

  return (
    <Card>
      <CardHeader
        title="Who has access"
        subtitle="Private by default. Only you can see this list."
        actions={
          selected.size > 0 ? (
            <Button size="sm" variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setConfirm({ kind: 'selected' })}>
              Remove {selected.size}
            </Button>
          ) : undefined
        }
      />
      <div className="flex flex-col gap-4 p-5">
        {!overview.settings.externalSharingAllowed && externalLive.length > 0 && (
          <Banner
            tone="warning"
            title="External sharing is off"
            action={
              <Button size="sm" variant="secondary" onClick={() => setConfirm({ kind: 'external' })}>
                Remove external access
              </Button>
            }
          >
            New external invitations are blocked. {externalLive.length} external {externalLive.length === 1 ? 'person still has' : 'people still have'} access you gave earlier.
          </Banner>
        )}

        {live.length === 0 ? (
          <EmptyState icon={<Users className="size-5" />} title="Only you" description="This meeting is private. Nobody else can see it until you share it." />
        ) : (
          <ul className="divide-y divide-divider overflow-hidden rounded-2xl border border-divider">
            {live.map((g) => (
              <li key={g.id} className="flex items-start gap-3 px-3 py-3 sm:px-4">
                <input
                  type="checkbox"
                  className="mt-1.5 size-5 shrink-0 accent-action"
                  checked={selected.has(g.id)}
                  onChange={() => toggle(g.id)}
                  aria-label={`Select ${g.email}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[14px] font-medium">{g.name ? `${g.name} · ${g.email}` : g.email}</span>
                    {g.isExternal && (
                      <Pill tone="warning" icon={<Globe2 className="size-3" aria-hidden />}>
                        External recipient
                      </Pill>
                    )}
                    <StatusBadge machine="invitation" state={g.state} />
                    {g.source !== 'invitation' && <Pill>{SOURCE_LABEL[g.source]}</Pill>}
                  </div>
                  <div className="mt-1 text-[12.5px] text-fg-2">{partsText(g.parts)}</div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-fg-2">
                    {g.expiresAt && (
                      <span className="inline-flex items-center gap-1">
                        <Timer className="size-3.5" aria-hidden /> Ends {formatDateTime(g.expiresAt)}
                      </span>
                    )}
                    {g.onlineOnly && (
                      <span className="inline-flex items-center gap-1">
                        <WifiOff className="size-3.5" aria-hidden /> Online only
                      </span>
                    )}
                    {g.canDownload && (
                      <span className="inline-flex items-center gap-1">
                        <Download className="size-3.5" aria-hidden /> Can download
                      </span>
                    )}
                    {g.hasPassword && (
                      <span className="inline-flex items-center gap-1">
                        <KeyRound className="size-3.5" aria-hidden /> Password
                      </span>
                    )}
                    <span>{g.state === 'pending' ? `Invited ${formatRelative(g.invitedAt)}` : g.lastViewedAt ? `Last opened ${formatRelative(g.lastViewedAt)}` : 'Not opened yet'}</span>
                  </div>
                </div>
                <Menu
                  trigger={(p) => (
                    <IconButton label={`Actions for ${g.email}`} size="sm" variant="plain" {...p}>
                      <MoreHorizontal className="size-4" />
                    </IconButton>
                  )}
                  items={[
                    { label: 'Change access', icon: <UserCog className="size-4" />, onSelect: () => setEditing(g) },
                    { label: 'Preview what they see', icon: <Eye className="size-4" />, onSelect: () => window.open(`/v/${g.id}`, '_blank', 'noopener') },
                    ...(g.source === 'invitation' && g.state === 'pending'
                      ? [{ label: 'Resend invitation (new link)', icon: <RefreshCw className="size-4" />, onSelect: () => void run(() => post(`/api/shares/grants/${g.id}/resend`), 'Invitation resent. The previous link no longer works.') }]
                      : []),
                    'separator' as const,
                    { label: 'Remove access', icon: <Trash2 className="size-4" />, danger: true, onSelect: () => setConfirm({ kind: 'one', grant: g }) },
                    ...(live.filter((x) => x.batchId === g.batchId).length > 1
                      ? [{ label: 'Remove everyone shared with together', icon: <Users className="size-4" />, danger: true, onSelect: () => setConfirm({ kind: 'batch', grant: g }) }]
                      : []),
                  ]}
                />
              </li>
            ))}
          </ul>
        )}

        {ended.length > 0 && (
          <details className="rounded-2xl border border-divider px-4 py-3">
            <summary className="flex min-h-9 cursor-pointer items-center text-[13.5px] font-medium">Access ended ({ended.length})</summary>
            <ul className="mt-2 flex flex-col gap-2">
              {ended.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center gap-2 text-[13px] text-fg-2">
                  <span className="text-fg">{g.email}</span>
                  <StatusBadge machine="invitation" state={g.state} />
                  <span>{formatDateTime(g.revokedAt ?? g.expiresAt)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[12px] text-fg-2">To give someone access again, share with them again — they get a new link.</p>
          </details>
        )}

        <p className="text-[12px] text-fg-2">Removing access stops links working at once. Emails that were already sent can’t be recalled.</p>
      </div>

      {editing && <EditGrantDialog grant={editing} overview={overview} onClose={() => setEditing(null)} onSaved={refresh} />}

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        loading={busy}
        tone="danger"
        title="Remove access?"
        description={confirmText}
        confirmLabel="Remove access"
        onConfirm={() => {
          if (!confirm) return;
          if (confirm.kind === 'one') void run(() => del(`/api/shares/grants/${confirm.grant.id}`), 'Access removed');
          else if (confirm.kind === 'selected') void run(() => post('/api/shares/revoke', { grantIds: [...selected] }), 'Access removed');
          else if (confirm.kind === 'batch') void run(() => post('/api/shares/revoke', { batchId: confirm.grant.batchId }), 'Access removed for the group');
          else void run(() => post('/api/shares/revoke', { meetingId, scope: 'external' }), 'External access removed');
        }}
      >
        <p className="text-[13px] text-fg-2">Their private notes on this meeting are removed too. Emails already sent stay in their inbox.</p>
      </ConfirmDialog>
    </Card>
  );
}

function EditGrantDialog({ grant, overview, onClose, onSaved }: { grant: GrantDTO; overview: ShareOverview; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [parts, setParts] = React.useState<SharePart[]>(grant.parts);
  const [canDownload, setCanDownload] = React.useState(grant.canDownload);
  const [canCopy, setCanCopy] = React.useState(grant.canCopy);
  const [onlineOnly, setOnlineOnly] = React.useState(grant.onlineOnly);
  const [expiresAt, setExpiresAt] = React.useState<number | null>(grant.expiresAt);
  const [password, setPassword] = React.useState('');
  const [removePassword, setRemovePassword] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const canPassword = overview.settings.invitationPasswords && grant.source === 'invitation' && grant.state === 'pending';
  const notReadyAdded = parts.filter((p) => !grant.parts.includes(p) && !overview.readiness[p].ready);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await patch(`/api/shares/grants/${grant.id}`, {
        parts,
        canDownload: canDownload && !onlineOnly,
        canCopy,
        onlineOnly,
        expiresAt,
        ...(canPassword && (password || removePassword) ? { password: removePassword ? null : password } : {}),
      });
      toast('Access updated. No new email was sent.', 'success');
      onSaved();
      onClose();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Could not update access.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Change access"
      description={grant.email}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} loading={saving} disabled={!parts.length || notReadyAdded.length > 0}>
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <Banner tone="danger">{error}</Banner>}
        <PartPicker value={parts} onChange={setParts} readiness={overview.readiness} idPrefix={`edit-${grant.id}`} compact />
        {notReadyAdded.length > 0 && <p className="text-[12.5px] text-danger-fg">{partsText(notReadyAdded)} not ready yet, so it can’t be added.</p>}
        <ExpiryPicker id={`edit-expiry-${grant.id}`} value={expiresAt} onChange={setExpiresAt} />
        <Row label="View online only" checked={onlineOnly} onChange={setOnlineOnly} />
        <Row label="Allow downloads" checked={canDownload && !onlineOnly} onChange={setCanDownload} disabled={onlineOnly} />
        <Row label="Allow copying text" checked={canCopy} onChange={setCanCopy} />
        {canPassword && (
          <div className="flex flex-col gap-2">
            <Field label={grant.hasPassword ? 'New invitation password' : 'Add an invitation password'} htmlFor={`edit-pw-${grant.id}`} hint={`At least ${overview.limits.passwordMinLength} characters.`}>
              <Input id={`edit-pw-${grant.id}`} type="password" autoComplete="new-password" value={password} disabled={removePassword} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            {grant.hasPassword && <Row label="Remove the password" checked={removePassword} onChange={setRemovePassword} />}
          </div>
        )}
      </div>
    </Dialog>
  );
}

function Row({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[14px] font-medium">{label}</span>
      <Switch label={label} checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  );
}
