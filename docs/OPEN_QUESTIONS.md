# Open questions

Every question below is **unanswered by the product owner**. Where the build needed a value, it uses a clearly
labelled, configurable placeholder (never a guess presented as decided). Answering a question means changing the
placeholder named in the module section, not rewriting code.

Cross-cutting decisions made by this build (not open questions): NanoBots dropped from UF-02 on request; clients are web only
(native items in docs/native-only.json); "Browser" added as a meeting source (GR-01 conflict with APP02-F020, to confirm).

## Index

| ID | Discussed in |
|---|---|
| CAP-1 | Capture and processing (CS-04, CS-05) |
| CAP-2 | Capture and processing (CS-04, CS-05) |
| CAP-3 | Capture and processing (CS-04, CS-05) |
| CAP-4 | Capture and processing (CS-04, CS-05) |
| CAP-5 | Capture and processing (CS-04, CS-05) |
| CAP-6 | Capture and processing (CS-04, CS-05) |
| CAP-7 | Capture and processing (CS-04, CS-05) |
| CAP-8 | Capture and processing (CS-04, CS-05) |
| CF-03 | Calendar, bots, booking and integrations (CS-13, CS-19) |
| GR-01 | Search, Action Center, MCP and CLI (CS-11, CS-12) |
| LC-1 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| LC-2 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| LC-3 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| LC-4 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| LC-5 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| LC-6 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| LC-7 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| LC-8 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| LC-9 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| LC-10 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| LC-11 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| LC-12 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| OQ-01 | Media and transcription (CS-06, CS-07) |
| OQ-02 | AI generation (CS-10) |
| OQ-05 | Media and transcription (CS-06, CS-07); AI generation (CS-10) |
| OQ-08 | Speakers and text pipeline (CS-08, CS-09) |
| OQ-09 | Media and transcription (CS-06, CS-07) |
| OQ-10 | Media and transcription (CS-06, CS-07) |
| OQ-14 | Media and transcription (CS-06, CS-07); AI generation (CS-10) |
| OQ-15 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| OQ-16 | Calendar, bots, booking and integrations (CS-13, CS-19) |
| OQ-19 | Speakers and text pipeline (CS-08, CS-09) |
| OQ-22 | Speakers and text pipeline (CS-08, CS-09) |
| OQ-23 | AI generation (CS-10) |
| OQ-26 | AI generation (CS-10) |
| OQ-27 | Calendar, bots, booking and integrations (CS-13, CS-19) |
| OQ-31 | Capture and processing (CS-04, CS-05) |
| OQ-34 | Capture and processing (CS-04, CS-05) |
| OQ-36 | Media and transcription (CS-06, CS-07) |
| OQ-37 | Speakers and text pipeline (CS-08, CS-09) |
| OQ-38 | Speakers and text pipeline (CS-08, CS-09) |
| OQ-39 | Speakers and text pipeline (CS-08, CS-09); AI generation (CS-10); Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| OQ-42 | Capture and processing (CS-04, CS-05); Media and transcription (CS-06, CS-07); Search, Action Center, MCP and CLI (CS-11, CS-12); Sharing and recipient viewer (CS-15); Export, lifecycle, redaction, privacy and closure (CS-14, CS-16); Office Diary and Team Chat (CS-17, CS-18) |
| OQ-43 | Capture and processing (CS-04, CS-05) |
| OQ-44 | Office Diary and Team Chat (CS-17, CS-18) |
| OQ-46 | Sharing and recipient viewer (CS-15) |
| OQ-48 | Media and transcription (CS-06, CS-07); Search, Action Center, MCP and CLI (CS-11, CS-12) |
| OQ-49 | Calendar, bots, booking and integrations (CS-13, CS-19) |
| OQ-50 | Export, lifecycle, redaction, privacy and closure (CS-14, CS-16) |
| OQ-51 | Capture and processing (CS-04, CS-05) |
| OQ-52 | Office Diary and Team Chat (CS-17, CS-18) |
| OQ-53 | Office Diary and Team Chat (CS-17, CS-18) |
| OQ-54 | Office Diary and Team Chat (CS-17, CS-18) |
| OQ-55 | Calendar, bots, booking and integrations (CS-13, CS-19) |
| OQ-56 | Calendar, bots, booking and integrations (CS-13, CS-19) |
| OQ-DC-01 | Office Diary and Team Chat (CS-17, CS-18) |
| OQ-DC-02 | Office Diary and Team Chat (CS-17, CS-18) |
| OQ-DC-03 | Office Diary and Team Chat (CS-17, CS-18) |
| OQ-DC-04 | Office Diary and Team Chat (CS-17, CS-18) |
| OQ-DC-05 | Office Diary and Team Chat (CS-17, CS-18) |
| OQ-DC-06 | Office Diary and Team Chat (CS-17, CS-18) |
| OQ-SH-01 | Sharing and recipient viewer (CS-15) |
| OQ-SH-02 | Sharing and recipient viewer (CS-15) |
| OQ-SH-03 | Sharing and recipient viewer (CS-15) |
| OQ-SH-04 | Sharing and recipient viewer (CS-15) |
| OQ-SH-05 | Sharing and recipient viewer (CS-15) |
| OQ-SH-06 | Sharing and recipient viewer (CS-15) |
| OQ-SH-07 | Sharing and recipient viewer (CS-15) |
| OQ-SH-08 | Sharing and recipient viewer (CS-15) |
| OQ-SH-09 | Sharing and recipient viewer (CS-15) |
| OQ-ST-01 | Speakers and text pipeline (CS-08, CS-09) |
| OQ-ST-02 | Speakers and text pipeline (CS-08, CS-09) |
| OQ-ST-03 | Speakers and text pipeline (CS-08, CS-09) |
| OQ-ST-04 | Speakers and text pipeline (CS-08, CS-09) |
| OQ-ST-05 | Speakers and text pipeline (CS-08, CS-09) |
| R-05 | Capture and processing (CS-04, CS-05); Media and transcription (CS-06, CS-07) |
| R-11 | Calendar, bots, booking and integrations (CS-13, CS-19) |

## Capture and processing (CS-04, CS-05)

_Source: docs/open-questions/capture.md_

Placeholders are configurable; none of these answers was invented as a product decision.

| Ref | Question | Placeholder used | Where |
|---|---|---|---|
| OQ-31 | Silence threshold and response timeout for forgot-to-stop (APP01-F062) | `silencePromptMinutes` 15, `stillRecordingTimeoutSeconds` 300 (existing settings); "voice activity" = frame RMS ≥ 0.006 (≈ −44 dBFS) | `client/audio/policy.ts#LEVELS`, `engine.ts#tick` |
| OQ-43 | Default resume window (APP07-F023) | `resumeWindowDays` 14 (existing setting) | `sessions.ts#createRecordingSession`, `/record?resume=` |
| OQ-51 | Default threshold for automatic resume after short interruptions (APP01-F007.6) | `autoResumeThresholdSeconds` 20, switchable in the Recovery & Continuity Center | `policy.ts#interruptionDecision`, `ProcessingCenter.tsx` |
| OQ-42 | One status vocabulary | Labels come from `lib/states.ts`; "Preparing audio" for `capture.finalize` is a step label, not a new status | `cs05-processing/diagnostics.ts` |
| OQ-34 | Feature parity per client | Web build only; Watch/Live Activity/desktop capture not built | — |
| CAP-1 | What counts as "too short" vs "no meaningful audio" for the final no-Retry state (APP01-F007.5)? | < 1 s recorded audio = too short; no sample above peak 330 (≈ −40 dBFS) = no meaningful audio | `cs04-capture/config.ts` |
| CAP-2 | Silence alert window "in the first seconds" (APP01-F061.1) | 5 s; digital zeros for ≥ 2 s = microphone failure | `policy.ts#LEVELS` |
| CAP-3 | Extension step at the per-session duration limit | +30 min per "Extend"; no response within `stillRecordingTimeoutSeconds` → stop and save | `engine.ts#answerIdlePrompt` |
| CAP-4 | Join-code lifetime for adding a phone microphone | 10 minutes, same account only | `config.ts#joinCodeTtlMs` |
| CAP-5 | Segment-level discard of a resumed part: should it appear in Recently Discarded (APP01-F060.1 with APP07-F023)? | The segment is excluded and kept on the server (restorable via `POST …/segment {action:'restore'}`); no purge timer and no Recently Discarded entry (CS-16 owns that list) | `sessions.ts#discardSegment` |
| CAP-6 | Offline-started recordings: consent is confirmed on the device before capture, but the server records the grant when the device reconnects | Device confirmation time stored in `recording_sessions.context_json.consentConfirmedAtClient` | `sessions.ts`, `client/audio/recorder.ts` |
| CAP-7 | OCR assets for photo moments | tesseract.js downloads its engine and English data from its CDN (the photo itself never leaves the device for OCR). Self-hosting needs a build step copying files to `public/` (not owned here) | `client/audio/ocr.ts` |
| CAP-8 | "Save what was uploaded" when a device never returns | Explicit owner action only; missing parts become gaps; late chunks from that device are then refused | `cs05-processing/recovery.ts` |
| R-05 | Multi-device timing alignment | NTP-style offset (lowest RTT of 3–5 samples), host timeline anchor refreshed by heartbeats every 10 s, joined device re-anchors when drift > 250 ms | `policy.ts`, `engine.ts`, `sessions.ts` |

## Media and transcription (CS-06, CS-07)

_Source: docs/open-questions/transcription.md_

Each item ships as a configurable placeholder. Nothing here invents the answer.

| OQ | Question | Placeholder in R1 | Where |
|---|---|---|---|
| OQ-01 / OQ-10 | Which on-device speech model is bundled? | The web app uses in-browser Whisper (`onnx-community/whisper-{tiny,base,small}.en`) downloaded once and cached by the browser; nothing is bundled in an app store package. | `client/transcription/engines.ts`, `client/workers/whisper.worker.ts` |
| OQ-05 / OQ-14 | Which transcript version feeds the summary / triggers automatic notes? | The newest version becomes the artifact's current version; "Use this version" lets the owner choose. Edits and "Use this version" re-index search but never regenerate notes automatically. CS-05/CS-10 decide what triggers notes. | `cs07-transcription/store.ts`, `app/api/meetings/[meetingId]/transcripts/current` |
| OQ-09 | Which route does audio take to cloud models (BYOK)? | Server-side: the user's key stays in the vault; the server streams canonical audio to the provider. Live cloud transcription uses a short-lived Deepgram token, so audio goes browser → Deepgram but the key never reaches the browser. | `cs07-transcription/run.ts`, `cs07-transcription/live.ts` |
| OQ-36 | Temporary server-audio retention | Canonical/enhanced audio is kept with the meeting (APP01-F025: recordings always kept). Upload temp files are moved into the meeting on success and deleted on cancel. No time-based purge of provider-side copies is configured here. | `cs06-media/uploads.ts`, `imports.ts#cancelImport` |
| OQ-42 | One status vocabulary | Import and enhancement labels come from `lib/states.ts` (placeholders). The additive `import.awaiting_device` label is "Ready to transcribe on this device". | `lib/states.ts` |
| OQ-48 | Project and Client entities | Migration Studio only suggests free-text `project` / `client` values (existing values found in titles, or a title prefix shared by ≥ 2 files); the owner accepts or edits each one. | `cs06-media/migration/studio.ts#suggestGroups` |
| — (verified limits, APP02-F033) | Real per-file / batch limits | 5 GB / 20 GB (Advanced) / 50 GB per batch as env-overridable constants (`NUDGE_IMPORT_MAX_*`). No duration limit. | `cs06-media/config.ts` |
| — (cross-module, R-05) | Does CS-04 already apply `channels.clock_offset_ms` when it computes `global_start_ms`? | The merge follows the convention given to this module: meeting time = local + `global_start_ms` + `clock_offset_ms`. If CS-04's start sample already includes the offset, multi-device lines would shift by that offset — one-line change in `assets.ts#channelOffsetMs`. | `cs06-media/assets.ts#channelOffsetMs` |
| — (provider choice) | Speaker labels for OpenAI and Google Chirp | Both are used with one speaker per channel: their diarization is per request, and sectioned requests would not keep speaker identity consistent. AssemblyAI and Deepgram (whole-channel requests) provide speaker labels. | `client/transcription/engines.ts` (`diarization`), `cs07-transcription/run.ts` |
| — (RNNoise model) | Which speech-trained noise model ships? | `arnndn` is used only if `NUDGE_RNNOISE_MODEL` or `server/assets/rnnoise/model.rnnn` exists (licensing review pending, APP09-F001). Otherwise it is skipped and the report says so. | `cs06-media/enhance.ts#rnnoiseModelPath` |
| — (live reservation) | Live cloud sessions that never report usage | A 15-minute reservation is held per live session and settled on stop (capped by wall-clock time). If the tab dies and the server restarts before settle, the held reservation is not released automatically. | `cs07-transcription/live.ts` |

## Speakers and text pipeline (CS-08, CS-09)

_Source: docs/open-questions/speakers-text.md_

Placeholders are configurable and never presented as final product decisions.

| ID | Question | Placeholder (implemented) | Where |
|---|---|---|---|
| OQ-08 | Who approves learned words before they enter the dictionary? | Setting `learnedWordsApproval`, default **`ask_me`** (owner approves each word); `automatic` available. Pending words are never sent to engines. | `cs09-text/vocabulary.ts#recordCorrection`, `LearnedWordsPanel.tsx` |
| OQ-19 | Testable definition of “factual meaning” for replacements and clean-up. | **Conservative guard:** a change is factual when the multiset of numbers, currency symbols/codes, date/time words, number words or negations differs before/after. Replacement matches that are factual are skipped unless the rule is explicitly confirmed (`factualAck`); clean-up lines that would change are left as transcribed. Known over-matching: “may”, “second”, “one” count as facts. | `lib/text/facts.ts`, `replace-engine.ts#applyMatches`, `cleanup-rules.ts#cleanText` |
| OQ-22 | How do clean-up tone and mode combine? | `TONE_COMBINATION_PLACEHOLDER = 'mode_then_tone'`. Deterministic engine implements modes only; any non-neutral tone is reported as needing an on-device language model (none on the web yet). | `lib/text/cleanup-rules.ts` |
| OQ-38 | Confidence threshold for automatically applied speaker names. | Suggestions only by default (`speakerClueAutoApply = false`). If the owner opts in, `CLUE_AUTO_APPLY_THRESHOLD = 0.9`, unambiguous, self-introduction/direct address only; marked “Applied automatically” and undoable. | `cs08-speakers/identity.ts`, `clues.ts` |
| OQ-39 | Default selection in the export prompt for contact-only names. | `contactNameExportDefault = 'ask'`. Export calls `contactOnlyLabels(meetingId)` / `GET /api/meetings/[id]/speakers/reminder` and `exportSpeakerLabels(meetingId, { includeContactNames })`. | `cs08-speakers/contacts.ts` |
| OQ-37 | Windows equivalent of macOS Accessibility window reading. | Not applicable to the web; the meeting-window naming source keeps its precedence slot (`meeting_window`) for the desktop app. | `identity.ts#SOURCE_RANK`, `situations.ts` |
| OQ-ST-01 | When a contact (owner-only) name wins over an existing shared name, what do recipients see? | Recipients see the automatic “Speaker N” label (the core `speakerMap` falls back to `auto_label`), not the next shared name. Safest; may hide a shared manual name the owner set earlier. | `cs02-core/speakers.ts#speakerLabelFor` |
| OQ-ST-02 | Calibration of recognition thresholds (APP07-F012) and of on-device clustering. | Recognition: similarity ≥ 0.78 and margin ≥ 0.06 (placeholders, need evaluation data before RG-02). Diarization clustering: cosine distance 0.55 on z-scored MFCC statistics, or the owner’s “number of speakers”. | `recognition.ts#RECOGNITION_CALIBRATION`, `diarize-core.ts#DEFAULT_CLUSTER_THRESHOLD` |
| OQ-ST-03 | Should automatic clean-up (default mode Standard) feed AI notes, or only the display? | Clean-up runs in `text.post_transcription` after replacements and its version is handed to notes (figures/dates guarded). Switch the default to Verbatim to keep AI input verbatim. | `cs09-text/processing.ts` |
| OQ-ST-04 | Regex safety limits. | 50 ms per sandbox call (≤ 64 KB of text per call), pattern ≤ 300 chars, ≤ 2 000 matches per text, ≤ 500 rules; a timed-out rule is switched off with a visible reason. | `REPLACEMENT_LIMITS` |
| OQ-ST-05 | Generic provider term limits. | Terms > 60 characters or > 6 words are reported in `dropped` for every provider; per-provider caps come from the STT adapter’s `limit`. | `vocabulary.ts#VOCAB_TERM_LIMITS` |

## Notes for other modules

- **CS-10 (AI notes):** action titles resolved with `speakerMap(…,'owner')` and stored in `action_items.title` can contain private contact names; if those items are shared, resolve with `speakerMapForAi(meetingId)` / recipient labels (APP07-F010).
- **CS-16 / CS-15:** embed `<IdentityWarning meetingId variant="reminder" />` before export/share (APP07-F011).
- **CS-10 summary page:** embed `<AssignSpeakerMenu meetingId speakerId itemId label />` next to owners (APP07-F009).
- **CS-07 transcript tab:** `MeetingTextPanel` (or a link to `/dictionary/meetings/[meetingId]`) gives clean-up compare/undo, replacement history and reprocessing; `smartParagraphs()` renders paragraphs.

## AI generation (CS-10)

_Source: docs/open-questions/ai.md_

Each item ships as a configurable placeholder. Nothing here invents the answer.

| OQ | Question | Placeholder in R1 | Where |
|---|---|---|---|
| OQ-05 / OQ-14 | Which transcript version feeds (automatic) notes? | `meetings.primary_transcript_version_id` (set by CS-05 `onTranscriptFinal`). An automatic job whose payload version is no longer primary is skipped as `superseded` (the newer final transcript has its own job); manual runs always use the primary version. | `server/services/cs10-ai/config.ts#AI_CONFIG.transcriptSource`, `transcript-input.ts#pickTranscriptVersion` |
| OQ-26 | Order of template confirmation (APP01-F045) and budget check (APP07-F022) | R1 has no confirmation step (F045 is Later): the template is resolved deterministically (explicit > meeting override/pinned version > default in effect at meeting creation > current default > built-in), then the metering gate checks the budget. `AI_CONFIG.checkOrder = 'template_then_budget'`. | `config.ts`, `library.ts#resolveTemplate` |
| OQ-23 | Are templates personal, shared, or both? | Personal in R1: built-ins are copied into each user's library and are fully editable; no workspace sharing. | `library.ts#ensureUserLibrary` |
| OQ-02 | On-device AI for Local Only meetings | Local Only meetings never make a cloud AI call; the UI says on-device AI notes are not available in the web app yet. | `estimate.ts#LOCAL_ONLY_HINT` |
| OQ-39 | Default for contact-only names at export | MindNote / infographic exports default to "Speaker N" and ask before including private contact names. CS-16 owns the account-level `contactNameExportDefault`. | `components/mindnote/ExportMenu.tsx`, `components/reports/InfographicPanel.tsx` |
| — (decision, APP07-F043) | Draft until published? | **First successful generation becomes the published baseline** (setting `notesAutoPublishFirst`, default on, so a share made later already has official notes); every later version — regeneration, section regeneration, edit, merge, restore — is a draft until the owner presses Publish. Recipients only ever see `artifacts.published_version_id`. MindNotes, scorecards, infographics and reports are private until explicitly published/shared. | `notes.ts#runNotesJob`, `publishNotes` |
| — (pricing) | Credit amounts | Estimates use `CREDIT_RATES` placeholders from `server/config/plans.ts`; always labelled "Estimate". | `estimate.ts` |

## Findings for other modules

- **Guard fix (cs10 `guard.ts`):** `validateOutput` used to treat trailing sentence punctuation as part of a URL (`…/spec,`), so legitimate links were stripped. It now checks the address without trailing `.,;:!?` and keeps the punctuation. All other guard changes are additive (extra patterns / hidden characters).
- **Retry button:** the job banner's Retry calls `POST /api/jobs/[jobId]` (CS-05). If that route is absent the button reports an error honestly.
- **Library UI for MindNotes:** `GET /api/mindnote` lists meetings with a MindNote for the Library (owned by CS-02).
- **PDF of a MindNote** prints the on-screen view (owner labels); file exports offer the Speaker-N choice.

## Search, Action Center, MCP and CLI (CS-11, CS-12)

_Source: docs/open-questions/knowledge-actions.md_

Placeholders are configurable; nothing below was invented as a product decision.

| # | Question | Placeholder used | Where |
|---|---|---|---|
| KA-1 | **GR-01 conflict:** APP02-F020's source list has no "Browser", but web recordings use `source = 'browser'`. | "Browser" shown as an extra source chip (additive). | `components/search/model.ts#SEARCH_SOURCES` |
| KA-2 | Personal Follow-Up Briefing default: on or off? Default time? | Off until the user turns it on; `weekdays@08:30` in the user's timezone; email off. | `SettingsSchema.followupBriefing*`, `cs12-actions/briefing.ts` |
| KA-3 | Does "Accept" also move an item out of *Needs Review*? (OQ-42 vocabulary is open.) | Accept sets `accepted_at` and moves `needs_review → pending_response`; other statuses unchanged. | `actions.ts#acceptAction` |
| KA-4 | "My Attention Required" membership. | Open items in Questions / Clarifications / Pending Decisions / Approvals / Draft Responses, items owned by me (`owner_is_me` or owner label = my name), Draft Prepared and Awaiting Clarification. | `actions.ts#toView` |
| KA-5 | "No raw audio *by default*" implies an opt-in. Should there ever be an audio scope? | No audio scope, tool or resource exists. | `mcp/scopes.ts` |
| KA-6 | Cursor's native OAuth redirect uses a custom scheme; the MCP spec requires https or localhost redirect URIs. | Strict spec rule; Cursor and Gemini CLI guides use a personal access token instead. | `mcp/oauth.ts#validRedirectUri`, `SetupGuides.tsx` |
| KA-7 | Token lifetimes. | Access 1 h, refresh 30 days (rotating), code 5 min, auth request 10 min, PAT/CLI expiry chosen by the user (30/90/365/never). | `mcp/oauth.ts`, `TokenManager.tsx` |
| KA-8 | Client ID Metadata Documents with `private_key_jwt` (confidential CIMD clients). | Only public CIMD clients (`token_endpoint_auth_method: none`) are accepted. | `mcp/oauth.ts#resolveClient` |
| KA-9 | Should MCP expose meetings *shared with me*? | Owner's own meetings only. | `mcp/data.ts` |
| KA-10 | CLI scope vocabulary has to match what the CLI routes actually do. | `meetings:read`, `actions:read`, `actions:write`, `import:write`, `export:read`. | `cli-auth.ts#CLI_SCOPES` |
| KA-11 | Org-admin "disable MCP" switch (APP01-F077.1) comes with the team release. | Not built (Later). | — |
| KA-12 | Clickjacking: the consent page only has client-side frame-busting. An app-wide `X-Frame-Options: DENY` / CSP `frame-ancestors 'none'` header needs adding in `next.config.ts` (not my file). | Frame-busting in `ConsentForm.tsx`. | platform |
| KA-13 | OQ-48 Project/Client entities are still open. Filters read the free-text `meetings.client` / `meetings.project`. | Free text. | `actions.ts#listActions` |

## Sharing and recipient viewer (CS-15)

_Source: docs/open-questions/sharing.md_

Placeholders are configurable (`server/services/cs15-access/config.ts`) and never presented as final product decisions.

| ID | Question | Placeholder default (implemented) | Where |
|---|---|---|---|
| OQ-46 | Does confirming a share while the meeting is still processing also deliver the remaining parts when they are ready? | **No — the owner re-confirms.** Only parts that are ready at confirmation are granted; the rest are saved as a *deferred* share preference (`share_drafts.reason='deferred'`). The Share tab shows "Parts you chose earlier are ready now → Review and share". Nothing is sent automatically. | `config.ts#DEFERRED_PARTS_MODE`, `grants.ts#createShares`, `SharePanel.tsx` |
| OQ-SH-01 | Wrong-password limits for public/invitation links (APP08-F002 says "limits", no numbers). | 5 wrong attempts → 15-minute lockout per link/invitation, plus 10 attempts/min per IP; min length 8. | `SHARING_LIMITS` |
| OQ-SH-02 | Turning **external sharing off** after external people were invited: revoke them or keep them? | Keep them ("stricter visibility keeps invitees", APP07-F033.1). New external invitations and widening an external grant are blocked; the Share tab offers "Remove external access". | `grants.ts#createShares/updateGrant`, `AccessList.tsx` |
| OQ-SH-03 | "Internal = same email domain": should consumer domains (gmail.com, outlook.com…) count as internal for two users on the same consumer domain? | Spec followed literally: same domain = internal. No consumer-domain list invented. | `grants.ts#resolveRecipients` |
| OQ-SH-04 | APP07-F035.1 "removed after online-confirmed revocation": what counts as confirmation on the web? | The server is the online source of truth: when revocation/expiry/meeting removal is committed and the recipient has no other live grant, their recipient notes are wiped (body cleared, tombstone kept) and the recipient sees an "access removed — your notes were removed" notice in Shared with me. Native offline clients would delete local copies on their next online sync. | `repo.ts#purgeRecipientNotesIfNoAccess` |
| OQ-SH-05 | Should the owner's email have to be confirmed before sharing? | Yes for invitations and public links (email-sending / anonymous paths; also makes the "internal domain" claim trustworthy). Not enforced for in-app chat/room shares between existing accounts. | `createShares`, `createPublicLink` |
| OQ-SH-06 | Does a public link show who shared it? | No — title, date and summary only. | `content.ts#buildPublicSummary` |
| OQ-SH-07 | How long does an unlocked public link stay unlocked in a browser? | 12 hours (bounded by link expiry); rotation or a password change invalidates it immediately. | `SHARING_LIMITS.unlockTtlMs` |
| OQ-SH-08 | Re-sharing to someone who already has access: replace or add parts? | Add (union). Narrowing is done explicitly in "Change access". The review step shows "Already has access" and the resulting parts. | `createShares` |
| OQ-SH-09 | Which audio do recipients get? | Redacted mix if one exists, otherwise the canonical mix; raw per-channel originals and enhanced copies are never served. | `content.ts#shareableAudio` |
| OQ-42 | Invitation status vocabulary | Uses the registry placeholder labels (Invited / Accepted / Revoked / Expired). | `lib/states.ts` (shared) |

## Cross-module requests
- **Identity (CS-01):** the generic `PATCH /api/settings` can toggle `publicLinksAllowed` without revoking links. The policy engine revokes them lazily the first time such a link is opened while the setting is off, but a link nobody opened during an off→on toggle via the generic route would come back. Please either reject sharing keys on the generic route or call `revokeAllPublicLinksForOwner(userId)` when `publicLinksAllowed` becomes false. The Sharing settings page itself uses `/api/shares/settings`, which already does this.
- **Lifecycle (CS-16) / closure:** call `revokeAllForMeeting(meetingId, 'meeting_discarded' | 'meeting_deleted')` on discard and permanent deletion, and `revokeAllForOwner` + `revokeAllReceivedBy` on account closure.
- **Chat / Meeting Rooms:** share via `shareMeetingParts({ source: 'chat' | 'room', sourceRef, recipients: [{ userId }] })`; call `revokeSourceShares` when a member leaves or a room is deleted.
- **Summary tab (CS-10):** mount `<AfterMeetingPrompt meetingId={id} />` (renders nothing unless the owner chose "Ask after each meeting" and the summary is published).

## Export, lifecycle, redaction, privacy and closure (CS-14, CS-16)

_Source: docs/open-questions/lifecycle.md_

Placeholders are configurable constants or settings; none of these answers was invented.

| Ref | Question | Placeholder used | Where |
|---|---|---|---|
| OQ-15 | Remaining Excel export columns after A–D | None added; "About" sheet says "Not yet defined (OQ-15)" | `formats/xlsx.ts` |
| OQ-39 | Default selection in the contact-only-names export prompt | Setting `contactNameExportDefault` = `ask` (nothing preselected); `speaker_n` preselects "Speaker N". Integrations always use Speaker N | `content.ts#resolveContactChoice`, `/settings/privacy` |
| OQ-42 | One status vocabulary | Uses the `deletion` and `redaction` machines in `lib/states.ts` as-is; archive statuses are local labels (Queued/Building/Ready/Failed/Expired) | `ArchivePanel.tsx` |
| LC-1 | Stated permanent-deletion period after the 30-day grace, including backups (legal review) | `DELETION_PERIOD_DAYS = 30`, shown as "placeholder — pending legal review" | `closure.ts` |
| LC-2 | How long a ready account archive stays downloadable | `ARCHIVE_RETENTION_DAYS = 7` | `archive.ts` |
| LC-3 | Billing and consent records after account deletion (legal retention) | Meeting purge keeps `consent_records`, `credit_ledger`, `usage_events` (ids only); full account deletion removes them with the user row (FK cascade) | `inventory.ts#LIFECYCLE_KEEP_TABLES`, `closure.ts` |
| LC-4 | "Eligible user notes" in Copy as Markdown (APP01-F023.1) | Owner's notes on their own bookmarks, pins and saved passages; My Thoughts / Personal Summaries are a separate opt-in | `content.ts#loadUserNotes` |
| LC-5 | Meaning of transcript export "sections" | Optional time range (from/to) + optional merge of same-speaker lines into paragraphs | `content.ts#loadTranscript` |
| LC-6 | Team Chat messages in the account archive (folders 01–13 list "AI chats" only) | Not included in the archive (other people are in those threads); CS-18 `purgeAllChatData` runs at final account deletion | `archive.ts`, `closure.ts` |
| LC-7 | Words partly inside a silenced audio range | Removed from word timings (privacy errs to removal); the visible line keeps non-selected words | `redaction/scrub.ts#scrubWords` |
| LC-8 | WebAuthn step-up for redaction | Password re-entry required; WebAuthn not offered because CS-01 has no passkey registration yet | `redaction/service.ts#authoriseRedaction` |
| LC-9 | Regulated / organisation-managed accounts excluded from AI training (APP02-F035) | Treated as "none" until OQ-50 defines how such accounts are recognised | `training.ts#trainingEligibility` |
| LC-10 | Provider retention/training facts not confirmed from official docs (AssemblyAI retention/training, Deepgram, Recall.ai, Anthropic retention, Google retention) | "Per provider terms — verify"; Pro "zero/minimal retention, no training" shown as operator attestation pending legal | `providers.ts` |
| LC-11 | Calendar OAuth tokens on closure | Local connection rows (sealed tokens) are deleted; no call to the provider's token-revocation endpoint (CS-13 could add one) | `closure.ts` |
| LC-12 | Grace-period restore prompt at sign-in | `ClosureGraceBanner` (self-contained) is shown on Settings → Privacy and Close account; the app shell owner can mount it globally | `components/lifecycle/ClosureGraceBanner.tsx` |

## Calendar, bots, booking and integrations (CS-13, CS-19)

_Source: docs/open-questions/calendar-bot.md_

Each item ships as a configurable placeholder. Nothing here invents the answer.

| OQ | Question | Placeholder in R1 | Where |
|---|---|---|---|
| OQ-16 | Which approvals are needed per bot platform? | All five platforms are allowed through the vendor adapter; approvals are **not** assumed. Operator checklist: **Zoom** — bots joining meetings hosted outside the operator's Zoom account may need an approved Zoom Marketplace app / signed-in or on-behalf-of (OBF/ZAK) tokens; Zoom refusals surface as `zoom_*` sub-codes (e.g. `zoom_authorized_participants_only`, `zoom_obf_or_zak_missing_or_invalid`, `zoom_bot_blocked`) and are shown to the user as "This organisation blocks meeting bots" / "Your bot could not join". **Google Meet** — orgs can restrict outside participants (`google_meet_organisation_restricted`). **Teams** — tenant may require sign-in (`microsoft_teams_bot_not_invited`, `…_sign_in_*`). **Webex / GoTo** — PIN or password required. Verify current vendor and platform policies before launch. | `server/services/cs13-bot/recall.ts#classifyRecall` |
| OQ-27 | Calendar WRITE permission | Requested only when first needed (incremental consent): the invite-notice action/default (APP07-F052) and the scheduler's Meet/Teams/add-to-calendar options (APP10-F003). Read-only scopes otherwise (`calendar.events.readonly`, `Calendars.Read`). Google Docs uses `drive.file` only. | `server/services/cs13-calendar/providers.ts`, `invite-notice.ts` |
| OQ-49 | Do BYOK users need credits or Pro to use the bot? | The metering engine's default route: the user's own `recall` key if stored (vault provider exists; no UI to add one yet), else Pro operator key with a credit hold. Free users without a key see "Meeting bots are included with the Pro plan (… OQ-49)". | `server/services/cs13-bot/credits.ts#botRoute` |
| OQ-55 | Booking payment provider and countries | Payment step hidden: flag `booking_payments` OFF; prices cannot be set while it is off, and with it on bookings are refused as "not configured" until a provider exists. `booking_types.price_json` is the data hook. | `server/services/cs13-booking/service.ts` |
| OQ-56 | Booking reminder channels | Email only (job `booking.reminder`; default 1 day + 1 hour before; owner can choose up to three). | `server/services/cs13-booking/service.ts#scheduleReminders` |
| CF-03 (legal) | Recording notice wording for invites and booking pages | `INVITE_NOTICE` (versioned placeholder, labelled "pending legal review"); the in-meeting chat notice reuses `CONSENT_WORDING.botNotice` from CS-14. | `server/services/cs13-calendar/invite-notice.ts` |
| R-11 | Bot identity (free-text names) | Name limited to 50 characters; the chat recording notice is always posted and cannot be disabled. | `server/services/cs13-bot/recall.ts` |

## Operator configuration (not secrets in code)
- `GOOGLE_OAUTH_CLIENT_ID/SECRET`, `MICROSOFT_OAUTH_CLIENT_ID/SECRET`, `ZOOM_OAUTH_CLIENT_ID/SECRET` (redirect URI: `${APP_URL}/api/integrations/oauth/<provider>/callback`).
- `RECALL_API_KEY`, `RECALL_REGION` (`us-west-2` | `us-east-1` | `eu-central-1` | `ap-northeast-1`).
- `RECALL_WEBHOOK_SECRET` (`whsec_…`, read directly from `process.env` because the shared env schema has no entry for it — please add it to `server/config/env.ts`). Without it the webhook endpoint is closed (503) and bot status is polled every minute.

## Assumptions to verify against vendor docs before launch
- Recall Retrieve Bot fields `status_changes[]` and `recordings[0].media_shortcuts.audio_mixed.data.download_url` (fallback: `GET /api/v1/audio_mixed/?recording_id=`). The adapter treats a missing download as "nothing recorded".
- Zoom plain passcodes are shown to the user but not injected into Zoom URLs (only Teams short links get `?p=`).

## Office Diary and Team Chat (CS-17, CS-18)

_Source: docs/open-questions/diary-chat.md_

Placeholders are configurable and never presented as final product decisions.

| ID | Question | Placeholder (implemented) | Where |
|---|---|---|---|
| OQ-44 | Office Diary scope beyond My Thoughts, and navigation placement. | **Open.** Built the X-04 proposed R1 scope minus Live takeaways (Later Copilot): My Thoughts + read-only Private Personal Summaries, recipient notes, action notes, MindNote annotations, pin notes. Placement: the existing `/diary` primary-nav item. | `components/diary/DiaryView.tsx`, `lib/nav.ts` (unchanged) |
| OQ-52 | Should Team Chat DMs be end-to-end encrypted? | **Open — not encrypted end-to-end.** The UI says plainly that the server stores and can read messages and files. | `components/chat/bits.tsx#PrivacyNote` |
| OQ-53 | Chat safety for external users: blocking, reporting, spam limits. | Block (removes connection; DMs refused both ways; blocked person's group messages hidden for the blocker; their pending invitations revoked and future ones silently dropped). Report = stored for operator review (`chat_reports`), optional block; no automated moderation. Limits: invitations only from verified emails, 20/hour; 60 messages/min; 30 files/hour; 20 reports/hour; invitation links expire after 14 days. | `cs18-chat/connections.ts`, `app/api/chat/*/route.ts`, `INVITATION_TTL_MS` |
| OQ-54 | Default retention for chat messages and files. | **Keep indefinitely.** Each person may set a limit for what *they* send (30 days … 1 year); a daily sweep removes older items (tombstone "Message deleted"). Removing a share message does not revoke the access grant (managed in the meeting's Share tab). | `SettingsSchema.chatMessageRetentionDays`, `cs18-chat/retention.ts` |
| OQ-42 (extended) | One status vocabulary. | The registry `invitation` machine has no `declined` state, so chat invitations show a local "Declined" label and record no transition for it; reminder statuses (Scheduled / Due / Done / Cancelled) are local labels. **Request to the `lib/states.ts` owner:** add `declined` to `invitation` and a `reminder` machine. | `connections.ts#respondToInvitation`, `DiaryView.tsx#RemindersPanel` |
| OQ-DC-01 | When a meeting is permanently deleted, what happens to My Thoughts linked to it? | Thoughts are the owner's own writing and are **kept** (no lineage edge from the meeting); the meeting link disappears from the card. | `notes.ts#toDtos` |
| OQ-DC-02 | When an account closes, do its chat messages stay visible to others? | Hook provided: `purgeAllChatData(userId)` removes everything the user sent (tombstones remain) and their memberships/connections/blocks/activity. The closure owner decides when to call it. `purgeAllPersonalNotes(userId)` likewise for the diary. | `retention.ts`, `notes.ts` |
| OQ-DC-03 | Do people added to a group/room later see earlier messages? | Yes (full history for current members). Meeting content shared earlier is **not** granted to them automatically; the owner shares again. People who leave lose history, files and grants made through that conversation. | `messages.ts#listMessages`, `conversations.ts#removeMember` |
| OQ-DC-04 | Does unblocking restore the connection? | No — a fresh invitation is needed. | `connections.ts#unblockUser` |
| OQ-DC-05 | May an invitation be accepted by an account whose email differs from the invited address? | No. The signed-in email must match. With the emailed token the address is proven; in-app (no token) acceptance needs a verified email. | `connections.ts#loadForInvitee` |
| OQ-DC-06 | Does the inviter learn that an invitation was declined? | Yes, as "Declined" in their sent list (no notification). | `ConnectionsView` |
