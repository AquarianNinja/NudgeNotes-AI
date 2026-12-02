import { z } from 'zod';
import { cookies } from 'next/headers';
import { authed } from '@/server/lib/http';
import { updateSettings } from '@/server/services/cs01-identity/settings';

export const POST = authed({ body: z.object({ theme: z.enum(['system', 'light', 'dark']) }) }, async ({ user, body }) => {
  updateSettings(user.id, { theme: body.theme });
  const store = await cookies();
  if (body.theme === 'system') store.delete('nudge_theme');
  else store.set('nudge_theme', body.theme, { path: '/', sameSite: 'lax', maxAge: 365 * 24 * 3600 });
  return { ok: true };
});
