import { authed } from '@/server/lib/http';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { catalogueFor } from '@/server/services/cs07-transcription/catalogue';
import { LANGUAGES } from '@/client/transcription/engines';

/** APP01-F001 engine catalogue with honest per-provider configuration status (never keys). */
export const GET = authed({}, async ({ user }) => {
  const s = getSettings(user.id);
  return {
    engines: catalogueFor(user.id),
    languages: LANGUAGES,
    defaults: {
      engine: s.defaultEngine,
      liveEngine: s.liveEngine,
      processing: s.defaultProcessing,
      language: s.defaultLanguage,
      prewarm: s.prewarmModels,
      autoGenerateNotes: s.autoGenerateNotes,
    },
  };
});
