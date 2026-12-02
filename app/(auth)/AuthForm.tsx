'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, Field, Input, Banner } from '@/components/ui';
import { post, ApiClientError } from '@/lib/api';

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/home';
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await post(mode === 'sign-in' ? '/api/auth/sign-in' : '/api/auth/sign-up', {
        email: fd.get('email'),
        password: fd.get('password'),
        ...(mode === 'sign-up' ? { displayName: fd.get('displayName') } : {}),
      });
      router.push(next.startsWith('/') ? next : '/home');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div>
        <h1 className="font-serif text-[26px] font-semibold tracking-tight">{mode === 'sign-in' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="mt-1 text-[14px] text-fg-2">
          {mode === 'sign-in' ? 'Sign in to your meetings.' : 'Your meetings stay private unless you choose to share them.'}
        </p>
      </div>
      {error && <Banner tone="danger">{error}</Banner>}
      {mode === 'sign-up' && (
        <Field label="Your name" htmlFor="displayName">
          <Input id="displayName" name="displayName" autoComplete="name" required />
        </Field>
      )}
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Password" htmlFor="password" hint={mode === 'sign-up' ? 'At least 10 characters.' : undefined}>
        <Input id="password" name="password" type="password" autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} required minLength={mode === 'sign-up' ? 10 : 1} />
      </Field>
      <Button type="submit" variant="primary" size="lg" loading={loading} className="mt-1 w-full">
        {mode === 'sign-in' ? 'Sign in' : 'Create account'}
      </Button>
      <div className="flex items-center justify-between text-[13px] text-fg-2">
        {mode === 'sign-in' ? (
          <>
            <Link href={`/sign-up${next !== '/home' ? `?next=${encodeURIComponent(next)}` : ''}`} className="underline">
              Create an account
            </Link>
            <Link href="/reset" className="underline">
              Forgot password?
            </Link>
          </>
        ) : (
          <span>
            Already have an account?{' '}
            <Link href={`/sign-in${next !== '/home' ? `?next=${encodeURIComponent(next)}` : ''}`} className="underline">
              Sign in
            </Link>
          </span>
        )}
      </div>
    </form>
  );
}
