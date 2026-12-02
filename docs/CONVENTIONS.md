# Nudge Notes — engineering conventions

Source of truth: `MASTER_PRODUCT_DECISIONS v-4.0.md` (CKPT-008), stored at
`C:\Users\sverma294\OneDrive - PwC\Downloads\Nudge AI Notes UI\AI Meeting Notes app_files\`.
Build **R1 only**. Later, Excluded and AI-recommendation items are never built; at most they get data-model hooks.
**NanoBots are dropped by product-owner decision.** The rest of UF-02 Team Chat is kept.
For open questions (OQ-xx), use a configurable placeholder and list it in `docs/OPEN_QUESTIONS.md`. Never invent the answer.

## Stack
- **Framework:** Next.js 16.4.6 App Router (read `node_modules/next/dist/docs/` before using an API).
  - `params`, `searchParams` and `cookies()` are async.
  - `cacheComponents` is off.
- **UI:** React 19.3, Tailwind v4 (tokens in `app/globals.css`), lucide-react, zod 4, TanStack Query.
- **Database:** `node:sqlite` through `server/db` (`db().get/all/run/tx`). Migrations are numbered SQL files in `server/db/migrations`.
  - Add a NEW file for your module, e.g. `0400_capture.sql`. Never edit an applied migration.
  - Ids are TEXT and come from `newId()`. Timestamps are epoch ms. JSON goes in `*_json` columns.
- **Server code:** lives in `server/` and starts with `import 'server-only'`. Each canonical service has one folder: `server/services/csNN-name/`.

## Cross-cutting rules (enforced by structure; do not bypass)
| Rule | How |
|---|---|
| Every chargeable AI/STT call is metered (X-15) | `authorize()` → `MeteringTicket` → provider call → `settle()` (`cs01-identity/metering.ts`). For Claude, use `cs10-ai/gateway.ts#generateStructured` only. |
| Every capture passes the consent gate (X-16, APP07-F016) | `cs14-consent-privacy/consent-gate.ts#grantRecordingConsent` before audio capture; store `consent_record_id`. |
| Every share passes the access policy (X-11) | `cs15-access/*`. Recipients see **published** versions only. |
| Every derived artifact records lineage (X-13) | `createVersion({ sources })`, `registerAsset({ parentAssetId })`, `link()`. |
| Statuses come from the registry (X-05) | `lib/states.ts` machines + `recordTransition()`. Show `StatusBadge`. |
| One versioning service (X-09) | `cs02-core/versioning.ts`. Versions are immutable; pass `expectedCurrentVersionId` to avoid silent overwrites. |
| One anchor entity (X-06) | `cs02-core/anchors.ts` for bookmark / saved_passage / pin / photo_moment / gap. |
| One personal-notes store (X-07) | table `personal_notes`, kinds `my_thought`, `personal_summary`, `recipient_note`, `action_note`, `mindnote_annotation`, `pin_note`. |
| Privacy-safe logs | `server/lib/log.ts` only. Never log content, names, emails or keys. Use `log.errorOf(event, err, {ids})`. |
| Prompt-injection (RG-01) | Meeting and external content is untrusted. The model has no acting tools. Nothing in content can trigger email, share, delete or upload. |
| Biometric (RG-02) | Gated by `flagEnabled('biometric_recognition')`, which is OFF. |
| Honest degradation | If a key, OAuth client or vendor is missing, show "not configured" with a hint. Never fake output. |

## Shared building blocks (already implemented)
- **Auth:** `cs01-identity/auth.ts` (`currentUser`, `SessionUser`) and `server/lib/page-auth.ts#requireUser` for pages.
- **API wrappers:** `server/lib/http.ts`.
  - `authed({ body: zodSchema }, async ({ req, params, user, body }) => …)` for signed-in routes; `publicRoute(...)` for open ones.
  - Errors: `notFound()`, `forbidden()`, `badRequest()`, `conflict()`, `new ApiError(status, code, msg)`.
  - Route params type: `authed<Body, { meetingId: string }>(...)`.
- **Meetings:** `cs02-core/meetings.ts` (`createMeeting`, `getOwnedMeeting`, `updateMeeting`, `listMeetings`). Segments: `cs02-core/segments.ts`. Speakers: `cs02-core/speakers.ts` (`ensureSpeaker`, `speakerMap(meetingId, 'owner'|'recipient')`).
- **Media:** `cs03-storage/media-store.ts` (`assetDir`, `registerAsset`, `absolutePath`, `tmpDir`). ffmpeg binary: `require('ffmpeg-static')` (6.1.1, has `arnndn`, `loudnorm`, `silencedetect`).
- **Jobs:**
  - Queue API: `cs05-processing/queue.ts#enqueue`.
  - Register handlers in your service's `jobs.ts` with `registerJobHandler(kind, handler)`, then add ONE import line to `server/jobs/handlers.ts`.
  - Handlers throw `RetryableJobError` (transient), `WaitJobError` (needs user/config) or `FatalJobError` (final, actionable). `aiErrorToJobError(err)` maps AI errors.
  - Pipeline hand-offs: `cs05-processing/pipeline.ts` (`onAudioReady`, `onTranscriptStored`, `onTranscriptFinal`, `JOB_KINDS`).
- **Live updates:** `publish(userId, type, payload)` (`server/lib/events.ts`). On the client, `useLive(type, fn)` from `client/live.tsx`. TanStack Query keys: `['meeting', id]`, `['meetings']`, `['jobs']`, `['notifications']`, `['chat', …]`, `['shares', …]`.
- **Notify:** `cs20-notify/notifications.ts#notify` (dedupe keys), `outbox.ts#queueEmail`, `scheduler.ts#createSchedule` (rules: `daily@09:00`, `weekdays@…`, `weekly:mon@…`, `monthly:1@…`, `once:<ms>`).
- **Search index:** `cs11-knowledge/index-writer.ts#indexDocs/removeMeetingDocs/indexThought`.
- **Settings:** `cs01-identity/settings.ts#getSettings/updateSettings`. Add new keys with defaults to `SettingsSchema` (append only).
- **Flags and gates:** `server/config/flags.ts`.
- **Seeders:** add an idempotent function to `server/seeders.ts` (one import + one array entry).
- **Content contracts:** `lib/contracts.ts` (`Segment`, `TranscriptContent`, `NotesContent`, `NoteItem`, `Evidence`).
- **Client helpers:** `lib/api.ts` (`api`, `post`, `patch`, `del`, `ApiClientError`), `lib/format.ts`, `lib/cn.ts`.
- **UI kit:** `components/ui/index.tsx`.
  - Layout and surfaces: Button, ButtonLink, IconButton, Card, CardHeader, PageHeader, SectionLabel.
  - Status and selection: Pill, StatusBadge, Chip.
  - Forms: Input, Textarea, Select, Field, Switch, InsetGroup, InsetRow.
  - Tabs: SegmentedTabs, LinkTabs.
  - Feedback: Banner, EmptyState, Skeleton, Spinner, Progress, Dialog, ConfirmDialog, useToast, Menu.

## Cross-module interfaces
Each module below owns an interface file. The file currently holds a stub with the final signature. The owner replaces the body and keeps the signature; anything extra must be additive.

| File | Owner | Used by |
|---|---|---|
| `client/transcription/live.ts` (`createLiveTranscriber`) | Transcription (CS-07) | Recorder (CS-04) |
| `client/transcription/dictate.ts` (`startDictation`) | Transcription (CS-07) | Office Diary (CS-17) |
| `server/services/cs09-text/vocabulary.ts` | Text (CS-09) | STT adapters (CS-07), transcript editor |
| `server/services/cs10-ai/drafting.ts` (`draftText`) | AI (CS-10) | Action Center (CS-12), bots (CS-13) |
| `server/services/cs16-lifecycle/render.ts` (`renderMeetingDocument`) | Export (CS-16) | Notion / Google Docs (CS-19) |
| `server/services/cs15-access/policy.ts` (`evaluateAccess`, `shareMeetingParts`) | Sharing (CS-15) | Chat (CS-18), viewer, export |
| `server/services/cs13-calendar/now.ts` | Calendar (CS-13) | Recorder (link at start), Home, sharing chips |

HTTP contracts other modules call:
- `POST /api/meetings/[meetingId]/transcripts` (owner: CS-07). It stores a transcript version.
  - Body: `{ engine, kind: 'live'|'post', language, durationMs, segments: [{ segKey, channelId?, speakerKey?, startMs, endMs, text, words?, confidence? }] }`.
  - It calls `ensureSpeaker()` for each `speakerKey`, then `onTranscriptStored()`.
- `POST /api/meetings/[meetingId]/discard` (owner: CS-16). Moves the meeting to Recently Discarded (APP01-F060). The short-recording Discard prompt (APP01-F060.1) uses it too.
- `GET /api/calendar/soon` (owner: CS-13). Returns events starting within 5 minutes or in progress (APP07-F017.1).
- `GET /api/jobs?meetingId=` and `POST /api/jobs/[jobId]` with `{ action: 'pause'|'resume'|'retry'|'cancel'|'prioritise' }` (owner: CS-05 capture/processing module).

## UI rules
- Use only colour tokens: `bg-canvas`, `bg-surface`, `bg-surface-2`, `text-fg`, `text-fg-2`, `text-fg-3`, `border-divider`, `bg-accent`, `text-accent-fg`, `bg-recording`, `text-danger-fg`, `bg-rose`, `bg-mint`, `bg-lavender`, `bg-sky`, `bg-sand`, and the others defined in `app/globals.css`. **No hex colours.**
- Light and dark themes must both work. Target WCAG 2.2 AA: label every control, use visible focus, and keep touch targets at least 44px for primary actions.
- Shapes: cards `rounded-[20px] border border-divider bg-surface`, pills `rounded-full`. Headline serif: `font-serif`.
- Pages are server components that call `requireUser()`; interactive parts are `'use client'` components that use TanStack Query against your API routes.
- Meeting detail tabs live under `app/(app)/meetings/[meetingId]/<tab>/page.tsx`. The shell (header and tabs) already exists.
- The navigation is fixed in `lib/nav.ts`. Build the pages its links point to.

## Testing
- Tool: Vitest. Each test file gets its own temp DB (see `tests/helpers/setup.ts`). Factories are in `tests/helpers/factories.ts`.
- Name tests after the requirement: `describe('[APP01-F030] pattern replacements', …)`.
- Run your own files with `npx vitest run tests/unit/<file>.test.ts`. Typecheck with `npx tsc --noEmit`, and filter the output to your own paths.
- Node lives at `C:\Users\sverma294\AppData\Roaming\fnm\node-versions\v24.18.0\installation`; prepend it to PATH.
- Do **not** start `next dev` (one shared server runs on port 3002). Do **not** run `npm install`; ask in your report instead. Do **not** commit.

## Traceability
Tag code with `// APP01-F007.6` style comments where a requirement is implemented. Each module adds its rows to `docs/traceability/<module>.md` as:
`| ID | Implemented in | Tests | Notes |`.
