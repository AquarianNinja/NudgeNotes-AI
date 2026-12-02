import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deleteContact, updateContact } from '@/server/services/cs08-speakers/contacts';

type P = { contactId: string };

export const PATCH = authed<{ name?: string; aliases?: string[] }, P>(
  { body: z.object({ name: z.string().max(200).optional(), aliases: z.array(z.string().max(200)).max(10).optional() }) },
  async ({ user, params, body }) => {
    updateContact(user.id, params.contactId, body);
    return { ok: true };
  },
);

/** Deleting a contact removes every speaker name derived from it (APP07-F010: mappings deletable). */
export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  deleteContact(user.id, params.contactId);
  return { ok: true };
});
