import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { assignContact } from '@/server/services/cs08-speakers/contacts';

type P = { meetingId: string };

/** APP07-F003.1 owner confirms a speaker is one of their private contacts (owner-only label, APP07-F010). */
export const POST = authed<{ speakerId: string; contactId: string }, P>(
  { body: z.object({ speakerId: z.string(), contactId: z.string() }) },
  async ({ user, params, body }) => assignContact({ meetingId: params.meetingId, ownerId: user.id, actorId: user.id, speakerId: body.speakerId, contactId: body.contactId }),
);
