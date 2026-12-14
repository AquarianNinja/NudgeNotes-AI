# Part A — Executive summary, scope and methodology (deliverables 1–2)

### Key findings

1. **The evidence base is large, but this programme measured nothing itself.** The catalogue holds 358 records for 350 distinct underlying models: 291 speech-to-text models and 59 diarization, VAD, preprocessing and alignment components. It also has 271 provider routes on 173 records, 6,580 benchmark rows and 2,888 sources, all read between 2026-12-12 and 2026-12-14. No benchmark, installation, device test or security audit was run. Every number is a published value or a count over the data files.
2. **The specification's count targets are met except in two places.** Leaderboard A ranks 60 cloud models, but only **29 without Artificial Analysis (AA) rows, one short of 30**. The local part of Leaderboard C (C2) ranks **7 on-device streaming models, a shortfall of 3** against 10, with or without AA. B (40), C1 (48) and D (38, or 21 without AA) meet their targets.
3. **AA data decides the top of several cloud boards, and only the no-AA variant may feed anything users see.** AA supplies 1,684 of the 6,580 rows (25.6%), and its terms allow internal use only. Removing AA has three effects. The Leaderboard A leader, MAI-Transcribe-2.5, becomes provisional. The real-time leader changes from AirCaps AI Live-1 to Gemini Transcribe Live 1 (rank 9 → 1). Cloud-batch speed is left with evidence for 0 of 29 models. The local boards, E and F barely move.
4. **Cloud batch: AssemblyAI-STT-3.7 and ElevenLabs Scribe v2 are the only models in the top three of both A and the overall cloud board, with and without AA.** Their rank ranges on A are 1–3 and 2–4 with AA, and 1–1 and 2–2 without. Their non-AA accuracy evidence is mostly a benchmark run by AssemblyAI (Tier C), so confidence is Medium.
5. **Real-time: the cloud leaders form a cluster, not an order, and most cannot label speakers live.** On C1, ranks 1–4 have overlapping ranges (1–4, 1–4, 1–5, 3–6). 25 of the 48 ranked models document no streaming speaker labels, including AirCaps AI Live-1 and Gemini Transcribe Live 1 (05). On device, NVIDIA Nemotron 3.5 ASR Streaming 0.6B leads three Moonshine Streaming sizes, all scored on one vendor-run benchmark.
6. **Local: Moonshine Base (English only) and Phonon-2 lead Board B and the phone, desktop and local-value boards, with and without AA.** Their rank ranges are narrow (mostly 1–1 and 2–2). That shows the ranking holds under reweighting. It does not show strong evidence: the inputs are one Tier B simulated-quantisation study and Apple M5 Pro figures run by the vendor (04). Whisper medium leads the workstation and server board.
7. **Diarization: NVIDIA Nemotron 3 Diarization is rank 1 under every weight set and without AA (range 1–1).** It is capped at 8 speakers, and all of its evidence comes from runs by NVIDIA and Argmax. Overlap handling is documented, never measured. None of the 27 ranked ASR services with built-in diarization documents overlapping speaker output. Apart from a few published measurements (pipelines run by NVIDIA, challenge baselines, one WhisperX report) and the integrated cloud services, every combination of an ASR model with a separate diarizer is a **proposed architecture (untested)**.
8. **The noisy, multilingual and value boards are narrow, and the market turns over fast.** E rests on one synthetic far-field condition and ranks only cloud streaming APIs. 13 of F's 20 models rest on AssemblyAI's own test harness. G1 is led by hosted Whisper large-v3-turbo at USD 0.0308/h, which has no diarization. Soniox v5 is removed on 2026-12-15, and OpenAI's whisper-1 and gpt-4o-transcribe family shut down on 2027-02-26. Deprecated models still rank on A, C1, E, F and G1. None of them is recommended for new integration.

### Scope and evidence base

The programme compared speech-to-text (ASR), speaker diarization, voice activity detection (VAD), preprocessing and alignment technology for a production meeting-notes app. The target audio is multi-speaker, noisy, far-field, multilingual and long, live or uploaded, processed in the cloud or fully offline, with optional bring-your-own-key (BYOK).
The inputs are the canonical data files (`data/model-catalog.json`, `data/model-benchmarks.csv`, `data/source-registry.csv`, counts in `data/merge-report.md`), the scoring results (`data/scoring/results.json`, `results-noaa.json`) and the section drafts 03a–11.
Every rank, score, coverage, confidence value and rank range below is copied from the results files. The full method and task register are in [01-research-plan.md](01-research-plan.md) §8–9.

### 1. What was researched

| Workstream | Scope | Report (audit corrections override the text) |
|---|---|---|
| WS01A | Proprietary cloud ASR, North America | [workstreams/WS01A-cloud-north-america.md](workstreams/WS01A-cloud-north-america.md) |
| WS01B | Proprietary cloud ASR, Europe, Asia and other regions | [workstreams/WS01B-cloud-europe-asia.md](workstreams/WS01B-cloud-europe-asia.md) |
| WS01C | Hosts of open-weight models (one model, many routes) | [workstreams/WS01C-cloud-open-weight-hosts.md](workstreams/WS01C-cloud-open-weight-hosts.md) |
| WS02 | Local and offline ASR models | [workstreams/WS02-local-asr-models.md](workstreams/WS02-local-asr-models.md) |
| WS03 | Independent leaderboards, accuracy, latency and speed | [workstreams/WS03-leaderboards-performance.md](workstreams/WS03-leaderboards-performance.md) |
| WS05 | Speaker diarization systems and pipelines | [workstreams/WS05-speaker-diarization.md](workstreams/WS05-speaker-diarization.md) |
| WS06 | Real-world meeting audio, capture platforms, consent | [workstreams/WS06-real-world-audio-platforms.md](workstreams/WS06-real-world-audio-platforms.md) |
| WS07 | Benchmark datasets, multilingual and code-switching | [workstreams/WS07-datasets-multilingual.md](workstreams/WS07-datasets-multilingual.md) |
| WS08 | Edge runtimes, quantisation, device evidence | [workstreams/WS08-edge-runtimes.md](workstreams/WS08-edge-runtimes.md) |
| WS09 | Licensing, security and privacy | [workstreams/WS09-licensing-security-privacy.md](workstreams/WS09-licensing-security-privacy.md) |
| WS10 | Independent audit of WS01A–WS09 (dispositions override the reports) | [workstreams/WS10-audit/](workstreams/WS10-audit/) |
| WS11 and scoring-table reviews | Identity, alias and conflict reconciliation; skeptic passes; live re-checks of price, checklist and licence tables | [data/reconcile/identity-and-conflicts-summary.md](data/reconcile/identity-and-conflicts-summary.md), [data/scoring/tables/](data/scoring/tables/) |

The specification's agent for accuracy, latency and performance has no workstream of its own; WS03 covered it.

### 2. Evidence base

| Item | Count | Notes |
|---|---:|---|
| Catalogue records | 358 | 350 distinct underlying models. 8 build or label records are kept as evidence but never counted or ranked |
| Speech-to-text models | 291 | 219 dedicated ASR, 55 audio-language models, 11 ASR + diarization services or pipelines, 6 OS engines |
| Supporting components | 59 | 26 diarization, 17 preprocessing, 8 VAD, 8 alignment |
| Verification status | 351 official-verified, 7 leaderboard-only | Leaderboard-only identities appear only in provisional lists |
| Provider routes | 271 on 173 records | 113 route providers. Hosts are routes of one model record, never separate models |
| Records with local artefacts | 209 | Device and runtime fields are in the `local` object |
| Cloud ASR, spec count (VT-09) | 155 | Official-verified, not retired (169 in total; 140 are also not deprecated). Target ≥ 30 |
| Local downloadable ASR (VT-09) | 139 | Official-verified (140 in total). Target ≥ 10 |
| Benchmark rows | 6,580 | Tier A 425 (6.5%) · B 3,119 (47.4%) · C 3,028 (46.0%) · D 8 (0.1%) |
| Sources | 2,888 unique URLs | Bibliography generated as `13-bibliography.md` from `data/source-registry.csv` |
| Field conflicts between workstreams | 681 across 59 models | First value kept; reviewed in `data/reconcile/` |
| Benchmark rows with no catalogue record | 47 (16 ids) | Aggregates and unnamed systems. Kept as evidence; no board ranks them |

Who produced the benchmark rows (top 10 evaluators, 82% of all rows):

| Evaluator | Rows | Share | Tier | Source |
|---|---:|---:|---|---|
| Artificial Analysis (AA): batch, streaming, speed and diarization tables | 1,684 | 25.6% | B; **internal use only** | [S-WS01C-132], [S-WS01C-079] |
| AssemblyAI Research (vendor's own benchmark) | 1,105 | 16.8% | C (vendor-run) | [S-WS01A-035] |
| Hugging Face community evals (Open ASR Leaderboard dataset) | 638 | 9.7% | C | [S-WS03-018] |
| Coval Benchmarks (open runner) | 380 | 5.8% | A | [S-WS03-026] |
| WildASR authors (arXiv 2603.25727) | 300 | 4.6% | B | [S-WS03-022] |
| Pipecat stt-benchmark (open code) | 167 | 2.5% | B | [S-WS03-027] |
| Picovoice speech-to-text-benchmark | 159 | 2.4% | C (vendor-run) | [S-WS03-012] |
| NVIDIA (developer-reported papers and cards) | 156 | 2.4% | B / C | [S-WS05-024], [S-WS05-006] |
| Open ASR Leaderboard paper snapshot (arXiv 2510.06961 v4) | 153 | 2.3% | A | [S-WS02-001] |
| Argmax OpenBench (vendor-run harness) | 133 | 2.0% | B | [S-WS05-018] |

Source: Artificial Analysis (artificialanalysis.ai) for the AA row. Internal use only.

### 3. How the rankings work

Writers never compute scores. `scripts/derive_scores.py` turns curated comparison groups, checklists and rubrics into 0–10 sub-scores per criterion. A comparison group holds results with the same dataset, normaliser and evaluator, and groups are never pooled into one WER. The rules: accuracy is 10 × best WER ÷ model WER within each group; cost is 10 − 2·log2(price ÷ cheapest); latency is scored relative to the best model *within each evaluator* (wiring decision W5); integration and privacy are checklist points. `scripts/score.py` combines the sub-scores with the revised weights R1. Compared with the spec's hypothesis H0, R1 raises integration and privacy and lowers diarization inside the ASR boards, because diarization has its own board, D. Missing evidence is never scored as zero. The score is renormalised over the criteria that have evidence, and *coverage* is the share of weight that has evidence. A model is listed as **provisional, not ranked**, if its coverage is below 70%, its identity is leaderboard-only, or a required criterion has no evidence. *Confidence* = coverage × mean evidence-tier factor (A 1.0 · B 0.85 · C 0.6 · D 0.35 · unknown 0); High is ≥ 0.65, Medium 0.40–0.65, Low < 0.40. *Sensitivity*: each board is re-scored under H0 (where the spec defines it), under board-specific stress sets and under 2,000 Dirichlet weight draws around R1. The report gives the 5th–95th percentile rank range and Spearman ρ(H0, R1). Every board is also re-run with AA rows removed (the **no-AA variant**). Details: [01-research-plan.md](01-research-plan.md) §8, `data/scoring/wiring-decisions.md` (W1–W30).

```mermaid
flowchart LR
  S["Sources (2,888)"] --> C["Catalogue: 350 models, 271 routes"]
  S --> B["Benchmark rows (6,580)"]
  B --> G["Comparison groups: same dataset, normaliser, evaluator"]
  C --> T["Checklists and scoring tables"]
  G --> D["derive_scores.py: sub-scores 0-10"]
  T --> D
  D --> R["score.py: R1 weights, coverage, confidence"]
  R --> K["Ranked (coverage >= 70%)"]
  R --> P["Provisional (listed, not ranked)"]
  R --> X["Sensitivity: H0, stress sets, 2,000 draws"]
  R --> N["No-AA variant"]
  N --> U["Only basis for presets and UX"]
```

| Board | R1 weights (%) | Stress sets scored |
|---|---|---|
| A cloud batch | accuracy 35 · attribution 15 · speed 5 · robustness 15 · cost 10 · integration 20 | H0, accuracy-, cost-, privacy-heavy |
| B local-only overall | accuracy 30 · attribution 10 · speed 15 · robustness 10 · footprint 15 · integration 20 | accuracy-, footprint-, privacy-heavy |
| C1 cloud real-time | accuracy 25 · attribution 10 · latency 30 · robustness 10 · cost 10 · integration 15 | H0, accuracy-, latency-, cost-heavy |
| C2 local real-time | accuracy 25 · attribution 5 · latency 30 · robustness 10 · footprint 15 · integration 15 | accuracy-, latency-, footprint-heavy |
| D diarization | meeting DER 40 · overlap 15 · streaming 10 · consistency 10 · compute/offline 10 · integration 15 | DER-, streaming-, offline-heavy |
| E noisy meetings | far-field accuracy 45 · attribution 20 · telephony robustness 15 · long-form stability 20 | accuracy-, stability-heavy |
| F multilingual | multilingual accuracy 35 · code-switching 25 · accent robustness 20 · language coverage 20 | code-switch-, coverage-heavy |
| G1 value cloud | cost 50 · accuracy 35 · integration 15 | accuracy-heavy |
| G2 value local | footprint 30 · speed 20 · accuracy 35 · integration 15 | accuracy-heavy |
| Overall production, cloud | accuracy 25 · attribution 15 · latency 10 · robustness 15 · cost 10 · integration 25 | accuracy-, privacy-heavy |
| Local phone / desktop / server | 25·5·20·10·25·15 / 30·10·15·10·20·15 / 35·10·20·15·5·15 (accuracy · attribution · speed · robustness · footprint · integration) | H0 plus accuracy-, footprint- or speed-heavy |

Overall production suitability is split into a cloud board and a local board (B) on purpose. Cloud and local accuracy evidence come from incompatible comparison groups, so one pooled score would be the "misleading universal score" that spec §09 prohibits.

### 4. Headline results per leaderboard

Full ranked tables, with the decisive evidence, main weakness and primary URL for every row, are in 03b (A, G1, overall cloud), 04 (B, device boards, G2), 05 (C1, C2), 06a (D) and 07b (E, F). The generated boards are `drafts/generated/lb-<board>.md`, and the rank-stability charts are `charts/r-<board>.svg`.

#### 4.1 Counts, targets and stability

| Board (`id`) | Spec target | Ranked | Provisional | Ranked without AA | ρ(H0, R1) | Target status |
|---|---|---:|---:|---:|---|---|
| A — Cloud batch (`cloud-batch`) | ≥ 30 | 60 | 74 | 29 | 0.962 | Met with AA; **shortfall of 1 without AA** |
| B — Local-only, overall offline suitability (`overall-production-local`) | 10 | 40 | 105 | 39 | n/a | Met |
| C1 — Cloud real-time (`cloud-realtime`) | 10 | 48 | 40 | 34 | 0.976 | Met |
| C2 — Local real-time (`local-realtime`) | 10 | 7 | 42 | 7 | n/a | **Shortfall of 3** in both variants |
| D — Speaker diarization (`diarization`) | 10 | 38 | 79 | 21 | n/a | Met |
| E — Noisy multi-speaker meetings (`noisy-meetings`) | "top models" | 25 | 247 | 25 | n/a | 25 ranked; only cloud streaming APIs qualify |
| F — Multilingual and code-switching (`multilingual`) | "top models" | 20 | 244 | 20 | n/a | 20 ranked |
| G1 — Best value cloud (`value-cloud`) | ranked separately | 47 | 109 | 21 | n/a | — |
| G2 — Best value local (`value-local`) | ranked separately | 37 | 107 | 36 | n/a | — |
| Overall production, cloud (`overall-production`) | spec ranking #10 | 82 | 78 | 53 | n/a | — |
| Local phone (`local-mobile`) | device column of B | 12 | 29 | 12 | 0.867 | — |
| Local desktop / laptop (`local-desktop`) | device column of B | 33 | 84 | 32 | 0.941 | — |
| Local workstation / server (`local-server`) | device column of B | 31 | 100 | 30 | 0.818 | — |

"n/a": spec §09 defines no H0 weight set for this board, so only R1 and the stress sets are scored. Source for the "Ranked" column of A, C1, D, G1 and the overall cloud board: Artificial Analysis (artificialanalysis.ai). Internal use only.

#### 4.2 Top three per board (with AA, internal decision material)

Source: Artificial Analysis (artificialanalysis.ai) for rows whose scores use AA groups (03b, 05, 06a). Internal use only: AA's terms bar this table from customer-facing ranking or model-selection use without AA's written consent. The "Rank without AA" column is the comparison the terms require.

| Board | Rank | Model (`model_id`) | Deployment | Score | Confidence | Rank range p5–p95 | Rank without AA | Flags | Primary source |
|---|---:|---|---|---:|---|---|---|---|---|
| A | 1 | MAI-Transcribe-2.5 (`microsoft/mai-transcribe-2.5`) | cloud API | 8.54 | Medium (0.55) | 1–2 | provisional | unknown | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| A | 2 | AssemblyAI-STT-3.7 (`assemblyai/assemblyai-stt-3-7`) | cloud API | 8.16 | Medium (0.61) | 1–3 | 1 | — | https://www.assemblyai.com/docs/getting-started/models |
| A | 3 | Scribe v2 (`elevenlabs/scribe_v2`) | cloud API | 8.04 | Medium (0.61) | 2–4 | 2 | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| B | 1 | Moonshine Base (English) (`moonshine-ai/moonshine-base`) | local | 8.83 | Medium (0.61) | 1–1 | 1 | — | https://huggingface.co/moonshine-ai/moonshine-base |
| B | 2 | Phonon-2 (`fermionresearch/phonon-2`) | local | 8.70 | Medium (0.54) | 2–2 | 2 | — | https://huggingface.co/FermionResearch/Phonon-2 |
| B | 3 | TheWhisper Large V3 Turbo (`thestageai/thewhisper-large-v3-turbo`) | local | 8.02 | Medium (0.45) | 3–5 | 3 | — | https://huggingface.co/TheStageAI/thewhisper-large-v3-turbo |
| C1 | 1 | AirCaps AI Live-1 (`aircaps/aircaps-live-1`) | cloud API | 7.59 | High (0.81) | 1–4 | 2 | — | https://aircaps.ai/docs/llms.txt |
| C1 | 2 | Zoom Scribe API Pro High-Accuracy (`zoom/zoom-scribe-en-pro`) | cloud API | 7.45 | High (0.68) | 1–4 | 3 | — | https://developers.zoom.us/docs/ai-services/scribe.md |
| C1 | 3 | Muse Voice Transcribe 1.0 (`meta/muse-voice-transcribe-1.0`) | cloud API | 7.31 | High (0.68) | 1–5 | 6 | — | https://dev.meta.ai/docs/speech-to-text |
| C2 | 1 | Nemotron 3.5 ASR Streaming 0.6B (`nvidia/nemotron-3.5-asr-streaming-0.6b`) | local + hosted | 8.27 | Medium (0.54) | 1–2 | 1 | — | https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b |
| C2 | 2 | Moonshine Streaming Medium (`moonshine-ai/moonshine-streaming-medium`) | local | 7.52 | Medium (0.54) | 2–4 | 2 | — | https://huggingface.co/moonshine-ai/moonshine-streaming-medium |
| C2 | 3 | Moonshine Streaming Small (`moonshine-ai/moonshine-streaming-small`) | local | 7.46 | Medium (0.54) | 2–3 | 3 | — | https://huggingface.co/moonshine-ai/moonshine-streaming-small |
| D | 1 | Nemotron 3 Diarization (`nvidia/nemotron-3-diarization`) | local | 8.25 | Medium (0.60) | 1–1 | 1 | — | https://huggingface.co/nvidia/Nemotron-3-Diarization |
| D | 2 | Streaming Sortformer 4spk v2 (`nvidia/diar_streaming_sortformer_4spk-v2`) | local | 7.17 | Medium (0.64) | 2–5 | 2 | — | https://huggingface.co/nvidia/diar_streaming_sortformer_4spk-v2 |
| D | 3 | Nemotron 3.5 Transcribe 30B-A4B (`nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b`) | local + hosted | 6.79 | High (0.72) | 2–6 | provisional | — | https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B |
| E | 1 | Zoom Scribe Pro v2.1 (`zoom/zoom-scribe-en-pro-v2.1`) | cloud API | 9.00 | High (0.72) | 1–1 | 1 | — | https://developers.zoom.us/docs/ai-services/scribe/speech-configuration.md |
| E | 2 | AssemblyAI-STT-3.7-Realtime-Agent (`assemblyai/assemblyai-stt-3-7-realtime-agent`) | cloud API | 7.59 | High (0.72) | 2–3 | 2 | — | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| E | 3 | Universal-3.5 Pro (`assemblyai/universal-3-5-pro`) | cloud API | 7.35 | High (0.84) | 2–3 | 3 | deprecated | https://www.assemblyai.com/docs/getting-started/models |
| F | 1 | Scribe v2 (`elevenlabs/scribe_v2`) | cloud API | 9.45 | Medium (0.60) | 1–1 | 1 | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| F | 2 | AssemblyAI-STT-3.7 (`assemblyai/assemblyai-stt-3-7`) | cloud API | 8.98 | Medium (0.60) | 2–2 | 2 | — | https://www.assemblyai.com/docs/getting-started/models |
| F | 3 | Whisper large (v1) (`openai/whisper-large`) | local + hosted | 8.42 | High (0.80) | 3–3 | 3 | — | https://huggingface.co/openai/whisper-large |
| G1 | 1 | Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | local + hosted | 7.91 | High (0.69) | 1–1 | 1 | — | https://huggingface.co/openai/whisper-large-v3-turbo |
| G1 | 2 | Fun-ASR-Realtime (2026-02-28) (`alibaba/fun-asr-realtime-2026-02-28`) | cloud API | 6.74 | High (0.69) | 2–6 | provisional | — | https://www.alibabacloud.com/help/en/model-studio/real-time-speech-recognition-user-guide |
| G1 | 3 | Gemini 2.5 Flash-Lite (`google/gemini-2.5-flash-lite`) | cloud API | 6.65 | High (0.69) | 2–12 | provisional | — | https://aistudio.google.com/docs/models/gemini-2.5-flash-lite.md |
| G2 | 1 | Moonshine Base (English) (`moonshine-ai/moonshine-base`) | local | 9.47 | High (0.69) | 1–1 | 1 | — | https://huggingface.co/moonshine-ai/moonshine-base |
| G2 | 2 | Phonon-2 (`fermionresearch/phonon-2`) | local | 9.34 | Medium (0.60) | 2–2 | 2 | — | https://huggingface.co/FermionResearch/Phonon-2 |
| G2 | 3 | Moonshine Tiny (English) (`moonshine-ai/moonshine-tiny`) | local | 8.49 | Medium (0.57) | 3–5 | 3 | — | https://huggingface.co/moonshine-ai/moonshine-tiny |
| Overall (cloud) | 1 | AssemblyAI-STT-3.7 (`assemblyai/assemblyai-stt-3-7`) | cloud API | 8.17 | Medium (0.54) | 1–4 | 1 | — | https://www.assemblyai.com/docs/getting-started/models |
| Overall (cloud) | 2 | Scribe v2 (`elevenlabs/scribe_v2`) | cloud API | 8.12 | Medium (0.54) | 1–3 | 2 | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| Overall (cloud) | 3 | Scribe v3 (`elevenlabs/scribe_v3`) | cloud API | 7.79 | Medium (0.51) | 3–6 | provisional | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| Local: phone | 1 | Moonshine Base (English) (`moonshine-ai/moonshine-base`) | local | 9.25 | Medium (0.60) | 1–1 | 1 | — | https://huggingface.co/moonshine-ai/moonshine-base |
| Local: phone | 2 | Phonon-2 (`fermionresearch/phonon-2`) | local | 9.14 | Medium (0.54) | 2–2 | 2 | — | https://huggingface.co/FermionResearch/Phonon-2 |
| Local: phone | 3 | Moonshine Tiny (English) (`moonshine-ai/moonshine-tiny`) | local | 8.34 | Medium (0.48) | 3–5 | 3 | — | https://huggingface.co/moonshine-ai/moonshine-tiny |
| Local: desktop | 1 | Phonon-2 (`fermionresearch/phonon-2`) | local | 8.70 | Medium (0.54) | 1–2 | 1 | — | https://huggingface.co/FermionResearch/Phonon-2 |
| Local: desktop | 2 | Moonshine Base (English) (`moonshine-ai/moonshine-base`) | local | 8.59 | Medium (0.53) | 1–2 | 2 | — | https://huggingface.co/moonshine-ai/moonshine-base |
| Local: desktop | 3 | Moonshine Tiny (English) (`moonshine-ai/moonshine-tiny`) | local | 7.82 | Medium (0.53) | 3–6 | 3 | — | https://huggingface.co/moonshine-ai/moonshine-tiny |
| Local: server | 1 | Whisper medium (`openai/whisper-medium`) | local + hosted | 8.37 | Medium (0.52) | 1–2 | 1 | — | https://huggingface.co/openai/whisper-medium |
| Local: server | 2 | Granite Speech 5.0 470M TurboCTC (`ibm-granite/granite-speech-5.0-470m-turboctc`) | local | 8.22 | Medium (0.51) | 1–3 | 2 | — | https://huggingface.co/ibm-granite/granite-speech-5.0-470m-turboctc |
| Local: server | 3 | TheWhisper Large V3 Turbo (`thestageai/thewhisper-large-v3-turbo`) | local | 7.83 | Medium (0.48) | 2–3 | 3 | — | https://huggingface.co/TheStageAI/thewhisper-large-v3-turbo |

"Deployment" is derived from the catalogue `deployment` field: "local + hosted" means downloadable weights plus at least one hosted route. Primary URLs come from the catalogue. For six models (Scribe v3, Granite Speech 5.0 470M TurboCTC, Moonshine Streaming Small, pyannoteAI Precision-2, Streaming Sortformer v2 and Gemini 2.5 Flash-Lite) they replace the URL that the generated boards print, because those generated rows point at a different model's page (see Limitations).

#### 4.3 Where the top three change without AA (shareable basis)

On the other eight boards (B, C2, E, F, G2 and the three local device boards) the no-AA top three is identical to 4.2.

| Board | Rank | Model (`model_id`) | Score | Confidence | Rank range p5–p95 | Rank with AA | Flags | Primary source |
|---|---:|---|---:|---|---|---|---|---|
| A | 1 | AssemblyAI-STT-3.7 (`assemblyai/assemblyai-stt-3-7`) | 8.42 | Medium (0.57) | 1–1 | 2 | — | https://www.assemblyai.com/docs/getting-started/models |
| A | 2 | Scribe v2 (`elevenlabs/scribe_v2`) | 8.21 | Medium (0.57) | 2–2 | 3 | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| A | 3 | Universal-3.5 Pro (`assemblyai/universal-3-5-pro`) | 7.50 | Medium (0.57) | 3–10 | 8 | deprecated | https://www.assemblyai.com/docs/getting-started/models |
| C1 | 1 | Gemini Transcribe Live 1 (`google/gemini-transcribe-live-1`) | 7.72 | High (0.68) | 1–6 | 9 | — | https://aistudio.google.com/docs/models/gemini-transcribe-live-1 |
| C1 | 2 | AirCaps AI Live-1 (`aircaps/aircaps-live-1`) | 7.59 | High (0.81) | 1–7 | 1 | — | https://aircaps.ai/docs/llms.txt |
| C1 | 3 | Zoom Scribe API Pro High-Accuracy (`zoom/zoom-scribe-en-pro`) | 7.45 | High (0.68) | 2–5 | 2 | — | https://developers.zoom.us/docs/ai-services/scribe.md |
| D | 1 | Nemotron 3 Diarization (`nvidia/nemotron-3-diarization`) | 8.25 | Medium (0.60) | 1–1 | 1 | — | https://huggingface.co/nvidia/Nemotron-3-Diarization |
| D | 2 | Streaming Sortformer 4spk v2 (`nvidia/diar_streaming_sortformer_4spk-v2`) | 7.17 | Medium (0.64) | 2–4 | 2 | — | https://huggingface.co/nvidia/diar_streaming_sortformer_4spk-v2 |
| D | 3 | pyannoteAI Precision-2 (`pyannoteai/precision-2`) | 6.62 | Medium (0.64) | 2–7 | 4 | — | https://docs.pyannote.ai/api-reference/diarize |
| G1 | 1 | Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | 8.68 | High (0.74) | 1–1 | 1 | — | https://huggingface.co/openai/whisper-large-v3-turbo |
| G1 | 2 | GPT-4o mini Transcribe (`openai/gpt-4o-mini-transcribe`) | 6.66 | Medium (0.60) | 2–4 | 24 | deprecated | https://developers.openai.com/api/docs/deprecations |
| G1 | 3 | Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | 6.51 | Medium (0.51) | 2–7 | 5 | — | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |
| Overall (cloud) | 1 | AssemblyAI-STT-3.7 (`assemblyai/assemblyai-stt-3-7`) | 8.37 | Medium (0.54) | 1–4 | 1 | — | https://www.assemblyai.com/docs/getting-started/models |
| Overall (cloud) | 2 | Scribe v2 (`elevenlabs/scribe_v2`) | 8.25 | Medium (0.54) | 2–4 | 2 | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| Overall (cloud) | 3 | Gemini Transcribe Live 1 (`google/gemini-transcribe-live-1`) | 7.99 | Medium (0.54) | 1–12 | 9 | — | https://aistudio.google.com/docs/models/gemini-transcribe-live-1 |

#### 4.4 Reading each board

- **A, cloud batch (03b).** MAI-Transcribe-2.5 leads with AA (8.54, range 1–2) but becomes provisional without AA, and it has no verified price and no stated lifecycle. AssemblyAI-STT-3.7 and Scribe v2 hold ranks 2–3 with AA and 1–2 without. For 30 of the 60 ranked models, AA's three batch WER groups are the only batch accuracy evidence. Hosted open weights rise without AA: Nemotron 3.5 Transcribe 10 → 4, Whisper large-v3-turbo 19 → 5 and Parakeet TDT 0.6B v2 20 → 6. Weighting barely matters (ρ 0.962), but 42 of the 60 rank ranges span 10 places or more. Robustness evidence exists for 26 of 60 models. 8 deprecated and 4 preview models rank, and the no-AA rank 3, Universal-3.5 Pro, has been deprecated since 2026-11-17.
- **B, local-only overall (04).** 40 ranked, and ranks 1–6 are the same with and without AA. Because the board weights offline suitability (accuracy is 30%), small, permissively licensed models lead. The lowest average WERs among open models on the Tier A Open ASR Leaderboard paper snapshot belong to Cohere Transcribe (5.42), Granite 4.0 1B Speech (5.52) and Canary-Qwen-2.5B (5.63) [S-WS02-001]; they rank 28, 22 and 40 on B. Moonshine Base is English only. Phonon-2's training audio includes CC-BY-SA CHiME-6 material, an open licence item (WS07 C13).
- **C1, cloud real-time (05).** Read ranks 1–4 as a cluster. AirCaps AI Live-1's latency and accuracy come from Coval alone. It documents no speaker labels, suppresses background voices by default and trains on customer audio by default. Without AA, Gemini Transcribe Live 1 (released 2026-12-10) moves 9 → 1 and Soniox stt-rt-v5 moves 5 → 10. Muse Voice Transcribe 1.0 (rank 3) rests partly on a model page that was not re-verified, because it returned HTTP 503 during verification. Among the 48, 6 are deprecated and 7 are preview, beta or of unknown lifecycle. Streaming is less accurate than the same vendor's batch model in all 8 AA pairs (+0.38 to +4.22 percentage points). Source: Artificial Analysis (artificialanalysis.ai); internal use only.
- **C2, local real-time (05).** 7 ranked, a **shortfall of 3**. Every score rests on Picovoice's vendor-run benchmark (Tier C) [S-WS03-012]. Its word-emission delay is not comparable with cloud time-to-final. None of the 7 emits speaker labels natively. The catalogue device list for Nemotron 3.5 ASR Streaming 0.6B names laptops, Apple silicon, GPUs and servers, not phones.
- **D, diarization (06a).** 38 ranked: 11 standalone diarizers and 27 ASR services with native diarization. Nemotron 3 Diarization is open-weight (OpenMDW-1.1), streams or runs offline and is capped at 8 speakers; its DER evidence is NVIDIA's paper and Argmax's port. Streaming Sortformer v2 is capped at 4 speakers, and its weight licence has conflicting sources (WS08 COM-F07). Nemotron 3.5 Transcribe, rank 3 with AA, is provisional without AA. pyannoteAI Precision-2 and Precision-3 have the strongest third-party accuracy evidence. They are closed, not offline, and their commercial-licence item reads "no" under current terms (a counsel item). DER is never pooled: the same pyannote community-1 output scores 9.4% or 20.3% depending on the scorer [S-WS05-032].
- **E, noisy meetings (07b).** 25 of 272 candidate records rank, all of them cloud streaming APIs. The only per-model far-field evidence is Coval WildASR: English FLEURS read speech re-rendered as if recorded at a distance (Tier A, synthetic) [S-WS03-026]. Long-form evidence covers 3 of 25 (Tier C, AssemblyAI vendor-run), and under the stability-heavy set only those 3 stay ranked. Overlap, echo, speakerphone and measured reverberation have no per-model evidence, and no local model qualifies. Read E as an English streaming-robustness order, not a meeting-room order.
- **F, multilingual (07b).** 20 of 264 rank. 13 of the 20 take their multilingual, code-switching and accent scores from AssemblyAI's own benchmark (Tier C, conflict of interest) [S-WS01A-035]. Of the 155 records with a code-switching sub-score, 35 have measured rows; no scored set covers Hindi–English or Taglish. The newest model generations are provisional here because they have no multilingual accuracy row.
- **G1, best value cloud (03b, 09a).** Whisper large-v3-turbo is rank 1 in every weight draw, with and without AA. Its price is USD 0.0308/h on one compute-metered host; it has no diarization, and its accuracy depends on the host. Ranks 2 and 3 with AA (Fun-ASR-Realtime, Gemini 2.5 Flash-Lite) become provisional without AA. Access to Gemini 2.5 Flash-Lite may be limited to existing projects (W20, open). Without AA, rank 2 (GPT-4o mini Transcribe, shutdown 2027-02-26) and rank 4 (Soniox stt-async-v5, removed 2026-12-15) are deprecated. Prices are vendor list prices per audio hour (Tier C).
- **G2, best value local (04, 08).** Moonshine Base, Phonon-2 and Moonshine Tiny, unchanged without AA. RAM is recorded for few engines, and phones have no battery or thermal data.
- **Overall production, cloud (03b).** AssemblyAI-STT-3.7 and Scribe v2 lead both variants. Scribe v3 and MAI-Transcribe-2 (ranks 3 and 4) become provisional without AA. Without AA, Gemini Transcribe Live 1 is rank 3, but its range is 1–12. 69 of the 82 rank ranges span 10 places or more.
- **Phone, desktop and server boards (04, 08).** The phone board ranks 12 models. Speed evidence exists for 4 of them, and only 2 were measured on a phone. On a 2 GB entry phone Whisper small runs at real-time factor 6.39 (slower than real time), while Moonshine Base reaches 0.61 (04). The workstation and server board has the lowest weighting agreement (ρ 0.818): Whisper medium drops from 1 to 4 under H0.

Score against effective price, no-AA variant (shareable). The board score comes from `results-noaa.json` and the price is the scored list price per audio hour (09a).

![Cloud batch: no-AA board score vs effective list price](charts/p-cloud-batch-score-vs-price-noaa.svg)
![Cloud real-time: no-AA board score vs effective list price](charts/p-cloud-realtime-score-vs-price-noaa.svg)

| Frontier (no-AA) | Model | USD per audio hour | No-AA board score | Caveat |
|---|---|---:|---:|---|
| Cloud batch | Whisper large-v3-turbo | 0.0308 | 7.41 | No diarization; single compute-metered host |
| Cloud batch | Scribe v2 | 0.20 | 8.21 | Accuracy evidence mostly AssemblyAI-run |
| Cloud batch | AssemblyAI-STT-3.7 | 0.23 | 8.42 | Price includes the diarization surcharge |
| Cloud real-time | Soniox stt-rt-v5 | 0.12 | 6.80 | Deprecated, removed 2026-12-15 |
| Cloud real-time | Muse Voice Transcribe 1.0 | 0.18 | 7.00 | Model page not re-verified |
| Cloud real-time | AirCaps AI Live-1 | 0.20 | 7.59 | No speaker labels; trains on audio by default |
| Cloud real-time | Gemini Transcribe Live 1 | 0.38 | 7.72 | No streaming speaker labels |

Table view: `charts/data/p-cloud-batch-score-vs-price-noaa.csv`, `charts/data/p-cloud-realtime-score-vs-price-noaa.csv`. The frontier ignores capabilities: several of its cheapest points lack speaker labels or word timestamps (07a).

#### 4.5 Shortfalls and gaps against the specification

| Requirement (spec §13) | Shortfall or gap | Consequence |
|---|---|---|
| A: at least 30 cloud models | 29 rank without AA (60 with AA) | A shareable 30-model board does not exist until AA consents or the protocol in 07c is run |
| C: top 10 real-time | Local part C2 ranks 7 | 3 places unfilled; never padded |
| C: transcript stability, diarization | No benchmark publishes revision counts or time to stable text; only vendor-run live DER | Stability is known only through AA's first-partial WER proxy and documentation (05) |
| D: overlap, cloud / offline / streaming split | Overlap documented only (W13); no overlap-region DER for 3 or more systems | Overlap sub-scores are documentation rubrics, not measurements |
| E: overlap, echo, speakerphone, reverberation | One synthetic far-field condition | E is not a meeting-room ranking |
| F: accents, switching within conversations | 13 of 20 rest on one vendor's harness; no in-meeting switching set | F reflects that vendor's test design |
| B: suitability per device | Phone speed for 4 of 12 ranked models; no phone battery or thermal data | Device fit needs an on-device test before "recommended for this device" (10c) |
| Speed for cloud batch without AA | 0 of 29 no-AA models have a speed sub-score | "Fastest transcription" cannot be answered for cloud APIs from shareable data |

### 5. Most important caveats

| # | Caveat | What it means for decisions |
|---|---|---|
| 1 | **Nothing was measured by this programme.** No benchmark, installation, device test, traffic capture or security audit was run. The benchmark protocol (07c) and the validation gates V1–V13 (10b) have not been executed. | Every rank is a ranking of published evidence. Offline claims, phone fit and meeting-room accuracy stay unproven until the protocol runs. |
| 2 | **Evidence tiers.** Tier A is 6.5% of rows; Tier C (vendor or official) is 46.0%; Tier B is 47.4%, of which 1,684 rows are AA. With the 70% coverage rule and no Tier D input, a ranked model's confidence cannot fall below about 0.42, and no ranked model on any board is labelled Low. "High" records evidence tier and coverage, not construct validity: E's High rows are a reproducible read-speech test, not a meeting test (07b). | Read Medium as the normal case. Compare confidence within a board, never across boards. |
| 3 | **AA rows are internal-use only.** AA's Data Platform Terms v1.1 allow internal research and decision-making only and require consent for ranking, comparison or model-selection products [S-WS03-040]. Its website terms bar scripted collection, which is how the rows were gathered [S-WS03-041]; this is a counsel item. | Presets, defaults and in-app guidance use the no-AA variant only (4.3). AA-inclusive tables carry the attribution and internal-use note. |
| 4 | **"No AA" does not mean independent.** AssemblyAI's own pages supply 1,105 rows (16.8%), including tables that rank competitors. The no-AA cloud leaders, 13 of 20 F models, all C2 scores (Picovoice) and most D evidence (NVIDIA, Argmax, pyannoteAI) come from vendor-run tests. | Each decision names who ran the test; the vendor-run label travels with the number (10c). |
| 5 | **Evaluators disagree.** On 18 streaming services measured by both AA and Coval, Spearman ρ is 0.76 for accuracy and 0.60 for latency. Latency for the same service differs by up to 6.7× across AA, Coval and Pipecat (07a). | Accuracy and latency are scored within each group or evaluator. No chart mixes evaluators. |
| 6 | **Some verification was blocked.** During re-verification (2026-12-13 to 2026-12-14) some vendor and reference pages returned HTTP 503 or a bot challenge: build.nvidia.com NIM pages, Meta's Muse Voice model page, Mistral's news and trust/legal pages, the Groq and Fireworks documentation pages, modelscope.cn and the California legislature site (WS06 COM-F12). | The affected rows keep their recorded evidence (Tier C) and are marked "not re-verified 2026-12-14". The full list is in 12. |
| 7 | **Public benchmarks are optimistic for meetings.** AMI, MLS, Common Voice and LibriSpeech appear in NVIDIA's training data. No public set combines 30–120 minute multi-speaker far-field audio with a clean commercial-evaluation licence (07a). Distance is the largest measured error source: Whisper large-v2 goes from 16.9 to 36.4 WER between AMI close-talk and a single distant microphone [S-WS06-005]. | The private hold-out in 07c, not any public board, should decide production defaults. |
| 8 | **Ranks are bands.** Rank ranges span 10 places or more for 42 of 60 models on A and 69 of 82 on the overall cloud board. | Present groups and position bands, not single ranks (10c). |
| 9 | **Missing evidence is "unknown", never zero.** Robustness covers 26 of 60 on A, long-form stability 3 of 25 on E, phone speed 4 of 12, and overlap is measured for no system. | Gaps are reported as gaps. A provisional model is not a weak model (04: 70 of 105 provisional local models have WER rows that no comparison group could use). |
| 10 | **Catalogue residuals.** WhisperX is recorded as an `asr+diarization-service` with `weights_available: true`; it is a pipeline recipe (ASR, alignment and an external diarizer), not native diarization. ElevenLabs Scribe rows are version-ambiguous: since 2026-11-30, requests naming `scribe_v1` are served by `scribe_v3`. Contradictions are preserved, not resolved: the Reson8 price (AA USD 1.34/h against the vendor's EUR 0.16/0.24 per hour), the Whisper licence tag (Apache-2.0 on the Hub, MIT in the README), the Zoom synchronous limit (100 MB against 300 MB), and Gladia live diarization priced with no documented API parameter. | Treat these fields as open when wiring an engine. |
| 11 | **Open table decisions.** W19–W22 and W25–W29 are not applied (`data/scoring/tables/decisions-applied.md`). Examples: Gemini 3.6 is priced at an offer rate valid until 2026-12-31, so its cost score is optimistic; BYOK and commercial-licence conventions are split. | Each has a small effect on scores (about 0.15 points per model or one band); all are listed in 12. |

### 6. Lifecycle and policy dates that affect any recommendation

| Date | Event | Where it ranks today (results files) |
|---|---|---|
| 2026-06-01 | Gemini 2.0 Flash shut down | Retired: excluded from rankings |
| 2026-08-20 | Rev `fusion` transcriber option deprecated | Not ranked on any board |
| 2026-10-31 | Mistral Transcribe 2 (`voxtral-mini-2602`) deprecated; retires 2027-04-30 | A #13 |
| 2026-11-17 | AssemblyAI Universal-3.5 Pro / Universal-3 Pro (pre-recorded) deprecated, retirement date to be announced; Universal-Streaming English deprecated, tentative retirement 2027-02-01 | Universal-3.5 Pro: A #8 (no-AA #3), E #3, F #5. Universal-3 Pro: A #27. Universal-Streaming English: C1 #17 |
| 2026-12-01 | Gemini 2.5 Pro shut down | Retired: excluded |
| 2026-12-15 | Soniox v5 (`stt-async-v5`, `stt-rt-v5`) removed; replacement v6 | A #26, C1 #5, G1 no-AA #4 |
| 2026-12-30 | Alibaba Cloud `qwen3-asr` purchases stop; the service goes offline 2027-03-01 | See 09a |
| 2027-01-01 / 2027-01-28 | Gemini 3.6 Standard price doubles; Gemini 3.6 Flash retires on Google Cloud | See 09a |
| 2027-02-26 | OpenAI `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe`, `gpt-4o-transcribe-diarize` shut down; the named replacements return no speaker labels (03a) | GPT-4o mini Transcribe: A #47, G1 no-AA #2. GPT-4o transcribe: A #43 |
| 2027-04-30 | Mistral Transcribe 2 retires | A #13 |

Policy items that travel with any choice:

- Mistral's Voxtral 3 Public Preview has no zero-retention option, and preview data may be used for training.
- Under BYOK, retention and training controls belong to the user's vendor account, not to the app (09a, 09b).
- pyannote.audio 4.x, Hugging Face Hub libraries, ONNX Runtime builds from v1.29.0, vLLM, Cactus, OpenVINO tooling and ML Kit send telemetry by default. "Local" is therefore not "offline" until it is configured and validated (08, 10b).

### Limitations and open questions

- **Open evidence items, carried unresolved:**
  - Sortformer weight licence: conflicting sources (WS08 COM-F07).
  - FlexML runtime and AMD `.rai` cache licences: not independently verified (WS08 COM-F17).
  - CHiME-6 licence conflict (WS07 C13).
  - Aggregation method of the ETH study's 11.2% overall DER: unverifiable (WS05 NUM-09).
  - California PC 632 primary text not retrieved (WS06 COM-F12).
  - Picovoice Cobra engine terms (WS06 COM-F16).
  - NVIDIA licence drift across CC BY-NC, CC BY, the NVIDIA Open Model License and OpenMDW-1.1.
  - pyannote 4.x telemetry on by default.
  - The Reson8 price conflict.
  - The lifecycle dates in §6.
- **Not all review stages are done.** The specification's independent review stages (§17) and the verification of this report against the results files are recorded in [12-verification-report.md](12-verification-report.md). Read that document's status before treating this summary as final.
- **Some generated rows look wrong; they are reported, not changed.**
  - The "Primary source" column in several generated rows of `drafts/generated/lb-*.md` points at another model's page. Examples: Scribe v3 cites MOSS-Transcribe-Diarize; Granite Speech 5.0 470M TurboCTC cites Cohere Transcribe 2.0; Parakeet TDT 0.6B v2 and Phi-4-multimodal cite a Voxtral Small URL. This part uses catalogue URLs instead.
  - The phone board ranks Parakeet TDT 0.6B v2 (rank 11) and Qwen3-ASR-0.6B (rank 10), whose catalogue device lists name only a server or a GPU workstation (also raised in 10c).
- **Counting conventions differ slightly across drafts.** This part counts AA rows by the `evaluator` field (1,684, 25.6%). That count matches 07a.
- **Recommendations are not made here.** The decision framework is in Part B of this document (02b); the architecture and model-selection experience are in 10; the prioritised roadmap is in 11.

### Sources used

- **Leaderboards and benchmark harnesses:**
  - Artificial Analysis non-streaming [S-WS01C-132] (also S-WS03-008) and streaming [S-WS01C-079] (also S-WS03-009); internal use only.
  - AssemblyAI benchmarks [S-WS01A-035] (also S-WS03-031, S-WS05-028).
  - Open ASR Leaderboard paper v4 [S-WS02-001] (also S-WS03-011) and dataset leaderboard [S-WS03-018].
  - Coval [S-WS03-026]; WildASR [S-WS03-022]; Pipecat [S-WS03-027]; Picovoice [S-WS03-012].
  - NVIDIA [S-WS05-024], [S-WS05-006]; Argmax OpenBench [S-WS05-018]; pyannote [S-WS05-001]; FluidAudio scorer comparison [S-WS05-032].
  - Whisper paper [S-WS06-005].
- **Terms:** AA Data Platform Terms v1.1 [S-WS03-040]; AA website terms of use [S-WS03-041].
- **Model and lifecycle pages (primary URLs in 4.2 and 4.3):**
  - Cloud models: MAI-Transcribe [S-WS01A-021]; AssemblyAI models [S-WS01A-031]; ElevenLabs speech-to-text [S-WS01A-056]; Zoom Scribe [S-WS01A-088]; Gemini Transcribe Live 1 [S-WS01A-044]; AirCaps [S-WS12ORPHB-001]; OpenAI deprecations [S-WS01A-004].
  - Open-weight models: Nemotron 3 Diarization [S-WS01C-076]; Nemotron 3.5 ASR Streaming [S-WS01C-023]; Whisper large-v3-turbo [S-WS01C-020]; Whisper medium [S-WS11OPEN1-005]; Moonshine Base [S-WS09-167]; Phonon-2 [S-WS08-096].
- **Programme data:** `data/model-catalog.json`, `data/model-benchmarks.csv`, `data/source-registry.csv`, `data/merge-report.md`, `data/scoring/results.json`, `data/scoring/results-noaa.json`, `data/scoring/wiring-decisions.md`, `data/scoring/tables/decisions-applied.md`, `data/reconcile/identity-and-conflicts-summary.md`, [01-research-plan.md](01-research-plan.md).
