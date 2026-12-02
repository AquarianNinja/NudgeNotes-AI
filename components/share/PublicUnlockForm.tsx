'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { Banner, Button, Field, Input } from '@/components/ui';
import { post, ApiClientError } from '@/lib/api';
import { formatDateTime } from '@/lib/format';

/** Password gate for a public summary link (APP08-F002). Unlocks the summary only — never more. */
export function PublicUnlockForm({ token, lockedUntil }: { token: string; lockedUntil: number | null }) {
  const router = useRouter();
  const [password, setPassword] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(lockedUntil ? `Too many wrong passwords. Try again after ${formatDateTime(lockedUntil)}.` : null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await post(`/api/public/${encodeURIComponent(token)}/unlock`, { password });
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        const d = err.details as { attemptsLeft?: number; lockedUntil?: number } | undefined;
        if (err.code === 'wrong_password' && d?.attemptsLeft !== undefined) setError(`That password is not right. ${d.attemptsLeft} ${d.attemptsLeft === 1 ? 'attempt' : 'attempts'} left.`);
        else if (err.code === 'password_locked' && d?.lockedUntil) setError(`Too many wrong passwords. Try again after ${formatDateTime(d.lockedUntil)}.`);
        else setError(err.message);
      } else setError('Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-surface-2 text-fg-2">
          <Lock className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-[18px] font-semibold">This summary is password-protected</h1>
          <p className="text-[13px] text-fg-2">Enter the password the sender gave you.</p>
        </div>
      </div>
      {error && <Banner tone="danger">{error}</Banner>}
      <Field label="Password" htmlFor="public-pw">
        <Input id="public-pw" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
      </Field>
      <Button type="submit" variant="primary" size="lg" loading={busy} disabled={!password}>
        Unlock summary
      </Button>
    </form>
  );
}
