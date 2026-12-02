import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { renameSpeaker } from '@/server/services/cs08-speakers/rename';
import { assignContact } from '@/server/services/cs08-speakers/contacts';
import { reviewSuggestion } from '@/server/services/cs08-speakers/clues';
import { mergeSpeakers } from '@/server/services/cs08-speakers/merge-split';

type P = { meetingId: string; speakerId: string };

const Body = z.object({
  /** Type a name (shared label). */
  label: z.string().max(200).optional(),
  /** Pick one of your private contacts (owner-only label, APP07-F010). */
  contactId: z.string().optional(),
  /** Accept a pending suggestion for this speaker. */
  claimId: z.string().optional(),
  /** "Same person as…" — merge this speaker into another one (APP07-F006). */
  sameAsSpeakerId: z.string().optional(),
  /** Summary item that triggered the assignment (audit context only; never reassigns the item). */
  itemId: z.string().max(100).optional(),
});

/**
 * APP07-F009 assign speakers from the summary. Assigning names the SPEAKER; it never changes who
 * owns an action or decision (APP01-F017.2) — the item keeps its stable speaker id.
 */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const base = { meetingId: params.meetingId, ownerId: user.id, actorId: user.id };
  if (body.claimId) return reviewSuggestion({ ...base, claimId: body.claimId, decision: 'accept' });
  if (body.contactId) return assignContact({ ...base, speakerId: params.speakerId, contactId: body.contactId });
  if (body.sameAsSpeakerId) return mergeSpeakers({ ...base, sourceId: params.speakerId, targetId: body.sameAsSpeakerId });
  if (body.label !== undefined) return renameSpeaker({ ...base, speakerId: params.speakerId, label: body.label, source: 'summary', itemId: body.itemId ?? null });
  throw badRequest('Choose a name, a contact, a suggestion or a speaker.');
});
