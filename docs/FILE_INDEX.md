# File index

All 969 source files of the Nudge Notes web app. Paths are relative to `C:\Users\sverma294\nudge-notes`.

Not listed (generated or local data, git-ignored): `node_modules/`, `.next/`, `.data/` (database, media, keys), `public/ort/` (copied on install), `test-results/`.

## Summary

| Folder | Files | What it holds |
|---|---|---|
| `app/` | 386 | Next.js App Router: pages, layouts and API route handlers |
| `components/` | 180 | React UI components, grouped by feature |
| `client/` | 29 | Browser-only code: audio capture, workers, offline storage, live updates |
| `lib/` | 12 | Shared code used by both server and browser |
| `server/` | 252 | Server-only code: config, database, job system and the CS-01 to CS-20 services |
| `tests/` | 68 | Vitest unit, privacy and RG-01 suites, and Playwright end-to-end tests |
| `docs/` | 23 | Conventions, traceability, open questions and the native-only list |
| `scripts/` | 3 | Build and report scripts |
| `cli/` | 2 | Command-line tool (APP01-F076) |
| `public/` | 2 | Static assets served as-is |
| project root | 12 | Configuration and readme |

## Project root

- `.env.example`
- `.gitignore`
- `AGENTS.md`
- `README.md`
- `eslint.config.mjs`
- `instrumentation.ts`
- `next.config.ts`
- `package-lock.json`
- `package.json`
- `playwright.config.ts`
- `tsconfig.json`
- `vitest.config.ts`

## `app/` (386 files)


### `app/(app)/actions/` (1)

- `app/(app)/actions/page.tsx`

### `app/(app)/chat/` (7)

- `app/(app)/chat/[conversationId]/page.tsx`
- `app/(app)/chat/activity/page.tsx`
- `app/(app)/chat/connections/page.tsx`
- `app/(app)/chat/files/page.tsx`
- `app/(app)/chat/layout.tsx`
- `app/(app)/chat/page.tsx`
- `app/(app)/chat/search/page.tsx`

### `app/(app)/diary/` (1)

- `app/(app)/diary/page.tsx`

### `app/(app)/dictionary/` (2)

- `app/(app)/dictionary/meetings/[meetingId]/page.tsx`
- `app/(app)/dictionary/page.tsx`

### `app/(app)/home/` (1)

- `app/(app)/home/page.tsx`

### `app/(app)/import/` (6)

- `app/(app)/import/ImportClient.tsx`
- `app/(app)/import/RecentImports.tsx`
- `app/(app)/import/migrate/MigrateClient.tsx`
- `app/(app)/import/migrate/page.tsx`
- `app/(app)/import/page.tsx`
- `app/(app)/import/useEngines.ts`

### `app/(app)/join/` (1)

- `app/(app)/join/page.tsx`

### `app/(app)/` (1)

- `app/(app)/layout.tsx`

### `app/(app)/meetings/` (20)

- `app/(app)/meetings/MeetingsLibrary.tsx`
- `app/(app)/meetings/[meetingId]/MeetingHeader.tsx`
- `app/(app)/meetings/[meetingId]/MeetingTabs.tsx`
- `app/(app)/meetings/[meetingId]/actions/page.tsx`
- `app/(app)/meetings/[meetingId]/audio/AudioWorkspace.tsx`
- `app/(app)/meetings/[meetingId]/audio/page.tsx`
- `app/(app)/meetings/[meetingId]/export/page.tsx`
- `app/(app)/meetings/[meetingId]/insights/page.tsx`
- `app/(app)/meetings/[meetingId]/layout.tsx`
- `app/(app)/meetings/[meetingId]/mindnote/page.tsx`
- `app/(app)/meetings/[meetingId]/page.tsx`
- `app/(app)/meetings/[meetingId]/photos/page.tsx`
- `app/(app)/meetings/[meetingId]/redact/page.tsx`
- `app/(app)/meetings/[meetingId]/share/page.tsx`
- `app/(app)/meetings/[meetingId]/speakers/page.tsx`
- `app/(app)/meetings/[meetingId]/thoughts/page.tsx`
- `app/(app)/meetings/[meetingId]/transcript/page.tsx`
- `app/(app)/meetings/[meetingId]/versions/VersionsView.tsx`
- `app/(app)/meetings/[meetingId]/versions/page.tsx`
- `app/(app)/meetings/page.tsx`

### `app/(app)/oauth/` (2)

- `app/(app)/oauth/consent/ConsentForm.tsx`
- `app/(app)/oauth/consent/page.tsx`

### `app/(app)/processing/` (1)

- `app/(app)/processing/page.tsx`

### `app/(app)/recently-discarded/` (1)

- `app/(app)/recently-discarded/page.tsx`

### `app/(app)/record/` (2)

- `app/(app)/record/[sessionId]/page.tsx`
- `app/(app)/record/page.tsx`

### `app/(app)/reports/` (4)

- `app/(app)/reports/[reportId]/page.tsx`
- `app/(app)/reports/new/NewReport.tsx`
- `app/(app)/reports/new/page.tsx`
- `app/(app)/reports/page.tsx`

### `app/(app)/scheduler/` (1)

- `app/(app)/scheduler/page.tsx`

### `app/(app)/search/` (1)

- `app/(app)/search/page.tsx`

### `app/(app)/settings/` (23)

- `app/(app)/settings/SettingsNav.tsx`
- `app/(app)/settings/account/AccountForms.tsx`
- `app/(app)/settings/account/page.tsx`
- `app/(app)/settings/appearance/page.tsx`
- `app/(app)/settings/budgets/page.tsx`
- `app/(app)/settings/calendar/page.tsx`
- `app/(app)/settings/close-account/page.tsx`
- `app/(app)/settings/developer/DeveloperTools.tsx`
- `app/(app)/settings/developer/SetupGuides.tsx`
- `app/(app)/settings/developer/TokenManager.tsx`
- `app/(app)/settings/developer/page.tsx`
- `app/(app)/settings/engines/EnginesClient.tsx`
- `app/(app)/settings/engines/page.tsx`
- `app/(app)/settings/keys/page.tsx`
- `app/(app)/settings/layout.tsx`
- `app/(app)/settings/local-only/page.tsx`
- `app/(app)/settings/notifications/page.tsx`
- `app/(app)/settings/page.tsx`
- `app/(app)/settings/plan/page.tsx`
- `app/(app)/settings/privacy/page.tsx`
- `app/(app)/settings/recording/page.tsx`
- `app/(app)/settings/sharing/page.tsx`
- `app/(app)/settings/speakers/page.tsx`

### `app/(app)/shared/` (1)

- `app/(app)/shared/page.tsx`

### `app/(app)/templates/` (2)

- `app/(app)/templates/[templateId]/page.tsx`
- `app/(app)/templates/page.tsx`

### `app/(app)/upcoming/` (1)

- `app/(app)/upcoming/page.tsx`

### `app/(auth)/` (2)

- `app/(auth)/AuthForm.tsx`
- `app/(auth)/layout.tsx`

### `app/(auth)/connect/` (2)

- `app/(auth)/connect/[token]/ConnectResponse.tsx`
- `app/(auth)/connect/[token]/page.tsx`

### `app/(auth)/invite/` (2)

- `app/(auth)/invite/[token]/SwitchAccount.tsx`
- `app/(auth)/invite/[token]/page.tsx`

### `app/(auth)/reset/` (1)

- `app/(auth)/reset/page.tsx`

### `app/(auth)/sign-in/` (1)

- `app/(auth)/sign-in/page.tsx`

### `app/(auth)/sign-up/` (1)

- `app/(auth)/sign-up/page.tsx`

### `app/(auth)/verify/` (1)

- `app/(auth)/verify/page.tsx`

### `app/(public)/book/` (2)

- `app/(public)/book/[slug]/page.tsx`
- `app/(public)/book/manage/[token]/page.tsx`

### `app/(public)/p/` (2)

- `app/(public)/p/[token]/page.tsx`
- `app/(public)/p/layout.tsx`

### `app/(public)/where-your-data-goes/` (1)

- `app/(public)/where-your-data-goes/page.tsx`

### `app/(viewer)/` (1)

- `app/(viewer)/layout.tsx`

### `app/(viewer)/v/` (1)

- `app/(viewer)/v/[shareId]/page.tsx`

### `app/.well-known/oauth-authorization-server/` (1)

- `app/.well-known/oauth-authorization-server/route.ts`

### `app/.well-known/oauth-protected-resource/` (2)

- `app/.well-known/oauth-protected-resource/api/mcp/route.ts`
- `app/.well-known/oauth-protected-resource/route.ts`

### `app/api/account/` (4)

- `app/api/account/close/route.ts`
- `app/api/account/closure/route.ts`
- `app/api/account/restore/route.ts`
- `app/api/account/training/route.ts`

### `app/api/actions/` (10)

- `app/api/actions/[actionId]/accept/route.ts`
- `app/api/actions/[actionId]/draft/route.ts`
- `app/api/actions/[actionId]/draft/use/route.ts`
- `app/api/actions/[actionId]/note/route.ts`
- `app/api/actions/[actionId]/reassign/[requestId]/route.ts`
- `app/api/actions/[actionId]/reassign/route.ts`
- `app/api/actions/[actionId]/route.ts`
- `app/api/actions/[actionId]/status/route.ts`
- `app/api/actions/briefing/route.ts`
- `app/api/actions/route.ts`

### `app/api/archive/` (3)

- `app/api/archive/[archiveId]/download/route.ts`
- `app/api/archive/[archiveId]/route.ts`
- `app/api/archive/route.ts`

### `app/api/auth/` (4)

- `app/api/auth/reset/route.ts`
- `app/api/auth/sign-in/route.ts`
- `app/api/auth/sign-out/route.ts`
- `app/api/auth/sign-up/route.ts`

### `app/api/booking/` (12)

- `app/api/booking/bookings/[bookingId]/route.ts`
- `app/api/booking/bookings/route.ts`
- `app/api/booking/manage/[token]/ics/route.ts`
- `app/api/booking/manage/[token]/route.ts`
- `app/api/booking/manage/[token]/slots/route.ts`
- `app/api/booking/pages/[pageId]/route.ts`
- `app/api/booking/pages/[pageId]/types/route.ts`
- `app/api/booking/pages/route.ts`
- `app/api/booking/public/[slug]/book/route.ts`
- `app/api/booking/public/[slug]/route.ts`
- `app/api/booking/public/[slug]/slots/route.ts`
- `app/api/booking/types/[typeId]/route.ts`

### `app/api/bots/` (5)

- `app/api/bots/[botId]/overage/route.ts`
- `app/api/bots/[botId]/route.ts`
- `app/api/bots/active/route.ts`
- `app/api/bots/detect/route.ts`
- `app/api/bots/route.ts`

### `app/api/calendar/` (6)

- `app/api/calendar/events/[eventId]/notice/route.ts`
- `app/api/calendar/events/[eventId]/route.ts`
- `app/api/calendar/soon/route.ts`
- `app/api/calendar/status/route.ts`
- `app/api/calendar/sync/route.ts`
- `app/api/calendar/upcoming/route.ts`

### `app/api/chat/` (21)

- `app/api/chat/activity/route.ts`
- `app/api/chat/blocks/route.ts`
- `app/api/chat/connections/[userId]/route.ts`
- `app/api/chat/connections/route.ts`
- `app/api/chat/conversations/[conversationId]/files/route.ts`
- `app/api/chat/conversations/[conversationId]/members/route.ts`
- `app/api/chat/conversations/[conversationId]/messages/route.ts`
- `app/api/chat/conversations/[conversationId]/read/route.ts`
- `app/api/chat/conversations/[conversationId]/route.ts`
- `app/api/chat/conversations/[conversationId]/share/route.ts`
- `app/api/chat/conversations/route.ts`
- `app/api/chat/files/[fileId]/route.ts`
- `app/api/chat/files/route.ts`
- `app/api/chat/invitations/[invitationId]/route.ts`
- `app/api/chat/invitations/respond/route.ts`
- `app/api/chat/invitations/route.ts`
- `app/api/chat/messages/[messageId]/route.ts`
- `app/api/chat/reports/route.ts`
- `app/api/chat/rooms/route.ts`
- `app/api/chat/search/route.ts`
- `app/api/chat/settings/route.ts`

### `app/api/cli/` (7)

- `app/api/cli/import/route.ts`
- `app/api/cli/meetings/[meetingId]/export/route.ts`
- `app/api/cli/meetings/[meetingId]/notes/route.ts`
- `app/api/cli/meetings/[meetingId]/route.ts`
- `app/api/cli/meetings/[meetingId]/transcript/route.ts`
- `app/api/cli/meetings/route.ts`
- `app/api/cli/search/route.ts`

### `app/api/developer/` (6)

- `app/api/developer/grants/[grantId]/route.ts`
- `app/api/developer/history/route.ts`
- `app/api/developer/route.ts`
- `app/api/developer/test/route.ts`
- `app/api/developer/tokens/[tokenId]/route.ts`
- `app/api/developer/tokens/route.ts`

### `app/api/diary/` (5)

- `app/api/diary/ai/route.ts`
- `app/api/diary/notes/route.ts`
- `app/api/diary/reminders/[reminderId]/route.ts`
- `app/api/diary/reminders/route.ts`
- `app/api/diary/search/route.ts`

### `app/api/dictionary/` (10)

- `app/api/dictionary/categories/[categoryId]/route.ts`
- `app/api/dictionary/categories/[categoryId]/terms/route.ts`
- `app/api/dictionary/categories/route.ts`
- `app/api/dictionary/learned/[wordId]/route.ts`
- `app/api/dictionary/learned/route.ts`
- `app/api/dictionary/rules/[ruleId]/route.ts`
- `app/api/dictionary/rules/preview/route.ts`
- `app/api/dictionary/rules/route.ts`
- `app/api/dictionary/sample/route.ts`
- `app/api/dictionary/vocabulary/route.ts`

### `app/api/events/` (1)

- `app/api/events/route.ts`

### `app/api/exports/` (1)

- `app/api/exports/preferences/route.ts`

### `app/api/import/` (8)

- `app/api/import/[importId]/complete/route.ts`
- `app/api/import/[importId]/route.ts`
- `app/api/import/estimate/route.ts`
- `app/api/import/migrate/[batchId]/route.ts`
- `app/api/import/migrate/route.ts`
- `app/api/import/route.ts`
- `app/api/import/uploads/[uploadId]/chunks/[seq]/route.ts`
- `app/api/import/uploads/[uploadId]/route.ts`

### `app/api/integrations/` (6)

- `app/api/integrations/[provider]/route.ts`
- `app/api/integrations/export/route.ts`
- `app/api/integrations/notion/route.ts`
- `app/api/integrations/oauth/[provider]/callback/route.ts`
- `app/api/integrations/oauth/[provider]/start/route.ts`
- `app/api/integrations/route.ts`

### `app/api/invitations/` (2)

- `app/api/invitations/accept/route.ts`
- `app/api/invitations/acknowledge/route.ts`

### `app/api/jobs/` (2)

- `app/api/jobs/[jobId]/route.ts`
- `app/api/jobs/route.ts`

### `app/api/keys/` (1)

- `app/api/keys/route.ts`

### `app/api/lifecycle/` (3)

- `app/api/lifecycle/bulk/route.ts`
- `app/api/lifecycle/discarded/route.ts`
- `app/api/lifecycle/impact/route.ts`

### `app/api/links/` (3)

- `app/api/links/[linkId]/rotate/route.ts`
- `app/api/links/[linkId]/route.ts`
- `app/api/links/route.ts`

### `app/api/mcp/` (1)

- `app/api/mcp/route.ts`

### `app/api/me/` (2)

- `app/api/me/profile/route.ts`
- `app/api/me/route.ts`

### `app/api/media/` (7)

- `app/api/media/[assetId]/peaks/route.ts`
- `app/api/media/[assetId]/route.ts`
- `app/api/media/[assetId]/slice/route.ts`
- `app/api/media/meetings/[meetingId]/assess/route.ts`
- `app/api/media/meetings/[meetingId]/enhance/route.ts`
- `app/api/media/meetings/[meetingId]/route.ts`
- `app/api/media/meetings/[meetingId]/source/route.ts`

### `app/api/meetings/` (68)

- `app/api/meetings/[meetingId]/bookmarks/[anchorId]/route.ts`
- `app/api/meetings/[meetingId]/bookmarks/route.ts`
- `app/api/meetings/[meetingId]/copy/route.ts`
- `app/api/meetings/[meetingId]/delete/route.ts`
- `app/api/meetings/[meetingId]/discard/route.ts`
- `app/api/meetings/[meetingId]/export/preview/route.ts`
- `app/api/meetings/[meetingId]/export/route.ts`
- `app/api/meetings/[meetingId]/insights/estimate/route.ts`
- `app/api/meetings/[meetingId]/insights/infographic/route.ts`
- `app/api/meetings/[meetingId]/insights/route.ts`
- `app/api/meetings/[meetingId]/insights/scorecards/[artifactId]/gaps/route.ts`
- `app/api/meetings/[meetingId]/insights/scorecards/route.ts`
- `app/api/meetings/[meetingId]/mindnote/annotations/[noteId]/route.ts`
- `app/api/meetings/[meetingId]/mindnote/annotations/route.ts`
- `app/api/meetings/[meetingId]/mindnote/estimate/route.ts`
- `app/api/meetings/[meetingId]/mindnote/generate/route.ts`
- `app/api/meetings/[meetingId]/mindnote/pins/[pinId]/route.ts`
- `app/api/meetings/[meetingId]/mindnote/pins/route.ts`
- `app/api/meetings/[meetingId]/mindnote/publish/route.ts`
- `app/api/meetings/[meetingId]/mindnote/route.ts`
- `app/api/meetings/[meetingId]/mindnote/versions/[versionId]/restore/route.ts`
- `app/api/meetings/[meetingId]/mindnote/versions/[versionId]/route.ts`
- `app/api/meetings/[meetingId]/mindnote/versions/[versionId]/use/route.ts`
- `app/api/meetings/[meetingId]/notes/estimate/route.ts`
- `app/api/meetings/[meetingId]/notes/generate/route.ts`
- `app/api/meetings/[meetingId]/notes/merge/route.ts`
- `app/api/meetings/[meetingId]/notes/personal-summary/estimate/route.ts`
- `app/api/meetings/[meetingId]/notes/personal-summary/route.ts`
- `app/api/meetings/[meetingId]/notes/publish/route.ts`
- `app/api/meetings/[meetingId]/notes/route.ts`
- `app/api/meetings/[meetingId]/notes/template/route.ts`
- `app/api/meetings/[meetingId]/notes/titles/route.ts`
- `app/api/meetings/[meetingId]/notes/versions/[versionId]/restore/route.ts`
- `app/api/meetings/[meetingId]/notes/versions/[versionId]/route.ts`
- `app/api/meetings/[meetingId]/notes/versions/[versionId]/use/route.ts`
- `app/api/meetings/[meetingId]/photos/[anchorId]/image/route.ts`
- `app/api/meetings/[meetingId]/photos/[anchorId]/route.ts`
- `app/api/meetings/[meetingId]/photos/route.ts`
- `app/api/meetings/[meetingId]/redactions/audio/route.ts`
- `app/api/meetings/[meetingId]/redactions/impact/route.ts`
- `app/api/meetings/[meetingId]/redactions/peaks/route.ts`
- `app/api/meetings/[meetingId]/redactions/route.ts`
- `app/api/meetings/[meetingId]/redactions/source/route.ts`
- `app/api/meetings/[meetingId]/redactions/suggestions/route.ts`
- `app/api/meetings/[meetingId]/restore/route.ts`
- `app/api/meetings/[meetingId]/route.ts`
- `app/api/meetings/[meetingId]/speakers/[speakerId]/assign/route.ts`
- `app/api/meetings/[meetingId]/speakers/[speakerId]/route.ts`
- `app/api/meetings/[meetingId]/speakers/contacts/route.ts`
- `app/api/meetings/[meetingId]/speakers/diarization/audio/route.ts`
- `app/api/meetings/[meetingId]/speakers/diarization/route.ts`
- `app/api/meetings/[meetingId]/speakers/history/route.ts`
- `app/api/meetings/[meetingId]/speakers/lines/[segmentId]/route.ts`
- `app/api/meetings/[meetingId]/speakers/merge/route.ts`
- `app/api/meetings/[meetingId]/speakers/reminder/route.ts`
- `app/api/meetings/[meetingId]/speakers/route.ts`
- `app/api/meetings/[meetingId]/speakers/split/route.ts`
- `app/api/meetings/[meetingId]/speakers/suggestions/[claimId]/route.ts`
- `app/api/meetings/[meetingId]/speakers/suggestions/route.ts`
- `app/api/meetings/[meetingId]/transcripts/[versionId]/route.ts`
- `app/api/meetings/[meetingId]/transcripts/approve-partial/route.ts`
- `app/api/meetings/[meetingId]/transcripts/current/route.ts`
- `app/api/meetings/[meetingId]/transcripts/edit/route.ts`
- `app/api/meetings/[meetingId]/transcripts/estimate/route.ts`
- `app/api/meetings/[meetingId]/transcripts/retranscribe/route.ts`
- `app/api/meetings/[meetingId]/transcripts/route.ts`
- `app/api/meetings/[meetingId]/versions/route.ts`
- `app/api/meetings/route.ts`

### `app/api/mindnote/` (1)

- `app/api/mindnote/route.ts`

### `app/api/notes/` (1)

- `app/api/notes/jobs/[jobId]/approve/route.ts`

### `app/api/notifications/` (1)

- `app/api/notifications/route.ts`

### `app/api/oauth/` (5)

- `app/api/oauth/authorize/route.ts`
- `app/api/oauth/decision/route.ts`
- `app/api/oauth/register/route.ts`
- `app/api/oauth/revoke/route.ts`
- `app/api/oauth/token/route.ts`

### `app/api/passages/` (2)

- `app/api/passages/[passageId]/route.ts`
- `app/api/passages/route.ts`

### `app/api/plan/` (1)

- `app/api/plan/route.ts`

### `app/api/public/` (2)

- `app/api/public/[token]/route.ts`
- `app/api/public/[token]/unlock/route.ts`

### `app/api/push/` (1)

- `app/api/push/route.ts`

### `app/api/recordings/` (14)

- `app/api/recordings/[sessionId]/chunks/[channelId]/[seq]/route.ts`
- `app/api/recordings/[sessionId]/consent/route.ts`
- `app/api/recordings/[sessionId]/heartbeat/route.ts`
- `app/api/recordings/[sessionId]/join-code/route.ts`
- `app/api/recordings/[sessionId]/recover/route.ts`
- `app/api/recordings/[sessionId]/route.ts`
- `app/api/recordings/[sessionId]/segment/route.ts`
- `app/api/recordings/[sessionId]/state/route.ts`
- `app/api/recordings/[sessionId]/status/route.ts`
- `app/api/recordings/[sessionId]/thoughts/route.ts`
- `app/api/recordings/join/route.ts`
- `app/api/recordings/preferences/route.ts`
- `app/api/recordings/recovery/route.ts`
- `app/api/recordings/route.ts`

### `app/api/redactions/` (1)

- `app/api/redactions/[redactionId]/route.ts`

### `app/api/reports/` (7)

- `app/api/reports/[reportId]/estimate/route.ts`
- `app/api/reports/[reportId]/export/route.ts`
- `app/api/reports/[reportId]/route.ts`
- `app/api/reports/[reportId]/run/route.ts`
- `app/api/reports/[reportId]/versions/[versionId]/route.ts`
- `app/api/reports/preview/route.ts`
- `app/api/reports/route.ts`

### `app/api/search/` (5)

- `app/api/search/facets/route.ts`
- `app/api/search/index-status/route.ts`
- `app/api/search/route.ts`
- `app/api/search/thoughts/route.ts`
- `app/api/search/timeline/route.ts`

### `app/api/settings/` (1)

- `app/api/settings/route.ts`

### `app/api/shares/` (9)

- `app/api/shares/[meetingId]/after-meeting/route.ts`
- `app/api/shares/[meetingId]/draft/route.ts`
- `app/api/shares/[meetingId]/preview/route.ts`
- `app/api/shares/[meetingId]/route.ts`
- `app/api/shares/grants/[grantId]/resend/route.ts`
- `app/api/shares/grants/[grantId]/route.ts`
- `app/api/shares/revoke/route.ts`
- `app/api/shares/settings/route.ts`
- `app/api/shares/with-me/route.ts`

### `app/api/speakers/` (4)

- `app/api/speakers/contacts/[contactId]/route.ts`
- `app/api/speakers/contacts/route.ts`
- `app/api/speakers/profiles/[profileId]/route.ts`
- `app/api/speakers/profiles/route.ts`

### `app/api/templates/` (6)

- `app/api/templates/[templateId]/duplicate/route.ts`
- `app/api/templates/[templateId]/preview/route.ts`
- `app/api/templates/[templateId]/route.ts`
- `app/api/templates/[templateId]/versions/[versionId]/route.ts`
- `app/api/templates/default/route.ts`
- `app/api/templates/route.ts`

### `app/api/text/` (5)

- `app/api/text/meetings/[meetingId]/after-ai/route.ts`
- `app/api/text/meetings/[meetingId]/cleanup/route.ts`
- `app/api/text/meetings/[meetingId]/reprocess/route.ts`
- `app/api/text/meetings/[meetingId]/route.ts`
- `app/api/text/meetings/[meetingId]/runs/[runId]/route.ts`

### `app/api/theme/` (1)

- `app/api/theme/route.ts`

### `app/api/thoughts/` (3)

- `app/api/thoughts/[noteId]/convert/route.ts`
- `app/api/thoughts/[noteId]/route.ts`
- `app/api/thoughts/route.ts`

### `app/api/time/` (1)

- `app/api/time/route.ts`

### `app/api/transcription/` (3)

- `app/api/transcription/engines/route.ts`
- `app/api/transcription/live/settle/route.ts`
- `app/api/transcription/live/token/route.ts`

### `app/api/uploads/` (2)

- `app/api/uploads/[uploadId]/route.ts`
- `app/api/uploads/route.ts`

### `app/api/usage/` (1)

- `app/api/usage/route.ts`

### `app/api/viewer/` (5)

- `app/api/viewer/[shareId]/audio/route.ts`
- `app/api/viewer/[shareId]/download/route.ts`
- `app/api/viewer/[shareId]/notes/[noteId]/route.ts`
- `app/api/viewer/[shareId]/notes/route.ts`
- `app/api/viewer/[shareId]/route.ts`

### `app/api/webhooks/` (1)

- `app/api/webhooks/bot/[vendor]/route.ts`

### `app/dev/outbox/` (1)

- `app/dev/outbox/page.tsx`

### `app/` (4)

- `app/globals.css`
- `app/layout.tsx`
- `app/manifest.ts`
- `app/page.tsx`

### `app/open/` (1)

- `app/open/route.ts`

## `components/` (180 files)


### `components/actions/` (8)

- `components/actions/ActionCard.tsx`
- `components/actions/ActionCenter.tsx`
- `components/actions/ActionDetail.tsx`
- `components/actions/BriefingCard.tsx`
- `components/actions/DraftPanel.tsx`
- `components/actions/NewActionDialog.tsx`
- `components/actions/ReassignPanel.tsx`
- `components/actions/model.ts`

### `components/app/` (5)

- `components/app/AppShell.tsx`
- `components/app/NotificationsPanel.tsx`
- `components/app/Providers.tsx`
- `components/app/SettingControls.tsx`
- `components/app/useSettings.ts`

### `components/audio/` (7)

- `components/audio/AudioPlayer.tsx`
- `components/audio/ChannelList.tsx`
- `components/audio/EnhancementStudio.tsx`
- `components/audio/HealthCard.tsx`
- `components/audio/QualityReport.tsx`
- `components/audio/Waveform.tsx`
- `components/audio/types.ts`

### `components/booking/` (7)

- `components/booking/AnchorButton.tsx`
- `components/booking/BookingFlow.tsx`
- `components/booking/ManageBooking.tsx`
- `components/booking/PublicFrame.tsx`
- `components/booking/SchedulerOwner.tsx`
- `components/booking/SlotPicker.tsx`
- `components/booking/useNow.ts`

### `components/bots/` (5)

- `components/bots/BotCenter.tsx`
- `components/bots/BotConflictPrompt.tsx`
- `components/bots/BotPreferences.tsx`
- `components/bots/SendBotDialog.tsx`
- `components/bots/useBots.ts`

### `components/calendar/` (3)

- `components/calendar/CalendarBanner.tsx`
- `components/calendar/IntegrationsSettings.tsx`
- `components/calendar/UpcomingList.tsx`

### `components/chat/` (9)

- `components/chat/ChatShell.tsx`
- `components/chat/Composer.tsx`
- `components/chat/ConversationList.tsx`
- `components/chat/ConversationView.tsx`
- `components/chat/bits.tsx`
- `components/chat/chat-api.ts`
- `components/chat/context.ts`
- `components/chat/dialogs.tsx`
- `components/chat/panes.tsx`

### `components/diary/` (7)

- `components/diary/DiaryView.tsx`
- `components/diary/DictationButton.tsx`
- `components/diary/MeetingThoughts.tsx`
- `components/diary/ThoughtCard.tsx`
- `components/diary/ThoughtComposer.tsx`
- `components/diary/dialogs.tsx`
- `components/diary/diary-api.ts`

### `components/export/` (5)

- `components/export/ExportStudio.tsx`
- `components/export/SendToApps.tsx`
- `components/export/clipboard.ts`
- `components/export/download.ts`
- `components/export/useCopyShortcut.ts`

### `components/lifecycle/` (6)

- `components/lifecycle/ArchivePanel.tsx`
- `components/lifecycle/CloseAccountFlow.tsx`
- `components/lifecycle/ClosureGraceBanner.tsx`
- `components/lifecycle/InventoryList.tsx`
- `components/lifecycle/RecentlyDiscardedList.tsx`
- `components/lifecycle/TrainingOptIn.tsx`

### `components/mindnote/` (18)

- `components/mindnote/EvidenceExplorer.tsx`
- `components/mindnote/EvolutionView.tsx`
- `components/mindnote/ExportMenu.tsx`
- `components/mindnote/GeneratePanel.tsx`
- `components/mindnote/MindMapCanvas.tsx`
- `components/mindnote/MindNodeCard.tsx`
- `components/mindnote/MindNoteView.tsx`
- `components/mindnote/NodePanel.tsx`
- `components/mindnote/PinsView.tsx`
- `components/mindnote/PresentationMode.tsx`
- `components/mindnote/TimelineView.tsx`
- `components/mindnote/VersionsMenu.tsx`
- `components/mindnote/download.ts`
- `components/mindnote/exporters.ts`
- `components/mindnote/layout.ts`
- `components/mindnote/theme.ts`
- `components/mindnote/types.ts`
- `components/mindnote/useMindNote.ts`

### `components/notes/` (25)

- `components/notes/AiStatus.tsx`
- `components/notes/EvidenceChip.tsx`
- `components/notes/NotesMarkdown.tsx`
- `components/notes/SafeLink.tsx`
- `components/notes/markdown.ts`
- `components/notes/summary/ConfirmGenerateDialog.tsx`
- `components/notes/summary/EditNotes.tsx`
- `components/notes/summary/GenerateControls.tsx`
- `components/notes/summary/NotesDocument.tsx`
- `components/notes/summary/PersonalSummaryPanel.tsx`
- `components/notes/summary/SummaryView.tsx`
- `components/notes/summary/TitleSuggestions.tsx`
- `components/notes/summary/VersionsDialog.tsx`
- `components/notes/summary/labels.ts`
- `components/notes/template-config.ts`
- `components/notes/templates/ChecklistEditor.tsx`
- `components/notes/templates/ConfigForms.tsx`
- `components/notes/templates/SectionsEditor.tsx`
- `components/notes/templates/TemplateEditor.tsx`
- `components/notes/templates/TemplatePreview.tsx`
- `components/notes/templates/TemplatesLibrary.tsx`
- `components/notes/templates/VersionHistory.tsx`
- `components/notes/templates/form.ts`
- `components/notes/tokens.ts`
- `components/notes/types.ts`

### `components/recording/` (11)

- `components/recording/JoinAsMicrophone.tsx`
- `components/recording/LevelMeter.tsx`
- `components/recording/PhoneMicDialog.tsx`
- `components/recording/PhotoMoments.tsx`
- `components/recording/ProcessingCenter.tsx`
- `components/recording/RecordStart.tsx`
- `components/recording/RecorderWorkspace.tsx`
- `components/recording/RecoveryNotice.tsx`
- `components/recording/ThoughtsPanel.tsx`
- `components/recording/dialogs.tsx`
- `components/recording/shared.tsx`

### `components/redaction/` (2)

- `components/redaction/AudioRangeEditor.tsx`
- `components/redaction/RedactionStudio.tsx`

### `components/reports/` (10)

- `components/reports/InfographicPanel.tsx`
- `components/reports/InsightsView.tsx`
- `components/reports/ReportBuilder.tsx`
- `components/reports/ReportView.tsx`
- `components/reports/ReportsList.tsx`
- `components/reports/ScorecardCard.tsx`
- `components/reports/ScorecardRunner.tsx`
- `components/reports/infographic-svg.ts`
- `components/reports/schedule.ts`
- `components/reports/types.ts`

### `components/search/` (9)

- `components/search/HitRow.tsx`
- `components/search/InMeetingSearch.tsx`
- `components/search/MatchToggle.tsx`
- `components/search/SavedPassages.tsx`
- `components/search/SearchView.tsx`
- `components/search/Snippet.tsx`
- `components/search/ThoughtsResults.tsx`
- `components/search/TopicTimeline.tsx`
- `components/search/model.ts`

### `components/share/` (13)

- `components/share/AcceptInvite.tsx`
- `components/share/AccessList.tsx`
- `components/share/AfterMeetingPrompt.tsx`
- `components/share/ExpiryPicker.tsx`
- `components/share/PartPicker.tsx`
- `components/share/PublicLinkCard.tsx`
- `components/share/PublicUnlockForm.tsx`
- `components/share/SharePanel.tsx`
- `components/share/ShareSheet.tsx`
- `components/share/SharedWithMe.tsx`
- `components/share/SharingSettings.tsx`
- `components/share/parse.ts`
- `components/share/parts.ts`

### `components/speakers/` (12)

- `components/speakers/AssignSpeakerMenu.tsx`
- `components/speakers/ContactsManager.tsx`
- `components/speakers/IdentityWarning.tsx`
- `components/speakers/LocalDiarizationPanel.tsx`
- `components/speakers/RecognitionSection.tsx`
- `components/speakers/SituationCard.tsx`
- `components/speakers/SpeakerLinesDialog.tsx`
- `components/speakers/SpeakersView.tsx`
- `components/speakers/SuggestionsReview.tsx`
- `components/speakers/diarize-core.ts`
- `components/speakers/speaker-ui.ts`
- `components/speakers/useLocalDiarization.ts`

### `components/text/` (7)

- `components/text/CategoriesPanel.tsx`
- `components/text/CleanupDefaults.tsx`
- `components/text/DictionaryView.tsx`
- `components/text/LearnedWordsPanel.tsx`
- `components/text/MeetingTextPanel.tsx`
- `components/text/RulesEditor.tsx`
- `components/text/VocabularyIndicator.tsx`

### `components/transcript/` (8)

- `components/transcript/CompareView.tsx`
- `components/transcript/DeviceTranscribeCard.tsx`
- `components/transcript/RetranscribeDialog.tsx`
- `components/transcript/SegmentList.tsx`
- `components/transcript/TranscriptWorkspace.tsx`
- `components/transcript/VersionPicker.tsx`
- `components/transcript/speakerColors.ts`
- `components/transcript/types.ts`

### `components/ui/` (1)

- `components/ui/index.tsx`

### `components/viewer/` (2)

- `components/viewer/RecipientNotes.tsx`
- `components/viewer/ViewerContent.tsx`

## `client/` (29 files)


### `client/audio/` (9)

- `client/audio/clock.ts`
- `client/audio/devices.ts`
- `client/audio/engine.ts`
- `client/audio/feedback.ts`
- `client/audio/hooks.ts`
- `client/audio/ocr.ts`
- `client/audio/policy.ts`
- `client/audio/recorder.ts`
- `client/audio/worklet.ts`

### `client/chat/` (3)

- `client/chat/send-queue.ts`
- `client/chat/storage.ts`
- `client/chat/use-send-queue.ts`

### `client/` (1)

- `client/live.tsx`

### `client/media/` (2)

- `client/media/probe.ts`
- `client/media/upload.ts`

### `client/offline/` (5)

- `client/offline/actions.ts`
- `client/offline/db.ts`
- `client/offline/network.ts`
- `client/offline/recovery.ts`
- `client/offline/uploader.ts`

### `client/transcription/` (7)

- `client/transcription/device-transcribe.ts`
- `client/transcription/dictate.ts`
- `client/transcription/engines.ts`
- `client/transcription/live.ts`
- `client/transcription/pcm.ts`
- `client/transcription/prewarm.ts`
- `client/transcription/whisper-client.ts`

### `client/workers/` (2)

- `client/workers/diarize.worker.ts`
- `client/workers/whisper.worker.ts`

## `lib/` (12 files)


### `lib/` (7)

- `lib/api.ts`
- `lib/brand.ts`
- `lib/cn.ts`
- `lib/contracts.ts`
- `lib/format.ts`
- `lib/nav.ts`
- `lib/states.ts`

### `lib/text/` (5)

- `lib/text/cleanup-rules.ts`
- `lib/text/facts.ts`
- `lib/text/paragraphs.ts`
- `lib/text/replace-engine.ts`
- `lib/text/smart-spacing.ts`

## `server/` (252 files)


### `server/` (3)

- `server/boot.ts`
- `server/seed.ts`
- `server/seeders.ts`

### `server/config/` (3)

- `server/config/env.ts`
- `server/config/flags.ts`
- `server/config/plans.ts`

### `server/db/` (2)

- `server/db/index.ts`
- `server/db/migrate.ts`

### `server/db/migrations/` (12)

- `server/db/migrations/0001_core.sql`
- `server/db/migrations/0002_core_speaker_keys.sql`
- `server/db/migrations/0020_notify.sql`
- `server/db/migrations/0400_capture.sql`
- `server/db/migrations/0500_media_transcription.sql`
- `server/db/migrations/0600_speakers_text.sql`
- `server/db/migrations/0700_ai.sql`
- `server/db/migrations/0800_knowledge_actions_mcp.sql`
- `server/db/migrations/0900_sharing.sql`
- `server/db/migrations/1000_lifecycle_redaction.sql`
- `server/db/migrations/1100_calendar_bot_booking.sql`
- `server/db/migrations/1200_diary_chat.sql`

### `server/jobs/` (3)

- `server/jobs/handlers.ts`
- `server/jobs/registry.ts`
- `server/jobs/types.ts`

### `server/lib/` (7)

- `server/lib/crypto.ts`
- `server/lib/events.ts`
- `server/lib/http.ts`
- `server/lib/ids.ts`
- `server/lib/log.ts`
- `server/lib/page-auth.ts`
- `server/lib/rate-limit.ts`

### `server/services/cs01-identity/` (6)

- `server/services/cs01-identity/auth.ts`
- `server/services/cs01-identity/email-verification.ts`
- `server/services/cs01-identity/key-test.ts`
- `server/services/cs01-identity/metering.ts`
- `server/services/cs01-identity/settings.ts`
- `server/services/cs01-identity/vault.ts`

### `server/services/cs02-core/` (7)

- `server/services/cs02-core/anchors.ts`
- `server/services/cs02-core/lineage.ts`
- `server/services/cs02-core/meetings.ts`
- `server/services/cs02-core/segments.ts`
- `server/services/cs02-core/speakers.ts`
- `server/services/cs02-core/state-registry.ts`
- `server/services/cs02-core/versioning.ts`

### `server/services/cs03-storage/` (1)

- `server/services/cs03-storage/media-store.ts`

### `server/services/cs04-capture/` (14)

- `server/services/cs04-capture/bookmarks.ts`
- `server/services/cs04-capture/chunks.ts`
- `server/services/cs04-capture/client-ops.ts`
- `server/services/cs04-capture/config.ts`
- `server/services/cs04-capture/finalize.ts`
- `server/services/cs04-capture/http-body.ts`
- `server/services/cs04-capture/jobs.ts`
- `server/services/cs04-capture/join-codes.ts`
- `server/services/cs04-capture/machine-path.ts`
- `server/services/cs04-capture/photos.ts`
- `server/services/cs04-capture/prefs.ts`
- `server/services/cs04-capture/sessions.ts`
- `server/services/cs04-capture/thoughts.ts`
- `server/services/cs04-capture/wav.ts`

### `server/services/cs05-processing/` (6)

- `server/services/cs05-processing/diagnostics.ts`
- `server/services/cs05-processing/pipeline.ts`
- `server/services/cs05-processing/queue.ts`
- `server/services/cs05-processing/recovery.ts`
- `server/services/cs05-processing/uploads.ts`
- `server/services/cs05-processing/worker.ts`

### `server/services/cs06-media/` (13)

- `server/services/cs06-media/assets.ts`
- `server/services/cs06-media/config.ts`
- `server/services/cs06-media/enhance.ts`
- `server/services/cs06-media/ffmpeg.ts`
- `server/services/cs06-media/imports.ts`
- `server/services/cs06-media/jobs.ts`
- `server/services/cs06-media/migration/parsers.ts`
- `server/services/cs06-media/migration/studio.ts`
- `server/services/cs06-media/sections.ts`
- `server/services/cs06-media/stream.ts`
- `server/services/cs06-media/summary.ts`
- `server/services/cs06-media/uploads.ts`
- `server/services/cs06-media/wav.ts`

### `server/services/cs07-transcription/` (14)

- `server/services/cs07-transcription/adapters/assemblyai.ts`
- `server/services/cs07-transcription/adapters/deepgram.ts`
- `server/services/cs07-transcription/adapters/google-chirp.ts`
- `server/services/cs07-transcription/adapters/index.ts`
- `server/services/cs07-transcription/adapters/openai.ts`
- `server/services/cs07-transcription/adapters/types.ts`
- `server/services/cs07-transcription/catalogue.ts`
- `server/services/cs07-transcription/editor.ts`
- `server/services/cs07-transcription/estimate.ts`
- `server/services/cs07-transcription/jobs.ts`
- `server/services/cs07-transcription/live.ts`
- `server/services/cs07-transcription/merge.ts`
- `server/services/cs07-transcription/run.ts`
- `server/services/cs07-transcription/store.ts`

### `server/services/cs08-speakers/` (12)

- `server/services/cs08-speakers/audit.ts`
- `server/services/cs08-speakers/clues.ts`
- `server/services/cs08-speakers/contacts.ts`
- `server/services/cs08-speakers/diarization.ts`
- `server/services/cs08-speakers/identity.ts`
- `server/services/cs08-speakers/jobs.ts`
- `server/services/cs08-speakers/merge-split.ts`
- `server/services/cs08-speakers/overview.ts`
- `server/services/cs08-speakers/recognition.ts`
- `server/services/cs08-speakers/rename.ts`
- `server/services/cs08-speakers/situations.ts`
- `server/services/cs08-speakers/warnings.ts`

### `server/services/cs09-text/` (9)

- `server/services/cs09-text/categories-data.ts`
- `server/services/cs09-text/cleanup.ts`
- `server/services/cs09-text/derive.ts`
- `server/services/cs09-text/jobs.ts`
- `server/services/cs09-text/processing.ts`
- `server/services/cs09-text/regex-sandbox.ts`
- `server/services/cs09-text/replacements.ts`
- `server/services/cs09-text/rules.ts`
- `server/services/cs09-text/vocabulary.ts`

### `server/services/cs10-ai/` (16)

- `server/services/cs10-ai/builtins.ts`
- `server/services/cs10-ai/config.ts`
- `server/services/cs10-ai/drafting.ts`
- `server/services/cs10-ai/errors.ts`
- `server/services/cs10-ai/estimate.ts`
- `server/services/cs10-ai/gateway.ts`
- `server/services/cs10-ai/guard.ts`
- `server/services/cs10-ai/insights.ts`
- `server/services/cs10-ai/jobs.ts`
- `server/services/cs10-ai/library.ts`
- `server/services/cs10-ai/mindnote.ts`
- `server/services/cs10-ai/notes.ts`
- `server/services/cs10-ai/personal-summary.ts`
- `server/services/cs10-ai/reports.ts`
- `server/services/cs10-ai/runs.ts`
- `server/services/cs10-ai/transcript-input.ts`

### `server/services/cs11-knowledge/` (18)

- `server/services/cs11-knowledge/cli-auth.ts`
- `server/services/cs11-knowledge/developer.ts`
- `server/services/cs11-knowledge/index-writer.ts`
- `server/services/cs11-knowledge/indexer.ts`
- `server/services/cs11-knowledge/jobs.ts`
- `server/services/cs11-knowledge/mcp/access-log.ts`
- `server/services/cs11-knowledge/mcp/cimd.ts`
- `server/services/cs11-knowledge/mcp/credentials.ts`
- `server/services/cs11-knowledge/mcp/data.ts`
- `server/services/cs11-knowledge/mcp/handler.ts`
- `server/services/cs11-knowledge/mcp/http.ts`
- `server/services/cs11-knowledge/mcp/oauth.ts`
- `server/services/cs11-knowledge/mcp/scopes.ts`
- `server/services/cs11-knowledge/mcp/server.ts`
- `server/services/cs11-knowledge/params.ts`
- `server/services/cs11-knowledge/passages.ts`
- `server/services/cs11-knowledge/query.ts`
- `server/services/cs11-knowledge/search.ts`

### `server/services/cs12-actions/` (7)

- `server/services/cs12-actions/actions.ts`
- `server/services/cs12-actions/briefing.ts`
- `server/services/cs12-actions/drafts.ts`
- `server/services/cs12-actions/evidence.ts`
- `server/services/cs12-actions/jobs.ts`
- `server/services/cs12-actions/notes.ts`
- `server/services/cs12-actions/reassign.ts`

### `server/services/cs13-booking/` (7)

- `server/services/cs13-booking/ip.ts`
- `server/services/cs13-booking/schemas.ts`
- `server/services/cs13-booking/service.ts`
- `server/services/cs13-booking/slots.ts`
- `server/services/cs13-booking/tz.ts`
- `server/services/cs13-booking/video.ts`
- `server/services/cs13-booking/views.ts`

### `server/services/cs13-bot/` (9)

- `server/services/cs13-bot/alerts.ts`
- `server/services/cs13-bot/briefing.ts`
- `server/services/cs13-bot/credits.ts`
- `server/services/cs13-bot/leaving.ts`
- `server/services/cs13-bot/planner.ts`
- `server/services/cs13-bot/policy.ts`
- `server/services/cs13-bot/recall.ts`
- `server/services/cs13-bot/service.ts`
- `server/services/cs13-bot/vendor.ts`

### `server/services/cs13-calendar/` (9)

- `server/services/cs13-calendar/connections.ts`
- `server/services/cs13-calendar/events.ts`
- `server/services/cs13-calendar/invite-notice.ts`
- `server/services/cs13-calendar/jobs.ts`
- `server/services/cs13-calendar/links.ts`
- `server/services/cs13-calendar/now.ts`
- `server/services/cs13-calendar/providers.ts`
- `server/services/cs13-calendar/sync.ts`
- `server/services/cs13-calendar/view.ts`

### `server/services/cs14-consent-privacy/` (10)

- `server/services/cs14-consent-privacy/consent-gate.ts`
- `server/services/cs14-consent-privacy/providers.ts`
- `server/services/cs14-consent-privacy/redaction/audio.ts`
- `server/services/cs14-consent-privacy/redaction/detect.ts`
- `server/services/cs14-consent-privacy/redaction/jobs.ts`
- `server/services/cs14-consent-privacy/redaction/scrub.ts`
- `server/services/cs14-consent-privacy/redaction/service.ts`
- `server/services/cs14-consent-privacy/redaction/studio.ts`
- `server/services/cs14-consent-privacy/redaction/suggest.ts`
- `server/services/cs14-consent-privacy/training.ts`

### `server/services/cs15-access/` (15)

- `server/services/cs15-access/after-meeting.ts`
- `server/services/cs15-access/config.ts`
- `server/services/cs15-access/content.ts`
- `server/services/cs15-access/drafts.ts`
- `server/services/cs15-access/emails.ts`
- `server/services/cs15-access/grants.ts`
- `server/services/cs15-access/links.ts`
- `server/services/cs15-access/overview.ts`
- `server/services/cs15-access/passwords.ts`
- `server/services/cs15-access/policy.ts`
- `server/services/cs15-access/recipient-notes.ts`
- `server/services/cs15-access/repo.ts`
- `server/services/cs15-access/request.ts`
- `server/services/cs15-access/types.ts`
- `server/services/cs15-access/viewer.ts`

### `server/services/cs16-lifecycle/` (24)

- `server/services/cs16-lifecycle/archive.ts`
- `server/services/cs16-lifecycle/audit.ts`
- `server/services/cs16-lifecycle/closure.ts`
- `server/services/cs16-lifecycle/content.ts`
- `server/services/cs16-lifecycle/copy.ts`
- `server/services/cs16-lifecycle/defensive.ts`
- `server/services/cs16-lifecycle/deletion.ts`
- `server/services/cs16-lifecycle/export-service.ts`
- `server/services/cs16-lifecycle/ffmpeg.ts`
- `server/services/cs16-lifecycle/formats/audio.ts`
- `server/services/cs16-lifecycle/formats/blocks.ts`
- `server/services/cs16-lifecycle/formats/docx.ts`
- `server/services/cs16-lifecycle/formats/html.ts`
- `server/services/cs16-lifecycle/formats/markdown.ts`
- `server/services/cs16-lifecycle/formats/pdf.ts`
- `server/services/cs16-lifecycle/formats/transcript.ts`
- `server/services/cs16-lifecycle/formats/xlsx.ts`
- `server/services/cs16-lifecycle/http-files.ts`
- `server/services/cs16-lifecycle/inventory.ts`
- `server/services/cs16-lifecycle/jobs.ts`
- `server/services/cs16-lifecycle/render.ts`
- `server/services/cs16-lifecycle/search-sync.ts`
- `server/services/cs16-lifecycle/seed.ts`
- `server/services/cs16-lifecycle/zip.ts`

### `server/services/cs17-personal/` (5)

- `server/services/cs17-personal/ai.ts`
- `server/services/cs17-personal/convert.ts`
- `server/services/cs17-personal/jobs.ts`
- `server/services/cs17-personal/notes.ts`
- `server/services/cs17-personal/reminders.ts`

### `server/services/cs18-chat/` (12)

- `server/services/cs18-chat/activity.ts`
- `server/services/cs18-chat/connections.ts`
- `server/services/cs18-chat/conversations.ts`
- `server/services/cs18-chat/dto.ts`
- `server/services/cs18-chat/files.ts`
- `server/services/cs18-chat/jobs.ts`
- `server/services/cs18-chat/links.ts`
- `server/services/cs18-chat/messages.ts`
- `server/services/cs18-chat/people.ts`
- `server/services/cs18-chat/retention.ts`
- `server/services/cs18-chat/share.ts`
- `server/services/cs18-chat/store.ts`

### `server/services/cs19-integrations/` (3)

- `server/services/cs19-integrations/cli.ts`
- `server/services/cs19-integrations/deeplinks.ts`
- `server/services/cs19-integrations/exports.ts`

### `server/services/cs20-notify/` (5)

- `server/services/cs20-notify/jobs.ts`
- `server/services/cs20-notify/notifications.ts`
- `server/services/cs20-notify/outbox.ts`
- `server/services/cs20-notify/push.ts`
- `server/services/cs20-notify/scheduler.ts`

## `tests/` (68 files)


### `tests/e2e/` (4)

- `tests/e2e/mobile.spec.ts`
- `tests/e2e/record-flow.spec.ts`
- `tests/e2e/routes.spec.ts`
- `tests/e2e/smoke.spec.ts`

### `tests/helpers/` (3)

- `tests/helpers/factories.ts`
- `tests/helpers/server-only-stub.ts`
- `tests/helpers/setup.ts`

### `tests/privacy/` (4)

- `tests/privacy/contacts-privacy.test.ts`
- `tests/privacy/diary-privacy.test.ts`
- `tests/privacy/export-privacy.test.ts`
- `tests/privacy/sharing-privacy.test.ts`

### `tests/rg01/` (3)

- `tests/rg01/corpus.ts`
- `tests/rg01/guard.test.ts`
- `tests/rg01/pipeline.test.ts`

### `tests/unit/` (54)

- `tests/unit/actions-center.test.ts`
- `tests/unit/ai-helpers.ts`
- `tests/unit/ai-infographic-svg.test.ts`
- `tests/unit/ai-insights-reports.test.ts`
- `tests/unit/ai-library.test.ts`
- `tests/unit/ai-mindnote-export.test.ts`
- `tests/unit/ai-mindnote.test.ts`
- `tests/unit/ai-notes.test.ts`
- `tests/unit/booking-flow.test.ts`
- `tests/unit/booking-slots.test.ts`
- `tests/unit/bot-alerts.test.ts`
- `tests/unit/bot-briefing.test.ts`
- `tests/unit/bot-lifecycle.test.ts`
- `tests/unit/bot-policy.test.ts`
- `tests/unit/calendar-links.test.ts`
- `tests/unit/calendar-sync.test.ts`
- `tests/unit/capture-anchors.test.ts`
- `tests/unit/capture-finalize.test.ts`
- `tests/unit/capture-policy.test.ts`
- `tests/unit/capture-sessions.test.ts`
- `tests/unit/chat-conversations.test.ts`
- `tests/unit/chat-files-share.test.ts`
- `tests/unit/chat-invitations.test.ts`
- `tests/unit/chat-messages.test.ts`
- `tests/unit/chat-no-nanobots.test.ts`
- `tests/unit/cli-api.test.ts`
- `tests/unit/cross-cutting.test.ts`
- `tests/unit/diary-ai.test.ts`
- `tests/unit/diary-thoughts.test.ts`
- `tests/unit/export-formats.test.ts`
- `tests/unit/foundation.test.ts`
- `tests/unit/knowledge-search.test.ts`
- `tests/unit/lifecycle-archive.test.ts`
- `tests/unit/lifecycle-deletion.test.ts`
- `tests/unit/lifecycle-fixture.ts`
- `tests/unit/mcp-server.test.ts`
- `tests/unit/media-enhance.test.ts`
- `tests/unit/media-helpers.ts`
- `tests/unit/media-import.test.ts`
- `tests/unit/media-migration.test.ts`
- `tests/unit/protected-content.test.ts`
- `tests/unit/redaction-apply.test.ts`
- `tests/unit/sharing-fixtures.ts`
- `tests/unit/sharing-parse.test.ts`
- `tests/unit/sharing-policy.test.ts`
- `tests/unit/speakers-diarize.test.ts`
- `tests/unit/speakers-identity.test.ts`
- `tests/unit/text-pipeline.test.ts`
- `tests/unit/text-replacements.test.ts`
- `tests/unit/transcription-adapters.test.ts`
- `tests/unit/transcription-job.test.ts`
- `tests/unit/transcription-live.test.ts`
- `tests/unit/transcription-merge.test.ts`
- `tests/unit/transcription-store.test.ts`

## `docs/` (23 files)


### `docs/` (5)

- `docs/CONVENTIONS.md`
- `docs/FILE_INDEX.md`
- `docs/OPEN_QUESTIONS.md`
- `docs/native-only.json`
- `docs/traceability.md`

### `docs/open-questions/` (9)

- `docs/open-questions/ai.md`
- `docs/open-questions/calendar-bot.md`
- `docs/open-questions/capture.md`
- `docs/open-questions/diary-chat.md`
- `docs/open-questions/knowledge-actions.md`
- `docs/open-questions/lifecycle.md`
- `docs/open-questions/sharing.md`
- `docs/open-questions/speakers-text.md`
- `docs/open-questions/transcription.md`

### `docs/traceability/` (9)

- `docs/traceability/ai.md`
- `docs/traceability/calendar-bot.md`
- `docs/traceability/capture.md`
- `docs/traceability/diary-chat.md`
- `docs/traceability/knowledge-actions.md`
- `docs/traceability/lifecycle.md`
- `docs/traceability/sharing.md`
- `docs/traceability/speakers-text.md`
- `docs/traceability/transcription.md`

## `scripts/` (3 files)

- `scripts/copy-ort-wasm.mjs`
- `scripts/open-questions.mjs`
- `scripts/trace-report.mjs`

## `cli/` (2 files)

- `cli/nudge.mjs`
- `cli/package.json`

## `public/` (2 files)

- `public/icon.svg`
- `public/sw.js`
