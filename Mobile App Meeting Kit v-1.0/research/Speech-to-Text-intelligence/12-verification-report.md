# 12 — Verification Report: Review Stages, Audit Findings and Unresolved Limitations



**Date:** 2026-12-14 · **Deliverable:** 21, research audit findings (spec §17, §18) · **Basis:** the workstream audits (`workstreams/WS10-audit/`), the reconciliation and scoring reviews (`data/reconcile/`, `data/scoring/derived/group-review-*.md`, `data/scoring/tables/review-*.md`), `data/merge-report.md`, `data/scoring/results.json` and `results-noaa.json`, and the checks run for this report. This programme ran no benchmark, installation, device test or security audit, called no vendor API and gives no legal advice.

## Key findings

1. **The deliverable review (spec §17 Stage 1 specification review and Stage 2 evidence review of documents 02–11) was NOT run.** The user asked to finish immediately. Task RT-16 is `NOT RUN`. Nothing in this report is a Stage 1 or Stage 2 result, and documents 02–11 have no independent review. The only check on them is the light self-check in section 11: about 130 rank, score, range and count values cited in the drafts were compared with the results files, with 0 mismatches, plus 5 text-to-data discrepancies listed in 11.3.
2. **All 598 workstream-audit findings have a recorded disposition** (10 audits; 24 critical, 139 important, 435 minor): 577 applied, 1 applied in part, 2 rejected with evidence, 18 unresolved with a caveat. All ten re-reviews ended PASS, ACCEPTED or PASS with caveats. The audits are agent-run re-reads of public pages, not human peer review.
3. **The data layer was reviewed four more times after the audits:** the identity review (3 refuted decisions fixed), the conflict review (8 problems fixed), two scoring-group reviews (all 248 groups previewed; 2 defects and 3 relevance edits fixed) and five scoring-table reviews (58 row edits; no numeric error in 165 price rows).
4. **Validation tests VT-01 to VT-10: 4 done, 6 partial, 0 not done** (section 6). The largest gaps: no live callability, installation or offline test (VT-01, VT-02); lifecycle `unknown` on 22 records, including 6 ranked on cloud batch and its rank 1; and scoring maths recomputed by the scoring script and, for 14 composites, by this report, not by an independent implementation (VT-10).
5. **Integrity checks pass today:** 0 missing source ids, 0 display-name duplicates, `derive_scores.py --check` ends `problems: 0` (re-run for this report), and on all 13 boards, with and without Artificial Analysis (AA), no ranked model is leaderboard-only, retired or flagged non-distinct, and none lacks a required criterion.
6. **Artificial Analysis compliance is the most important open item before any sharing.** 1,684 of 6,580 benchmark rows (25.6%) are AA rows, not the 1,527 (23.2%) stated in document 09; 157 of them carry no internal-use tag. AA's Terms of Use section 3.3 (no scripted collection) conflicts with how the rows were gathered. The CSV that would ship in a zip holds these rows in tabular form, so the package is internal-use only until AA consents or the rows are removed (section 9).
7. **Table decisions W17 to W30: values applied for W17/W21, W18, W22, W27 and W30; the rest are open or superseded.** The open ones touch value-cloud (a Gemini row at G1 rank 3 that new customers cannot buy), two cost scores, two language bands and a BYOK and licence convention that counsel should settle (section 5.2).
8. **Outstanding verification work, in priority order, is in the last section.** First: run the §17 review on documents 02–11.

## Scope and evidence base

This report summarises what was checked at the data layer, what each check found and changed, and what was not checked. Evidence is the review logs listed above, re-read on 2026-12-14, plus scripts run read-only for this report (`derive_scores.py --check`, a recomputation of 14 composite scores, eligibility invariants over `results*.json`, and about 130 figure comparisons). Evidence tiers follow spec §18. A review by an agent of an agent's work is Tier C evidence about the work, not independent assurance.

## 1. What was verified, and what was not

| # | Layer | What was done | Date | Outcome | Evidence file |
|---|---|---|---|---|---|
| 1 | Workstream audits (WS10), 10 workstreams | Three verifier lenses (identity and lifecycle, numbers, commercial and legal) re-read public pages; a fixer applied corrections; a re-reviewer checked them | 2026-12-13 | 598 findings dispositioned; 10 final verdicts PASS, ACCEPTED or PASS with caveats | `workstreams/WS10-audit/*.md` |
| 2 | Identity review | Adversarial check of dedupe and orphan decisions, with a merge simulation | 2026-12-14 | PASS-WITH-FIXES | `data/reconcile/identity-review.md` |
| 3 | Conflict review | All 487 conflicts covered; 109 key decisions re-verified; 145 of 378 other decisions sampled | 2026-12-14 | PASS-WITH-FIXES | `data/reconcile/conflict-review.md` |
| 4 | Scoring-group reviews A and B | All 248 comparison groups previewed row by row (68 in review A, 179 in review B, 1 coverage group) | 2026-12-13 | 2 defects and 3 relevance edits fixed; doubts settled as W1 to W16 | `data/scoring/derived/group-review-A.md`, `group-review-B.md`, `data/scoring/wiring-decisions.md` |
| 5 | Scoring-table reviews, 5 | Structure, recomputation and live re-checks of every scoring table | 2026-12-14 | 4 PASS-WITH-FIXES, 1 PASS; 58 row edits | `data/scoring/tables/review-*.md` |
| 6 | Table decisions W17 to W30 | Coordinator applied the subset the reviewers had established live | 2026-12-14 | Values applied for 5 decisions; the others open or superseded | `data/scoring/tables/decisions-applied.md` |
| 7 | Merge integrity | `merge_data.py` checks | 2026-12-14 11:09 | 0 missing source ids, 0 name duplicates | `data/merge-report.md` |
| 8 | Scoring configuration | `derive_scores.py --check`, re-run read-only for this report | 2026-12-14 | `problems: 0` | `scripts/derive_scores.py` |
| 9 | Recomputation and figure check (this report) | 14 composites, eligibility invariants, about 130 cited figures | 2026-12-14 | 0 mismatches in rank or score; 5 text discrepancies | sections 7 and 11 |
| 10 | **Spec §17 Stage 1 and Stage 2 review of documents 02–11** | **Not run.** A review workflow was pre-written (`workflows/scripts/stt-review.js`) and not executed | | **Outstanding** | |
| 11 | **Fix and re-review loop** (spec §17 last paragraph) | **Not run** | | **Outstanding** | |
| 12 | Benchmark, installation, device test, security audit, live API call | **Never performed**, by design: this is a research programme that reports published evidence | | Not applicable | |

## 2. Workstream audits (WS10)

### 2.1 Results by workstream

Each audit file ends with a final re-review verdict. The totals are recomputed from the files.

| WS | Scope | Findings (critical / important / minor) | Claims checked | Dispositions | Final verdict |
|---|---|---|---|---|---|
| WS01A | Cloud ASR, North America | 56 (2 / 17 / 37) | 315 | 56 applied | PASS |
| WS01B | Cloud ASR, Europe and Asia | 61 (2 / 15 / 44) | 324 | 60 applied, 1 unresolved (NUM-F17; its vendor was later dropped) | PASS |
| WS01C | Open-weight hosts | 62 (6 / 13 / 43) | 552 | 58 applied, 1 applied in part, 3 unresolved (COM-023, COM-024, ID-025) | ACCEPTED |
| WS02 | Local ASR | 57 (0 / 16 / 41) | 934 | 56 applied (5 in part), 1 unresolved (N-16) | PASS with minor fixes |
| WS03 | Leaderboards and performance | 60 (4 / 15 / 41) | about 1,580 | 54 applied, 6 unresolved (COM-04, N-05, ID-14, ID-22, ID-26 and the dropped-host part of COM-12) | PASS with caveats |
| WS05 | Diarization | 66 (2 / 17 / 47) | 282 | 65 applied, 1 unresolved (NUM-09) | PASS |
| WS06 | Real-world audio | 67 (1 / 12 / 54) | 544 | 65 applied (10 modified), 2 unresolved (COM-F12, COM-F16) | ACCEPTED with follow-ups |
| WS07 | Datasets and multilingual | 58 (2 / 15 / 41) | 585 | 57 applied (6 modified), 1 rejected with evidence (ID-10) | PASS |
| WS08 | Edge runtimes and devices | 63 (4 / 12 / 47) | 375 | 61 applied (7 modified), 2 unresolved (COM-F07, COM-F17) | PASS |
| WS09 | Licensing, security, privacy | 48 (1 / 7 / 40) | 652 | 45 applied (2 in part), 1 rejected with evidence (N-08), 2 unresolved (ID-18, N-13) | PASS |
| **Total** | | **598 (24 / 139 / 435)** | **about 6,143** | **577 applied, 1 in part, 2 rejected, 18 unresolved** | |

Provenance caveats recorded by the re-reviewers:

- WS02: the fixer summary was null, so the re-reviewer reconstructed the disposition table from the edited files. The WS02 dispositions are therefore inferred, not fixer-declared. WS01A: the first fixer stage returned no summary and the re-reviewer's file says it is not a fixer log; the 56 dispositions come from later fixer passes A and B.
- WS03: the re-reviewer corrected the pass A totals to 17 applied and 2 unresolved (they had been logged as 16 and 3).
- WS08: the re-reviewer found and corrected one regression introduced by the fixer (F-WS08-N14).
- WS06: the re-review raised 7 new items (1 important cross-workstream conflict, RR-01, on WhisperX; 6 minor). None changes a ranking.
- Audit logs also name items about vendors since dropped (section 8). Those items are moot and are not carried forward.

### 2.2 Open evidence items carried into the report

None of these is resolved by assumption.

| # | Item | Source | State | Carried in |
|---|---|---|---|---|
| 1 | Sortformer weights licence: the Core ML conversion is tagged CC BY 4.0 with a v2.1 base, while NVIDIA's v2.1 card uses the NVIDIA Open Model License [S-WS08-099, S-WS05-006] | WS08 COM-F07 | Unresolved | 09 section 4; 10 |
| 2 | FlexML runtime and AMD `.rai` cache licences (whisper.cpp VitisAI path); QAIRT licence terms; NVIDIA Riva and NIM licensing | WS08 COM-F17 and two unlisted claims | Not Independently Verified | 09 section 4 |
| 3 | CHiME-6 licence: CC BY-SA 4.0 on OpenSLR against the legacy GBP 2,000 commercial terms | WS07 C13 | Conflict preserved | 09 section 6 |
| 4 | ETH "overall" DER of 11.2%: aggregation (pooled or per-sample) not stated by the paper | WS05 NUM-09 | Unresolved; written as "not verified as pooled" | 06 |
| 5 | California PC 632 primary text not retrieved; Picovoice Cobra engine terms not read | WS06 COM-F12, COM-F16 | Unresolved | 09 section 10 |
| 6 | WhisperX: the catalogue says `asr+diarization-service`, weights available, native diarization yes (conflict review F1, F2); the WS05 and WS06 report texts still carry the older labels, and document 10 part A labels it "Alignment" | WS06 RR-01 | Open | 06, 10 |
| 7 | NVIDIA licence drift: CC BY-NC, CC BY, NVIDIA Open Model License and OpenMDW-1.1 across one vendor family; the NIM page and its footer name different licences | WS08, WS09, table reviews | Preserved | 09 section 4 |
| 8 | Mistral Voxtral 3 Public Preview: no zero data retention, preview data may be used for training; ToS clause text (s4.2(d), s4.3) not read because the legal site was blocked | WS01B C-01 | Partly verified | 09 section 8 |
| 9 | Alibaba `qwen3-asr-flash`: goes offline 2027-03-01; purchases stop 2026-12-30 | WS01B ID-001 | Verified and applied | 05, 09 |
| 10 | Reson8 price: AA about USD 22.25 per 1,000 min (about USD 1.34 per hour) against the vendor's EUR 0.16 batch and 0.24 streaming per hour | WS03 N-05 | Unresolved | 09 |
| 11 | AA speed factor is a 7-day median on 10-minute files (sources conflict); AA has no diarization-inclusive prices | WS03 ID-26, COM-04 | Unresolved with caveat | 03, 07 |
| 12 | MAI-Transcribe-2.5 price and release date; MAI-Transcribe-2 post-promotion price (re-check after 2027-01-01); MAI-Transcribe-1.5 status; Zoom Scribe build-credit rate | WS01A open items 4, WS03 ID-14 | Unverified | 03 (rank 1 on A has no verified price) |
| 13 | Google `chirp` v1 and `latest_long` still current? | WS03 ID-22 | Unresolved | 03 |
| 14 | Nemotron relay variant behind B-WS02-082 to -085 | WS02 N-16 | Unresolved | 04 |
| 15 | DeepInfra and Prime Intellect: policies and availability of 14 catalogued routes | WS01C COM-024, ID-025 | Unresolved | section 8 |
| 16 | Lifecycle dates to track: OpenAI `whisper-1` and `gpt-4o-transcribe` family shutdown 2027-02-26; Mistral Transcribe 2 deprecated 2026-10-31, retires 2027-04-30; Gemini 2.5 Pro shut down 2026-12-01; Gemini 2.0 Flash shut down 2026-06-01; Gemini 3.6 Flash retires 2027-01-28; Soniox v5 removed 2026-12-15 (then v6); Rev fusion deprecated 2026-08-20 | WS01A, WS01B, WS03 | Dates verified on vendor pages; will go stale | 03, 05, 09 section 13 |

## 3. Identity and conflict reconciliation reviews

| Review | Scope and method | Verdict | Defects found and fixed |
|---|---|---|---|
| Identity review (WS12) | Alias, re-key, new-record and orphan decisions. A merge simulation compared every canonical record touched by a WS12 alias before and after, overrides included; structural checks across the alias, re-key and override files; decisions re-read against primary pages on 2026-12-14 | PASS-WITH-FIXES | R1 one merge (a record since dropped) would have replaced 8 fields of the verified record with older values; R2 one MOSS orphan id should have been aliased; R3 two route `streaming` values were not allowed enum values (set to null). R4 (canonical-id convention for 4 ids) was logged, not changed |
| Conflict review (WS12) | 487 conflicts on 42 models: coverage matched line by line; 109 category, lifecycle, licence, openness, weights and language decisions re-verified against primary pages; 145 of 378 other decisions (38%) sampled; consistency across shards | PASS-WITH-FIXES | 8 problems: 7 field values changed (WhisperX `weights_available` and `native_diarization`, Cohere Transcribe 2 Nano openness, Flux English `native_diarization`, Whisper large-v2 language count, Whisper large-v3 release date, a restored VibeVoice-ASR-Streaming fact) and 8 missing `license_code` values added |

After the merge, the catalogue holds 358 records (351 official-verified, 7 leaderboard-only). Residual issues named by the reconciliation summary, with their state today:

| # | Issue | State |
|---|---|---|
| 1 | Canonical ids that break the brief's id convention: `meta/omniasr_llm_7b`, `usefulsensors/moonshine-streaming`, `google/gemini-3-pro`, `google/gemini-3.6` | **Open**: a rename must remove the reverse aliases in the same edit |
| 2 | Records flagged `count_as_distinct_model: false` were still counted | **Closed** by W14: the 8 records that remain after the drop (10 when decided) are excluded from the counts and the boards; 0 are ranked (section 7.2) |
| 3 | The same datapoint counted twice under two evaluator strings | **Closed** by W15: 16 copies dropped through `data/drops/`; no scoring group held both |
| 4 | Row `model_revision` texts that merge hints requested are not applied (re-keys change only `model_id` and notes) | **Open** |
| 5 | Orphan rows: 47 rows on 16 ids, all documented leaves, except `facebook/wav2vec2-large-960h-lv60` (1 row), which needs a record | **Open**, 1 row |
| 6 | Whole-field overrides freeze `routes`, `strengths` and `weaknesses` on 20 records | **Open**: re-run a merge simulation whenever a partial that feeds them changes |
| 7 | Contradictions preserved on purpose: Gladia live diarization priced but with no documented parameter; AssemblyAI STT-3.7-Realtime DER in `models.md` but not on its benchmarks page; Zoom sync limit 100 MB against 300 MB; Whisper Hub tag Apache-2.0 against README MIT; Nemotron NIM page footer OpenMDW-1.1; Reson8 price; Qwen3-ASR punctuation from a template example only | **Preserved** |
| 8 | One openness rule catalogue-wide (70 open-source against 46 open-weight under permissive licences) | **Closed** by W16 (`scripts/apply_openness.py`; ambiguous records in `data/reconcile/openness-normalisation.md`) |
| 9 | `moss-transcribe-diarize` is `audio-llm` while `-pro` is `asr+diarization-service`; streaming `none` against `simulated` among siblings | **Open** |
| 10 | The WhisperX decision must reach the WS05 and WS06 report texts | **Open** (item 6 of section 2.2) |
| 11 | Field-conflict count: the merge report lists 681 conflict pairs on 59 models, and 5 of those 59 are records since dropped (27 of the 341 conflict lines printed). The WS12 logs account for 666 decisions. The other 15 pairs are not traced to a log line in this report | **Open**, low priority |

## 4. Scoring-group reviews and wiring decisions W1 to W16

Two adversarial reviewers previewed all 248 comparison groups (group review A: 68 groups in the AA, Open ASR Leaderboard and stress files; group review B: 179 groups in the diarization, AssemblyAI, multilingual and local files, plus 1 coverage group). Checks per group: comparability of evaluator, dataset, subset, condition, normaliser, hardware and tier; outliers; direction and units; relevance level; route policy; alias duplicates; composite double counting.

| Reviewer | Defects fixed | Doubts passed to the coordinator |
|---|---|---|
| A | D1: the WhisperX pipeline was counted as an 8th Whisper large-v3 host (now excluded; hosts 8 to 7). D2: Soniox stt-rt-v5 was present twice in every Pipecat group | Latency definitions differ across evaluators; streaming robustness feeds batch boards; aliases not applied to rows; two records for one vendor |
| B | Relevance levels made consistent across files: VoxConverse 4 to 3 (2 groups), MSDWild 2 to 3 (1 group) | Amazon Transcribe under two ids; Sortformer zero speaker-count dropped by the scorer; AMI IHM and SDM counted twice; AssemblyAI AMI microphone not stated; default-settings outliers kept; word-emission latency is not final latency; DER collar disagreement; proxy-only telephony group |

| # | Decision | State |
|---|---|---|
| W1 | Speed groups use the best host, accuracy groups the median | Applied in group files |
| W2 | p95 latency groups weighted 0.5, p50 1.0 | Applied |
| W3, W4 | Same audio scored twice (Coval and Pipecat WER; AMI IHM and SDM speaker counts): both weighted 0.5 | Applied |
| W5 | Latency scored with log2 relative to the best model within each evaluator group | Applied |
| W6 | Overall accuracy is the mean of the batch and the streaming source, so AA AgentTalk counts once | Applied |
| W7 | A measured zero on a higher-is-better metric is kept (score 0), not dropped | Applied in code |
| W8 | Coval perturbation groups that carry batch robustness tags kept | No change |
| W9 | Overlap criterion had no evidence | Superseded by W13 |
| W10 | Pipecat semantic WER references and judge are Gemini-generated (same-family advantage possible) | Caveat; carried in document 05 |
| W11 | AssemblyAI AMI microphone unstated; speed relevance levels | Caveat, kept as curated |
| W12 | AA speed include regex widened | Applied |
| W13 | Overlap criterion scored 0 to 6 from documented handling (120-row `diar-overlap` table) | Applied; absence of measured overlap evidence reported as a shortfall |
| W14 | `count_as_distinct_model: false` excluded from boards and counts (8 records remain after the drop) | Applied in `common.py` and `merge_data.py` |
| W15 | Same-datapoint copies dropped | Applied (16 rows) |
| W16 | One openness rule | Applied |

## 5. Scoring-table reviews and decisions W17 to W30

### 5.1 Table reviews

| Review | Scope | Method and live re-checks | Edits | Result | Main open items |
|---|---|---|---|---|---|
| Prices | `price-cloud-batch` (94 rows), `price-cloud-stream` (71) | All 165 rows recomputed from the quoted rate; 24 non-USD rows recomputed with ECB rates of 2026-12-11 (USD 1.0820 per EUR) and matched to 4 decimals; 88 rows re-opened on the live vendor page (15 cheapest and 10 most expensive per table, plus every row that differs from its catalogue route field), and pages that cover several rows were checked for every row of that vendor | 0 | PASS: no numeric error | 12 policy items (P1 to P12), which became W17 to W24; stale catalogue route price fields flagged, not edited; the 102 planned pairs without a price row (76 batch, 26 stream) were each checked against the catalogue |
| Cloud checklist | `integration-cloud` (2,040 rows, 170 models, 12 items) | Structure; all 131 "yes" rows of the 47 models in any top 20 re-checked on official pages; seeded 59-row sample (seed 20261214) of the other 296 | 25 rows (21 unknown to yes, 2 yes to no, 1 yes to unknown, 1 note) | PASS-WITH-FIXES; top 20 of the four cloud boards unchanged | BYOK convention split; MAI-Transcribe compliance unknown; 6 models (1 since dropped) have fewer than 5 assessed items and get no integration score |
| Local and licence | `integration-local` (1,752 rows), `licence-openness` (159) | Hugging Face API for all 147 repos (licence, gating, revision); 36 GitHub repos; licence files and model cards read for Whisper, Moonshine, Voxtral and other records | 1 (`narcotic-sh/senko` licence unknown) | PASS-WITH-FIXES | Duplicate conformer record (fixed by W30); 24 Tier-D "yes" rows from community ports; licence terms read as clear that counsel should confirm (section 10) |
| Diarization tables | `integration-diarization` (1,220 rows, 122 models), `diar-compute` (110), `diar-overlap` (120) | All 1,220 checklist notes read item by item; every overlap score of 4 or 6 (31 rows) re-opened on the documentation | 29 edits in 19 shard files (7 overlap rows, 2 compute rows removed, 18 status changes, 1 evidence fix, 1 note) | PASS-WITH-FIXES | Cloud `licence_commercial_clear` convention split; 12 off-anchor compute values kept with justification; serialized multi-talker ASR without timestamps has no rubric level |
| Coverage and attribution | `language-coverage` (258 models), `attribution-stream` (135) | All 59 rows above 50 languages recounted on the live page; 56 of 197 other rows (28%) recounted, weighted to band edges | 3 (2 added, 1 corrected) | PASS-WITH-FIXES; no value error that changes a band | Chinese-variety and Fulani counting convention; ambiguous attribution rubric wording; 8 pipeline-based scores of 4 |

After every review, `derive_scores.py --check` reported `problems: 0`. Total row edits across the five reviews: 58.

### 5.2 Decisions W17 to W30: applied against open

The table-decisions workflow was stopped after about 25 minutes with no row edited. The coordinator then applied only the values the reviewers had already established live.

| Decision | Subject | State | Effect if still open |
|---|---|---|---|
| W17 | Word-timestamp rule for prices | **Part applied**: Linden-1 stream row added at USD 0.40 per hour. About 49 rows of models without word timestamps are not yet marked in their notes | None on scores |
| W18 | Google STT priced at the standard, not deferred, tier | **Applied**: `chirp`, `chirp_2`, `chirp_3`, `latest-long` 0.18 to 0.96 per hour | |
| W19 | Credit subscriptions on the marginal rate | **Open** for Gradium and iFLYTEK | Small cost-score change for 2 models |
| W20 | A tier new customers cannot buy has no price | **Open**: `google/gemini-2.5-flash-lite` keeps its price | It ranks 3 on value-cloud with AA and is provisional without AA |
| W21 | Dated promotions excluded | **Part applied** (Linden-1 at the regular rate). `google/gemini-3.6` is still priced at an offer valid until 2026-12-31 (about USD 0.25 per hour afterwards) | Its cost score is optimistic |
| W22 | Diarization surcharges follow current docs | **Part applied**: Gladia live 0.584 to 0.4653. `assemblyai/universal-streaming-english` (archived docs) and the Naver speaker meter are open | Attribution and cost for 2 models |
| W23 | Blocked-vendor rows kept on recorded evidence | **Superseded** by the user's decision to drop those vendors (section 8) for its blocked-vendor part; the Speechmatics discount item (P12) is not touched by the drop and is not recorded as applied | |
| W24 | Show table price beside the catalogue route price | **Applied in code**: `build_matrices.py` names W24; the catalogue is not edited | |
| W25 | BYOK feasibility convention | **Open** (Zoom, AmiVoice, Replicate, Cohere, fal, Reson8 `unknown`) | Under 0.15 points per model |
| W26 | Cloud `licence_commercial_clear` convention | **Open**; a counsel item regardless | Diarization integration score for Alibaba, Soniox, Tencent, Smallest, Google |
| W27 | Same route for price and checklist; senko licence | **Part applied** (senko to unknown). The `parakeet-tdt-0.6b-v3` route mismatch (price from one host, checklist from another) and the MAI-Transcribe compliance item are open | Small |
| W28 | ISO 639-3 language counting | **Open**: `qwen-audio-3.1` 59 to about 66, `intron/sahara-v2.5` 54 to about 60 | One band each, multilingual |
| W29 | Diarization residuals | **Open**: Live-1 overlap 4, `reverb-diarization-v2` has no overlap row, `picovoice/falcon` `offline_verified` | Small |
| W30 | `unknown/conformer-large-120m` is an alias | **Applied** | |

## 6. Research validation tests VT-01 to VT-10

Tests are defined in `01-research-plan.md` section 7. "Done" means the criterion holds for the whole catalogue on the evidence in the file named; "partial" means it holds with a stated gap.

| Test | Criterion | Status | What the evidence shows | Evidence file | Gap |
|---|---|---|---|---|---|
| VT-01 Cloud identity | Official page names the model or API id and it is callable today | **Partial** | 351 records official-verified; 7 leaderboard-only never count. The three cloud audits ended PASS or ACCEPTED; the identity review re-opened the official pages | `WS10-audit/WS01A.md`, `WS01B.md`, `WS01C.md`; `data/reconcile/identity-review.md` | "Callable today" was never tested: no API was called. Blocked sites (section 8) |
| VT-02 Local availability | Weights downloadable and a documented offline path | **Partial** | 139 local records official-verified (140 downloadable). Hub API checked for 147 repos on 2026-12-14. `offline_inference_verified`: documented 187, unknown 22 of the 209 local records | `tables/review-local.md`; `WS10-audit/WS02.md`, `WS08.md` | No model was installed or run offline. "Local" is not "offline" for several runtimes (telemetry, key checks; document 09 section 9) |
| VT-03 Comparable evidence | At least one measurement in a shared comparison group before a performance rank | **Done** | Each board has `required` criteria in `boards.json`. Recomputed today: no ranked model on any board, with or without AA, lacks one. Records without it are listed as provisional with the reason | `data/scoring/boards.json`, `results.json`; `derived/coverage-notes.md` | Rank 1 on a board can rest on one group (for example Moonshine Base accuracy) |
| VT-04 Native diarization | Official docs or reproducible evidence, otherwise "external only" | **Done** | Catalogue `native_diarization`: yes 120, no 188, unknown 19, not set 31 (components that are not ASR). WhisperX decision settled by the conflict review | `WS10-audit/WS05.md`; `data/reconcile/conflict-review.md` | Gladia live diarization priced but undocumented; AssemblyAI streaming DER absent from its benchmarks page |
| VT-05 Traceable numbers | Dataset, conditions, evaluator, date and URL for every number | **Partial** | 6,580 benchmark rows: every row has a source id that resolves; every source has a URL and an access date; every row has a tier. Tiers: A 425, B 3,119, C 3,028, D 8 | `data/model-benchmarks.csv`, `data/source-registry.csv` | 19 rows have no dataset, 17 no evaluation date, 12 no value (unpriced rows, never scored), 6 no condition; 1 source has the invalid tier text "official-docs" and 9 have tier "Unknown" |
| VT-06 Licence | Weights and code licence read on a primary source before "commercially usable" | **Partial** | 164 licence records (WS09 PASS); `licence-openness` 159 rows checked against the Hub API; one openness rule (W16) | `partials/WS09-licenses.csv`; `tables/review-local.md` | Sortformer, FlexML and `.rai`, CHiME-6 conflicts open; W26 convention open; no legal review (section 10) |
| VT-07 No duplicates | One record per underlying model; hosts are routes | **Done** | 0 display-name duplicates; 1 shared route (one Replicate legacy version hash serves three Whisper checkpoints, legitimate); 8 non-distinct records excluded; 16 same-datapoint rows dropped | `data/merge-report.md`; `data/reconcile/` | Zoom `zoom-scribe-en-pro` and `-v2.1` may be one callable id and are both ranked (documents 03 and 05 flag it) |
| VT-08 Lifecycle | Deprecation and retirement checked on the official changelog | **Partial** | 29 deprecated or retired records, 26 with a date in the notes; 0 retired models are ranked; deprecated models (up to 11 per board) are flagged and not recommended | `WS10-audit/*.md`; `results.json` | 22 records have lifecycle `unknown`, 6 of them ranked on cloud batch including rank 1; dates go stale (Soniox v5 removal is 2026-12-15) |
| VT-09 Counts | At least 30 cloud and 10 local verified models, or an explicit shortfall | **Done** | Cloud ASR official-verified, not retired: **155** (140 not deprecated) against 30. Local ASR official-verified: **139** (140 downloadable) against 10. Boards: A 60 ranked, C1 48, B 40, D 38 | `data/merge-report.md`; `results.json` | Shortfalls: C2 (local real-time) ranks 7 of 10; A without AA ranks 29 of 30 |
| VT-10 Maths | Scoring script recomputes every published score; sensitivity analysis run | **Partial** | `derive_scores.py --check` ends `problems: 0`. All scores come from `derive_scores.py` and `score.py`. Sensitivity: 2,000 Dirichlet draws (seed 20261212), stress weight sets, no-AA variant for all 13 boards. This report recomputed 14 composites and one sub-score exactly (section 7.3) | `scripts/derive_scores.py`, `scripts/score.py`, `data/scoring/results*.json` | No independent re-implementation of every score from raw rows. The Spearman rho between H0 and R1 weights exists for 5 boards only (0.818 to 0.976); the other 8 boards have no H0 weights |

## 7. Merge integrity and scoring checks

### 7.1 Counts (`data/merge-report.md`, 2026-12-14 11:09)

| Measure | Value |
|---|---|
| Models (one record per underlying model) | 358: dedicated-asr 226, audio-llm 56, diarization 26, preprocessing 17, asr+diarization-service 11, alignment 8, vad 8, os-engine 6 |
| Verification status | 351 official-verified, 7 leaderboard-only |
| Benchmark rows | 6,580, after 14 exact duplicates, 16 same-datapoint copies and 588 rows of dropped vendors were removed; 81 row re-keys applied |
| Sources (unique URLs) | 2,888; 0 referenced source ids missing |
| Records excluded | 21: 9 identity not found, 12 dropped (section 8) |
| Orphan benchmark rows | 47 rows on 16 ids, all documented leaves |
| Display-name duplicates | 0; 1 shared provider route (legitimate) |
| Routes | 271 routes on 173 records; 55 records have two or more routes |
| Field conflicts listed | 681 pairs on 59 models (see item 11 of section 3) |
| VT-09 spec counts | cloud 155 (not retired), 140 (not deprecated); local 139 |

### 7.2 Invariants recomputed for this report

A read-only script walked `data/scoring/results.json` and `results-noaa.json` for all 13 boards against the catalogue and `boards.json`:

| Invariant | With AA | Without AA |
|---|---|---|
| Ranked models missing a required criterion | 0 | 0 |
| Ranked models that are leaderboard-only | 0 | 0 |
| Ranked models with lifecycle `retired` | 0 | 0 |
| Ranked models flagged `count_as_distinct_model: false` | 0 | 0 |
| Deprecated models ranked (flagged, never recommended) | 8 on A, 6 on C1, 11 on O, 5 on F, 4 on D | 6, 3, 9, 5, 3 |
| Models with lifecycle `unknown` ranked | 6 on A, 2 on C1, 6 on O | 1, 1, 2 |

### 7.3 Light recomputation of scores

Each composite is the weighted mean of the sub-scores that exist, with the board's R1 weights renormalised over available criteria. From `results.json`, 9 composites were recomputed (MAI-Transcribe-2.5 and AssemblyAI-STT-3.7 on A, AirCaps on C1, Moonshine Base on B, Nemotron 3 Diarization on D, Scribe v2 on F, Zoom Scribe Pro v2.1 on E, Phonon-2 on desktop, Whisper large-v3-turbo on G1). From `results-noaa.json`, 5 more, one each on boards A, C1, D, O and server. **All 14 match the published score to 4 decimals.** One sub-score was also rebuilt from its groups: MAI-Transcribe-2.5 accuracy, ratios 9.09, 5.69 and 8.34 at relevance weights 0.8, 0.8 and 0.3 and tier factor 0.85, gives 7.54 (published 7.5397). This is arithmetic on the results files, not a re-derivation from raw benchmark rows.

### 7.4 Data hygiene items found while checking

| Item | Effect |
|---|---|
| 19 benchmark rows have no dataset, 17 no evaluation date, 12 no value, 6 no condition | The 12 empty values are unpriced rows and are not scored. The others weaken VT-05 for those rows |
| Source `S-WS13TABT33-002` has tier text "official-docs"; 9 sources have tier "Unknown" | Tier counts in the registry should be read with this in mind |
| One route on a retired model (`soniox/stt-rt-v4`) still names a dropped host, and appears in `drafts/generated/matrix-routes.md` | Remove in the next merge |
| Incidental mentions of dropped vendors remain in 59 benchmark-row notes, the text of 10 records and 12 lines of the results rationale text (as competitors in other vendors' comparisons) | Not rendered in the leaderboards; clean in the next merge if the drop must be total |
| The assembler adds the sentence "reviewed in the verification stages" to every multi-part document | Untrue until the review runs (11.3, D3) |

## 8. Blocked vendor sites and rows resting on recorded evidence

By the user's binding decision of 2026-12-14, research on Deepgram, Sarvam AI, xAI/Grok (SpaceXSI), Inworld AI and the Together AI host was dropped completely because their sites returned HTTP 503 from the research network, so their 12 records, 588 benchmark rows and routes were removed from the catalogue, the results and the generated tables.

The research network's corporate filter also blocked the sites below, which stay in scope. Their facts rest on the recorded evidence (verifier quotes and registry entries, mostly Tier C, or the Hugging Face side) and are marked "not re-verified 2026-12-14 (HTTP 503)". Fifteen catalogue records name an `HTTP 503` in their fields.

| Blocked site or host | Not re-verified | Rows and records resting on recorded evidence | Position in a ranking |
|---|---|---|---|
| `build.nvidia.com` (NIM pages) | Retirement dates of the hosted `canary-1b` endpoint [S-WS01C-053]; NVIDIA profile text; the Whisper and Parakeet NIM pages | `nvidia/canary-1b-flash`, `nvidia/nemotron-speech-streaming-en-0.6b` and other NVIDIA records that name an `HTTP 503`; the Hugging Face side was re-checked first-hand | `canary-1b-flash` ranks 14 to 17 on local boards |
| `modelscope.cn` | The original Paraformer vocab8358 checkpoint; the CAM++ licence (hence the `narcotic-sh/senko` licence set to unknown, W27) | 9 records mention ModelScope: Paraformer (3 records), FSMN-VAD, SenseVoice, 3D-Speaker and 3 Qwen audio-language records | None in a top 10 |
| `mistral.ai/news`, `trust.mistral.ai`, `legal.mistral.ai` | Voxtral Mini 3B release date; Voxtral 4B Realtime punctuation; Voxtral 3 preview ToS clauses s4.2(d) and s4.3; trust-centre compliance and retention items | Voxtral records, including the 3 Voxtral 3 preview cards [S-WS01B-027, S-WS01B-028, S-WS01B-029] | `voxtral-mini-4b-realtime-2602` ranks 33 on C1 (28 without AA) and 13 on F |
| `dev.meta.ai/models/muse-voice-transcribe` | The model page. The documentation pages (speech-to-text, pricing, models) were reachable and re-read | `meta/muse-voice-transcribe-1.0` | **Rank 3 on C1 (6 without AA) and rank 8 overall (with AA)**: the only record of this kind in a top 10 |
| `console.groq.com` and Groq legal pages | Training use and data residency of the Groq routes | 3 Groq routes (1 retired) | Not checked per route |
| DeepInfra, Prime Intellect, Fireworks, Novita | Prices (AA-listed only), terms, BYOK, training use and availability [WS01C COM-024, ID-025] | 14 catalogued routes (8 DeepInfra, 6 Prime Intellect); no route is recorded for Fireworks or Novita | Not checked per route |
| `poly.ai` | Dialog Owl 1.0 identity | `polyai/dialog-owl-1.0` (leaderboard-only) | Provisional only |
| OpenRouter, `ai.google.dev` (Gemma guide), the Zoom Scribe leaderboard Space on `hf.space` (its results dataset returned HTTP 401) | Availability and retirement notes | `liquidai/lfm3-audio-2b`, `liquidai/lfm3-omni-2b`, `google/gemma-3n` and `zoom/scribe_v1`. Other records (Kimi-Audio, Audio Flamingo 3, Parakeet CTC 0.6B, two Qwen audio-language records) also name an `HTTP 503` in their fields | Not ranked or provisional |
| `api.github.com` (intermittent during the last WS08 pass) | Some GitHub pages; read through a fetch fallback | Edge-runtime repository facts in WS08 | None |

## 9. Artificial Analysis terms: compliance items

| Item | Term | State | Action |
|---|---|---|---|
| Data Platform Terms v1.1 [S-WS03-040] section 1.7: internal use only | Applies to every AA row | 12 of the 13 generated leaderboard files carry the AA attribution and an internal-use notice (the multilingual board is identical with and without AA); a no-AA variant exists for all 13 boards | Keep the notice on every table and chart |
| Section 2.5: no product for third parties whose main purpose is benchmarking, ranking, comparison or model selection guidance without AA consent | Model-selection UX and presets | Document 11 lists the AA and the no-AA rank of every roadmap model. Whether the presets in document 10c use only the no-AA list was not checked here | Do not show AA numbers or AA-derived ranks in the app without AA's written consent and counsel review |
| Sections 2.3 and 2.4(c), (d): public citation only as brief attributed data points, not tabular or machine-readable; no raw data in a customer-facing product; no combining with third-party data into a dataset made available to third parties | Any release of the data package | `data/model-benchmarks.csv` holds 1,684 AA rows in tabular form, mixed with other evaluators' rows. The leaderboard tables carry AA rows too | **Internal use only. Do not pass the zip, the CSV or the AA tables to third parties** until AA consents or the rows are removed |
| Section 2.6(d): no ML training on the data | | Not applicable to this programme | None |
| Terms of Use [S-WS03-041] section 3.3: no software, "automated agents or scripts" to "strip, scrape, or mine data" from the site | How the rows were gathered (scripted page downloads, WS03) | **Conflict, flagged for counsel**; the programme could not undo it | Counsel review; AA written consent, or drop the AA rows and keep the no-AA variant |
| Row count | | **1,684 of 6,580 rows (25.6%)**: 1,527 WS03 rows tagged "COM-05 internal use only" plus **157 WS01C rows** (sources S-WS01C-077 and S-WS01C-079, evaluator "Artificial Analysis") with no tag. Document 09 reports 1,527 (23.2%); `wiring-decisions.md` says "about 34%", which equals 1,700 of the 4,990 WS03 rows at audit time, not the share of the dataset | Tag the 157 rows; correct document 09 |
| Scoring effect | | None: the no-AA variant removes rows by evaluator name, so the 157 untagged rows are excluded from it | None |
| Boards where AA matters most | | Cloud batch ranks 29 models without AA (60 with); diarization 21 (38); value-cloud 21 (47); overall production 53 (82); real-time cloud 34 (48). Local boards lose at most one model | Use the no-AA variant for anything shareable |

Primary pages: https://artificialanalysiscdn.com/legal/ProDataPlatformTerms.pdf and https://artificialanalysis.ai/terms-of-use. Neither is legal advice.

## 10. Counsel items

Every item below is an input for counsel, not a conclusion. "Clear" in a table means "no such clause found in the text read".

| # | Item | What is open | Source or file |
|---|---|---|---|
| 1 | Cloud competing-product and "internal business purposes" clauses | The `licence_commercial_clear` column treats them differently across vendors (W26 not applied). Scored "no": Alibaba, ByteDance, OpenMoss, Tencent, Smallest, Soniox, Zoom, ElevenLabs OEM terms, Modulate and pyannoteAI. Scored "yes": OpenAI, Speechmatics, AssemblyAI, AWS, Voicegain, Krisp, MiniMax, Rev and Cntxt. AssemblyAI's terms also bar competitive benchmarking, which touches protocol 07c | 09 section 8; [S-WS09-308] https://www.assemblyai.com/legal/terms-of-service |
| 2 | NVIDIA Open Model License | Guardrail-circumvention and patent-suit termination, revocability and Trustworthy AI terms were read as allowing commercial use; the licence also drifts between CC BY, CC BY-NC, OpenMDW-1.1 and this licence within one vendor family | [S-WS09-001] https://www.nvidia.com/en-us/agreements/enterprise-software/nvidia-open-model-license/ |
| 3 | VoxNexus Community License 1.0 | Registration for commercial use, "Powered by VoxNexus" attribution, and clause s6(c) barring "covert surveillance of individuals" even where lawful | [S-WS08-094] https://huggingface.co/voxnexusai/VoxNexus-ASR-en-24M-v1/blob/main/LICENSE |
| 4 | CC BY-NC weights and non-commercial training data | `canary-1b` (hosted endpoint retired 2026-11-23 [S-WS01C-053]), DiariZen (also the default diarizer of DiCoW), a Zipformer pair whose card changed from Apache-2.0 to CC BY-NC-4.0 on 2026-07-10 [S-WS11OPEN4-019]; what OWSM, Sortformer and DiariZen weights inherit from non-commercial data; CC BY-SA share-alike on fine-tuned weights (CHiME-6, AliMeeting, AISHELL-4, EdAcc) | 09 sections 4 and 6 |
| 5 | pyannote telemetry and offline claims | pyannote.audio 4.x sends telemetry by default (`metrics_enabled: true`, to `otel.pyannote.ai`; switch `PYANNOTE_METRICS_ENABLED=0`) [S-WS09-009]; pyannoteAI on-premises requires usage telemetry by contract [S-WS09-426]; Picovoice validates an AccessKey online. Offline operation is documented for most models and tested for none | 09 section 9; https://github.com/pyannote/pyannote-audio/blob/main/src/pyannote/audio/telemetry/config.yaml |
| 6 | Server-vault BYOK | Whether holding a user's OpenAI key in the app vendor's vault is a transfer under s3.3(g) [S-WS09-301] https://openai.com/policies/services-agreement/ ; the same pattern under pyannoteAI s9.1 [S-WS09-426] https://www.pyannote.ai/terms-of-use | 09 section 8 |
| 7 | Mistral Voxtral 3 Public Preview | No zero data retention; preview data may be used for training; clause text not read (site blocked) | [S-WS01B-027] https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-3-0/llms.txt |
| 8 | FunASR licence | A non-disparagement clause ends the licence; unilateral revision right | 09 section 2 |
| 9 | AA scraping and data terms | Section 9 above | [S-WS03-041] |
| 10 | Recording-consent law | California PC 632 primary text not retrieved | WS06 COM-F12; 10 part A |

## 11. Self-check of figures cited in the report

### 11.1 Method

About 130 values cited in the section files of 03b, 04, 05, 06a, 07b and 11 and in the table in 10c were compared with `data/scoring/results.json` (with AA) and `results-noaa.json` (without AA): ranks, scores to 2 decimals, rank ranges (p5 to p95), confidence labels, alternative-weight ranks, rank movements with and without AA, and the ranked and provisional counts for all 13 boards. Generated tables (`lb-*.md`, `matrix-*.md`) were not re-checked: they are copied by script. Document 02a (executive summary) was checked only for its 13-row board table (counts and Spearman values, all equal) and its A-board movements (Whisper large-v3-turbo 19 to 5, Nemotron 3.5 Transcribe 10 to 4, Parakeet TDT v2 20 to 6, and 42 of 60 rank ranges spanning 10 places or more, all equal to the results files). Document 02b was not checked.

### 11.2 What matched

| # | Section | Cited as | Board and variant | Results file | Match |
|---|---|---|---|---|---|
| 1 | 03b | MAI-Transcribe-2.5 rank 1, range 1 to 2 | A, with AA | rank 1, 1 to 2, score 8.5376 | Yes |
| 2 | 03b | Scribe v3 rank 4, MAI-Transcribe-2 rank 5, Zoom Pro v2.1 rank 6 (4 to 9, High) | A, with AA | 4, 5, 6; 4 to 9 High | Yes |
| 3 | 03b | Granite 3.3 8B 4 to 28, Whisper large-v3-turbo 8 to 30, Cohere 03-2026 10 to 29, Speechmatics Enhanced 10 to 26, Qwen3-ASR-1.7B 8 to 25, Nemotron 3.5 6 to 22 | A, ranges | all six equal | Yes |
| 4 | 03b | A without AA ranks 29 models | A, no AA | 29 ranked | Yes |
| 5 | 11 | Whisper large-v3-turbo 19, no-AA 5 (3 to 11); Scribe v2 3, no-AA 2 (2 to 2) | A, both | 19 and 5 (3 to 11); 3 and 2 (2 to 2) | Yes |
| 6 | 05 | C1 top four ranges 1 to 4, 1 to 4, 1 to 5, 3 to 6; Soniox rt-v5 rank 5; rt-v6 rank 15 | C1, with AA | equal | Yes |
| 7 | 11 | Gemini Transcribe Live 1: 9, no-AA 1 (1 to 6, High); AirCaps no-AA 2 (1 to 7, High); Zoom en-pro no-AA 3 (2 to 5) | C1, both | equal | Yes |
| 8 | 11, 05 | Nemotron 3.5 ASR Streaming rank 1 (1 to 2); Whisper tiny 5, base 6, Vosk 7; 7 ranked | C2 | equal | Yes |
| 9 | 04 | Top ten order: Moonshine Base, Phonon-2, TheWhisper, Granite 5.0 470M, Moonshine Tiny, Whisper small, Whisper medium, Parakeet Ultra, Whisper tiny, Parakeet v3 | B, with AA | ranks 1 to 10 in this order | Yes |
| 10 | 04 | Whisper large-v2 19 to 7 without AA; Parakeet v2 14 to 8; Whisper medium 9, Ultra 10, tiny 11, v3 12; Voxtral Mini 3B provisional without AA | B, both | equal | Yes |
| 11 | 04 | Moonshine Tiny 5 to 8 and Whisper tiny 9 to 16 (accuracy-heavy), Whisper tiny 6 (footprint-heavy), Ultra 8 to 11 (privacy-heavy) | B, alternative weights | equal | Yes |
| 12 | 04 | Whisper base mobile rank 7; Whisper small and Moonshine Tiny swap 3 and 4 (accuracy-heavy); Whisper medium 3 (H0), 6 (R1) | Mobile | equal | Yes |
| 13 | 04 | Phonon-2 and Moonshine Base ranks 1 and 2, both ranges 1 to 2; ranks 1 to 9 identical without AA; Parakeet v2 15 to 10, Whisper base 10 to 11 | Desktop | equal | Yes |
| 14 | 11 | Whisper large-v3 22, no-AA 20 (15 to 23, High); large-v3-turbo 27, no-AA 23 | Server | equal | Yes |
| 15 | 06a | Nemotron 3 Diarization rank 1 (1 to 1); Sortformer v2 rank 2, v2.1 rank 6 (no-AA 5); community-1 8, no-AA 9 (7 to 11) | D | equal | Yes |
| 16 | 06a | AssemblyAI STT-3.7 rank 9, no-AA 8; Speechmatics Enhanced 14, no-AA 7; Scribe v2 21, no-AA 17 (15 to 17) | D | equal | Yes |
| 17 | 07b | Zoom Pro v2.1 9.00, AssemblyAI RT-Agent 7.59, Universal-3.5 Pro 7.35 | E | 9.0000, 7.5938, 7.3509 | Yes |
| 18 | 07b | No-AA moves: Gemini 3.5 Transcribe 10 to 12 (4.22 to 4.10), Scribe v3 Live 11 to 10, Soniox rt-v6 12 to 11, Pulse 17 to 18 (3.32 to 3.04), Scribe v2 Realtime 18 to 17; 4.22 and 4.21 at ranks 10 and 11 | E | equal | Yes |
| 19 | 07b | Scribe v2 9.45, AssemblyAI-STT-3.7 8.98, Whisper large 8.42; 17 Medium and 3 High; identical without AA | F | 9.4491, 8.9815, 8.4225; 17 and 3; identical | Yes |
| 20 | 03b, 11 | Whisper large-v3-turbo rank 1, range 1 to 1, High, in both variants | G1 | equal | Yes |
| 21 | 11 | Moonshine Base rank 1 (1 to 1, High) | G2 | equal | Yes |
| 22 | 11 | Scribe v2 2, no-AA 2 (2 to 4); Gemini Live 1 9, no-AA 3 (1 to 12 without AA); AirCaps 16 in both variants (8 to 28 without AA, 6 to 36 with AA) | O | equal | Yes |
| 23 | 10c | Ranked and provisional counts for 13 boards with and without AA (for example 82 to 53 and 78 to 107 on O; 60 to 29 and 74 to 105 on A) | All | equal on all 52 counts | Yes |
| 24 | 05, 11 | Spearman rho(H0, R1) 0.976 on C1, 0.962 on A | C1, A | 0.9764, 0.9620 | Yes |

Catalogue figures quoted in the drafts were also confirmed: 271 routes on 173 records, 55 records with two or more routes, one with 14; 155 and 139 verified models for VT-09.

### 11.3 Discrepancies found

None is a mismatch of a rank or a score. All five are between a text and the data or the process. Severity follows spec §17: impact on a reader who relies on the text. The files named are not changed here; they are reported to the coordinator.

| # | Severity | Where | Discrepancy | Impact | Action |
|---|---|---|---|---|---|
| D1 | Important | Document 09 (key findings and section 12) | States 1,527 of 6,580 AA rows (23.2%). By evaluator the count is 1,684 (25.6%); 157 WS01C rows have no internal-use tag | Understates AA dependence and leaves 157 AA rows untagged in the CSV | Correct the figure; tag the rows in the next merge (section 9) |
| D2 | Moderate | Document 11 (key findings 3 and 4) | Calls Moonshine Base and Moonshine Streaming "Low confidence". The results files give Moonshine Base Medium on B and mobile and High on G2, and the C2 models Medium | Confidence labels must come from the results files | Keep the results label and state the single-group reservation separately |
| D3 | Moderate | `scripts/assemble_docs.py` | Prefix of each multi-part document says the parts "were reviewed in the verification stages" | Implies a review that did not run | Reword the prefix |
| D4 | Minor | Document 10 part A, WhisperX row | Describes WhisperX as an alignment stage; the catalogue says `asr+diarization-service`, native diarization yes. Document 06a states the decision | Two labels for one record | Harmonise; the WS05 and WS06 report texts also still need the decision |
| D5 | Minor | `data/scoring/wiring-decisions.md` | W23 keeps rows of the dropped vendors on recorded evidence; the AA share reads "about 34%" | Stale after the drop; the 34% is the WS03 share | Annotate both |

## 12. Spec §17 Stage 2 issue categories: coverage at the data level

Spec §17 lists the issue types a Stage 2 reviewer must look for. This table shows what already covered each at the data layer. It is not a Stage 2 review of documents 02–11.

| Issue type | Covered at the data layer by | Not covered |
|---|---|---|
| Fabricated or incorrect model names | The identity lens of each audit re-read the primary page of each record; 9 records whose identity was not found were excluded; identity review | Whether documents 02–11 use catalogue names faithfully |
| Deprecated models | Lifecycle corrections in the audits; deprecated models flagged on every board (section 7.2) | 22 `unknown` lifecycles; dates change after 2026-12-14 |
| Duplicate underlying models | VT-07, merge checks, W14, W15 | Zoom two-id question |
| Incorrect benchmark comparisons | Group reviews A and B (2 defects, 3 relevance edits), W1 to W12 | Cross-evaluator differences remain by design: the groups never mix them |
| Misleading averages | W3, W4, W6 against double counting; NUM-09 pooled-DER caveat | A criterion is a weighted mean of group scores; some rest on one group |
| Unsupported performance rankings | VT-03 required criteria; provisional lists; rank ranges | Wide ranges: on A, 42 of 60 rank ranges span 10 places or more (document 02a) |
| Vendor bias | Vendor-run tables are Tier C; W10 caveat | AssemblyAI's own benchmark table is the only evaluator family for AssemblyAI-STT-3.7 (document 11); no independent re-run |
| Missing primary sources | 0 missing source ids; one URL per decision | Document 03b reports 7 rows on A that link a page about a different model and 4 that link a non-specific page (corrected URLs are in its section 2.4) |
| Unverified mobile compatibility | Device claims carry tiers and conditions (WS08 audit) | Only 4 of the 12 mobile-ranked models have speed evidence (document 04). No device test |
| Incorrect pricing | Price review: 165 rows recomputed, 0 numeric errors; W18 to W24 | Open W19 to W22; stale catalogue route prices are flagged, not edited |
| Security and privacy assumptions | Telemetry and offline readings are Tier B code reads (WS09 audit) | No security audit or traffic capture was performed |
| Unsupported licensing claims | `licence-openness` against Hub licence fields; WS09 audit | Section 10; no legal review |
| Speaker diarization versus speaker identification | Catalogue categories keep diarization-only, ASR-plus-diarization and alignment records apart; the attribution rubric scores speaker labels, not speaker identification | Not checked at document level |

## Limitations and open questions

- **No review of documents 02–11.** Their content has been checked against the data only by the self-check in section 11, which covered rank and count figures, not claims about capability, price text or licence wording.
- **Agent-run verification.** The audits, reviews and this report were produced by software agents reading public pages. They found and fixed many errors, which also shows that errors existed. Residual error is likely.
- **A snapshot.** Evidence dates run to 2026-12-14. Soniox v5 is removed the day after the research date, and the Alibaba and OpenAI lifecycle dates follow within weeks.
- **Blocked sites.** The facts in section 8 were not re-opened; the audit logs record that the filter was not circumvented.
- **No performance evidence of our own.** Every accuracy, latency and price figure is published evidence. The ranks are weighted syntheses of vendor and third-party measurements with stated sensitivity, not measurements.
- **Open question for the user:** whether the zip is for internal use only. If it is to go to anyone else, section 9 applies first.

## Outstanding verification work, in priority order

1. **Run the spec §17 review on documents 02–11** (Stage 1 specification compliance, Stage 2 evidence integrity, with an independent recomputation of the scores from raw rows for VT-10), then the fix loop. Nothing in the report has had this review.
2. **Resolve the AA compliance items before any distribution outside the team** (section 9): obtain AA's written consent or remove the AA rows and tables from anything shared; counsel on Terms of Use section 3.3; tag the 157 untagged AA rows; correct the count in document 09.
3. **Correct the five discrepancies in 11.3** (D1 to D5), including the assembler prefix that implies a review.
4. **Counsel review of the ten items in section 10**, beginning with the W26 competing-use convention, which changes the diarization integration score of several cloud models.
5. **Apply the open table decisions W17 to W29** (section 5.2) and re-run scoring, starting with W20 (the Gemini 2.5 Flash-Lite price that new customers cannot buy, value-cloud rank 3) and W21 (the Gemini 3.6 offer price that ends 2026-12-31).
6. **Re-check lifecycle on the release dates:** Soniox v5 removal 2026-12-15; Alibaba purchases stop 2026-12-30; Gemini 3.6 offer end 2026-12-31; MAI-Transcribe-2 price after 2027-01-01; OpenAI shutdown 2027-02-26; settle the 22 `unknown` lifecycles, MAI-Transcribe-2.5 first.
7. **Re-verify blocked sites when reachable** (section 8), starting with the Meta model page (rank 3 on C1) and `build.nvidia.com`.
8. **Close the open audit items in section 2.2**, beginning with the Reson8 price conflict, the WhisperX text harmonisation, the Sortformer licence and the CHiME-6 licence.
9. **Data hygiene:** the 15 conflict pairs not traced to a log line, the 19, 17 and 12 rows with missing fields, the invalid tier text, the one route that names a dropped host, the canonical-id convention for 4 ids, and the orphan `facebook/wav2vec2-large-960h-lv60`.
10. **Evidence this programme does not have, which gates product defaults:** the benchmark protocol in 07c on the team's own audio, installation and offline tests on target devices, and a security review of any component that is to run on user audio.

## Sources used

- **Artificial Analysis terms and data:** S-WS03-040, S-WS03-041, S-WS03-008, S-WS03-009, S-WS03-010, S-WS01C-077, S-WS01C-079.
- **Licences and privacy:** S-WS09-001, S-WS09-002, S-WS09-009, S-WS09-020, S-WS09-301, S-WS09-308, S-WS09-426, S-WS08-094, S-WS08-099, S-WS05-006, S-WS11OPEN4-019, S-WS11OPEN4-020, S-WS01B-027.
- **Prices and currency:** S-WS01B-001 (ECB reference rates, 2026-12-11).
- **Review and audit logs (files, not source ids):** `workstreams/WS10-audit/*.md`, `data/reconcile/identity-and-conflicts-summary.md`, `identity-review.md`, `conflict-review.md`, `data/scoring/derived/group-review-A.md`, `group-review-B.md`, `coverage-notes.md`, `data/scoring/wiring-decisions.md`, `data/scoring/tables/review-*.md`, `decisions-applied.md`, `data/merge-report.md`, `data/scoring/results.json`, `results-noaa.json`.
