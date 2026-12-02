'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';
import { Button, Field, Input, Banner } from '@/components/ui';
import { post, ApiClientError } from '@/lib/api';

function ResetInner() {
  const token = useSearchParams().get('token');
  const [state, setState] = React.useState<'idle' | 'sent' | 'done'>('idle');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      if (token) {
        await post('/api/auth/reset', { action: 'complete', token, password: fd.get('password') });
        setState('done');
      } else {
        await post('/api/auth/reset', { action: 'request', email: fd.get('email') });
        setState('sent');
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  if (state === 'sent') return <Banner tone="success" title="Check your email">If an account exists for that address, a reset link is on its way.</Banner>;
  if (state === 'done')
    return (
      <div className="flex flex-col gap-3">
        <Banner tone="success" title="Password updated">All other sessions were signed out.</Banner>
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>
      </div>
    );
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <h1 className="font-serif text-[24px] font-semibold">{token ? 'Choose a new password' : 'Reset your password'}</h1>
      {error && <Banner tone="danger">{error}</Banner>}
      {token ? (
        <Field label="New password" htmlFor="password" hint="At least 10 characters.">
          <Input id="password" name="password" type="password" autoComplete="new-password" required />
        </Field>
      ) : (
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
      )}
      <Button type="submit" variant="primary" size="lg" loading={loading}>
        {token ? 'Update password' : 'Send reset link'}
      </Button>
    </form>
  );
}

export default function ResetPage() {
  return (
    <Suspense>
      <ResetInner />
    </Suspense>
  );
}
