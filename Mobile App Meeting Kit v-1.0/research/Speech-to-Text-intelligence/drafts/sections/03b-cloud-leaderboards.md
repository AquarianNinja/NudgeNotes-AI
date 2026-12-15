## 03b — Cloud transcription leaderboards (Deliverable 4: Leaderboard A, G1 and overall production, cloud)

### Key findings

- **Leaderboard A meets the 30-model target only with Artificial Analysis data: 60 cloud models are ranked, but the
  no-AA variant ranks 29, one short.** For 30 of the 60, AA's three batch WER groups are the only batch accuracy
  evidence. Anything shown to users must use the no-AA board (AA terms; `data/scoring/wiring-decisions.md`).
- **Two models lead both variants with tight ranges.** AssemblyAI-STT-3.7 (A #2, range 1–3; no-AA #1) and ElevenLabs
  Scribe v2 (A #3, range 2–4; no-AA #2). They also lead the overall production board (#1 and #2) with and without AA,
  and they are on the no-AA price–score Pareto frontier with Whisper large-v3-turbo. Their non-AA evidence is mostly
  vendor- or competitor-run (Tier C).
- **The top of the with-AA board rests on AA alone.** MAI-Transcribe-2.5 (#1), Scribe v3 (#4), MAI-Transcribe-2 (#5),
  Zoom Scribe Pro v2.1 (#6) and Gemini Transcribe 1 (#7) all become provisional without AA. MAI-Transcribe-2.5 also has
  no verified price and no stated lifecycle.
- **Hosted open-weight models rise without AA.** Nemotron 3.5 Transcribe goes 10 → 4, Whisper large-v3-turbo 19 → 5 and
  Parakeet TDT 0.6B v2 20 → 6. Whisper large-v3-turbo is the best-value cloud option (G1 #1 in every weight draw, at
  USD 0.0308/h on one host), but its accuracy is well behind the dedicated APIs.
- **Lifecycle churn is severe.** 8 of the 60 ranked models are deprecated and 4 are previews. Soniox v5 is removed on
  2026-12-15, OpenAI's `whisper-1` and GPT-4o transcribe models shut down on 2027-02-26, and Voxtral Mini Transcribe 2
  retires on 2027-04-30. 4 of the no-AA top 15 on A, and 4 of the no-AA value top 10, are deprecated. None of them is
  recommended for new integration.
- **Most ranks are bands, not positions.** ρ(H0, R1) = 0.962, so the weighting hypothesis barely matters. Dirichlet rank
  ranges are still ≥ 10 places for 42 of 60 A models and 69 of 82 overall models. The cost-heavy set removes 11 models
  that have no verified price.
- **Evidence gaps decide the board as much as performance does.** Robustness evidence covers 26 of 60 A models.
  Successors released in November and December 2026 (Soniox v6, Cohere Transcribe 2, AssemblyAI-STT-3.7-Realtime) have
  no accuracy evidence yet, while their predecessors rank.

### Scope and evidence base

Cloud speech-to-text APIs and hosted open-weight routes, scored for recorded meeting audio (Leaderboard A), accuracy
per dollar (G1) and overall production suitability (batch plus streaming). The evidence is published only: AA,
the HF Open ASR Leaderboard, Coval WildASR, Pipecat, Speech Robust Bench, AssemblyAI's competitor-run tables and vendor
documentation, read between 2026-12-12 and 2026-12-14. **This programme ran no benchmark.** Every rank, score and range
is copied from `data/scoring/results*.json` through the include markers. Local use of the same open-weight models is
ranked in 04, streaming in 05, and diarization in 06a.

### 1. How to read these boards

#### 1.1 Eligibility, counting and the Artificial Analysis data terms

- **Unit of count: the underlying model.** A model served by several hosts is one record with several routes in
  [`data/model-catalog.json`](data/model-catalog.json). Hosted open-weight models (Whisper, Parakeet, Qwen3-ASR,
  Granite, Cohere Transcribe and others) compete here through their cloud routes; their local use is ranked in 04.
- **Ranked = `official-verified` identity, coverage ≥ 70 % of the board's weight, and evidence for every required
  criterion** (accuracy on A and the overall board; cost and accuracy on G1). Everything else is listed as
  *provisional* with its reason, never ranked. Build records and version-ambiguous family labels
  (`count_as_distinct_model: false`, for example `elevenlabs/scribe`) are excluded from every board (wiring decision
  W14, [`data/scoring/wiring-decisions.md`](data/scoring/wiring-decisions.md)).
- **Lifecycle.** Retired models are excluded. Deprecated models can still rank, because they are callable today; each
  one is flagged with its shutdown date and **none is recommended for new integration** (§2.8).
- **Scores are not computed in this text.** Ranks, scores, coverage, confidence and rank ranges are copied by
  `<!-- include -->` from [`data/scoring/results.json`](data/scoring/results.json) and
  [`results-noaa.json`](data/scoring/results-noaa.json) (renderer `scripts/render_leaderboards.py`). The per-criterion
  evidence (comparison group, value, best value, benchmark id) is in
  `data/scoring/derived/<board>--<criterion>.csv`; method in [01-research-plan.md](01-research-plan.md) §8.
- **Missing evidence is unknown, not zero.** A board score is renormalised over the criteria that have evidence;
  *coverage* is the share of weight with evidence; *confidence* = coverage × tier factor (A 1.0, B 0.85, C 0.6, D 0.35).
- **Artificial Analysis (AA) rows are internal decision material.** AA's Data Platform Terms v1.1 [S-WS03-040] allow
  internal research and decision-making only; product use for "benchmarking, ranking, comparison … or model/provider
  selection guidance" needs AA's written consent, and AA's website terms (§3.3, no scraping) [S-WS03-041] conflict with
  how the rows were collected — a counsel item carried in 12. Every criterion marked **AA** in the tables below rests
  partly on AA rows. Each board is therefore also shown as a **no-AA variant**, which is the only variant that may feed
  presets or the model-selection UX (10c). *Source: Artificial Analysis (artificialanalysis.ai) — internal use only.*
- **Mixed evaluators are never pooled.** Accuracy is a ratio to the best model *within* one comparison group (same
  dataset, normaliser, evaluator), averaged over groups with meeting-relevance weights; groups from AA, the Hugging Face
  Open ASR Leaderboard (OAL), Coval WildASR, Pipecat, AssemblyAI's vendor benchmark and others stay separate.

#### 1.2 Weights: hypothesis H0 versus revised R1

| Criterion | A — cloud batch H0 | A — cloud batch **R1** | G1 — value cloud **R1** | Overall production (cloud) **R1** |
|---|---:|---:|---:|---:|
| Meeting transcription accuracy | 35 | **35** | **35** | **25** |
| Speaker attribution readiness | 20 | **15** | — | **15** |
| Processing speed (batch) / latency (overall) | 10 | **5** | — | **10** |
| Noise and accent robustness | 15 | **15** | — | **15** |
| Cost (effective USD per audio hour) | 10 | **10** | **50** | **10** |
| Integration, privacy and reliability | 10 | **20** | **15** | **25** |

Stress sets used in the sensitivity analysis: A — H0, accuracy-heavy, cost-heavy, privacy-heavy; G1 — accuracy-heavy;
overall — accuracy-heavy, privacy-heavy (weights in `results.json` → `boards.<id>.weights`), plus 2,000
Dirichlet-perturbed weight vectors around R1 for the p5–p95 rank range.

**Critique of H0 and why R1 (01-research-plan §8.1).** The spec's hypothesis weights give diarization 20 % inside an ASR
board, which double-penalises a strong ASR model that lacks native diarization although any ASR with word timestamps can
be paired with an external diarizer; R1 lowers it to 15 % and scores *speaker-attribution readiness* (native diarization
evidence **or** word-timestamp quality for alignment), while diarization itself is ranked separately (Leaderboard D, 06a).
H0's 10 % for integration, privacy and reliability is too low for a product that sends meeting audio to third parties
under BYOK: retention and no-training controls, residency, SLA, GA status and lifecycle stability are adoption blockers,
so R1 doubles it to 20 % (25 % on the overall board). Batch speed drops to 5 % because, for notes produced after the
meeting, processing speed rarely decides between APIs that all return a one-hour file in minutes. The two weightings
order Leaderboard A almost identically: **Spearman ρ(H0, R1) = 0.962** (no-AA variant 0.954). G1 and the overall
board have no spec H0, so no ρ is reported for them.

### 2. Leaderboard A — cloud batch transcription (`cloud-batch`)

#### 2.1 What the board measures

Suitability of a cloud API (or a hosted open-weight route) for transcribing **uploaded or recorded meeting audio**
after the fact. Accuracy uses batch comparison groups only (AA batch WER on AgentTalk / Earnings-22 / VoxPopuli,
OAL short-form averages and per-set results, AssemblyAI's vendor-run batch sets, other evaluator groups); robustness
uses Coval WildASR stress sets (Tier A) and vendor noise/accent sets; attribution combines a native-diarization /
word-timestamp rubric with AA and vendor diarization groups; cost is the scored effective list price per audio hour
(`data/scoring/tables/price-cloud-batch.d`, best in board USD 0.0272/h); integration is the cloud checklist (SDKs,
docs, GA/SLA, retention and training controls, residency, BYOK, licence clarity, lifecycle stability).

#### 2.2 Generated ranking

<!-- include: generated/lb-cloud-batch.md -->

#### 2.3 Count against the 30+ target

| Count | Models | Basis |
|---|---:|---|
| Ranked on Leaderboard A (R1, with AA rows) | **60** | `results.json` → `cloud-batch.ranked` |
| … of which deprecated (callable today, not for new integration) | 8 | catalogue `lifecycle` (§2.8) |
| … of which preview | 4 | Voxtral Small/Mini Transcribe 3, Gemini 3.1 Pro Preview, Gemini 3 Flash Preview |
| … of which lifecycle not stated by the vendor | 6 | MAI-Transcribe-2.5, MAI-Transcribe-2, Parakeet RNNT 1.1B, Melia 1, StepAudio 2.5 ASR, StepAudio 3 ASR Max |
| Ranked, GA and not deprecated | **42** | target met without deprecated, preview or unstated-lifecycle models |
| Distinct developers among the 60 | 23 | |
| Provisional (not ranked) | 74 | 66 lack accuracy evidence in a batch group, 5 have leaderboard-only identity, 3 have coverage < 70 % |
| **Ranked in the no-AA variant** | **29** | `results-noaa.json` → `cloud-batch.ranked` |

**Target (spec §13, ≥ 30 cloud models): met with AA evidence (60 ranked), missed by one without it (29 ranked).**
The no-AA shortfall is the honest figure for anything user-facing. It is caused by the accuracy criterion: for 30 of
the 60 ranked models the only batch accuracy evidence is AA's three batch WER groups, so removing AA leaves them
without the required criterion; a 31st (Whisper large-v3) keeps non-AA accuracy rows but drops to 65 % coverage. Evidence gaps by criterion among the 60 ranked models: accuracy 60/60, attribution
60/60, integration 57/60, speed 51/60, cost 45/60 (15 without a scored per-hour price),
**robustness 26/60** (the weakest criterion: Coval WildASR and vendor noise/accent sets cover fewer than half). No
evidence was found for far-field multi-party meeting WER on most proprietary APIs outside AA AgentTalk and vendor
AMI rows; that is a gap, not a zero.

#### 2.4 Rationale and main weakness for every ranked model

Evidence ids are those behind each sub-score in `data/scoring/derived/cloud-batch--<criterion>.csv`. "AA batch WER"
means AA's three batch groups (AgentTalk, Earnings-22, VoxPopuli) — **Source: Artificial Analysis
(artificialanalysis.ai), internal use only**; raw AA values are deliberately not repeated here. "Vendor groups" are
the AssemblyAI-run batch tables (AMI-IHM, Earnings-21/22, noisy speech, CORAAL, accents), Tier C because a competitor ran
them. Rows marked **DEP** are deprecated and **PRE** preview: not for new integration (§2.8). Where the generated table's
primary link points at an unrelated page, the URL below is the corrected official page (reported to the coordinator).

| # | Model | Why it ranks here (decisive evidence, tier) | Main weakness (evidence) | Primary URL |
|---:|---|---|---|---|
| 1 | MAI-Transcribe-2.5 | AA batch WER near-best on AgentTalk (B-WS03-009/010/011) [B, AA]; top-tier AA speed (B-WS03-012); native diarization + word timestamps, 8/8 integration items [C] S-WS01A-021, S-WS01A-022 | No verified price (cost unscored), lifecycle and release date unstated, 100 h/day default cap; accuracy is AA-only, so it is provisional without AA and unranked under cost-heavy weights | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 2 | AssemblyAI-STT-3.7 | AA batch WER (B-WS03-086/087/088) plus 13 vendor groups, best in AMI-IHM (B-WS03-3984) [C]; robustness on vendor noise/accent sets (B-WS03-3848, -3985) [C]; diarization +USD 0.02/h, USD 0.23/h total [C] S-WS01A-032; **#1 without AA** | Released 2026-11-17: almost all non-AA accuracy evidence is vendor-run (Tier C); 32 languages; free-tier data used for training [C] S-WS01A-033 | https://www.assemblyai.com/docs/getting-started/models |
| 3 | Scribe v2 | AA batch WER (B-WS03-044/045/046) and 19 competitor-run groups (B-WS03-4002) [C]; robustness (B-WS03-3903, -4003) [C]; USD 0.20/h [C] S-WS01A-058; **#2 without AA** | Superseded by Scribe v3 (still available); weak AA diarization groups (NOTSOFAR-1 WDER); evidence is competitor-run only | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 4 | Scribe v3 | AA batch WER, AgentTalk close to best (B-WS03-016/017/018) [B, AA]; 32-speaker diarization, 15 h files, 1,000 keyterms [C] S-WS01A-056, S-WS01A-057 | Released 2026-11-09; no non-AA accuracy (provisional without AA); v3 diarization unbenchmarked (all WS05 rows are v2) | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 5 | MAI-Transcribe-2 | AA batch WER (B-WS03-023/024/025) [B, AA]; AA speed (B-WS03-026); diarization, word timestamps, EU and India regions [C] S-WS01A-020, S-WS01A-023 | USD 0.54/h list (Retail Prices API, S-WS11CLOUD5B-027), drops to 9 under cost-heavy; batch/sync only; lifecycle unstated; AA-only accuracy | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 6 | Zoom Scribe Pro v2.1 | Best in AA AgentTalk batch group (B-WS03-030) [B, AA]; **best in all five Coval WildASR stress groups** (clipping, far-field, noise-gap, phone-codec, accent; B-WS03-2805, -2839, -2873) [A] | English only, premium access, unversioned id `zoom-scribe-en-pro` can change silently; USD 0.348/h with diarization add-on; v2.1 is AA's label for what the same id now serves (see §2.4 note) | https://developers.zoom.us/docs/ai-services/scribe/speech-configuration.md |
| 7 | Gemini Transcribe 1 | AA batch WER (B-WS03-051/052/053) [B, AA]; 12/12 integration items; about USD 0.19/h (Google estimate) [C] S-WS01A-040, S-WS01A-042 | Diarization only ≤ 15 min and ≤ 8 speakers per request; free tier trains on data; 18+/business-use-only terms; AA-only accuracy | https://aistudio.google.com/docs/models/gemini-transcribe-1 |
| 8 | Universal-3.5 Pro **DEP** | AA batch WER and 17 vendor groups (B-WS03-150/151/152, -4020) [C]; robustness (B-WS03-3826) [C]; #3 without AA | Pre-recorded id deprecated 2026-11-17, retirement date TBA, then routed to AssemblyAI-STT-3.7 [C] S-WS11CLOUD5A-003 | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 9 | Granite Speech 3.3 8B | OAL short-form average WER 5.76 vs best 5.47 (B-WS03-1708) [A] — its only accuracy group; Apache-2.0 weights, official Replicate route [C] | No timestamps, diarization or streaming; 5 languages; superseded by Granite Speech 4.1/5.0; one datapoint gives a 4–28 rank range and no rank under H0 or cost-heavy (no price) | https://huggingface.co/ibm-granite/granite-speech-3.3-8b |
| 10 | NVIDIA Nemotron 3.5 Transcribe 30B-A4B | Best in both AA diarization WDER groups [B, AA]; OAL v1.18 relay AMI-cleaned (B-WS02-083) [C]; open weights with speaker-attributed output and word timestamps [C] S-WS01C-027 | Offline only (no streaming); no verified per-hour price (cost unscored); 4/6 integration items, 6 unknown; throughput depends on the host stack | https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B |
| 11 | Qwen3-ASR-0.6B | OAL v1.18.0 relay AMI-cleaned and private-conversational WER (B-WS02-123, -124) [C]; Apache-2.0, two hosted routes | No diarization; word timestamps need the separate ForcedAligner (11 of 52 languages); no verified price; coverage exactly 70 %, so unranked under H0/cost-heavy | https://huggingface.co/Qwen/Qwen3-ASR-0.6B |
| 12 | Qwen3-ASR-1.7B | OAL community-eval per-set groups, best on GigaSpeech (B-WS03-2125…2128) [C]; 52 languages/dialects | Coval WildASR WER 2–3× the best (B-WS03-2815, -2848) [A]; no diarization; streaming mode has no timestamps | https://huggingface.co/Qwen/Qwen3-ASR-1.7B |
| 13 | Voxtral Mini Transcribe 2 **DEP** | AA + vendor groups (B-WS03-227…229, -4110) [C]; robustness (B-WS03-3859) [C]; USD 0.18/h [C] S-WS01B-046 (mistral.ai/news returned HTTP 503 on 2026-12-14: not re-verified) | Deprecated 2026-10-31, retires 2027-04-30 → `voxtral-mini-transcribe-3-0` (preview); 13 languages | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-26-02/llms.txt |
| 14 | Zoom Scribe Pro (`zoom-scribe-en-pro`) | AA batch WER (B-WS03-114/115/116) [B, AA]; diarization in Fast, Batch and Live modes [C] S-WS01A-088 | English only; weak VoxPopuli group; AA-only accuracy; probably an earlier snapshot of the id now ranked at 6 (note below) | https://developers.zoom.us/docs/ai-services/scribe.md |
| 15 | Azure Speech standard (batch) | 17 vendor groups (B-WS03-4092, -4095, -4096) [C]; USD 0.18/h [C] S-WS01A-025; 11/11 integration items incl. residency | Vendor-group WER about 2× the best on AMI-IHM; diarization mono-only, 240-min cap per file | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/fast-transcription-create |
| 16 | Speechmatics Enhanced | 21 groups (AA B-WS03-271…273 + vendor) [C]; robustness (B-WS03-3881) [C]; on-prem option; **#10 without AA** | USD 0.75/h (cost 0.4) [C] S-WS01B-002, falls to 24 under cost-heavy; weak AA NOTSOFAR-1 WDER; code-switching only within language packs | https://docs.speechmatics.com/speech-to-text/models.md |
| 17 | Cohere Transcribe (03-2026) | 31 groups (OAL, vendor, AA B-WS03-379…381) [C]; best in vendor noisy-speech group (B-WS03-3837) [C]; open source; fal.ai USD 0.25/h [C] | No timestamps, diarization or language ID (attribution 1.0); superseded by Cohere Transcribe 2 (no accuracy evidence yet); frequent output on non-speech (HushBench 48.71 %) | https://huggingface.co/CohereLabs/cohere-transcribe-03-2026 |
| 18 | Gemini 3.5 Transcribe | 20 groups (AA B-WS03-093…095 + vendor) [C]; diarization + word timestamps | Superseded (Google recommends Gemini Transcribe 1); 1 h file cap; vendor noisy-speech WER 18.3 vs best 10.6 (B-WS03-3914) [C] | https://aistudio.google.com/docs/models |
| 19 | Whisper large-v3-turbo | Cheapest scored route (Cloudflare Workers AI USD 0.0308/h, S-WS01C-007) [C]; fastest in AA speed group (B-WS03-389) [B, AA]; OAL short-form [A]; **#5 without AA** | Accuracy well behind dedicated APIs in AA and OAL groups; no diarization; Whisper hallucination failure modes [C] | https://huggingface.co/openai/whisper-large-v3-turbo |
| 20 | Parakeet TDT 0.6B v2 | 11 groups incl. OAL per-set (B-WS03-497…499) [B]; best in AfriSpeech-Dialog group (B-WS07-096) [C]; **#6 without AA** | English only; no serverless per-minute host verified (cost unscored); large WER rise at SNR 0 per model card | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2 |
| 21 | Rumble-2 (Reson8) | AA batch WER (B-WS03-107…109) [B, AA]; Coval WildASR (B-WS03-2812, -2845) [A]; EU vendor; USD 0.199/h [C] S-WS11CLOUD4-024 | Diarization capped at 8 speakers; launched 2026; **price conflict open** (AA USD 1.34/h vs vendor EUR 0.16/0.24 per h); AA-only accuracy | https://reson8.dev/ |
| 22 | Amazon Transcribe | 20 groups incl. vendor AMI DER/cpWER (attribution) [C]; USD 0.36/h [C] S-WS01A-051; 10/12 integration items | Vendor noisy-speech WER 24 vs best 10.6 (B-WS03-3925) [C]; content used for service improvement by default (opt-out via AWS Organizations); no visible model upgrade since 2024 | https://docs.aws.amazon.com/transcribe/latest/dg/what-is.html |
| 23 | Gladia Solaria-3 | AA batch WER (B-WS03-164…166) [B, AA]; EUR 0.17/h; diarization [C] S-WS01B-016, S-WS01B-022 | No code-switching (sticks to the first language); docs and pricing page disagree on coverage; AA-only accuracy | https://docs.gladia.io/chapters/introduction/models.md |
| 24 | Azure LLM Speech | AA batch WER (B-WS03-100…102) [B, AA]; GA since May 2026; USD 0.36/h [C] S-WS01A-029 | Batch only; silent model auto-updates; prompting limited to formatting; AA-only accuracy | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/llm-speech |
| 25 | Chirp 2 | OAL short-form average WER 6.42 vs best 5.47 (B-WS03-1722) [A]; 11/11 integration items | Priced at V2 standard USD 0.96/h after W18 (deferred 24 h tier excluded): cost 0; Coval WildASR 3–6× the best (B-WS03-2823, -2856) [A]; no diarization or language ID; superseded by Chirp 3 | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 26 | Soniox stt-async-v5 **DEP** | AA + vendor groups (B-WS03-234…236) [C]; USD 0.10/h [C] S-WS01A-062 | **Removed 2026-12-15**, requests auto-route to `stt-async-v6`, which has no accuracy evidence yet (provisional); worst in AA NOTSOFAR-1 WDER group | https://docs.soniox.com/stt/concepts/speaker-diarization |
| 27 | Universal-3 Pro **DEP** | AA + OAL (B-WS03-157…159) [B]; USD 0.23/h incl. diarization [C]; #7 without AA | Deprecated 2026-11-17, retirement TBA → AssemblyAI-STT-3.7; 6 languages | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 28 | Phi-4-multimodal-instruct | OAL per-set groups, best on Earnings-22 (B-WS03-2348…2350) [B]; Foundry serverless about USD 0.184/h (token-derived) [C] | General multimodal model: 40 s window needs chunking, no timestamps (attribution 1.0) | https://huggingface.co/microsoft/Phi-4-multimodal-instruct |
| 29 | Universal-2 | AA batch WER (B-WS03-241…243) [B, AA]; diarization; USD 0.17/h incl. diarization [C] S-WS01A-032 | Previous generation; AA-only accuracy (provisional without AA) | https://www.assemblyai.com/docs/getting-started/models |
| 30 | Gladia Solaria-1 | 20 groups (AA + vendor) [C]; diarization | Vendor noisy-speech WER 40 vs best 10.6 (B-WS03-3969) [C]; training on by default for self-serve; 3-week default retention | https://docs.gladia.io/chapters/introduction/models.md |
| 31 | Pulse Pro (Smallest AI) | AA batch WER (B-WS03-192…194) [B, AA]; fast in AA speed group | English-only, batch-only; no itemised price (cost unscored); content retained by default, controls Enterprise-only (WS10 audit C-10); native diarization unknown | https://docs.smallest.ai/model-cards/speech-to-text/pulse-pro |
| 32 | Resonant-1 **DEP** | AA batch WER (B-WS03-185…187) [B, AA]; Coval WildASR (B-WS03-2816) [A] | Deprecated (no removal date) → Rumble-2, yet still the server default when `model` is omitted; no published price | https://reson8.dev/ |
| 33 | Parakeet TDT 0.6B v3 | 21 vendor groups (B-WS03-4074, -4077, -4078) [C]; Telnyx USD 0.09/h [C] S-WS11CLOUD3A-028 | No integration checklist for the priced route (W27 open), so unranked under privacy-heavy; no Asian or Indic languages | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |
| 34 | Whisper large-v2 (`whisper-1`) | Best in all three Speech Robust Bench groups (B-WS06-010, -011, -014) [B]; many hosts; #17 without AA | OpenAI `whisper-1` route shuts down **2027-02-26**; accuracy behind (AA, OpenAI FLEURS groups); hallucination on silence/noise | https://huggingface.co/openai/whisper-large-v2 |
| 35 | Voxtral Small Transcribe 3 **PRE** | AA batch WER (B-WS03-037…039) [B, AA]; diarization; USD 0.24/h [C] S-WS01B-042 | Integration 2/9: Public Preview with no ZDR, preview data may be used for training, silent updates, one-month deprecation notice; segment timestamps only | https://docs.mistral.ai/llms/models/voxtral-small-transcribe-3-0/llms.txt |
| 36 | Whisper large-v3 | 14 groups (AA, OAL per-set); AfriSpeech robustness (B-WS07-102) [C] | Same weights vary widely by host (AA-WER Index 4.07–10.06 % across hosts) [B, AA]; no verified price; no diarization; provisional without AA (coverage 65 %) | https://huggingface.co/openai/whisper-large-v3 |
| 37 | Parakeet CTC 0.6B | OAL long-form average WER 13.7 vs best 7.32 (B-WS03-1852) [A]; Foundry catalogue route, 8/8 items | English only, lower-case output without punctuation; Dec-2023 checkpoint; no timestamps documented | https://huggingface.co/nvidia/parakeet-ctc-0.6b |
| 38 | Parakeet RNNT 1.1B | OAL per-set groups (B-WS03-2506…2508) [B]; SRB environmental noise (B-WS06-002) [B] | Only cloud route is a low-usage community Replicate port (integration Tier D); lifecycle unknown; no timestamps documented | https://huggingface.co/nvidia/parakeet-rnnt-1.1b |
| 39 | Pulse STT (Smallest AI) | AA batch WER (B-WS03-178…180) [B, AA]; USD 0.18/h; diarization [C] S-WS01B-102 | Coval WildASR 4–6× the best (B-WS03-2822, -2860) [A]; content retained by default, controls Enterprise-only | https://docs.smallest.ai/model-cards/speech-to-text/pulse |
| 40 | Gemini 3.1 Flash-Lite | AA batch WER (B-WS03-206…208) [B, AA]; token-derived USD 0.073/h [C] S-WS11CLOUD2A-012 | General LLM: no diarization or word timestamps (attribution 2.0); Gemini API shutdown "earliest possible" 2027-05-07 | https://aistudio.google.com/docs/models/gemini-3.1-flash-lite.md |
| 41 | Speechmatics Melia 1 | AA batch WER (B-WS03-423…425) [B, AA]; any-language code-switching; USD 0.24/h [C] | AA WER about 3× the best; vendor states accuracy "on par with Standard"; no custom dictionary; lifecycle unstated | https://docs.speechmatics.com/speech-to-text/models.md |
| 42 | Voxtral Mini Transcribe 3 **PRE** | AA batch WER (B-WS03-058…060) [B, AA]; USD 0.21/h [C] S-WS01B-042 | Public Preview: no ZDR, training on preview data; word timestamps removed (segment only); max 10 speakers | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-3-0/llms.txt |
| 43 | GPT-4o Transcribe **DEP** | 21 groups (AA B-WS03-263…265 + vendor) [C] | Shutdown **2027-02-26** → `gpt-transcribe`; no timestamps or diarization; vendor CORAAL WER 34.4 vs best 7 (B-WS03-4183) [C] | https://developers.openai.com/api/docs/deprecations |
| 44 | Gemini 3.1 Pro Preview **PRE** | AA AgentTalk close to best (B-WS03-129) [B, AA] | Preview (≥ 2 weeks' deprecation notice); slowest tier in AA speed (B-WS03-132); about USD 0.356/h; no diarization | https://aistudio.google.com/docs/models/gemini-3.1-pro-preview.md |
| 45 | Gemini 3 Flash Preview **PRE** | AA batch WER (B-WS03-143…145) [B, AA]; USD 0.147/h | Preview with named replacement `gemini-3.6-flash` (which itself retires 2027-01-28); global-only processing on Google Cloud; no diarization | https://aistudio.google.com/docs/models/gemini-3-flash-preview.md |
| 46 | Voxtral Small 24B (25.07) | AA + OAL (B-WS03-213, -122, -123) [C]; open weights; USD 0.243/h token-derived [C] S-WS01B-042 | LLM-style transcription, no diarization, timestamps unknown; Mistral maps its transcription use to the preview Voxtral Small Transcribe 3 | https://docs.mistral.ai/llms/models/voxtral-small-25-07/llms.txt |
| 47 | GPT-4o mini Transcribe **DEP** | AA + OpenAI FLEURS (B-WS03-348…350) [C]; USD 0.18/h; #15 without AA | Snapshot 2025-03-20 shuts down **2027-01-20**, other ids **2027-02-26**; no timestamps or diarization | https://developers.openai.com/api/docs/deprecations |
| 48 | GPT-Transcribe | AA batch WER (B-WS03-171…173) [B, AA]; OpenAI's current file model; USD 0.27/h [C] S-WS01A-006 | No word timestamps or diarization (attribution 1.0); 25 MB request cap forces chunking; AA-only accuracy | https://developers.openai.com/api/docs/guides/speech-to-text |
| 49 | Speechmatics Standard | AA batch WER (B-WS03-437…439) [B, AA]; diarization | AA WER about 3× the best; USD 0.45/h; below Enhanced per vendor | https://docs.speechmatics.com/speech-to-text/models.md |
| 50 | Modulate Velma-2 batch English VFast **DEP** | AA batch WER (B-WS03-326…328) [B, AA]; diarization | Returns 410 Gone after **2027-05-24**; English only; self-serve audio enrolled in training by default | https://docs.modulate.ai/get-started/stt |
| 51 | Rev Reverb | AA batch WER (B-WS03-482…484) [B, AA]; diarization; USD 0.20/h [C] S-WS01A-071 | Lowest AA accuracy tier; slow in AA speed group (B-WS03-485); retention and training terms unverified | https://docs.rev.ai/api/asynchronous/ |
| 52 | Chirp 3 | AA batch WER, AfriSpeech, Coval (B-WS03-341…343, B-WS07-105) [B]; batch diarization | V2 standard USD 0.96/h (W18): cost 0; Coval clipping WER 9.5 vs best 1.4 (B-WS03-2825) [A]; no streaming diarization | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 53 | Gemini 2.5 Flash-Lite | Token-derived USD 0.039/h [C] S-WS11CLOUD2A-012; AA batch WER (B-WS03-452…454) [B, AA] | **Closed to new Gemini API projects**; the Google Cloud retirement date 2026-10-20 has passed (contradiction preserved); W20 not applied, so its price still scores | https://aistudio.google.com/docs/models/gemini-2.5-flash-lite.md |
| 54 | Canary-Qwen-2.5B | AA + OAL (B-WS03-333…335) [B]; Replicate route | English only; slow in AA speed group (B-WS03-336); removed from OAL 2026-12-09; no timestamps; no verified price | https://huggingface.co/nvidia/canary-qwen-2.5b |
| 55 | StepAudio 2.5 ASR | USD 0.05/h [C] S-WS01B-114; AA batch WER (B-WS03-394…396) [B, AA] | Chinese/English only; no diarization; ToS §4.1(ii) grants a perpetual, sublicensable licence over prompts including recordings | https://platform.stepfun.ai/docs/en/guides/models/audio |
| 56 | Chirp (first generation) | AA + OAL long-form (B-WS03-1851) [A] | Legacy, "not actively maintained", shutdown risk without a date; USD 0.96/h; no streaming or diarization | https://cloud.google.com/speech-to-text/docs/transcription-model |
| 57 | StepAudio 3 ASR Max | AA batch WER mid-table (B-WS03-079…081) [B, AA] | USD 0.60/h; no diarization; 2 GA languages; same ToS licence over recordings | https://platform.stepfun.ai/docs/en/guides/models/stepaudio-3-asr |
| 58 | Qwen3.5-Omni-Flash | 11/12 integration items [C] | General omni LLM: no timestamps, diarization or hotwords; AA AgentTalk WER far behind (B-WS03-520) [B, AA]; Singapore/Beijing only | https://www.alibabacloud.com/help/en/model-studio/qwen-omni |
| 59 | Gradium (default) | 11/12 integration items [C] | Worst-tier Coval WildASR (B-WS03-2828, -2869) [A] and AA accuracy; no diarization; 50-min session cap; credit plans only (W19 not applied) | https://docs.gradium.ai/guides/speech-to-text-overview |
| 60 | Voxtral Mini 3B (25.07) | AA batch WER (B-WS03-249…251) [B, AA] | Mistral's own API retired the model 2026-05-31; the only hosted route (DeepInfra) is known from AA alone; no diarization | https://huggingface.co/mistralai/Voxtral-Mini-3B-2507 |

**Note on ranks 6 and 14 (Zoom).** The catalogue keeps `zoom/zoom-scribe-en-pro-v2.1` and `zoom/zoom-scribe-en-pro` as
two records because AA lists two entries ("Zoom Scribe V2.1 Pro" and the earlier "V2 Pro"), but Zoom documents only
one callable id, `zoom-scribe-en-pro`, and the inferred reading (not confirmed by Zoom) is that it now serves v2.1
[S-WS01A-088, S-WS11CLOUD3A-005]. If the two are one underlying model, Leaderboard A has 59 distinct models (target
still met) and rank 14 describes a snapshot that may no longer be served. Reported to the coordinator; ranks unchanged.

#### 2.5 Provisional models and why they are not ranked

74 cloud models are provisional on A (full list in [`data/scoring/results.md`](data/scoring/results.md); the first 40 are
in the generated table above). Their scores are shown for completeness only and are **not comparable** with ranked
scores, because they rest on 15–60 % of the board's weight.

| Reason | Count | Examples (coverage) | What would make them rankable |
|---|---:|---|---|
| No batch accuracy evidence (required criterion) | 66 | Soniox `stt-async-v6` (45 %) — the auto-routed successor of rank 26; Cohere Transcribe 2 and 2 Nano (35 %) — Cohere's recommended successor of rank 17; Muse Voice Transcribe 1.0 (45 %; it has streaming evidence only and ranks 8 on the overall board); GPT-4o Transcribe Diarize (45 %, deprecated, shutdown 2027-02-26); Qwen-Audio 3.1 ASR Flash, Fun-ASR, Paraformer v2, Seed ASR 2.0 (35–45 %); smaller Whisper and Distil-Whisper sizes | A batch WER row in any comparison group (OAL, AA, Coval, vendor sets) or this programme's own protocol (07c) |
| Identity known only from a leaderboard | 5 | `zoom/scribe_v1` (55 %; no Zoom page names a "Scribe v1"), `bytedance/doubao` (family label, generation unknown), `amazon/nova-2-pro` (60 %, labelled Preview on the Bedrock pricing page), `polyai/dialog-owl-1.0`, `guava/daytona-stt` (15 %, Coval rows only) | An official page confirming the model name and API id |
| Coverage below 70 % | 3 | Rev `fusion` (55 %; deprecated 2026-08-20), MAI-Transcribe-1.5 (50 %, preview), Moondream Parakeet Ultra (50 %) | Attribution, cost and integration evidence |

Two provisional records matter for lifecycle: Alibaba `qwen3-asr-flash` is deprecated (the qwen3-asr family goes
offline 2027-03-01 and purchases stop 2026-12-30), and Soniox v6 replaces the ranked v5 on 2026-12-15 without any
accuracy evidence yet — a Soniox deployment after that date runs a model this board cannot score.

#### 2.6 Sensitivity analysis

![Leaderboard A rank stability](charts/r-cloud-batch.svg)

*Rank-stability chart for the top 40 (p5–p95 over 2,000 Dirichlet weight draws, plus the stress sets). Source of the
ranks: `data/scoring/results.json`; includes AA-derived criteria — Source: Artificial Analysis (artificialanalysis.ai),
internal use only.*

| Test | Result on Leaderboard A |
|---|---|
| Spearman ρ(H0, R1) | **0.962** (no-AA 0.954): the R1 re-weighting changes the order little; 9 of the R1 top 10 stay in the H0 top 10 |
| H0 | 27 models move ≥ 3 places, 3 move ≥ 10; 3 lose rank because coverage falls below 70 % (Granite Speech 3.3 8B, Qwen3-ASR-0.6B, Parakeet CTC 0.6B — models without native diarization lose weight under 20 % attribution). Largest move: Voxtral Small Transcribe 3 35 → 15 (H0's lower integration weight hides its preview terms) |
| Accuracy-heavy | 21 models move ≥ 3, none ≥ 10; top 10 unchanged except one swap |
| Cost-heavy | 37 models move ≥ 3, 12 move ≥ 10; **11 lose rank for want of a verified price**, including rank 1 MAI-Transcribe-2.5 and rank 10 Nemotron 3.5; AssemblyAI-STT-3.7 becomes #1; Whisper large-v3-turbo 19 → 4; Gemini 2.5 Flash-Lite 53 → 33 (a price new customers cannot buy, W20 open) |
| Privacy-heavy (integration ×1.5) | 28 move ≥ 3, 3 ≥ 10; the two Voxtral 3 previews fall (35 → 49, 42 → 53) because of no ZDR / training on preview data; Azure Speech standard rises 15 → 8 |
| Dirichlet rank range (p5–p95) | **Stable head:** ranks 1–3 stay within 1–4. 53 of 60 ranked models have a range ≥ 5 places and 42 ≥ 10. Widest in the top 20: Granite Speech 3.3 8B 4–28 (one accuracy group), Whisper large-v3-turbo 8–30, Cohere Transcribe 10–29, Speechmatics Enhanced 10–26, Qwen3-ASR-1.7B 8–25, Nemotron 3.5 6–22. Ranks below about 10 should be read as bands, not positions |

#### 2.7 No-AA comparison

Removing AA rows (`results-noaa.json`) leaves **29 ranked models** (shortfall of 1 against the 30 target) and changes the
head of the board. This is the variant that may feed presets or user-facing material (wiring decisions, AA terms §3).

| No-AA rank | Model | R1 rank (with AA) | Lifecycle | No-AA rank range |
|---:|---|---:|---|---|
| 1 | AssemblyAI-STT-3.7 | 2 | GA | 1–1 |
| 2 | Scribe v2 | 3 | GA | 2–2 |
| 3 | Universal-3.5 Pro | 8 | **deprecated** | 3–10 |
| 4 | NVIDIA Nemotron 3.5 Transcribe 30B-A4B | 10 | GA | 3–9 |
| 5 | Whisper large-v3-turbo | 19 | GA | 3–11 |
| 6 | Parakeet TDT 0.6B v2 | 20 | GA | 4–8 |
| 7 | Universal-3 Pro | 27 | **deprecated** | 5–15 |
| 8 | Granite Speech 3.3 8B | 9 | GA (superseded) | 3–19 |
| 9 | Voxtral Mini Transcribe 2 | 13 | **deprecated** | 5–16 |
| 10 | Speechmatics Enhanced | 16 | GA | 4–18 |
| 11 | Qwen3-ASR-0.6B | 11 | GA | 8–16 |
| 12 | Qwen3-ASR-1.7B | 12 | GA | 8–18 |
| 13 | Amazon Transcribe | 22 | GA | 9–17 |
| 14 | Cohere Transcribe (03-2026) | 17 | GA (superseded) | 7–19 |
| 15 | GPT-4o mini Transcribe | 47 | **deprecated** | 7–20 |

Material changes (≥ 3 places or loss of rank; full list in the generated block above):

- **Lose rank (31 models):** ranks 1 MAI-Transcribe-2.5, 4 Scribe v3, 5 MAI-Transcribe-2, 6 Zoom Scribe Pro v2.1,
  7 Gemini Transcribe 1, 14 Zoom Scribe Pro, 21 Rumble-2, 23 Gladia Solaria-3, 24 Azure LLM Speech, 29 Universal-2 and
  every preview model. Five of the R1 top 10 (ranks 1, 4, 5, 6, 7) have AA-only accuracy evidence and drop out.
- **Rise:** open-weight hosted models and long-established APIs with OAL, vendor-group or Speech Robust Bench evidence —
  Whisper large-v3-turbo 19 → 5, Parakeet TDT 0.6B v2 20 → 6, Universal-3 Pro 27 → 7, Speechmatics Enhanced 16 → 10,
  Amazon Transcribe 22 → 13, Whisper large-v2 34 → 17, GPT-4o mini Transcribe 47 → 15.
- **Consequence:** 4 of the no-AA top 15 are deprecated, so a user-facing shortlist built from the no-AA board has to
  skip them. The non-deprecated no-AA top 10 is AssemblyAI-STT-3.7, Scribe v2, Nemotron 3.5, Whisper large-v3-turbo,
  Parakeet TDT 0.6B v2, Granite Speech 3.3 8B, Speechmatics Enhanced, Qwen3-ASR-0.6B, Qwen3-ASR-1.7B and Amazon
  Transcribe. The strongest no-AA conclusions (ranks 1–2) are also the ones with the narrowest ranges.

#### 2.8 Deprecated, preview and lifecycle-limited models on Leaderboard A

None of the models below is recommended for new integration. Dates are from the vendor pages recorded in the catalogue
(`deprecation_notes`, re-read 2026-12-13/14 unless stated).

| Rank on A | Model | Status | Date | Named replacement |
|---:|---|---|---|---|
| 8 | Universal-3.5 Pro (pre-recorded id) | deprecated | 2026-11-17; retirement TBA, then routed | AssemblyAI-STT-3.7 |
| 13 | Voxtral Mini Transcribe 2 | deprecated | 2026-10-31; **retires 2027-04-30** | `voxtral-mini-transcribe-3-0` (preview) |
| 26 | Soniox stt-async-v5 | deprecated | **removed 2026-12-15**, then auto-routes | `stt-async-v6` (provisional, no accuracy evidence) |
| 27 | Universal-3 Pro (pre-recorded) | deprecated | 2026-11-17; retirement TBA | AssemblyAI-STT-3.7 |
| 32 | Resonant-1 | deprecated | no removal date; still the default when `model` is omitted | Rumble-2 |
| 34 | Whisper large-v2 via OpenAI `whisper-1` | route deprecated | **shutdown 2027-02-26** (open weights unaffected) | `gpt-transcribe` / `gpt-live-transcribe` |
| 43 | GPT-4o Transcribe | deprecated | **shutdown 2027-02-26** | `gpt-transcribe` / `gpt-live-transcribe` |
| 47 | GPT-4o mini Transcribe | deprecated | 2025-03-20 snapshot **2027-01-20**; other ids **2027-02-26** | as above |
| 50 | Modulate Velma-2 batch English VFast | deprecated | 410 Gone after **2027-05-24** | multilingual batch endpoint (different model) |
| 35, 42 | Voxtral Small / Mini Transcribe 3 | Public Preview | no ZDR; preview data may be used for training; 1-month deprecation notice | — |
| 44, 45 | Gemini 3.1 Pro Preview, Gemini 3 Flash Preview | preview | ≥ 2 weeks' notice; 3 Flash's replacement `gemini-3.6-flash` itself **retires 2027-01-28** | — |
| 53 | Gemini 2.5 Flash-Lite | GA but closed to new Gemini API projects | Google Cloud retirement 2026-10-20 passed (platforms disagree) | Gemini 3.5 Flash-Lite |
| 40 | Gemini 3.1 Flash-Lite | GA | earliest Gemini API shutdown 2027-05-07 | `gemini-3.5-flash-lite` |
| 60 | Voxtral Mini 3B (25.07) | open weights GA; Mistral API **retired 2026-05-31** | one third-party host left | — |
| 56 | Chirp (first generation) | legacy, "not actively maintained" | no date | Chirp 3 |
| 1, 5 | MAI-Transcribe-2.5, MAI-Transcribe-2 | lifecycle not stated by Microsoft | — | — |

Retired models are excluded from every board: for example Gemini 2.5 Pro (shut down 2026-12-01) and Gemini 2.0 Flash
(shut down 2026-06-01) do not appear. Mistral Transcribe 2's retirement (2027-04-30) and OpenAI's 2027-02-26 shutdown
fall inside a typical first-release window, so any integration plan in 11 should treat them as already gone.

### 3. Leaderboard G1 — best-value cloud (`value-cloud`)

#### 3.1 What the board measures

Spec §09 ranking 9 (cost efficiency), cloud half: **accuracy per dollar for recorded meeting audio**. R1 weights cost
50 %, accuracy 35 %, integration 15 % (01-research-plan §8.2; no spec H0, so no Spearman ρ). Cost is
`10 − 2 × log2(price / cheapest)` on the scored batch price per audio hour, cheapest USD 0.0272/h; it uses the cheapest
**non-deferred** tier (W18) and adds diarization surcharges where they are sold separately (W22). Accuracy uses the same
batch groups as Leaderboard A. Both cost and accuracy are required, so models without a verified price are provisional.
Evidence coverage: cost 47/47, accuracy 47/47, integration 45/47. **47 models are ranked; the spec sets no count target
for this board.** The price-only view, including TCO at volume, is in 09a (`generated/tco-batch.md`).

#### 3.2 Generated ranking

<!-- include: generated/lb-value-cloud.md -->

#### 3.3 Top 10: rationale and main weakness

| G1 # | Model | Why it ranks here (evidence, tier) | Main weakness | Primary URL |
|---:|---|---|---|---|
| 1 | Whisper large-v3-turbo | Cheapest scored route, Cloudflare Workers AI USD 0.0308/h [C] S-WS01C-007; 9/9 integration items; range 1–1 and **#1 without AA** | Accuracy well behind dedicated APIs (AA batch groups B-WS03-467…469 [B, AA]; OAL short-form [A]); no diarization; the price belongs to one host | https://huggingface.co/openai/whisper-large-v3-turbo |
| 2 | Fun-ASR-Realtime (2026-02-28) | Best in AA Earnings-22 and VoxPopuli batch groups (B-WS03-002…004) [B, AA]; USD 0.1692/h via the SDK's non-streaming file call [C] S-WS01B-050 | **China (Beijing) region only**; 3 languages; a real-time model with no async file API; dated snapshots were retired within about a year; AA-only accuracy (provisional without AA) | https://www.alibabacloud.com/help/en/model-studio/real-time-speech-recognition-user-guide |
| 3 | Gemini 2.5 Flash-Lite | Token-derived USD 0.039/h [C] S-WS11CLOUD2A-012 | **Not buyable by new Gemini API projects; W20 (drop the price) not applied**, so this rank is not actionable; weak AA accuracy (B-WS03-452…454); no diarization | https://aistudio.google.com/docs/models/gemini-2.5-flash-lite.md |
| 4 | Gemini 3.1 Flash-Lite | Token-derived USD 0.073/h [C]; 11/12 integration items | General LLM: no diarization or word timestamps; AA-only accuracy; earliest shutdown 2027-05-07 | https://aistudio.google.com/docs/models/gemini-3.1-flash-lite.md |
| 5 | Parakeet TDT 0.6B v3 | Telnyx USD 0.09/h [C] S-WS11CLOUD3A-028; 21 vendor accuracy groups (B-WS03-4074…) [C]; #3 without AA | Integration unscored (85 % coverage; W27 route mismatch open); no Asian or Indic languages; no native streaming | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |
| 6 | Scribe v2 | Strong accuracy across AA and 19 vendor groups (B-WS03-044…046, -4002) [C]; USD 0.20/h; #5 without AA | Superseded by Scribe v3; competitor-run evidence only | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 7 | Phi-4-multimodal-instruct | OAL per-set accuracy (B-WS03-2348…2350) [B]; Foundry serverless about USD 0.184/h [C]; #7 without AA | 40 s window needs chunking; no timestamps or diarization | https://huggingface.co/microsoft/Phi-4-multimodal-instruct |
| 8 | Soniox stt-async-v5 **DEP** | USD 0.10/h [C] S-WS01A-062; AA + vendor accuracy (B-WS03-234…236); #4 without AA | **Removed 2026-12-15**; its successor v6 has no accuracy evidence | https://docs.soniox.com/stt/concepts/speaker-diarization |
| 9 | Scribe v3 | AA batch accuracy (B-WS03-016…018) [B, AA]; USD 0.20/h | AA-only accuracy (provisional without AA); released 2026-11-09 | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 10 | Gemini Transcribe 1 | AA batch accuracy (B-WS03-051…053) [B, AA]; about USD 0.19/h; 12/12 integration items | Diarization ≤ 15 min / ≤ 8 speakers per request; AA-only accuracy | https://aistudio.google.com/docs/models/gemini-transcribe-1 |

#### 3.4 Provisional models, sensitivity and no-AA comparison

- **Provisional (109):** 65 lack a verified generally available batch price (17 of them have accuracy evidence but no
  price, for example MAI-Transcribe-2.5 and Granite Speech 3.3 8B), 41 lack batch accuracy, 3 have leaderboard-only
  identity. Real-time-only models such as Gemini Transcribe Live 1 are provisional here because they have neither a
  batch price nor batch accuracy; they are ranked in 05.
- **Sensitivity** ([chart](charts/r-value-cloud.svg)): only one stress set (accuracy-heavy, cost and accuracy 43.5 %
  each). 19 models move ≥ 3 places and one ≥ 10 (Chirp 2 37 → 25, held back by its USD 0.96/h W18 price); 9 of the top
  10 are unchanged; the cheap Gemini LLMs fall (2.5 Flash-Lite 3 → 10, 3.1 Flash-Lite 4 → 9) and Scribe v2 rises 6 → 3.
  Whisper large-v3-turbo is #1 in every draw (range 1–1). 35 of 47 models have a Dirichlet range ≥ 5 places.

![Leaderboard G1 rank stability](charts/r-value-cloud.svg)

*Includes AA-derived accuracy — Source: Artificial Analysis (artificialanalysis.ai), internal use only.*

- **No-AA (21 ranked):** Fun-ASR-Realtime, both Gemini Flash-Lite models, Scribe v3, Gemini Transcribe 1, StepAudio
  2.5 ASR, Gemini 3 Flash Preview, Rumble-2, Solaria-3, Zoom Scribe Pro v2.1 and others lose rank (26 in all). The
  no-AA top 10 is Whisper large-v3-turbo, GPT-4o mini Transcribe (**DEP**, 24 → 2), Parakeet TDT 0.6B v3, Soniox v5
  (**DEP**), Scribe v2, AssemblyAI-STT-3.7 (11 → 6), Phi-4-multimodal, Cohere Transcribe (13 → 8), Universal-3 Pro
  (**DEP**, 22 → 9) and Voxtral Mini Transcribe 2 (**DEP**, 15 → 10). **Four of the no-AA value top 10 are
  deprecated**; after removing them the next non-deprecated models are Azure Speech standard (11), Gemini 3.5
  Transcribe (13), Voxtral Small 24B (14) and Gladia Solaria-1 (15).

### 4. Overall production suitability — cloud (`overall-production`)

#### 4.1 What the board measures

Spec §09 ranking 10 (overall production suitability), **cloud half**. It is split from the local half (Leaderboard B,
04) on purpose: cloud and local accuracy evidence come from incompatible comparison groups, and one pooled score would be
the "misleading universal score" the spec prohibits (01-research-plan §8.5). The board admits batch and streaming
cloud models. R1 weights: accuracy 25 %, attribution 15 %, latency 10 %, robustness 15 %, cost 10 %, integration 25 %.
Accuracy is the mean of a batch source and a streaming source, so the same AA AgentTalk audio is not counted twice
(W6); latency is relative to the best model within each evaluator (AA, Coval, Pipecat; W5). Stress sets:
accuracy-heavy and privacy-heavy. Evidence coverage among the 82 ranked: accuracy 82/82, attribution 81/82, integration
82/82, cost 55/82, **latency 49/82, robustness 39/82**. 82 models are ranked (no spec count target; no-AA 53).

#### 4.2 Generated ranking

<!-- include: generated/lb-overall-production.md -->

#### 4.3 Top 10: rationale and main weakness

| Overall # | Model | Why it ranks here (evidence, tier) | Main weakness | Primary URL |
|---:|---|---|---|---|
| 1 | AssemblyAI-STT-3.7 (pre-recorded) | Best combined attribution and robustness among top models: native diarization plus 13 diarization groups, vendor noise/accent sets (B-WS03-3848, -3985) [C]; accuracy across 16 groups (B-WS03-086…088, -3984) [C]; **#1 without AA** | Batch model only (its real-time sibling is ranked separately); released 2026-11-17 with vendor-run evidence (Tier C) | https://www.assemblyai.com/docs/getting-started/models |
| 2 | Scribe v2 | Accuracy across AA and 19 groups, robustness (B-WS03-3903, -4003) [C]; 10/11 integration items; **#2 without AA**; #1 under privacy-heavy | Superseded by Scribe v3; weak AA NOTSOFAR-1 diarization group | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 3 | Scribe v3 | AA batch accuracy (B-WS03-016…018) [B, AA]; 32-speaker diarization [C] S-WS01A-056 | AA-only accuracy, provisional without AA; v3 diarization unbenchmarked | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 4 | MAI-Transcribe-2 | Attribution (diarization + word timestamps, AA diarization groups) [C, AA]; 8/8 integration items | USD 0.54/h; batch/sync only; lifecycle unstated; AA-only accuracy (provisional without AA); range 2–12 | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 5 | AssemblyAI-STT-3.7-Realtime-Agent | Streaming accuracy over AA, Coval STT v3 and Pipecat groups (B-WS03-733…735, -2707) [B]; Coval WildASR robustness (B-WS03-2806, -2840) [A]; latency in Coval and Pipecat groups (B-WS03-3100, -3101) [B]; #5 without AA | Built for voice agents: 50 % dearer than AssemblyAI-STT-3.7-Realtime (USD 0.45 vs 0.30/h), which AssemblyAI recommends for diarization; streaming diarization beta (10 speakers); billed on session time | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 6 | Zoom Scribe Pro (`zoom-scribe-en-pro`) | Diarization in Fast, Batch and Live; latency from Pipecat Live mode (median TTFS 391 ms) [B]; AA accuracy [B, AA] | English only, premium access, unversioned id; probably the same callable model as #10 (§2.4 note) | https://developers.zoom.us/docs/ai-services/scribe.md |
| 7 | Gemini Transcribe 1 | AA batch accuracy [B, AA]; 12/12 integration items; about USD 0.19/h | Diarization ≤ 15 min / ≤ 8 speakers per request; batch only; AA-only accuracy | https://aistudio.google.com/docs/models/gemini-transcribe-1 |
| 8 | Muse Voice Transcribe 1.0 | Streaming accuracy in AA and Pipecat groups (B-WS03-643…645, -3244) [B]; native streaming diarization; USD 0.18/h for both streaming and file, ZDR at price parity [C] S-WS01A-084 | Turn-level timestamps only (no word level); 10 min / 32 MB per file request; lifecycle GA inferred, not labelled; **falls to 25 without AA** | https://dev.meta.ai/docs/speech-to-text |
| 9 | Gemini Transcribe Live 1 | Best in AA AgentTalk and VoxPopuli streaming groups and in Pipecat pooled semantic WER (B-WS03-571…573, -3349) [B]; 12/12 integration items; #3 without AA | No diarization or word timestamps (attribution 1.0); 10-minute session cap; released 2026-12-10; widest top-10 range (1–23); weak AA final latency (B-WS03-578) | https://aistudio.google.com/docs/models/gemini-transcribe-live-1 |
| 10 | Zoom Scribe Pro v2.1 | Best in all five Coval WildASR groups (B-WS03-2805, -2839, -2873) [A]; AA accuracy [B, AA]; **#4 without AA** | English only; weak latency score; USD 0.348/h with diarization | https://developers.zoom.us/docs/ai-services/scribe/speech-configuration.md |

#### 4.4 Provisional models, sensitivity and no-AA comparison

- **Provisional (78):** 55 have no accuracy evidence, 18 fall below 70 % coverage (including MAI-Transcribe-2.5 at 65 %:
  it has no price and no latency evidence on this board), 5 have leaderboard-only identity. AssemblyAI-STT-3.7-Realtime,
  Soniox v6 and Cohere Transcribe 2 are among those without accuracy evidence.
- **Sensitivity** ([chart](charts/r-overall-production.svg)): accuracy-heavy moves 50 of 82 models ≥ 3 places (8 ≥ 10),
  privacy-heavy 45 (5 ≥ 10). The top 10 is nearly stable (9 of 10 under accuracy-heavy, 10 of 10 under privacy-heavy,
  where Scribe v2 becomes #1). Ranges are wide: 78 of 82 ranked models span ≥ 5 places and 69 span ≥ 10. Only ranks 1–3
  (ranges 1–4, 1–3, 3–6) are tight enough to treat as ordered. Gemini Transcribe Live 1 (1–23) and Zoom Scribe Pro v2.1
  (5–20) are the least certain of the top 10.

![Overall production (cloud) rank stability](charts/r-overall-production.svg)

*Includes AA-derived criteria — Source: Artificial Analysis (artificialanalysis.ai), internal use only.*

- **No-AA (53 ranked):** Scribe v3, MAI-Transcribe-2, Gemini Transcribe 1, Fun-ASR-Realtime, Solaria-3, Azure LLM Speech
  and Universal-2 lose rank; Muse Voice Transcribe falls 8 → 25 and Scribe v3 Live 14 → 21. Risers: Gemini Transcribe
  Live 1 9 → 3, Zoom Scribe Pro v2.1 10 → 4, Whisper large-v3-turbo 15 → 6, Rumble-2 13 → 7, Parakeet TDT 0.6B v2
  21 → 8, Speechmatics Enhanced 36 → 11, Whisper large-v2 32 → 15. The no-AA top 5 (AssemblyAI-STT-3.7, Scribe v2,
  Gemini Transcribe Live 1, Zoom Scribe Pro v2.1, AssemblyAI-STT-3.7-Realtime-Agent) are all GA; deprecated models
  first appear at no-AA 12 (Voxtral Mini Transcribe 2) and 13 (Universal-3.5 Pro).

### 5. Score versus effective price (Pareto view)

The Pareto charts plot each Leaderboard A model that has a scored price: its board score (this programme's own
weighted score, not a WER) against its effective list price per audio hour on a log axis. A model is Pareto-optimal
when no other model is both cheaper and higher-scoring. Table views: `charts/data/p-cloud-batch-score-vs-price*.csv`.

![Cloud batch score vs effective price — no-AA variant (shareable)](charts/p-cloud-batch-score-vs-price-noaa.svg)

| Variant | Points | Pareto-optimal models (price USD/h, score) |
|---|---:|---|
| **No-AA** (shareable; `p-cloud-batch-score-vs-price-noaa.svg`) | 21 | Whisper large-v3-turbo (0.0308; 7.41), Scribe v2 (0.20; 8.21), AssemblyAI-STT-3.7 (0.23; 8.42) |
| With AA (internal; `p-cloud-batch-score-vs-price.svg`) | 45 | Whisper large-v3-turbo (0.0308; 6.65), Voxtral Mini Transcribe 2 **DEP** (0.18; 6.81), Gemini Transcribe 1 (0.19; 7.30), Scribe v2 (0.20; 8.04), AssemblyAI-STT-3.7 (0.23; 8.16) |

*The internal chart includes AA-derived scores — Source: Artificial Analysis (artificialanalysis.ai), internal use only.
Scores and prices are copied from the chart CSVs, which are generated from `results*.json` and the price tables.*

Reading: in both variants the frontier is short and cheap. Above about USD 0.23/h no model improves the batch score,
so the dearer APIs on Leaderboard A (Speechmatics Enhanced USD 0.75/h, Google Chirp family USD 0.96/h under W18,
MAI-Transcribe-2 USD 0.54/h) are dominated on this weighting; they may still win on criteria the board weights lightly
(residency, on-premises option, enterprise terms) — see 09a/09b. Models without a verified price (MAI-Transcribe-2.5,
Nemotron 3.5, Granite Speech 3.3 8B, Qwen3-ASR) are absent from the chart, not dominated. The real-time equivalent
(`charts/p-cloud-realtime-score-vs-price-noaa.svg`) is discussed in 05.

### Limitations and open questions

| Item | Effect on these boards | Status |
|---|---|---|
| AA dependence: 30 of 60 A-ranked models have AA-only batch accuracy; no-AA A ranks 29 (< 30 target) | Ranks 1, 4–7, 14, 21, 23, 24 and others have no shareable basis | Open — AA written consent and counsel review needed before any AA-derived ranking is shown to users ([S-WS03-040], [S-WS03-041]) |
| Robustness evidence 26/60 on A, 39/82 on overall | Robustness is renormalised away for most models; far-field multi-party meeting WER is a gap, not a zero | Open — this programme's own protocol (07c) is the remedy; no benchmark was run here |
| Accuracy on vendor-run tables | AssemblyAI's batch tables (Tier C, competitor-run) supply most non-AA groups for proprietary APIs | Preserved as Tier C |
| W20 not applied (Gemini 2.5 Flash-Lite price) | Ranks G1 #3 and A #53 rest on a price new customers cannot pay | Open (decisions-applied.md) |
| W19 (Gradium credit-plan price) and W27 (Parakeet v3 route mismatch) not applied | Small cost / integration effects (A #59, #33; G1 #5) | Open |
| Zoom Scribe Pro double record (ranks 6/14 on A, 6/10 overall) | Possible double count of one callable id | Reported to the coordinator |
| Reson8 price conflict (AA USD 1.34/h vs vendor EUR 0.16/0.24 per h) | Rumble-2 cost score uses the vendor rate | Open, both values preserved |
| Mistral prices from mistral.ai/news (HTTP 503 on 2026-12-14) | Voxtral Mini Transcribe 2 price not re-verified | Recorded evidence used |
| Mistral Voxtral 3 Public Preview: no ZDR, preview data may be used for training | Integration 2/9; excluded from any recommendation | Vendor terms |
| Lifecycle churn: OpenAI 2027-02-26, Mistral 2027-04-30, Soniox v5 2026-12-15, Alibaba qwen3-asr 2027-03-01 (purchases stop 2026-12-30), Gemini 3.6 Flash 2027-01-28 | Several ranked or provisional models disappear within months | Re-check before integration (11) |
| Primary links in the generated tables | On A, 7 rows link a page about a different model (ranks 4, 20, 28, 40, 44, 45, 60) and 4 a non-specific page (15, 24, 53, 58); §2.4 gives corrected URLs | Reported to the coordinator |
| Newly released successors without accuracy evidence (Soniox v6, Cohere Transcribe 2, AssemblyAI-STT-3.7-Realtime) | Current models cannot be scored while their predecessors rank | Open |

### Sources used

Ranks, scores, coverage, confidence and rank ranges: [`data/scoring/results.json`](data/scoring/results.json),
[`results-noaa.json`](data/scoring/results-noaa.json), `data/scoring/derived/{cloud-batch,value-cloud,overall-production}--*.csv`;
method [01-research-plan.md](01-research-plan.md) §8; wiring decisions W5, W6, W14, W18–W22, W27 and the AA data terms in
[`data/scoring/wiring-decisions.md`](data/scoring/wiring-decisions.md); open table decisions in
`data/scoring/tables/decisions-applied.md`; lifecycle and capability fields from
[`data/model-catalog.json`](data/model-catalog.json). Full URLs are in `13-bibliography.md`.

- **Evaluators and leaderboards (Tier A/B):** Artificial Analysis non-streaming leaderboard and terms [S-WS01C-132]
  (alias S-WS03-008), [S-WS03-040], [S-WS03-041]; Hugging Face Open ASR Leaderboard [S-WS03-002]; Coval benchmarks
  [S-WS03-026].
- **Microsoft:** [S-WS01A-020], [S-WS01A-021], [S-WS01A-022], [S-WS01A-023], [S-WS01A-025], [S-WS01A-029],
  [S-WS11CLOUD5B-027].
- **AssemblyAI:** [S-WS01A-032], [S-WS01A-033], [S-WS11CLOUD5A-003].
- **ElevenLabs:** [S-WS01A-056], [S-WS01A-057], [S-WS01A-058].
- **Google:** [S-WS01A-040], [S-WS01A-042], [S-WS11CLOUD2A-012].
- **Zoom:** [S-WS01A-088], [S-WS11CLOUD3A-005].
- **Meta, OpenAI, AWS, Rev, Soniox:** [S-WS01A-084], [S-WS01A-006], [S-WS01A-051], [S-WS01A-071], [S-WS01A-062].
- **European and Asian vendors:** Speechmatics [S-WS01B-002]; Gladia [S-WS01B-016], [S-WS01B-022]; Mistral
  [S-WS01B-042], [S-WS01B-046]; Alibaba [S-WS01B-050]; Smallest AI [S-WS01B-102]; StepFun [S-WS01B-114]; Reson8
  [S-WS11CLOUD4-024].
- **Hosted open-weight routes and model cards:** Cloudflare Workers AI [S-WS01C-007]; NVIDIA Nemotron 3.5 card
  [S-WS01C-027]; Telnyx [S-WS11CLOUD3A-028].
