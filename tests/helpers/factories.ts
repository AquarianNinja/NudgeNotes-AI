import { createUser } from '@/server/services/cs01-identity/auth';
import { createMeeting, type MeetingSource } from '@/server/services/cs02-core/meetings';
import { db } from '@/server/db';

let n = 0;

/** Create a user quickly (password hashing is the slow part — reuse users within a file where possible). */
export function makeUser(opts: { email?: string; name?: string; plan?: 'free' | 'pro' } = {}) {
  n++;
  const email = opts.email ?? `user${n}-${Date.now()}@example.com`;
  const id = createUser({ email, password: 'test-password-123', displayName: opts.name ?? `User ${n}` });
  if (opts.plan === 'pro') db().run("UPDATE users SET plan = 'pro' WHERE id = ?", [id]);
  return { id, email };
}

export function makeMeeting(ownerId: string, opts: { title?: string; source?: MeetingSource } = {}) {
  return createMeeting({ ownerId, source: opts.source ?? 'browser', title: opts.title ?? 'Test meeting', status: 'ready' });
}
