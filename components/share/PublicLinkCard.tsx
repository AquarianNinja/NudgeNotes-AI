'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { Copy, Globe2, KeyRound, Link2, Lock, RefreshCw, Timer } from 'lucide-react';
import { Banner, Button, Card, CardHeader, ConfirmDialog, Dialog, Field, Input, Pill, useToast } from '@/components/ui';
import { del, patch, post, ApiClientError } from '@/lib/api';
import { formatDateTime, formatRelative } from '@/lib/format';
import type { ShareOverview } from '@/server/services/cs15-access/types';
import { ExpiryPicker } from './ExpiryPicker';

/**
 * Public link (APP07-F031): off by default; an explicit opt-in that shows the SUMMARY ONLY to anyone with
 * the link, without signing in. Optional password with attempt limits (APP08-F002), expiry and rotation —
 * none of which ever shows more than the summary.
 */
export function PublicLinkCard({ overview }: { overview: ShareOverview }) {
  const qc = useQueryClient();
  const toast = useToast();
  const meetingId = overview.meeting.id;
  const link = overview.link;
  const [creating, setCreating] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [confirm, setConfirm] = React.useState<null | 'rotate' | 'disable'>(null);
  const [pwOpen, setPwOpen] = React.useState(false);
  const [expiryOpen, setExpiryOpen] = React.useState(false);
  const summaryReady = overview.readiness.summary.ready;
  const refresh = () => qc.invalidateQueries({ queryKey: ['shares', meetingId] });

  async function act(fn: () => Promise<unknown>, msg: string) {
    setBusy(true);
    try {
      await fn();
      toast(msg, 'success');
      await refresh();
    } catch (e) {
      toast(e instanceof ApiClientError ? e.message : 'Something went wrong.', 'danger');
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      toast('Link copied');
    } catch {
      toast('Copy failed. Select the link and copy it manually.', 'danger');
    }
  }

  return (
    <Card>
      <CardHeader
        title="Public link"
        subtitle="Default: only people you invite. A public link lets anyone with it read the summary — nothing else."
        actions={link ? <Pill tone="warning" icon={<Globe2 className="size-3" aria-hidden />}>On</Pill> : <Pill icon={<Lock className="size-3" aria-hidden />}>Off</Pill>}
      />
      <div className="flex flex-col gap-4 p-5">
        {!overview.settings.publicLinksAllowed ? (
          <Banner tone="info" title="Public links are turned off">
            You turned public links off in <Link className="underline" href="/settings/sharing">sharing settings</Link>.
          </Banner>
        ) : !link ? (
          <>
            {!summaryReady && <Banner tone="info">A public link can be created once the summary is published.</Banner>}
            <Button
              variant="secondary"
              icon={<Link2 className="size-4" />}
              disabled={!summaryReady || !overview.owner.emailVerified}
              onClick={() => setCreating(true)}
              className="self-start"
            >
              Create a public summary link
            </Button>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input readOnly value={link.url} aria-label="Public link address" onFocus={(e) => e.currentTarget.select()} className="font-mono text-[13px]" />
              <Button onClick={copy} icon={<Copy className="size-4" />}>
                Copy
              </Button>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-fg-2">
              <span>Summary only · anyone with the link</span>
              <span className="inline-flex items-center gap-1">
                <KeyRound className="size-3.5" aria-hidden /> {link.hasPassword ? 'Password required' : 'No password'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Timer className="size-3.5" aria-hidden /> {link.expiresAt ? (link.expired ? 'Expired' : `Ends ${formatDateTime(link.expiresAt)}`) : 'No expiry'}
              </span>
              <span>
                Opened {link.viewCount} {link.viewCount === 1 ? 'time' : 'times'}
                {link.lastViewedAt ? ` · last ${formatRelative(link.lastViewedAt)}` : ''}
              </span>
            </div>
            {link.lockedUntil && (
              <Banner tone="warning" title="Locked after too many wrong passwords">
                Nobody can unlock it until {formatDateTime(link.lockedUntil)}. Rotating the link or changing the password clears the lock.
              </Banner>
            )}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setPwOpen(true)} icon={<KeyRound className="size-4" />}>
                {link.hasPassword ? 'Change password' : 'Add password'}
              </Button>
              <Button size="sm" onClick={() => setExpiryOpen(true)} icon={<Timer className="size-4" />}>
                Expiry
              </Button>
              <Button size="sm" onClick={() => setConfirm('rotate')} icon={<RefreshCw className="size-4" />}>
                New link address
              </Button>
              <Button size="sm" variant="danger" onClick={() => setConfirm('disable')}>
                Turn off
              </Button>
            </div>
            <p className="text-[12px] text-fg-2">Public links never show the transcript, audio, detailed notes or speaker details. Anyone who has the address can pass it on — rotate it to stop that.</p>
          </>
        )}
      </div>

      {creating && <CreateLinkDialog meetingId={meetingId} minLength={overview.limits.passwordMinLength} onClose={() => setCreating(false)} onCreated={refresh} />}
      {link && pwOpen && <PasswordDialog linkId={link.id} hasPassword={link.hasPassword} minLength={overview.limits.passwordMinLength} onClose={() => setPwOpen(false)} onSaved={refresh} />}
      {link && expiryOpen && <LinkExpiryDialog linkId={link.id} value={link.expiresAt} onClose={() => setExpiryOpen(false)} onSaved={refresh} />}

      <ConfirmDialog
        open={confirm === 'rotate'}
        onClose={() => setConfirm(null)}
        loading={busy}
        title="Get a new link address?"
        description="The current address stops working straight away. The new one shows the same thing to the same audience — the summary only — with the same password and expiry."
        confirmLabel="New address"
        onConfirm={() => link && void act(() => post(`/api/links/${link.id}/rotate`), 'New link ready. The old one no longer works.')}
      />
      <ConfirmDialog
        open={confirm === 'disable'}
        onClose={() => setConfirm(null)}
        loading={busy}
        tone="danger"
        title="Turn off the public link?"
        description="The link stops working straight away. People you invited keep their access. Turning it on again creates a new address."
        confirmLabel="Turn off"
        onConfirm={() => link && void act(() => del(`/api/links/${link.id}`), 'Public link turned off')}
      />
    </Card>
  );
}

function CreateLinkDialog({ meetingId, minLength, onClose, onCreated }: { meetingId: string; minLength: number; onClose: () => void; onCreated: () => void }) {
  const toast = useToast();
  const [password, setPassword] = React.useState('');
  const [expiresAt, setExpiresAt] = React.useState<number | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const tooShort = password.length > 0 && password.length < minLength;
  async function create() {
    setSaving(true);
    setError(null);
    try {
      await post('/api/links', { meetingId, password: password || null, expiresAt, confirmed: true });
      toast('Public summary link created', 'success');
      onCreated();
      onClose();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Could not create the link.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Create a public summary link"
      description="Anyone with the link can read the summary without signing in."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={create} loading={saving} disabled={tooShort}>
            Create link
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <Banner tone="danger">{error}</Banner>}
        <Field label="Password (optional)" htmlFor="new-link-pw" hint={`At least ${minLength} characters. Wrong guesses are limited and lock the link for a while.`} error={tooShort ? `Use at least ${minLength} characters.` : undefined}>
          <Input id="new-link-pw" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <ExpiryPicker id="new-link-expiry" value={expiresAt} onChange={setExpiresAt} label="Link ends" />
        <Banner tone="info">Only the summary is visible. Transcript, audio, detailed notes and speaker details are never included.</Banner>
      </div>
    </Dialog>
  );
}

function PasswordDialog({ linkId, hasPassword, minLength, onClose, onSaved }: { linkId: string; hasPassword: boolean; minLength: number; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [password, setPassword] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  async function save(value: string | null) {
    setSaving(true);
    setError(null);
    try {
      await patch(`/api/links/${linkId}`, { password: value });
      toast(value ? 'Password saved. Anyone who unlocked it before must enter the new one.' : 'Password removed', 'success');
      onSaved();
      onClose();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Could not save the password.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title={hasPassword ? 'Change password' : 'Add a password'}
      size="sm"
      footer={
        <>
          {hasPassword && (
            <Button variant="ghost" onClick={() => save(null)} disabled={saving}>
              Remove password
            </Button>
          )}
          <Button variant="primary" onClick={() => save(password)} loading={saving} disabled={password.length < minLength}>
            Save
          </Button>
        </>
      }
    >
      {error && <Banner tone="danger" className="mb-3">{error}</Banner>}
      <Field label="Password" htmlFor="link-pw" hint={`At least ${minLength} characters. Give it to people separately.`}>
        <Input id="link-pw" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
    </Dialog>
  );
}

function LinkExpiryDialog({ linkId, value, onClose, onSaved }: { linkId: string; value: number | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [expiresAt, setExpiresAt] = React.useState<number | null>(value);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  async function save() {
    setSaving(true);
    setError(null);
    try {
      await patch(`/api/links/${linkId}`, { expiresAt });
      toast('Expiry saved', 'success');
      onSaved();
      onClose();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Could not save the expiry.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Link expiry"
      size="sm"
      footer={
        <Button variant="primary" onClick={save} loading={saving}>
          Save
        </Button>
      }
    >
      {error && <Banner tone="danger" className="mb-3">{error}</Banner>}
      <ExpiryPicker id="link-expiry" value={expiresAt} onChange={setExpiresAt} label="Link ends" />
    </Dialog>
  );
}
