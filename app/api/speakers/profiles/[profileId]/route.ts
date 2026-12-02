import { authed } from '@/server/lib/http';
import { withdrawProfile } from '@/server/services/cs08-speakers/recognition';

type P = { profileId: string };

/** Withdraw consent / delete a voice profile — always available, even while recognition is off (APP07-F012). */
export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  withdrawProfile(user.id, params.profileId);
  return { ok: true };
});
