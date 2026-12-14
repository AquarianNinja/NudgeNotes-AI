# Adversarial review: `integration-local` and `licence-openness` (all shards)

Reviewer: scoring-stage review agent. Date: 2026-12-14. Rules applied: `workstreams/_SCORING-BRIEF.md` section 5,
`workstreams/_AGENT-BRIEF.md` sections 2 and 3, `data/scoring/wiring-decisions.md` (W16).

**Result: PASS-WITH-FIXES.** 1,911 rows checked: 1,752 `integration-local` rows in 35 shards and 159 `licence-openness` rows
in 35 shards. One row changed (`licence-openness`, `narcotic-sh/senko`). `python -I scripts/derive_scores.py --check`
reports `problems: 0`.

## 1. Method

### Structural checks (all rows, scripted)

- **Plan coverage.** `_plan.json` lists 146 models for `integration-local` and 159 for `licence-openness`. Every listed
  model has rows, no shard has a model the plan does not list, and no shard agent skipped a model.
- **Headers.** All 70 shard files have the exact header: `model_id,item,status,tier,evidence,note` for the checklist and
  `model_id,openness,license_weights,license_code,tier,evidence,note` for the side table.
- **Item names and statuses.**
  - Every model has exactly the 12 `integration-local` item names, spelled as in the brief.
  - Status counts: yes 1,344, no 262, unknown 128, n/a 18. No other values.
  - Openness counts before the fix: open-source 83, open-weight 76.
- **Duplicates.**
  - No (`model_id`, `item`) pair appears twice, within a shard or across shards.
  - No `licence-openness` model appears twice. This matters because `apply_openness.py` silently keeps the last row.
  - No model is split across shards.
- **Evidence.**
  - All 3,699 `integration-local` evidence references resolve. So do all 667 `licence-openness` references.
  - They resolve to `data/source-registry.csv` (including `also_ids`), to `data/partials/WS13-tables*-sources.csv`, or
    to a benchmark id.
  - Every yes or no status has at least one evidence id.
- **Minimum coverage.** Every model has at least 5 non-unknown items.
- **Tiers.**
  - Six unknown rows have a blank tier (T05 1, T26 5). `tier_letter` reads a blank as U, and unknown rows are not
    scored, so they were left as they are.
  - 26 rows are tier D. 24 of them are yes for `quantised_artifacts`, `multiple_runtimes` or `cross_platform_runtime`,
    based on third-party ports (see 4(e)); the other 2 are unknown.

### Live re-verification (2026-12-14)

- **Hugging Face API** (`/api/models/<id>`). Fetched for all 147 Hugging Face repos behind the 148 Hugging Face-hosted
  records. Read: licence tags, `cardData.license`, `license_name` and `license_link`, `gated`, `lastModified`, `sha`,
  and the licence files in `siblings`. Scripted comparisons:
  - `license_weights` text against the Hub licence for every `licence-openness` row. Every Hub licence id is named in
    the row.
  - `ungated_download` against `gated`. All 133 Hugging Face-backed checklist models match: `gated=false` gives yes;
    `auto` or `manual` gives no (`coherelabs/cohere-transcribe-03-2026`, `google/gemma-3n` and both
    `voxnexusai/*` models).
  - Every `licence_commercial_clear` or `licence_redistribution` yes against the Hub tag. No yes sits behind an NC tag.
    Every yes behind a custom or "other" tag was read individually (see "Custom licences" below).
- **GitHub API** (`/repos/<repo>`, `/license`, `/commits`). 36 code repos: SPDX licence, `pushed_at`, archived state.
- **Licence files and model cards read**
  - `openai/whisper`: README ("Whisper's code and model weights are released under the MIT License") and LICENSE (MIT).
  - `moonshine-ai/moonshine` LICENSE. Only the legacy non-English, non-streaming models are under the Community
    License; English Tiny and Base and all streaming models are MIT.
  - Voxtral cards (Mini 3B, Small 24B, Mini 4B Realtime).
  - IBM Granite Speech cards: 4.0-1b, 3.3-2b, 3.3-8b and 5.0-470m.
  - Qwen3-ASR 0.6B and 1.7B cards.
  - GLM-ASR-Nano card.
  - Musci card. Its attribution request restates the Apache-2.0 notice terms.
  - omniASR-LLM-7B-v2 card ("Apache-2.0 (for the model and code)") and the omnilingual-asr LICENSE (Apache-2.0 after a
    copyright line).
  - distil-large-v3.5 card and the distil-whisper LICENSE (MIT).
  - Phi-4-multimodal LICENSE (MIT) and card.
  - Rumble-2-Flash LICENSE (Apache-2.0).
  - Qwen3-ASR and GLM-ASR LICENSE files (Apache-2.0).
  - Cohere Transcribe 2.0 card ("governed by an Apache 2.0 license"). The 03-2026 card is gated and was not readable
    anonymously; the row relies on the Cohere docs and blog, as its note says.
  - Vosk models page: the licence column says "Apache 2.0" for `vosk-model-en-us-0.22` and
    `vosk-model-small-en-us-0.15`.
  - AutoArk/open-audio-opd LICENSE via the API (the Apache-2.0 text; branch `master`).
  - LS-EEND/LICENSE in Audio-WestlakeU/FS-EEND (MIT; the repo root has no LICENSE).
  - NGC `titanet_small` API record ("covered by the license of the NeMo Toolkit", which is Apache-2.0).
  - diart `blocks/config.py` defaults (`pyannote/segmentation` and `pyannote/embedding`; both are MIT on the Hub).
  - Hub licence tags of the pyannote components: segmentation, segmentation-3.0 and embedding MIT;
    `wespeaker-voxceleb-resnet34-LM` CC-BY-4.0.
  - FunASR `MODEL_LICENSE` v1.1 and the FunASR README licence section ("Check the license shown on each model card").
  - The Fun-ASR README licence section (the Nano cards "currently list Apache-2.0").
  - Senko `THIRD_PARTY_LICENSES`.
  - `Qwen/Qwen2.5-3B` Hub licence: `other` / `qwen-research`. This confirms the T17 basis for `edge0/ark-asr-3b`.
  - Higgs Audio v3 STT cards: Whisper-Large-v3 encoder plus Qwen3-8B decoder, both permissive.
- **Custom licences**
  - NVIDIA Open Model License (Last Modified 2025-10-24): "Models are commercially usable". The AI Ethics clause points
    to the NVIDIA Trustworthy AI terms (2024-06-27), which prohibit only use "in violation of applicable law or
    regulation". This supports the T07, T09 and T19 yes rows.
  - OpenMDW-1.1: "permission is hereby granted ... to deal in the Model Materials without restriction", with notice
    retention.
  - VoxNexus ASR Community License 1.0, sections 3 to 6. The raw file returns 401 because the repo is gated, so it was
    read through the public blob view.
- **Maintenance dates**
  - Every `active_maintenance` yes row was checked against the window 2026-06-14 to 2026-12-14, using the dates cited
    and the live Hub `lastModified` and GitHub `pushed_at`.
  - Spot-checked commit lists: openai/whisper (2026-08-31), m-bain/whisperX (2026-11-21),
    seamless_communication (2026-12-07, 2026-09-08 and 2026-07-28) and `Qwen/Qwen3-ASR-1.7B-hf` (created 2026-06-26,
    modified 2026-07-22).
  - distil-large-v2: the only in-window commit (2026-11-26) adds a pointer to its successor.
  - ibm-granite/granite-speech-models: the 2026-12-09 commits only maintain the adopters list. This supports "no" for
    Granite 3.3 and 4.0.
- **Blocked sites.**
  - ModelScope returned HTTP 503 (access denied) for `iic/speech_campplus_sv_zh_en_16k-common_advanced` and
    `iic/speech_fsmn_vad_zh-cn-16k-common-pytorch`: not re-verified (blocked).
  - The ai.google.dev Gemma 4 licence link and the primary ModelScope cards were already recorded as blocked by the
    shard agents. They were not re-verified (blocked), and the catalogue's recorded evidence was kept.

### Licence-openness re-verification scope

- **Ranked on a local board.** 47 models have accuracy scores on local boards, 28 of them with an open-source row. All
  28 were re-verified:
  - Weights licence: Hub tag and card, or the vendor page for Vosk.
  - Code licence: LICENSE file or GitHub API.
  - Added conditions: searched for in the card text.
  - The 28: Whisper (7 checkpoints), Moonshine (5), Granite (4), Qwen3-ASR (2), Voxtral Mini 3B and Small 24B,
    distil-large-v3.5, omniASR-LLM-7B-v2, Cohere Transcribe 03-2026, Rumble-2-Flash, Phi-4-multimodal, Vosk en-us,
    GLM-ASR-Nano and Musci.
- **Sample of the other 55 open-source rows.** 19 were re-verified (35%):
  - wav2vec2-base-960h, omniasr-ctc-300m-v2 and omniasr-ctc-7b-v2, ark-asr-0.6b, cohere-transcribe-2.0, vibevoice-asr,
    gigaam-v4, qwen2.5-omni-7b, fun-asr-nano-2512.
  - pyannote/speaker-diarization, diart, ls-eend-coreml, sherpa-onnx-speaker-diarization, senko.
  - dolphin-small, fireredasr2-aed, reazonspeech-k2-v2, higgs-audio-v3-8b-stt, ecapa-sc-ami.
- **The other open-source rows and all 76 open-weight rows** were checked against the Hub licence metadata by script.
- **Sibling checkpoints of one family** were compared for consistency; see section 3.

## 2. Edit made (1)

| Shard file | Row | Field | Before | After | Reason |
|---|---|---|---|---|---|
| `licence-openness.d/T39.csv` | `narcotic-sh/senko` | `openness` | open-source | open-weight | See below. |
| same row | | `license_weights` | "... + Apache-2.0 (CAM++ ...: Senko THIRD_PARTY_LICENSES; ModelScope page not re-verified (blocked))" | "... + CAM++ ...: not established from the licensor (Senko's notice lists Apache-2.0; ModelScope card not re-verified (blocked, HTTP 503))" | The cell now records only what was established. |
| same row | | `evidence` | (4 ids) | added `S-WS13TABT31-029` | Source for the 3D-Speaker README statement that the pretrained models are hosted on ModelScope, with no licence stated. |
| same row | | `note` | open-source rationale | review note explaining the change and what would reverse it | Logged here. |

Why `narcotic-sh/senko` changed:

- Senko bundles the CAM++ checkpoint `iic/speech_campplus_sv_zh_en_16k-common_advanced`. The only source for that
  checkpoint's licence is Senko's own `THIRD_PARTY_LICENSES`, which is a redistributor's claim. The licensor's
  ModelScope card is blocked (re-tried 2026-12-14: HTTP 503).
- Shard T31 classes `modelscope/3d-speaker-diarization` as open-weight because that same checkpoint's licence is not
  established. WS09 contradiction C-02 also says to apply the stricter reading to DAMO/FunASR-family speaker and VAD
  checkpoints until the vendor clarifies.
- The brief rule treats an unestablished licence as open-weight. The class becomes open-source if the ModelScope card
  states Apache-2.0.

## 3. Sibling and cross-shard consistency (checked; no further edit)

- **Voxtral (T13, T30).**
  - Mini 3B and Small 24B are open-source.
  - Mini 4B Realtime is open-weight. That is justified: only its card adds "You must not use this model in a manner that
    infringes, misappropriates, or otherwise violates any third party's rights" under the License heading (read live).
    The other two cards have no licence section beyond the YAML `apache-2.0`.
  - All three have `licence_commercial_clear` yes. The added condition is not a field-of-use limit.
- **Edge0 (T17).**
  - ARK-ASR-0.6B is open-source (Qwen2.5-0.5B-class decoder, Apache-2.0).
  - ARK-ASR-3B is open-weight with `licence_commercial_clear` unknown. Its decoder config matches `Qwen/Qwen2.5-3B`,
    whose Hub licence is `qwen-research` (confirmed live).
  - Audio8 is open-weight (CC-BY-NC-4.0).
- **pyannote (T34, T29).**
  - `speaker-diarization` (2.x) is open-source: segmentation MIT, ECAPA Apache-2.0 or embedding MIT.
  - `speaker-diarization-3.1` is open-weight because its required WeSpeaker embedding is CC-BY-4.0.
  - `community-1` is open-weight (CC-BY-4.0).
  - All three are gated `auto`, and the notes say the gate does not change the class.
- **FunASR family.**
  - Fun-ASR-Nano-2512 is open-source. Its own repo README says the Nano cards list Apache-2.0, and the FunASR README
    says weights follow each card.
  - paraformer-zh is open-weight. It is contested under WS09 C-02 and its primary ModelScope card is unreadable.
  - SenseVoiceSmall is open-weight (custom MODEL_LICENSE).
  - The difference is in the evidence (a model-specific vendor statement for Nano), not a rule conflict.
- **Other families with uniform classes**:
  - NVIDIA: every CC-BY-4.0, Open Model License, OpenMDW and NC row is open-weight.
  - OpenAI Whisper (all open-source); distil-whisper; Moonshine.
  - Cohere (3), Qwen (5), Granite (6), Kyutai, ESPnet OWSM, LFM, ABR Niagara, DiariZen and soundsgood: within each
    family, every checkpoint has the same class.
  - Gemma: 3n is open-weight (Gemma Terms) and 4 is open-source (Apache-2.0). The licences differ, so the classes
    differ.
- **Both tables against each other.**
  - Every open-source row has `licence_commercial_clear` yes and `licence_redistribution` yes.
  - Every NC-tagged model has no/no.
  - Contested or unestablished weights (SenseVoice, paraformer-zh, ARK-3B, Trelis, NOTSOFAR, iic TF1) are unknown.

## 4. Problems found but not edited (judgement calls or outside these files)

a. **Duplicate identity (catalogue).** `unknown/conformer-large-120m` is a placeholder for
   `nvidia/stt_en_conformer_ctc_large`. Both have weights URL `huggingface.co/nvidia/stt_en_conformer_ctc_large`, and
   T19 gives them identical rows in both tables. If both records rank, one checkpoint is counted twice (brief §2
   item 5). This needs a catalogue alias or `count_as_distinct_model: false`; the catalogue was not edited.

b. **Cross-table follow-up (not in scope).** `integration-diarization.d/T39.csv` scores `narcotic-sh/senko`
   `licence_commercial_clear` yes on the same unverified CAM++ licence. For consistency with this edit and with T31, it
   should be unknown until the ModelScope card is read.

c. **Different maintenance standards (accepted).**
   - Card-metadata-only commits inside the window count as yes for:
     - `nvidia/canary-1b-flash` (2026-06-29 leaderboard results)
     - both Edge0 ARK models (2026-06-27 eval metadata)
     - `pfluo/k2fsa-zipformer-chinese-english-mixed` (2026-12-06 language tags)
   - `distil-whisper/distil-large-v2` is no although it has a 2026-11-26 commit. That commit points users to the newer
     model, so it signals retirement rather than maintenance.
   - Both readings are documented in the notes. A stricter rule ("weights, code or a model-specific runtime change")
     would turn the four yes rows to no.

d. **OS engines: `licence_commercial_clear` (accepted).**
   - `apple/speechtranscriber` and `apple/dictationtranscriber` are yes. The Apple Developer Program License Agreement
     was read live by T14; it has no non-commercial clause and requires a recording indicator (s3.3.3(A)).
   - `google/android-speechrecognizer` and `microsoft/windows-media-speechrecognition` are n/a ("terms not re-read").
   - Same scoring effect as unknown, but the treatment differs.

e. **Tier-D yes items.** 24 rows score `quantised_artifacts`, `multiple_runtimes` or `cross_platform_runtime` yes from
   community ports (T07, T19, T32, T36 and T41). The brief's `multiple_runtimes` wording ("runtimes/ports") allows
   ports, and the tier-D factor down-weights them. T02 scores third-party Xenova ONNX conversions as yes too.
   Unchanged.

f. **`no_default_telemetry` convention (accepted).**
   - Most shards score yes when no telemetry is documented for the model and the known library egress has a documented
     switch (`HF_HUB_OFFLINE` or `HF_HUB_DISABLE_TELEMETRY`, `VLLM_NO_USAGE_STATS`, `ORT_DISABLE_TELEMETRY`,
     `PYANNOTE_METRICS_ENABLED=0`, `CACTUS_TELEMETRY=0`).
   - `meta/omniasr_llm_7b` (fairseq2) is unknown on equivalent facts. That is a conservative outlier, not an error.
   - Real default egress without a documented switch is correctly no: moondream Kestrel, ML Kit and Windows dictation.

g. **`ungated_download` for `iic/speech_paraformer_asr_nat-zh-cn-16k-common-vocab8358-tensorflow1` (T40).**
   - It is yes on the strength of the sherpa-onnx int8 conversion, which is the artefact the record's benchmarks used.
   - The original ModelScope checkpoint could not be checked (blocked).
   - T23 took the opposite approach for Cohere 03-2026: it did not count an ungated community copy of a gated developer
     release. The cases differ (here the developer artefact is unknown, not gated), so the row is kept; it is a
     low-confidence yes.

h. **Licence conditions read as "clear" (counsel items, not errors).**
   - The NVIDIA Open Model License (guardrail and patent-suit termination; the Trustworthy AI terms forbid only unlawful
     use).
   - The VoxNexus Community License: self-service registration for commercial use, "Powered by VoxNexus" attribution,
     and an acceptable-use clause. Its s6(c) bars "covert surveillance of individuals" even where lawful, which is
     narrower than a field-of-use clause but broader than "unlawful use only".
   - DiCoW v3.3 (`licence_commercial_clear` yes). Its inference app's default diarizer, DiariZen, is CC-BY-NC-4.0, so a
     commercial product must swap it. This differs from `m-bain/whisperx` (no) because DiCoW is a model record and
     WhisperX is a pipeline record whose defaults are part of the product.

i. **Board gate (from T02).** Non-commercial models still get mid-range integration-local scores (MMS 9/12, Seamless
   7/11), because only the two licence items are no. Commercial eligibility must be enforced by the board rules, not by
   this checklist.

## 5. Side effect to disclose

While looking up `derive_scores.py` options I ran `python -I scripts/derive_scores.py --help`. The script does not
recognise `--help`, so it ran a full derivation (2026-12-14 09:59 IST). It regenerated `data/scoring/derived/*.csv`,
`data/scoring/derived/derive-report.md` and `data/scoring/inputs/derived--*.csv` from the current groups and tables
("groups: 248; board criteria: 69; problems: 0").

- These are generated outputs, and the next scoring run rewrites them.
- No source data was touched: catalogue, benchmarks, registry, partials, group and board files are unchanged.
- The previous 04:07 versions were already uncommitted and are not recoverable from git.

## 6. Self-check

`python -I scripts/derive_scores.py --check` gives `problems: 0`. The integration criterion is populated on every local
board (e.g. local-server/integration 132 models, overall-production-local/integration 145). No problem concerns
`integration-local` or `licence-openness`. Scratch files under `%TEMP%\stt-tables-review-local` were deleted after the
review.
