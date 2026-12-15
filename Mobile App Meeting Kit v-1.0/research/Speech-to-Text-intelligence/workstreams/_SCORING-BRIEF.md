# Scoring Brief — how sub-scores are produced (read before writing any scoring input)

Rankings are produced by two scripts, and **no agent ever types a score into a results table**:

1. `scripts/derive_scores.py` computes every criterion sub-score (0–10) from auditable inputs:
   comparison **groups** (benchmark rows), curated **tables** (a value per model, e.g. price), **checklists**
   (yes/no/unknown items per model) and documented catalogue **rubrics**.
2. `scripts/score.py` combines the sub-scores with the board weights (`data/scoring/boards.json`), renormalises over
   available criteria (missing ≠ 0), computes coverage, confidence and sensitivity, and writes
   `data/scoring/results.md|json`.

Method details: `01-research-plan.md` §8 and the header of `scripts/derive_scores.py`. Evidence tiers and id
conventions: `_AGENT-BRIEF.md`. Today is 2026-12-13.

## 1. Comparison groups (`data/scoring/groups/<family>.json`)

A **group** = rows of `data/model-benchmarks.csv` that are mutually comparable: **one evaluator, one dataset/subset,
one metric definition, one normaliser, one test configuration**. Values inside a group are compared; values from
different groups are never pooled or averaged as WERs (each group yields its own 0–10 sub-score, and sub-scores are
combined with the meeting-relevance weights below).

```json
{
  "tag_vocabulary": [],
  "groups": [{
    "group_id": "aa-earnings22-wer",            // unique, kebab-case, prefix = evaluator family
    "title": "Artificial Analysis — Earnings22-Cleaned-AA, final-transcript WER (batch)",
    "rationale": "why this group is comparable and what it measures for meetings (1-3 sentences)",
    "direction": "lower",                        // "lower" = lower value is better; "higher" otherwise
    "relevance_level": 2,                        // 1..4 (see §2)
    "weight_multiplier": 1.0,                    // optional; <1 to down-weight secondary evidence
    "expected_unit": "%",                        // rows with another unit are dropped and reported
    "route_policy": "median",                    // "best" | "median" (see §3); default "best"
    "tags": ["wer-batch"],                       // from the tag vocabulary below; >=1
    "include": [ {"evaluator": "^Artificial Analysis$", "dataset": "^Earnings22-Cleaned-AA$",
                  "metric": "^WER$", "condition": "non-streaming batch"} ],
    "exclude": [ {"condition": "diarization on"} ]
  }]
}
```

* A clause is an AND of regular expressions (case-insensitive, searched not anchored) on the CSV columns
  `benchmark_id, model_id, model_revision, dataset, subset, condition, metric, value, unit, lower_is_better,
  normalization, evaluator, hardware, eval_date, tier, source_id, notes`, or `"benchmark_ids": [...]` for explicit rows.
  `include` is an OR of clauses; `exclude` removes rows.
* **Validate every group before finishing** with
  `python -I scripts/derive_scores.py --groups data/scoring/groups/<your-file>.json --preview <group_id>`
  (prints each model's value, derived sub-score, whether it is catalogued, the chosen benchmark id and condition) and
  `--check` (use `--groups data/scoring/groups` — the whole directory — so tag names and duplicate ids are validated; ignore problems that concern other families' files) (reports mixed units, mixed metrics, several dataset/subset combinations per model, groups selecting no
  rows, non-numeric values). Fix every reported problem — usually by tightening the `include` clause. Inspect the preview:
  if one model has a value that is wildly off its peers, find out why (different split, normaliser, delay setting,
  gated config) and exclude or split it.
* Run `python -I scripts/derive_scores.py --inventory` to refresh `data/scoring/derived/benchmark-inventory.csv`
  (every distinct evaluator/dataset/subset/metric/unit/normalisation key with row counts, model counts and example ids).
* A group needs at least `min_models` (3) **catalogued** models (`model_id` present in `data/model-catalog.json`) to
  contribute. Rows whose model is not catalogued are ignored for scoring (they are reported as orphans).

## 2. Meeting-relevance levels (`relevance_level`)

| Level | Weight | Use for |
|---|---:|---|
| 1 | 1.0 | multi-speaker conversational **far-field / meeting** speech: NOTSOFAR-1, CHiME-6/7/8, AMI SDM/MDM, AliMeeting, AISHELL-4, meeting-like proprietary sets (e.g. AA-Diarization, Pipecat/Coval spontaneous multi-party) |
| 2 | 0.8 | conversational close-talk / telephony / earnings calls / spontaneous turns: AMI IHM, CALLHOME, Switchboard, Earnings-21/22, agent-style conversation sets |
| 3 | 0.6 | accented / multilingual / code-switching / stress-condition sets: FLEURS, Common Voice, EdAcc, WildASR perturbations |
| 4 | 0.3 | read or broadcast speech: LibriSpeech, SPGISpeech, TED-LIUM, GigaSpeech, VoxPopuli |

Pick the level from what the *dataset is*, not from how important the vendor claims it is.

## 3. Rules that keep groups honest

1. **No double counting.** Do not tag both a composite and its components (e.g. an "AA-WER Index" and the three
   datasets it averages; "mean over N datasets" and the N datasets). Prefer the components (finer relevance weights);
   use a composite only if its components are not published.
2. **One configuration per group.** Streaming vs batch, diarization on/off, delay setting (e.g. 480 ms vs 960 ms),
   language, English-only vs multilingual model, partial vs final transcripts → separate groups (or exclude).
3. **Normaliser.** Rows with different `normalization` strings are one group only if the normaliser is demonstrably
   the same (state why in `rationale`); a changed normaliser version (e.g. Open ASR Leaderboard 2026-06) = separate group.
4. **Vendor-run numbers** (`tier` C) may be grouped only with rows from the **same vendor-run harness**; tier C evidence
   is down-weighted automatically (factor 0.6). Never mix a vendor's self-benchmark with a third party's run in one group.
5. **Hosting routes.** When one model has several rows in a group because several hosts serve it (e.g. Whisper
   large-v3 on Groq/Together/DeepInfra), use `"route_policy": "median"` — `"best"` would cherry-pick the best host.
   Use `"best"` only when the extra rows are different configurations of the same product tier that a customer can pick.
6. **Retired / unverified models** are handled by the board eligibility rules in `boards.json`; you do not filter them.
7. **Latency groups** (`latency-stream-cloud`, `latency-stream-local`): use final-transcript latency measured from the
   end of speech; do not use batch wall-clock or RTFx. Cloud network latency and on-device latency are different tags.
8. **Speed groups** (`speed-*`): RTFx / speed factor / RTF converted to the *same direction* inside one group, one
   hardware class per tag: `speed-cloud` (API wall-clock), `speed-local-gpu`, `speed-local-cpu`, `speed-local-apple`,
   `speed-local-mobile`. Hardware strings must be comparable within a group; if hardware differs strongly, split.
9. **Evidence for diarization** (`diar-quality-batch`, `diar-quality-stream`, `diar-overlap`, `diar-speakercount`) uses
   DER/JER/WDER/cpWER/tcpWER groups; keep collar, scoring-region and dataset identical inside a group. DER numbers with
   collars 0 vs 0.25 s are different groups.
10. Mark groups you want to *chart only* with tag `chart-only` (they feed no board).

## 4. Tag vocabulary (what each tag feeds)

`wer-batch` (batch/offline accuracy; cloud and local boards), `wer-ondevice` (accuracy measured on-device with
quantised/runtime-specific builds), `wer-stream` (streaming final-transcript WER), `wer-partial` (partial-transcript
WER; weight_multiplier ≤ 0.5), `farfield` (far-field / distant-mic / meeting room), `noise-robust` (additive noise,
clipping, reverberation), `accent`, `telephony` (codec / phone-line / loudspeaker), `multilingual` (non-English or
multi-language WER/CER), `code-switching`, `longform` (long-audio stability), `hallucination`, `diar-quality-batch`,
`diar-quality-stream`, `diar-overlap`, `diar-speakercount`, `speed-cloud`, `speed-local-gpu`, `speed-local-cpu`,
`speed-local-apple`, `speed-local-mobile`, `latency-stream-cloud`, `latency-stream-local`, `robust-stream` (streaming
robustness), `energy-local`, `chart-only`. Board → tag wiring is in `data/scoring/groups/_board-criteria.json`.

## 5. Tables and checklists (`data/scoring/tables/<name>.csv` or `<name>.d/<shard>.csv`)

Several agents may write shards of the same table in parallel: each writes **only its own shard file**
`tables/<name>.d/<shard>.csv`. Header and rules per table:

* **Value tables** (`price-cloud-batch`, `price-cloud-stream`, `language-coverage`, `attribution-stream`, `diar-compute`):
  `model_id,value,tier,evidence,note`. `evidence` = source ids (`S-…`) and/or benchmark ids, `;`-separated. Leave a model
  out when the value cannot be established — never guess.
  * `price-cloud-batch` / `price-cloud-stream`: **effective list price in USD per audio hour** for the cheapest *pay-as-you-go*
    tier that offers what a meeting product needs from that model: transcription with word-level timestamps plus
    diarization **when diarization is sold as a surcharge** (add the surcharge). Exclude free tiers, trial credits,
    volume discounts and self-hosting cost. Convert currency at the ECB reference rate stated in the catalogue notes (cite it).
    Streaming and batch are separate tables. Use the catalogue route fields `price_batch_usd_per_hour`,
    `price_stream_usd_per_hour`, `price_notes`, and re-check the vendor pricing page for models you rank high.
  * `language-coverage`: number of languages the model officially supports for transcription (count only languages
    named on an official page; value = integer).
  * `attribution-stream`: documented capability of **streaming speaker labels** 0–6: 0 none; 2 speaker change/turn
    markers only; 4 streaming diarization with stable labels but ≤4 speakers or documented limitations; 6 streaming
    diarization documented with ≥8 speakers or `max_speakers` stated and stable labels. Official documentation only.
  * `diar-compute`: 0–10 for diarization systems (10 = runs faster than real time on a consumer CPU/mobile NPU with
    ≤1 GB RAM offline; 7 = laptop CPU real time; 5 = needs a consumer GPU; 3 = server GPU; 1 = cloud-only; evidence required).
  * `diar-overlap` (added 2026-12-14, wiring decision W13): documented **overlapping-speech handling** 0–6, official
    documentation, model card or the developer's paper only: 0 = documented one-speaker-per-segment/word output with no
    overlap detection, or documentation says overlap is not handled; 2 = overlap handled only heuristically or named as a
    limitation (e.g. overlapped speech assigned to the dominant speaker); 4 = overlap-aware model or pipeline documented
    (overlapped-speech detection, powerset/multi-label segmentation, EEND/Sortformer-style) **and** the output can contain
    overlapping speaker segments; 6 = the 4-level plus documented multi-talker transcription of overlapped speech (each
    overlapping speaker's words transcribed: serialized-output/multi-talker ASR or a separation front end), or an
    official overlap-region metric (DER/WER on overlapped regions) published by the developer. Leave the model out when
    no document says how overlap is handled. (No evaluator publishes overlap-region metrics for ≥3 catalogued models, so
    there is no measured overlap group; the 0–6 scale leaves room for one, as with `attribution-stream`.)
* **Side table `licence-openness`** (not scored; it feeds `data/overrides/zz-openness.json` via
  `scripts/apply_openness.py`): `model_id,openness,license_weights,license_code,tier,evidence,note`, one row per model
  with downloadable weights that the shard covers. Rule (brief §2 item 4): `open-source` only when the weights licence
  **and** the code licence are both OSI-approved (Apache-2.0, MIT, BSD-2/3-Clause, MPL-2.0, GPL/LGPL/AGPL, ISC) with no
  added field-of-use, attribution-of-use or other conditions; otherwise `open-weight` (CC-BY-*, CC-BY-NC-*, custom,
  community or "open model" licences, "Apache-2.0 with additional conditions", or a code licence that cannot be
  established). A click-through gate does not change the class (say so in the note). `license_weights` /
  `license_code` = the SPDX id or licence name as read, plus where it was read (HF API tag, LICENSE file, card).
* **Checklists** (`integration-cloud`, `integration-local`, `integration-diarization`):
  `model_id,item,status,tier,evidence,note`, `status` ∈ `yes|no|unknown|n/a`. Use **exactly** these item names:
  * `integration-cloud`: `ga_status`, `lifecycle_stable` (no announced retirement/deprecation), `sdk_and_docs`,
    `version_pinning`, `zero_retention_option`, `no_training_default`, `data_residency`, `byok_feasible`, `sla_or_status_page`,
    `compliance_attestations` (SOC 2 / ISO 27001 / HIPAA BAA / GDPR DPA documented), `long_audio_support` (≥2 h per request or documented chunking), `rate_limits_documented`.
  * `integration-local`: `licence_commercial_clear` (weights **and** code licence read; no non-commercial/field-of-use clause),
    `licence_redistribution` (bundling/redistribution in an app allowed), `ungated_download`, `offline_verified`,
    `no_default_telemetry` (yes only if no default network egress at inference or a documented switch removes it),
    `cross_platform_runtime` (≥2 of Windows/macOS/Linux/iOS/Android/browser documented), `quantised_artifacts`,
    `active_maintenance` (release/commit within 6 months), `long_form_support`, `word_timestamps`, `revision_pinning`,
    `multiple_runtimes` (≥2 independent runtimes/ports).
  * `integration-diarization`: `licence_commercial_clear`, `offline_verified`, `streaming_supported`, `speaker_limit_documented`,
    `overlap_handling_documented`, `no_default_telemetry`, `active_maintenance`, `sdk_or_api_maturity`, `ungated_download`
    (n/a for pure cloud services), `data_controls` (retention/training controls; n/a for local-only).
  A `yes` needs an official source (licence file, model card, vendor docs, changelog); `unknown` is the honest default.
  Each model needs at least 5 non-unknown items to receive an integration score.
  Evidence tier of an item = tier of its source (official documentation = C; independent verification = A/B).

## 6. Self-checks before you finish

* `python -I scripts/derive_scores.py --groups <your file or dir> --check` reports zero problems that concern your groups.
* Every group has a `rationale`, a `relevance_level`, `expected_unit`, and ≥1 valid tag.
* No two groups in your file (or anywhere in the directory) select the same rows for the same tag (double counting);
  check with `--preview` on neighbouring groups.
* Write files incrementally; your session can end without warning. Return a ≤300-word summary: groups created per tag,
  evidence you deliberately left out (and why), open doubts.
