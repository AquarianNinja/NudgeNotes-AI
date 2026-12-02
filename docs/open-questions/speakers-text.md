# Open questions — CS-08 Speakers · CS-09 Text pipeline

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
