import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { updateSettings } from '@/server/services/cs01-identity/settings';
import { capturePrefsFor } from '@/server/services/cs04-capture/prefs';

/**
 * Capture preferences editable from the recorder and the Processing Center:
 * feedback profile (APP01-F061), upload preference (APP01-F007.3) and short-interruption
 * auto-resume (APP01-F007.6; the threshold default is the OQ-51 placeholder).
 */
export const GET = authed({}, async ({ user }) => ({ preferences: capturePrefsFor(user.id) }));

const Body = z.object({
  feedbackProfile: z.enum(['silent', 'haptics_only', 'sounds_only', 'sounds_haptics']).optional(),
  uploadPreference: z.enum(['wifi_only', 'wifi_and_mobile', 'manual']).optional(),
  autoResumeShortInterruptions: z.boolean().optional(),
  autoResumeThresholdSeconds: z.number().int().min(5).max(300).optional(),
});

export const PATCH = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  updateSettings(user.id, body);
  return { preferences: capturePrefsFor(user.id) };
});
