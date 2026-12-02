import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { setTrainingOptIn, TRAINING_POLICY, trainingEligibility } from '@/server/services/cs14-consent-privacy/training';

/** GET — AI-training policy state (APP02-F035): opt-in only, OFF by default. */
export const GET = authed({}, async ({ user }) => ({ ...trainingEligibility(user.id), policy: { version: TRAINING_POLICY.version, allowed: TRAINING_POLICY.allowedKinds, never: TRAINING_POLICY.neverKinds, legalStatus: TRAINING_POLICY.legalStatus } }));

const Body = z.object({ optIn: z.boolean() });

/** POST — change the opt-in (audited, policy version recorded). */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => setTrainingOptIn(user.id, body.optIn));
