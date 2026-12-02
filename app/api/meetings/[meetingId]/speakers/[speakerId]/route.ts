import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { speakerLines } from '@/server/services/cs08-speakers/overview';
import { renameSpeaker, revertSpeakerToAuto } from '@/server/services/cs08-speakers/rename';
import { unmergeSpeaker } from '@/server/services/cs08-speakers/merge-split';
import { unlinkContact } from '@/server/services/cs08-speakers/contacts';

type P = { meetingId: string; speakerId: string };

/** Lines of this speaker in the current transcript (for split / "this line only"). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => speakerLines(params.meetingId, user.id, params.speakerId));

/** APP01-F017 rename "everywhere": display label only; ids, actions and decisions untouched. */
export const PATCH = authed<{ label: string }, P>({ body: z.object({ label: z.string().max(200) }) }, async ({ user, params, body }) =>
  renameSpeaker({ meetingId: params.meetingId, ownerId: user.id, actorId: user.id, speakerId: params.speakerId, label: body.label }),
);

/** Revert to "Speaker N", undo a merge, or remove a private-contact mapping. */
export const POST = authed<{ action: 'revert' | 'unmerge' | 'unlink_contact' }, P>(
  { body: z.object({ action: z.enum(['revert', 'unmerge', 'unlink_contact']) }) },
  async ({ user, params, body }) => {
    const input = { meetingId: params.meetingId, ownerId: user.id, actorId: user.id, speakerId: params.speakerId };
    if (body.action === 'revert') return revertSpeakerToAuto(input);
    if (body.action === 'unmerge') return unmergeSpeaker(input);
    unlinkContact(input);
    return { ok: true };
  },
);
