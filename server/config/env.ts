import 'server-only';
import { z } from 'zod';
import path from 'node:path';

/**
 * Central environment configuration. Every external integration is optional:
 * when a value is absent the dependent feature reports "not configured" honestly
 * (Definition of Done §20.3: no placeholder presented as finished).
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_URL: z.string().default('http://localhost:3002'),
  DATA_DIR: z.string().optional(),
  /** 32-byte base64 master key for the vault and media encryption (APP01-F068). */
  NUDGE_MASTER_KEY: z.string().optional(),

  // Operator ("Pro" plan) provider keys — app-owned keys never reach clients (APP01-F068).
  ANTHROPIC_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  ASSEMBLYAI_API_KEY: z.string().optional(),
  DEEPGRAM_API_KEY: z.string().optional(),
  GOOGLE_STT_SERVICE_ACCOUNT_JSON: z.string().optional(),
  GOOGLE_STT_PROJECT_ID: z.string().optional(),
  GOOGLE_STT_LOCATION: z.string().default('us'),

  // OAuth integrations (calendar, Google Docs export, conferencing).
  GOOGLE_OAUTH_CLIENT_ID: z.string().optional(),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().optional(),
  MICROSOFT_OAUTH_CLIENT_ID: z.string().optional(),
  MICROSOFT_OAUTH_CLIENT_SECRET: z.string().optional(),
  ZOOM_OAUTH_CLIENT_ID: z.string().optional(),
  ZOOM_OAUTH_CLIENT_SECRET: z.string().optional(),

  // Meeting-bot vendor (APP02-F007) — adapter: recall.
  RECALL_API_KEY: z.string().optional(),
  RECALL_REGION: z.string().default('us-west-2'),
  /** Recall workspace webhook signing secret (whsec_…). Without it the webhook is closed and bot status is polled. */
  RECALL_WEBHOOK_SECRET: z.string().optional(),

  // Email delivery (outbox always records; SMTP optional).
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().default('Nudge Notes <no-reply@localhost>'),

  // Web Push (auto-generated into the data dir when absent).
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),

  FFMPEG_PATH: z.string().optional(),
  /** Disable the in-process job worker (e.g. when running `npm run worker` separately). */
  NUDGE_DISABLE_WORKER: z.string().optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;
export function env(): Env {
  if (!cached) cached = schema.parse(process.env);
  return cached;
}

export function dataDir(): string {
  return env().DATA_DIR ?? path.join(process.cwd(), '.data');
}

export function isConfigured(...keys: (keyof Env)[]): boolean {
  const e = env();
  return keys.every((k) => {
    const v = e[k];
    return typeof v === 'string' ? v.length > 0 : v !== undefined;
  });
}
