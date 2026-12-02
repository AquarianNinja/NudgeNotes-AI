# Open questions — CS-16 Lifecycle / CS-14 Redaction & privacy / account closure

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
