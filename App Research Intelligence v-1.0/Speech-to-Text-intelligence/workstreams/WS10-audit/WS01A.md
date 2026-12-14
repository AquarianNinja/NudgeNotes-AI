# WS10 audit disposition log — WS01A (Cloud ASR discovery, North America)

**Status (2026-12-13, after fixer pass B): every one of the 56 findings has a disposition row.**

- Pass A rows: the 19 critical and important findings plus 8 minor ones.
- Pass B rows: the other 29 minor findings, plus 4 amendments to pass A rows.
- The report carries "## Audit corrections (WS10, 2026-12-13)" (referred to as §7).
- Counts in the report match the data: 43 records, 63 benchmark rows, 121 sources.

> **Note from the re-reviewer.** This file did not exist when the re-review began on 2026-12-13. The WS01A
> fixer stage returned no summary, wrote no disposition table and did not edit the report. This file was created
> only so that the re-review verdict below could be recorded. It is **not** a fixer disposition log, and no
> finding below carries a formal fixer disposition (APPLIED / REJECTED-WITH-EVIDENCE / UNRESOLVED).

Inputs: `data/audit/WS01A-findings.json` (56 findings from three verifier lenses); raw lens files
`data/audit/WS01A-identity.json`, `WS01A-commercial.json`, `WS01A-numbers.json`.

## Verifier statistics (from the findings file)

| Lens | Claims checked | Findings |
|---|---|---|
| commercial-legal-privacy-platform (COM) | 47 claim groups (30 confirmed) | 17 (0 critical, 5 important, 12 minor) |
| numerical claims and benchmark traceability (NUM) | 70 (47 claim groups + all 23 original benchmark rows; 40 confirmed) | 19 (0 critical, 6 important, 13 minor) |
| identity-lifecycle-availability-categorisation (ID) | 198 (160 confirmed) | 20 (2 critical, 6 important, 12 minor) |
| **Total** | 315 | **56** (2 critical, 17 important, 37 minor) |

Verifier verdict mix: corrected 32, confirmed-with-caveat 13, refuted 8, unverifiable 3.

Disposition totals (pass A + pass B): 56 APPLIED, 0 REJECTED-WITH-EVIDENCE, 0 UNRESOLVED as whole findings.

- ID-001 is APPLIED with an explicit caveat on its doc-derived details.
- COM-012 is APPLIED as an "assumed rate, Not Independently Verified" caveat.
- ID-008 was amended to partly UNRESOLVED (Deepgram Flux diarization, conflicting sources).

## Open items (after fixer pass B)

1. **WS01A-ID-001 (critical, xAI):** docs.grok.com returned HTTP 503 (local content filter) to the re-reviewer, pass A and pass B.
   - Confirmed by xAI's official GitHub (`xai-org/xai-sdk-ts`, `xai-org/xai-cookbook`) and the Pipecat README: the model id, REST and WebSocket endpoints, `diarize` on both, keyterms and redaction.
   - Still resting only on the verifier's and the earlier fixer's 2026-12-13 reads: prices ($0.10/h batch, $0.20/h streaming), 38+ languages, release date 2026-09-17 and GA status. Re-read when the filter allows.
2. **WS01A-ID-008 / ID-004 (Deepgram Flux):** conflicting sources on streaming diarization.
   - The diarization page (verifier read) lists "Streaming: Flux STT".
   - The `/v2/listen` API reference and the Python SDK have no diarize parameter.
   - The flag is `unknown` until developers.deepgram.com/docs/diarization can be re-read (HTTP 503 again in pass B).
3. **Deepgram prices** (ID-008 / COM-010) are Not Independently Verified, because deepgram.com/pricing is blocked locally. Opting out of the Model Improvement Program has a documented "pricing impact" of unknown size.
4. **Zoom Scribe price** (Build credit rate), **MAI-Transcribe-2.5 price and release date**, the **MAI-Transcribe-2 post-promotion price** (re-check after 2027-01-01) and the **MAI-Transcribe-1.5 status** are unverified.
5. **Not a finding (identity-lens note):** the verifier reported absolute ElevenLabs FLEURS WER (Scribe v3 12.38% vs v2 16.94%; v3 Live Earnings-22 3.91%, VoxPopuli 1.71%). Pass B found no absolute figures on the ElevenLabs STT capabilities page, so no rows were added. Verify the source page before adding them.
6. **Merge-step hygiene:** two `model_identifier` values carry lifecycle annotations: the Azure Foundry `gpt-4o-transcribe-diarize` route and the Azure Speech batch Whisper route. They belong in `deprecation_notes`.
7. **For WS09:** the Whisper large-v2 weights licence label conflict (MIT vs Apache-2.0); the OpenAI BYOK key-custody reading (COM-004); and the customer-side End User notice and consent duties noted by the COM lens.

## Disposition table

None at the time of the re-review below. The fixer dispositions are in two sections at the end of this file:

- "Fixer pass A dispositions (re-run 2026-12-13)": 27 rows.
- "Fixer pass B dispositions (2026-12-13)": 29 rows, plus amendments to 4 pass A rows.

## Re-review verdict

- Re-reviewer pass: 2026-12-13 (WS10 re-review stage, scoped to the fixer's work). Inputs: the findings file, the
  WS01A report, `WS01A-models.json`, `WS01A-benchmarks.csv`, `WS01A-sources.csv`. The fixer summary was null.
- **Overall verdict: FAIL (incomplete fixer pass). Re-run the fixer for WS01A, limited to the report and this
  log.** The data-file corrections are largely good and should be kept, not redone.

### What the fixer actually produced

- **No disposition log.** Nothing records which findings were applied or rejected, or why.
- **The report was not edited.**
  - `workstreams/WS01A-cloud-north-america.md` (mtime 00:39) predates every audit file.
  - It has no "Audit corrections" section.
  - It still states the pre-audit claims for all 56 findings. That includes the two refuted critical
    exclusions: §2.2 lists xAI and Meta as "Not Independently Verified", and §5 item 2 and §6 VT-01 repeat this.
- **The three data partials were edited** (mtimes 12:00–12:11), and every change is tagged `[WS10 2026-12-13]`.
  - **Models: 37 → 43 records.** New records:
    - `xai/grok-voice-transcribe-2.0`
    - `meta/muse-voice-transcribe-1.0`
    - `zoom/zoom-scribe-en`, `zoom/zoom-scribe-en-pro`, `zoom/zoom-scribe-multilingual`
    - `deepgram/flux-general-multi`
  - **Benchmarks: 23 → 63 rows.** New rows B-024..B-063: AssemblyAI public-corpora and realtime diarization
    tables, the Miami code-switching set, 17 further Pipecat primary-README rows, and OpenAI FLEURS chart data.
    B-011 and B-019 were rewritten in place.
  - **Sources: 77 → 115 rows.** New sources S-078..S-115.
- As a result, the report and the data now disagree on record, row and source counts and on every corrected fact.
- Synthesis gives this log and the report's "Audit corrections" section the highest precedence
  (`_SYNTHESIS-BRIEF.md` §2). Until the report is fixed, the interim caveats below are the only place where the
  corrections are stated in prose.

### Check results

| # | Check | Result | Notes |
|---|---|---|---|
| 1 | Every APPLIED item is reflected consistently in the report and the data files | **FAIL** | No item is formally APPLIED. In practice, 53 of 56 findings show a correction in the data files, but none appears in the report. The other 3 (COM-004, COM-008, ID-004) concern the report only and were not applied anywhere. Data notes cite report contradictions C10, C11, C12 and C15, which do not exist: the report has only C1–C9. |
| 2 | Every REJECTED item's justification holds | N/A | Nothing was rejected. Both critical findings were re-checked anyway (see below). |
| 3 | No regression | **PASS with minor issues** | All files are structurally valid. No ids were renumbered or deleted, all 37 original model ids survive, and every new claim cites a source. One mechanical slip was found and fixed (see "Changes made by the re-reviewer"). Minor field-hygiene and tier notes are listed below. |
| 4 | No critical finding left open without a caveat | **FAIL (in the report)** | ID-001 and ID-002 are corrected in the data, but the report still asserts the refuted exclusions with no caveat. Interim caveat below. |

### File validation (python -I, csv/json modules)

- **`WS01A-models.json`**
  - Parses. UTF-8 without BOM, LF line endings.
  - 43 records with no duplicate `model_id`. Every record has all 36 schema keys, and all 51 routes have all 21
    route keys.
  - Enum fields are valid.
  - Every `source_ids` entry resolves to a row in the sources CSV.
- **`WS01A-benchmarks.csv`**
  - The header exactly matches brief §4.3.
  - 63 data rows, all with 17 columns.
  - Ids B-WS01A-001..063 are contiguous with no duplicates.
  - Every `source_id` resolves, and every `model_id` exists in the models JSON.
  - Tiers: C 44, B 19.
- **`WS01A-sources.csv`**
  - The header exactly matches brief §4.4.
  - 115 data rows, all with 9 columns.
  - Ids S-WS01A-001..115 are contiguous with no duplicates.
  - Tiers: C 111, B 3, D 1. All source types are allowed values.
  - One source is unused: S-WS01A-076 (Bing discovery, Tier D). This is acceptable, because it was a discovery-only
    source.
- **Cross-references.** Every `B-WS01A-NNN` and `S-WS01A-NNN` cited inside a model record or a benchmark note
  resolves. The one exception was the Meta record, which cited AssemblyAI and Zoom rows; it is now fixed.

### Critical findings: re-checked live on 2026-12-13

- **WS01A-ID-002 (Meta `muse-voice-transcribe-1.0`): CONFIRMED.** Source: `https://dev.meta.ai/docs/speech-to-text`.
  - The page documents model id `muse-voice-transcribe-1.0` with two endpoints:
    `wss://api.meta.ai/v1/asr/realtime` and `POST https://api.meta.ai/v1/asr/transcribe`.
  - 25 languages, with code-switching.
  - Modes: `PUSH_TO_TALK`, `ENDPOINTING` and `DIARIZATION`. Diarization is available on realtime.
  - Turn-level timestamps only.
  - Limits: files up to 10 min / 32 MB, WAV only; realtime sessions up to 60 min; 256 concurrent streams.
  - Price $0.18/h, the same for streaming and non-streaming.
  - No preview, beta or GA label.
  - The fixer's new record matches all of this, and it correctly keeps `lifecycle: unknown`. The original exclusion
    in the report is wrong.
- **WS01A-ID-001 (xAI `grok-voice-transcribe-2.0`): existence CONFIRMED; documentation details unverifiable by the
  re-reviewer.**
  - Four docs.grok.com URLs returned HTTP 503 to WebFetch: the STT page, the models page, the release notes, and
    `/docs/models` (where docs.x.ai redirects).
  - curl failed a TLS revocation check, which was not bypassed.
  - This matches ID-020's observation of a local content-filter block, so it was not probed further.
  - Independent corroboration: the Pipecat primary README
    (`https://raw.githubusercontent.com/pipecat-ai/stt-benchmark/main/README.md`, Tier B) lists
    `xAI | grok-voice-transcribe-2.0` (pooled semantic WER 0.58%, TTFS median 1126 ms). This matches B-WS01A-042.
  - The fixer's record cites four official xAI sources (S-078..081). The following details rest on the verifier's
    and fixer's reads only and were not re-read here:
    - prices $0.10/h batch and $0.20/h streaming
    - diarize on REST and WebSocket
    - 38+ languages
    - release date 2026-09-17
    - lifecycle GA
  - The original exclusion in the report is wrong.

### Spot checks of other fixer changes (live, 2026-12-13)

| Finding | Check | Result |
|---|---|---|
| ID-003 (Zoom) | `developers.zoom.us/docs/ai-services/scribe/speech-configuration.md` | Confirmed: `zoom-scribe-en`, `-en-pro` (premium access), `-multilingual` (10 languages), `whisper` (36 languages), boolean diarization. `word_time_offsets` is available in Fast and Batch, not Live, and the record carries this caveat. |
| ID-005 (ElevenLabs) | `elevenlabs.io/docs/overview/capabilities/speech-to-text` | Confirmed: "Realtime diarization is available with Scribe v3 Live." `scribe_v2_realtime` = no is correct. The "44% lower semantic WER" figure is confirmed (NUM-F15). |
| COM-002 / NUM-F09 (Azure add-on) | Azure Retail Prices API, eastus | Confirmed: meter "S1 Speech to Text Enhanced Feature Audio", $0.30 per 1 Hour, effective 2022-10-01. Real-time with diarization is therefore about $1.30/h. |
| NUM-F01 (Cekura) | `benchmarks.cekura.ai/stt` | Confirmed: STT 3.7 Realtime Agent TTFS P50 47 ms / P90 102 / P95 124; Universal 3.6 Pro 91 ms; WER 2.41 / 1.63 / 3.81%; last updated 2026-11-23. B-032 matches. |
| NUM-F02 (Pipecat) | Pipecat README (raw GitHub) | All 18 Pipecat rows (B-019, B-042..B-058) match the README's pooled WER and TTFS medians. The snapshot was measured 23–26 Nov 2026 with a Claude Sonnet 5.5 judge, and differences below 0.25 pp fall inside the CI. |
| NUM-F12 (OpenAI FLEURS) | Compared with the verifier's quoted Vega-Lite values | B-059..B-063 match: 2.46 / 2.86 / 3.96%, with 15-language means 4.43 / 5.48%. These rows were not re-fetched, because WebFetch does not expose the chart JSON. The means are disclosed as computed. |
| ID-008 / COM-010 (Deepgram) | `developers.deepgram.com/docs/diarization` | HTTP 503 for the re-reviewer, so this is not re-verified. The fixer's values rest on its own 2026-12-13 read (S-092..095). |

### Minor issues noted (not regressions that change a result)

- **Field hygiene.** The Azure Foundry route `model_identifier` on `openai/gpt-4o-transcribe-diarize` was extended
  to "gpt-4o-transcribe-diarize (2025-10-15; Preview per Foundry models page, GA per Foundry retirement schedule;
  retires 2027-04-15)".
  - Lifecycle text does not belong in that field, which should hold the exact API string. The original value was
    already annotated.
  - It was left as-is because the same information is in `deprecation_notes`. The merge step should strip
    annotations from `model_identifier`.
- **Tier choices.**
  - Pipecat (open code, open data, third-party run) is rated Tier B. This is conservative; A is arguable.
  - Cekura is also rated Tier B, which is the upper bound. Its data is partly licensed (Ocular, not open), the
    publisher sells voice-agent testing, and the page has no sponsorship disclosure. Synthesis should show the
    caveat in S-100.
- **NUM-F08 partly applied.** B-012 and B-013 got the Whisper normalizer. B-008 and B-009 keep `undisclosed`, with
  a reason: models.md does not state a normalizer. This is defensible.
- **B-019 reused its id for a new value** (0.52% Tier D → 0.60% Tier B, primary source). The old value is kept in
  the notes. This is acceptable, because no id was renumbered.

### Interim caveats for consumers (synthesis, WS10 roll-up) until the report is fixed

Where the WS01A report and the data partials disagree, **use the data partials**. The specific points:

1. **xAI, Meta and Zoom are recorded models, not excluded leads.**
   - xAI `grok-voice-transcribe-2.0`: GA, $0.10/h batch and $0.20/h streaming, with native diarization in both.
   - Meta `muse-voice-transcribe-1.0`: lifecycle unknown, $0.18/h, native diarization including realtime,
     turn-level timestamps only, 10-min file cap.
   - Zoom Scribe en / en-pro / multilingual: lifecycle unknown, price Not Independently Verified, diarization in
     Fast, Batch and Live.
   - The record count is 43, not 37.
2. **The native streaming diarization list (report §3.6 #2) is incomplete** (ID-004).
   - Add Meta Muse Voice Transcribe ($0.18/h), xAI Grok Voice Transcribe 2.0 ($0.20/h), Zoom Scribe Live (price
     n/v) and Deepgram Nova-3 / Flux (price n/v).
   - Azure real-time is about $1.30/h with diarization ($1.00 + $0.30 add-on per feature), not "$1.00/h plus
     add-on".
   - Re-derive the cost ordering from the data, not from the report.
3. **OpenAI lifecycle (report §3.6 #1, ID-007 / COM-008).**
   - The 2027-02-26 cutoff applies to the direct OpenAI API.
   - The Azure Foundry `gpt-4o-transcribe-diarize` route runs to 2027-04-15, and Microsoft names replacements for
     it.
   - OpenAI does name a replacement for diarize (`gpt-live-transcribe` or `gpt-transcribe`), but neither returns
     speaker labels.
4. **Privacy (report §3.4 / §3.6 #5).**
   - AWS: Transcribe content may be used to improve the service by default, opt-out via AWS Organizations
     (COM-001).
   - ElevenLabs: may train on content by default, with an account-level opt-out (COM-009).
   - Deepgram: in the Model Improvement Program by default, with a per-request `mip_opt_out=true` (COM-010).
   - Google Cloud STT: no logging by default; V2 coverage not stated (COM-016).
   - Gemini: the free tier cannot serve EEA/CH/UK users, and users must be 18+ (COM-003).
   - ElevenLabs and Cartesia free plans are non-commercial (COM-011).
5. **Changed facts:**
   - `elevenlabs/scribe_v2_realtime` native_diarization is `no`.
   - `google/chirp_2` diarization and language detection are `no`.
   - Rev, IBM LSM (max 6 speakers) and Deepgram diarization are `yes`.
   - `openai/gpt-4o-transcribe-diarize` streaming is `none`.
   - `openai/whisper-large-v2` is `open-source`, with the MIT vs Apache-2.0 label conflict handed to WS09.
   - Azure fast transcription has no documented diarization cap; batch is 240 min per file and real-time 240 min
     per session.
   - The Gemini Transcribe 1 strength is "low-cost", not "cheapest". Soniox stt-async-v6 at $0.10/h is the
     cheapest diarizing file route.

### Guidance for the fixer re-run (report and log only)

- **Do not redo the data edits.** Write a disposition row for each of the 56 findings. 53 can be marked APPLIED
  with a pointer to the data change already present. Apply the 3 report-only findings: COM-004, COM-008 and ID-004.
- **Update the report:**
  - Header counts: 43 records / 63 benchmark rows / 115 sources.
  - §2: count line and §2.1 table.
  - §2.2: ID-001/002/003, ID-006, ID-008, ID-013, ID-017, ID-018, ID-019, NUM-F17, NUM-F18.
  - §3.1–§3.5.
  - §3.6 #1–#5.
  - §4: rewrite C2, C4, C5 and C7, and add the contradictions the data already cites (C10, C11, C12, C15).
  - §5: gaps 1–9.
  - §6: VT-01, VT-04, VT-05 and VT-08 counts.
  - Add an "Audit corrections (WS10 2026-12-13)" section.
- **Overlapping findings to apply once:**
  - Azure add-on: COM-002 and NUM-F09.
  - Azure 240 min: COM-007 and NUM-F14.
  - Gemini tokens: COM-017 and NUM-F16.
  - Whisper licence: COM-013 and ID-016.
  - Scribe v3 dates: ID-012 and NUM-F13.
  - AssemblyAI legacy ids: ID-006 and NUM-F17.
  - Voicegain: ID-019 and NUM-F18.

### Changes made by the re-reviewer

- `data/partials/WS01A-models.json`, record `meta/muse-voice-transcribe-1.0`, field `notes`: corrected the
  benchmark cross-reference. It previously read "B-WS01A-014, B-WS01A-035 and B-WS01A-047"; 035 is an AssemblyAI
  row and 047 a Zoom row. It now reads "B-WS01A-014, B-WS01A-034 and B-WS01A-043", which are the three Meta rows,
  with a re-review tag. This is a single exact-string replacement, and the JSON was re-validated afterwards.
- No other edits were made to the report or the data files. The report rewrite is content work for the fixer stage,
  not a mechanical fix.

## Fixer pass A dispositions (re-run 2026-12-13)

- **Scope:** the 2 critical and 17 important findings in `data/audit/WS01A-findings.json`.
- **Minor findings also dispositioned (8):** COM-004, COM-008, NUM-F04, NUM-F06, NUM-F07, NUM-F12, NUM-F15 and
  NUM-F17. Each is either named by the task (COM-004, COM-008) or cited by a data note as a report contradiction
  (C2, C11, C15). The rest sit in report sentences this pass rewrote for an in-scope finding.
- **Left for pass B:** the other 29 minor findings. Their data corrections are already present, and report §7.2
  lists them as "report wording pending".
- **Starting state:** an earlier, interrupted fixer run had already made the data-file corrections (tag
  `[WS10 2026-12-13]`; 6 new records, rows B-WS01A-024..063, sources S-WS01A-078..115). This pass checked that each
  correction is present and did not apply any of them again. It renumbered or reused no ids.
- **This pass:** edited the report (`workstreams/WS01A-cloud-north-america.md`) and added §7 "Audit corrections
  (WS10 2026-12-13)". It made data edits only where noted in the last column.
- **Live re-checks this pass (2026-12-13):**
  - `dev.meta.ai/docs/speech-to-text` and `dev.meta.ai/docs/pricing-rate-limits`: HTTP 200, content confirmed.
  - Pipecat README (raw GitHub): HTTP 200, rows confirmed.
  - `docs.grok.com` (four URLs, plus the `docs.x.ai` redirect) and `developers.deepgram.com` (two URLs): HTTP 503
    each time, the same block-page pattern as ID-020. `x.ai/api`: HTTP 403. curl failed the TLS revocation check on
    every host, and that check was not bypassed.

| id | severity | lens | location | claim | verdict | disposition | evidence URL | change made |
|---|---|---|---|---|---|---|---|---|
| WS01A-ID-003 | important | identity | report §2.2 Zoom row; models.json (no record) | Zoom Scribe (Live) Not Independently Verified, so excluded | refuted | APPLIED | https://developers.zoom.us/docs/ai-services/scribe.md | **Data** (earlier run, present): records `zoom/zoom-scribe-en`, `-en-pro` and `-multilingual`, with sources S-WS01A-087..091; the re-reviewer confirmed the speech-configuration page live. **Report** (this pass): Zoom row moved from §2.2 to §2.1; added to §3.1, §3.2, §3.3 (price n/v, Build credits) and §3.4 (n/v). Live diarization is included in §3.6 #2. The hosted `whisper` option is noted with its revision not stated. |
| WS01A-ID-005 | important | identity | models.json elevenlabs/scribe_v2_realtime native_diarization | scribe_v2_realtime native_diarization = yes | refuted | APPLIED | https://elevenlabs.io/docs/overview/capabilities/speech-to-text | **Data** (present): `native_diarization` = no, with diarization_notes and a weakness entry; the re-reviewer confirmed the quote live. **Report:** §3.2 gains a scribe_v2_realtime row (diarization **no**, only v3 Live). §3.6 #2 says realtime diarization is v3 Live only. |
| WS01A-ID-006 | important | identity | models.json assemblyai/universal-3-5-pro deprecation_notes; report §2.2 Universal-Streaming and slam-1/best/nano rows | Universal-3.5 Pro has no dates; Universal-Streaming ids absent; slam-1/best/nano lifecycle unverified | corrected | APPLIED (also covers minor NUM-F17) | https://www.assemblyai.com/llms/models.md | **Data** (present): deprecation 2026-11-17 and the id collision with streaming (retires 2027-02-01) on universal-3-5-pro. universal-streaming-* (2027-02-01) recorded on stt-3-7-realtime. best/slam-1/nano deprecated and u3-* retired, with replacements noted. **Report:** §2.1 lifecycle cell updated. §2.2 rows rewritten with ids, dates and replacements. |
| WS01A-NUM-F10 | important | numbers | models.json google/gemini-transcribe-1 strengths[0] | "Cheapest diarizing cloud model found ($0.19/h)" | refuted | APPLIED | https://soniox.com/pricing | **Data** (present): strength reworded to "Low-cost diarizing file model (~$0.19/h; diarization <=15 min and <=8 speakers per request)". **Report:** never used the word "cheapest". §3.6 #2 and §7 name Soniox stt-async-v6 ($0.10/h) as the cheapest diarizing file route, tied with xAI batch at $0.10/h. |
| WS01A-COM-001 | important | commercial | models.json amazon/transcribe training_use, data_retention, regions_residency; report §3.4 AWS row; §3.6(5) | AWS AI-services opt-out policy n/v; AWS not listed among vendors that use customer audio | corrected | APPLIED | https://aws.amazon.com/service-terms/ | **Data** (present): training_use, data_retention and regions_residency carry §50.3 (default improvement use, out-of-region storage, Organizations opt-out, Medical and HealthScribe excluded, BYOK note); weakness added; source S-WS01A-105. **Report:** §3.4 AWS row rewritten. §3.6 #5 lists AWS under the opt-out model, with the BYOK friction note. The gap 5 opt-out item was removed (§5). |
| WS01A-COM-003 | important | commercial | models.json Gemini routes free_tier/training_use; report §3.3 free-tier column; §3.4 Gemini row | Gemini free tier available; paid-tier terms not read | confirmed-with-caveat | APPLIED | https://aistudio.google.com/docs/terms | **Data** (present): free_tier, training_use and data_retention on all three Gemini records carry the EEA/CH/UK paid-only rule, the limited-period abuse logging and the not-legal-advice hedge; a weakness adds the 18+ and business-use terms; source S-WS01A-104. **Report:** §3.3 free-tier cells on the three Gemini rows, §3.4 Gemini row, and §3.6 #5. |
| WS01A-COM-004 | minor | commercial | report §3.4 OpenAI row and §3.6(5) | "A user entering their own key appears compatible" | confirmed-with-caveat | APPLIED (minor, done in pass A because it is report-only and the task names it) | https://openai.com/policies/services-agreement/ | **Report only:** §3.6 #5 now says the case is not expressly addressed, that §3.3(g) could be read to cover server-side custody of a user's key, that on-device key storage with direct client calls is the safer pattern, and that this is not legal advice (WS09). The §3.4 OpenAI row already said "not expressly addressed" and was kept. The finding gave no evidence URL; the Services Agreement URL is the source the original report cites. |
| WS01A-ID-004 | important | identity | report §3.6 #2 | Native streaming diarization documented only for AssemblyAI, ElevenLabs v3 Live, Soniox, AWS, Azure | corrected | APPLIED | https://developers.deepgram.com/docs/diarization | **Report only:** §3.6 #2 list re-derived from the models JSON and ordered by streaming price with diarization: Soniox $0.12, Meta $0.18, xAI $0.20 (docs not re-read, caveat), ElevenLabs v3 Live $0.22, AssemblyAI $0.42, AWS $0.60, Azure ~$1.30. Deepgram Nova-3/Flux and Zoom Scribe Live are listed as priced n/v. Universal-3.6 Pro, IBM, Voicegain and Rev are excluded with reasons. Scribe v2 Realtime is added to the not-available list. The Deepgram evidence URL returned 503 to this pass, so the Deepgram entry rests on the verifier's and the earlier fixer's 2026-12-13 reads (S-WS01A-093). |
| WS01A-NUM-F01 | important | numbers | benchmarks.csv B-WS01A-011 | Cekura end-of-speech-to-final 86 ms; evaluator "Cekura (as reported by AssemblyAI)" | corrected | APPLIED | https://www.assemblyai.com/llms/models.md | **Data** (present): B-011 relabelled as AssemblyAI's own 12,460-call benchmark (vendor, Tier C, 86 ms vs 172 ms). New row B-032 holds the Cekura TTFS P50 of 47 ms. It is Tier B, not the D proposed, because it was re-read at benchmarks.cekura.ai (S-WS01A-100); the re-reviewer confirmed it live. **Report:** §3.5 states that 86 ms is AssemblyAI's own figure and describes Cekura with its tier caveat. |
| WS01A-ID-007 | important | identity | models.json Azure Foundry routes on OpenAI transcribe records; report §3.6 #1 | Azure routes have no lifecycle dates; OpenAI cannot be the speaker-attribution path after Feb 2027; no diarization replacement named | corrected | APPLIED | https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule | **Data** (present): per-version Azure GA and retirement dates in `deprecation_notes` on gpt-transcribe, gpt-live-transcribe, gpt-realtime-whisper, gpt-4o-transcribe, -mini, -diarize and whisper-large-v2; Preview-vs-GA and version-date conflicts preserved; source S-WS01A-096. **Report:** §3.6 #1 now says the 2027-02-26 cutoff applies to the direct OpenAI API, and gives the Azure retirement dates (diarize runs to 2027-04-15 with Microsoft-named replacements). §3.1 diarize row updated. New contradiction C13. Re-reviewer note kept: the lifecycle annotation in the Azure `model_identifier` belongs in `deprecation_notes` (merge step). |
| WS01A-COM-008 | minor | commercial | report §3.1 gpt-4o-transcribe-diarize row | OpenAI names no replacement for gpt-4o-transcribe-diarize | corrected | APPLIED (minor, done in pass A because it is report-only, the task names it, and it overlaps ID-007) | https://developers.openai.com/api/docs/deprecations | **Report only** (the data was already correct): §3.1 row and §3.6 #1 now say the named replacement is gpt-live-transcribe or gpt-transcribe, and that neither diarizes. |
| WS01A-NUM-F02 | important | numbers | benchmarks.csv B-WS01A-019; models.json soniox/stt-rt-v6 notes; report §3.5 independent evidence | Pipecat pooled WER (Agent 0.52%, Soniox 0.71%, Meta 0.73%, xAI 0.79%), metric "WER", Tier D second-hand | corrected | APPLIED | https://raw.githubusercontent.com/pipecat-ai/stt-benchmark/main/README.md | **Data** (present): B-019 rewritten in place from the primary README (semantic_WER_pooled 0.60%, LLM judge, CI note, Tier B, S-WS01A-098); rows B-042..B-058 added; stt-rt-v6 note says 0.73%. Re-checked live this pass: all quoted rows match. Tier B kept (open code and data, third-party run; A arguable). **Report:** §3.5 third-party evidence bullet rewritten with the full list, the not-a-meeting-benchmark caveat and the CI caveat. New contradiction C14 (second-hand vs primary). |
| WS01A-NUM-F03 | important | numbers | benchmarks.csv B-017, B-018, B-020, B-010; report §3.5 AssemblyAI bullets | Noise WER 4.15% / NEER 11.14% vs Soniox, condition only "streaming" | confirmed-with-caveat | APPLIED | https://www.assemblyai.com/benchmarks | **Data** (present): B-017 and B-020 conditions name the reference-derived keyterms; B-018 notes competitors at defaults; B-010 annotated as the default-settings value; new default row B-033 (NEER 13.16%). **Report:** §3.5 AssemblyAI bullet gives default and keyterm values and the like-for-like comparison with Soniox. New contradiction C12 (cited by the B-010, B-017 and B-033 notes). |
| WS01A-NUM-F04 | minor | numbers | benchmarks.csv B-012 condition; report §3.5 keyterm caveat | Keyterm caveat applied to the whole benchmarks page | refuted | APPLIED (minor, done in pass A because it is the same §3.5 sentence as NUM-F03) | https://www.assemblyai.com/benchmarks | **Data** (present): B-012 condition "all systems at default settings"; S-WS01A-035 note limits the caveat to the voice-agent tables. **Report:** §3.5 limits the keyterm caveat to the voice-agent tables and states that the English, FLEURS, code-switching and diarization tables are default against default. The medical-table caveat is not in the report. |
| WS01A-NUM-F05 | important | numbers | report §3.5 STT-3.7 batch cpWER/DER; benchmarks.csv B-003/004; report §4 | STT-3.7 batch cpWER 24.0% / DER 10.4% on "internal meeting/call eval" vs unnamed predecessor | confirmed-with-caveat | APPLIED | https://www.assemblyai.com/benchmarks | **Data** (present): B-003 and B-004 relabelled (internal sets not described; baseline Universal-3.5 Pro; diarizer shared since 2026-11-03); public-corpora rows B-024..B-031 added (STT-3.7, AWS, ElevenLabs Scribe v2, Deepgram Nova-3). **Report:** §3.5 gives internal vs public values, names the baseline and notes the statistical tie. New contradiction C10 (cited by the B-004 and B-025 notes). |
| WS01A-NUM-F06 | minor | numbers | report §4 C2 | C2 unexplained (DER "no published result" vs 16.7%) | corrected | APPLIED (minor, done in pass A because the B-035 note already cites "report C2 explained") | https://www.assemblyai.com/benchmarks | **Data** (present): B-034..B-038 Table 19 rows; the B-035 note says 16.7% is Universal-3.6 Pro Realtime. **Report:** C2 marked Explained with that root cause. |
| WS01A-NUM-F07 | minor | numbers | benchmarks.csv B-015 / B-023 notes; report §4 | Code-switching 6.67% vs ElevenLabs 8.32%; models.md 7.35% conflict not recorded | confirmed-with-caveat | APPLIED (minor, done in pass A because the B-015 and B-016 notes cite C11) | https://www.assemblyai.com/benchmarks | **Data** (present): B-015 labelled synthetic, with the 7.35% conflict noted; Miami rows B-039..B-041. **Report:** new contradiction C11 with both values and the Miami conversational datapoints. |
| WS01A-NUM-F15 | minor | numbers | benchmarks.csv B-WS01A-022; report §3.5 ElevenLabs bullet | Scribe v3 Live 44% lower semantic WER than v2 Realtime | confirmed-with-caveat | APPLIED (minor, done in pass A because the B-022 note cites C15) | https://elevenlabs.io/pricing/api | **Data** (present): B-022 note gives both figures. **Report:** §3.5 ElevenLabs bullet mentions the 43% figure; new contradiction C15. |
| WS01A-ID-001 | critical | identity | report §2.2 xAI row, §5 item 2; models.json (no record) | xAI grok-voice-transcribe-2.0 Not Independently Verified (docs.grok.com 503, x.ai 403), so excluded | refuted | APPLIED, with explicit caveat on doc-derived details | https://docs.grok.com/developers/model-capabilities/audio/speech-to-text | **Re-check:** HTTP 503 on four docs.grok.com URLs, the `docs.x.ai` redirect target and the pricing and release-notes pages (WebFetch, retried); x.ai/api returned HTTP 403. The exclusion is still refuted on independent evidence: the Pipecat primary README (re-read live this pass) lists `xAI / grok-voice-transcribe-2.0` measured through its live API (pooled 0.58%, TTFS median 1126 ms). The verifier and the earlier fixer run both read the official pages on 2026-12-13. **Data** (present): record `xai/grok-voice-transcribe-2.0` (S-WS01A-078..081, S-098); B-042. **This pass:** appended a caveat to the record `notes` saying prices, diarization, languages, release date and GA status were not re-read in a third pass. **Report:** xAI is in §2.1, §3.1–§3.4, §3.6 #2 (with the re-confirm caveat), §5 #2, §6 VT-01 and §7. **Open:** re-read docs.grok.com when reachable. |
| WS01A-ID-002 | critical | identity | report §2.2 Meta row; models.json (no record); B-WS01A-014 orphan | Meta muse-voice-transcribe-1.0: no STT model found, so Not Independently Verified and excluded | refuted | APPLIED | https://dev.meta.ai/docs/speech-to-text | **Re-checked live this pass (HTTP 200):** model id `muse-voice-transcribe-1.0`; `wss://api.meta.ai/v1/asr/realtime` and `POST /v1/asr/transcribe`; 25 languages with code-switching; PUSH_TO_TALK / ENDPOINTING / DIARIZATION modes, with diarization in realtime; turn-level timestamps only; 32 MB / 10 min files (WAV); 60-min sessions; 256 concurrent streams; $0.18/h, the same for streaming and file; no preview/beta/GA label. Also re-checked `dev.meta.ai/docs/pricing-rate-limits`: Standard-mode content is not used for training, Contributor mode is not available, ZDR is at parity. **Data** (present): record `meta/muse-voice-transcribe-1.0`, with lifecycle unknown kept (the Meta Model API launched as a public preview); B-014, B-034 and B-043 linked. **Report:** §2.1, §2.2 note, §3.1–§3.4, §3.6 #2/#3/#5, §5 #2, §7. |
| WS01A-ID-008 | important | identity | models.json deepgram/nova-3, flux-general-en; report §2.2, §5 item 1, §6 | Deepgram verified only from the SDK README; diarization, languages, lifecycle and other ids n/v | corrected | APPLIED (docs not re-readable this pass) | https://developers.deepgram.com/docs/diarization | **Re-check:** developers.deepgram.com returned HTTP 503 to this pass (diarization page and models overview) and to the re-reviewer, so the values rest on the verifier's and the earlier fixer's 2026-12-13 reads (S-WS01A-092..095). **Data** (present): `nova-3` diarization yes (batch and streaming; `diarize_model`; `diarize` deprecated), word timestamps, GA, languages; `flux-general-en` diarization yes (streaming); new record `deepgram/flux-general-multi` (confidence low); prices still n/v. **Report:** §2.1, §2.2 Deepgram row, §3.1, §3.2, §3.6 #2, §5 #1 and §6 VT-01/04/08 updated, each stating the 503 caveat. |
| WS01A-COM-002 | important | commercial | models.json microsoft/azure-transcribe price_notes; report §3.3 Azure row; §3.6(2) | Azure real-time diarization / LID add-on rate not visible | corrected | APPLIED (overlaps NUM-F09; applied once) | https://prices.azure.com/api/retail/prices?currencyCode=USD&$filter=armRegionName eq 'eastus' and productName eq 'Azure Speech' | **Data** (present): price_notes give $0.30/h per feature (meter "S1 Speech to Text Enhanced Feature Audio", mapping inferred), about $1.30/h with diarization and $1.60/h with diarization plus LID, and commitment-tier overages; the weakness text was updated. The re-reviewer confirmed the meter live. **Report:** §3.3 Azure row; §3.6 #2 Azure ~$1.30/h, placed last in the cost ordering; §5 #3 add-on rate removed from unknowns. |
| WS01A-NUM-F09 | important | numbers | report §3.3 Azure row, §3.6 Q2, §5 gap 3; models.json azure price_notes | Azure real-time add-on rate unknown | corrected | APPLIED (same correction as COM-002, applied once) | https://prices.azure.com/api/retail/prices?currencyCode=USD&$filter=armRegionName eq 'eastus' and productName eq 'Azure Speech' | See COM-002. The pricing-page URL (https://azure.microsoft.com/en-us/pricing/details/speech/) structure supports the inferred mapping; this is stated as an inference in the report and the data. |
| WS01A-COM-009 | important | commercial | models.json elevenlabs/* training_use; report §3.4 ElevenLabs row, §3.6(5), §5(6) | ElevenLabs training use not stated / n/v | corrected | APPLIED | https://elevenlabs.io/terms-of-use | **Data** (present): training_use on all four ElevenLabs records gives §4(d) default use, the §4(i) prospective opt-out, possible enterprise differences, the BYOK note and the contracting entities; sources S-WS01A-106 and -107. **Report:** §3.4 ElevenLabs row, §3.6 #5 opt-out list and BYOK note, §5 #6 (training gap and HQ jurisdiction closed). |
| WS01A-COM-010 | important | commercial | models.json deepgram/* training_use, data_retention; report §3.4 Deepgram; §5(1) | Deepgram retention / training use unverifiable (503) | corrected | APPLIED (docs not re-readable this pass) | https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program | **Data** (present): training_use (MIP by default, per-request `mip_opt_out=true`, BYOK can set it, price effect n/v) and data_retention (opted-out requests kept only for processing) on all three Deepgram records; source S-WS01A-095. The page returned HTTP 503 to this pass and the re-reviewer. **Report:** §3.4 has its own Deepgram row with the 503 caveat; §3.6 #5 and §5 #1 updated; pricing stays Not Independently Verified. |
| WS01A-NUM-F12 | minor | numbers | report §3.5 OpenAI bullet; S-WS01A-016 notes; §5 gap 8 | OpenAI FLEURS chart image-only and Whisper-only | refuted | APPLIED (minor, done in pass A because gap 8 was being rewritten for NUM-F02) | https://openai.com/index/introducing-our-next-generation-audio-models/ | **Data** (present): S-WS01A-016 note corrected; rows B-059..B-063 (2025-03-20 snapshots; 15-language means computed by WS10). **Report:** §3.5 OpenAI bullet and §5 #8 now describe the embedded chart data and the older-competitor caveat. |
| WS01A-NUM-F17 | minor | numbers | report §2.2 Universal-Streaming and slam-1/best/nano rows | Universal-Streaming ids absent; slam-1/best/nano lifecycle not verified | corrected | APPLIED (minor, same correction as ID-006, applied once) | https://www.assemblyai.com/llms/models.md | See the ID-006 row: the §2.2 rows now carry the ids, deprecation 2026-11-17, retirement 2027-02-01 and the named replacements. The data was already corrected. |

### Pass A summary

- **Rows written:** 27.
  - 19 critical or important findings: 18 APPLIED, plus ID-001 APPLIED with an explicit caveat on its doc-derived details.
  - 8 overlapping minor findings: all APPLIED.
- **Dispositions:** none REJECTED-WITH-EVIDENCE and none UNRESOLVED.
- **Report:** header counts are now 43 / 63 / 115.
  - §2–§6 corrected.
  - §4 gains C10–C15 (the data notes cite C10, C11, C12 and C15; C13 and C14 were added for ID-007 and NUM-F02) and an explained C2.
  - New §7 "Audit corrections".
- **Data edits this pass:** only the caveat appended to `xai/grok-voice-transcribe-2.0.notes`.
  - Validated with python -I: JSON parses; 43 unique model ids; benchmark and source headers match brief §4.3/§4.4; 17 and 9 columns on every row; all B-/S- cross-references resolve.
- **Open items (no critical finding is open without a caveat):**
  - ID-001: re-read docs.grok.com when the local filter allows. Prices, diarization, languages, release date and GA status rest on two 2026-12-13 reads.
  - ID-008 / COM-010: re-read developers.deepgram.com (503 again this pass). Deepgram pricing is still Not Independently Verified.
  - Pass B: 29 minor findings need their report wording updated (listed in report §7.2; data already corrected).

## Fixer pass B dispositions (2026-12-13)

- **Scope:** the 29 minor findings that had no row after pass A. Pass A's 27 rows (all 19 critical and important findings, plus 8 minor ones) were checked against the files and are not repeated.
- **Starting state:** the data corrections for all 29 findings were already present (tag `[WS10 2026-12-13]`) from the earlier interrupted run, so this pass checked each one and did not apply it again. The report already had pass A's §7. This pass edited the report wording that §7.2 had listed as "pending" and made the data edits named in the last column. No ids were renumbered or reused. New sources start at S-WS01A-116.
- **Live re-checks this pass (2026-12-13):**
  - `docs.grok.com/developers/model-capabilities/audio/speech-to-text`: HTTP 503 again (WebFetch). `developers.deepgram.com/docs/diarization`: HTTP 503 again. curl failed the TLS check (error 35), and that check was not bypassed.
  - Official vendor GitHub repositories, which were reachable, were used instead:
    - xAI (`xai-org/xai-sdk-ts`, `xai-org/xai-cookbook`).
    - Deepgram (`deepgram/deepgram-api-specs`, synced hourly from `developers.deepgram.com/asyncapi.yaml` and `openapi.yaml`; `deepgram/deepgram-python-sdk`).
  - Also re-read: `cartesia.ai/pricing`, the IBM `speakers.md` docs source, and the ElevenLabs STT capabilities page.

| id | severity | lens | location | claim | verdict | disposition | evidence URL | change made |
|---|---|---|---|---|---|---|---|---|
| WS01A-COM-007 | minor | commercial | report §3.6(3), §3.2 Azure row | Azure fast transcription limited to 240 min with diarization | unverifiable | APPLIED (overlaps NUM-F14; applied once) | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits | **Data** (present): `microsoft/azure-transcribe` long_form, diarization_notes, max_duration and weakness say batch 240 min/file and real-time 240 min/session, with no diarization cap for fast; the REST-reference conflict is noted. **Report** (this pass): §3.2 Azure row and §3.6 #3 rewritten; the REST-reference <2 h / <250 MB figure was added to C7. |
| WS01A-NUM-F14 | minor | numbers | report §3.6 Q3, §3.2 Azure row | Azure fast transcription limited to 240 min with diarization | unverifiable | APPLIED (same correction as COM-007, applied once) | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits | See COM-007. The claim was unsupported, not shown false. The report now gives only what the quotas page documents. |
| WS01A-COM-017 | minor | commercial | report §4 C5; models.json gemini-transcribe-1 price_notes | C5 partly explained: Transcribe models use a different tokenisation (~25 tokens/s) | corrected | APPLIED (overlaps NUM-F16; applied once) | https://aistudio.google.com/docs/pricing | **Data** (present): price_notes on all three Gemini records cite the 25 tokens/s and 175 tokens/min footnote and give the ~$0.19–0.22/h range for Transcribe 1. The estimates are flagged as vendor estimates, and the 3.5 Transcribe note says output includes thinking tokens. **Report** (this pass): C5 rewritten as Explained (estimation assumption). The §3.3 conversion basis on the three Gemini rows now says "vendor estimate" with the 32 tokens/s figure. |
| WS01A-NUM-F16 | minor | numbers | report §4 C5; models.json gemini-transcribe-1 price_notes | C5 'Partly explained': ~25 audio tokens/s inferred | corrected | APPLIED (same correction as COM-017, applied once) | https://aistudio.google.com/docs/models/gemini-transcribe-1 | See COM-017. The speech-density caveat (175 output tokens/min assumed; thinking tokens for 3.5 Transcribe) is in C5 and in the data. |
| WS01A-ID-011 | minor | identity | models.json mai-transcribe-2 / -2.5; report §4 C4 | MAI-Transcribe-2 release unknown; "MAI Transcribe-1.5" a typo/naming lag; no MAI streaming model; 100 h/day cap on 2.5 only | corrected | APPLIED | https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule | **Data** (present): mai-transcribe-2 release_date 2026-09 and lineage in deprecation_notes (MAI-Transcribe-1 retired 2026-09-15, replacement 1.5; 2-Streaming retired 2026-12-04). The 100 h/day quota is recorded as **conflicting sources** on both records: the MAI page says it covers all MAI-Transcribe, the quotas page says only 2.5. This is a caveat rather than the finding's "apply to both", because the quotas page (updated 2026-12-11) disagrees. 2.5 price_notes say 1.5 is a real model. **Report** (this pass): C4 rewritten (Partly explained; 1.5 real). §3.2 cap caveat on both MAI rows; §2.1 MAI-Transcribe-2 release date. §2.2 gains a row for MAI-Transcribe-1, 2-Streaming (both retired) and 1.5 (status n/v), which raises the candidate count from 116 to 119 (§2, §6). §5 #3 updated. |
| WS01A-NUM-F19 | minor | numbers | models.json mai-transcribe-2 price_notes; report §3.3 MAI-Transcribe-2 row | MAI-Transcribe-2 $0.54/h list; promo rate "not visible" | confirmed-with-caveat | APPLIED | https://azure.microsoft.com/en-us/pricing/details/speech/ | **Data** (present): price_notes say $0.54/h is the only meter and may be the promotional rate ending 2026-12-31, to be re-checked after 2027-01-01. The earlier run's re-query of the MAI Models meter returned HTTP 429. **Report** (this pass): §3.3 MAI-Transcribe-2 row carries the promo caveat; C4 and §5 #3 mention the post-promotion price gap. |
| WS01A-ID-009 | minor | identity | models.json google/chirp_2 release_date, native_diarization, language_detection | chirp_2 released 2025-01-27; diarization and language detection unknown | corrected | APPLIED | https://docs.cloud.google.com/speech-to-text/docs/models/chirp-2 | **Data** (present): native_diarization and language_detection = no. release_date = null rather than "GA by 2024-10-07", because the schema needs YYYY-MM(-DD) and the original GA date was not found; the GA-by date and the 2025-01-27 regional expansion are in deprecation_notes. Weakness added. **Report** (this pass): §2.1 Google row notes GA by 2024-10-07; §3.6 #2 lists Chirp 2 as having no diarization at all. VT-04 already said chirp_2 = no. |
| WS01A-ID-010 | minor | identity | models.json microsoft/azure-llm-speech lifecycle, release_date | lifecycle unknown; release_date null | corrected | APPLIED | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/releasenotes | **Data** (present): lifecycle GA, release_date 2025-11 (preview), and deprecation_notes cite GA in the 2026-05 release plus later releases. **Report** (this pass): §2.1 Microsoft row changed from "GA / unknown" to GA / GA. §3.1 LLM Speech row gives preview 2025-11, GA 2026-05, and the current "11-2026" version. |
| WS01A-ID-012 | minor | identity | models.json release_date for Gemini Transcribe 1 / Live 1 / 3.5, Scribe v3 / v3 Live | Release dates inferred ("2026-12") or null | corrected | APPLIED (overlaps NUM-F13; applied once) | https://aistudio.google.com/docs/deprecations.md | **Data** (present): gemini-transcribe-1 and -live-1 2026-12-10, gemini-3.5-transcribe 2026-08, scribe_v3 and scribe_v3_live 2026-11-09. **Report** (this pass): §2.1 Google row, the §3.1 Gemini Transcribe 1 and Scribe v3 rows, and §3.6 #4. |
| WS01A-NUM-F13 | minor | numbers | report §3.6 Q4; models.json scribe_v3 / v3_live / mai-transcribe-2.5 release_date | "Most new releases are less than two months old ... Scribe v3 and MAI-Transcribe-2.5 in this window" | confirmed-with-caveat | APPLIED | https://elevenlabs.io/docs/changelog | **Data** (present): Scribe v3 dates as in ID-012; mai-transcribe-2.5 release_date null with a note that it is not counted as recent. **Report** (this pass): §3.6 #4 rewritten ("about two months old or less"). It lists dated releases only, puts Ink 2 at the boundary, and drops MAI-Transcribe-2.5 (release date Unknown). |
| WS01A-COM-005 | minor | commercial | report §3.4 OpenAI row; models.json OpenAI routes data_retention | /v1/audio/transcriptions and /v1/realtime ZDR eligible; processing residency US and EU | confirmed-with-caveat | APPLIED | https://developers.openai.com/api/docs/guides/your-data | **Data** (present): data_retention and regions_residency on the OpenAI routes of gpt-transcribe, gpt-live-transcribe, gpt-realtime-whisper and gpt-4o-transcribe say ZDR needs approval (not self-serve), residency needs a sales-enabled org and is fixed per project, and under BYOK both depend on each user's own org. **Report** (this pass): §3.4 OpenAI row gets the approval and residency-eligibility caveats. §3.6 #5 already carried "ZDR needs OpenAI approval" and the BYOK point (pass A). |
| WS01A-COM-006 | minor | commercial | models.json openai/gpt-transcribe price_notes | 10% residency uplift applicability to gpt-transcribe not stated | corrected | APPLIED | https://developers.openai.com/api/docs/guides/data-residency | **Data** (present): price_notes give $0.297/h (gpt-transcribe) and $1.122/h (gpt-live-transcribe, gpt-realtime-whisper) by the published date rule. **Report** (this pass): the §3.3 gpt-transcribe and live rows show the residency prices; the §3.4 OpenAI row names the models the uplift does and does not apply to. |
| WS01A-COM-011 | minor | commercial | models.json elevenlabs/* and cartesia/* free_tier; report §3.3 free-tier column | ElevenLabs Free plan ~5 h / 4.5 h; Cartesia Free 20K credits | confirmed-with-caveat | APPLIED | https://cartesia.ai/pricing | **Data** (present): free_tier on the 4 ElevenLabs and 3 Cartesia records says non-commercial only and mentions the ElevenLabs OEM Terms. **Re-checked live this pass:** cartesia.ai/pricing says "Commercial use needs a paid plan, from $5 a month." **Report** (this pass): the §3.3 free-tier cells for ElevenLabs and Cartesia, and a new §3.6 #5 bullet on non-commercial free plans. |
| WS01A-COM-012 | minor | commercial | models.json cartesia/ink-preview, ink-whisper price_stream_usd_per_hour and price_notes | Ink Preview and Ink Whisper ~3 credits/s, ~$0.40/h (same as Ink 2) | unverifiable | APPLIED (as an explicit caveat; the price stays the assumed rate) | https://cartesia.ai/pricing | **Re-checked live this pass:** the plan table names only "Ink-2". The FAQ says "Ink speech-to-text: 3 credits per second of audio, or $0.40 per hour on the Scale plan", which is family-level and names no model. **Data** (present): price_notes on ink-preview and ink-whisper say the rate is assumed, Not Independently Verified. The $0.40 value was kept rather than nulled, because the family-level FAQ statement supports it. **Report** (this pass): the §3.3 Cartesia conversion basis states the assumption. |
| WS01A-COM-013 | minor | commercial | models.json openai/whisper-large-v2 license_weights | Whisper large-v2 weights licence MIT | confirmed-with-caveat | APPLIED (overlaps ID-016; applied once) | https://huggingface.co/api/models/openai/whisper-large-v2 | **Re-checked live this pass:** the HF API shows `license:apache-2.0` (cardData apache-2.0, not gated, lastModified 2024-02-29). **Data** (present): license_weights preserves the MIT (README, S-WS01A-114) vs Apache-2.0 (HF, S-WS01A-115) conflict for WS09; commercial_use yes and license_code MIT are kept. **Report** (this pass): §3.1 Whisper row and VT-06 now state both labels and the WS09 hand-off. |
| WS01A-ID-016 | minor | identity | models.json openai/whisper-large-v2 openness, license_weights | openness = open-weight; weights MIT | corrected | APPLIED (same licence correction as COM-013, applied once) | https://huggingface.co/api/models/openai/whisper-large-v2 | **Data** (present): openness = open-source, with a note giving the reason. **Report** (this pass): §3.1 Whisper row and VT-06 say open-source. |
| WS01A-ID-017 | minor | identity | models.json whisper-large-v2 Azure Speech batch route | Azure batch Whisper route listed as available; caveat only in price notes | confirmed-with-caveat | APPLIED | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/batch-transcription-create | **Data** (present): the route's model_identifier and price_notes say "likely retired for transcription since 2026-04-15, excluded from availability counts"; deprecation_notes repeat it. The route was kept, not deleted, per the retired/deprecated rule. **Report** (this pass): §2.2 Azure Speech batch Whisper row rewritten. |
| WS01A-COM-014 | minor | commercial | models.json ibm/watson-stt-lsm price_notes; report §3.3 last row; §5(7) | IBM Watson STT per-minute prices not available | corrected | APPLIED (overlaps ID-014 in §5 #7) | https://globalcatalog.cloud.ibm.com/api/v1/70680f1c-5493-4947-93ef-ba6076fdb4d1:us-east91078/pricing | **Data** (present): route prices are $1.27/h batch and stream, and price_notes give the 2.12 to 1.06 per 100 min tiers, with tier semantics and LSM applicability marked as inferred (S-WS01A-111/112). **Report** (this pass): §3.3 has its own IBM row (~$1.27/h first tier to ~$0.64/h, inference caveat), and IBM was removed from the n/v row. §5 #7 rewritten. |
| WS01A-ID-014 | minor | identity | models.json ibm/watson-stt-lsm version, native_diarization, languages | LSM ids not verified; diarization unknown; locale count unverified | corrected | APPLIED (+ pass B data addition) | https://raw.githubusercontent.com/ibm-cloud-docs/speech-to-text/master/models-large-speech-language.md | **Data** (present): version `model=<locale>` with 18 locales, native_diarization yes, max_speakers 6, languages 8 / 18 locales, confidence medium. **Re-checked live this pass:** `speakers.md` (lastupdated 2025-02-17): "up to six speakers"; "With the WebSocket interface, you can request interim results as well as speaker labels"; internally inconsistent on language coverage. **Data** (this pass): that WebSocket quote and the LSM caveat appended to `ibm/watson-stt-lsm.diarization_notes`; S-WS01A-110 note extended. **Report** (this pass): §2.1 IBM row (ids, medium confidence); new §3.2 IBM row; §5 #7. IBM now counts in §3.6 #2 (see the re-derivation note below). |
| WS01A-ID-013 | minor | identity | models.json rev/reverb native_diarization; report §2.2 Rev foreign-language row | Async diarization unconfirmed; foreign-language model not named | corrected | APPLIED | https://docs.rev.ai/_spec/api/asynchronous/reference.yaml | **Data** (present): native_diarization yes (async, on by default), with speakers_count / diarization_type notes; languages and price_notes name Reverb Foreign Language Transcription (57 languages, $0.30/h). **Report** (this pass): §3.2 Rev row (async yes / streaming no) and the §2.2 Rev foreign-language row. §3.6 #2 still excludes Rev from streaming (speaker-switch only), which is consistent. VT-04 already said Rev = yes. |
| WS01A-COM-015 | minor | commercial | report §3.4 Soniox row; models.json soniox/* regions_residency | Soniox residency US/EU/JP/IN (separate domains; no price difference stated) | confirmed-with-caveat | APPLIED | https://docs.soniox.com/stt/data-residency | **Data** (present): regions_residency on both Soniox records says residency is per project, region access needs approval, system data may leave the region, and the BYOK consequence. **Report** (this pass): §3.4 Soniox residency and BYOK cells. §3.6 #5 already said Soniox region access depends on each user's organisation (pass A). |
| WS01A-ID-018 | minor | identity | models.json soniox/stt-async-v6 deprecation_notes; report §2.2 Soniox row | v4 alias removed 2026-06-30; v4 ids already removed | corrected | APPLIED | https://docs.soniox.com/stt/models | **Data** (present): deprecation_notes on both v6 records say the v4 models were removed but the v4 ids alias to v5 (then v6). **Report** (this pass): the §2.2 Soniox row now covers v5 and v4, with the alias behaviour. |
| WS01A-COM-016 | minor | commercial | models.json chirp_3 / chirp_2 data_retention, training_use; report §3.4 Google Cloud STT row; §5(4) | Google Cloud STT data use and retention not verified | corrected | APPLIED | https://docs.cloud.google.com/speech-to-text/docs/data-logging | **Data** (present): training_use and data_retention on chirp_3 and chirp_2 give "no logging or training by default; opt-in discounted logging programme; V2 applicability not stated". **Report** (this pass): §3.4 Google Cloud STT row; Google Cloud STT added to the §3.6 #5 no-training-by-default group with the V2 caveat; §5 #4 narrowed. |
| WS01A-NUM-F18 | minor | numbers | report §2.2 Rev Whisper / Voicegain-Whisper row | Voicegain-Whisper is hosted Whisper with no revision stated | refuted | APPLIED (overlaps ID-019; applied once) | https://www.voicegain.ai/pricing | **Data** (present): the voicegain/omega notes say Voicegain-Whisper is "Hosted Whisper-Large-V3 plus Voicegain fine-tunes" (S-WS01A-113; /pricing now redirects to /developers), and omega languages = "6 (vendor)". **Report** (this pass): the §2.2 row was split. Rev Whisper keeps "revision not stated". Voicegain-Whisper is a fine-tuned large-v3 derivative and a WS01C/WS02 candidate. The finding proposed recording it as a route on openai/whisper-large-v3. That part was **not** applied, because a fine-tuned derivative is not the same model (brief §2 rule 5; ID-019 reaches the same conclusion). |
| WS01A-ID-019 | minor | identity | models.json voicegain/omega, voicegain/kappa; report §2.2 Voicegain-Whisper row | Ids "Omega"/"Kappa"; languages unverified; Voicegain-Whisper revision not stated | corrected | APPLIED | https://www.voicegain.ai/developers | **Data** (present): lowercase model_identifier values (omega marked inferred), Omega 6 languages, Voicegain-Whisper noted as a fine-tuned derivative. Kappa languages remain "Not verified". **Report** (this pass): §2.1 Voicegain row (lowercase ids, omega inferred, 6 languages) and the split §2.2 row. |
| WS01A-NUM-F08 | minor | numbers | benchmarks.csv B-008, -009, -012, -013, -014 subset / normalization | subset "undisclosed"; normalization "normalised" | corrected | APPLIED (data only; partly) | https://www.assemblyai.com/benchmarks | **Data** (present): B-008/009 subset "466 recordings, 83 h"; B-012 subset Common Voice + LibriSpeech clean/other (21,588 files); B-013/014 subset TED-LIUM + Rev16 + CALLHOME + team-meetings set; B-012/013/014 normalization "Whisper text normalizer (applied by AssemblyAI to all systems)". B-008/009 normalization stays `undisclosed`: they come from models.md, which states no normalizer. The re-reviewer judged this defensible, and so does this pass. **Report:** no change needed; the §3.5 wording already gives "466 recordings, 83 h" and does not claim a normalizer. |
| WS01A-NUM-F11 | minor | numbers | models.json openai/gpt-transcribe strengths[0]; microsoft/azure-transcribe strengths[0] | "Lowest OpenAI list price ($0.27/h)"; "Cheapest hyperscaler batch list price ($0.18/h)" | corrected | APPLIED (data only) | https://developers.openai.com/api/docs/pricing | **Data** (present): "Lowest-priced non-deprecated OpenAI file model ($0.27/h) ..." and "Joint-lowest hyperscaler batch list price ($0.18/h, tied with Google STT V2 dynamic batch) ...". **Report:** no change needed. A search found no "lowest" or "cheapest" price claim for OpenAI or Azure outside §7, and §3.3 already lists gpt-4o-mini-transcribe at $0.18/h and Chirp dynamic batch at $0.18/h. |
| WS01A-ID-015 | minor | identity | models.json openai/gpt-4o-transcribe-diarize streaming | streaming = native | corrected | APPLIED (data; report already consistent) | https://developers.openai.com/api/docs/models/gpt-4o-transcribe-diarize | **Data** (present): streaming = none; diarization_notes and notes say stream=true streams output for an uploaded file only. **Report:** already consistent. §3.1 says "batch only", §3.2 gives "yes / no", and §3.6 #2 excludes all OpenAI live models. No edit needed; §7 records it. |
| WS01A-ID-020 | minor | identity | report §1 tooling limits; §5 item 1 | Deepgram and docs.grok.com unavailable (HTTP 503) | corrected | APPLIED | https://developers.deepgram.com/docs/models-languages-overview | **Data** (present): the S-WS01A-074 and S-WS01A-078 notes record the 503s as a local filter. **Report** (this pass): a §1 tooling-limits bullet records the filter and the use of alternative official URLs. §5 #1 already said "local network content filter" (pass A). The evidence URL itself returned 503 to this pass, so the filter blocks it intermittently. That is consistent with the finding. |

### Pass B amendments to pass A rows (new evidence; the pass A rows above are kept as written)

| id | pass A disposition | pass B amendment | evidence URL | change made |
|---|---|---|---|---|
| WS01A-ID-008 | APPLIED | **Partly UNRESOLVED (Flux only).** `nova-3` batch and streaming diarization is confirmed by the official API spec. For **Flux** (`flux-general-en`, `flux-general-multi`) the sources conflict. The diarization page, as read by the verifier, lists "Streaming: Flux STT". The official `/v2/listen` AsyncAPI reference (synced hourly from developers.deepgram.com) and the Python SDK V2 `connect()` have no `diarize` / `diarize_model` parameter, and TurnInfo words have no speaker field. | https://raw.githubusercontent.com/deepgram/deepgram-api-specs/main/asyncapi.yml | **Data:** Flux ×2 `native_diarization` yes → **unknown**, with a "Conflicting sources" prefix on diarization_notes (the earlier note is kept) and a weakness entry. S-WS01A-119 and -121 added to source_ids. `flux-general-en.keyword_prompting` set to keyterm, per the spec. nova-3 notes cite S-119/120. **Report:** §3.2 Flux row; §3.6 #2 moves Flux to "Not counted (conflicting sources)"; §5 #1, VT-04, §7.1 and §7.3. |
| WS01A-ID-004 | APPLIED | **List re-derived again.** IBM LSM is added at ~$1.27/h (7th, before Azure ~$1.30/h). Pass A excluded it because "streaming applicability [was] not confirmed", but the IBM speakers doc says "With the WebSocket interface, you can request interim results as well as speaker labels", and the LSM doc does not exclude speaker_labels. Deepgram Flux was removed (see ID-008). xAI streaming diarize is now corroborated by official GitHub (see ID-001). Final order: Soniox 0.12, Meta 0.18, xAI 0.20, ElevenLabs v3 Live 0.22, AssemblyAI 0.42, AWS 0.60, IBM ~1.27, Azure ~1.30. Price n/v: Deepgram Nova-3, Zoom Live. Not counted: Flux (conflict), Universal-3.6 Pro (flag unknown), Voicegain (details n/v), Rev (speaker-switch only). | https://raw.githubusercontent.com/ibm-cloud-docs/speech-to-text/master/speakers.md | **Report:** §3.6 #2 and §7.3. **Data:** IBM `diarization_notes` (see ID-014). This list was checked against every models-JSON record with streaming = native and native_diarization yes or unknown. |
| WS01A-ID-001 (critical) | APPLIED with caveat | **Caveat narrowed, still open.** docs.grok.com returned HTTP 503 again (WebFetch, this pass). xAI's official GitHub was reachable: `xai-sdk-ts` generated types (generated from docs.x.ai speech-to-text.md) list `grok-voice-transcribe-2.0` (and `-1.0`), and `TranscriptionParams` has `diarize`, `keyterm`, `multichannel` and `redact`. The `xai-cookbook` meeting example opens `wss://api.x.ai/v1/stt` with `model=grok-voice-transcribe-2.0&diarize=true&interim_results=true`, and notes that interims carry no speaker labels. Prices, 38+ languages, release date and GA status are still not re-read. | https://raw.githubusercontent.com/xai-org/xai-sdk-ts/main/src/generated/voice.ts | **Data:** sources S-WS01A-116..118 added; xAI `notes` and `diarization_notes` appended; source_ids extended. **Report:** §3.6 #2 xAI entry, §5 #2, VT-01, §7.3/§7.4. |
| WS01A-COM-010 | APPLIED | **Detail added.** The official OpenAPI reference for `mip_opt_out` (default false) says "Refer to our Docs for pricing impacts before setting this to true". That confirms default participation and shows that opting out affects price; the amount is n/v. | https://raw.githubusercontent.com/deepgram/deepgram-api-specs/main/openapi.yml | **Data:** the sentence "Whether opting out changes the price: not verified" in the training_use of all three Deepgram records was replaced with the quoted wording; S-WS01A-120 added. **Report:** §3.4 Deepgram row, §5 #1. |

### Pass B summary

- **Rows written:** 29 (all minor). Dispositions:
  - APPLIED: 29, with COM-012 applied as an explicit "assumed rate, Not Independently Verified" caveat.
  - REJECTED-WITH-EVIDENCE: 0.
  - UNRESOLVED: 0 as whole findings.
  - Partial rejections inside APPLIED rows:
    - NUM-F18: the "route on whisper-large-v3" suggestion was not applied.
    - ID-011: the quota is recorded as conflicting rather than "applies to both".
    - ID-009: release_date is null rather than "GA by" text.
- **Amendments to pass A rows:** 4 (ID-008 partly UNRESOLVED for Flux; ID-004 list re-derived; ID-001 caveat narrowed; COM-010 detail).
- **Coverage:** all 56 findings in `data/audit/WS01A-findings.json` now have a row (pass A 27 + pass B 29; checked by script).
- **Report:** header counts are 43 records, 63 benchmark rows and 121 sources, and 119 candidates were considered (3 MAI lineage candidates were added to §2.2). The §7 heading is now "Audit corrections (WS10, 2026-12-13)", and §7.2 lists the pass B corrections instead of "wording pending". §7.3 holds the amendments and §7.4 the open items.
- **Data edits this pass:**
  - Sources S-WS01A-116..121 appended, and the S-WS01A-110 note extended.
  - Models: Flux ×2 `native_diarization`, `diarization_notes`, `weaknesses` and `source_ids`; `flux-general-en.keyword_prompting`; Deepgram ×3 `training_use`; nova-3 and xAI `notes`, xAI `diarization_notes` and `source_ids`; IBM `diarization_notes`.
  - Benchmarks: none.
- **Validation (python -I):**
  - JSON parses: 43 unique model ids, every record has identical keys.
  - The benchmark header (63 rows × 17) and the source header (121 rows × 9) match brief §4.3/§4.4 exactly.
  - Ids are contiguous, and every B-/S- cross-reference resolves. The only unused source is S-WS01A-076 (Tier D discovery).
  - Markdown tables in the report and this log have consistent column counts.

## Re-review verdict (final)

- **Re-reviewer pass:** 2026-12-13. This was a scoped WS10 re-review of fixer passes A and B, not a fresh audit.
- **Inputs:**
  - `data/audit/WS01A-findings.json` (56 findings).
  - This log, including the pass A and pass B tables and the pass B amendments.
  - The report's "Audit corrections (WS10, 2026-12-13)" section (§7).
  - The edited files: the WS01A report, `WS01A-models.json`, `WS01A-benchmarks.csv` and `WS01A-sources.csv`.
- **Supersedes:** the earlier "## Re-review verdict" (FAIL, incomplete fixer pass) and the re-reviewer note at the top of this file. Both described the state before fixer passes A and B and are now superseded.
- **Overall verdict: PASS.**
  - All 56 findings are dispositioned and reflected in the data and the report.
  - Both critical findings are corrected. ID-001 remains open only for a docs re-read, and it carries an explicit caveat.
  - No regressions were found. Two precision slips were fixed (see "Changes made by the final re-reviewer").

### Check results

| # | Check | Result | Notes |
|---|---|---|---|
| 1 | Every APPLIED item is reflected consistently in the report and the data | **PASS** | I checked every finding's proposed correction against the data fields it names: the model fields, route fields and benchmark rows in its `location` column. All data corrections are present and tagged `[WS10 2026-12-13]` or `[WS10 pass B 2026-12-13]`. The report reflects each finding in the sections that the §7.1 and §7.2 "Where" columns name.<br>Derived figures re-computed from the data all match the report: 43 records (41 dedicated-asr, 1 asr+diarization-service, 1 audio-llm); 63 benchmark rows (Tier C 44, Tier B 19); 121 sources; 8 low-confidence records (the VT-01 list matches exactly); 38 non-deprecated records, 30 of them medium or high confidence.<br>The §2.1 model ids match the JSON ids one to one. The §3.3 prices match every route price. I re-derived the §3.6 #2 streaming-diarization list from every record with streaming `native` and diarization `yes`/`unknown`. Its exclusions are consistent with the `diarization_notes`: Chirp 3 and Gemini 3.5 diarize batch/file only; Rev streaming has speaker-switch events only; Voicegain details are n/v; Cartesia, Universal-3.6 Pro and Flux are `unknown`.<br>One citation slip was fixed: C12 cited B-020 for the Agent's 11.14% NEER, but B-020's row value (11.33%) is the non-Agent Realtime variant. The 11.14% appears only in its notes. |
| 2 | Every REJECTED item's justification holds | **PASS (N/A for whole findings)** | No finding was rejected as a whole. I checked the partial rejections inside APPLIED rows:<br>• **ID-011:** the quota is recorded as conflicting rather than "apply to both". Re-checked live: the Azure quotas page (updated 2026-12-11) says "Only MAI-Transcribe-2.5 usage counts toward" the 100 h/day limit. The justification holds.<br>• **NUM-F18:** a fine-tuned Whisper-large-v3 derivative is not made a route on `openai/whisper-large-v3`. This is consistent with S-WS01A-113 ("Hosted Whisper-Large-V3 plus Voicegain fine-tunes"), brief §2 rule 5 and ID-019. It holds.<br>• **ID-009:** `release_date` is null rather than "GA by" text, because the schema requires YYYY-MM(-DD). The GA-by date is preserved in `deprecation_notes`. It holds.<br>• **COM-012:** $0.40/h is kept with an "assumed rate" caveat. That is one of the two options the finding itself offered. It holds. |
| 3 | No regression | **PASS** | See "File validation" below. No ids were deleted, renumbered or reused. All 43 model ids, B-WS01A-001..063 and S-WS01A-001..121 are present and contiguous. Every benchmark `model_id` resolves.<br>I re-verified the pass B data changes and new sources live:<br>• **S-WS01A-119 (Deepgram AsyncAPI):** the `/v2/listen` query parameters are model, encoding, sample_rate, eager_eot_threshold, eot_threshold, eot_timeout_ms, keyterm, language_hint, profanity_filter, numerals, redact, redact_usage, mip_opt_out and tag. There is no `diarize`/`diarize_model`, so the Flux `yes` → `unknown` change is justified.<br>• **S-WS01A-116..118 (xAI GitHub):** `voice.ts` lists `grok-voice-transcribe-2.0`/`-1.0` and says it is generated from the docs.x.ai speech-to-text.md page. `TranscriptionParams` has diarize, keyterm, multichannel and redact. The cookbook uses `wss://api.x.ai/v1/stt` with `diarize=true` and `interim_results=true`, and says "Interim results don't say who is speaking".<br>• **S-WS01A-110 (IBM speakers.md, lastupdated 2025-02-17):** "With the WebSocket interface, you can request interim results as well as speaker labels"; up to six speakers; inconsistent on language coverage.<br>• **IBM LSM doc (lastupdated 2026-06-29):** 18 locales / 8 languages; keywords and grammars not supported; speaker_labels not excluded.<br>Together these justify adding IBM to §3.6 #2 with its caveats. No new unsourced claims were found. |
| 4 | No critical finding left open without a caveat | **PASS** | **ID-002 (Meta): closed.** Re-checked live at `dev.meta.ai/docs/speech-to-text` (HTTP 200): `muse-voice-transcribe-1.0`; `wss://api.meta.ai/v1/asr/realtime` and `POST /v1/asr/transcribe` ("Both endpoints run the same model"); 25 languages with code-switching; `DIARIZATION` mode settable in the realtime handshake; turn-level timestamps only; 32 MB / 10 min / WAV; 60-min sessions; $0.18/h for both streaming and file; no preview/beta/GA label. The record and the report match.<br>**ID-001 (xAI): corrected, with one item open and caveated.** `docs.grok.com` STT and pricing pages returned HTTP 503 again; `docs.x.ai/...speech-to-text.md` returns 301 to docs.grok.com; a Bing query returned unrelated results. Existence, the model id, diarize on REST and WebSocket, and redaction are independently confirmed by xAI's official GitHub (re-read live) and by the Pipecat README. The caveat is in §3.6 #2, §5 #2, §7.1, §7.3, §7.4 and the record `notes`.<br>**Precision fix:** the verifier read only the STT and models pages (S-078/079; checked in the lens files' URL lists), and its proposal was "GA unverified, release date not found". The GA status and the 2026-09-17 release date come from S-081 (release notes), which only the earlier fixer run read. So they rest on **one** read, not two. Report §5 #2, §7.1 and §7.3 and the xAI record `notes` were corrected to say so. |
| 5 | Every finding in the findings file has a log row | **PASS** | Checked by script: all 56 `finding_id`s have exactly one disposition row (pass A 27 + pass B 29), with no extra ids. ID-001, ID-004, ID-008 and COM-010 also appear in the pass B amendments table, as intended. |

### File validation (python -I; json and csv modules)

- **`WS01A-models.json`**
  - Parses, as UTF-8 without BOM and with LF line endings.
  - 43 records, no duplicate `model_id`.
  - Every record has the same 36 schema keys. `local` is omitted, as the brief requires for cloud-only models. Every one of the 51 routes has all 21 route keys.
  - All enum fields and `release_date` formats are valid.
  - Every `source_ids` entry (record and route) resolves.
- **`WS01A-benchmarks.csv`**
  - The header exactly matches brief §4.3.
  - 63 rows × 17 columns; ids B-WS01A-001..063 contiguous; tiers C 44 / B 19.
  - Every `source_id` and every `model_id` resolves.
- **`WS01A-sources.csv`**
  - The header exactly matches brief §4.4.
  - 121 rows × 9 columns; ids S-WS01A-001..121 contiguous, no duplicates; tiers C 117 / B 3 / D 1.
  - All `source_type` values are allowed.
  - The only unused source is S-WS01A-076 (Tier D Bing discovery), which is acceptable.
- **Cross-references.** Every `B-WS01A-NNN` and `S-WS01A-NNN` cited in the models JSON, the benchmarks CSV, the report and this log resolves.
- **Markdown.** Every table in the report and this log has a consistent column count. The editor's Markdown style warnings (MD032, MD060) predate this pass and do not affect structure.

### Changes made by the final re-reviewer (small, mechanical precision fixes)

1. **Report §4 C12.** "NEER is 13.16% vs 11.14% (B-033, B-020)" now reads "NEER is 13.16% (B-033) vs 11.14% (Agent with keyterms, given in the B-020 notes; the B-020 row value 11.33% is the non-Agent Realtime variant)".
2. **Report §5 #2, §7.1 (ID-001 row) and §7.3 (xAI bullet).** They now say that prices and languages rest on two docs reads, while the release date and GA status rest on one (the earlier fixer's S-WS01A-081 read).
3. **`WS01A-models.json`, `xai/grok-voice-transcribe-2.0.notes`.** A precision sentence with the same content was appended, tagged `[WS10 final re-review 2026-12-13]`. No other field was changed. The JSON was re-validated afterwards.

The benchmarks CSV and the sources CSV were not edited.

### Remaining open items (carry to synthesis and merge; none blocks the PASS)

1. **ID-001 (xAI, critical, caveated).** Re-read docs.grok.com (STT, models, pricing and release-notes pages) when the local filter allows. Prices ($0.10 / $0.20 per hour) and 38+ languages rest on two reads. GA status and the 2026-09-17 release date rest on one.
2. **ID-008 (Deepgram Flux diarization).** Conflicting sources. The flag stays `unknown` until developers.deepgram.com/docs/diarization can be re-read. Deepgram prices, and how much opting out of the Model Improvement Program changes the price, are Not Independently Verified.
3. **Merge-step hygiene.** The lifecycle annotations in two `model_identifier` fields (the Azure Foundry diarize route and the Azure Speech batch Whisper route) belong in `deprecation_notes`.
4. **Other unverified items.** The other unverified items in "Open items (after fixer pass B)" above still stand: Zoom credit rate, MAI-Transcribe-2.5 price and date, MAI-Transcribe-2 post-promotion price, MAI-Transcribe-1.5 status, and the ElevenLabs absolute FLEURS figures.
