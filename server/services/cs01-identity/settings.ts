import 'server-only';
import { z } from 'zod';
import { db } from '@/server/db';

/**
 * Per-user settings. These are DEFAULTS; most can be overridden per meeting (APP01-F004, F022, F034).
 * Open questions are represented as explicit placeholder values, never invented answers.
 */
export const SettingsSchema = z.object({
  theme: z.enum(['system', 'light', 'dark']).default('system'),
  timezone: z.string().default('UTC'),
  // Processing defaults (C-07, APP01-F002)
  defaultProcessing: z.enum(['on_device', 'cloud']).default('on_device'),
  defaultEngine: z.string().default('browser-whisper:base.en'),
  autoGenerateNotes: z.boolean().default(true),
  defaultTemplateId: z.string().nullable().default(null),
  // Clean-up (APP01-F034/F035)
  cleanupMode: z.enum(['verbatim', 'standard', 'professional']).default('standard'),
  cleanupTone: z.enum(['neutral', 'formal', 'friendly', 'concise']).default('neutral'),
  // Upload preferences (APP01-F007.3)
  uploadPreference: z.enum(['wifi_only', 'wifi_and_mobile', 'manual']).default('wifi_only'),
  // Recording (APP01-F062, APP07-F022, APP07-F023)
  maxRecordingMinutes: z.number().int().min(5).max(600).default(180),
  silencePromptMinutes: z.number().int().min(1).max(120).default(15), // OQ-31 placeholder
  stillRecordingTimeoutSeconds: z.number().int().min(30).max(1800).default(300), // OQ-31 placeholder
  resumeWindowDays: z.number().int().min(1).max(90).default(14), // OQ-43 placeholder (Wispr uses 14)
  shortRecordingSeconds: z.number().int().min(3).max(120).default(15),
  autoResumeShortInterruptions: z.boolean().default(true), // APP01-F007.6
  autoResumeThresholdSeconds: z.number().int().min(5).max(300).default(20), // OQ-51 placeholder (conservative)
  // Feedback (APP01-F061)
  feedbackProfile: z.enum(['silent', 'haptics_only', 'sounds_only', 'sounds_haptics']).default('sounds_only'),
  // Discard (APP01-F060)
  recentlyDiscardedDays: z.number().int().min(1).max(30).default(7),
  // Sharing (APP07-F031, C-10)
  publicLinksAllowed: z.boolean().default(true),
  externalSharingAllowed: z.boolean().default(true),
  afterMeetingSharing: z.enum(['private_by_default', 'ask_after_each_meeting']).default('private_by_default'),
  // Speakers (APP07-F008, APP07-F010)
  speakerClueSuggestions: z.boolean().default(true),
  speakerClueAutoApply: z.boolean().default(false), // OQ-38: threshold unresolved → suggestions only
  contactNameExportDefault: z.enum(['ask', 'speaker_n']).default('ask'), // OQ-39 placeholder
  // Privacy (APP02-F035)
  aiTrainingOptIn: z.boolean().default(false),
  sensitiveSuggestions: z.boolean().default(true), // APP05-F003.1
  // Dictionary (OQ-08)
  learnedWordsApproval: z.enum(['ask_me', 'automatic']).default('ask_me'),
  // Developer tools (APP01-F076, F077) — OFF by default
  cliEnabled: z.boolean().default(false),
  mcpEnabled: z.boolean().default(false),
  mcpCalendarResource: z.boolean().default(false),
  // AI generation (CS-10) — appended
  notesAutoPublishFirst: z.boolean().default(true), // APP07-F043: first AI notes become the published baseline; later versions are drafts until published
  defaultMindNoteTemplateId: z.string().nullable().default(null), // UF-01 MindNote templates (X-08)
  defaultReportTemplateId: z.string().nullable().default(null), // APP12-F001 report templates (X-08)
  titleStyle: z.enum(['descriptive', 'short', 'topic_first']).default('descriptive'), // APP07-F045 title styles
  // Calendar, bot & scheduling (CS-13) — appended
  botAutoJoin: z.boolean().default(false), // APP02-F002: auto-join OFF by default
  botAutoJoinScope: z.enum(['all', 'organised', 'internal', 'keywords']).default('organised'), // APP02-F002 scopes
  botAutoJoinKeywords: z.array(z.string().trim().min(1).max(60)).max(30).default([]), // APP02-F002 keyword matches
  botName: z.string().trim().min(1).max(50).default('Nudge Notes Notetaker'), // APP02-F005: free text ≤ 50, no forced AI marker
  botLeaveEveryoneLeftSeconds: z.number().int().min(10).max(1800).default(60), // APP02-F008
  botLeaveNoOneJoinedMinutes: z.number().int().min(1).max(60).default(15), // APP02-F008
  botLeaveWaitingRoomMinutes: z.number().int().min(1).max(60).default(18), // APP02-F008
  botLeaveOnlyBotsMinutes: z.number().int().min(1).max(60).default(10), // APP02-F008
  botLeaveOnlyBotsAfterMinutes: z.number().int().min(1).max(240).default(20), // APP02-F008
  inviteNoticeDefault: z.boolean().default(false), // APP07-F052: user-enabled default (organiser-owned meetings only)
  notionParentPageId: z.string().max(64).nullable().default(null), // C-11 Notion destination parent page
  // Action Center (CS-12) — appended. APP01-F052 Personal Follow-Up Briefing: OFF until the user turns it on (placeholder default, see docs/open-questions/knowledge-actions.md)
  followupBriefingEnabled: z.boolean().default(false),
  followupBriefingRule: z.string().regex(/^(daily|weekdays|weekly:(mon|tue|wed|thu|fri|sat|sun))@\d{2}:\d{2}$/).default('weekdays@08:30'),
  followupBriefingEmail: z.boolean().default(false),
  // Sharing defaults (CS-15) — appended. Share sheet starts from these; summary-only by default (C-10).
  shareDefaultParts: z.array(z.enum(['summary', 'notes', 'actions', 'transcript', 'audio'])).min(1).max(5).default(['summary']),
  shareDefaultAllowDownload: z.boolean().default(false), // APP07-F032 download right off unless chosen
  shareDefaultOnlineOnly: z.boolean().default(false), // APP07-F035.1 "view online only, no offline copy"
  // Team Chat (CS-18) — appended. UF-02 retention of my sent messages/files: null = keep indefinitely (OQ-54 placeholder, open)
  chatMessageRetentionDays: z.number().int().min(1).max(3650).nullable().default(null),
  // Speakers & text pipeline (CS-08 / CS-09) — appended.
  replacementsBeforeAi: z.boolean().default(true), // APP01-F031 default stage: after transcription, before AI
  replacementsAfterAi: z.boolean().default(false), // APP01-F031 optional after-AI stage (preview + undo)
  contactMatchingEnabled: z.boolean().default(false), // APP07-F010 explicit, revocable permission to match speakers to private contacts
  // Transcription & media (CS-07 / CS-06) — appended.
  liveEngine: z.string().default('browser-whisper:tiny.en'), // APP01-F006 default live engine (on-device)
  prewarmModels: z.boolean().default(true), // APP01-F012 pre-load the on-device model when idle and on /record
  defaultLanguage: z.string().default('en'), // APP01-F010 / C-09 English first; stored per meeting
  enhancementMode: z.enum(['automatic', 'gentle', 'balanced', 'strong', 'meeting_conversation']).default('automatic'), // APP09-F001 default mode
});

export type UserSettings = z.infer<typeof SettingsSchema>;

export function getSettings(userId: string): UserSettings {
  const row = db().get<{ settings_json: string }>('SELECT settings_json FROM user_settings WHERE user_id = ?', [userId]);
  const raw = row ? JSON.parse(row.settings_json) : {};
  const parsed = SettingsSchema.safeParse(raw);
  return parsed.success ? parsed.data : SettingsSchema.parse({});
}

export function updateSettings(userId: string, patch: Partial<UserSettings>): UserSettings {
  const next = SettingsSchema.parse({ ...getSettings(userId), ...patch });
  db().run(
    `INSERT INTO user_settings (user_id, settings_json, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET settings_json = excluded.settings_json, updated_at = excluded.updated_at`,
    [userId, JSON.stringify(next), Date.now()],
  );
  return next;
}
