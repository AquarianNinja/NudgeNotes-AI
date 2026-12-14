# WS11-open5a skeptic pass (attempt 1)

Date: 2026-12-13. Files under review: `data/partials/WS11-open5a-models.json` (7 records) and
`data/partials/WS11-open5a-sources.csv` (23 sources before the pass).
Method: re-open the cited official pages (HF Hub API, HF cards, raw GitHub, arXiv API, sherpa-onnx docs, vendor site)
and try to refute identity, id strings, lifecycle, streaming, native diarization and price for each record.
No `model_id` is changed. Scratch files go in `%TEMP%\ws11-open5a-skeptic` and are deleted at the end.

Status: complete (2026-12-13). Changes are logged below in the order they were made.

## Changes made

| # | Record / source | Field | Change | Evidence |
| --- | --- | --- | --- | --- |
| 1 | S-WS11OPEN5A-019 (OAL eval-results YAML) | tier, notes | B -> C. The evaluator (hf-audio, Hugging Face) is the developer's own organisation, so it is not independent (§2.3/§2.6). The HF API marks every YAML entry `verified: false`. Neither checkpoint appears in the community-evals leaderboard API for hf-audio/open-asr-leaderboard (mean_wer, 66 rows, 2026-12-13). This matches the Tier C given to the same kind of source in S-WS11OPEN2-045. | HF API `?expand[]=evalResults` on distil-large-v2; leaderboard API (new S-WS11OPEN5A-025) |
| 2 | distil-whisper/distil-large-v2, distil-whisper/distil-small.en | strengths[1] | "Tier B" -> "Tier C". Added that the entries are verified=false and that neither model is in the current community-evals listing. | as #1 |
| 3 | distil-whisper/distil-large-v2 | long_form, weaknesses, notes | Added the developer's caveat. The distil-large-v3 card says distil-large-v2's optimal context was about 15 s, its predictions beyond 15 s were largely inaccurate (especially timestamps), and sequential long-form transcription (the whisper.cpp / OpenAI algorithm) often failed. The chunked algorithm is the documented route. | distil-large-v3 card, section on differences from distil-large-v2 (new S-WS11OPEN5A-024) |
| 4 | distil-whisper/distil-small.en | long_form | Added a family-level fact from the same card: previous Distil-Whisper models were trained on about 7 s mean input, against Whisper's 30 s. The card documents the sequential long-form failure only for distil-large-v2, so no failure claim is made for small.en. | S-WS11OPEN5A-024 |
| 5 | distil-whisper/distil-large-v2, distil-small.en | keyword_prompting | Still "unknown". Added that the distil-whisper GitHub README lists `prompt_ids` as a generate() argument, and that the distil-large-v3 card lists prompt conditioning on 50% of training samples as a v3 training change. Prompt behaviour of these checkpoints stays undocumented. | S-WS11OPEN5A-022 (README now read), S-WS11OPEN5A-024 |
| 6 | distil-whisper/distil-large-v2, distil-small.en | local.runtimes | Added the `openai-whisper` package (each card has a "Running Distil-Whisper in openai-whisper" section using `original-model.bin`; the file exists in both repos). | HF cards + repo trees (S-016/S-017) |
| 7 | distil-whisper/distil-large-v2 | timestamps | Kept "segment". Evidence is now cited: the GitHub README gives `return_timestamps` for segment-level timestamps, and the v3 card confirms that v2 predicts timestamps but they are inaccurate beyond about 15 s. Recorded in notes. | S-022, S-024 |
| 8 | voxnexusai/voxnexus-asr-en-24m-v1 | notes, source_ids | Replaced "no listing on the official hf-audio leaderboard was checked" with the checked result: not in the community-evals leaderboard API listing (66 rows, 2026-12-13). The 8.03% / 9.00% OAL-set numbers remain vendor-run, Tier C. Added S-025. | S-WS11OPEN5A-025 |
| 9 | S-WS11OPEN5A-022 | title, notes | Extended to cover the GitHub README and training/README that were read in this pass (segment timestamps via `return_timestamps`, `prompt_ids`, timestamp_probability 0.2 in training). | raw.githubusercontent.com |
| 10 | S-WS11OPEN5A-014, S-WS11OPEN5A-023 | notes | Appended a re-check note: both still blocked by the corporate filter on 2026-12-13 (HTTP 503 Access Denied), and the block was not circumvented. | curl |
| 11 | sources CSV | new rows | Added S-WS11OPEN5A-024 (distil-large-v3 model card, Tier C) and S-WS11OPEN5A-025 (HF community-evals leaderboard API for hf-audio/open-asr-leaderboard, Tier C). | - |

## Re-checked and confirmed (no change)

- **voxnexusai/voxnexus-asr-zh-28m-v1** and **voxnexusai/voxnexus-asr-en-24m-v1**: the HF Hub API (2026-12-13) gives the same shas
  (7f6646a3e3 / 4e25a9508c), createdAt 2026-11-27, lastModified 2026-12-10, gated=auto, licence other
  (voxnexus-asr-community-1.0), no inference provider, and the repos are not disabled. Both cards (read again) give the exact parameter counts
  (28,886,387 / 24,281,699), the 0.96 s streaming plus full-utterance offline modes, the package sizes, the
  1.5 s trailing-silence rule, the registration and "Powered by VoxNexus" terms. Punctuation is claimed only on the English card. Neither card
  mentions timestamps or diarization. The LICENSE (v1.0, 2026-12-09, CYBERNEXUS TECHNOLOGY PTE. LTD., Singapore, s6(b) consent clause, SIAC) matches.
  arXiv 2612.14803v1 (submitted 2026-12-09) confirms 85.8 MiB PSS for the released zh MNN package against 55.2 MiB for the proprietary build,
  zh code-switching component CERs (9.75% streaming / 8.79% offline), 8.03% / 9.00% on the seven OAL sets, and the ref [97]
  vocab8358 citation. The blog (Dec 10, 2026) has the "55 MiB" and "26-28 MB" claims and lists what the release excludes. The
  VoxCloud llms.txt, STT guide and openapi.yaml use only `vn-stt-*` ids and never tie them to the open-weight checkpoints, so routes stay
  empty. GitHub API: VoxNexus-sherpa-mnn and voxnexus-asr-bench are Apache-2.0, not archived, with the cited dates.
  Lifecycle GA is not refuted: the weights are downloadable and released under licence v1.0, and nothing marks them preview or deprecated.
  Streaming native, diarization no and price n/a (no route) all stand. verification_status official-verified stands, because it rests on the official card and API, not a leaderboard.
- **funasr/paraformer-zh-small** (not-found alias) and **iic/speech_paraformer_asr_nat-zh-cn-16k-common-vocab8358-tensorflow1**:
  HF API still returns 401 for funasr/paraformer-zh-small and funasr/paraformer. The funasr org still has exactly 12 repos, none of them small.
  The raw FunASR `model_zoo/modelscope_models.md` row 'Paraformer' (damo/...-vocab8358-tensorflow1) gives CN & EN, 50,000 h, vocab 8358, 68M, offline and
  input <= 20 s. The sherpa-onnx offline-Paraformer docs say zh-small-2024-03-09 does not support timestamps, is bilingual and was converted from
  ModelScope crazyant/...-vocab8358-onnx, with model.int8.onnx at 79M. The csukuangfj repo (model.int8.onnx 81,828,675 B; config SANM 320-dim / 40 enc
  / 12 dec blocks) matches. Paper Table 12 Paraformer offline RTF 0.0080/0.0062/0.0097/0.0137/0.0603/0.1711 (six phones) matches the
  0.0062-0.1711 strength, and Table 17 gives 71M at 13.64%. ModelScope (page and API) still returns the corporate filter's "Access Denied" (HTTP 503) and was not
  circumvented. official-verified for the iic record rests on the developer's own FunASR GitHub model zoo, which is official documentation and not a leaderboard.
  Licence, lifecycle and release date are honestly left Unknown or caveated. Streaming none and diarization no stand.
- **funasr/paraformer** (alias of funasr/paraformer-zh): raw `name_maps_from_hub.py` maps 'paraformer' to iic/...-vocab8404-pytorch (ms)
  and funasr/paraformer-zh (hf). funasr/paraformer-zh `configuration.json` gives ms = the same vocab8404 checkpoint. The README CLI lists `paraformer`, and the
  README Paraformer-zh row links the VAD-punc ModelScope variant. CS-Dialogue v3 Table 7 gives Paraformer 220M, CER 3.70, WER 32.02, MER 9.65,
  and SenseVoice-Small 15.57 English WER. It names no checkpoint and does not mention FunASR or ModelScope, so "probable, not confirmed" stays.
  The capability fields match the catalog record funasr/paraformer-zh (GA, streaming none, diarization no, timestamps unknown).
- **distil-whisper/distil-large-v2** and **distil-whisper/distil-small.en**: the HF API gives the same shas (d40498c230 / 9e4a67ca45), MIT, gated false,
  F16 params 756,220,160 / 166,132,224, and inferenceProviderMapping {}. distil-large-v2 cardData new_version = distil-whisper/distil-large-v3. Its
  commit history is 2026-11-26 new_version, 2026-04-21 OAL results and 2025-03-06 Transformers.js v3, and its repo is not disabled. distil-small.en has no new_version and
  `inference: false`. Both cards say English only. The file sizes match the repo trees. In generation_config, distil-large-v2 has no alignment_heads and is_multilingual true;
  distil-small.en has alignment_heads on layers 6-11 with decoder_layers 4. The faster-whisper `_MODELS` map and the Systran CT2 repos match. The Qualcomm card (v0.68.0,
  checkpoint distil-small.en, 30 s / 200 tokens, decoder 211M / encoder 166M, 450 MB / 332 MB) matches. huggingface/distil-whisper is MIT, not archived,
  last push 2025-01-08. DeepInfra is still filter-blocked (HTTP 503 Access Denied) and was not circumvented. Lifecycle GA (superseded, not withdrawn), streaming
  none, diarization no and empty routes all stand.

## Not re-verified in this pass

- ModelScope pages (iic/...-vocab8358-tensorflow1, crazyant/...-vocab8358-onnx) and DeepInfra: both blocked by the corporate filter and not circumvented.
  Licence, revision and availability of the original TF1 checkpoint stay Not Independently Verified.
- Gated VoxNexus files (tokens.txt, NOTICE, config): not read, because login is required. Coverage of English tokens in the zh vocabulary is unknown.
- The hf-audio/open_asr_leaderboard Space UI was not checked. Only the community-evals leaderboard API and the repo evalResults were read.
- Chakravarty arXiv 2405.01004: no HTML version, so the paper's 'distil_whisper-small' to distil-small.en mapping remains an assumption (the record already says so).
- No verification_status was downgraded. Every 'official-verified' rests on developer-owned docs (HF cards and Hub API, FunASR GitHub, the VoxNexus licence and paper), not on a leaderboard listing.

## Validation

- `WS11-open5a-models.json`: parses, 7 records, model_id values unchanged, serialised as before (indent 1, UTF-8, trailing newline).
- `WS11-open5a-sources.csv`: header exact, 25 rows (23 + S-WS11OPEN5A-024/025), every row has 9 fields, no duplicate ids, every
  source_id cited by a record resolves, and no source is unused.
- Scratch files in `%TEMP%\ws11-open5a-skeptic` and `%TEMP%\ws11-open5a-skeptic-scripts` deleted after the pass.
