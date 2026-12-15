# Group review A (adversarial reviewer, attempt 1) — aa.json, oal.json, stress.json

Reviewed 2026-12-13. Every group in the three files was previewed with
`python -I scripts/derive_scores.py --groups data\scoring\groups --preview <group_id>` and, because the preview prints only the
chosen row per model, every selected row was also dumped (all fields) with a scratch script in `%TEMP%\scoring-reviewA`.
Checks per group: comparability of evaluator / dataset / subset / condition / normaliser / hardware / tier; outliers
(catalogued value more than 3x off the group median); direction and unit; relevance level; tags; tier-C mixing;
route policy with several rows per model; alias duplicates (catalog `alias_of` / `consolidate_with` / `resolves_to` /
`merge_hint` and `data/model-aliases.json`); composite + component double counting.

Status legend: FIXED = edited in the group file; KEPT = examined, no change needed; DOUBT = left for the coordinator.

## Defects fixed

(entries are added below as each edit is made)

### D1 — aa.json: WhisperX pipeline counted as a Whisper large-v3 hosting route (defect h / a) — FIXED

* Groups: `aa-agenttalk-wer-batch`, `aa-earnings22-wer-batch`, `aa-voxpopuli-wer-batch`, `aa-speed-10min-cloud`
  (and the chart-only `aa-wer-index-batch` for consistency).
* Evidence: B-WS03-301..305 have `model_id = openai/whisper-large-v3` but `model_revision = AA hostApiId=victor-upmeet/whisperx...;
  release=2023-02-26`, display 'WhisperX'. WS03 §4 C2 and the WS10 audit (WS03-N-15, APPLIED in the partial) say this is the
  WhisperX pipeline (VAD + batching + alignment, checkpoint not stated; README examples use large-v2), re-keyed to
  `m-bain/whisperx`, and that AA lists 7 Whisper large-v3 endpoints, not 8. `data/merge-report.md` records 0 row-level
  re-keys, so the merged CSV still files these rows under large-v3, where they entered the large-v3 median as an 8th "host".
* Edit: added `{"model_revision": "victor-upmeet/whisperx"}` to the `exclude` list of the five groups; rationale of
  `aa-agenttalk-wer-batch` and `aa-speed-10min-cloud` updated (x8 -> x7 hosts).
* Effect: whisper-large-v3 n=8 -> 7 routes. Medians: AgentTalk 3.388 -> 3.439, Earnings22 now 8.024 (Groq), VoxPopuli
  3.476, speed 95.15x (was the 82.9/95.2 midpoint). No other model changes.

### D2 — stress.json: Soniox stt-rt-v5 present twice in every Pipecat group (defect h) — FIXED

* Groups: `pipecat-semwer-pooled-stream`, `pipecat-ttfs-p50`, `pipecat-ttfs-p95` (scored), `pipecat-ttfs-p99`,
  `pipecat-turn-perfect-rate`, `pipecat-transcript-success-rate` (chart-only).
* Evidence: rows B-WS03-3293/3294/... carry `soniox/stt-rt-v4`, a catalogued (retired) record. Its catalog `merge_hint` and the
  row notes (WS10 ID-19) say stt-rt-v4 was removed 2026-06-30 and routes to stt-rt-v5, so Pipecat's 2026-11-23..26 'stt-rt-v4'
  run was served by stt-rt-v5 (semantic WER 1.00 vs 1.03; TTFS p50 280 vs 282 ms). The group therefore held stt-rt-v5
  under two catalogued ids. The AA groups already exclude this id for the same reason; the Pipecat groups did not.
* Edit: added `{"model_id": "^soniox/stt-rt-v4$"}` to the six groups' `exclude` (a new `exclude` list for
  `pipecat-transcript-success-rate`); rationale of `pipecat-semwer-pooled-stream` extended.
* Effect: one row fewer per group; best_g unchanged (v4 was never the best); v4 is retired, so no ranked model loses evidence.

## Groups examined, no change needed (KEPT)

68 groups reviewed: 22 in aa.json, 21 in oal.json, 25 in stress.json. Two defects were found and both are fixed (D1, D2).
After the edits, `--check` reports the same 20 problems as before. All of them are table files that do not exist yet,
plus `diar-overlap`, which matches no group. None of them is in these three files.

### aa.json

* Batch WER (AgentTalk, Earnings22, VoxPopuli) and speed:
  * Inside each group only the AA host/hardware string varies. Evaluator, subset, normaliser and harness are the same.
  * Hosts of one open-weight model use `median`. Proprietary models have one row each.
  * VoxPopuli (read parliamentary speech) is level 4. AgentTalk and Earnings22 are level 2.
* Streaming, partial and latency groups:
  * The rule is "the configuration of the best AA-WER Streaming Index row". I checked it against the index rows:
    * Universal-3.5: 4.018 vs 4.03.
    * Universal-3.6: 3.571 vs 3.853.
    * Cartesia: plain beats semantic.
    * Voxtral Realtime: 960 ms 3.345 vs 480 ms 3.569.
    * Nemotron: 1120 ms 5.355 is the best.
  * The latency groups use the same configuration, so each model's WER and latency come from the same configuration.
  * Partial WER has weight 0.5 under `wer-partial`, which is a different criterion from the final-WER `wer-stream`.
  * The Speechmatics VoxPopuli stream value of 9.2 is an outlier. It is a real result under the same conditions, not a
    condition mismatch.
* Composites are chart-only and their components are scored: the WER indices, the partial index, first-partial latency
  and the diarization index. Nothing is double counted.
* Diarization:
  * NOTSOFAR-1 and the proprietary set are separate level-1 groups on `diar-quality-batch`.
  * cpWER has weight 0.5.
  * Only the 5-8 speaker band feeds `diar-speakercount`. The 2 and 3-4 speaker bands are chart-only.
  * WDER and cpWER measure different things, so they are not the same metric counted twice.
* Directions and units are correct: WER is lower-better in %, speed is higher-better in x real time, latency is
  lower-better in ms.

### oal.json

* Community Evals per-dataset groups (tier B, pre-2026-06 era):
  * All 14 models have all 8 sets, including TED-LIUM.
  * The per-model mean of the 8 values equals the YAML average and the arXiv v4 snapshot. This shows the rows share one
    normaliser and one harness.
  * AMI and Earnings22 are level 2. The other six sets are level 4 (read, broadcast or lecture speech).
* `oal-arxiv-v4-shortform-avg-wer` excludes all 9 models whose per-dataset components are already in the CE groups. It
  therefore never counts a composite and its own components together.
  * It keeps B-WS02-012 (crisperwhisper, catalogued id), because the WS03 row B-WS03-1727 sits under an orphan id.
* The duplicate "(paper v4)" copies of the snapshot (WS02/WS07 evaluators) have values identical to the WS03 rows, and no
  group selects them, so they are not double counted.
* The multilingual rows are per-language averages (de/fr/it/es/pt). There are no per-dataset FLEURS/CoVoST/MLS components
  in the CSV, so there is no composite-plus-component issue. The cross-language "average" row is not selected.
* The RTFx groups all use the same A100 harness. The relevance split (long-form 2, multilingual 3, short-form 4) is
  plausible.
* The v1.18.0 relay groups are tier C and form their own groups. They are not mixed with the tier A/B snapshot.

### stress.json

* Coval stt-v3 and WildASR: one evaluator, one run, one row per model per condition. The pooled WER and the clean
  condition are chart-only, so no composite is scored. The tags of each condition match what it perturbs.
* Coval TTFS and TTFT probes:
  * p50 has weight 1 and p95 has weight 0.5.
  * TTFT is chart-only. It is time-to-first-token, not the time-to-final that the latency bands assume.
* Pipecat semantic WER:
  * The WS01A rows (B-WS01A-019/049/056) are the same Pipecat snapshot. They are mapped to the catalogued merged records
    (assemblyai-stt-3-7-realtime, gemini-3.5-transcribe).
  * The excluded WS03 copies (B-WS03-3209/3167/3223/3195) prevent duplicates.
  * The Gemini Transcribe Live 1 row (0.35, added 2026-12-10) uses the same commit b4bda70, the same judge revision and
    Pipecat 1.17.0.
* Pipecat p99, turn-perfect rate and transcript-success rate are chart-only.
* HALAS (hallucination 1.0, looping 0.5, WER chart-only), Lebryk and Silero: one row per model, one evaluator.
* Mistral Voxtral Realtime FLEURS-13 and MCV-12:
  * Tier C vendor rows from one harness, all at the 480 ms condition, with no independent rows mixed in.
  * Level 3 under `multilingual`.
* A cross-file scan found no row that feeds the same tag in two groups.

## Open doubts for the coordinator (DOUBT, not edited)

1. **Latency definitions differ across the three evaluators that feed `latency-stream-cloud`.**
   * Pipecat TTFS includes about 200 ms of VAD stop time. AA reports a mean. Coval reports p50/p95.
   * The board uses absolute bands, so models measured only by Pipecat are scored lower.
   * Pipecat p95 has weight 1.0, while Coval p95 has 0.5.
   * Options: align the weights, or treat Pipecat as a separate band offset. Either choice is a wiring decision.
2. **Streaming robustness feeds the batch boards.** The Coval WildASR groups carry `noise-robust`, `farfield`,
   `telephony` and `accent` as well as `robust-stream`. Their streaming measurements therefore reach the cloud-batch and
   noisy-meetings robustness criteria.
3. **Aliases are not applied and re-keys are not merged.**
   * No script applies `data/model-aliases.json`, and `merge-report.md` shows 0 row-level re-keys.
   * Rows under these orphan ids lose evidence:
     * microsoft/azure-speech-realtime -> azure-transcribe
     * smallestai/pulse -> smallest/pulse
     * gradium/speech-to-text -> gradium/default
     * rev/machine -> rev/reverb
     * sarvam/saaras:v4
     * mistral/voxtral-*-3-0
     * nyrahealth/crisperwhisper -> nyralabs (including its only RTFx row, B-WS03-1728)
     * assemblyai-stt-3-7-realtime-agent and gemini-3.5-transcribe-live in AA/Coval/Pipecat TTFS
   * The fix belongs in the merge or alias step, not in the group regexes.
4. **Two catalogued records for one vendor, and one unresolved identity.**
   * Coval `spacexai/grok-stt`: the catalog says to re-map it to grok-voice-transcribe-2.0, so the vendor has two
     catalogued records on the boards.
   * The reson8 `-realtime` ids are catalogued duplicates of rumble-2 / resonant-1.
   * Coval's "Rumble-2" (realtime-global) identity is unresolved, and it sets best_g in `coval-sttv3-wer-stream` (1.1).
   * The catalog needs to decide these. Removing the rows would discard real measurements.
5. **Possible judge bias in Pipecat.** The semantic-WER references and judge are Gemini-generated, so Gemini
   Transcribe Live 1 (the best, at 0.35) may have a same-family advantage. This is not proven, so the row is kept.
6. **Same audio scored twice.**
   * Coval stt-v3 and Pipecat score the same pipecat-ai audio in two `wer-stream` groups.
   * AA AgentTalk batch and AgentTalk stream both feed `overall-production`.
   * These are different evaluators or modes, not duplicate rows. Whether to down-weight one is a wiring decision.
7. **Debatable relevance levels (kept).** The long-form average is level 2 and includes TED-LIUM lectures. The speed
   groups are level 2/4.
8. **Unstated precision.** The v1.18.0 relay Nemotron RTFx row does not say BF16 or FP8. It is the "fastest published
   configuration".
9. **Median of two hosts is their mean.** The whisper-large-v2 speed median over 2 hosts is the mean of 31.9 and 2.18,
   which is 17.04. This is how the script defines the median, but the value lies far from both hosts.
