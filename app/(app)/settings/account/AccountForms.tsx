'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Field, Input, useToast } from '@/components/ui';
import { post, ApiClientError } from '@/lib/api';

export function AccountForms({ displayName, emailVerified }: { displayName: string; emailVerified: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const [name, setName] = React.useState(displayName);
  const [busy, setBusy] = React.useState<string | null>(null);

  async function run(kind: string, fn: () => Promise<unknown>, ok: string) {
    setBusy(kind);
    try {
      await fn();
      toast(ok, 'success');
      router.refresh();
    } catch (e) {
      toast(e instanceof ApiClientError ? e.message : 'Something went wrong', 'danger');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void run('name', () => post('/api/me/profile', { displayName: name }), 'Name updated');
          }}
        >
          <Field label="Display name" htmlFor="displayName" hint="Shown to people you share with and chat with.">
            <Input id="displayName" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          </Field>
          <Button type="submit" size="sm" variant="primary" className="w-fit" loading={busy === 'name'}>
            Save name
          </Button>
        </form>
      </Card>

      {!emailVerified && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="text-[14px]">Didn&apos;t get the confirmation email?</div>
          <Button size="sm" loading={busy === 'verify'} onClick={() => run('verify', () => post('/api/me/profile', { resendVerification: true }), 'Confirmation email sent')}>
            Send again
          </Button>
        </Card>
      )}

      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const form = e.currentTarget;
            void run(
              'password',
              async () => {
                await post('/api/me/profile', { currentPassword: fd.get('current'), newPassword: fd.get('next') });
                form.reset();
              },
              'Password changed. Other sessions were signed out.',
            );
          }}
        >
          <h3 className="text-[15px] font-semibold">Change password</h3>
          <Field label="Current password" htmlFor="current">
            <Input id="current" name="current" type="password" autoComplete="current-password" required />
          </Field>
          <Field label="New password" htmlFor="next" hint="At least 10 characters.">
            <Input id="next" name="next" type="password" autoComplete="new-password" required minLength={10} />
          </Field>
          <Button type="submit" size="sm" className="w-fit" loading={busy === 'password'}>
            Change password
          </Button>
        </form>
      </Card>
    </div>
  );
}
