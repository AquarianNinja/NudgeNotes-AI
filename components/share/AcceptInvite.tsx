'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Banner, Button, Field, Input } from '@/components/ui';
import { post, ApiClientError } from '@/lib/api';
import { formatDateTime } from '@/lib/format';

/**
 * Accept an invitation (APP07-F033). The server binds the grant to the signed-in account only when its
 * email matches the invited address. An optional invitation password (APP08-F002) never replaces sign-in.
 */
export function AcceptInvite({
  token,
  grantId,
  hasPassword,
  label = 'Open the meeting',
  size = 'lg',
  onAccepted,
}: {
  token?: string;
  grantId?: string;
  hasPassword: boolean;
  label?: string;
  size?: 'md' | 'lg';
  onAccepted?: () => void;
}) {
  const router = useRouter();
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const id = `invite-pw-${grantId ?? 'token'}`;

  async function accept(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await post<{ viewerUrl: string }>('/api/invitations/accept', { token, grantId, ...(hasPassword ? { password } : {}) });
      onAccepted?.();
      router.push(r.viewerUrl);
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
    <form onSubmit={accept} className="flex flex-col gap-3">
      {error && <Banner tone="danger">{error}</Banner>}
      {hasPassword && (
        <Field label="Invitation password" htmlFor={id} hint="The person who shared this gave you the password separately.">
          <Input id={id} type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
      )}
      <Button type="submit" variant="primary" size={size} loading={busy} disabled={hasPassword && !password}>
        {label}
      </Button>
    </form>
  );
}
