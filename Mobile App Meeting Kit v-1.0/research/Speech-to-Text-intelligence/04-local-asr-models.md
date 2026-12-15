# 04 — Local ASR Models: Leaderboard B, Device Classes and Local Value (G2)



## Key findings

- **Leaderboard B ranks 40 local models; the target of 10 is met by count.** Top ten, in order: Moonshine Base (English), Phonon-2, TheWhisper Large V3 Turbo, Granite Speech 5.0 470M TurboCTC, Moonshine Tiny (English), Whisper small, Whisper medium, Moondream Parakeet Ultra, Whisper tiny, Parakeet TDT 0.6B v3. Ranks 1–6 are identical with and without Artificial Analysis (AA) rows. Confidence is "Medium" for all ten.
- **Board B measures offline suitability, not accuracy.** Accuracy carries 30% of the weight; footprint (15%), integration (20%), speed (15%), attribution (10%) and robustness (10%) carry the rest, so small, permissively licensed, widely ported models lead. On the one Tier A cross-model snapshot in the catalogue (Open ASR Leaderboard paper snapshot, A100), the lowest average WER among the 19 open models in that snapshot belongs to Cohere Transcribe (5.42), Granite 4.0 1B Speech (5.52) and Canary-Qwen-2.5B (5.63). They rank 28, 22 and 40 on Board B. Parakeet TDT v2 (6.05) and v3 (6.32) pair near-top accuracy with RTFx above 3,300 in the same snapshot.
- **The evidence under the top two is thin.** Moonshine Base's accuracy score comes from one Tier B study (10.09% mean WER on the 7-set Open ASR average under *simulated* 8-bit quantisation) and its speed score from one 7.7 s utterance on one phone (Tier C), run on a "Base-EN v2" sherpa-onnx package that the catalogue marks as possibly a different release from this v1 record (§6, item 2). Phonon-2's scores rest on vendor-run Apple M5 Pro benchmarks (Tier C) and its card lists no phone benchmark. The narrow rank ranges (1–1, 2–2) show the ranking is stable under reweighting. They do not show that the evidence is strong.
- **Phones: usable but thinly evidenced.** The mobile board ranks 12 models (29 provisional); speed evidence exists for 4 of the 12, all Tier C, and only 2 of those (Moonshine Base, Whisper small) were measured on a phone. The other two (Phonon-2, Parakeet v3) take their speed score from an Apple M5 Pro laptop. On a 2 GB entry phone Whisper small runs at real-time factor (RTF) 6.39 and Whisper base.en at 2.25 (both slower than real time); Moonshine Base reaches 0.61. No battery or thermal data exist for phones.
- **Workstations and servers: NVIDIA-only runtimes narrow the field.** The server board is led by Whisper medium, Granite 5.0 470M and TheWhisper. Moondream's Photon runtime and TheStage's ElasticModels server engines run on NVIDIA GPUs only (TheWhisper's Apple and Android SDKs are separate products). Moonshine Base, Phonon-2 and Moonshine Tiny are *provisional* on the server board (coverage 65%, no server-class speed or robustness evidence).
- **Licences: 6 of the top 10 are open-source, 4 are open-weight.** Open-source (weights and code OSI-approved, no added conditions): Moonshine Base and Tiny (MIT), Granite 5.0 470M (Apache-2.0), Whisper tiny, small and medium (MIT, Hub tag Apache-2.0). Open-weight (CC-BY-4.0 weights): Phonon-2, TheWhisper, Parakeet Ultra, Parakeet v3. The catalogue records commercial use as allowed for the checkpoints. Caveats: CC-BY-4.0 attribution; Parakeet Ultra's vendor runtime has no declared licence; TheWhisper's optimised engines need a vendor token; Phonon-2's training audio includes CC-BY-SA CHiME-6 (open item). This is not legal advice.
- **Offline use is documented for all ten but tested for none by this programme.** After a one-time download, inference is local. Hugging Face Hub libraries, ONNX Runtime builds and vLLM send telemetry or revalidation requests by default unless switched off (§3.5). TheStage's Android and Apple SDKs need network access for token validation and engine downloads.
- **"Provisional" does not mean "no data".** 70 of the 105 provisional models on Board B have WER or CER rows in `data/model-benchmarks.csv` but no scoring comparison group produced an accuracy value for them (examples: Whisper base.en and small.en, Moonshine Streaming Tiny, Small and Medium, Moondream Parakeet Redux, Cohere Transcribe 2 Nano). The ranked list is therefore the set of models comparable under the group rules, not a survey of every local model.

## Scope and evidence base

- **Inputs.** Scores, ranks, coverage, confidence, rank ranges, sensitivity and the no-AA variant come only from `data/scoring/results.json` and `results-noaa.json` (scoring run of 2026-12-14), rendered in `drafts/generated/lb-overall-production-local.md`, `lb-local-mobile.md`, `lb-local-desktop.md`, `lb-local-server.md` and `lb-value-local.md`. Model facts come from `data/model-catalog.json`, the verified `licence-openness` and `integration-local` tables (`data/scoring/tables/`), `data/reconcile/openness-normalisation.md`, and benchmark rows in `data/model-benchmarks.csv` (ids `B-WS..-NNN`). Research dates: 2026-12-12 to 2026-12-14.
- **What this section is not.** This programme ran no benchmark, installation, device test or security audit. Every figure is a published figure with its tier. Sources were not re-opened for this section; "not re-verified" items follow the WS10 audit.
- **Tiers.** A = independent reproducible benchmark; B = peer-reviewed or independently documented technical evidence; C = official documentation, model cards, vendor-reported figures; D = community or unverified secondary reports.
- **Artificial Analysis (AA) data terms.** Rows from AA are internal decision material only. None of the top ten on Board B depends on AA rows. Where this section quotes an AA-influenced rank it says so and gives the no-AA rank. Source: Artificial Analysis (artificialanalysis.ai); not for redistribution as a table and not for product presets without AA's written consent (`data/scoring/wiring-decisions.md`).

## 1. How to read the local leaderboards

### 1.1 Boards and weights

| Board | Id | Question it answers | R1 weights (%) | Ranked / provisional | Spearman ρ (H0, R1) |
|---|---|---|---|---|---|
| **B** — top local-only models | `overall-production-local` | Which locally runnable model is best overall for offline use? | accuracy 30, attribution 10, speed 15, robustness 10, footprint 15, integration 20 | 40 / 105 | not computed (one weight set) |
| Local mobile | `local-mobile` | Best on a phone | accuracy 25, attribution 5, speed 20, robustness 10, footprint 25, integration 15 | 12 / 29 | 0.867 |
| Local desktop / laptop | `local-desktop` | Best on a laptop or desktop | accuracy 30, attribution 10, speed 15, robustness 10, footprint 20, integration 15 | 33 / 84 | 0.941 |
| Local workstation / server | `local-server` | Best on a GPU workstation or self-hosted server | accuracy 35, attribution 10, speed 20, robustness 15, footprint 5, integration 15 | 31 / 100 | 0.818 |
| **G2** — best value local | `value-local` | Best accuracy for the compute and memory used | footprint 30, speed 20, accuracy 35, integration 15 | 37 / 107 | not computed (one weight set) |

Weights are those printed in the generated tables. `01-research-plan.md` §8.2 prints one "Local R1" column (footprint 20, integration 15) that equals the desktop board; Board B uses footprint 15 and integration 20 (see §6, item 8).

### 1.2 Eligibility and counting

- **Eligible:** dedicated ASR, audio-language models, ASR-plus-diarization services and OS engines with a downloadable or OS-provided local artefact, tagged for the board's device class. Retired models are excluded. Records marked `count_as_distinct_model: false` (build or route records such as Core ML ports) are excluded (decision W14).
- **Counted by underlying model**, never by hosting route. A model that is also sold through a cloud host appears once, with its local artefact (for example Whisper medium, Parakeet TDT v3).
- **Ranked** = `official-verified`, coverage of at least 70%, and evidence for the required criteria (accuracy, plus footprint on G2). **Provisional** = anything else. A missing criterion is never scored as 0; the score renormalises over the criteria that have evidence.
- **Deprecated models** stay listed with a flag (CrisperWhisper v1, rank 30 on Board B, is flagged deprecated) and are not recommended for new integration. Research-only models carry a "research" flag (OWSM-CTC v3.1 and v4).

### 1.3 What each sub-score means

| Criterion | How it is scored | Reading caution |
|---|---|---|
| Accuracy | 10 × (best WER ÷ own WER) inside each comparison group (same dataset, normaliser, evaluator), averaged across the groups the model appears in, weighted by meeting relevance and tier | Models appear in different groups, so sub-scores are not like-for-like across models (§6, item 5) |
| Attribution | Rubric. Observed values on these boards: 4 = no native diarization but word timestamps allow external alignment; 2 = segment timestamps only; 1 = timestamps unknown | Says nothing about diarization quality. Diarization is ranked separately (Leaderboard D) |
| Speed | log2 relative to the best model inside each hardware or evaluator group (2× slower scores 8) | A model alone in a group is its own best and scores 10 |
| Robustness | Comparison groups (accent, noise) where numbers exist | Missing for most models: 10 of 40 on Board B |
| Footprint | Mean of a RAM band (≤1 GB = 10, ≤2 = 8, ≤4 = 6, ≤8 = 4, ≤16 = 2, else 1) and a disk band (≤0.25 GB = 10, ≤0.5 = 8, ≤1 = 6, ≤2 = 4, ≤4 = 2, else 1) | Published sizes, not measured; the same bands apply on every board |
| Integration | 12-item checklist: commercial licence clear, redistribution allowed, ungated download, offline verified, no default telemetry, cross-platform runtime, quantised artefacts, active maintenance, long-form support, word timestamps, revision pinning, several runtimes | "Offline verified" and "no default telemetry" are *documented*, not tested by this programme (switches such as `HF_HUB_DISABLE_TELEMETRY=1` count as meeting the item) |

## 2. Leaderboard B — top local-only models

### Leaderboard B — Top local-only models (overall offline suitability; ranking #10, local models) — generated ranking (`overall-production-local`)

*Generated by `scripts/render_leaderboards.py` from `data/scoring/results.json` and `results-noaa.json` — do not edit numbers by hand.*

Weights R1: accuracy 30%, attribution 10%, speed 15%, robustness 10%, footprint 15%, integration 20%

**Target:** Leaderboard B (spec §13: top 10 local-only) — 40 models ranked — target met.

| Rank | Model | Developer | Deployment | Score | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Decisive evidence (criterion score [tier] evidence) | Flags | Primary source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Moonshine Base (v1, English) (`moonshine-ai/moonshine-base`) | Moonshine AI (formerly Useful… | local-mobile, local-desktop, local-server, browser | 8.83 | 90% | Medium (0.61) | 1–1 | 1 | accuracy 8.5 [B] B-WS08-308; integration 10.0 [C] S-WS13TABT22-007;S-WS13TABT22-019;S-WS1…; footprint 10.0 [C] S-WS11OPEN3-007;S-WS11OPEN3-009;S-WS11O… | — | https://huggingface.co/moonshine-ai/moonshine-base |
| 2 | Phonon-2 (Fermion Research) (`fermionresearch/phonon-2`) | Fermion Research (re-trained… | local-mobile, local-desktop, local-server | 8.70 | 90% | Medium (0.54) | 2–2 | 2 | accuracy 8.1 [C] B-WS08-064;B-WS08-065;B-WS08-069; integration 10.0 [C] S-WS02-096;S-WS11OPEN4-028;S-WS13TABT40…; footprint 10.0 [C] S-WS11OPEN4-029;S-WS11OPEN4-028;S-WS11O… | — | https://huggingface.co/FermionResearch/Phonon-2 |
| 3 | TheWhisper Large V3 Turbo (`thestageai/thewhisper-large-v3-turbo`) | TheStage AI | local-mobile, local-desktop, local-server | 8.02 | 75% | Medium (0.45) | 3–5 | 3 | accuracy 9.1 [C] B-WS02-107;B-WS02-108; integration 10.0 [C] S-WS02-096;S-WS02-110;S-WS13TABT39-014;…; speed 5.9 [C] B-WS02-109 | — | https://huggingface.co/TheStageAI/thewhisper-large-v3-turbo |
| 4 | Granite Speech 5.0 470M TurboCTC (`ibm-granite/granite-speech-5.0-470m-turboctc`) | IBM | local-mobile, local-desktop, local-server | 7.99 | 90% | Medium (0.54) | 3–6 | 4 | accuracy 8.0 [C] B-WS02-127;B-WS02-128; integration 10.0 [C] S-WS02-096;S-WS11OPEN5B-003;S-WS13TABT1…; speed 10.0 [C] B-WS02-129 | — | https://huggingface.co/CohereLabs/cohere-transcribe-2.0 |
| 5 | Moonshine Tiny (v1, English) (`moonshine-ai/moonshine-tiny`) | Moonshine AI (formerly Useful… | local-mobile, local-desktop, local-server, browser | 7.82 | 75% | Medium (0.53) | 3–8 | 5 | integration 10.0 [C] S-WS13TABT22-008;S-WS13TABT22-019;S-WS1…; accuracy 6.6 [B] B-WS08-303; footprint 10.0 [C] S-WS11OPEN3-008;S-WS11OPEN3-009;S-WS11O… | — | https://huggingface.co/moonshine-ai/moonshine-tiny |
| 6 | Whisper small (`openai/whisper-small`) | OpenAI | local-mobile, local-desktop, browser | 7.77 | 90% | Medium (0.54) | 4–8 | 6 | accuracy 8.8 [C] B-WS03-1884;B-WS03-1885;B-WS03-1886;B-W…; integration 10.0 [C] S-WS02-006;S-WS02-010;S-WS02-095;S-WS08…; footprint 9.0 [C] S-WS02-006;S-WS02-009;S-WS02-010;S-WS02… | — | https://huggingface.co/openai/whisper-small |
| 7 | Whisper medium (`openai/whisper-medium`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 7.42 | 100% | Medium (0.62) | 5–14 | 9 | accuracy 9.3 [C] B-WS03-1879;B-WS03-1880;B-WS03-1881;B-W…; integration 10.0 [C] S-WS02-010;S-WS08-002;S-WS09-013;S-WS09…; robustness 8.7 [B] B-WS07-091 | — | https://huggingface.co/openai/whisper-medium |
| 8 | Moondream Parakeet Ultra (`moondream/parakeet-ultra`) | Moondream | cloud-hosted-open-weight, local-server, local-desktop | 7.40 | 90% | Medium (0.54) | 5–13 | 10 | accuracy 9.0 [C] B-WS08-057;B-WS08-058;B-WS08-062;B-WS02…; integration 8.2 [C] S-WS01C-031;S-WS02-103;S-WS09-069;S-WS1…; speed 8.8 [C] B-WS08-061;B-WS02-113 | — | https://huggingface.co/moondream/parakeet-ultra |
| 9 | Whisper tiny (`openai/whisper-tiny`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 7.16 | 90% | Medium (0.54) | 7–21 | 11 | integration 10.0 [C] S-WS02-010;S-WS02-095;S-WS08-002;S-WS09…; footprint 10.0 [C] S-WS11OPEN1-001;S-WS11OPEN1-002;S-WS11O…; accuracy 4.9 [C] B-WS03-1894;B-WS03-1895;B-WS03-1896;B-W… | — | https://huggingface.co/openai/whisper-tiny |
| 10 | Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | NVIDIA | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 7.15 | 100% | Medium (0.60) | 8–13 | 12 | accuracy 6.7 [C] B-WS03-4074;B-WS03-4077;B-WS03-4078;B-W…; integration 10.0 [C] S-WS01C-022;S-WS02-022;S-WS02-023;S-WS0…; speed 9.0 [C] B-WS08-054;B-WS03-1721;B-WS03-1840;B-WS… | — | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |
| 11 | Parakeet CTC 1.1B (English; HF checkpoint) (`nvidia/parakeet-ctc-1.1b`) | NVIDIA | local-server | 7.10 | 75% | Medium (0.63) | 7–19 | 13 | integration 10.0 [C] S-WS01C-098;S-WS02-021;S-WS02-096;S-WS0…; accuracy 6.1 [A] B-WS03-1735;B-WS03-1849; speed 9.2 [A] B-WS03-1736;B-WS03-1850 | — | https://huggingface.co/nvidia/parakeet-ctc-1.1b |
| 12 | NVIDIA NeMo FastConformer-CTC Large (en) (`nvidia/stt_en_fastconformer_ctc_large`) | NVIDIA (NeMo team) | local-desktop, local-server | 6.98 | 90% | Medium (0.62) | 8–22 | 14 | integration 9.1 [D] S-WS09-013;S-WS09-020;S-WS09-032;S-WS11…; accuracy 5.5 [B] B-WS03-2566;B-WS03-2567;B-WS03-2568;B-W…; speed 10.0 [A] B-WS03-1744 | — | https://huggingface.co/nvidia/stt_en_fastconformer_ctc_large |
| 13 | Whisper base (`openai/whisper-base`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 6.95 | 100% | Medium (0.62) | 8–24 | 15 | integration 10.0 [C] S-WS01A-114;S-WS09-017;S-WS09-018;S-WS0…; accuracy 6.7 [C] B-WS03-1889;B-WS03-1890;B-WS03-1891;B-W…; footprint 10.0 [C] S-WS11OPEN1-003;S-WS11OPEN1-004;S-WS11O… | — | https://huggingface.co/openai/whisper-base |
| 14 | Parakeet TDT 0.6B v2 (English) (`nvidia/parakeet-tdt-0.6b-v2`) | NVIDIA | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.85 | 100% | High (0.73) | 11–20 | 8 | integration 9.2 [C] S-WS02-012;S-WS02-022;S-WS02-024;S-WS02…; accuracy 6.0 [B, AA] B-WS03-497;B-WS03-499;B-WS03-498;B-WS03…; speed 9.1 [A] B-WS03-1718 | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 15 | Canary 1B Flash (`nvidia/canary-1b-flash`) | NVIDIA (NeMo) | local-desktop, local-server | 6.79 | 75% | Medium (0.47) | 9–19 | 16 | accuracy 8.0 [B] B-WS03-2466;B-WS03-2467;B-WS03-2468;B-W…; integration 10.0 [D] S-WS02-024;S-WS02-096;S-WS02-110;S-WS09…; attribution 4.0 [C] S-WS11OPEN2-003;S-WS11OPEN2-004;S-WS11O… | — | https://huggingface.co/nvidia/canary-1b-flash |
| 16 | Rumble-2-Flash (`reson8/rumble-2-flash`) | Reson8 | local-desktop, local-server | 6.76 | 90% | Medium (0.54) | 12–20 | 17 | accuracy 7.8 [C] B-WS02-115;B-WS02-116; integration 9.1 [C] S-WS02-075;S-WS02-094;S-WS02-096;S-WS11…; speed 8.2 [C] B-WS02-117 | — | https://huggingface.co/Reson8/Rumble-2-Flash |
| 17 | Qwen3-ASR-0.6B (`qwen/qwen3-asr-0.6b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.74 | 90% | Medium (0.54) | 12–19 | 18 | accuracy 7.6 [C] B-WS02-123;B-WS02-124; integration 10.0 [C] S-WS02-094;S-WS02-096;S-WS08-010;S-WS08…; speed 5.2 [C] B-WS02-125 | — | https://huggingface.co/Qwen/Qwen3-ASR-0.6B |
| 18 | Canary 1B v2 (`nvidia/canary-1b-v2`) | NVIDIA | local-desktop, local-server | 6.67 | 90% | Medium (0.62) | 13–20 | 19 | accuracy 7.0 [B] B-WS03-2476;B-WS03-2477;B-WS03-2478;B-W…; integration 10.0 [D] S-WS02-016;S-WS02-024;S-WS02-095;S-WS02…; speed 8.0 [A] B-WS03-1732;B-WS03-1797 | — | https://huggingface.co/nvidia/canary-1b-v2 |
| 19 | Whisper large-v2 (OpenAI API whisper-1) (`openai/whisper-large-v2`) | OpenAI | cloud-api, cloud-hosted-open-weight, local-desktop, local-server | 6.61 | 70% | Medium (0.45) | 10–30 | 7 | integration 10.0 [C] S-WS02-010;S-WS08-002;S-WS09-013;S-WS09…; accuracy 4.1 [C, AA] B-WS03-279;B-WS03-320;B-WS03-280;B-WS01…; robustness 10.0 [B] B-WS06-010;B-WS06-011;B-WS06-014 | — | https://huggingface.co/api/models/openai/whisper-large-v2 |
| 20 | Musci-ASR-qwen-1019 (Transformers-native -hf conversion) (`musci-research/musci-asr-qwen-1019-hf`) | Musci-research (Hugging Face… | local-server, local-desktop | 6.48 | 90% | Medium (0.49) | 11–24 | 22 | accuracy 9.4 [C] B-WS02-172;B-WS02-173; integration 9.1 [D] S-WS02-096;S-WS11BASELINE1A-017;S-WS11O…; speed 5.2 [C] B-WS02-174 | unknown | https://huggingface.co/Musci-research/Musci-ASR-qwen-1019-hf |
| 21 | Qwen3-ASR-1.7B (`qwen/qwen3-asr-1.7b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-desktop | 6.36 | 100% | High (0.68) | 16–25 | 24 | accuracy 8.5 [C] B-WS03-2125;B-WS03-2126;B-WS03-2127;B-W…; integration 10.0 [C] S-WS02-094;S-WS02-096;S-WS08-010;S-WS08…; speed 5.5 [B] B-WS03-1711;B-WS03-1825;B-WS02-089 | — | https://huggingface.co/Qwen/Qwen3-ASR-1.7B |
| 22 | Granite 4.0 1B Speech (`ibm-granite/granite-4.0-1b-speech`) | IBM | local-desktop, local-server | 6.31 | 90% | High (0.72) | 13–27 | 25 | accuracy 9.9 [A] B-WS03-1704; integration 8.2 [C] S-WS02-094;S-WS02-096;S-WS11OPEN5B-003;…; speed 5.5 [A] B-WS03-1705 | — | https://huggingface.co/ibm-granite/granite-4.0-1b-speech |
| 23 | Whisper large-v3 (`openai/whisper-large-v3`) | OpenAI | cloud-hosted-open-weight, local-desktop, local-server | 6.24 | 100% | Medium (0.64) | 20–28 | 21 | integration 10.0 [C] S-WS01C-019;S-WS02-009;S-WS02-010;S-WS0…; accuracy 6.2 [C, AA] B-WS03-287;B-WS03-358;B-WS03-490;B-WS03…; speed 5.0 [B] B-WS01C-032;B-WS03-1738;B-WS03-1846;B-W… | — | https://huggingface.co/openai/whisper-large-v3 |
| 24 | NVIDIA Nemotron 3.5 Transcribe 30B-A4B (`nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b`) | NVIDIA | cloud-hosted-open-weight, local-server, local-desktop | 6.17 | 90% | Medium (0.54) | 13–32 | 20 | integration 10.0 [C] S-WS01C-027;S-WS02-094;S-WS02-096;S-WS0…; accuracy 6.0 [C, AA] B-WS03-199;B-WS03-201;B-WS03-200;B-WS02…; attribution 9.3 [C, AA] S-WS01C-027;S-WS01C-026;S-WS01C-077;S-W… | — | https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B |
| 25 | Distil-Whisper distil-large-v3.5 (`distil-whisper/distil-large-v3.5`) | Hugging Face (distil-whisper) | local-desktop, local-server | 6.08 | 100% | High (0.73) | 21–29 | 27 | accuracy 6.7 [B] B-WS03-2179;B-WS03-2180;B-WS03-2181;B-W…; integration 9.1 [C] S-WS02-007;S-WS02-010;S-WS02-096;S-WS09…; robustness 9.8 [C] B-WS07-097 | — | https://huggingface.co/distil-whisper/distil-large-v3.5 |
| 26 | Granite Speech 3.3 2B (`ibm-granite/granite-speech-3.3-2b`) | IBM (IBM Research / ibm-grani… | local-desktop, local-server | 6.00 | 90% | High (0.72) | 22–30 | 28 | accuracy 9.1 [A] B-WS03-1713; integration 8.0 [C] S-WS02-094;S-WS02-096;S-WS11OPEN5B-003;…; speed 5.4 [A] B-WS03-1714 | — | https://huggingface.co/ibm-granite/granite-speech-3.3-2b |
| 27 | Granite Speech 3.3 8B (`ibm-granite/granite-speech-3.3-8b`) | IBM (IBM Research / ibm-grani… | cloud-hosted-open-weight, local-server | 5.98 | 90% | High (0.72) | 21–31 | 29 | accuracy 9.5 [A] B-WS03-1708; integration 8.0 [C] S-WS02-094;S-WS02-096;S-WS11OPEN5B-003;…; speed 4.5 [A] B-WS03-1709 | — | https://huggingface.co/ibm-granite/granite-speech-3.3-8b |
| 28 | Cohere Transcribe (03-2026) (`coherelabs/cohere-transcribe-03-2026`) | Cohere Labs | cloud-hosted-open-weight, local-desktop, local-server | 5.96 | 100% | Medium (0.64) | 24–30 | 26 | accuracy 7.6 [C, AA] B-WS03-379;B-WS03-381;B-WS03-380;B-WS03…; integration 8.3 [C] S-WS01C-111;S-WS02-084;S-WS02-094;S-WS0…; speed 7.0 [B] B-WS03-1702;B-WS03-1838;B-WS03-1770;B-W… | — | https://huggingface.co/CohereLabs/cohere-transcribe-03-2026 |
| 29 | Ishiki ASR 1.0 (`ishiki-labs/ishiki-asr-1.0`) | Ishiki Labs Inc. | local-server | 5.85 | 90% | Medium (0.54) | 21–33 | 30 | accuracy 10.0 [C] B-WS02-079;B-WS02-080; integration 7.3 [C] S-WS02-096;S-WS09-020;S-WS13TABT41-001;…; speed 3.7 [C] B-WS02-081 | — | https://huggingface.co/ishiki-labs/ishiki-asr-1.0 |
| 30 | CrisperWhisper (v1) (`nyralabs/crisperwhisper`) | Nyra Health | local-desktop, local-server | 5.80 | 90% | High (0.67) | 25–33 | 31 | accuracy 8.2 [A] B-WS02-012; integration 7.5 [D] S-WS02-096;S-WS13TABT41-003;S-WS13TABT4…; speed 3.8 [A] B-WS03-1728 | deprecated: Card: v1 superseded by CrisperWhisper 2.0 and n… | https://huggingface.co/nyralabs/CrisperWhisper |
| 31 | Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 5.69 | 90% | High (0.68) | 24–35 | 23 | integration 10.0 [C] S-WS01C-020;S-WS02-009;S-WS02-010;S-WS0…; accuracy 4.5 [B, AA] B-WS03-467;B-WS03-469;B-WS03-468;B-WS03…; speed 5.1 [A] B-WS03-1740;B-WS03-1842 | — | https://huggingface.co/openai/whisper-large-v3-turbo |
| 32 | Parakeet CTC 0.6B (English) (`nvidia/parakeet-ctc-0.6b`) | NVIDIA (NeMo team, jointly wi… | local-desktop, local-server, cloud-hosted-open-weight | 5.62 | 90% | High (0.70) | 23–35 | 32 | accuracy 5.3 [A] B-WS03-1852; integration 7.8 [C] S-WS02-096;S-WS09-020;S-WS11OPEN2-001;S…; speed 10.0 [B] B-WS01C-036;B-WS03-1853 | — | https://huggingface.co/nvidia/parakeet-ctc-0.6b |
| 33 | OWSM-CTC v4 1B (medium) (`espnet/owsm_ctc_v4_1b`) | ESPnet / CMU WAVLab | local-server, local-desktop | 5.60 | 75% | Medium (0.47) | 29–34 | 33 | accuracy 6.6 [B] B-WS03-2199;B-WS03-2200;B-WS03-2201;B-W…; integration 9.2 [D] S-WS02-096;S-WS09-120;S-WS11OPEN3-006;S…; footprint 2.0 [C] S-WS11OPEN3-002;S-WS11OPEN3-003;S-WS11O… | research | https://huggingface.co/espnet/owsm_ctc_v4_1B |
| 34 | Phi-4-multimodal-instruct (`microsoft/phi-4-multimodal-instruct`) | Microsoft | cloud-hosted-open-weight, local-server, local-desktop | 5.53 | 90% | High (0.68) | 30–35 | 34 | accuracy 8.1 [B] B-WS03-2348;B-WS03-2349;B-WS03-2350;B-W…; integration 7.5 [C] S-WS01C-060;S-WS02-043;S-WS02-095;S-WS0…; speed 5.2 [A] B-WS03-1716;B-WS03-1790 | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 35 | GLM-ASR-Nano-2512 (`zai-org/glm-asr-nano-2512`) | Z.ai (Zhipu) | local-desktop, local-server | 5.41 | 75% | Medium (0.53) | 32–35 | 35 | accuracy 7.2 [B] B-WS03-2693;B-WS03-2694;B-WS03-2695;B-W…; integration 8.2 [C] S-WS02-096;S-WS09-075;S-WS13TABT37-004;…; footprint 1.0 [C] S-WS02-055;S-WS02-052;S-WS02-109;S-WS02… | — | https://huggingface.co/zai-org/GLM-ASR-Nano-2512 |
| 36 | OWSM-CTC v3.1 1B (medium) (`espnet/owsm_ctc_v3.1_1b`) | ESPnet / CMU WAVLab | local-server, local-desktop | 4.96 | 75% | Medium (0.53) | 36–37 | 36 | accuracy 6.1 [B] B-WS03-2189;B-WS03-2190;B-WS03-2191;B-W…; integration 7.5 [C] S-WS02-096;S-WS11OPEN3-001;S-WS11OPEN3-…; footprint 2.0 [C] S-WS11OPEN3-001;S-WS11OPEN3-003;S-WS11O… | research | https://huggingface.co/espnet/owsm_ctc_v3.1_1B |
| 37 | Omnilingual ASR LLM 7B v2 (Transformers) (`hf-audio/omniasr-llm-7b-v2`) | Meta AI (HF conversion by Hug… | local-server | 4.93 | 90% | High (0.72) | 36–37 | 38 | accuracy 6.7 [A] B-WS03-1741; integration 8.2 [C] S-WS11OPEN4-035;S-WS13TABT22-005;S-WS13…; speed 3.6 [A] B-WS03-1742;B-WS03-1783 | — | https://huggingface.co/hf-audio/omniasr-ctc-300m-v2 |
| 38 | Voxtral Small (24B, 25.07) (`mistralai/voxtral-small-24b-2507`) | Mistral AI (France) | cloud-api, local-server | 4.59 | 90% | Medium (0.58) | 38–38 | 37 | accuracy 5.6 [C, AA] B-WS03-213;B-WS03-123;B-WS03-122;B-WS03…; integration 8.2 [C] S-WS01B-032;S-WS02-094;S-WS02-096;S-WS0…; speed 3.8 [B] B-WS03-1726;B-WS03-1763;B-WS02-097 | — | https://docs.mistral.ai/llms/models/voxtral-small-25-07/llms.txt |
| 39 | Voxtral Mini 1.0 (3B) - 2507 (`mistralai/voxtral-mini-3b-2507`) | Mistral AI | cloud-hosted-open-weight, local-server, local-desktop | 4.28 | 85% | Medium (0.58) | 39–40 | prov. | integration 8.2 [C] S-WS01C-092;S-WS02-028;S-WS02-094;S-WS0…; accuracy 3.9 [B, AA] B-WS03-249;B-WS03-251;B-WS03-250; robustness 5.9 [C] B-WS07-112 | — | https://huggingface.co/api/models/nvidia/canary-qwen-2.5b?expand[]=cardData&expand[]=inferenceProviderMapping |
| 40 | Canary-Qwen-2.5B (`nvidia/canary-qwen-2.5b`) | NVIDIA | cloud-hosted-open-weight, local-server, local-desktop | 4.16 | 90% | Medium (0.62) | 39–40 | 39 | accuracy 5.1 [B, AA] B-WS03-333;B-WS03-335;B-WS03-334;B-WS03…; integration 7.5 [D] S-WS02-017;S-WS02-096;S-WS02-110;S-WS09…; speed 3.0 [A] B-WS03-1707;B-WS03-1844 | — | https://huggingface.co/api/models/nvidia/canary-qwen-2.5b?expand[]=cardData&expand[]=inferenceProviderMapping |

**Provisional — not ranked** (105): shown for completeness; coverage < 70%, identity leaderboard-only, or a required criterion without evidence.

| Model | Score | Coverage | Reason |
|---|---|---|---|
| Whistle (`cactus-compute/whistle`) | 8.67 | 45% | no evidence for required criterion accuracy |
| Whisper base.en (`openai/whisper-base.en`) | 8.56 | 60% | no evidence for required criterion accuracy |
| Whisper small.en (`openai/whisper-small.en`) | 8.33 | 45% | no evidence for required criterion accuracy |
| WhisperX (`m-bain/whisperx`) | 8.06 | 30% | no evidence for required criterion accuracy |
| Moondream Parakeet Redux (1.58-bit ternary Parakeet TDT 0.6B v3) (`moondream/parakeet-redux`) | 7.86 | 45% | no evidence for required criterion accuracy |
| wav2vec 2.0 Base, fine-tuned on LibriSpeech 960h (`facebook/wav2vec2-base-960h`) | 7.63 | 45% | no evidence for required criterion accuracy |
| Moonshine Streaming Tiny (`moonshine-ai/moonshine-streaming-tiny`) | 7.61 | 60% | no evidence for required criterion accuracy |
| NVIDIA NeMo Conformer-CTC Small (en-US) (`nvidia/stt_en_conformer_ctc_small`) | 7.60 | 45% | no evidence for required criterion accuracy |
| VoxNexus-ASR-en-24M-v1 (`voxnexusai/voxnexus-asr-en-24m-v1`) | 7.60 | 45% | no evidence for required criterion accuracy |
| VoxNexus-ASR-zh-28M-v1 (`voxnexusai/voxnexus-asr-zh-28m-v1`) | 7.60 | 45% | no evidence for required criterion accuracy |
| Vosk small en-us 0.15 (`alphacephei/vosk-model-small-en-us-0.15`) | 7.56 | 60% | no evidence for required criterion accuracy |
| GigaAM-v4 (`ai-sage/gigaam-v4`) | 7.33 | 45% | no evidence for required criterion accuracy |
| Cohere Transcribe 2 Nano (`coherelabs/cohere-transcribe-2.0-nano`) | 7.33 | 45% | no evidence for required criterion accuracy |
| Parakeet Realtime EOU 120M v1 (`nvidia/parakeet_realtime_eou_120m-v1`) | 7.33 | 45% | no evidence for required criterion accuracy |
| k2-fsa Streaming Zipformer Chinese-English mixed (pfluo) (`pfluo/k2fsa-zipformer-chinese-english-mixed`) | 7.33 | 45% | no evidence for required criterion accuracy |
| Whisper large (v1) (`openai/whisper-large`) | 7.27 | 55% | no evidence for required criterion accuracy |
| data2vec Audio Base, fine-tuned on LibriSpeech 960h (`facebook/data2vec-audio-base-960h`) | 7.26 | 45% | no evidence for required criterion accuracy |
| Distil-Whisper distil-small.en (`distil-whisper/distil-small.en`) | 7.15 | 45% | no evidence for required criterion accuracy |
| Apple DictationTranscriber / on-device SFSpeechRecognizer (`apple/dictationtranscriber`) | 7.14 | 20% | no evidence for required criterion accuracy |
| Kroko ASR community models (`banafo/kroko-asr`) | 7.01 | 45% | no evidence for required criterion accuracy |
| Paraformer zh-cn vocab8358 (FunASR model zoo 'Paraformer', 68M, TensorFlow1 checkpoint) (`iic/speech_paraformer_asr_nat-zh-cn-16k-common-vocab8358-tensorflow1`) | 7.01 | 45% | no evidence for required criterion accuracy |
| Whisper medium.en (`openai/whisper-medium.en`) | 7.00 | 45% | no evidence for required criterion accuracy |
| Canary 180M Flash (`nvidia/canary-180m-flash`) | 6.96 | 45% | no evidence for required criterion accuracy |
| Paraformer-large zh (FunASR; ModelScope iic/speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-pytorch) (`funasr/paraformer-zh`) | 6.67 | 45% | no evidence for required criterion accuracy |
| SenseVoice Small (`funaudiollm/sensevoicesmall`) | 6.67 | 45% | no evidence for required criterion accuracy |
| NVIDIA NeMo Conformer-CTC Large (en-US) (`nvidia/stt_en_conformer_ctc_large`) | 6.57 | 55% | no evidence for required criterion accuracy |
| Parakeet TDT-CTC 110M PnC (English) (`nvidia/parakeet-tdt_ctc-110m`) | 6.53 | 45% | no evidence for required criterion accuracy |
| MOSS-Transcribe-Diarize 0.9B (`openmoss-team/moss-transcribe-diarize`) | 6.52 | 45% | no evidence for required criterion accuracy |
| IBM Granite Speech 4.1 2B (`ibm-granite/granite-speech-4.1-2b`) | 6.44 | 30% | no evidence for required criterion accuracy |
| Moonshine Streaming Small (`moonshine-ai/moonshine-streaming-small`) | 6.33 | 60% | no evidence for required criterion accuracy |
| HuBERT Large, fine-tuned on LibriSpeech 960h (`facebook/hubert-large-ls960-ft`) | 6.30 | 45% | no evidence for required criterion accuracy |
| Vosk en-us 0.22 (large) (`alphacephei/vosk-model-en-us`) | 6.18 | 60% | no evidence for required criterion accuracy |
| GigaAM Multilingual v2 (`ai-sage/gigaam-multilingual-v2`) | 6.00 | 45% | no evidence for required criterion accuracy |
| DiCoW v3.3 large (Diarization-Conditioned Whisper) (`but-fit/dicow_v3_3_large`) | 6.00 | 30% | no evidence for required criterion accuracy |
| VibeVoice-ASR-BitNet (`microsoft/vibevoice-asr-bitnet`) | 6.00 | 35% | no evidence for required criterion accuracy |
| NVIDIA NeMo FastConformer-Transducer Large (en) (`nvidia/stt_en_fastconformer_transducer_large`) | 6.00 | 45% | no evidence for required criterion accuracy |
| data2vec Audio Large, fine-tuned on LibriSpeech 960h (`facebook/data2vec-audio-large-960h`) | 5.93 | 45% | no evidence for required criterion accuracy |
| wav2vec 2.0 Large (LibriSpeech pre-training), fine-tuned on LibriSpeech 960h (`facebook/wav2vec2-large-960h`) | 5.93 | 45% | no evidence for required criterion accuracy |
| wav2vec 2.0 Large (LV-60) + Self-Training, fine-tuned on LibriSpeech 960h (`facebook/wav2vec2-large-960h-lv60-self`) | 5.93 | 45% | no evidence for required criterion accuracy |
| wav2vec 2.0 Large Robust (LV-60 + CommonVoice + Switchboard + Fisher pre-training), fine-tuned on LibriSpeech 960h (`facebook/wav2vec2-large-robust-ft-libri-960h`) | 5.93 | 45% | no evidence for required criterion accuracy |
| … 65 more provisional models in `data/scoring/results.md` | | | |

**Evidence coverage by criterion (ranked models with a score):** accuracy 40/40, attribution 40/40, speed 33/40, robustness 10/40, footprint 37/40, integration 40/40.

**Sensitivity.** Rank moves of ≥3 places under the H0 or stress weight sets: `thestageai/thewhisper-large-v3-turbo` 3→unranked (footprint-heavy); `moonshine-ai/moonshine-tiny` 5→8 (accuracy-heavy); `moondream/parakeet-ultra` 8→11 (privacy-heavy); `openai/whisper-tiny` 9→16 (accuracy-heavy); `openai/whisper-tiny` 9→6 (footprint-heavy); `nvidia/parakeet-ctc-1.1b` 11→unranked (footprint-heavy); `nvidia/parakeet-ctc-1.1b` 11→8 (privacy-heavy); `nvidia/stt_en_fastconformer_ctc_large` 12→18 (accuracy-heavy); `nvidia/stt_en_fastconformer_ctc_large` 12→8 (footprint-heavy); `openai/whisper-base` 13→7 (footprint-heavy); `nvidia/parakeet-tdt-0.6b-v2` 14→19 (accuracy-heavy); `nvidia/parakeet-tdt-0.6b-v2` 14→17 (privacy-heavy); `nvidia/canary-1b-flash` 15→10 (accuracy-heavy); `reson8/rumble-2-flash` 16→13 (accuracy-heavy); `reson8/rumble-2-flash` 16→13 (footprint-heavy); `reson8/rumble-2-flash` 16→19 (privacy-heavy); `qwen/qwen3-asr-0.6b` 17→14 (footprint-heavy); `nvidia/canary-1b-v2` 18→15 (footprint-heavy); `openai/whisper-large-v2` 19→27 (accuracy-heavy); `openai/whisper-large-v2` 19→unranked (footprint-heavy); `openai/whisper-large-v2` 19→15 (privacy-heavy); `musci-research/musci-asr-qwen-1019-hf` 20→14 (accuracy-heavy); `ibm-granite/granite-4.0-1b-speech` 22→17 (accuracy-heavy); `openai/whisper-large-v3` 23→17 (footprint-heavy); `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` 24→30 (accuracy-heavy) … (+21 more). Wide Dirichlet rank ranges (p95−p5 ≥ 5): `moonshine-ai/moonshine-tiny` (3–8), `openai/whisper-medium` (5–14), `moondream/parakeet-ultra` (5–13), `openai/whisper-tiny` (7–21), `nvidia/parakeet-tdt-0.6b-v3` (8–13), `nvidia/parakeet-ctc-1.1b` (7–19), `nvidia/stt_en_fastconformer_ctc_large` (8–22), `openai/whisper-base` (8–24), `nvidia/parakeet-tdt-0.6b-v2` (11–20), `nvidia/canary-1b-flash` (9–19), `reson8/rumble-2-flash` (12–20), `qwen/qwen3-asr-0.6b` (12–19), `nvidia/canary-1b-v2` (13–20), `openai/whisper-large-v2` (10–30), `musci-research/musci-asr-qwen-1019-hf` (11–24), `qwen/qwen3-asr-1.7b` (16–25), `ibm-granite/granite-4.0-1b-speech` (13–27), `openai/whisper-large-v3` (20–28), `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` (13–32), `distil-whisper/distil-large-v3.5` (21–29).
**No-AA variant** (Artificial Analysis rows removed; required by AA's data terms): rank changes of ≥3 places or loss of rank: `nvidia/parakeet-tdt-0.6b-v2` 14→8; `openai/whisper-large-v2` 19→7; `qwen/qwen3-asr-1.7b` 21→24; `ibm-granite/granite-4.0-1b-speech` 22→25; `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` 24→20; `openai/whisper-large-v3-turbo` 31→23; `mistralai/voxtral-mini-3b-2507` 39→provisional.

> Evidence marked AA: Artificial Analysis (artificialanalysis.ai). Internal decision material under AA's data terms — not for redistribution as a table and not for use in product presets without AA's written consent (see `data/scoring/wiring-decisions.md`).

![Leaderboard B — rank stability](charts/r-overall-production-local.svg)

### 2.1 Profiles of the top 10

Scores, coverage, confidence and rank ranges are in the generated table above. "Primary URL" is the model's own repository (catalogue `weights_url`). The generated table's "Primary source" column points elsewhere for several rows (§6, item 1).

| Rank | Model and licence class | Why it ranks (decisive evidence, tier, benchmark ids) | Main weakness | Primary URL |
|---|---|---|---|---|
| 1 | **Moonshine Base** (English), 61.5M params. Open-source (MIT, MIT) | 246 MB fp32; official 8-bit ONNX about 63 MB (encoder 20.5 + decoder 42.5 MB). Runtimes: Moonshine Voice (Python, JS/WASM, iOS, Android, macOS, Linux, Windows, Raspberry Pi), ONNX Runtime, TFLite, CTranslate2, Transformers, sherpa-onnx (third party). Accuracy: 10.09% mean WER, Open ASR 7-set, simulated W8A8 PTQ (Feng et al., B; B-WS08-308). Phone speed: RTF 0.018 iPhone 16 Pro, 0.054 TECNO CAMON 40 Pro, 0.607 TECNO POP 7 with 2 GB (vendor paper, C; B-WS08-374 to -376, one 7.7 s utterance). The paper's package is "Moonshine Base-EN v2" (sherpa-onnx, 2026-02-27), which differs from the 2024 checkpoint scored for accuracy; the catalogue marks the match as not independently verified (WS08-ID-10). The Moonshine Voice 8-bit `.ort` build is larger than the ONNX export (about 141 MB) | English only; 4–30 s training segments, so long audio needs VAD chunking; vendor acknowledges hallucination and repetition risk; absolute WER is well above Parakeet or Granite class; removed from the Open ASR Leaderboard 2026-07-31. Vendor documents more accurate streaming Small and Medium models (7.84% and 6.65% vs 10.07%, C); those are provisional here | https://huggingface.co/moonshine-ai/moonshine-base |
| 2 | **Phonon-2** (Fermion Research), about 0.6B logical params. Open-weight (CC-BY-4.0 weights, Apache-2.0 code) | Uses the Parakeet TDT 0.6B v3 architecture (v3 tokenizer and feature extractor); 164 MB packed download. FluidAudio Core ML on Apple M5 Pro: LibriSpeech test-clean 2.47%, test-other 4.62%, 60-min Earnings-22 17.2% WER, RTFx 480 (C; B-WS08-064, -065, -069, -068). Vendor run of the Open ASR code (2026-09-29): 7-set mean WER 5.21 vs 4.96 for Parakeet v3 (C, self-reported) | English only (v3 base covers 25 languages); behind v3 on most Open ASR sets; benchmarks are self-reported; no phone benchmark on the card (Android arm64 libraries exist); removed from the Open ASR Leaderboard 2026-11-20 and superseded by Phonon-2.5 (2026-10-22) and Phonon-Nano (2026-12-10), neither read by this programme | https://huggingface.co/FermionResearch/Phonon-2 |
| 3 | **TheWhisper Large V3 Turbo** (TheStage AI), 809M params. Open-weight (CC-BY-4.0 weights, MIT code) | Fine-tuned Whisper large-v3-turbo with 39 language tags, plus compiled per-GPU engines. Open ASR v1.18 relay on 1× H200: AMI-cleaned 7.01%, private conversational 12.31% WER, RTFx 1,211 (C; B-WS02-107 to -109). Plain checkpoint runs in Transformers with no token | No scorable footprint (no single-checkpoint size recorded; the repo holds 96 GB of per-GPU engines), so footprint is missing and rank 3 rests on 75% coverage; optimised engines and the Android and Apple SDKs depend on a TheStage token and licence terms; mobile claims are vendor-only; catalogue marks commercial use "restricted" | https://huggingface.co/TheStageAI/thewhisper-large-v3-turbo |
| 4 | **Granite Speech 5.0 470M TurboCTC** (IBM), 470M params. Open-source (Apache-2.0, Apache-2.0) | Non-autoregressive CTC; pooled RTFx 21,435 on one H200 in the Open ASR v1.18 relay, against 14,320 for Parakeet v3 (C; B-WS02-129, -121). AMI-cleaned 7.71%, private conversational 14.69% WER (C; B-WS02-127, -128). Seven languages since the 2026-10-21 revision. Runtimes: Transformers, mlx-audio, transcribe.cpp (GGUF), audio.cpp, LiteRT int8 | 949 MB download; behind Cohere Nano on the vendor card's 9-set average (7.41 vs 5.77, C); weak on code and entity words (VoiceCodeBench entity match 58.03); phone evidence is a vendor statement plus one community CPU run (RTFx 45, Galaxy S26, D; B-WS02-178), GPU delegate fails; weights changed on 2026-10-21, so pin the revision | https://huggingface.co/ibm-granite/granite-speech-5.0-470m-turboctc |
| 5 | **Moonshine Tiny** (English), 27.1M params. Open-source (MIT, MIT) | 108 MB fp32; 8-bit ONNX about 28 MB. Accuracy: 13.05% mean WER, Open ASR 7-set, simulated W8A8 (B; B-WS08-303). Same runtime coverage as Base, including WASM and phones | AMI 22.84% WER in an unverified community Open ASR entry, weak for meetings (C; B-WS03-2436); 4-bit round-to-nearest quantisation roughly doubles WER (12.72% float vs 25.38% W4A8, B; B-WS08-302, -306); no speed evidence on any board (so it is provisional on the server board); rank range 3–8 | https://huggingface.co/moonshine-ai/moonshine-tiny |
| 6 | **Whisper small**, 244M params. Open-source (Hub tag Apache-2.0, repository code MIT; both OSI; README wording not re-verified for this card) | 488 MB ggml f16 (q5_1 190 MB), about 0.85 GB RAM in whisper.cpp; 99 languages. Seven groups: Picovoice vendor harness LibriSpeech clean 3.3%, other 7.2%, TED-LIUM 4.8%, Common Voice 12.7% WER (C; B-WS03-1884 to -1887), plus a simulated W8A8 run at 8.56% mean WER on the Open ASR 7-set average (B; B-WS08-298). Phone RTF 0.18 iPhone 16 Pro, 0.62 CAMON 40 Pro, 6.39 on the 2 GB phone (C; B-WS08-371 to -373; Whisper pads to a 30 s window, which inflates single-clip RTF) | No Tier A Open ASR figure collected; the catalogue lists segment timestamps only (attribution score 2, lowest of the top ten) while it lists word timestamps for tiny, base and medium (§6, item 11); slower than real time on entry phones; native streaming absent (simulated by chunking); not eligible for the server board | https://huggingface.co/openai/whisper-small |
| 7 | **Whisper medium**, 769M params. Open-source (MIT per README, Hub tag Apache-2.0) | Four Picovoice groups: LibriSpeech clean 3.3%, other 6.2%, TED-LIUM 4.6%, Common Voice 10.2% WER (C; B-WS03-1879 to -1882). Robustness: Svarah (Indian-accented English) 8.3% WER (B; B-WS07-091). Word timestamps; 99 languages; WhisperKit and Qualcomm AI Hub builds exist | 1.53 GB f16 (q5_0 539 MB), 2.1 GB RAM, about 5 GB VRAM in PyTorch; CPU cost 152 core-hours per 100 h audio on a Ryzen 9 5900X (C; B-WS03-1976); heavy for phones; rank range 5–14. Top of the server board, 11th on G2 | https://huggingface.co/openai/whisper-medium |
| 8 | **Moondream Parakeet Ultra**, 0.6B params. Open-weight (CC-BY-4.0 weights; vendor runtime licence undeclared) | Post-trained Parakeet TDT 0.6B v3 (same architecture and tokenizer, plus a voice-activity head), 25 European languages. FluidAudio Core ML on M5 Pro: test-clean 2.13%, test-other 3.81%, 60-min Earnings-22 13.5% WER (best of the three builds in that run), RTFx 457 (C; B-WS08-057, -058, -062, -061). Open ASR v1.18 relay RTFx 1,198 on H200 (C; B-WS02-113) | The vendor's own runtime (Photon) runs on NVIDIA GPUs only and declares no licence, with a proprietary kernel dependency; vendor compares the two models in different runtimes; Apple results come from a separate FluidAudio port; not on the mobile board; rank range 5–13 | https://huggingface.co/moondream/parakeet-ultra |
| 9 | **Whisper tiny**, 39M params. Open-source (MIT per README, Hub tag Apache-2.0) | 77.7 MB (q5_1 32 MB), about 0.27 GB RAM; listed for every local runtime in the catalogue; permissive, ungated. Lowest compute of the Whisper family (15.8 core-hours per 100 h audio, batch, Ryzen 9 5900X; C; B-WS03-1982) | Lowest accuracy of the family (LibriSpeech clean 5.9%, other 13.8%, Common Voice 24.4% WER, C; B-WS03-1894 to -1897); code-switching "nearly absent" at tiny and base scale (B, HiKE); rank range 7–21; falls to 16 under accuracy-heavy weights | https://huggingface.co/openai/whisper-tiny |
| 10 | **Parakeet TDT 0.6B v3** (NVIDIA), 600M params. Open-weight (CC-BY-4.0 weights, Apache-2.0 NeMo code) | Open ASR paper snapshot (A100, batch 64): mean WER 6.32%, RTFx 3,330 (A; B-WS03-1720, -1721). FluidAudio M5 Pro RTFx 335 (C; B-WS08-054). 25 European languages, word timestamps, automatic language ID, 3 h single pass with local attention. Runtimes: NeMo, Transformers, GGUF q8_0 (714 MB), onnx-asr, sherpa-onnx, FluidAudio Core ML, parakeet-mlx | 2.5 GB download (footprint score only moderate); no Asian or Indic languages; not natively streaming; CC-BY-4.0 attribution; `.nemo` files are tar-with-pickle (prefer safetensors). Accuracy sub-score draws on 24 comparison groups where the group best can be a cloud engine, so it understates its Tier A standing (§6, item 5) | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |

**Notable models just outside the top ten** (ranks from the generated table):

- **Parakeet CTC 1.1B (11)** and **NeMo FastConformer-CTC Large (12)**: very fast (RTFx 2,730 and 6,400 in the Open ASR snapshot, A), English-only and tagged for server and workstation use only. Parakeet CTC 1.1B has no recorded footprint (coverage 75%); FastConformer-CTC Large is the 115M English checkpoint and its offline status is "unknown" in the catalogue.
- **Whisper base (13)**: the mobile board's rank 7; falls to 7 under footprint-heavy weights.
- **Parakeet TDT 0.6B v2 (14)**: on the efficient frontier of the Open ASR snapshot (WER 6.05, RTFx 3,390, A). Its accuracy score draws on AA rows; its no-AA rank is 8 (see §2.2).
- **Canary 1B Flash (15), Rumble-2-Flash (16), Qwen3-ASR-0.6B (17), Canary 1B v2 (18)**: server or workstation class (1.4 to 3.9 GB where a size is recorded). Rumble-2-Flash is a Qwen3-ASR-0.6B fine-tune.
- **Granite 4.0 1B Speech (22), Cohere Transcribe 03-2026 (28), Canary-Qwen-2.5B (40)**: the three most accurate open models on the Open ASR snapshot (5.52, 5.42, 5.63% WER, A); they are heavy (Granite 4.0 1B is 4.6 GB), which is why Board B ranks them lower.

### 2.2 Shortfall, provisional models, sensitivity and the no-AA comparison

**Shortfall against the spec target (10 local models).**

| Board | Target | Ranked | Status | Gap that matters |
|---|---|---|---|---|
| B (overall) | 10 | 40 | Met | Speed evidence for 33 of 40 models, robustness for only 10 of 40 |
| Mobile | 10 | 12 | Met by 2 | Speed 4 of 12, robustness 4 of 12; phone evidence is Tier C, and 2 of the 4 speed values come from a laptop (§3.2) |
| Desktop | 10 | 33 | Met | Speed 7 of 33, robustness 9 of 33 |
| Server | 10 | 31 | Met | Moonshine Base, Phonon-2, Moonshine Tiny and Whisper tiny are provisional (coverage 65%) |
| G2 (value) | 10 | 37 | Met | Footprint missing for TheWhisper and Parakeet CTC 1.1B (provisional) |

Counts are underlying models (`official-verified`); the merge report (VT-09, after decision W14) counts 140 downloadable local ASR records, of which 139 are official-verified.

**Provisional models (Board B: 105).** All 105 are provisional because the required accuracy criterion has no scored evidence. 35 of them have no WER or CER row at all (for example Whistle, which has phone RTF rows only). 70 have WER or CER rows that no comparison group turned into an accuracy value: model-card tables, Open ASR files from the old 8-set method, or runtime-vendor runs with no second model to compare. The scores shown for provisional models in the generated table are renormalised over the criteria that exist and must not be read as rankings. Notable provisional models: Whisper base.en, small.en and medium.en, WhisperX (a pipeline of faster-whisper, wav2vec2 alignment and optional pyannote diarization, which needs a Hugging Face token for the gated diarization model), Moonshine Streaming Tiny, Small and Medium, Moondream Parakeet Redux (1.58-bit ternary, 178 MB), Cohere Transcribe 2 Nano, Granite Speech 4.1 and 5.0 2B, Canary 180M Flash, Kyutai STT, Apple SpeechTranscriber and DictationTranscriber, Android SpeechRecognizer and ML Kit GenAI Speech Recognition (coverage 20–30%).

**Sensitivity.**

- Spearman ρ(H0, R1): 0.867 (mobile), 0.941 (desktop), 0.818 (server). Not computed for Board B and G2, which define one weight set.
- Board B: ranks 1 and 2 never move under any stress set. TheWhisper falls out of the ranking under footprint-heavy weights because its missing footprint criterion pushes coverage below 70%. Moonshine Tiny drops 5→8 under accuracy-heavy weights; Whisper tiny drops 9→16 (accuracy-heavy) and rises to 6 (footprint-heavy); Parakeet Ultra drops 8→11 (privacy-heavy).
- Widest Dirichlet rank ranges among the top ten: Whisper tiny 7–21, Whisper medium 5–14, Parakeet Ultra 5–13, Moonshine Tiny 3–8.
- Mobile board: under the speed-heavy stress set only four models stay ranked (Moonshine Base 1, Phonon-2 2, Whisper small 3, Parakeet v3 4); the other eight become unranked because they have no speed evidence. The mobile ordering below rank 4 therefore rests on non-speed criteria. Whisper medium ranks 3rd on the unweighted H0 set and 6th on R1.

**No-AA comparison** (AA rows removed, per AA's data terms).

| Board | Change in the top ten | Larger moves |
|---|---|---|
| B | Ranks 1–6 unchanged. Whisper large-v2 (19→7) and Parakeet TDT v2 (14→8) enter; Whisper medium 9, Parakeet Ultra 10, Whisper tiny 11 and Parakeet v3 12 follow | Voxtral Mini 3B drops to provisional; Nemotron 3.5 Transcribe 24→20 |
| Mobile | No ranked model moves 3 or more places | none |
| Desktop | Ranks 1–9 unchanged; Parakeet v2 (15→10) replaces Whisper base (10→11) | Whisper large-v3-turbo 25→16; Nemotron 3.5 Transcribe 20→13 |
| Server | Whisper medium, Granite 470M and TheWhisper unchanged at 1–3; Parakeet v2 8→4; Whisper large-v2 20→5 and Nemotron 3.5 Transcribe 21→10 enter; Granite 4.0 1B and Parakeet CTC 1.1B fall to 11 and 12 | Voxtral Mini 3B drops to provisional |
| G2 | Ranks 1–8 unchanged; Parakeet v2 (13→9) enters; Parakeet Ultra 10, Parakeet v3 11 | Whisper large-v3-turbo 30→20; Nemotron 3.5 Transcribe 33→25 |

Why the no-AA shifts are large (AA-derived comparison): AA's comparison groups take their "best" from cloud engines, so a model scored against them gets a low accuracy ratio. Removing those groups raises the accuracy sub-score of Whisper large-v2 from 4.1 to 6.2 and of Parakeet v2 from 6.0 to 8.2, and the model rises in rank. Decisions about a model whose evidence is AA-heavy should therefore use the no-AA variant.

> Evidence marked AA: Artificial Analysis (artificialanalysis.ai). Internal decision material under AA's data terms — not for redistribution as a table and not for use in product presets without AA's written consent.

## 3. Suitability by device class

Device classes follow the catalogue `local.devices` field (definitions and device evidence in [08 — Mobile, Desktop and Server Compatibility](08-device-compatibility.md)). A tag means a runtime or artefact exists for that class. It does not mean a benchmark ran there. Ranks quoted below are on the five generated boards.

### 3.1 Device-class summary for the shortlisted models

The table covers the 18 distinct models that appear in the top ten of Board B, the mobile, desktop or server boards, or G2. Sizes are published figures; "?" means none is recorded in the catalogue.

| Model (`model_id`) | Params | Disk MB | RAM GB | VRAM GB | Phone low | Phone mid | Phone flagship | Laptop CPU | Apple silicon | GPU workstation | Server | Browser |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Moonshine Base (v1, English) (`moonshine-ai/moonshine-base`) | 61.5M | 246 | ? | ? | yes | yes | yes | yes | yes | - | - | yes |
| Phonon-2 (Fermion Research) (`fermionresearch/phonon-2`) | ~0.6B logical | 164 | ? | ? | - | - | yes | yes | yes | yes | yes | - |
| TheWhisper Large V3 Turbo (`thestageai/thewhisper-large-v3-turbo`) | 809M | ? | ? | ? | - | - | yes | - | yes | yes | yes | - |
| Granite Speech 5.0 470M TurboCTC (`ibm-granite/granite-speech-5.0-470m-turboctc`) | 470M | 949 | ? | ? | - | - | yes | yes | yes | yes | yes | - |
| Moonshine Tiny (v1, English) (`moonshine-ai/moonshine-tiny`) | 27.1M | 108 | ? | ? | yes | yes | yes | yes | yes | - | - | yes |
| Whisper small (`openai/whisper-small`) | 244M | 488 | 0.852 | ? | - | yes | yes | yes | yes | - | - | yes |
| Whisper medium (`openai/whisper-medium`) | 769M | 1533.8 | 2.1 | 5 | - | - | yes | yes | yes | yes | yes | yes |
| Moondream Parakeet Ultra (`moondream/parakeet-ultra`) | 0.6B | 1257 | ? | ? | - | - | - | - | - | yes | - | - |
| Whisper tiny (`openai/whisper-tiny`) | 39M | 77.7 | 0.273 | 1 | yes | yes | yes | yes | yes | - | - | yes |
| Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | 600M | 2508 | 2 | ? | - | - | yes | yes | yes | yes | yes | - |
| Whisper base (`openai/whisper-base`) | 74M | 148 | 0.388 | 1 | yes | yes | yes | yes | yes | - | - | yes |
| Qwen3-ASR-0.6B (`qwen/qwen3-asr-0.6b`) | ~0.94B | 1876 | ? | ? | - | - | - | - | - | yes | - | - |
| Canary 1B v2 (`nvidia/canary-1b-v2`) | 978M | 3916 | ? | ? | - | - | - | yes | - | yes | yes | - |
| Rumble-2-Flash (`reson8/rumble-2-flash`) | 0.5B | 1386 | ? | ? | - | - | - | - | - | yes | yes | - |
| Parakeet TDT 0.6B v2 (English) (`nvidia/parakeet-tdt-0.6b-v2`) | 600M | 2472 | 2 | ? | - | - | - | - | - | - | yes | - |
| Granite 4.0 1B Speech (`ibm-granite/granite-4.0-1b-speech`) | 2.31B total | 4638 | ? | ? | - | - | - | yes | yes | yes | yes | - |
| Parakeet CTC 1.1B (English; HF checkpoint) (`nvidia/parakeet-ctc-1.1b`) | 1.1B | ? | ? | ? | - | - | - | - | - | - | yes | - |
| NVIDIA NeMo FastConformer-CTC Large (en) (`nvidia/stt_en_fastconformer_ctc_large`) | ~115M | 463 | ? | ? | - | - | - | yes | - | yes | yes | - |

**Rank of the same models on each board** ("prov." = provisional on that board; "-" = not eligible, that is, not tagged for that device class). Source: `data/scoring/results.json`.

| Model (`model_id`) | B | Mobile | Desktop | Server | G2 |
|---|---|---|---|---|---|
| Moonshine Base (v1, English) (`moonshine-ai/moonshine-base`) | 1 | 1 | 2 | prov. | 1 |
| Phonon-2 (Fermion Research) (`fermionresearch/phonon-2`) | 2 | 2 | 1 | prov. | 2 |
| TheWhisper Large V3 Turbo (`thestageai/thewhisper-large-v3-turbo`) | 3 | prov. | prov. | 3 | prov. |
| Granite Speech 5.0 470M TurboCTC (`ibm-granite/granite-speech-5.0-470m-turboctc`) | 4 | 8 | 6 | 2 | 5 |
| Moonshine Tiny (v1, English) (`moonshine-ai/moonshine-tiny`) | 5 | 3 | 3 | prov. | 3 |
| Whisper small (`openai/whisper-small`) | 6 | 4 | 4 | - | 4 |
| Whisper medium (`openai/whisper-medium`) | 7 | 6 | 7 | 1 | 11 |
| Moondream Parakeet Ultra (`moondream/parakeet-ultra`) | 8 | - | 5 | 4 | 9 |
| Whisper tiny (`openai/whisper-tiny`) | 9 | 5 | 8 | prov. | 8 |
| Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | 10 | 9 | 9 | 5 | 10 |
| Whisper base (`openai/whisper-base`) | 13 | 7 | 10 | 23 | 6 |
| Qwen3-ASR-0.6B (`qwen/qwen3-asr-0.6b`) | 17 | 10 | 11 | 12 | 14 |
| Canary 1B v2 (`nvidia/canary-1b-v2`) | 18 | - | 21 | 6 | 16 |
| Rumble-2-Flash (`reson8/rumble-2-flash`) | 16 | - | 16 | 7 | 12 |
| Parakeet TDT 0.6B v2 (English) (`nvidia/parakeet-tdt-0.6b-v2`) | 14 | 11 | 15 | 8 | 13 |
| Granite 4.0 1B Speech (`ibm-granite/granite-4.0-1b-speech`) | 22 | - | 18 | 9 | 18 |
| Parakeet CTC 1.1B (English; HF checkpoint) (`nvidia/parakeet-ctc-1.1b`) | 11 | - | - | 10 | prov. |
| NVIDIA NeMo FastConformer-CTC Large (en) (`nvidia/stt_en_fastconformer_ctc_large`) | 12 | - | 12 | 13 | 7 |

**Reading across the two tables.**

| Device class | Practical shortlist from the evidence | What limits it |
|---|---|---|
| Phone, low-end (about 2–3 GB RAM, Android Go) | Moonshine Base and Tiny; Whisper tiny and base | Only Moonshine Base has a measured sub-real-time RTF on this class (0.61); Whisper base.en runs at 2.25 and Whisper small at 6.39 |
| Phone, mid-range | Moonshine Base and Tiny, Whisper tiny, base and small | Whisper small at RTF 0.62 on one CAMON 40 Pro utterance; English meeting audio not tested |
| Phone, flagship | Add Phonon-2, Granite 5.0 470M, Parakeet v3 (Core ML or LiteRT builds), Whisper medium (1.5 GB) | Phone evidence for these four is a vendor statement, one community run, or none; no battery or thermal data |
| Laptop CPU (Windows, Linux) | Moonshine, Whisper tiny to medium (whisper.cpp, faster-whisper), Granite 5.0 470M, Parakeet v3 (ONNX, GGUF) | CPU throughput known only for Whisper on one Ryzen 9 5900X (Tier C) |
| Apple silicon | Phonon-2, Parakeet v3, Parakeet Ultra (Core ML port), Moonshine, Whisper via WhisperKit or MLX | All figures are runtime-vendor runs on an M5 Pro (Tier C); no independent run |
| GPU workstation | Whisper medium, TheWhisper (NVIDIA engines), Parakeet v3 and Ultra, Granite 5.0 470M, Qwen3-ASR-0.6B | Photon and TheStage ElasticModels engines need NVIDIA GPUs |
| Server | Whisper medium, Granite 5.0 470M, TheWhisper, Parakeet family, Canary 1B v2, Rumble-2-Flash | Throughput figures use A100 or H200; no cost or concurrency figures |
| Browser | Moonshine Base and Tiny, Whisper tiny, base, small, medium (transformers.js, WASM) | No in-browser accuracy or latency evidence on these boards |

### 3.2 Phones

Eligibility for this board comes from the `local-mobile` deployment tag, which can differ from the `local.devices` tags in §3.1 (Qwen3-ASR-0.6B and Parakeet v2 carry no phone device tag; see §6, item 4). Only Moonshine Base, Moonshine Tiny, Whisper tiny and Whisper base have a low-end phone tag.

### Local — mobile (phone) transcription — generated ranking (`local-mobile`)

*Generated by `scripts/render_leaderboards.py` from `data/scoring/results.json` and `results-noaa.json` — do not edit numbers by hand.*

Weights R1: accuracy 25%, attribution 5%, speed 20%, robustness 10%, footprint 25%, integration 15% · Spearman ρ(H0, R1) = 0.867

| Rank | Model | Developer | Deployment | Score | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Decisive evidence (criterion score [tier] evidence) | Flags | Primary source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Moonshine Base (v1, English) (`moonshine-ai/moonshine-base`) | Moonshine AI (formerly Useful… | local-mobile, local-desktop, local-server, browser | 9.25 | 90% | Medium (0.60) | 1–1 | 1 | footprint 10.0 [C] S-WS11OPEN3-007;S-WS11OPEN3-009;S-WS11O…; accuracy 8.5 [B] B-WS08-308; speed 10.0 [C] B-WS08-375 | — | https://huggingface.co/moonshine-ai/moonshine-base |
| 2 | Phonon-2 (Fermion Research) (`fermionresearch/phonon-2`) | Fermion Research (re-trained… | local-mobile, local-desktop, local-server | 9.14 | 90% | Medium (0.54) | 2–2 | 2 | footprint 10.0 [C] S-WS11OPEN4-029;S-WS11OPEN4-028;S-WS11O…; accuracy 8.1 [C] B-WS08-064;B-WS08-065;B-WS08-069; speed 10.0 [C] B-WS08-068 | — | https://huggingface.co/FermionResearch/Phonon-2 |
| 3 | Moonshine Tiny (v1, English) (`moonshine-ai/moonshine-tiny`) | Moonshine AI (formerly Useful… | local-mobile, local-desktop, local-server, browser | 8.34 | 70% | Medium (0.48) | 3–5 | 3 | footprint 10.0 [C] S-WS11OPEN3-008;S-WS11OPEN3-009;S-WS11O…; accuracy 6.6 [B] B-WS08-303; integration 10.0 [C] S-WS13TABT22-008;S-WS13TABT22-019;S-WS1… | — | https://huggingface.co/moonshine-ai/moonshine-tiny |
| 4 | Whisper small (`openai/whisper-small`) | OpenAI | local-mobile, local-desktop, browser | 8.17 | 90% | Medium (0.54) | 3–5 | 4 | footprint 9.0 [C] S-WS02-006;S-WS02-009;S-WS02-010;S-WS02…; accuracy 8.8 [C] B-WS03-1884;B-WS03-1885;B-WS03-1886;B-W…; integration 10.0 [C] S-WS02-006;S-WS02-010;S-WS02-095;S-WS08… | — | https://huggingface.co/openai/whisper-small |
| 5 | Whisper tiny (`openai/whisper-tiny`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 7.76 | 70% | Medium (0.42) | 4–9 | 5 | footprint 10.0 [C] S-WS11OPEN1-001;S-WS11OPEN1-002;S-WS11O…; integration 10.0 [C] S-WS02-010;S-WS02-095;S-WS08-002;S-WS09…; accuracy 4.9 [C] B-WS03-1894;B-WS03-1895;B-WS03-1896;B-W… | — | https://huggingface.co/openai/whisper-tiny |
| 6 | Whisper medium (`openai/whisper-medium`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 7.67 | 80% | Medium (0.51) | 4–8 | 6 | accuracy 9.3 [C] B-WS03-1879;B-WS03-1880;B-WS03-1881;B-W…; integration 10.0 [C] S-WS02-010;S-WS08-002;S-WS09-013;S-WS09…; footprint 5.0 [C] S-WS11OPEN1-005;S-WS11OPEN1-006;S-WS11O… | — | https://huggingface.co/openai/whisper-medium |
| 7 | Whisper base (`openai/whisper-base`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 7.51 | 80% | Medium (0.51) | 5–10 | 7 | footprint 10.0 [C] S-WS11OPEN1-003;S-WS11OPEN1-004;S-WS11O…; accuracy 6.7 [C] B-WS03-1889;B-WS03-1890;B-WS03-1891;B-W…; integration 10.0 [C] S-WS01A-114;S-WS09-017;S-WS09-018;S-WS0… | — | https://huggingface.co/openai/whisper-base |
| 8 | Granite Speech 5.0 470M TurboCTC (`ibm-granite/granite-speech-5.0-470m-turboctc`) | IBM | local-mobile, local-desktop, local-server | 7.41 | 70% | Medium (0.42) | 6–9 | 8 | accuracy 8.0 [C] B-WS02-127;B-WS02-128; footprint 6.0 [C] S-WS02-032;S-WS02-037;S-WS02-034;S-WS02…; integration 10.0 [C] S-WS02-096;S-WS11OPEN5B-003;S-WS13TABT1… | — | https://huggingface.co/CohereLabs/cohere-transcribe-2.0 |
| 9 | Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | NVIDIA | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 7.16 | 100% | Medium (0.60) | 7–9 | 9 | speed 9.5 [C] B-WS08-054; accuracy 6.7 [C] B-WS03-4074;B-WS03-4077;B-WS03-4078;B-W…; integration 10.0 [C] S-WS01C-022;S-WS02-022;S-WS02-023;S-WS0… | — | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |
| 10 | Qwen3-ASR-0.6B (`qwen/qwen3-asr-0.6b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.58 | 70% | Medium (0.42) | 9–11 | 11 | accuracy 7.6 [C] B-WS02-123;B-WS02-124; integration 10.0 [C] S-WS02-094;S-WS02-096;S-WS08-010;S-WS08…; footprint 4.0 [C] S-WS01C-029;S-WS01C-028;S-WS02-025;S-WS… | — | https://huggingface.co/Qwen/Qwen3-ASR-0.6B |
| 11 | Parakeet TDT 0.6B v2 (English) (`nvidia/parakeet-tdt-0.6b-v2`) | NVIDIA | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.29 | 80% | Medium (0.54) | 10–11 | 10 | accuracy 6.0 [B, AA] B-WS03-497;B-WS03-499;B-WS03-498;B-WS03…; integration 9.2 [C] S-WS02-012;S-WS02-022;S-WS02-024;S-WS02…; footprint 5.0 [C] S-WS01C-061;S-WS01C-055;S-WS01C-058;S-W… | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 12 | Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 5.48 | 70% | Medium (0.48) | 12–12 | 12 | integration 10.0 [C] S-WS01C-020;S-WS02-009;S-WS02-010;S-WS0…; accuracy 4.5 [B, AA] B-WS03-467;B-WS03-469;B-WS03-468;B-WS03…; footprint 4.0 [C] S-WS01C-020;S-WS01C-026;S-WS01C-077;S-W… | — | https://huggingface.co/openai/whisper-large-v3-turbo |

**Provisional — not ranked** (29): shown for completeness; coverage < 70%, identity leaderboard-only, or a required criterion without evidence.

| Model | Score | Coverage | Reason |
|---|---|---|---|
| Whistle (`cactus-compute/whistle`) | 9.33 | 45% | no evidence for required criterion accuracy |
| Whisper base.en (`openai/whisper-base.en`) | 9.00 | 65% | no evidence for required criterion accuracy |
| Moonshine Streaming Tiny (`moonshine-ai/moonshine-streaming-tiny`) | 9.00 | 45% | no evidence for required criterion accuracy |
| TheWhisper Large V3 Turbo (`thestageai/thewhisper-large-v3-turbo`) | 8.85 | 45% | coverage 45% < 70% |
| Whisper small.en (`openai/whisper-small.en`) | 8.78 | 45% | no evidence for required criterion accuracy |
| VoxNexus-ASR-en-24M-v1 (`voxnexusai/voxnexus-asr-en-24m-v1`) | 8.70 | 45% | no evidence for required criterion accuracy |
| VoxNexus-ASR-zh-28M-v1 (`voxnexusai/voxnexus-asr-zh-28m-v1`) | 8.70 | 45% | no evidence for required criterion accuracy |
| Kroko ASR community models (`banafo/kroko-asr`) | 8.26 | 45% | no evidence for required criterion accuracy |
| Paraformer zh-cn vocab8358 (FunASR model zoo 'Paraformer', 68M, TensorFlow1 checkpoint) (`iic/speech_paraformer_asr_nat-zh-cn-16k-common-vocab8358-tensorflow1`) | 8.26 | 45% | no evidence for required criterion accuracy |
| Vosk small en-us 0.15 (`alphacephei/vosk-model-small-en-us-0.15`) | 8.17 | 45% | no evidence for required criterion accuracy |
| k2-fsa Streaming Zipformer Chinese-English mixed (pfluo) (`pfluo/k2fsa-zipformer-chinese-english-mixed`) | 7.89 | 45% | no evidence for required criterion accuracy |
| Distil-Whisper distil-small.en (`distil-whisper/distil-small.en`) | 7.70 | 45% | no evidence for required criterion accuracy |
| Apple DictationTranscriber / on-device SFSpeechRecognizer (`apple/dictationtranscriber`) | 7.14 | 15% | no evidence for required criterion accuracy |
| Cohere Transcribe 2 Nano (`coherelabs/cohere-transcribe-2.0-nano`) | 7.11 | 45% | no evidence for required criterion accuracy |
| SenseVoice Small (`funaudiollm/sensevoicesmall`) | 6.78 | 45% | no evidence for required criterion accuracy |
| Moonshine Streaming Small (`moonshine-ai/moonshine-streaming-small`) | 6.78 | 45% | no evidence for required criterion accuracy |
| Whisper medium.en (`openai/whisper-medium.en`) | 6.56 | 45% | no evidence for required criterion accuracy |
| Apple SpeechAnalyzer + SpeechTranscriber (`apple/speechtranscriber`) | 6.33 | 20% | no evidence for required criterion accuracy |
| ReazonSpeech k2 v2 (`reazon-research/reazonspeech-k2-v2`) | 6.22 | 45% | no evidence for required criterion accuracy |
| Audio8-ASR 0.1B (`edge0/audio8-asr-0.1b`) | 5.67 | 45% | no evidence for required criterion accuracy |
| Moonshine Streaming Medium (`moonshine-ai/moonshine-streaming-medium`) | 5.67 | 45% | no evidence for required criterion accuracy |
| Kyutai STT 1B (en/fr) (`kyutai/stt-1b-en_fr`) | 4.61 | 45% | no evidence for required criterion accuracy |
| Gemma 3n E4B (HiKE 'Gemma-3n 8B'; pretrained vs instruction-tuned not stated) (`google/gemma-3n`) | 4.18 | 45% | no evidence for required criterion accuracy |
| ML Kit GenAI Speech Recognition (`google/mlkit-genai-speech-recognition`) | 3.81 | 20% | no evidence for required criterion accuracy |
| Granite Speech 5.0 2B (`ibm-granite/granite-speech-5.0-2b`) | 3.72 | 45% | no evidence for required criterion accuracy |
| Gemma 4 E4B (instruction-tuned) (`google/gemma-4-e4b-it`) | 3.70 | 45% | no evidence for required criterion accuracy |
| LFM3-Audio-2B (`liquidai/lfm3-audio-2b`) | 3.70 | 45% | no evidence for required criterion accuracy |
| Android SpeechRecognizer (on-device) (`google/android-speechrecognizer`) | 3.46 | 20% | no evidence for required criterion accuracy |
| LFM3-Omni-2B (`liquidai/lfm3-omni-2b`) | 3.39 | 45% | no evidence for required criterion accuracy |

**Evidence coverage by criterion (ranked models with a score):** accuracy 12/12, attribution 12/12, speed 4/12, robustness 4/12, footprint 12/12, integration 12/12.

**Sensitivity.** Rank moves of ≥3 places under the H0 or stress weight sets: `moonshine-ai/moonshine-tiny` 3→unranked (speed-heavy); `openai/whisper-tiny` 5→9 (H0); `openai/whisper-tiny` 5→8 (accuracy-heavy); `openai/whisper-tiny` 5→unranked (speed-heavy); `openai/whisper-medium` 6→3 (H0); `openai/whisper-medium` 6→unranked (speed-heavy); `openai/whisper-base` 7→unranked (speed-heavy); `ibm-granite/granite-speech-5.0-470m-turboctc` 8→unranked (speed-heavy); `nvidia/parakeet-tdt-0.6b-v3` 9→4 (speed-heavy); `qwen/qwen3-asr-0.6b` 10→unranked (speed-heavy); `nvidia/parakeet-tdt-0.6b-v2` 11→unranked (speed-heavy); `openai/whisper-large-v3-turbo` 12→unranked (speed-heavy). Wide Dirichlet rank ranges (p95−p5 ≥ 5): `openai/whisper-tiny` (4–9), `openai/whisper-base` (5–10).
**No-AA variant** (Artificial Analysis rows removed; required by AA's data terms): no ranked model moves ≥3 places or loses its rank.

> Evidence marked AA: Artificial Analysis (artificialanalysis.ai). Internal decision material under AA's data terms — not for redistribution as a table and not for use in product presets without AA's written consent (see `data/scoring/wiring-decisions.md`).

![Local mobile — rank stability](charts/r-local-mobile.svg)

**Measured phone evidence (CPU, stock sherpa-onnx, offline, one 7.744 s English utterance; vendor paper VoxNexus, Tier C, source S-WS08-057).** Real-time factor (RTF) is processing time divided by audio time; below 1 means faster than real time.

| Phone (class) | Moonshine Base | Whisper base.en | Whisper small | Benchmark ids (Moonshine / base.en / small) |
|---|---|---|---|---|
| iPhone 16 Pro (flagship) | 0.0181 | 0.0557 | 0.1803 | B-WS08-374 / -368 / -371 |
| TECNO CAMON 40 Pro (mid-range) | 0.0542 | 0.1811 | 0.6211 | B-WS08-375 / -369 / -372 |
| TECNO POP 7, 2 GB, 32-bit Android Go (low-end) | 0.6065 | 2.2518 | 6.3896 | B-WS08-376 / -370 / -373 |

Other phone evidence, by model:

| Model | Phone evidence | Tier |
|---|---|---|
| Whisper small | On a Mandarin set (AISHELL-100), not English meetings: RTF 0.27 Galaxy S25 Ultra, 0.36 iPhone 16 Pro, 0.47 Pixel 8, 0.56 CAMON 40 Pro, 7.66 POP 7, and 2.21 on a Moto G05 where only 21 of 100 utterances finished before the decode cap (B-WS08-344 to -349) | C |
| Granite Speech 5.0 470M | RTFx 45 on Galaxy S26 CPU, LiteRT int8 community conversion, median of 20 warm runs, 30 s window (B-WS02-178); the mobile GPU delegate fails | D |
| Phonon-2 | Android arm64-v8a CPU libraries (API 26+) and two Core ML builds exist; no phone benchmark on the card. Its mobile-board speed score comes from an Apple M5 Pro laptop (§6, item 3) | C (statement) |
| Parakeet TDT v3 | Core ML builds via FluidAudio; the catalogue holds iPhone model-load times and Qualcomm AI Hub NPU encoder latencies, not RTF or WER. Its mobile-board speed score comes from the M5 Pro run | C |
| TheWhisper | Vendor Android SDK (Snapdragon) and Apple SDK (ANE); engines need a TheStage token; provisional on the mobile board (coverage 45%) | C (vendor only) |
| Qwen3-ASR-0.6B | A third-party Android app runs an INT8 sherpa-onnx build (about 1 GB); its catalogue device tags list a GPU workstation only | D |
| Whisper tiny, small, large-v3-turbo | Qualcomm AI Hub NPU encoder and per-token latencies on Snapdragon parts (S-WS08-024, -025, -027); chart only and not scored | C |
| Whisper medium, Whisper tiny and base (multilingual), Moonshine Tiny | No phone RTF in the catalogue (Whisper medium lists Qualcomm AI Hub builds, with no latency rows); Moonshine Tiny's tags rest on the family's runtimes | C (statement) |

**Shortfall: phones.** The 12 ranked models meet the count target, but the phone-class evidence is thin: (1) speed evidence exists for 4 of 12 models, all Tier C, and two of the four come from a laptop; (2) the cross-phone table covers a single utterance and the stock runtime, and its authors promote their own models; (3) no battery, thermal or memory-pressure data exist for any ASR model on a phone (the only energy data are joules per clip on a Jetson Orin Nano); (4) the platform engines (Apple SpeechTranscriber and DictationTranscriber, Android SpeechRecognizer, ML Kit GenAI Speech Recognition) are provisional with 20–30% coverage because no accuracy was published; the Android default recognizer "is likely to stream audio to remote servers" and ML Kit sends diagnostics, so neither is an offline default. Any phone preset must be validated on real devices before it is offered.

### 3.3 Laptops and desktops

### Local — desktop / laptop transcription — generated ranking (`local-desktop`)

*Generated by `scripts/render_leaderboards.py` from `data/scoring/results.json` and `results-noaa.json` — do not edit numbers by hand.*

Weights R1: accuracy 30%, attribution 10%, speed 15%, robustness 10%, footprint 20%, integration 15% · Spearman ρ(H0, R1) = 0.941

| Rank | Model | Developer | Deployment | Score | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Decisive evidence (criterion score [tier] evidence) | Flags | Primary source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Phonon-2 (Fermion Research) (`fermionresearch/phonon-2`) | Fermion Research (re-trained… | local-mobile, local-desktop, local-server | 8.70 | 90% | Medium (0.54) | 1–2 | 1 | accuracy 8.1 [C] B-WS08-064;B-WS08-065;B-WS08-069; footprint 10.0 [C] S-WS11OPEN4-029;S-WS11OPEN4-028;S-WS11O…; integration 10.0 [C] S-WS02-096;S-WS11OPEN4-028;S-WS13TABT40… | — | https://huggingface.co/FermionResearch/Phonon-2 |
| 2 | Moonshine Base (v1, English) (`moonshine-ai/moonshine-base`) | Moonshine AI (formerly Useful… | local-mobile, local-desktop, local-server, browser | 8.59 | 75% | Medium (0.53) | 1–2 | 2 | accuracy 8.5 [B] B-WS08-308; footprint 10.0 [C] S-WS11OPEN3-007;S-WS11OPEN3-009;S-WS11O…; integration 10.0 [C] S-WS13TABT22-007;S-WS13TABT22-019;S-WS1… | — | https://huggingface.co/moonshine-ai/moonshine-base |
| 3 | Moonshine Tiny (v1, English) (`moonshine-ai/moonshine-tiny`) | Moonshine AI (formerly Useful… | local-mobile, local-desktop, local-server, browser | 7.82 | 75% | Medium (0.53) | 3–6 | 3 | footprint 10.0 [C] S-WS11OPEN3-008;S-WS11OPEN3-009;S-WS11O…; accuracy 6.6 [B] B-WS08-303; integration 10.0 [C] S-WS13TABT22-008;S-WS13TABT22-019;S-WS1… | — | https://huggingface.co/moonshine-ai/moonshine-tiny |
| 4 | Whisper small (`openai/whisper-small`) | OpenAI | local-mobile, local-desktop, browser | 7.62 | 90% | Medium (0.54) | 3–7 | 4 | accuracy 8.8 [C] B-WS03-1884;B-WS03-1885;B-WS03-1886;B-W…; footprint 9.0 [C] S-WS02-006;S-WS02-009;S-WS02-010;S-WS02…; integration 10.0 [C] S-WS02-006;S-WS02-010;S-WS02-095;S-WS08… | — | https://huggingface.co/openai/whisper-small |
| 5 | Moondream Parakeet Ultra (`moondream/parakeet-ultra`) | Moondream | cloud-hosted-open-weight, local-server, local-desktop | 7.35 | 90% | Medium (0.54) | 3–9 | 5 | accuracy 9.0 [C] B-WS08-057;B-WS08-058;B-WS08-062;B-WS02…; speed 9.9 [C] B-WS08-061; integration 8.2 [C] S-WS01C-031;S-WS02-103;S-WS09-069;S-WS1… | — | https://huggingface.co/moondream/parakeet-ultra |
| 6 | Granite Speech 5.0 470M TurboCTC (`ibm-granite/granite-speech-5.0-470m-turboctc`) | IBM | local-mobile, local-desktop, local-server | 7.32 | 75% | Medium (0.45) | 5–8 | 6 | accuracy 8.0 [C] B-WS02-127;B-WS02-128; integration 10.0 [C] S-WS02-096;S-WS11OPEN5B-003;S-WS13TABT1…; footprint 6.0 [C] S-WS02-032;S-WS02-037;S-WS02-034;S-WS02… | — | https://huggingface.co/CohereLabs/cohere-transcribe-2.0 |
| 7 | Whisper medium (`openai/whisper-medium`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 7.17 | 100% | Medium (0.62) | 4–10 | 7 | accuracy 9.3 [C] B-WS03-1879;B-WS03-1880;B-WS03-1881;B-W…; integration 10.0 [C] S-WS02-010;S-WS08-002;S-WS09-013;S-WS09…; footprint 5.0 [C] S-WS11OPEN1-005;S-WS11OPEN1-006;S-WS11O… | — | https://huggingface.co/openai/whisper-medium |
| 8 | Whisper tiny (`openai/whisper-tiny`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 7.16 | 90% | Medium (0.54) | 4–14 | 8 | footprint 10.0 [C] S-WS11OPEN1-001;S-WS11OPEN1-002;S-WS11O…; integration 10.0 [C] S-WS02-010;S-WS02-095;S-WS08-002;S-WS09…; accuracy 4.9 [C] B-WS03-1894;B-WS03-1895;B-WS03-1896;B-W… | — | https://huggingface.co/openai/whisper-tiny |
| 9 | Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | NVIDIA | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 6.97 | 100% | Medium (0.60) | 6–11 | 9 | accuracy 6.7 [C] B-WS03-4074;B-WS03-4077;B-WS03-4078;B-W…; integration 10.0 [C] S-WS01C-022;S-WS02-022;S-WS02-023;S-WS0…; speed 9.5 [C] B-WS08-054 | — | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |
| 10 | Whisper base (`openai/whisper-base`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 6.95 | 100% | Medium (0.62) | 5–16 | 11 | footprint 10.0 [C] S-WS11OPEN1-003;S-WS11OPEN1-004;S-WS11O…; accuracy 6.7 [C] B-WS03-1889;B-WS03-1890;B-WS03-1891;B-W…; integration 10.0 [C] S-WS01A-114;S-WS09-017;S-WS09-018;S-WS0… | — | https://huggingface.co/openai/whisper-base |
| 11 | Qwen3-ASR-0.6B (`qwen/qwen3-asr-0.6b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.65 | 75% | Medium (0.45) | 9–12 | 12 | accuracy 7.6 [C] B-WS02-123;B-WS02-124; integration 10.0 [C] S-WS02-094;S-WS02-096;S-WS08-010;S-WS08…; footprint 4.0 [C] S-WS01C-029;S-WS01C-028;S-WS02-025;S-WS… | — | https://huggingface.co/Qwen/Qwen3-ASR-0.6B |
| 12 | NVIDIA NeMo FastConformer-CTC Large (en) (`nvidia/stt_en_fastconformer_ctc_large`) | NVIDIA (NeMo team) | local-desktop, local-server | 6.30 | 75% | Medium (0.49) | 10–24 | 15 | accuracy 5.5 [B] B-WS03-2566;B-WS03-2567;B-WS03-2568;B-W…; footprint 8.0 [C] S-WS11BASELINE1B-012;S-WS11BASELINE1B-0…; integration 9.1 [D] S-WS09-013;S-WS09-020;S-WS09-032;S-WS11… | — | https://huggingface.co/nvidia/stt_en_fastconformer_ctc_large |
| 13 | Musci-ASR-qwen-1019 (Transformers-native -hf conversion) (`musci-research/musci-asr-qwen-1019-hf`) | Musci-research (Hugging Face… | local-server, local-desktop | 6.26 | 75% | Medium (0.41) | 8–20 | 17 | accuracy 9.4 [C] B-WS02-172;B-WS02-173; integration 9.1 [D] S-WS02-096;S-WS11BASELINE1A-017;S-WS11O…; footprint 2.0 [C] S-WS02-076;S-WS12ORPHB-016;S-WS11OPEN6B… | unknown | https://huggingface.co/Musci-research/Musci-ASR-qwen-1019-hf |
| 14 | Canary 1B Flash (`nvidia/canary-1b-flash`) | NVIDIA (NeMo) | local-desktop, local-server | 6.25 | 75% | Medium (0.49) | 12–17 | 18 | accuracy 8.0 [B] B-WS03-2466;B-WS03-2467;B-WS03-2468;B-W…; integration 10.0 [D] S-WS02-024;S-WS02-096;S-WS02-110;S-WS09…; attribution 4.0 [C] S-WS11OPEN2-003;S-WS11OPEN2-004;S-WS11O… | — | https://huggingface.co/nvidia/canary-1b-flash |
| 15 | Parakeet TDT 0.6B v2 (English) (`nvidia/parakeet-tdt-0.6b-v2`) | NVIDIA | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.22 | 85% | Medium (0.58) | 13–21 | 10 | accuracy 6.0 [B, AA] B-WS03-497;B-WS03-499;B-WS03-498;B-WS03…; integration 9.2 [C] S-WS02-012;S-WS02-022;S-WS02-024;S-WS02…; footprint 5.0 [C] S-WS01C-061;S-WS01C-055;S-WS01C-058;S-W… | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 16 | Rumble-2-Flash (`reson8/rumble-2-flash`) | Reson8 | local-desktop, local-server | 6.13 | 75% | Medium (0.45) | 14–21 | 19 | accuracy 7.8 [C] B-WS02-115;B-WS02-116; integration 9.1 [C] S-WS02-075;S-WS02-094;S-WS02-096;S-WS11…; footprint 4.0 [C] S-WS02-075;S-WS02-032;S-WS02-057;S-WS02… | — | https://huggingface.co/Reson8/Rumble-2-Flash |
| 17 | Whisper large-v3 (`openai/whisper-large-v3`) | OpenAI | cloud-hosted-open-weight, local-desktop, local-server | 6.12 | 85% | Medium (0.51) | 14–21 | 14 | accuracy 6.2 [C, AA] B-WS03-287;B-WS03-358;B-WS03-490;B-WS03…; integration 10.0 [C] S-WS01C-019;S-WS02-009;S-WS02-010;S-WS0…; footprint 4.0 [C] S-WS01C-019;S-WS01C-026;S-WS01C-077;S-W… | — | https://huggingface.co/openai/whisper-large-v3 |
| 18 | Granite 4.0 1B Speech (`ibm-granite/granite-4.0-1b-speech`) | IBM | local-desktop, local-server | 6.00 | 75% | Medium (0.57) | 10–24 | 20 | accuracy 9.9 [A] B-WS03-1704; integration 8.2 [C] S-WS02-094;S-WS02-096;S-WS11OPEN5B-003;…; footprint 1.0 [C] S-WS02-001;S-WS02-038;S-WS02-109;S-WS02… | — | https://huggingface.co/ibm-granite/granite-4.0-1b-speech |
| 19 | Qwen3-ASR-1.7B (`qwen/qwen3-asr-1.7b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-desktop | 5.98 | 85% | Medium (0.55) | 14–22 | 21 | accuracy 8.5 [C] B-WS03-2125;B-WS03-2126;B-WS03-2127;B-W…; integration 10.0 [C] S-WS02-094;S-WS02-096;S-WS08-010;S-WS08…; robustness 4.2 [A] B-WS03-2815;B-WS03-2848;B-WS03-2882;B-W… | — | https://huggingface.co/Qwen/Qwen3-ASR-1.7B |
| 20 | NVIDIA Nemotron 3.5 Transcribe 30B-A4B (`nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b`) | NVIDIA | cloud-hosted-open-weight, local-server, local-desktop | 5.90 | 75% | Medium (0.45) | 11–26 | 13 | accuracy 6.0 [C, AA] B-WS03-199;B-WS03-201;B-WS03-200;B-WS02…; integration 10.0 [C] S-WS01C-027;S-WS02-094;S-WS02-096;S-WS0…; attribution 9.3 [C, AA] S-WS01C-027;S-WS01C-026;S-WS01C-077;S-W… | — | https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B |
| 21 | Canary 1B v2 (`nvidia/canary-1b-v2`) | NVIDIA | local-desktop, local-server | 5.87 | 75% | Medium (0.49) | 17–23 | 22 | accuracy 7.0 [B] B-WS03-2476;B-WS03-2477;B-WS03-2478;B-W…; integration 10.0 [D] S-WS02-016;S-WS02-024;S-WS02-095;S-WS02…; attribution 4.0 [C] S-WS02-001;S-WS02-016;S-WS02-024;S-WS02… | — | https://huggingface.co/nvidia/canary-1b-v2 |
| 22 | CrisperWhisper (v1) (`nyralabs/crisperwhisper`) | Nyra Health | local-desktop, local-server | 5.85 | 75% | Medium (0.53) | 16–24 | 23 | accuracy 8.2 [A] B-WS02-012; integration 7.5 [D] S-WS02-096;S-WS13TABT41-003;S-WS13TABT4…; attribution 4.0 [C] S-WS02-001;S-WS02-008;S-WS02-096 | deprecated: Card: v1 superseded by CrisperWhisper 2.0 and n… | https://huggingface.co/nyralabs/CrisperWhisper |
| 23 | Distil-Whisper distil-large-v3.5 (`distil-whisper/distil-large-v3.5`) | Hugging Face (distil-whisper) | local-desktop, local-server | 5.83 | 85% | Medium (0.58) | 15–24 | 24 | accuracy 6.7 [B] B-WS03-2179;B-WS03-2180;B-WS03-2181;B-W…; integration 9.1 [C] S-WS02-007;S-WS02-010;S-WS02-096;S-WS09…; robustness 9.8 [C] B-WS07-097 | — | https://huggingface.co/distil-whisper/distil-large-v3.5 |
| 24 | Granite Speech 3.3 2B (`ibm-granite/granite-speech-3.3-2b`) | IBM (IBM Research / ibm-grani… | local-desktop, local-server | 5.65 | 75% | Medium (0.57) | 17–26 | 25 | accuracy 9.1 [A] B-WS03-1713; integration 8.0 [C] S-WS02-094;S-WS02-096;S-WS11OPEN5B-003;…; footprint 1.0 [C] S-WS11OPEN5B-001;S-WS11OPEN5B-003;S-WS1… | — | https://huggingface.co/ibm-granite/granite-speech-3.3-2b |
| 25 | Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 5.42 | 75% | Medium (0.53) | 19–29 | 16 | integration 10.0 [C] S-WS01C-020;S-WS02-009;S-WS02-010;S-WS0…; accuracy 4.5 [B, AA] B-WS03-467;B-WS03-469;B-WS03-468;B-WS03…; footprint 4.0 [C] S-WS01C-020;S-WS01C-026;S-WS01C-077;S-W… | — | https://huggingface.co/openai/whisper-large-v3-turbo |
| 26 | Cohere Transcribe (03-2026) (`coherelabs/cohere-transcribe-03-2026`) | Cohere Labs | cloud-hosted-open-weight, local-desktop, local-server | 5.35 | 85% | Medium (0.51) | 24–27 | 26 | accuracy 7.6 [C, AA] B-WS03-379;B-WS03-381;B-WS03-380;B-WS03…; integration 8.3 [C] S-WS01C-111;S-WS02-084;S-WS02-094;S-WS0…; robustness 7.2 [C] B-WS03-3837;B-WS03-4147;B-WS03-4286;B-W… | — | https://huggingface.co/CohereLabs/cohere-transcribe-03-2026 |
| 27 | Phi-4-multimodal-instruct (`microsoft/phi-4-multimodal-instruct`) | Microsoft | cloud-hosted-open-weight, local-server, local-desktop | 5.16 | 75% | Medium (0.53) | 25–28 | 27 | accuracy 8.1 [B] B-WS03-2348;B-WS03-2349;B-WS03-2350;B-W…; integration 7.5 [C] S-WS01C-060;S-WS02-043;S-WS02-095;S-WS0…; footprint 1.0 [C] S-WS01C-060;S-WS01C-058;S-WS02-001;S-WS… | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 28 | OWSM-CTC v4 1B (medium) (`espnet/owsm_ctc_v4_1b`) | ESPnet / CMU WAVLab | local-server, local-desktop | 5.12 | 75% | Medium (0.49) | 26–28 | 28 | accuracy 6.6 [B] B-WS03-2199;B-WS03-2200;B-WS03-2201;B-W…; integration 9.2 [D] S-WS02-096;S-WS09-120;S-WS11OPEN3-006;S…; footprint 2.0 [C] S-WS11OPEN3-002;S-WS11OPEN3-003;S-WS11O… | research | https://huggingface.co/espnet/owsm_ctc_v4_1B |
| 29 | GLM-ASR-Nano-2512 (`zai-org/glm-asr-nano-2512`) | Z.ai (Zhipu) | local-desktop, local-server | 4.93 | 75% | Medium (0.53) | 27–29 | 29 | accuracy 7.2 [B] B-WS03-2693;B-WS03-2694;B-WS03-2695;B-W…; integration 8.2 [C] S-WS02-096;S-WS09-075;S-WS13TABT37-004;…; footprint 1.0 [C] S-WS02-055;S-WS02-052;S-WS02-109;S-WS02… | — | https://huggingface.co/zai-org/GLM-ASR-Nano-2512 |
| 30 | OWSM-CTC v3.1 1B (medium) (`espnet/owsm_ctc_v3.1_1b`) | ESPnet / CMU WAVLab | local-server, local-desktop | 4.59 | 75% | Medium (0.53) | 30–30 | 31 | accuracy 6.1 [B] B-WS03-2189;B-WS03-2190;B-WS03-2191;B-W…; integration 7.5 [C] S-WS02-096;S-WS11OPEN3-001;S-WS11OPEN3-…; footprint 2.0 [C] S-WS11OPEN3-001;S-WS11OPEN3-003;S-WS11O… | research | https://huggingface.co/espnet/owsm_ctc_v3.1_1B |
| 31 | Parakeet CTC 0.6B (English) (`nvidia/parakeet-ctc-0.6b`) | NVIDIA (NeMo team, jointly wi… | local-desktop, local-server, cloud-hosted-open-weight | 4.36 | 75% | Medium (0.57) | 31–31 | 32 | accuracy 5.3 [A] B-WS03-1852; integration 7.8 [C] S-WS02-096;S-WS09-020;S-WS11OPEN2-001;S…; footprint 2.0 [C] S-WS11OPEN2-001;S-WS11OPEN2-002;S-WS11O… | — | https://huggingface.co/nvidia/parakeet-ctc-0.6b |
| 32 | Canary-Qwen-2.5B (`nvidia/canary-qwen-2.5b`) | NVIDIA | cloud-hosted-open-weight, local-server, local-desktop | 3.94 | 75% | Medium (0.49) | 32–33 | 30 | accuracy 5.1 [B, AA] B-WS03-333;B-WS03-335;B-WS03-334;B-WS03…; integration 7.5 [D] S-WS02-017;S-WS02-096;S-WS02-110;S-WS09…; footprint 1.0 [C] S-WS01C-087;S-WS01C-077;S-WS02-001;S-WS… | — | https://huggingface.co/api/models/nvidia/canary-qwen-2.5b?expand[]=cardData&expand[]=inferenceProviderMapping |
| 33 | Voxtral Mini 1.0 (3B) - 2507 (`mistralai/voxtral-mini-3b-2507`) | Mistral AI | cloud-hosted-open-weight, local-server, local-desktop | 3.86 | 85% | Medium (0.58) | 32–33 | prov. | integration 8.2 [C] S-WS01C-092;S-WS02-028;S-WS02-094;S-WS0…; accuracy 3.9 [B, AA] B-WS03-249;B-WS03-251;B-WS03-250; robustness 5.9 [C] B-WS07-112 | — | https://huggingface.co/api/models/nvidia/canary-qwen-2.5b?expand[]=cardData&expand[]=inferenceProviderMapping |

**Provisional — not ranked** (84): shown for completeness; coverage < 70%, identity leaderboard-only, or a required criterion without evidence.

| Model | Score | Coverage | Reason |
|---|---|---|---|
| Whistle (`cactus-compute/whistle`) | 8.67 | 45% | no evidence for required criterion accuracy |
| Whisper base.en (`openai/whisper-base.en`) | 8.67 | 45% | no evidence for required criterion accuracy |
| TheWhisper Large V3 Turbo (`thestageai/thewhisper-large-v3-turbo`) | 8.43 | 55% | coverage 55% < 70% |
| Whisper small.en (`openai/whisper-small.en`) | 8.22 | 45% | no evidence for required criterion accuracy |
| Moondream Parakeet Redux (1.58-bit ternary Parakeet TDT 0.6B v3) (`moondream/parakeet-redux`) | 8.06 | 45% | no evidence for required criterion accuracy |
| WhisperX (`m-bain/whisperx`) | 7.85 | 25% | no evidence for required criterion accuracy |
| Vosk small en-us 0.15 (`alphacephei/vosk-model-small-en-us-0.15`) | 7.77 | 60% | no evidence for required criterion accuracy |
| NVIDIA NeMo Conformer-CTC Small (en-US) (`nvidia/stt_en_conformer_ctc_small`) | 7.70 | 45% | no evidence for required criterion accuracy |
| VoxNexus-ASR-en-24M-v1 (`voxnexusai/voxnexus-asr-en-24m-v1`) | 7.70 | 45% | no evidence for required criterion accuracy |
| VoxNexus-ASR-zh-28M-v1 (`voxnexusai/voxnexus-asr-zh-28m-v1`) | 7.70 | 45% | no evidence for required criterion accuracy |
| Moonshine Streaming Tiny (`moonshine-ai/moonshine-streaming-tiny`) | 7.61 | 60% | no evidence for required criterion accuracy |
| wav2vec 2.0 Base, fine-tuned on LibriSpeech 960h (`facebook/wav2vec2-base-960h`) | 7.50 | 45% | no evidence for required criterion accuracy |
| Kroko ASR community models (`banafo/kroko-asr`) | 7.26 | 45% | no evidence for required criterion accuracy |
| Paraformer zh-cn vocab8358 (FunASR model zoo 'Paraformer', 68M, TensorFlow1 checkpoint) (`iic/speech_paraformer_asr_nat-zh-cn-16k-common-vocab8358-tensorflow1`) | 7.26 | 45% | no evidence for required criterion accuracy |
| data2vec Audio Base, fine-tuned on LibriSpeech 960h (`facebook/data2vec-audio-base-960h`) | 7.22 | 45% | no evidence for required criterion accuracy |
| Apple DictationTranscriber / on-device SFSpeechRecognizer (`apple/dictationtranscriber`) | 7.14 | 15% | no evidence for required criterion accuracy |
| GigaAM-v4 (`ai-sage/gigaam-v4`) | 7.11 | 45% | no evidence for required criterion accuracy |
| k2-fsa Streaming Zipformer Chinese-English mixed (pfluo) (`pfluo/k2fsa-zipformer-chinese-english-mixed`) | 7.11 | 45% | no evidence for required criterion accuracy |
| Distil-Whisper distil-small.en (`distil-whisper/distil-small.en`) | 7.03 | 45% | no evidence for required criterion accuracy |
| Cohere Transcribe 2 Nano (`coherelabs/cohere-transcribe-2.0-nano`) | 6.89 | 45% | no evidence for required criterion accuracy |
| Whisper large (v1) (`openai/whisper-large`) | 6.73 | 55% | no evidence for required criterion accuracy |
| Canary 180M Flash (`nvidia/canary-180m-flash`) | 6.61 | 45% | no evidence for required criterion accuracy |
| Parakeet TDT-CTC 110M PnC (English) (`nvidia/parakeet-tdt_ctc-110m`) | 6.50 | 45% | no evidence for required criterion accuracy |
| NVIDIA NeMo Conformer-CTC Large (en-US) (`nvidia/stt_en_conformer_ctc_large`) | 6.47 | 55% | no evidence for required criterion accuracy |
| Whisper medium.en (`openai/whisper-medium.en`) | 6.44 | 45% | no evidence for required criterion accuracy |
| Whisper large-v2 (OpenAI API whisper-1) (`openai/whisper-large-v2`) | 6.35 | 65% | coverage 65% < 70% |
| Niagara 9M batch.en (`abr-ai/niagara-9m-batch.en`) | 6.33 | 45% | no evidence for required criterion accuracy |
| Paraformer-large zh (FunASR; ModelScope iic/speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-pytorch) (`funasr/paraformer-zh`) | 6.22 | 45% | no evidence for required criterion accuracy |
| SenseVoice Small (`funaudiollm/sensevoicesmall`) | 6.22 | 45% | no evidence for required criterion accuracy |
| NVIDIA NeMo FastConformer-Transducer Large (en) (`nvidia/stt_en_fastconformer_transducer_large`) | 6.11 | 45% | no evidence for required criterion accuracy |
| Moonshine Streaming Small (`moonshine-ai/moonshine-streaming-small`) | 6.00 | 60% | no evidence for required criterion accuracy |
| MOSS-Transcribe-Diarize 0.9B (`openmoss-team/moss-transcribe-diarize`) | 5.94 | 45% | no evidence for required criterion accuracy |
| Vosk en-us 0.22 (large) (`alphacephei/vosk-model-en-us`) | 5.89 | 60% | no evidence for required criterion accuracy |
| HuBERT Large, fine-tuned on LibriSpeech 960h (`facebook/hubert-large-ls960-ft`) | 5.72 | 45% | no evidence for required criterion accuracy |
| ReazonSpeech k2 v2 (`reazon-research/reazonspeech-k2-v2`) | 5.67 | 45% | no evidence for required criterion accuracy |
| VibeVoice-ASR-BitNet (`microsoft/vibevoice-asr-bitnet`) | 5.50 | 35% | no evidence for required criterion accuracy |
| Apple SpeechAnalyzer + SpeechTranscriber (`apple/speechtranscriber`) | 5.47 | 25% | no evidence for required criterion accuracy |
| Niagara 19M batch.en (`abr-ai/niagara-19m-batch.en`) | 5.44 | 45% | no evidence for required criterion accuracy |
| Niagara 38M batch.en (`abr-ai/niagara-38m-batch.en`) | 5.44 | 45% | no evidence for required criterion accuracy |
| data2vec Audio Large, fine-tuned on LibriSpeech 960h (`facebook/data2vec-audio-large-960h`) | 5.44 | 45% | no evidence for required criterion accuracy |
| … 44 more provisional models in `data/scoring/results.md` | | | |

**Evidence coverage by criterion (ranked models with a score):** accuracy 33/33, attribution 33/33, speed 7/33, robustness 9/33, footprint 33/33, integration 33/33.

**Sensitivity.** Rank moves of ≥3 places under the H0 or stress weight sets: `moonshine-ai/moonshine-base` 2→unranked (speed-heavy); `moonshine-ai/moonshine-tiny` 3→unranked (speed-heavy); `moondream/parakeet-ultra` 5→9 (footprint-heavy); `moondream/parakeet-ultra` 5→2 (speed-heavy); `ibm-granite/granite-speech-5.0-470m-turboctc` 6→unranked (speed-heavy); `openai/whisper-tiny` 8→5 (footprint-heavy); `openai/whisper-tiny` 8→5 (speed-heavy); `nvidia/parakeet-tdt-0.6b-v3` 9→3 (speed-heavy); `openai/whisper-base` 10→6 (footprint-heavy); `openai/whisper-base` 10→6 (speed-heavy); `qwen/qwen3-asr-0.6b` 11→unranked (speed-heavy); `nvidia/stt_en_fastconformer_ctc_large` 12→24 (H0); `nvidia/stt_en_fastconformer_ctc_large` 12→20 (accuracy-heavy); `nvidia/stt_en_fastconformer_ctc_large` 12→unranked (speed-heavy); `musci-research/musci-asr-qwen-1019-hf` 13→19 (H0); `musci-research/musci-asr-qwen-1019-hf` 13→16 (footprint-heavy); `musci-research/musci-asr-qwen-1019-hf` 13→unranked (speed-heavy); `nvidia/canary-1b-flash` 14→17 (footprint-heavy); `nvidia/canary-1b-flash` 14→unranked (speed-heavy); `nvidia/parakeet-tdt-0.6b-v2` 15→19 (accuracy-heavy); `nvidia/parakeet-tdt-0.6b-v2` 15→8 (speed-heavy); `reson8/rumble-2-flash` 16→23 (H0); `reson8/rumble-2-flash` 16→unranked (speed-heavy); `openai/whisper-large-v3` 17→21 (accuracy-heavy); `openai/whisper-large-v3` 17→14 (footprint-heavy) … (+31 more). Wide Dirichlet rank ranges (p95−p5 ≥ 5): `moondream/parakeet-ultra` (3–9), `openai/whisper-medium` (4–10), `openai/whisper-tiny` (4–14), `nvidia/parakeet-tdt-0.6b-v3` (6–11), `openai/whisper-base` (5–16), `nvidia/stt_en_fastconformer_ctc_large` (10–24), `musci-research/musci-asr-qwen-1019-hf` (8–20), `nvidia/canary-1b-flash` (12–17), `nvidia/parakeet-tdt-0.6b-v2` (13–21), `reson8/rumble-2-flash` (14–21), `openai/whisper-large-v3` (14–21), `ibm-granite/granite-4.0-1b-speech` (10–24), `qwen/qwen3-asr-1.7b` (14–22), `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` (11–26), `nvidia/canary-1b-v2` (17–23), `nyralabs/crisperwhisper` (16–24), `distil-whisper/distil-large-v3.5` (15–24), `ibm-granite/granite-speech-3.3-2b` (17–26), `openai/whisper-large-v3-turbo` (19–29).
**No-AA variant** (Artificial Analysis rows removed; required by AA's data terms): rank changes of ≥3 places or loss of rank: `nvidia/stt_en_fastconformer_ctc_large` 12→15; `musci-research/musci-asr-qwen-1019-hf` 13→17; `nvidia/canary-1b-flash` 14→18; `nvidia/parakeet-tdt-0.6b-v2` 15→10; `reson8/rumble-2-flash` 16→19; `openai/whisper-large-v3` 17→14; `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` 20→13; `openai/whisper-large-v3-turbo` 25→16; `mistralai/voxtral-mini-3b-2507` 33→provisional.

> Evidence marked AA: Artificial Analysis (artificialanalysis.ai). Internal decision material under AA's data terms — not for redistribution as a table and not for use in product presets without AA's written consent (see `data/scoring/wiring-decisions.md`).

![Local desktop — rank stability](charts/r-local-desktop.svg)

- **Apple silicon** is the best-evidenced laptop class. FluidAudio Core ML on an M5 Pro (60-minute Earnings-22 file): RTFx 480 for Phonon-2, 457 for Parakeet Ultra, 335 for Parakeet v3 (C; B-WS08-068, -061, -054). WhisperKit, MLX and whisper.cpp serve Whisper; mlx-audio serves Granite. All are runtime-vendor runs.
- **CPU-only Windows and Linux laptops.** The only cross-model CPU measurement is the Picovoice harness on a Ryzen 9 5900X (10 cores): CPU core-hours per 100 h of audio for batch Whisper are 15.8 (tiny), 32.3 (base), 98.8 (small) and 152.2 (medium) (C; B-WS03-1982, -1980, -1978, -1976). That is about 1.0 core-hour per audio hour for Whisper small and 1.5 for medium. Moonshine and Granite 5.0 470M have no comparable CPU figure on this board.
- **Low-power laptops and 8 GB machines**: no measurement of that class feeds these boards.
- **Desktop ordering is stable at the top**: Phonon-2 and Moonshine Base trade places 1–2 (both rank ranges are 1–2), and ranks 1–9 are identical with and without AA rows.

### 3.4 Workstations and self-hosted servers

### Local — workstation / self-hosted server transcription — generated ranking (`local-server`)

*Generated by `scripts/render_leaderboards.py` from `data/scoring/results.json` and `results-noaa.json` — do not edit numbers by hand.*

Weights R1: accuracy 35%, attribution 10%, speed 20%, robustness 15%, footprint 5%, integration 15% · Spearman ρ(H0, R1) = 0.818

| Rank | Model | Developer | Deployment | Score | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Decisive evidence (criterion score [tier] evidence) | Flags | Primary source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Whisper medium (`openai/whisper-medium`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 8.37 | 80% | Medium (0.52) | 1–2 | 1 | accuracy 9.3 [C] B-WS03-1879;B-WS03-1880;B-WS03-1881;B-W…; integration 10.0 [C] S-WS02-010;S-WS08-002;S-WS09-013;S-WS09…; robustness 8.7 [B] B-WS07-091 | — | https://huggingface.co/openai/whisper-medium |
| 2 | Granite Speech 5.0 470M TurboCTC (`ibm-granite/granite-speech-5.0-470m-turboctc`) | IBM | local-mobile, local-desktop, local-server | 8.22 | 85% | Medium (0.51) | 1–3 | 2 | accuracy 8.0 [C] B-WS02-127;B-WS02-128; speed 10.0 [C] B-WS02-129; integration 10.0 [C] S-WS02-096;S-WS11OPEN5B-003;S-WS13TABT1… | — | https://huggingface.co/CohereLabs/cohere-transcribe-2.0 |
| 3 | TheWhisper Large V3 Turbo (`thestageai/thewhisper-large-v3-turbo`) | TheStage AI | local-mobile, local-desktop, local-server | 7.83 | 80% | Medium (0.48) | 2–3 | 3 | accuracy 9.1 [C] B-WS02-107;B-WS02-108; integration 10.0 [C] S-WS02-096;S-WS02-110;S-WS13TABT39-014;…; speed 5.9 [C] B-WS02-109 | — | https://huggingface.co/TheStageAI/thewhisper-large-v3-turbo |
| 4 | Moondream Parakeet Ultra (`moondream/parakeet-ultra`) | Moondream | cloud-hosted-open-weight, local-server, local-desktop | 7.23 | 85% | Medium (0.51) | 4–11 | 6 | accuracy 9.0 [C] B-WS08-057;B-WS08-058;B-WS08-062;B-WS02…; integration 8.2 [C] S-WS01C-031;S-WS02-103;S-WS09-069;S-WS1…; speed 5.8 [C] B-WS02-113 | — | https://huggingface.co/moondream/parakeet-ultra |
| 5 | Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | NVIDIA | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 7.23 | 100% | High (0.65) | 4–12 | 7 | accuracy 6.7 [C] B-WS03-4074;B-WS03-4077;B-WS03-4078;B-W…; speed 8.9 [B] B-WS03-1721;B-WS03-1840;B-WS03-1818;B-W…; integration 10.0 [C] S-WS01C-022;S-WS02-022;S-WS02-023;S-WS0… | — | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |
| 6 | Canary 1B v2 (`nvidia/canary-1b-v2`) | NVIDIA | local-desktop, local-server | 7.13 | 85% | Medium (0.64) | 4–12 | 8 | accuracy 7.0 [B] B-WS03-2476;B-WS03-2477;B-WS03-2478;B-W…; speed 8.0 [A] B-WS03-1732;B-WS03-1797; integration 10.0 [D] S-WS02-016;S-WS02-024;S-WS02-095;S-WS02… | — | https://huggingface.co/nvidia/canary-1b-v2 |
| 7 | Rumble-2-Flash (`reson8/rumble-2-flash`) | Reson8 | local-desktop, local-server | 7.10 | 85% | Medium (0.51) | 4–13 | 9 | accuracy 7.8 [C] B-WS02-115;B-WS02-116; speed 8.2 [C] B-WS02-117; integration 9.1 [C] S-WS02-075;S-WS02-094;S-WS02-096;S-WS11… | — | https://huggingface.co/Reson8/Rumble-2-Flash |
| 8 | Parakeet TDT 0.6B v2 (English) (`nvidia/parakeet-tdt-0.6b-v2`) | NVIDIA | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 7.00 | 100% | High (0.77) | 6–16 | 4 | accuracy 6.0 [B, AA] B-WS03-497;B-WS03-499;B-WS03-498;B-WS03…; speed 9.1 [A] B-WS03-1718; integration 9.2 [C] S-WS02-012;S-WS02-022;S-WS02-024;S-WS02… | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 9 | Granite 4.0 1B Speech (`ibm-granite/granite-4.0-1b-speech`) | IBM | local-desktop, local-server | 6.99 | 85% | High (0.73) | 4–17 | 11 | accuracy 9.9 [A] B-WS03-1704; integration 8.2 [C] S-WS02-094;S-WS02-096;S-WS11OPEN5B-003;…; speed 5.5 [A] B-WS03-1705 | — | https://huggingface.co/ibm-granite/granite-4.0-1b-speech |
| 10 | Parakeet CTC 1.1B (English; HF checkpoint) (`nvidia/parakeet-ctc-1.1b`) | NVIDIA | local-server | 6.99 | 80% | High (0.70) | 4–18 | 12 | accuracy 6.1 [A] B-WS03-1735;B-WS03-1849; speed 9.2 [A] B-WS03-1736;B-WS03-1850; integration 10.0 [C] S-WS01C-098;S-WS02-021;S-WS02-096;S-WS0… | — | https://huggingface.co/nvidia/parakeet-ctc-1.1b |
| 11 | Musci-ASR-qwen-1019 (Transformers-native -hf conversion) (`musci-research/musci-asr-qwen-1019-hf`) | Musci-research (Hugging Face… | local-server, local-desktop | 6.96 | 85% | Medium (0.47) | 6–16 | 13 | accuracy 9.4 [C] B-WS02-172;B-WS02-173; integration 9.1 [D] S-WS02-096;S-WS11BASELINE1A-017;S-WS11O…; speed 5.2 [C] B-WS02-174 | unknown | https://huggingface.co/Musci-research/Musci-ASR-qwen-1019-hf |
| 12 | Qwen3-ASR-0.6B (`qwen/qwen3-asr-0.6b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.83 | 85% | Medium (0.51) | 8–17 | 14 | accuracy 7.6 [C] B-WS02-123;B-WS02-124; integration 10.0 [C] S-WS02-094;S-WS02-096;S-WS08-010;S-WS08…; speed 5.2 [C] B-WS02-125 | — | https://huggingface.co/Qwen/Qwen3-ASR-0.6B |
| 13 | NVIDIA NeMo FastConformer-CTC Large (en) (`nvidia/stt_en_fastconformer_ctc_large`) | NVIDIA (NeMo team) | local-desktop, local-server | 6.83 | 85% | Medium (0.64) | 5–22 | 15 | speed 10.0 [A] B-WS03-1744; accuracy 5.5 [B] B-WS03-2566;B-WS03-2567;B-WS03-2568;B-W…; integration 9.1 [D] S-WS09-013;S-WS09-020;S-WS09-032;S-WS11… | — | https://huggingface.co/nvidia/stt_en_fastconformer_ctc_large |
| 14 | Qwen3-ASR-1.7B (`qwen/qwen3-asr-1.7b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-desktop | 6.68 | 100% | High (0.71) | 9–20 | 17 | accuracy 8.5 [C] B-WS03-2125;B-WS03-2126;B-WS03-2127;B-W…; integration 10.0 [C] S-WS02-094;S-WS02-096;S-WS08-010;S-WS08…; speed 5.5 [B] B-WS03-1711;B-WS03-1825;B-WS02-089 | — | https://huggingface.co/Qwen/Qwen3-ASR-1.7B |
| 15 | Granite Speech 3.3 2B (`ibm-granite/granite-speech-3.3-2b`) | IBM (IBM Research / ibm-grani… | local-desktop, local-server | 6.62 | 85% | High (0.73) | 10–21 | 18 | accuracy 9.1 [A] B-WS03-1713; integration 8.0 [C] S-WS02-094;S-WS02-096;S-WS11OPEN5B-003;…; speed 5.4 [A] B-WS03-1714 | — | https://huggingface.co/ibm-granite/granite-speech-3.3-2b |
| 16 | Granite Speech 3.3 8B (`ibm-granite/granite-speech-3.3-8b`) | IBM (IBM Research / ibm-grani… | cloud-hosted-open-weight, local-server | 6.57 | 85% | High (0.73) | 9–23 | 19 | accuracy 9.5 [A] B-WS03-1708; integration 8.0 [C] S-WS02-094;S-WS02-096;S-WS11OPEN5B-003;…; speed 4.5 [A] B-WS03-1709 | — | https://huggingface.co/ibm-granite/granite-speech-3.3-8b |
| 17 | Cohere Transcribe (03-2026) (`coherelabs/cohere-transcribe-03-2026`) | Cohere Labs | cloud-hosted-open-weight, local-desktop, local-server | 6.53 | 100% | High (0.65) | 14–21 | 16 | accuracy 7.6 [C, AA] B-WS03-379;B-WS03-381;B-WS03-380;B-WS03…; speed 7.0 [B] B-WS03-1702;B-WS03-1838;B-WS03-1770;B-W…; integration 8.3 [C] S-WS01C-111;S-WS02-084;S-WS02-094;S-WS0… | — | https://huggingface.co/CohereLabs/cohere-transcribe-03-2026 |
| 18 | Distil-Whisper distil-large-v3.5 (`distil-whisper/distil-large-v3.5`) | Hugging Face (distil-whisper) | local-desktop, local-server | 6.51 | 100% | High (0.77) | 12–22 | 21 | accuracy 6.7 [B] B-WS03-2179;B-WS03-2180;B-WS03-2181;B-W…; robustness 9.8 [C] B-WS07-097; integration 9.1 [C] S-WS02-007;S-WS02-010;S-WS02-096;S-WS09… | — | https://huggingface.co/distil-whisper/distil-large-v3.5 |
| 19 | Ishiki ASR 1.0 (`ishiki-labs/ishiki-asr-1.0`) | Ishiki Labs Inc. | local-server | 6.46 | 85% | Medium (0.51) | 8–25 | 22 | accuracy 10.0 [C] B-WS02-079;B-WS02-080; integration 7.3 [C] S-WS02-096;S-WS09-020;S-WS13TABT41-001;…; speed 3.7 [C] B-WS02-081 | — | https://huggingface.co/ishiki-labs/ishiki-asr-1.0 |
| 20 | Whisper large-v2 (OpenAI API whisper-1) (`openai/whisper-large-v2`) | OpenAI | cloud-api, cloud-hosted-open-weight, local-desktop, local-server | 6.44 | 75% | Medium (0.49) | 7–26 | 5 | integration 10.0 [C] S-WS02-010;S-WS08-002;S-WS09-013;S-WS09…; robustness 10.0 [B] B-WS06-010;B-WS06-011;B-WS06-014; accuracy 4.1 [C, AA] B-WS03-279;B-WS03-320;B-WS03-280;B-WS01… | — | https://huggingface.co/api/models/openai/whisper-large-v2 |
| 21 | NVIDIA Nemotron 3.5 Transcribe 30B-A4B (`nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b`) | NVIDIA | cloud-hosted-open-weight, local-server, local-desktop | 6.44 | 85% | Medium (0.51) | 7–26 | 10 | accuracy 6.0 [C, AA] B-WS03-199;B-WS03-201;B-WS03-200;B-WS02…; integration 10.0 [C] S-WS01C-027;S-WS02-094;S-WS02-096;S-WS0…; attribution 9.3 [C, AA] S-WS01C-027;S-WS01C-026;S-WS01C-077;S-W… | — | https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B |
| 22 | Whisper large-v3 (`openai/whisper-large-v3`) | OpenAI | cloud-hosted-open-weight, local-desktop, local-server | 6.22 | 100% | High (0.65) | 17–25 | 20 | accuracy 6.2 [C, AA] B-WS03-287;B-WS03-358;B-WS03-490;B-WS03…; integration 10.0 [C] S-WS01C-019;S-WS02-009;S-WS02-010;S-WS0…; speed 5.0 [B] B-WS01C-032;B-WS03-1738;B-WS03-1846;B-W… | — | https://huggingface.co/openai/whisper-large-v3 |
| 23 | Whisper base (`openai/whisper-base`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 6.18 | 80% | Medium (0.52) | 11–27 | 24 | accuracy 6.7 [C] B-WS03-1889;B-WS03-1890;B-WS03-1891;B-W…; integration 10.0 [C] S-WS01A-114;S-WS09-017;S-WS09-018;S-WS0…; footprint 10.0 [C] S-WS11OPEN1-003;S-WS11OPEN1-004;S-WS11O… | — | https://huggingface.co/openai/whisper-base |
| 24 | CrisperWhisper (v1) (`nyralabs/crisperwhisper`) | Nyra Health | local-desktop, local-server | 6.17 | 85% | High (0.69) | 18–26 | 25 | accuracy 8.2 [A] B-WS02-012; integration 7.5 [D] S-WS02-096;S-WS13TABT41-003;S-WS13TABT4…; speed 3.8 [A] B-WS03-1728 | deprecated: Card: v1 superseded by CrisperWhisper 2.0 and n… | https://huggingface.co/nyralabs/CrisperWhisper |
| 25 | Parakeet CTC 0.6B (English) (`nvidia/parakeet-ctc-0.6b`) | NVIDIA (NeMo team, jointly wi… | local-desktop, local-server, cloud-hosted-open-weight | 6.16 | 85% | High (0.70) | 13–26 | 26 | speed 10.0 [B] B-WS01C-036;B-WS03-1853; accuracy 5.3 [A] B-WS03-1852; integration 7.8 [C] S-WS02-096;S-WS09-020;S-WS11OPEN2-001;S… | — | https://huggingface.co/nvidia/parakeet-ctc-0.6b |
| 26 | Phi-4-multimodal-instruct (`microsoft/phi-4-multimodal-instruct`) | Microsoft | cloud-hosted-open-weight, local-server, local-desktop | 6.08 | 85% | High (0.68) | 20–27 | 27 | accuracy 8.1 [B] B-WS03-2348;B-WS03-2349;B-WS03-2350;B-W…; integration 7.5 [C] S-WS01C-060;S-WS02-043;S-WS02-095;S-WS0…; speed 5.2 [A] B-WS03-1716;B-WS03-1790 | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 27 | Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 5.54 | 85% | High (0.68) | 25–28 | 23 | accuracy 4.5 [B, AA] B-WS03-467;B-WS03-469;B-WS03-468;B-WS03…; integration 10.0 [C] S-WS01C-020;S-WS02-009;S-WS02-010;S-WS0…; speed 5.1 [A] B-WS03-1740;B-WS03-1842 | — | https://huggingface.co/openai/whisper-large-v3-turbo |
| 28 | Omnilingual ASR LLM 7B v2 (Transformers) (`hf-audio/omniasr-llm-7b-v2`) | Meta AI (HF conversion by Hug… | local-server | 5.23 | 85% | High (0.73) | 27–28 | 30 | accuracy 6.7 [A] B-WS03-1741; integration 8.2 [C] S-WS11OPEN4-035;S-WS13TABT22-005;S-WS13…; speed 3.6 [A] B-WS03-1742;B-WS03-1783 | — | https://huggingface.co/hf-audio/omniasr-ctc-300m-v2 |
| 29 | Voxtral Small (24B, 25.07) (`mistralai/voxtral-small-24b-2507`) | Mistral AI (France) | cloud-api, local-server | 4.82 | 85% | Medium (0.56) | 29–30 | 29 | accuracy 5.6 [C, AA] B-WS03-213;B-WS03-123;B-WS03-122;B-WS03…; integration 8.2 [C] S-WS01B-032;S-WS02-094;S-WS02-096;S-WS0…; speed 3.8 [B] B-WS03-1726;B-WS03-1763;B-WS02-097 | — | https://docs.mistral.ai/llms/models/voxtral-small-25-07/llms.txt |
| 30 | Voxtral Mini 1.0 (3B) - 2507 (`mistralai/voxtral-mini-3b-2507`) | Mistral AI | cloud-hosted-open-weight, local-server, local-desktop | 4.52 | 80% | Medium (0.57) | 29–31 | prov. | accuracy 3.9 [B, AA] B-WS03-249;B-WS03-251;B-WS03-250; integration 8.2 [C] S-WS01C-092;S-WS02-028;S-WS02-094;S-WS0…; robustness 5.9 [C] B-WS07-112 | — | https://huggingface.co/api/models/nvidia/canary-qwen-2.5b?expand[]=cardData&expand[]=inferenceProviderMapping |
| 31 | Canary-Qwen-2.5B (`nvidia/canary-qwen-2.5b`) | NVIDIA | cloud-hosted-open-weight, local-server, local-desktop | 4.32 | 85% | Medium (0.64) | 30–31 | 28 | accuracy 5.1 [B, AA] B-WS03-333;B-WS03-335;B-WS03-334;B-WS03…; integration 7.5 [D] S-WS02-017;S-WS02-096;S-WS02-110;S-WS09…; speed 3.0 [A] B-WS03-1707;B-WS03-1844 | — | https://huggingface.co/api/models/nvidia/canary-qwen-2.5b?expand[]=cardData&expand[]=inferenceProviderMapping |

**Provisional — not ranked** (100): shown for completeness; coverage < 70%, identity leaderboard-only, or a required criterion without evidence.

| Model | Score | Coverage | Reason |
|---|---|---|---|
| Moonshine Base (v1, English) (`moonshine-ai/moonshine-base`) | 8.26 | 65% | coverage 65% < 70% |
| Phonon-2 (Fermion Research) (`fermionresearch/phonon-2`) | 8.05 | 65% | coverage 65% < 70% |
| Whisper base.en (`openai/whisper-base.en`) | 8.00 | 30% | no evidence for required criterion accuracy |
| Whisper large (v1) (`openai/whisper-large`) | 8.00 | 45% | no evidence for required criterion accuracy |
| WhisperX (`m-bain/whisperx`) | 7.85 | 25% | no evidence for required criterion accuracy |
| Whisper small.en (`openai/whisper-small.en`) | 7.83 | 30% | no evidence for required criterion accuracy |
| Canary 1B Flash (`nvidia/canary-1b-flash`) | 7.37 | 65% | coverage 65% < 70% |
| Cohere Transcribe 2 Nano (`coherelabs/cohere-transcribe-2.0-nano`) | 7.33 | 30% | no evidence for required criterion accuracy |
| wav2vec 2.0 Base, fine-tuned on LibriSpeech 960h (`facebook/wav2vec2-base-960h`) | 7.25 | 30% | no evidence for required criterion accuracy |
| Moonshine Tiny (v1, English) (`moonshine-ai/moonshine-tiny`) | 7.22 | 65% | coverage 65% < 70% |
| Whisper medium.en (`openai/whisper-medium.en`) | 7.17 | 30% | no evidence for required criterion accuracy |
| Moondream Parakeet Redux (1.58-bit ternary Parakeet TDT 0.6B v3) (`moondream/parakeet-redux`) | 7.09 | 30% | no evidence for required criterion accuracy |
| Canary 180M Flash (`nvidia/canary-180m-flash`) | 6.92 | 30% | no evidence for required criterion accuracy |
| MOSS-Transcribe-Diarize 0.9B (`openmoss-team/moss-transcribe-diarize`) | 6.92 | 30% | no evidence for required criterion accuracy |
| data2vec Audio Base, fine-tuned on LibriSpeech 960h (`facebook/data2vec-audio-base-960h`) | 6.83 | 30% | no evidence for required criterion accuracy |
| GigaAM-v4 (`ai-sage/gigaam-v4`) | 6.67 | 30% | no evidence for required criterion accuracy |
| Parakeet Realtime EOU 120M v1 (`nvidia/parakeet_realtime_eou_120m-v1`) | 6.67 | 30% | no evidence for required criterion accuracy |
| k2-fsa Streaming Zipformer Chinese-English mixed (pfluo) (`pfluo/k2fsa-zipformer-chinese-english-mixed`) | 6.67 | 30% | no evidence for required criterion accuracy |
| VibeVoice-ASR-BitNet (`microsoft/vibevoice-asr-bitnet`) | 6.62 | 20% | no evidence for required criterion accuracy |
| HuBERT Large, fine-tuned on LibriSpeech 960h (`facebook/hubert-large-ls960-ft`) | 6.58 | 30% | no evidence for required criterion accuracy |
| Distil-Whisper distil-small.en (`distil-whisper/distil-small.en`) | 6.55 | 30% | no evidence for required criterion accuracy |
| NVIDIA NeMo Conformer-CTC Small (en-US) (`nvidia/stt_en_conformer_ctc_small`) | 6.55 | 30% | no evidence for required criterion accuracy |
| VoxNexus-ASR-en-24M-v1 (`voxnexusai/voxnexus-asr-en-24m-v1`) | 6.55 | 30% | no evidence for required criterion accuracy |
| VoxNexus-ASR-zh-28M-v1 (`voxnexusai/voxnexus-asr-zh-28m-v1`) | 6.55 | 30% | no evidence for required criterion accuracy |
| Cohere Transcribe 2 (`coherelabs/cohere-transcribe-2.0`) | 6.50 | 30% | no evidence for required criterion accuracy |
| Whisper tiny (`openai/whisper-tiny`) | 6.34 | 65% | coverage 65% < 70% |
| Paraformer-large zh (FunASR; ModelScope iic/speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-pytorch) (`funasr/paraformer-zh`) | 6.33 | 30% | no evidence for required criterion accuracy |
| SenseVoice Small (`funaudiollm/sensevoicesmall`) | 6.33 | 30% | no evidence for required criterion accuracy |
| Kyutai STT 1B (en/fr) (`kyutai/stt-1b-en_fr`) | 6.25 | 30% | no evidence for required criterion accuracy |
| data2vec Audio Large, fine-tuned on LibriSpeech 960h (`facebook/data2vec-audio-large-960h`) | 6.17 | 30% | no evidence for required criterion accuracy |
| wav2vec 2.0 Large (LibriSpeech pre-training), fine-tuned on LibriSpeech 960h (`facebook/wav2vec2-large-960h`) | 6.17 | 30% | no evidence for required criterion accuracy |
| wav2vec 2.0 Large (LV-60) + Self-Training, fine-tuned on LibriSpeech 960h (`facebook/wav2vec2-large-960h-lv60-self`) | 6.17 | 30% | no evidence for required criterion accuracy |
| wav2vec 2.0 Large Robust (LV-60 + CommonVoice + Switchboard + Fisher pre-training), fine-tuned on LibriSpeech 960h (`facebook/wav2vec2-large-robust-ft-libri-960h`) | 6.17 | 30% | no evidence for required criterion accuracy |
| Kyutai STT 2.6B (en) (`kyutai/stt-2.6b-en`) | 6.08 | 30% | no evidence for required criterion accuracy |
| GLM-ASR-Nano-2512 (`zai-org/glm-asr-nano-2512`) | 6.01 | 65% | coverage 65% < 70% |
| GigaAM Multilingual v2 (`ai-sage/gigaam-multilingual-v2`) | 6.00 | 30% | no evidence for required criterion accuracy |
| OWSM-CTC v4 1B (medium) (`espnet/owsm_ctc_v4_1b`) | 5.95 | 65% | coverage 65% < 70% |
| IBM Granite Speech 4.1 2B (`ibm-granite/granite-speech-4.1-2b`) | 5.90 | 25% | no evidence for required criterion accuracy |
| Paraformer zh-cn vocab8358 (FunASR model zoo 'Paraformer', 68M, TensorFlow1 checkpoint) (`iic/speech_paraformer_asr_nat-zh-cn-16k-common-vocab8358-tensorflow1`) | 5.89 | 30% | no evidence for required criterion accuracy |
| Distil-Whisper distil-large-v2 (`distil-whisper/distil-large-v2`) | 5.88 | 30% | no evidence for required criterion accuracy |
| … 60 more provisional models in `data/scoring/results.md` | | | |

**Evidence coverage by criterion (ranked models with a score):** accuracy 31/31, attribution 31/31, speed 27/31, robustness 10/31, footprint 28/31, integration 31/31.

**Sensitivity.** Rank moves of ≥3 places under the H0 or stress weight sets: `openai/whisper-medium` 1→4 (H0); `openai/whisper-medium` 1→unranked (speed-heavy); `moondream/parakeet-ultra` 4→8 (H0); `moondream/parakeet-ultra` 4→9 (speed-heavy); `nvidia/parakeet-tdt-0.6b-v3` 5→8 (accuracy-heavy); `nvidia/canary-1b-v2` 6→15 (H0); `nvidia/canary-1b-v2` 6→9 (accuracy-heavy); `reson8/rumble-2-flash` 7→18 (H0); `nvidia/parakeet-tdt-0.6b-v2` 8→11 (H0); `nvidia/parakeet-tdt-0.6b-v2` 8→15 (accuracy-heavy); `ibm-granite/granite-4.0-1b-speech` 9→23 (H0); `ibm-granite/granite-4.0-1b-speech` 9→5 (accuracy-heavy); `nvidia/parakeet-ctc-1.1b` 10→17 (H0); `nvidia/parakeet-ctc-1.1b` 10→16 (accuracy-heavy); `nvidia/parakeet-ctc-1.1b` 10→4 (speed-heavy); `musci-research/musci-asr-qwen-1019-hf` 11→22 (H0); `musci-research/musci-asr-qwen-1019-hf` 11→6 (accuracy-heavy); `nvidia/stt_en_fastconformer_ctc_large` 13→18 (accuracy-heavy); `nvidia/stt_en_fastconformer_ctc_large` 13→5 (speed-heavy); `qwen/qwen3-asr-1.7b` 14→19 (H0); `ibm-granite/granite-speech-3.3-2b` 15→27 (H0); `ibm-granite/granite-speech-3.3-2b` 15→11 (accuracy-heavy); `ibm-granite/granite-speech-3.3-8b` 16→28 (H0); `ibm-granite/granite-speech-3.3-8b` 16→10 (accuracy-heavy); `coherelabs/cohere-transcribe-03-2026` 17→26 (H0) … (+25 more). Wide Dirichlet rank ranges (p95−p5 ≥ 5): `moondream/parakeet-ultra` (4–11), `nvidia/parakeet-tdt-0.6b-v3` (4–12), `nvidia/canary-1b-v2` (4–12), `reson8/rumble-2-flash` (4–13), `nvidia/parakeet-tdt-0.6b-v2` (6–16), `ibm-granite/granite-4.0-1b-speech` (4–17), `nvidia/parakeet-ctc-1.1b` (4–18), `musci-research/musci-asr-qwen-1019-hf` (6–16), `qwen/qwen3-asr-0.6b` (8–17), `nvidia/stt_en_fastconformer_ctc_large` (5–22), `qwen/qwen3-asr-1.7b` (9–20), `ibm-granite/granite-speech-3.3-2b` (10–21), `ibm-granite/granite-speech-3.3-8b` (9–23), `coherelabs/cohere-transcribe-03-2026` (14–21), `distil-whisper/distil-large-v3.5` (12–22), `ishiki-labs/ishiki-asr-1.0` (8–25), `openai/whisper-large-v2` (7–26), `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` (7–26), `openai/whisper-large-v3` (17–25), `openai/whisper-base` (11–27).
**No-AA variant** (Artificial Analysis rows removed; required by AA's data terms): rank changes of ≥3 places or loss of rank: `nvidia/parakeet-tdt-0.6b-v2` 8→4; `qwen/qwen3-asr-1.7b` 14→17; `ibm-granite/granite-speech-3.3-2b` 15→18; `ibm-granite/granite-speech-3.3-8b` 16→19; `distil-whisper/distil-large-v3.5` 18→21; `ishiki-labs/ishiki-asr-1.0` 19→22; `openai/whisper-large-v2` 20→5; `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` 21→10; `openai/whisper-large-v3-turbo` 27→23; `mistralai/voxtral-mini-3b-2507` 30→provisional; `nvidia/canary-qwen-2.5b` 31→28.

> Evidence marked AA: Artificial Analysis (artificialanalysis.ai). Internal decision material under AA's data terms — not for redistribution as a table and not for use in product presets without AA's written consent (see `data/scoring/wiring-decisions.md`).

![Local server — rank stability](charts/r-local-server.svg)

**Independent throughput and accuracy for open models (Open ASR Leaderboard paper snapshot, A100, batch 64, Tier A; source S-WS03-011).** Table view of charts `c5` and `c6` (`charts/data/c5-oal-wer-vs-rtfx.csv`, `charts/data/c6-oal-wer-vs-params.csv`), with the model's Board B rank beside it. WER is the short-form English average; RTFx is on the A100. These are the only numbers in this section from a single independent evaluator across several models.

![Open models: accuracy vs throughput](charts/c5-oal-wer-vs-rtfx.svg)

![Open models: accuracy vs model size](charts/c6-oal-wer-vs-params.svg)

| Model (`model_id`) | Avg WER % (Open ASR short-form English average) | RTFx on A100 | Params (B) | Board B rank | Pareto (WER vs RTFx) | Benchmark ids |
|---|---|---|---|---|---|---|
| `coherelabs/cohere-transcribe-03-2026` | 5.42 | 525.0 | 2.0 | 28 | yes | B-WS03-1701;B-WS03-1702 |
| `ibm-granite/granite-4.0-1b-speech` | 5.52 | 280.0 | 2.31 | 22 | dominated | B-WS03-1704;B-WS03-1705 |
| `nvidia/canary-qwen-2.5b` | 5.63 | 418.0 | 2.5 | 40 | dominated | B-WS03-1706;B-WS03-1707 |
| `ibm-granite/granite-speech-3.3-8b` | 5.76 | 145.0 | 8.65 | 27 | dominated | B-WS03-1708;B-WS03-1709 |
| `qwen/qwen3-asr-1.7b` | 5.76 | 148.0 | 1.7 | 21 | dominated | B-WS03-1710;B-WS03-1711 |
| `ibm-granite/granite-speech-3.3-2b` | 6.0 | 271.0 | 3.0 | 26 | dominated | B-WS03-1713;B-WS03-1714 |
| `microsoft/phi-4-multimodal-instruct` | 6.02 | 151.0 | 5.6 | 34 | dominated | B-WS03-1715;B-WS03-1716 |
| `nvidia/parakeet-tdt-0.6b-v2` | 6.05 | 3390.0 | 0.6 | 14 | yes | B-WS03-1717;B-WS03-1718 |
| `nvidia/parakeet-tdt-0.6b-v3` | 6.32 | 3330.0 | 0.6 | 10 | dominated | B-WS03-1720;B-WS03-1721 |
| `nvidia/canary-1b` | 6.5 | 235.0 | 1.0 | prov./- | dominated | B-WS03-1723;B-WS03-1724 |
| `mistralai/voxtral-small-24b-2507` | 6.62 | 54.1 | 24.0 | 38 | dominated | B-WS03-1725;B-WS03-1726 |
| `nyralabs/crisperwhisper` | 6.67 | 84.1 | 1.55 | 30 | dominated | B-WS03-1727;B-WS03-1728 |
| `nvidia/canary-1b-v2` | 7.15 | 749.0 | 0.978 | 18 | dominated | B-WS03-1731;B-WS03-1732 |
| `distil-whisper/distil-large-v3.5` | 7.21 | 202.0 | 0.756 | 25 | dominated | B-WS03-1733;B-WS03-1734 |
| `nvidia/parakeet-ctc-1.1b` | 7.4 | 2730.0 | 1.1 | 11 | dominated | B-WS03-1735;B-WS03-1736 |
| `openai/whisper-large-v3` | 7.44 | 146.0 | 1.55 | 23 | dominated | B-WS03-1737;B-WS03-1738 |
| `openai/whisper-large-v3-turbo` | 7.83 | 200.0 | 0.809 | 31 | dominated | B-WS03-1739;B-WS03-1740 |
| `hf-audio/omniasr-llm-7b-v2` | 8.14 | 66.0 | 7.8 | 37 | dominated | B-WS03-1741;B-WS03-1742 |
| `nvidia/stt_en_fastconformer_ctc_large` | 8.96 | 6400.0 | 0.115 | 12 | yes | B-WS03-1743;B-WS03-1744 |

"Pareto" = no other row in this table has both lower WER and higher RTFx. "dominated" says nothing about meeting suitability: the table has no footprint, licence or diarization dimension.

Caution on scale: the Tier A averages above come from the paper's short-form English average. The Moonshine and Whisper accuracy figures in §2.1 come from other averages (the Feng et al. 7-set average and Picovoice's four read-speech sets), which are not on the same scale. Do not compare numbers across these sources.

- **Open ASR v1.18 relay on one H200 (Tier C, pooled 7 English sets, RTFx):** Granite 5.0 470M 21,435; Parakeet v3 14,320; TheWhisper 1,211; Parakeet Ultra 1,198 (B-WS02-129, -121, -109, -113). These sit in a different group from the A100 snapshot and must not be merged with it.
- **GPU requirements.** Whisper medium needs about 5 GB VRAM in PyTorch. Parakeet Ultra's Photon runtime needs a supported NVIDIA GPU. TheWhisper's optimised engines target NVIDIA GPUs on Linux. Qwen3-ASR-0.6B and Rumble-2-Flash run through Transformers or vLLM. CPU-only server numbers (an EPYC 7V12 runs Parakeet v3 chunked at 1.38× real time and Qwen3-ASR-1.7B slower than real time) are in §08.
- **Server board ordering depends on the weights.** Moonshine Base, Phonon-2, Moonshine Tiny and Whisper tiny are provisional (coverage 65%) because the server weights (speed 20%, robustness 15%) need evidence they lack; their renormalised scores in the generated table (8.26, 8.05, 7.22, 6.34) are not rankings. Whisper medium's lead is narrow (rank range 1–2) and it becomes unranked under the speed-heavy stress set, where Granite 5.0 470M leads.

### 3.5 Offline status, telemetry and network dependencies

All shortlisted models document local inference after a one-time download (catalogue `offline_inference_verified: documented`; NeMo FastConformer-CTC Large is `unknown`). "Documented" means the card or runtime docs describe offline use. This programme tested nothing.

| Pattern | Models affected | Facts (tier C unless stated) | Mitigation named in the sources |
|---|---|---|---|
| Model download only; inference local | Moonshine Base and Tiny, Phonon-2 | Moonshine: download from Hugging Face or the Moonshine CDN; Moonshine Voice states that everything runs on-device with no account or API keys. Phonon-2: weights downloaded once from Hugging Face (cache volume in the Docker examples), inference local | Bundle the model in the app |
| Hugging Face Hub libraries: usage telemetry by default and an HTTP revalidation request even for cached files | Any Python runtime that loads by repo id: Granite, Parakeet, Canary, Qwen3-ASR, Rumble, TheWhisper plain checkpoint, Whisper via Transformers | `S-WS02-096`, `S-WS09-013` | `HF_HUB_DISABLE_TELEMETRY=1`, `HF_HUB_OFFLINE=1`, or load from a local path |
| ONNX Runtime official builds: telemetry on by default (Android and iOS keep platform device IDs) | ONNX Runtime paths (Parakeet v3, Qwen3-ASR INT8, Whisper via sherpa-onnx); applies wherever an official ORT build is linked, including Moonshine's ORT exports | `S-WS02-095` | `ORT_DISABLE_TELEMETRY=1` or a build with `--no_telemetry` |
| vLLM: anonymous usage stats by default | Qwen3-ASR-0.6B, Rumble-2-Flash when served with vLLM | Catalogue network-dependency field | `VLLM_NO_USAGE_STATS=1` or `DO_NOT_TRACK=1` |
| Vendor SDK needs network | TheWhisper engines and SDKs | Android SDK requests `android.permission.INTERNET` "for token validation and engine downloads"; Apple SDK: offline behaviour "depends on the SDK release and license"; some GPU sessions are paid offers | Use the plain CC-BY-4.0 checkpoint, which needs no token |
| Vendor runtime, undocumented telemetry | Moondream Parakeet Ultra | Photon downloads the checkpoint on first use; "Local Photon models do not require a Moondream API key"; the runtime's telemetry is not documented; the vendor page that would state hardware limits could not be re-fetched | Use the Core ML port on Apple devices, or treat Photon as unreviewed |
| Model download on first run | Whisper tiny to medium | Catalogue: "model download on first run"; Python runtimes that load by repo id inherit the Hugging Face Hub behaviour above | Bundle weights and load from a local path |

Runtime-level detail (ONNX Runtime from v1.29.0, vLLM, Cactus, OpenVINO tooling, ML Kit) is in [08 — Mobile, Desktop and Server Compatibility](08-device-compatibility.md) §7.

## 4. Leaderboard G2 — local value (computational efficiency)

G2 weights footprint 30%, speed 20%, accuracy 35% and integration 15%. "Value" here means accuracy per unit of disk, memory and compute. It is **not** a dollar, battery or thermal ranking: the only energy data in the catalogue are joules per 328 s clip for Whisper tiny to medium on a Jetson Orin Nano (not a phone or laptop), and the only CPU cost data are Picovoice core-hours on one desktop CPU. Cloud cost is ranked separately (Leaderboard G1).

### Leaderboard G2 — Best value local (computational efficiency) — generated ranking (`value-local`)

*Generated by `scripts/render_leaderboards.py` from `data/scoring/results.json` and `results-noaa.json` — do not edit numbers by hand.*

Weights R1: footprint 30%, speed 20%, accuracy 35%, integration 15%

| Rank | Model | Developer | Deployment | Score | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Decisive evidence (criterion score [tier] evidence) | Flags | Primary source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Moonshine Base (v1, English) (`moonshine-ai/moonshine-base`) | Moonshine AI (formerly Useful… | local-mobile, local-desktop, local-server, browser | 9.47 | 100% | High (0.69) | 1–1 | 1 | footprint 10.0 [C] S-WS11OPEN3-007;S-WS11OPEN3-009;S-WS11O…; accuracy 8.5 [B] B-WS08-308; speed 10.0 [C] B-WS08-375 | — | https://huggingface.co/moonshine-ai/moonshine-base |
| 2 | Phonon-2 (Fermion Research) (`fermionresearch/phonon-2`) | Fermion Research (re-trained… | local-mobile, local-desktop, local-server | 9.34 | 100% | Medium (0.60) | 2–2 | 2 | footprint 10.0 [C] S-WS11OPEN4-029;S-WS11OPEN4-028;S-WS11O…; accuracy 8.1 [C] B-WS08-064;B-WS08-065;B-WS08-069; speed 10.0 [C] B-WS08-068 | — | https://huggingface.co/FermionResearch/Phonon-2 |
| 3 | Moonshine Tiny (v1, English) (`moonshine-ai/moonshine-tiny`) | Moonshine AI (formerly Useful… | local-mobile, local-desktop, local-server, browser | 8.49 | 80% | Medium (0.57) | 3–5 | 3 | footprint 10.0 [C] S-WS11OPEN3-008;S-WS11OPEN3-009;S-WS11O…; accuracy 6.6 [B] B-WS08-303; integration 10.0 [C] S-WS13TABT22-008;S-WS13TABT22-019;S-WS1… | — | https://huggingface.co/moonshine-ai/moonshine-tiny |
| 4 | Whisper small (`openai/whisper-small`) | OpenAI | local-mobile, local-desktop, browser | 8.35 | 100% | Medium (0.60) | 3–6 | 4 | accuracy 8.8 [C] B-WS03-1884;B-WS03-1885;B-WS03-1886;B-W…; footprint 9.0 [C] S-WS02-006;S-WS02-009;S-WS02-010;S-WS02…; integration 10.0 [C] S-WS02-006;S-WS02-010;S-WS02-095;S-WS08… | — | https://huggingface.co/openai/whisper-small |
| 5 | Granite Speech 5.0 470M TurboCTC (`ibm-granite/granite-speech-5.0-470m-turboctc`) | IBM | local-mobile, local-desktop, local-server | 8.09 | 100% | Medium (0.60) | 3–8 | 5 | accuracy 8.0 [C] B-WS02-127;B-WS02-128; speed 10.0 [C] B-WS02-129; footprint 6.0 [C] S-WS02-032;S-WS02-037;S-WS02-034;S-WS02… | — | https://huggingface.co/CohereLabs/cohere-transcribe-2.0 |
| 6 | Whisper base (`openai/whisper-base`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 8.04 | 100% | Medium (0.60) | 5–8 | 6 | footprint 10.0 [C] S-WS11OPEN1-003;S-WS11OPEN1-004;S-WS11O…; accuracy 6.7 [C] B-WS03-1889;B-WS03-1890;B-WS03-1891;B-W…; integration 10.0 [C] S-WS01A-114;S-WS09-017;S-WS09-018;S-WS0… | — | https://huggingface.co/openai/whisper-base |
| 7 | NVIDIA NeMo FastConformer-CTC Large (en) (`nvidia/stt_en_fastconformer_ctc_large`) | NVIDIA (NeMo team) | local-desktop, local-server | 7.70 | 100% | High (0.73) | 5–9 | 7 | footprint 8.0 [C] S-WS11BASELINE1B-012;S-WS11BASELINE1B-0…; speed 10.0 [A] B-WS03-1744; accuracy 5.5 [B] B-WS03-2566;B-WS03-2567;B-WS03-2568;B-W… | — | https://huggingface.co/nvidia/stt_en_fastconformer_ctc_large |
| 8 | Whisper tiny (`openai/whisper-tiny`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 7.65 | 100% | Medium (0.60) | 6–12 | 8 | footprint 10.0 [C] S-WS11OPEN1-001;S-WS11OPEN1-002;S-WS11O…; accuracy 4.9 [C] B-WS03-1894;B-WS03-1895;B-WS03-1896;B-W…; integration 10.0 [C] S-WS02-010;S-WS02-095;S-WS08-002;S-WS09… | — | https://huggingface.co/openai/whisper-tiny |
| 9 | Moondream Parakeet Ultra (`moondream/parakeet-ultra`) | Moondream | cloud-hosted-open-weight, local-server, local-desktop | 7.34 | 100% | Medium (0.60) | 6–11 | 10 | accuracy 9.0 [C] B-WS08-057;B-WS08-058;B-WS08-062;B-WS02…; speed 8.8 [C] B-WS08-061;B-WS02-113; integration 8.2 [C] S-WS01C-031;S-WS02-103;S-WS09-069;S-WS1… | — | https://huggingface.co/moondream/parakeet-ultra |
| 10 | Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | NVIDIA | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 7.15 | 100% | Medium (0.60) | 9–11 | 11 | accuracy 6.7 [C] B-WS03-4074;B-WS03-4077;B-WS03-4078;B-W…; speed 9.0 [C] B-WS08-054;B-WS03-1721;B-WS03-1840;B-WS…; footprint 5.0 [C] S-WS01C-022;S-WS01C-026;S-WS01C-077;S-W… | — | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |
| 11 | Whisper medium (`openai/whisper-medium`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 7.07 | 100% | Medium (0.60) | 7–13 | 12 | accuracy 9.3 [C] B-WS03-1879;B-WS03-1880;B-WS03-1881;B-W…; footprint 5.0 [C] S-WS11OPEN1-005;S-WS11OPEN1-006;S-WS11O…; integration 10.0 [C] S-WS02-010;S-WS08-002;S-WS09-013;S-WS09… | — | https://huggingface.co/openai/whisper-medium |
| 12 | Rumble-2-Flash (`reson8/rumble-2-flash`) | Reson8 | local-desktop, local-server | 6.93 | 100% | Medium (0.60) | 10–13 | 13 | accuracy 7.8 [C] B-WS02-115;B-WS02-116; speed 8.2 [C] B-WS02-117; integration 9.1 [C] S-WS02-075;S-WS02-094;S-WS02-096;S-WS11… | — | https://huggingface.co/Reson8/Rumble-2-Flash |
| 13 | Parakeet TDT 0.6B v2 (English) (`nvidia/parakeet-tdt-0.6b-v2`) | NVIDIA | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.81 | 100% | High (0.77) | 11–16 | 9 | accuracy 6.0 [B, AA] B-WS03-497;B-WS03-499;B-WS03-498;B-WS03…; speed 9.1 [A] B-WS03-1718; footprint 5.0 [C] S-WS01C-061;S-WS01C-055;S-WS01C-058;S-W… | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 14 | Qwen3-ASR-0.6B (`qwen/qwen3-asr-0.6b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.41 | 100% | Medium (0.60) | 14–18 | 14 | accuracy 7.6 [C] B-WS02-123;B-WS02-124; integration 10.0 [C] S-WS02-094;S-WS02-096;S-WS08-010;S-WS08…; footprint 4.0 [C] S-WS01C-029;S-WS01C-028;S-WS02-025;S-WS… | — | https://huggingface.co/Qwen/Qwen3-ASR-0.6B |
| 15 | Musci-ASR-qwen-1019 (Transformers-native -hf conversion) (`musci-research/musci-asr-qwen-1019-hf`) | Musci-research (Hugging Face… | local-server, local-desktop | 6.31 | 100% | Medium (0.56) | 13–17 | 15 | accuracy 9.4 [C] B-WS02-172;B-WS02-173; integration 9.1 [D] S-WS02-096;S-WS11BASELINE1A-017;S-WS11O…; speed 5.2 [C] B-WS02-174 | unknown | https://huggingface.co/Musci-research/Musci-ASR-qwen-1019-hf |
| 16 | Canary 1B v2 (`nvidia/canary-1b-v2`) | NVIDIA | local-desktop, local-server | 6.16 | 100% | High (0.73) | 14–22 | 17 | accuracy 7.0 [B] B-WS03-2476;B-WS03-2477;B-WS03-2478;B-W…; speed 8.0 [A] B-WS03-1732;B-WS03-1797; integration 10.0 [D] S-WS02-016;S-WS02-024;S-WS02-095;S-WS02… | — | https://huggingface.co/nvidia/canary-1b-v2 |
| 17 | Canary 1B Flash (`nvidia/canary-1b-flash`) | NVIDIA (NeMo) | local-desktop, local-server | 6.11 | 80% | Medium (0.53) | 15–19 | 18 | accuracy 8.0 [B] B-WS03-2466;B-WS03-2467;B-WS03-2468;B-W…; integration 10.0 [D] S-WS02-024;S-WS02-096;S-WS02-110;S-WS09…; footprint 2.0 [C] S-WS11OPEN2-003;S-WS11OPEN2-004;S-WS11O… | — | https://huggingface.co/nvidia/canary-1b-flash |
| 18 | Granite 4.0 1B Speech (`ibm-granite/granite-4.0-1b-speech`) | IBM | local-desktop, local-server | 6.09 | 100% | High (0.82) | 14–21 | 19 | accuracy 9.9 [A] B-WS03-1704; integration 8.2 [C] S-WS02-094;S-WS02-096;S-WS11OPEN5B-003;…; speed 5.5 [A] B-WS03-1705 | — | https://huggingface.co/ibm-granite/granite-4.0-1b-speech |
| 19 | Qwen3-ASR-1.7B (`qwen/qwen3-asr-1.7b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-desktop | 5.89 | 100% | High (0.65) | 18–22 | 21 | accuracy 8.5 [C] B-WS03-2125;B-WS03-2126;B-WS03-2127;B-W…; integration 10.0 [C] S-WS02-094;S-WS02-096;S-WS08-010;S-WS08…; speed 5.5 [B] B-WS03-1711;B-WS03-1825;B-WS02-089 | — | https://huggingface.co/Qwen/Qwen3-ASR-1.7B |
| 20 | Whisper large-v3 (`openai/whisper-large-v3`) | OpenAI | cloud-hosted-open-weight, local-desktop, local-server | 5.86 | 100% | High (0.65) | 16–25 | 16 | accuracy 6.2 [C, AA] B-WS03-287;B-WS03-358;B-WS03-490;B-WS03…; integration 10.0 [C] S-WS01C-019;S-WS02-009;S-WS02-010;S-WS0…; footprint 4.0 [C] S-WS01C-019;S-WS01C-026;S-WS01C-077;S-W… | — | https://huggingface.co/openai/whisper-large-v3 |
| 21 | Granite Speech 3.3 2B (`ibm-granite/granite-speech-3.3-2b`) | IBM (IBM Research / ibm-grani… | local-desktop, local-server | 5.78 | 100% | High (0.82) | 19–24 | 23 | accuracy 9.1 [A] B-WS03-1713; integration 8.0 [C] S-WS02-094;S-WS02-096;S-WS11OPEN5B-003;…; speed 5.4 [A] B-WS03-1714 | — | https://huggingface.co/ibm-granite/granite-speech-3.3-2b |
| 22 | Granite Speech 3.3 8B (`ibm-granite/granite-speech-3.3-8b`) | IBM (IBM Research / ibm-grani… | cloud-hosted-open-weight, local-server | 5.73 | 100% | High (0.82) | 19–26 | 24 | accuracy 9.5 [A] B-WS03-1708; integration 8.0 [C] S-WS02-094;S-WS02-096;S-WS11OPEN5B-003;…; speed 4.5 [A] B-WS03-1709 | — | https://huggingface.co/ibm-granite/granite-speech-3.3-8b |
| 23 | Ishiki ASR 1.0 (`ishiki-labs/ishiki-asr-1.0`) | Ishiki Labs Inc. | local-server | 5.64 | 100% | Medium (0.60) | 18–29 | 26 | accuracy 10.0 [C] B-WS02-079;B-WS02-080; integration 7.3 [C] S-WS02-096;S-WS09-020;S-WS13TABT41-001;…; speed 3.7 [C] B-WS02-081 | — | https://huggingface.co/ishiki-labs/ishiki-asr-1.0 |
| 24 | Parakeet CTC 0.6B (English) (`nvidia/parakeet-ctc-0.6b`) | NVIDIA (NeMo team, jointly wi… | local-desktop, local-server, cloud-hosted-open-weight | 5.64 | 100% | High (0.79) | 16–30 | 27 | speed 10.0 [B] B-WS01C-036;B-WS03-1853; accuracy 5.3 [A] B-WS03-1852; integration 7.8 [C] S-WS02-096;S-WS09-020;S-WS11OPEN2-001;S… | — | https://huggingface.co/nvidia/parakeet-ctc-0.6b |
| 25 | Cohere Transcribe (03-2026) (`coherelabs/cohere-transcribe-03-2026`) | Cohere Labs | cloud-hosted-open-weight, local-desktop, local-server | 5.60 | 100% | High (0.65) | 22–26 | 22 | accuracy 7.6 [C, AA] B-WS03-379;B-WS03-381;B-WS03-380;B-WS03…; speed 7.0 [B] B-WS03-1702;B-WS03-1838;B-WS03-1770;B-W…; integration 8.3 [C] S-WS01C-111;S-WS02-084;S-WS02-094;S-WS0… | — | https://huggingface.co/CohereLabs/cohere-transcribe-03-2026 |
| 26 | CrisperWhisper (v1) (`nyralabs/crisperwhisper`) | Nyra Health | local-desktop, local-server | 5.35 | 100% | High (0.78) | 24–31 | 28 | accuracy 8.2 [A] B-WS02-012; integration 7.5 [D] S-WS02-096;S-WS13TABT41-003;S-WS13TABT4…; speed 3.8 [A] B-WS03-1728 | deprecated: Card: v1 superseded by CrisperWhisper 2.0 and n… | https://huggingface.co/nyralabs/CrisperWhisper |
| 27 | Distil-Whisper distil-large-v3.5 (`distil-whisper/distil-large-v3.5`) | Hugging Face (distil-whisper) | local-desktop, local-server | 5.34 | 100% | High (0.77) | 25–29 | 29 | accuracy 6.7 [B] B-WS03-2179;B-WS03-2180;B-WS03-2181;B-W…; integration 9.1 [C] S-WS02-007;S-WS02-010;S-WS02-096;S-WS09…; speed 5.1 [A] B-WS03-1734;B-WS03-1848 | — | https://huggingface.co/distil-whisper/distil-large-v3.5 |
| 28 | OWSM-CTC v4 1B (medium) (`espnet/owsm_ctc_v4_1b`) | ESPnet / CMU WAVLab | local-server, local-desktop | 5.34 | 80% | Medium (0.53) | 25–30 | 30 | accuracy 6.6 [B] B-WS03-2199;B-WS03-2200;B-WS03-2201;B-W…; integration 9.2 [D] S-WS02-096;S-WS09-120;S-WS11OPEN3-006;S…; footprint 2.0 [C] S-WS11OPEN3-002;S-WS11OPEN3-003;S-WS11O… | research | https://huggingface.co/espnet/owsm_ctc_v4_1B |
| 29 | Phi-4-multimodal-instruct (`microsoft/phi-4-multimodal-instruct`) | Microsoft | cloud-hosted-open-weight, local-server, local-desktop | 5.32 | 100% | High (0.77) | 25–30 | 31 | accuracy 8.1 [B] B-WS03-2348;B-WS03-2349;B-WS03-2350;B-W…; integration 7.5 [C] S-WS01C-060;S-WS02-043;S-WS02-095;S-WS0…; speed 5.2 [A] B-WS03-1716;B-WS03-1790 | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 30 | Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 5.31 | 100% | High (0.77) | 20–31 | 20 | accuracy 4.5 [B, AA] B-WS03-467;B-WS03-469;B-WS03-468;B-WS03…; integration 10.0 [C] S-WS01C-020;S-WS02-009;S-WS02-010;S-WS0…; footprint 4.0 [C] S-WS01C-020;S-WS01C-026;S-WS01C-077;S-W… | — | https://huggingface.co/openai/whisper-large-v3-turbo |
| 31 | GLM-ASR-Nano-2512 (`zai-org/glm-asr-nano-2512`) | Z.ai (Zhipu) | local-desktop, local-server | 5.07 | 80% | Medium (0.57) | 28–32 | 32 | accuracy 7.2 [B] B-WS03-2693;B-WS03-2694;B-WS03-2695;B-W…; integration 8.2 [C] S-WS02-096;S-WS09-075;S-WS13TABT37-004;…; footprint 1.0 [C] S-WS02-055;S-WS02-052;S-WS02-109;S-WS02… | — | https://huggingface.co/zai-org/GLM-ASR-Nano-2512 |
| 32 | OWSM-CTC v3.1 1B (medium) (`espnet/owsm_ctc_v3.1_1b`) | ESPnet / CMU WAVLab | local-server, local-desktop | 4.81 | 80% | Medium (0.57) | 31–33 | 33 | accuracy 6.1 [B] B-WS03-2189;B-WS03-2190;B-WS03-2191;B-W…; integration 7.5 [C] S-WS02-096;S-WS11OPEN3-001;S-WS11OPEN3-…; footprint 2.0 [C] S-WS11OPEN3-001;S-WS11OPEN3-003;S-WS11O… | research | https://huggingface.co/espnet/owsm_ctc_v3.1_1B |
| 33 | NVIDIA Nemotron 3.5 Transcribe 30B-A4B (`nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b`) | NVIDIA | cloud-hosted-open-weight, local-server, local-desktop | 4.79 | 100% | Medium (0.60) | 31–34 | 25 | accuracy 6.0 [C, AA] B-WS03-199;B-WS03-201;B-WS03-200;B-WS02…; integration 10.0 [C] S-WS01C-027;S-WS02-094;S-WS02-096;S-WS0…; speed 4.5 [C] B-WS02-085 | — | https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B |
| 34 | Omnilingual ASR LLM 7B v2 (Transformers) (`hf-audio/omniasr-llm-7b-v2`) | Meta AI (HF conversion by Hug… | local-server | 4.59 | 100% | High (0.82) | 33–34 | 36 | accuracy 6.7 [A] B-WS03-1741; integration 8.2 [C] S-WS11OPEN4-035;S-WS13TABT22-005;S-WS13…; speed 3.6 [A] B-WS03-1742;B-WS03-1783 | — | https://huggingface.co/hf-audio/omniasr-ctc-300m-v2 |
| 35 | Voxtral Small (24B, 25.07) (`mistralai/voxtral-small-24b-2507`) | Mistral AI (France) | cloud-api, local-server | 4.24 | 100% | High (0.65) | 35–35 | 35 | accuracy 5.6 [C, AA] B-WS03-213;B-WS03-123;B-WS03-122;B-WS03…; integration 8.2 [C] S-WS01B-032;S-WS02-094;S-WS02-096;S-WS0…; speed 3.8 [B] B-WS03-1726;B-WS03-1763;B-WS02-097 | — | https://docs.mistral.ai/llms/models/voxtral-small-25-07/llms.txt |
| 36 | Canary-Qwen-2.5B (`nvidia/canary-qwen-2.5b`) | NVIDIA | cloud-hosted-open-weight, local-server, local-desktop | 3.82 | 100% | High (0.73) | 36–37 | 34 | accuracy 5.1 [B, AA] B-WS03-333;B-WS03-335;B-WS03-334;B-WS03…; integration 7.5 [D] S-WS02-017;S-WS02-096;S-WS02-110;S-WS09…; speed 3.0 [A] B-WS03-1707;B-WS03-1844 | — | https://huggingface.co/api/models/nvidia/canary-qwen-2.5b?expand[]=cardData&expand[]=inferenceProviderMapping |
| 37 | Voxtral Mini 1.0 (3B) - 2507 (`mistralai/voxtral-mini-3b-2507`) | Mistral AI | cloud-hosted-open-weight, local-server, local-desktop | 3.61 | 80% | Medium (0.57) | 36–37 | prov. | accuracy 3.9 [B, AA] B-WS03-249;B-WS03-251;B-WS03-250; integration 8.2 [C] S-WS01C-092;S-WS02-028;S-WS02-094;S-WS0…; footprint 1.0 [C] S-WS01C-087;S-WS01C-077;S-WS01C-092;S-W… | — | https://huggingface.co/api/models/nvidia/canary-qwen-2.5b?expand[]=cardData&expand[]=inferenceProviderMapping |

**Provisional — not ranked** (107): shown for completeness; coverage < 70%, identity leaderboard-only, or a required criterion without evidence.

| Model | Score | Coverage | Reason |
|---|---|---|---|
| Whistle (`cactus-compute/whistle`) | 10.00 | 45% | no evidence for required criterion accuracy |
| NVIDIA NeMo Conformer-CTC Small (en-US) (`nvidia/stt_en_conformer_ctc_small`) | 9.70 | 45% | no evidence for required criterion accuracy |
| VoxNexus-ASR-en-24M-v1 (`voxnexusai/voxnexus-asr-en-24m-v1`) | 9.70 | 45% | no evidence for required criterion accuracy |
| VoxNexus-ASR-zh-28M-v1 (`voxnexusai/voxnexus-asr-zh-28m-v1`) | 9.70 | 45% | no evidence for required criterion accuracy |
| Whisper base.en (`openai/whisper-base.en`) | 9.46 | 65% | no evidence for required criterion accuracy |
| Moondream Parakeet Redux (1.58-bit ternary Parakeet TDT 0.6B v3) (`moondream/parakeet-redux`) | 9.39 | 45% | no evidence for required criterion accuracy |
| Whisper small.en (`openai/whisper-small.en`) | 9.33 | 45% | no evidence for required criterion accuracy |
| Vosk small en-us 0.15 (`alphacephei/vosk-model-small-en-us-0.15`) | 9.29 | 65% | no evidence for required criterion accuracy |
| Kroko ASR community models (`banafo/kroko-asr`) | 9.26 | 45% | no evidence for required criterion accuracy |
| Paraformer zh-cn vocab8358 (FunASR model zoo 'Paraformer', 68M, TensorFlow1 checkpoint) (`iic/speech_paraformer_asr_nat-zh-cn-16k-common-vocab8358-tensorflow1`) | 9.26 | 45% | no evidence for required criterion accuracy |
| IBM Granite Speech 4.1 2B (`ibm-granite/granite-speech-4.1-2b`) | 9.17 | 15% | no evidence for required criterion footprint, accuracy |
| WhisperX (`m-bain/whisperx`) | 9.09 | 15% | no evidence for required criterion footprint, accuracy |
| Moonshine Streaming Tiny (`moonshine-ai/moonshine-streaming-tiny`) | 8.90 | 65% | no evidence for required criterion accuracy |
| GigaAM-v4 (`ai-sage/gigaam-v4`) | 8.67 | 45% | no evidence for required criterion accuracy |
| Parakeet Realtime EOU 120M v1 (`nvidia/parakeet_realtime_eou_120m-v1`) | 8.67 | 45% | no evidence for required criterion accuracy |
| k2-fsa Streaming Zipformer Chinese-English mixed (pfluo) (`pfluo/k2fsa-zipformer-chinese-english-mixed`) | 8.67 | 45% | no evidence for required criterion accuracy |
| wav2vec 2.0 Base, fine-tuned on LibriSpeech 960h (`facebook/wav2vec2-base-960h`) | 8.39 | 45% | no evidence for required criterion accuracy |
| TheWhisper Large V3 Turbo (`thestageai/thewhisper-large-v3-turbo`) | 8.38 | 70% | no evidence for required criterion footprint |
| Distil-Whisper distil-small.en (`distil-whisper/distil-small.en`) | 8.36 | 45% | no evidence for required criterion accuracy |
| NVIDIA NeMo Conformer-CTC Large (en-US) (`nvidia/stt_en_conformer_ctc_large`) | 8.36 | 45% | no evidence for required criterion accuracy |
| Niagara 9M batch.en (`abr-ai/niagara-9m-batch.en`) | 8.33 | 45% | no evidence for required criterion accuracy |
| data2vec Audio Base, fine-tuned on LibriSpeech 960h (`facebook/data2vec-audio-base-960h`) | 8.11 | 45% | no evidence for required criterion accuracy |
| Parakeet TDT-CTC 110M PnC (English) (`nvidia/parakeet-tdt_ctc-110m`) | 8.06 | 45% | no evidence for required criterion accuracy |
| DiCoW v3.3 large (Diarization-Conditioned Whisper) (`but-fit/dicow_v3_3_large`) | 8.00 | 15% | no evidence for required criterion footprint, accuracy |
| Parakeet CTC 1.1B (English; HF checkpoint) (`nvidia/parakeet-ctc-1.1b`) | 7.84 | 70% | no evidence for required criterion footprint |
| Apple SpeechAnalyzer + SpeechTranscriber (`apple/speechtranscriber`) | 7.78 | 15% | no evidence for required criterion footprint, accuracy |
| NVIDIA NeMo FastConformer-Transducer Large (en) (`nvidia/stt_en_fastconformer_transducer_large`) | 7.67 | 45% | no evidence for required criterion accuracy |
| Cohere Transcribe 2 Nano (`coherelabs/cohere-transcribe-2.0-nano`) | 7.33 | 45% | no evidence for required criterion accuracy |
| Paraformer-large zh (FunASR; ModelScope iic/speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-pytorch) (`funasr/paraformer-zh`) | 7.33 | 45% | no evidence for required criterion accuracy |
| SenseVoice Small (`funaudiollm/sensevoicesmall`) | 7.33 | 45% | no evidence for required criterion accuracy |
| Apple DictationTranscriber / on-device SFSpeechRecognizer (`apple/dictationtranscriber`) | 7.14 | 15% | no evidence for required criterion footprint, accuracy |
| Canary 180M Flash (`nvidia/canary-180m-flash`) | 7.06 | 45% | no evidence for required criterion accuracy |
| Niagara 19M batch.en (`abr-ai/niagara-19m-batch.en`) | 7.00 | 45% | no evidence for required criterion accuracy |
| Niagara 38M batch.en (`abr-ai/niagara-38m-batch.en`) | 7.00 | 45% | no evidence for required criterion accuracy |
| ReazonSpeech k2 v2 (`reazon-research/reazonspeech-k2-v2`) | 6.78 | 45% | no evidence for required criterion accuracy |
| Moonshine Streaming Small (`moonshine-ai/moonshine-streaming-small`) | 6.72 | 65% | no evidence for required criterion accuracy |
| Whisper medium.en (`openai/whisper-medium.en`) | 6.67 | 45% | no evidence for required criterion accuracy |
| Audio8-ASR 0.1B (`edge0/audio8-asr-0.1b`) | 6.22 | 45% | no evidence for required criterion accuracy |
| Vosk en-us 0.22 (large) (`alphacephei/vosk-model-en-us`) | 6.05 | 65% | no evidence for required criterion accuracy |
| GigaAM Multilingual v2 (`ai-sage/gigaam-multilingual-v2`) | 6.00 | 45% | no evidence for required criterion accuracy |
| … 67 more provisional models in `data/scoring/results.md` | | | |

**Evidence coverage by criterion (ranked models with a score):** footprint 37/37, speed 31/37, accuracy 37/37, integration 37/37.

**Sensitivity.** Rank moves of ≥3 places under the H0 or stress weight sets: `ibm-granite/granite-4.0-1b-speech` 18→15 (accuracy-heavy); `openai/whisper-large-v3` 20→23 (accuracy-heavy); `nvidia/parakeet-ctc-0.6b` 24→27 (accuracy-heavy); `microsoft/phi-4-multimodal-instruct` 29→26 (accuracy-heavy). Wide Dirichlet rank ranges (p95−p5 ≥ 5): `ibm-granite/granite-speech-5.0-470m-turboctc` (3–8), `openai/whisper-tiny` (6–12), `moondream/parakeet-ultra` (6–11), `openai/whisper-medium` (7–13), `nvidia/parakeet-tdt-0.6b-v2` (11–16), `nvidia/canary-1b-v2` (14–22), `ibm-granite/granite-4.0-1b-speech` (14–21), `openai/whisper-large-v3` (16–25), `ibm-granite/granite-speech-3.3-2b` (19–24), `ibm-granite/granite-speech-3.3-8b` (19–26), `ishiki-labs/ishiki-asr-1.0` (18–29), `nvidia/parakeet-ctc-0.6b` (16–30), `nyralabs/crisperwhisper` (24–31), `espnet/owsm_ctc_v4_1b` (25–30), `microsoft/phi-4-multimodal-instruct` (25–30), `openai/whisper-large-v3-turbo` (20–31).
**No-AA variant** (Artificial Analysis rows removed; required by AA's data terms): rank changes of ≥3 places or loss of rank: `nvidia/parakeet-tdt-0.6b-v2` 13→9; `openai/whisper-large-v3` 20→16; `ishiki-labs/ishiki-asr-1.0` 23→26; `nvidia/parakeet-ctc-0.6b` 24→27; `coherelabs/cohere-transcribe-03-2026` 25→22; `openai/whisper-large-v3-turbo` 30→20; `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` 33→25; `mistralai/voxtral-mini-3b-2507` 37→provisional.

> Evidence marked AA: Artificial Analysis (artificialanalysis.ai). Internal decision material under AA's data terms — not for redistribution as a table and not for use in product presets without AA's written consent (see `data/scoring/wiring-decisions.md`).

![Leaderboard G2 — rank stability](charts/r-value-local.svg)

- **The top five repeat Board B's leaders**: Moonshine Base, Phonon-2, Moonshine Tiny, Whisper small, Granite 5.0 470M (Granite is 4th on Board B). The footprint weight (30%) rewards 100–500 MB models.
- **Movers against Board B**: NeMo FastConformer-CTC Large reaches 7th (Board B: 12th) on a 463 MB footprint and RTFx 6,400 on the A100 (A), despite a mean WER of 8.96% and lowercase output without punctuation. Whisper base reaches 6th (Board B: 13th). Whisper medium falls to 11th (Board B: 7th), where footprint carries 30% and its 1.5 GB download scores 5.0.
- **Missing footprint evidence removes models from G2.** TheWhisper (no recorded checkpoint size) and Parakeet CTC 1.1B (no size recorded) are provisional on G2. Both rank in the top 11 on Board B.
- **G2 confidence label.** Moonshine Base scores 100% coverage on G2 and is the only top-three model rated "High" confidence; its accuracy is a single Tier B group and its speed a single utterance, so the "High" label should be read with §6, item 2.
- **Sensitivity and no-AA.** Ranks 1 and 2 never move (rank ranges 1–1 and 2–2). Under the accuracy-heavy stress set Whisper small and Moonshine Tiny swap 3rd and 4th, Parakeet Ultra rises 9→7, Whisper medium 11→9 and Whisper tiny falls 8→10. Ranks 1–8 are identical without AA rows; Parakeet v2 enters at 9 (13→9), Ultra moves to 10, Parakeet v3 to 11 and Whisper medium to 12.

## 5. Licence class and commercial-use caveats

**Class rule (decision W16, `data/reconcile/openness-normalisation.md`).** *Open-source* only when weights **and** code carry OSI-approved licences with no field-of-use or other added conditions; otherwise *open-weight*. CC-BY-4.0 is not OSI-approved, so CC-BY-4.0 weights are open-weight even with Apache-2.0 code. The training data of every model here is unreleased, which the rule does not consider. Everything below reflects published licence texts read by the programme; it is **not legal advice** and each deployment needs counsel review.

| Model | Weights licence | Code licence | Class | Catalogue commercial use | Caveats |
|---|---|---|---|---|---|
| Moonshine Base, Moonshine Tiny | MIT | MIT (moonshine-ai/moonshine) | Open-source | yes | Keep the licence notice. Vendored third-party code (Eigen, ONNX Runtime, kissfft) keeps its own licences. Only English Tiny and Base and the streaming models are MIT; the legacy non-English, non-streaming models use the Moonshine Community License. Optional diarization models in the package (pyannote community-1, CC-BY-4.0, gated) are separate |
| Phonon-2 | CC-BY-4.0 | Apache-2.0 | Open-weight | yes | CC-BY-4.0 attribution and change notice. The card states that the training audio includes CHiME-6 (CC-BY-SA-4.0); share-alike implications are an **open item** (WS07 C13, CHiME-6 licence conflict) |
| TheWhisper Large V3 Turbo | CC-BY-4.0 (plain checkpoint) | MIT | Open-weight | **restricted** | Optimised engines and the Android and Apple SDKs fall under TheStage product terms with a token (terms not verified). CC-BY-4.0 attribution |
| Granite Speech 5.0 470M TurboCTC | Apache-2.0 | Apache-2.0 (Transformers) | Open-source | yes | A separate `-turboctc-nc` repository is CC-BY-NC-SA-4.0: a different record, do not confuse. Weights changed on 2026-10-21; pin the revision |
| Whisper tiny, small, medium (and base) | MIT per OpenAI README; Hub tag Apache-2.0 | MIT | Open-source | yes | Both licences are permissive; the label difference is a preserved contradiction (WS09 C-01). Keep the licence notice |
| Moondream Parakeet Ultra | CC-BY-4.0 | Photon runtime: none declared; proprietary kernel dependency | Open-weight | yes (checkpoint only); integration checklist scores commercial-licence clarity **no** | The vendor page says free to run on own hardware (not re-fetched). Using the weights through another runtime (the FluidAudio Core ML port) avoids Photon, but that port's own licence terms were not separately verified |
| Parakeet TDT 0.6B v3 (also v2, CTC 1.1B, Canary 1B v2, FastConformer-CTC Large) | CC-BY-4.0 | Apache-2.0 (NeMo) | Open-weight | yes | Credit NVIDIA, link the licence, indicate changes. `.nemo` archives are tar-with-pickle; prefer safetensors. NVIDIA licence labels differ by artefact and over time (hosted NIM endpoints use the NVIDIA AI Foundation Models Community License; other NVIDIA speech models use the NVIDIA Open Model License or OpenMDW-1.1): an **open item** (NVIDIA licence drift) to re-check at integration |
| Qwen3-ASR-0.6B | Apache-2.0 | Apache-2.0 | Open-source | yes | The Alibaba *cloud* API route of the Qwen3-ASR family is scheduled to go offline on 2027-03-01 (purchases stop 2026-12-30). Local weights are unaffected, but a cloud fallback would not exist |
| Rumble-2-Flash | Apache-2.0 | Apache-2.0 | Open-source | yes | Qwen3-ASR-0.6B fine-tune; the price conflict between AA and the vendor concerns the hosted API, not these weights |
| Granite 4.0 1B Speech | Apache-2.0 | Apache-2.0 | Open-source | yes | Superseded by the Granite 5.0 family |

**Other flags among the 40 ranked models.** CrisperWhisper v1 (rank 30) is superseded by v2 and flagged deprecated. OWSM-CTC v3.1 and v4 (ranks 36 and 33) are research releases. Musci-ASR-qwen-1019 (rank 20) carries an "unknown" flag.

## 6. Results that need a coordinator check

These are reported neutrally and not changed in the text. The ranks, scores and charts are as generated.

| # | Item | Where | Why it matters |
|---|---|---|---|
| 1 | The "Primary source" column does not always point to the ranked model: Granite Speech 5.0 470M points to the Cohere Transcribe 2.0 card (the page that relays the Open ASR table); Parakeet TDT v2 and Phi-4-multimodal point to a Mistral Voxtral API URL; Omnilingual ASR LLM 7B v2 points to the CTC-300M card; Voxtral Mini 3B and Canary-Qwen-2.5B point to a Hub API URL; Whisper large-v2 points to an API URL | All five generated boards | A reader following the link reaches a different model. This section uses catalogue `weights_url` instead |
| 2 | Rank 1 rests on single groups: Moonshine Base accuracy is one simulated-quantisation group (weight 0.7); its speed is one group (CAMON 40 Pro, one utterance) where it is the group best, so 10.00 is by construction, and the speed row is labelled "Moonshine Base-EN v2" while the catalogue record is the 2024 v1 checkpoint (WS08-ID-10: "may belong to a different catalogue record"). Phonon-2 speed is one group where it is the best (480, Apple M5 Pro) | `results.json`, Board B and mobile board | Rank stability (1–1) reflects the weights, not evidence depth. The confidence label is "Medium" for Board B and "High" on G2 |
| 3 | Phone speed scores for Phonon-2 and Parakeet v3 come from an Apple M5 Pro run, not a phone | Mobile board | The mobile ordering for these two is an extrapolation from a laptop |
| 4 | Mobile board membership follows the `deployment` tag, not `local.devices`: Qwen3-ASR-0.6B (rank 10, device tag "gpu-workstation" only) and Parakeet TDT v2 (rank 11, device tag "server") have no phone device tag; Parakeet Ultra's desktop eligibility rests on a separate Core ML port while its device tag lists only a GPU workstation | Mobile and desktop boards | Phone and desktop suitability for these models is less certain than their rank implies |
| 5 | Accuracy sub-scores are ratios to the best model in each comparison group, and different models appear in different groups (1 group for Moonshine Base, 7 for Whisper small, 24 for Parakeet v3), with group bests that can be cloud engines. Whisper small (8.8) outscores Parakeet v3 (6.7) although the Tier A snapshot has Parakeet v3 at 6.32% WER against 7.44% for Whisper large-v3 (Whisper small is not in that snapshot) | Board B accuracy | Accuracy sub-scores are not comparable across models; use the Open ASR table in §3.4 for like-for-like accuracy |
| 6 | Charts `c9` and `c10` plot Whisper.cpp *streaming* rows for Whisper tiny and base (WER 22.4 and 19.8%; 76.7 and 166.8 core-hours) beside *batch* rows for Whisper small and medium, all under the same model ids. The batch rows for tiny and base (15.8 and 32.3 core-hours) are different configurations | `charts/c9-picovoice-wer-vs-compute.svg`, `c10-picovoice-wer-vs-disk.svg` | The charts make Whisper tiny and base look worse than their batch figures. This section does not embed them |
| 7 | 70 of 105 provisional models on Board B have WER or CER rows but no scored accuracy | Board B and G2 | The ranked list under-represents models such as Moonshine Streaming Small and Medium, Whisper base.en and Moondream Parakeet Redux |
| 8 | `01-research-plan.md` §8.2 prints one "Local R1" weight column (footprint 20, integration 15). Board B uses footprint 15 and integration 20; mobile and server boards use their own sets | Plan §8.2 versus `boards.json` | Documentation drift only; the generated tables print the weights actually used |
| 9 | Whisper large-v2 is labelled "OpenAI API whisper-1" on Board B (rank 19; no-AA rank 7) with 70% coverage and no footprint evidence. The API model `whisper-1` is scheduled to shut down on 2027-02-26; the open weights are unaffected | Board B | The row mixes a retiring API name with local weights |
| 10 | Moondream Parakeet Ultra: catalogue `commercial_use` is "yes" (checkpoint only) while the integration checklist scores commercial-licence clarity "no" (runtime) | Catalogue versus tables | The two fields answer different questions; read both |
| 11 | Whisper small is scored with segment timestamps only (attribution 2.0), while Whisper tiny, base and medium, which share the architecture, are scored with word timestamps (4.0) | Board B, mobile, desktop | Looks like a record inconsistency, not a model difference. At 10% weight it is worth about 0.2 composite points on Board B, close to the 0.21 gap between ranks 4 and 6 |

## Limitations and open questions

- **No test of any kind was run by this programme.** Offline operation, telemetry, device speed and licence terms are published or audited statements.
- **Unread successors.** Phonon-2.5 and Phonon-Nano (Fermion Research) and the Granite 5.0 2B and 4.1 2B models were not scored; if they replace their predecessors, Board B's top five will change.
- **Open evidence items that touch this section:** CHiME-6 licence conflict (WS07 C13) for Phonon-2's training audio; NVIDIA licence labels that differ by artefact and over time; default telemetry in Hugging Face Hub libraries, ONNX Runtime and vLLM; the Alibaba Qwen3-ASR cloud retirement dates (2027-03-01, purchases stop 2026-12-30) and the OpenAI `whisper-1` shutdown (2027-02-26), which affect cloud fallbacks only. Items not relevant to local ASR (Sortformer licence conflict, FlexML or `.rai` licences, WS05 NUM-09, WS06 COM-F12 and F16, pyannote 4.x telemetry, Mistral Voxtral 3 preview data terms, the Reson8 hosted price conflict) are handled in the diarization, cloud and verification sections.
- **Open questions for the next pass:** (1) real-device runs of Moonshine Base, Phonon-2, Granite 5.0 470M and Whisper small on a low-end Android, a mid-range Android and an iPhone, with battery and thermal logging; (2) an independent re-run of Moonshine Base and Phonon-2 on the Open ASR sets in float and int8; (3) a comparison group that puts the provisional streaming Moonshine models, Whisper `.en` models and Parakeet Redux on the same footing as the ranked models; (4) footprint figures for TheWhisper's plain checkpoint and Parakeet CTC 1.1B; (5) a licence read of the Photon runtime and the FluidAudio ports.
- **Not re-verified:** vendor sites blocked during verification and the Moondream Photon page could not be re-fetched (hardware limits and "free for local use" are recorded from earlier reads).

## Sources used

- **Scoring and data (internal):** `data/scoring/results.json`, `results-noaa.json`, `boards.json`, `groups/local.json`, `wiring-decisions.md` (W14, W16, AA data terms), `tables/licence-openness.d/`, `tables/integration-local.d/`, `tables/review-local.md`, `data/reconcile/openness-normalisation.md`, `data/reconcile/identity-and-conflicts-summary.md` §5, `data/model-catalog.json`, `data/model-benchmarks.csv`, `charts/CHARTS.md`.
- **Independent and benchmark sources:** [S-WS02-001] (alias [S-WS03-011]) Open ASR Leaderboard paper (arXiv 2510.06961; Tier A); [S-WS03-012] Picovoice speech-to-text benchmark (C); [S-WS08-054] Feng et al., Edge-ASR low-bit quantisation (arXiv 2507.07877; B); [S-WS08-057] VoxNexus on-device paper (arXiv 2612.14803, vendor paper; C); [S-WS05-032] (aliases [S-WS08-008], [S-WS11OPEN4-030]) FluidAudio Benchmarks (C); [S-WS02-032] Cohere Transcribe 2.0 card with Open ASR v1.18 table (C); [S-WS07-178] Svarah (B); [S-WS03-018] Open ASR community evals (C); [S-WS02-081] LiteRT conversion card (D).
- **Model cards and docs:** Moonshine [S-WS11OPEN3-007] (= S-WS09-167), [S-WS11OPEN3-011], [S-WS11OPEN3-014], [S-WS11OPEN3-015], [S-WS11OPEN3-016]; Phonon-2 [S-WS11OPEN4-028], [S-WS11OPEN4-029] (= S-WS08-096); TheWhisper [S-WS02-062]; Granite [S-WS02-037], [S-WS02-082], [S-WS11OPEN5B-003]; Whisper [S-WS02-006], [S-WS02-009], [S-WS02-010], [S-WS02-011], [S-WS11OPEN1-005], [S-WS11OPEN1-015], [S-WS11OPEN1-016]; Moondream [S-WS01C-031], [S-WS02-103], [S-WS13TABT26-014]; Parakeet [S-WS01C-022], [S-WS01C-089]; sherpa-onnx [S-WS02-025]; WhisperKit [S-WS02-026].
- **Licence and privacy:** [S-WS02-110] and [S-WS09-020] CC BY 4.0 legal code; [S-WS02-096] and [S-WS09-013] Hugging Face Hub environment variables; [S-WS02-095] ONNX Runtime privacy; [S-WS09-017] openai/whisper source; table shards `S-WS13TABT22-*` (Moonshine), `S-WS13TABT40-*` (Phonon-2), `S-WS13TABT39-*` (TheWhisper), `S-WS13TABT15-*` (Granite).
