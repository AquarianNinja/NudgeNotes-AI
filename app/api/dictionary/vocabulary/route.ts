import { authed } from '@/server/lib/http';
import { vocabularyIndicator } from '@/server/services/cs09-text/vocabulary';

/** APP01-F027 indicator: which terms did not fit the live-mode provider limit (full list used after the meeting). */
export const GET = authed({}, async ({ user, req }) => {
  const meetingId = req.nextUrl.searchParams.get('meetingId');
  return vocabularyIndicator(user.id, meetingId);
});
