import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { createThought, listThoughts, thoughtCategories, toDtos, LIMITS } from '@/server/services/cs17-personal/notes';

/** APP07-F024 My Thoughts — owner-only list and create (typed or dictated; standalone or meeting-linked). */
export const GET = authed({}, async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const meetingId = sp.get('meetingId') ?? undefined;
  if (meetingId) getOwnedMeeting(meetingId, user.id); // non-owners → 404
  const linked = sp.get('linked');
  const source = sp.get('source');
  const rows = listThoughts(user.id, {
    meetingId,
    category: sp.get('category') ?? undefined,
    favorite: sp.get('favorite') === '1',
    linked: linked === 'linked' || linked === 'standalone' ? linked : undefined,
    source: source === 'typed' || source === 'dictated' || source === 'ai' ? source : undefined,
    limit: Number(sp.get('limit')) || 200,
    offset: Math.max(0, Number(sp.get('offset')) || 0),
  });
  return { items: toDtos(rows, user.id), categories: thoughtCategories(user.id) };
});

const CreateBody = z.object({
  body: z.string().max(LIMITS.body),
  title: z.string().max(LIMITS.title).nullish(),
  category: z.string().max(LIMITS.category).nullish(),
  meetingId: z.string().max(64).nullish(),
  tMs: z.number().int().min(0).nullish(),
  source: z.enum(['typed', 'dictated']).default('typed'),
});

export const POST = authed({ body: CreateBody }, async ({ user, body }) => {
  const row = createThought({ ownerId: user.id, ...body });
  return { item: toDtos([row], user.id)[0] };
});
