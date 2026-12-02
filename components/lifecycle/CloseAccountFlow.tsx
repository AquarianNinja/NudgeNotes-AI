'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiClientError, post } from '@/lib/api';
import { Banner, Button, Card, CardHeader, Field, Input, Skeleton } from '@/components/ui';
import { ArchivePanel } from './ArchivePanel';
import { ClosureGraceBanner, useClosureStatus } from './ClosureGraceBanner';

/**
 * Close account (APP02-F036): export-everything prompt first, clear consequences, then password +
 * typed confirmation. Cancelling a plan never deletes data — that lives in Plan & usage.
 */
export function CloseAccountFlow({ graceDays, deletionPeriodDays }: { graceDays: number; deletionPeriodDays: number }) {
  const router = useRouter();
  const status = useClosureStatus();
  const [password, setPassword] = React.useState('');
  const [typed, setTyped] = React.useState('');
  const [ack, setAck] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function close() {
    setBusy(true);
    setError(null);
    try {
      await post('/api/account/close', { password, confirm: typed });
      router.replace('/sign-in?closed=1');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Nothing was changed.');
      setBusy(false);
    }
  }

  if (status.isLoading) return <Skeleton className="h-48 w-full rounded-[20px]" />;
  if (status.data?.status === 'closing') return <ClosureGraceBanner />;

  return (
    <div className="flex flex-col gap-6">
      <Banner tone="info" title="Only want to stop paying?">
        Cancelling your plan never deletes your data. Manage it in <Link className="underline" href="/settings/plan">Plan & usage</Link>.
      </Banner>

      <section aria-labelledby="close-step-1" className="flex flex-col gap-3">
        <h2 id="close-step-1" className="label-caps">Step 1 · Take your data with you</h2>
        <ArchivePanel title="Export everything first" />
      </section>

      <section aria-labelledby="close-step-2" className="flex flex-col gap-3">
        <h2 id="close-step-2" className="label-caps">Step 2 · What happens</h2>
        <Card className="p-5">
          <ul className="flex list-disc flex-col gap-2 pl-5 text-[14px]">
            <li>
              <strong>Straight away:</strong> shared links and invitations stop working, developer (MCP and CLI) tokens and calendar connections are revoked, voice profiles are deleted, and you are signed out.
            </li>
            <li>
              <strong>For {graceDays} days:</strong> nothing else is deleted. Sign in and choose Restore to keep your account. Revoked access is not reinstated.
            </li>
            <li>
              <strong>After that:</strong> every meeting, recording, transcript, note, My Thought and file is deleted permanently, including copies in backups within {deletionPeriodDays} days (placeholder period — pending legal review). Meetings under a legal hold are kept only as long as the hold applies.
            </li>
            <li>
              <strong>Then:</strong> we email you to confirm the deletion is complete.
            </li>
          </ul>
        </Card>
      </section>

      <section aria-labelledby="close-step-3" className="flex flex-col gap-3">
        <h2 id="close-step-3" className="label-caps">Step 3 · Confirm</h2>
        <Card className="p-5">
          <CardHeader className="px-0 pt-0" title="Close my account" subtitle="Enter your password and type CLOSE." />
          <form
            className="mt-4 flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void close();
            }}
          >
            <Field label="Password" htmlFor="close-password">
              <Input id="close-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </Field>
            <Field label={<>Type <span className="font-mono">CLOSE</span> to confirm</>} htmlFor="close-typed">
              <Input id="close-typed" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            </Field>
            <label className="flex min-h-11 items-start gap-3 text-[14px]">
              <input type="checkbox" className="mt-1 size-4 accent-[var(--accent)]" checked={ack} onChange={(e) => setAck(e.target.checked)} />
              <span>I understand my data will be deleted permanently after {graceDays} days unless I restore my account.</span>
            </label>
            {error && <Banner tone="danger">{error}</Banner>}
            <div>
              <Button type="submit" variant="danger" size="lg" loading={busy} disabled={!password || typed !== 'CLOSE' || !ack}>
                Close account
              </Button>
            </div>
          </form>
        </Card>
      </section>
    </div>
  );
}
