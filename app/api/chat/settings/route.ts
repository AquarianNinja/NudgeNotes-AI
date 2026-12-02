import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getRetentionDays, setRetentionDays } from '@/server/services/cs18-chat/retention';

/** Team Chat settings: retention of my sent messages and files (OQ-54 placeholder: keep indefinitely). */
export const GET = authed({}, async ({ user }) => ({ retentionDays: getRetentionDays(user.id) }));

const Body = z.object({ retentionDays: z.number().int().min(1).max(3650).nullable() });

export const PATCH = authed({ body: Body }, async ({ user, body }) => ({ retentionDays: setRetentionDays(user.id, body.retentionDays) }));
