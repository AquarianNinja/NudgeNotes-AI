import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { addContacts, deleteAllContacts, listContacts } from '@/server/services/cs08-speakers/contacts';

/** Private contacts for speaker matching (APP07-F003.1, APP07-F010). Owner only; names only. */
export const GET = authed({}, async ({ user }) => ({ contacts: listContacts(user.id) }));

const Body = z.object({
  contacts: z.array(z.object({ name: z.string().min(1).max(200), aliases: z.array(z.string().max(200)).max(10).optional() })).min(1).max(500),
  source: z.enum(['manual', 'contact_picker']).default('manual'),
});

export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => addContacts(user.id, body.contacts, body.source));

/** Revoke: delete every private contact and every name derived from them. */
export const DELETE = authed({}, async ({ user }) => deleteAllContacts(user.id));
