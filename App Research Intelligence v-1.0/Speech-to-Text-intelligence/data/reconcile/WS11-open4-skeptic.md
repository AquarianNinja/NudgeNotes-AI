# WS11-open4 skeptic pass (2026-12-13)

Files checked and corrected in place: `data/partials/WS11-open4-models.json` (16 records) and
`data/partials/WS11-open4-sources.csv` (33 sources before the pass, 36 after). No `model_id` changed.
Scratch files (pre-pass backups, downloads, patch script) were in `%TEMP%\ws11-open4-skeptic` and were deleted at the end.

## Method

I re-opened the official pages with Python `urllib` and WebFetch:

- **Hugging Face Hub API** for all 15 real repos: metadata (`sha`, `gated`, `createdAt`, licence tags, `base_model`,
  `inferenceProviderMapping`, `safetensors`), `/tree/main`, `/commits/main` and `?expand[]=evalResults`.
- **Raw model cards** and raw files: MOSS `.eval_results` YAML, Phonon-2 `NOTICE`, qualcomm/Zipformer `LICENSE`.
- **Upstream docs and code**: the omnilingual-asr README, the seamless_communication README and `ggml/README.md`,
  FunASR `MODEL_LICENSE`, FluidAudio `Benchmarks.md`, and qualcomm/ai-hub-models v0.68.0 `zipformer/model.py`.
- **Release and package metadata**: GitHub API data for icefall, FunASR and seamless_communication; the Transformers
  and AI Hub Models releases; PyPI metadata for transformers and moondream.
- **Leaderboard**: the Open ASR Leaderboard Space `init.py`, at version 1.19.0 (2026-12-12).
- **Vendor pages and papers**: the Moondream release post, the Moondream transcription docs, and the arXiv HTML pages
  for 2510.06961v4 (OAL), 2608.26434v1 (AfriSwitch) and 2509.24613v4 (HiKE).

The leaderboard results dataset `hf-audio/open-asr-leaderboard-results` returned HTTP 401, so I could not read
leaderboard values directly. The non-repo ids `meta/omniasr_llm_7b`, `facebook/omniasr_llm_7b` and
`nvidia/parakeet-realtime-eou-120m-v1` also return HTTP 401.

## Identity checks

| model_id | Check | Result |
| --- | --- | --- |
| hf-audio/omniasr-ctc-7b-v2 | sha c301762661, apache-2.0, not gated, 6,505,761,328 F32 | confirmed |
| meta/omniasr_llm_7b | not a Hub repo; facebook/omniASR-LLM-7B sha 4b0bada258, files omniASR-LLM-7B.pt + omniASR_tokenizer_v7.model (v1) | confirmed (v1) |
| facebook/omniasr_llm_7b | not a Hub repo; AfriSwitch names only "Omnilingual LLM 7B" / "Omnilingual 7B" | family confirmed, checkpoint ambiguous (already flagged) |
| facebook/seamless-m4t-v2-large | sha 5f8cc790b1, cc-by-nc-4.0, 2,309,249,669 F32 | confirmed |
| moondream/parakeet-redux | sha 2bf128600a, cc-by-4.0, single commit 2026-09-23; blog dated 2026-09-22 | confirmed |
| openmoss-team/moss-transcribe-preview-2b | sha c98175cb20, apache-2.0, 2,418,833,792 BF16 | confirmed |
| soundsgoodai/zipformer-(cr-ctc-)transducer-xl-290m | sha fcf07aebee / d410fb15a7, cc-by-nc-4.0, "Update license" commits 2026-07-10 | confirmed |
| k2-fsa/zipformer-streaming-(qualcomm/zipformer) | qualcomm/Zipformer sha 67bd88603f; v0.68.0 is the latest AI Hub release (2026-12-02); model.py loads pfluo exp/pretrained.pt | confirmed (route record) |
| pfluo/k2fsa-zipformer-chinese-english-mixed | sha 6cedcc69d2, apache-2.0, created 2023-01-13 | confirmed |
| fluidinference/paraformer-large-zh-coreml, funasr/paraformer-zh | sha 9b4faaa06e / d7811ee3ac; FluidAudio AISHELL figures match | confirmed |
| fluidinference/phonon-2-coreml, fermionresearch/phonon-2 | sha 1702fc22e7 / 3e6ab3a81d; base_model chain correct; Phonon-2.5 / Nano exist | confirmed |
| fluidinference/parakeet-realtime-eou-120m-coreml, nvidia/parakeet_realtime_eou_120m-v1 | sha 40a23f4c0b / a7e2b46295; no NVIDIA v2 found | confirmed |

Each record rests on an official model card plus Hub metadata, not on a leaderboard listing alone. All 16 keep
`official-verified`; I downgraded none.

## Capability claims checked

- **Lifecycle.** No record is deprecated or shut down.
  - Leaderboard changelog events re-confirmed: "Remove v1 Omnilingual from multilingual" (24-07-2026); Phonon-2 added
    02-10-2026 and removed 20-11-2026; MOSS added 29-06-2026; Zipformer XL added 13-06-2026; CR-CTC added 16-07-2026.
  - No changelog entry through 1.19.0 (12-12-2026) removes any other model in this batch.
- **Streaming.**
  - Native streaming is correct for the Zipformer streaming pair and both EOU records.
  - Redux is `simulated`: the docs say live updates are replacement snapshots.
  - All other records are `none`. The SoundsGood cards say "not intended for streaming".
- **Native diarization.** `no` everywhere. FunASR speaker labels come from a separate campplus model.
- **Price.** No cloud routes in this batch, so there is nothing to check.

## Changes made

| # | Record / source | Field | Change | Evidence |
| --- | --- | --- | --- | --- |
| 1 | hf-audio/omniasr-ctc-7b-v2 | local.runtimes, strengths, weaknesses, notes, source_ids | Removed the weakness "needs an install from source". Transformers v5.24.0 (2026-11-21) ships OmniASRForCTC / OmniASRForConditionalGeneration, and the runtime now reads "transformers >= 5.24.0". The notes add the blank-token-id fix (#51040) and the padding-mask fix (#51100). | new S-WS11OPEN4-035 |
| 2 | facebook/omniasr_llm_7b | local.runtimes, notes, source_ids | Runtime changed to "transformers >= 5.24.0 (v2 only)". The note says the orphan id is not a Hub repo (HTTP 401), and that `official-verified` covers the family and both checkpoints, not the evaluated one. | Hub API; S-WS11OPEN4-035, -008 |
| 3 | facebook/seamless-m4t-v2-large | local.runtimes, local.quantizations, strengths, weaknesses, notes | Removed the claim of a GGML (unity.cpp) path for v2. `ggml/README.md` documents and links GGML files only for SeamlessM4T v1 large and medium. The HiKE "(zero-shot)" wording now reads "off-the-shelf, not fine-tuned": the paper does not say zero-shot. | S-WS11OPEN4-010, -012 |
| 4 | moondream/parakeet-redux | notes, source_ids | Added a preserved contradiction. Fermion's Phonon-2 card lists Redux at an average of **5.69** (AMI 9.16, VoxPopuli 3.87), against Moondream's **6.55**. The likely root cause is cleaned or updated test sets: Fermion's v3 row shows VoxPopuli 3.19 against Moondream's 5.88. Also noted that the card says pip moondream >= 2.4.0 while the post says >= 2.4.1. | S-WS11OPEN4-029, -013, -014 |
| 5 | openmoss-team/moss-transcribe-preview-2b | strengths, notes | The note said the rows "are leaderboard-run numbers, not self-reported". It now says the YAML was committed by the uploader (Cb1ock), its `source: hf-audio` is self-declared, evalResults shows verified=false, and the results dataset is gated, so the rows are Tier C. Removed the H200/normalizer claim: the YAML date (06-22) precedes that 24 June switch. | commits API, evalResults API |
| 6 | soundsgoodai/zipformer-transducer-xl-290m | strengths, notes, license_code, source_ids | Same provenance correction: the YAML was committed by the SoundsGoodAI account, verified=false. license_code changed to Apache-2.0 (icefall). | commits/evalResults API; new S-WS11OPEN4-034 |
| 7 | soundsgoodai/zipformer-cr-ctc-transducer-xl-290m | strengths, notes, license_code, source_ids | Same as #6: the YAML was committed by videodanchik, verified=false. | as #6 |
| 8 | pfluo/k2fsa-zipformer-chinese-english-mixed | lifecycle, notes | `research` changed to `unknown`. The card has no release-status or intended-use statement. | HF card, commits API |
| 9 | funasr/paraformer-zh | license_code, notes, source_ids | license_code changed to MIT (FunASR toolkit). Preserved a card wording conflict: the card says "Streaming and offline modes" but names funasr/paraformer-zh-streaming as the streaming version, so streaming stays `none`. | new S-WS11OPEN4-036; HF card |
| 10 | fluidinference/parakeet-realtime-eou-120m-coreml | notes | The card links to and re-exports from `nvidia/parakeet-realtime-eou-120m-v1` (hyphens), which returns HTTP 401. The base_model metadata uses the correct id. | Hub API |
| 11 | nvidia/parakeet_realtime_eou_120m-v1 | release_date, notes | `2025-10-10` changed to `2025-11`. The repo was created privately on 2025-10-10 ("README_private.md", "change to EA" 2025-10-31), and the public-release commits are dated 2025-11-14. | commits API |
| 12 | S-WS11OPEN4-006, -010, -017, -019, -020, -029, -031, -032 | notes | Appended the evidence behind #1 to #11. | as above |
| 13 | sources CSV | new rows | Added S-WS11OPEN4-034 (icefall repo licence), -035 (Transformers v5.24.0 / v5.24.1 release notes) and -036 (FunASR repo licence), all Tier C. | as listed |

## Residual gaps (not changed)

- The leaderboard results dataset is gated, so none of the YAML values attributed to `hf-audio` (MOSS, both
  SoundsGood models) could be matched against the leaderboard itself.
- The AfriSwitch checkpoint (v1 or v2) is still unidentifiable.
- ModelScope pages are blocked by the corporate web filter and were not read.
- Numerical parity of the hf-audio OmniASR Transformers port with Meta's fairseq2 checkpoint is not independently
  verified.
- It is not documented whether unity.cpp can convert SeamlessM4T v2.

## Validation

- The JSON parses as 16 records, with the original formatting kept (indent 1, CRLF).
- The CSV header is exact and every row has 9 columns.
- Every `S-WS11OPEN4-*` id cited in the JSON exists in the CSV.
