import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { inventoryFor } from '@/server/services/cs16-lifecycle/deletion';
import { combineInventories } from '@/server/services/cs16-lifecycle/inventory';

const Body = z.object({ meetingIds: z.array(z.string().min(1).max(64)).min(1).max(200), includeThoughts: z.boolean().default(false) });

/** POST — combined impact review for bulk deletion (APP01-F060.2). Counts and sizes only. */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  const each = body.meetingIds.map((id) => inventoryFor(user.id, id, { includeThoughts: body.includeThoughts }));
  return {
    meetings: each.map((e) => ({ meetingId: e.meetingId, title: e.title, legalHold: e.legalHold, state: e.state })),
    items: combineInventories(each.map((e) => e.items)),
    legalHolds: each.filter((e) => e.legalHold).length,
  };
});
