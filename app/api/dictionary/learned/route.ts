import { authed } from '@/server/lib/http';
import { listLearnedWords } from '@/server/services/cs09-text/vocabulary';
import { getSettings } from '@/server/services/cs01-identity/settings';

/** Learned words from your corrections (APP01-F011 personal learning; approval per OQ-08 placeholder setting). */
export const GET = authed({}, async ({ user }) => ({ words: listLearnedWords(user.id), approval: getSettings(user.id).learnedWordsApproval }));
