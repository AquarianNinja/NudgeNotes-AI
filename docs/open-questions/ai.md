# Open questions — CS-10 AI Generation Engine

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
