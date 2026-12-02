'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';
import { post } from '@/lib/api';

/** Sign out and come back to the same invitation with the right account (APP07-F033). */
export function SwitchAccount({ next }: { next: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  return (
    <Button
      variant="primary"
      size="lg"
      loading={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await post('/api/auth/sign-out');
        } finally {
          router.push(`/sign-in?next=${encodeURIComponent(next)}`);
          router.refresh();
        }
      }}
    >
      Sign out and switch account
    </Button>
  );
}
