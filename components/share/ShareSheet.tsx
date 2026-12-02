'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Globe2, Lock, Mail, Settings2, UserPlus, Users, X } from 'lucide-react';
import { Banner, Button, Card, CardHeader, Dialog, Field, Input, Pill, Switch, Textarea, useToast } from '@/components/ui';
import { post, api, ApiClientError } from '@/lib/api';
import { cn } from '@/lib/cn';
import type { SharePart } from '@/server/services/cs15-access/policy';
import type { ReviewRecipient, ShareOverview, ShareDraft } from '@/server/services/cs15-access/types';
import { PartPicker } from './PartPicker';
import { ExpiryPicker } from './ExpiryPicker';
import { domainOf, parseEmailList } from './parse';
import { partsText } from './parts';

interface Recipient {
  email: string;
  parts?: SharePart[];
}

interface ReviewResult {
  recipients: ReviewRecipient[];
  readyParts: SharePart[];
  deferredParts: SharePart[];
}

const BLOCK_TEXT: Record<NonNullable<ReviewRecipient['blocked']>, string> = {
  invalid_email: 'Not a valid email address',
  self: 'This is you',
  external_disabled: 'External sharing is off in your settings',
  no_account: 'No account',
};

/**
 * Share sheet (APP07-F033.2, web version of the mobile share sheet): participant chips, Add All Participants
 * (reviewable), pasted lists, per-recipient parts, review before sending. Nothing is sent until Share is confirmed.
 */
export function ShareSheet({ overview, initial }: { overview: ShareOverview; initial?: ShareDraft | null }) {
  const qc = useQueryClient();
  const toast = useToast();
  const meetingId = overview.meeting.id;
  const [recipients, setRecipients] = React.useState<Recipient[]>(initial?.recipients ?? []);
  const [parts, setParts] = React.useState<SharePart[]>(initial?.parts?.length ? initial.parts : overview.settings.defaultParts);
  const [expiresAt, setExpiresAt] = React.useState<number | null>(initial?.options.expiresAt ?? null);
  const [canDownload, setCanDownload] = React.useState(initial?.options.canDownload ?? overview.settings.defaultAllowDownload);
  const [canCopy, setCanCopy] = React.useState(initial?.options.canCopy ?? true);
  const [onlineOnly, setOnlineOnly] = React.useState(initial?.options.onlineOnly ?? overview.settings.defaultOnlineOnly);
  const [usePassword, setUsePassword] = React.useState(false);
  const [password, setPassword] = React.useState('');
  const [text, setText] = React.useState('');
  const [invalid, setInvalid] = React.useState<string[]>([]);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [review, setReview] = React.useState<ReviewResult | null>(null);
  const [busy, setBusy] = React.useState<'review' | 'share' | 'save' | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const ownerDomain = overview.owner.emailDomain.toLowerCase();
  const isExternal = (email: string) => domainOf(email) !== ownerDomain;
  const remainingAttendees = overview.attendees.filter((a) => !recipients.some((r) => r.email === a.email));

  function add(emails: string[]) {
    setRecipients((cur) => {
      const have = new Set(cur.map((r) => r.email));
      return [...cur, ...emails.filter((e) => !have.has(e)).map((email) => ({ email }))];
    });
  }

  function commitText(raw = text) {
    const { emails, invalid: bad } = parseEmailList(raw);
    if (emails.length) add(emails);
    setInvalid(bad);
    setText(bad.join(', '));
  }

  const passwordTooShort = usePassword && password.length < overview.limits.passwordMinLength;
  const canReview = recipients.length > 0 && parts.length > 0 && overview.owner.emailVerified && !passwordTooShort;

  async function openReview() {
    setError(null);
    setBusy('review');
    try {
      const r = await post<ReviewResult>(`/api/shares/${meetingId}/preview`, { recipients, parts });
      setReview(r);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Could not prepare the review.');
    } finally {
      setBusy(null);
    }
  }

  async function confirmShare() {
    setBusy('share');
    setError(null);
    try {
      const res = await post<{ result: { created: string[]; updated: string[]; deferredParts: SharePart[]; emailsQueued: number } }>(`/api/shares/${meetingId}`, {
        recipients,
        parts,
        options: { expiresAt, canDownload: canDownload && !onlineOnly, canCopy, onlineOnly, password: usePassword ? password : null },
        confirmed: true,
      });
      const n = res.result.created.length + res.result.updated.length;
      toast(
        res.result.deferredParts.length
          ? `Shared with ${n} ${n === 1 ? 'person' : 'people'}. ${partsText(res.result.deferredParts)} held back until ready.`
          : `Shared with ${n} ${n === 1 ? 'person' : 'people'}.`,
        'success',
      );
      setReview(null);
      setRecipients([]);
      setPassword('');
      setUsePassword(false);
      await qc.invalidateQueries({ queryKey: ['shares', meetingId] });
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Could not share. Nothing was sent.');
      setReview(null);
    } finally {
      setBusy(null);
    }
  }

  async function saveForLater() {
    setBusy('save');
    try {
      await api(`/api/shares/${meetingId}/draft`, {
        method: 'PUT',
        json: { recipients, parts, options: { expiresAt, canDownload, canCopy, onlineOnly } },
      });
      toast('Saved. Nothing has been sent.');
      await qc.invalidateQueries({ queryKey: ['shares', meetingId] });
    } catch (e) {
      toast(e instanceof ApiClientError ? e.message : 'Could not save', 'danger');
    } finally {
      setBusy(null);
    }
  }

  const editingRecipient = recipients.find((r) => r.email === editing) ?? null;
  const blockedInReview = review?.recipients.some((r) => r.blocked) ?? false;
  const nothingToShare = review ? review.recipients.every((r) => r.blocked || r.willShare.length === 0) : true;

  return (
    <Card>
      <CardHeader title="Share with people" subtitle="Invite specific people. They sign in to view a read-only copy of the published version." />
      <div className="flex flex-col gap-5 p-5">
        {!overview.owner.emailVerified && (
          <Banner tone="warning" title="Confirm your email to share">
            Invitations can only be sent from a confirmed address. Check your inbox for the confirmation link.
          </Banner>
        )}
        {error && <Banner tone="danger">{error}</Banner>}

        <div className="flex flex-col gap-2">
          <label htmlFor="share-recipients" className="text-[13px] font-medium text-fg">
            People
          </label>
          <div className="flex flex-wrap gap-2" aria-live="polite">
            {recipients.map((r) => {
              const ext = isExternal(r.email);
              const blocked = ext && !overview.settings.externalSharingAllowed;
              return (
                <span
                  key={r.email}
                  className={cn('inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full border py-1 pl-3 pr-1 text-[13px]', blocked ? 'border-danger bg-danger-soft' : 'border-divider bg-surface-2')}
                >
                  <span className="truncate">{r.email}</span>
                  {ext && <Pill tone={blocked ? 'danger' : 'warning'}>{blocked ? 'External · blocked' : 'External'}</Pill>}
                  {r.parts && <Pill tone="info">{partsText(r.parts)}</Pill>}
                  <button
                    type="button"
                    onClick={() => setEditing(r.email)}
                    className="inline-flex size-8 items-center justify-center rounded-full text-fg-2 hover:bg-surface hover:text-fg"
                    aria-label={`Choose parts for ${r.email}`}
                    title="Choose parts for this person"
                  >
                    <Settings2 className="size-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecipients((cur) => cur.filter((x) => x.email !== r.email))}
                    className="inline-flex size-8 items-center justify-center rounded-full text-fg-2 hover:bg-surface hover:text-fg"
                    aria-label={`Remove ${r.email}`}
                    title="Remove"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </span>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Textarea
              id="share-recipients"
              rows={1}
              value={text}
              placeholder="Type or paste email addresses"
              aria-describedby="share-recipients-hint"
              className="min-h-11 resize-y"
              onChange={(e) => setText(e.target.value)}
              onPaste={(e) => {
                const pasted = e.clipboardData.getData('text');
                if (/[\s,;<]/.test(pasted)) {
                  e.preventDefault();
                  commitText(`${text} ${pasted}`);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',' || e.key === ';') {
                  e.preventDefault();
                  commitText();
                }
              }}
              onBlur={() => text.trim() && commitText()}
            />
            <Button type="button" onClick={() => commitText()} icon={<UserPlus className="size-4" />} disabled={!text.trim()}>
              Add
            </Button>
          </div>
          <p id="share-recipients-hint" className="text-[12px] text-fg-2">
            Separate addresses with commas, spaces or new lines. People without an account can be invited — they create one with this address to view.
          </p>
          {invalid.length > 0 && (
            <p className="text-[12.5px] text-danger-fg" role="alert">
              Not added — not valid email addresses: {invalid.join(', ')}
            </p>
          )}
          <div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<Users className="size-4" />}
              disabled={!remainingAttendees.length}
              onClick={() => add(remainingAttendees.map((a) => a.email))}
            >
              Add all participants{overview.attendees.length ? ` (${remainingAttendees.length})` : ''}
            </Button>
            {!overview.attendees.length && <p className="mt-1 text-[12px] text-fg-2">No calendar participants are linked to this meeting.</p>}
          </div>
        </div>

        <PartPicker value={parts} onChange={setParts} readiness={overview.readiness} idPrefix="share-parts" />

        <details className="group rounded-2xl border border-divider px-4 py-3">
          <summary className="flex min-h-9 cursor-pointer items-center text-[13.5px] font-medium">Access options</summary>
          <div className="mt-3 flex flex-col gap-4">
            <ExpiryPicker id="share-expiry" value={expiresAt} onChange={setExpiresAt} />
            <ToggleRow id="share-online-only" label="View online only" hint="No downloads and no offline copy in the viewer." checked={onlineOnly} onChange={setOnlineOnly} />
            <ToggleRow
              id="share-download"
              label="Allow downloads"
              hint={onlineOnly ? 'Not available with view online only.' : 'Recipients can download the parts you shared.'}
              checked={canDownload && !onlineOnly}
              disabled={onlineOnly}
              onChange={setCanDownload}
            />
            <ToggleRow id="share-copy" label="Allow copying text" hint="Best effort: browsers can't fully prevent copying." checked={canCopy} onChange={setCanCopy} />
            {overview.settings.invitationPasswords && (
              <div className="flex flex-col gap-2">
                <ToggleRow id="share-password-on" label="Require a password" hint="Recipients still sign in. Give them the password separately." checked={usePassword} onChange={setUsePassword} />
                {usePassword && (
                  <Field
                    label="Invitation password"
                    htmlFor="share-password"
                    hint={`At least ${overview.limits.passwordMinLength} characters. It is not included in the email.`}
                    error={password && passwordTooShort ? `Use at least ${overview.limits.passwordMinLength} characters.` : undefined}
                  >
                    <Input id="share-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                  </Field>
                )}
              </div>
            )}
          </div>
        </details>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button type="button" variant="ghost" onClick={saveForLater} loading={busy === 'save'} disabled={!recipients.length}>
            Save for later
          </Button>
          <Button type="button" variant="primary" size="lg" onClick={openReview} loading={busy === 'review'} disabled={!canReview} icon={<Mail className="size-4" />}>
            Review and share
          </Button>
        </div>
      </div>

      <Dialog
        open={!!editingRecipient}
        onClose={() => setEditing(null)}
        title="Parts for this person"
        description={editingRecipient?.email}
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setRecipients((cur) => cur.map((r) => (r.email === editing ? { email: r.email } : r)));
                setEditing(null);
              }}
            >
              Use the default
            </Button>
            <Button variant="primary" onClick={() => setEditing(null)}>
              Done
            </Button>
          </>
        }
      >
        {editingRecipient && (
          <PartPicker
            idPrefix="person-parts"
            label="Share with this person"
            value={editingRecipient.parts ?? parts}
            readiness={overview.readiness}
            onChange={(p) => setRecipients((cur) => cur.map((r) => (r.email === editing ? { ...r, parts: p } : r)))}
          />
        )}
      </Dialog>

      <Dialog
        open={!!review}
        onClose={() => setReview(null)}
        title="Review before sharing"
        description="Nothing has been sent yet."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReview(null)}>
              Back
            </Button>
            <Button variant="primary" onClick={confirmShare} loading={busy === 'share'} disabled={blockedInReview || nothingToShare}>
              Share
            </Button>
          </>
        }
      >
        {review && (
          <div className="flex flex-col gap-4">
            <ul className="divide-y divide-divider overflow-hidden rounded-2xl border border-divider">
              {review.recipients.map((r) => (
                <li key={r.email} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[14px] font-medium">{r.email}</span>
                      <Pill tone={r.isExternal ? 'warning' : 'neutral'} icon={r.isExternal ? <Globe2 className="size-3" aria-hidden /> : undefined}>
                        {r.isExternal ? 'External recipient' : 'Internal'}
                      </Pill>
                      {r.existing && <Pill tone="info">Already has access</Pill>}
                    </div>
                    {r.blocked ? (
                      <p className="mt-0.5 text-[12.5px] text-danger-fg">{BLOCK_TEXT[r.blocked]}</p>
                    ) : (
                      <p className="mt-0.5 text-[12.5px] text-fg-2">
                        {r.willShare.length ? `Will see: ${partsText(r.willShare)}` : 'Nothing ready to share yet'}
                        {r.deferred.length ? ` · Held back until ready: ${partsText(r.deferred)}` : ''}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-[13px] sm:grid-cols-2">
              <Detail term="Access ends" value={expiresAt ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(expiresAt)) : 'No expiry'} />
              <Detail term="Downloads" value={canDownload && !onlineOnly ? 'Allowed' : 'Not allowed'} />
              <Detail term="View online only" value={onlineOnly ? 'Yes' : 'No'} />
              <Detail term="Password" value={usePassword ? 'Required (share it separately)' : 'None'} />
            </dl>
            {review.deferredParts.length > 0 && (
              <Banner tone="info" title="Some parts are not ready">
                {partsText(review.deferredParts)} will not be shared now. We keep your choice so you can share them once they are ready.
              </Banner>
            )}
            <Banner tone="warning" title="Emails can't be recalled">
              Invitations are emailed as soon as you tap Share. You can remove access later and the link stops working, but the email stays in their inbox.
            </Banner>
            <p className="flex items-center gap-1.5 text-[12.5px] text-fg-2">
              <Lock className="size-3.5" aria-hidden /> Recipients always see the published version. Your drafts, My Thoughts and AI chats are never shared.
            </p>
          </div>
        )}
      </Dialog>
    </Card>
  );
}

function ToggleRow({ id, label, hint, checked, onChange, disabled }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div id={`${id}-label`} className="text-[14px] font-medium">
          {label}
        </div>
        {hint && <div className="text-[12.5px] text-fg-2">{hint}</div>}
      </div>
      <Switch id={id} label={label} checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  );
}

function Detail({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-divider py-1.5 sm:block sm:border-0 sm:py-0">
      <dt className="text-fg-2">{term}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

