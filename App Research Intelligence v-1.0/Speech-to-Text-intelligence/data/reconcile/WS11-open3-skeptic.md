# WS11-open3 skeptic pass (2026-12-13)

Files checked and corrected in place: `data/partials/WS11-open3-models.json` (12 records) and
`data/partials/WS11-open3-sources.csv` (35 sources before the pass, 40 after). No `model_id` changed. The JSON parses,
the CSV header is exact and every row has 9 columns. Every `S-WS11OPEN3-*` id cited in the JSON exists in the CSV.
Pre-pass copies: `data/_ws11_open3_skeptic_scripts/*.bak`. Patch script: `data/_ws11_open3_skeptic_scripts/patch.py`.

## Method

I re-opened the official pages with WebFetch: the HF Hub API (`/api/models/<repo>`, `?expand[]=evalResults`,
`/tree/main`, `/commits/main`, `/discussions`), the raw model cards, the Moonshine Voice docs (available-models,
api/options, domain-customization), the moonshine LICENSE, the TEN VAD LICENSE, ABR's Open Models and Open License
v1.1 pages, the sherpa-onnx Moonshine v2 page, the Open ASR Leaderboard `init.py`, and the arXiv abs and HTML pages
for 2612.14803 and 2608.19936. curl failed on a TLS revocation check, and I did not bypass it. The arXiv API returned
HTTP 429, so I read the abs pages instead.

## Identity checks (all held)

| model_id | API id / redirect | Result |
| --- | --- | --- |
| espnet/owsm_ctc_v3.1_1b | espnet/owsm_ctc_v3.1_1B, sha a49128ba58, cc-by-4.0, not gated, 40- and 45-epoch .pth | confirmed |
| espnet/owsm_ctc_v4_1b | espnet/owsm_ctc_v4_1B, sha 6075bf3d42, single till70epoch .pth | confirmed |
| speechbrain/asr-conformer-loquacious | sha 42106e67e4, apache-2.0, 8 files; the card code still uses the old id | confirmed |
| moonshine-ai/moonshine-base / -tiny | sha 7a73d8d55a / 390624ed33; safetensors 61,513,920 / 27,092,736 params; MIT | confirmed |
| usefulsensors/moonshine-base / -tiny | API resolves to the moonshine-ai repos (same sha) | alias confirmed |
| usefulsensors/moonshine-streaming | resolves to moonshine-ai/moonshine-streaming, sha da30bae714, created 2025-12-25, 38 files, 3,444,909,295 B | confirmed (family container) |
| abr-ai/niagara-9m/19m/38m/84m-batch.en | cards say ~9m/~19m/~38m/~84m params; release dates 2026-09-11 / 2026-04-15 / 2026-04-15 / 2026-09-12; license_name applied-brain-research-open-license; 84m sha ed93390475 | confirmed |

Each record is backed by an official model card and API metadata, not by a leaderboard listing alone. All 12 keep
`official-verified`; I downgraded none. The three family and alias records already carry
`count_as_distinct_model: false`.

## Capability claims checked (no change needed)

- **Streaming.** OWSM, SpeechBrain and the Niagara batch models are `none`: the cards say "not streaming" and
  "non-causal" for Niagara, and the OWSM cards describe buffered long-form decoding only. Moonshine Base/Tiny are
  `simulated` (VAD segmentation). moonshine-streaming is `native`.
- **Native diarization.** `no` everywhere. Moonshine Voice `identify_speakers` needs separate `segmentation.ort` and
  `embedding.ort` models, so it is a library feature.
- **Lifecycle.**
  - Niagara is `research`: the card says "intended use ... for evaluation by AI developers".
  - Moonshine Base/Tiny are `GA`: the docs list English Base/Tiny under "Current models", and only Community-licensed
    non-English models are deprecated.
  - Leaderboard removals check out in `init.py`: usefulsensors/moonshine-base on 2026-07-31, niagara-9m/19m/38m on
    2026-11-18. No later removal names niagara-84m (checked through v1.19.0, 2026-12-12).
- **Licences.**
  - ABR Open License v1.1 (2026-08-27): the US$1M revenue test counts affiliates, and a patent claim terminates the
    licence.
  - Moonshine LICENSE: English Tiny/Base and all streaming models are MIT.
  - TEN VAD: Apache-2.0 with additional conditions.
- **Price.** No cloud routes in this batch, so nothing to check.

## Changes made

| # | Record / source | Field | Change | Evidence |
| --- | --- | --- | --- | --- |
| 1 | speechbrain/asr-conformer-loquacious | notes, strengths, source_ids | The note said the leaderboard YAML provenance was "not established". It now says the values come from open, **unmerged** PR #1 by HF staff (SaylorTwift, 2026-04-07; evalResults pullRequest 1, verified false). The strength is qualified to match. | new S-WS11OPEN3-036 |
| 2 | moonshine-ai/moonshine-base, usefulsensors/moonshine-base | strengths, notes, source_ids | The YAML strength is qualified as coming from unmerged HF-staff PR #5. Notes now cite official docs for word timestamps (`word_timestamps` "Needs the attention decoder asset") and for "keyword_prompting none" ("the older Tiny and Base models raise an error"), and say diarization stays a library feature. | new S-WS11OPEN3-037, -039, -040 |
| 3 | moonshine-ai/moonshine-tiny, usefulsensors/moonshine-tiny | strengths, notes, source_ids | Same as #2, with PR #7. | new S-WS11OPEN3-038, -039, -040 |
| 4 | usefulsensors/moonshine-streaming | version | Corrected the file layout: only `onnx/medium` has .onnx copies; small and tiny are .ort only. | HF tree API |
| 5 | usefulsensors/moonshine-streaming | keyword_prompting, notes, source_ids | Clarified the term cap: 200 is the context-passage default, and keyterm lists have no fixed cap. Added a preserved contradiction on parameter counts: VoxNexus Table 6 gives 266M/140M/44M, the vendor docs give 245M/123M/34M. | S-WS11OPEN3-040, -019 |
| 6 | abr-ai/niagara-84m-batch.en | strengths, notes | "Only size not removed" now reads "not named in the 2026-11-18 removal". The notes add VoxNexus Table 5, which quotes leaderboard v1.16.2 (2026-11-20) at **9.88%** on the new default 7 sets. That is evidence the model is still listed. The 8.24% (ABR, old 7-set) vs 9.88% contradiction is preserved, with the root cause being the different test sets. | S-WS11OPEN3-019, -031 |
| 7 | abr-ai/niagara-9m / 19m / 38m-batch.en | notes | Added the VoxNexus-quoted leaderboard v1.16.0 (2026-11-13) averages on the new default sets: 16.63 / 13.28 / 11.39%. All are above 10%, which corroborates the removal reason and the 38m root-cause note. | S-WS11OPEN3-019 |
| 8 | espnet/owsm_ctc_v4_1b | notes | Added a secondary report: VoxNexus quotes the model from leaderboard v1.16.2 at 8.55% on the new default sets, although `init.py` does not name it. | S-WS11OPEN3-019 |
| 9 | S-WS11OPEN3-010 | notes | Same file-layout correction as #4, plus the tree totals. | HF tree API |
| 10 | S-WS11OPEN3-019 | notes | Added the Table 5 protocol (v1.16.2 / v1.16.0 snapshots, the 7 set names), the quoted values, Table 6 parameter counts, and sherpa-onnx v2.0.2. | arXiv HTML |
| 11 | sources CSV | new rows | Added S-WS11OPEN3-036 to -040: three HF discussions/evalResults listings (Tier C) and two Moonshine Voice docs pages (Tier C). | as listed |

## Residual gaps (not changed)

- The Open ASR Leaderboard results CSV is still gated (HTTP 401). All live-leaderboard values here come either from
  repo YAML (vendor PRs or HF-staff PRs) or from a third-party vendor paper quoting the leaderboard.
- `punctuation_casing: yes` for Moonshine rests on one official sample output: "Ever tried ever failed, no matter
  try again, fail again, fail better." in the moonshine-ai/moonshine card. No explicit statement was found.
- The mapping of the moonshine-streaming codename folders to sizes is still inferred from file size only.
- It is still unverified whether the Niagara weights changed in the 2026-09-18 re-export, and whether the sherpa-onnx
  "v2" English Moonshine weights are identical to v1.
