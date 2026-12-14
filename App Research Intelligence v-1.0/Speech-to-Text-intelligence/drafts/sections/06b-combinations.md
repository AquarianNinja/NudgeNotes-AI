# 15 — Recommended ASR and Diarization Combinations

## Key findings

- **No published measurement pairs the leading ASR on any board with the leading diarizer.** The measured pipelines are NVIDIA-run (DiCoW v3.3 and Multitalker-Parakeet with Nemotron 3 Diarization), challenge baselines, WhisperX in a Microsoft report, and AssemblyAI-run service tables. Every other combination here is labelled a proposed architecture (untested).
- **The diarizer moves accuracy more than the ASR does.** The same DiCoW v3.3 ASR scores tcpWER 17.06 on AMI-SDM with Nemotron 3 Diarization and 30.11 with Sortformer v2.1 (B-WS05-166, -158); Multitalker-Parakeet scores 21.18 against 34.13 (B-WS05-146, -142). NVIDIA-reported, Tier B, 5 s collar.
- **A board's top ASR is not automatically a pipeline part.** AirCaps AI Live-1 is rank 1 of 48 (rank 2 of 34 without AA) on `cloud-realtime`, but its API refuses diarization.
- **Cloud scenarios default to integrated services** (AssemblyAI-STT-3.7, ElevenLabs Scribe v2, Meta Muse) because they are the only cloud options with speaker-attributed error rates. Those rates come from tables run by a competitor (Tier C), so evidence confidence is Medium at best.
- **Local scenarios favour Nemotron 3 Diarization with its documented ASR partners** (English or 32 locales, up to 8 speakers, NVIDIA-reported). Mobile combinations are untested and rated Low.
- **For noisy rooms, a multichannel front-end is the only strongly evidenced lever** (NOTSOFAR-1 winner 10.8 against 22.2 tcpWER, a research system), while denoising before ASR is not recommended.
- **Recordings longer than about one hour, meetings above 8 speakers and code-switched meetings have no speaker-attributed measurement.** Choose by documented speaker caps and single-pass limits.
- **Anonymous diarization still computes speaker embeddings.** Local pipelines keep them on the device; cloud retention and training defaults differ and are listed for every scenario.

## Scope and evidence base

Eleven scenarios, one or two combinations each, with compatibility, benefits, resources, timestamp alignment, privacy, limitations and evidence confidence. Board ranks come from the scoring output (with and without Artificial Analysis); other figures are published numbers with their evaluator and tier (A independent reproducible benchmark, B peer-reviewed or independently documented evaluation, C official documentation or vendor-reported, D community reports). This programme ran no benchmark, installation, device test or security audit. Source: Artificial Analysis (artificialanalysis.ai) rows are internal use only and no recommendation depends on them.

## 1. How to read this section

**Three kinds of combination.** The table below fixes the vocabulary used in every scenario. A combination is only called *measured* when a speaker-attributed error rate (cpWER, tcpWER or cpCER) exists for that same pipeline or service; every other pairing is labelled **proposed architecture (untested)**, as spec §14 requires. This programme ran no benchmark, installation, device test or security audit: all numbers are published figures with their evaluator and tier.

| Pattern | What it is | Example | Evidence label used |
|---|---|---|---|
| **Integrated service** | One API returns words and speaker labels | AssemblyAI-STT-3.7 with `speaker_labels` | `M-service` if a speaker-attributed WER exists for the service, otherwise `proposed` |
| **Composite pipeline** | An ASR model and a separate diarizer joined on timestamps (plus VAD and, where word times are missing, forced alignment) | Whisper large-v3-turbo + pyannote community-1 | `M-pipeline` only if that exact pair was scored; otherwise `proposed` |
| **Diarization-conditioned or joint model** | The ASR consumes speaker activity, or one model emits words and speakers | DiCoW v3.3 + Nemotron 3 Diarization; VibeVoice-ASR | `M-pipeline` / `M-service` where scored |

```mermaid
flowchart LR
  A[Raw audio: 16 kHz mono plus per-channel tracks] --> V[VAD gate: decide where to decode]
  A --> D[Diarizer: speaker turns or frame activity]
  V --> S[ASR: words and times]
  S --> AL[Forced alignment where word times are missing or coarse]
  AL --> J[Word-to-speaker join: exclusive turns, overlap flag]
  D --> J
  D -. speaker activity .-> T[Diarization-conditioned ASR]
  A --> T
  A --> I[Integrated service or joint model]
  J --> O[Speaker-attributed transcript]
  T --> O
  I --> O
  O --> R[Chunk and label reconciliation for long recordings]
```

**Board evidence.** Every scenario starts with a table generated from `data/scoring/results.json` and `results-noaa.json` by a script, not typed: rank, score, coverage, confidence, rank range and the rank in the no-Artificial-Analysis variant. The last column names the scoring criteria whose evidence includes Artificial Analysis (AA) rows. Source for those criteria: Artificial Analysis (artificialanalysis.ai); AA rows are internal-use only under AA's data terms (`data/scoring/wiring-decisions.md`), so no recommendation below rests on an AA-dependent rank alone, and nothing here may become a product preset or default on AA numbers without AA's written consent. "Provisional" means coverage below 70% or an identity that is not officially verified; provisional models are not ranked against the table.

**Other conventions.**

- Ranks name the board (`cloud-batch`, `diarization` and so on), because a model can be ranked differently on each. Full tables: deliverables 03b, 04, 05, 06a, 07b.
- A model's rank on the *diarization* board mixes dedicated diarizers with ASR services that have built-in diarization. It measures diarization, not transcript quality.
- Tiers follow the programme brief: A independent and reproducible; B peer-reviewed or independently documented; C vendor or official documentation; D community. A vendor running a comparison that includes its own product stays Tier C and is flagged.
- Speaker-attributed error rates are **not comparable across protocols**: NVIDIA's tcpWER rows use a 5 s collar and the CHiME-8 normaliser; NOTSOFAR organiser scores are per-session means; the Microsoft MeetEval rows do not state the collar; AssemblyAI's cpWER rows state no collar or overlap rule. Each figure below carries its benchmark id so the conditions can be read in `data/model-benchmarks.csv`.
- Costs are list prices from the scoring price tables (effective USD per audio hour, diarization surcharge included where sold separately; see `drafts/generated/tco-batch.md` and `tco-stream.md`). They exclude discounts, free tiers, taxes and engineering cost.

**Diarizer components that recur in the scenarios.** Facts are from the catalog records and the cited documentation; ranks are on the `diarization` board.

| Diarizer | Type and licence | Speakers | Latency / mode | Notes that matter for pairing | Primary URL |
|---|---|---|---|---|---|
| Nemotron 3 Diarization (`nvidia/nemotron-3-diarization`) | Open weights, OpenMDW-1.1, commercial use yes | 8 | One model for streaming (0.32 / 0.64 / 1.04 s buffers) and offline-style (30.4 s) | Overlap-aware frame-level output; about 99M parameters; no maximum duration (chunked streaming); official NVIDIA pairing guide for streaming ASR | https://huggingface.co/nvidia/Nemotron-3-Diarization |
| Streaming Sortformer 4spk v2.1 (`nvidia/diar_streaming_sortformer_4spk-v2.1`) | Open weights, NVIDIA Open Model License (v2 was CC-BY-4.0, so licence drift between versions) | 4 | Streaming, 1.04 s or 30.4 s configurations | Degrades from 5 speakers; the FluidAudio Core ML copy carries conflicting licence tags (WS08 COM-F07, unresolved) | https://huggingface.co/nvidia/diar_streaming_sortformer_4spk-v2.1 |
| pyannote community-1 (`pyannote/speaker-diarization-community-1`) | Open weights, CC-BY-4.0, gated Hugging Face download | No documented cap (clustering) | Offline only | Telemetry on by default in pyannote.audio 4.x (set `PYANNOTE_METRICS_ENABLED=0`); mono 16 kHz; offline loading from a local clone is documented | https://huggingface.co/pyannote/speaker-diarization-community-1 |
| pyannoteAI Precision-3 (`pyannoteai/precision-3`) | Proprietary cloud API, opt-in `model='precision-3'` | No documented cap | Batch | Exclusive diarization with frame-level speech, crosstalk and speaker probabilities; list price EUR 0.112 per hour (about USD 0.121); outputs kept 24 h, uploads deleted within 48 h; vendor says it does not train on customer audio | https://www.pyannote.ai/blog/precision-3 |
| LS-EEND (`fluidinference/ls-eend-coreml`) | MIT code and Core ML conversion; real-data checkpoints adapted on LDC data (dataset-terms caveat) | 8 (paper), 10 (FluidAudio) | Streaming, 100 ms updates | Research lifecycle; Apple platforms | https://huggingface.co/FluidInference/ls-eend-coreml |
| sherpa-onnx diarization (`k2-fsa/sherpa-onnx-speaker-diarization`) | Runtime; pyannote segmentation-3.0 (MIT) plus a speaker-embedding model chosen by the integrator | No documented cap | Offline (its stream API runs offline diarization) | No published DER; the Rev Reverb segmentation option is non-commercial; embedding-model licences not re-verified | https://k2-fsa.github.io/sherpa/onnx/speaker-diarization/index.html |
| Picovoice Falcon (`picovoice/falcon`) | Proprietary SDK, AccessKey | Not stated | Offline inference | About 0.1 GB RAM; AccessKey is validated online, so it is not air-gap capable; overlap handling is unevidenced; accuracy evidence is vendor-run on English VoxConverse | https://picovoice.ai/docs/falcon/ |
| DiariZen large-s80 v2 (`but-fit/diarizen-wavlm-large-s80-md-v2`) | Open weights, **CC-BY-NC-4.0: not usable commercially** | No cap | Offline | Research use only | https://huggingface.co/BUT-FIT/diarizen-wavlm-large-s80-md-v2 |

## 2. End-to-end pipeline measurements that exist

Spec §14 forbids assuming that the best ASR model plus the best diarizer is the best pipeline. The programme found **no published measurement of the leading ASR from any board paired with the leading diarizer**. What exists is below. "MHM" is the headset-mix condition as labelled in the source rows; "SC" is single-channel distant, "SDM" a single distant microphone. All speaker-attributed error rates are percentages, lower is better.

### 2.1 Composite and diarization-conditioned pipelines (named ASR plus named diarizer)

| Pipeline | Data | Metric | Result | Oracle-diarization ceiling | Evaluator and tier | Benchmark ids |
|---|---|---|---|---|---|---|
| DiCoW v3.3-large + **Nemotron 3 Diarization (soft)** | AMI-SDM / NOTSOFAR-1 SC / AMI-MHM / NOTSOFAR-1 MHM | tcpWER | **17.06 / 18.95 / 12.35 / 10.30** | 15.27 / 15.45 / 11.72 / 8.78 | NVIDIA, developer-reported, B | B-WS05-166, -168, -165, -167; ceiling B-WS05-150, -152, -149, -151 |
| DiCoW v3.3-large + DiariZen | same four | tcpWER | 19.32 / 25.63 / 15.17 / 18.57 | not given | NVIDIA, B | B-WS05-154, -156, -153, -155 |
| DiCoW v3.3-large + Sortformer v2.1 | same four | tcpWER | 30.11 / 42.56 / 18.17 / 30.14 | not given | NVIDIA, B | B-WS05-158, -160, -157, -159 |
| Multitalker-Parakeet (1.12 s) + **Nemotron 3 Diarization** | same four | tcpWER | 21.18 / 31.65 / 13.84 / 18.68 | 17.79 / 26.34 / 12.66 / 16.86 | NVIDIA, B | B-WS05-146, -148, -145, -147; ceiling B-WS05-138, -140, -137, -139 |
| Multitalker-Parakeet (1.12 s) + Sortformer v2.1 | same four | tcpWER | 34.13 / 51.35 / 18.64 / 35.59 | not given | NVIDIA, B | B-WS05-142, -144, -141, -143 |
| NOTSOFAR-1 official baseline (CSS front-end + Whisper + NeMo diarization) | NOTSOFAR-1 eval, single-channel / multi-channel track | tcpWER (per-session mean) | 41.4 / 28.3 | n/a | Challenge organisers (Microsoft), **A** | B-WS05-854, -856 |
| NOTSOFAR-1 winner (USTC-NERCSLIP; Whisper large-v3 back-end adapted in-domain; a research system, not a product) | same | tcpWER (per-session mean) | 22.2 / 10.8 | n/a | Challenge organisers, **A** | B-WS05-853, -855; oracle-GSS back-end ablation on dev B-WS06-057 |
| CHiME-8 DASR NeMo baseline (WPE + GSS + 0.6B Conformer transducer + NeMo diarization) | CHiME-6 dev / NOTSOFAR-1 dev | tcpWER | 56.5 / 61.0 | n/a | CHiME-8 organisers, B | B-WS06-345, -346 |
| WhisperX (faster-whisper + wav2vec2 alignment + pyannote; version and diarizer revision not stated) | AMI-IHM / AMI-SDM / AliMeeting / AISHELL-4 | DER and **WER** (not cpWER) | DER 18.27 / 23.05 / 35.53 / 14.55; WER 24.12 / 39.65 / 36.62 / 29.69 | n/a | Microsoft Research, third-party run in the VibeVoice report, B | B-WS05-354/355, -356/357, -358/359, -352/353 |
| DiarizationLM-8B text post-correction on a USM + turn-to-diarize front-end | Fisher / CALLHOME | cpWER before then after | 21.19 then 18.37 / 24.39 then 23.57 | n/a | Google, self-reported, C | B-WS05-818 to -824 |
| DiarizationLM-Gemma-4-E4B-v2 on a USM front-end | Fisher / CALLHOME / AMI / ICSI | cpWER | 17.63 / 21.03 / 39.54 / 43.28 | n/a | model-card author, self-reported, C | B-WS05-807, -810, -816, -813 |

### 2.2 Integrated services and joint models (one product, words and speakers)

| System | Data | Metric | Result | Evaluator and tier | Benchmark ids |
|---|---|---|---|---|---|
| AssemblyAI-STT-3.7 / ElevenLabs Scribe v2 / Amazon Transcribe / Speechmatics Enhanced / Gladia Solaria-1 | Batch, mean over AMI, CallHome, DiPCo, NOTSOFAR-1 | cpWER | 24.22 / 26.41 / 32.02 / 33.67 / 36.51 | AssemblyAI ran the comparison and ranks itself first: **C, conflict of interest** | B-WS05-752, -756, -766, -762, -764 |
| Meta Muse Voice Transcribe 1.0 / Universal-3.6 Pro (streaming) / Resonant-1 / Speechmatics Enhanced / Azure | Streaming, mean over CALLHOME-40, AMI-24, DiPCo | cpWER | 24.23 / 30.92 / 34.32 / 37.14 / 40.95 | AssemblyAI-run, **C, conflict of interest** | B-WS05-642, -652, -662, -682, -672 |
| AssemblyAI-STT-3.7-Realtime (beta streaming diarization) | Five meeting and call sets, 466 recordings, 83 h | cpWER | 24.25 | AssemblyAI, vendor-reported, C | B-WS01A-009 |
| MAI-Transcribe-2 / Zoom Scribe Pro / AssemblyAI-STT-3.7 / ElevenLabs Scribe v3 / Scribe v2 | AA Diarization Index set, diarization on, English | cpWER (equal mean of speaker bands) | 7.397 / 7.568 / 7.974 / 8.103 / 8.361 | Artificial Analysis, B; **internal use only** | B-WS03-1676, -1677, -1678, -1680, -1681 |
| Nemotron 3.5 Transcribe 30B-A4B (joint, prompt-driven speaker tags) | AMI-SDM / NOTSOFAR-1 SC / CALLHOME CH109 / mean of four corpora | cpWER | 17.34 / 25.91 / 11.5 / 15.80 | NVIDIA model card, C; AMI is in its training-source list | B-WS02-047, -048, -049, B-WS01C-019 |
| VibeVoice-ASR (8.67B joint model, single pass up to 60 min) | AMI-IHM / AMI-SDM / MLC-SLM 2025 (11 languages, average) | cpWER | 20.41 / 28.82 / 14.81 | Microsoft Research, developer-reported, B; possible MLC-SLM train/test overlap not disclosed | B-WS05-337, -341, -349 |

Source: Artificial Analysis (artificialanalysis.ai), internal use only, for the AA row above; it is not repeated in any recommendation as a deciding figure.

### 2.3 What the measurements say about pairing

1. **The diarizer is the largest lever on speaker-attributed WER, and it is not always the one with the best standalone ranking.** The same DiCoW v3.3 ASR scores 17.06 on AMI-SDM with Nemotron 3 (soft), 19.32 with DiariZen and 30.11 with Sortformer v2.1; Multitalker-Parakeet moves from 21.18 to 34.13 on the same data when only the diarizer changes. The spread is 13 points on a 4-speaker meeting set.
2. **A good pairing closes most of the gap to oracle diarization.** DiCoW + Nemotron 3 (soft) is 1.79 points above its oracle ceiling on AMI-SDM and 3.50 on NOTSOFAR-1 SC (differences computed here from the rows above).
3. **Lower DER does not guarantee lower tcpWER.** The NOTSOFAR-1 summary reports that the winning system had the worst dev-set DER (14.19, against 7.9 to 10.4 for rivals) and still won on tcpWER (S-WS05-059). Choose diarizers on cpWER/tcpWER of the pipeline, not on DER alone.
4. **The one front-end effect that is measured is multichannel input.** The NOTSOFAR-1 multichannel track cuts tcpWER by about half for the winner (10.8 against 22.2) and by about a third for the baseline (28.3 against 41.4). The CHiME-8 NeMo baseline, which adds WPE and GSS, still scores 56.5 and 61.0 on dev sets, so a front-end does not compensate for a weak back-end.
5. **Text-level post-correction helps two-speaker telephony, not far-field meetings.** DiarizationLM-8B lowers Fisher cpWER from 21.19 to 18.37; the CHiME reviews found LLM post-processing marginal at high cost for far-field meetings (S-WS05-058).
6. **Cloud services are measured mostly by a competitor.** Every cloud cpWER row used in scenarios 4.1 to 4.3 and 4.8 comes from an AssemblyAI-run table (Tier C, conflict of interest) or from AA (internal use). No independent third party has published cpWER for the services recommended in 4.1 to 4.3.

## 3. Summary across the 11 scenarios

Status codes: `M-service` and `M-pipeline` mean a speaker-attributed WER exists for that service or pair (ids in section 2); `proposed` means **proposed architecture (untested)**. "Confidence" is the evidence confidence for the combination as a whole, not for its parts: High would need an independent, reproducible measurement of the same pipeline on meeting audio, and no scenario reaches it.

| # | Scenario | Combination A (primary) | Status | Combination B (alternative) | Status | Where the audio goes | Confidence A / B |
|---|---|---|---|---|---|---|---|
| 1 | Premium cloud batch | AssemblyAI-STT-3.7 with native speaker labels | `M-service` (vendor-run, Tier C) | Best word-timestamp batch ASR + pyannoteAI Precision-3, joined on word times | `proposed` | Cloud (A one vendor, B two) | Medium / Low |
| 2 | Budget cloud batch | ElevenLabs Scribe v2 with `diarize=true` | `M-service` (vendor-run, Tier C) | Hosted Whisper large-v3-turbo + Nemotron 3 Diarization or pyannote community-1 run by the app | `proposed` | A cloud; B ASR host plus local or own GPU | Medium / Low |
| 3 | Premium real-time cloud | Meta Muse Voice Transcribe 1.0, diarization mode | `M-service` (vendor-run, Tier C) | Zoom Scribe Pro Live with diarization, then a batch re-diarization of the local recording | `proposed` | Cloud | Medium / Low |
| 4 | Ultra-low-latency live | Multitalker-Parakeet (1.12 s) + Nemotron 3 Diarization | `M-pipeline` (NVIDIA, Tier B) | Nemotron 3.5 ASR Streaming + Nemotron 3 Diarization (NVIDIA-documented pairing, no accuracy figure) | `proposed` | Fully local (NVIDIA GPU) | Medium / Low |
| 5 | Fully offline mobile | Apple: FluidAudio with Phonon-2 or Parakeet-TDT v3 + Nemotron 3 Diarization or LS-EEND (Core ML) | `proposed` | Android: sherpa-onnx with Moonshine-base or Whisper-small + pyannote segmentation-3.0 and embeddings | `proposed` | Fully local | Low / Low |
| 6 | Fully offline desktop | WhisperX-style: faster-whisper + forced alignment + pyannote community-1 | `M-pipeline` for DER and WER only (Tier B) | Parakeet-TDT v3 or Phonon-2 + Nemotron 3 Diarization | `proposed` | Fully local | Medium / Low |
| 7 | High-end local workstation | DiCoW v3.3-large + Nemotron 3 Diarization (soft) | `M-pipeline` (NVIDIA, Tier B) | VibeVoice-ASR single pass (≤60 min) | `M-service` (Microsoft, Tier B) | Fully local | Medium / Medium |
| 8 | Noisy conference room | Single distant mic: DiCoW v3.3 + Nemotron 3 Diarization (soft); with an array add multi-channel front-end | `M-pipeline` for the single-mic case; front-end `proposed` | AssemblyAI-STT-3.7 batch on the raw single-channel track | `M-service` (vendor-run, Tier C) | A local; B cloud | Medium / Low |
| 9 | Multilingual meetings | ElevenLabs Scribe v2 with `diarize=true` (AssemblyAI-STT-3.7 as alternate host) | `M-service` for English and an Indic set only | Whisper large-v3 or Qwen3-ASR-1.7B + a language-agnostic diarizer (Nemotron 3, community-1 or Precision-3) | `proposed` | A cloud; B local | Low / Low |
| 10 | Long-duration recordings | One batch request to AssemblyAI-STT-3.7 or Scribe v2 (service chunks and keeps labels consistent) | `M-service` on short sets only | VAD-chunked Parakeet-TDT v3 + session-level Nemotron 3 or community-1, per-segment alignment, overlap reconciliation | `proposed` | A cloud; B local | Low / Low |
| 11 | High-speaker-count meetings | ElevenLabs Scribe v2 or v3 native diarization (32-speaker cap) | `M-service` on the four test sets only (no row above 8 speakers) | Any word-timestamp ASR + a clustering diarizer with no cap (community-1, Precision-3) | `proposed` | A cloud; B local or cloud | Low / Low |

**Decision rules that follow from the table**

- Prefer an integrated service or a measured pairing over a hand-built join, because the join is where speaker labels and word times drift apart (section 5).
- The rank-1 model on a board is not automatically the ASR half of the pipeline. Example: AirCaps AI Live-1 is rank 1 of 48 (rank 2 of 34 without AA) on `cloud-realtime`, but its API refuses diarization and suppresses background voices by default (4.3).
- Choose the diarizer by the pipeline measurement where one exists: the same DiCoW ASR moves by 13 tcpWER points across NVIDIA's own diarizers (2.3).
- Any automatic fallback from a local combination to a cloud one needs explicit user authorization (spec §15); the "where the audio goes" column is the disclosure that prompt must carry.

## 4. Scenario recommendations

Each scenario gives the board evidence, the reasoning, then a two-column table for the two recommended combinations. Cells are compact: figures carry benchmark ids, and the last row lists the primary URLs. Board ranks in prose are generated from the scoring output; board position is context, not a verdict, because boards score single models and not pairings.

### 4.1 Premium cloud batch

| Board | Model | Rank | Score (0–10) | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Flags and Artificial Analysis dependence |
|---|---|---|---|---|---|---|---|---|
| cloud-batch | `assemblyai/assemblyai-stt-3-7` | 2 of 60 | 8.16 | 100% | Medium (0.61) | 1–3 | 1 | —; AA-dependent: accuracy, attribution, speed |
| diarization | `assemblyai/assemblyai-stt-3-7` | 9 of 38 | 5.51 | 100% | Medium (0.62) | 8–15 | 8 | —; AA-dependent: consistency, meeting_der |
| cloud-batch | `elevenlabs/scribe_v2` | 3 of 60 | 8.04 | 100% | Medium (0.61) | 2–4 | 2 | —; AA-dependent: accuracy, attribution, speed |
| diarization | `elevenlabs/scribe_v2` | 21 of 38 | 4.04 | 100% | Medium (0.62) | 19–23 | 17 | —; AA-dependent: consistency, meeting_der |
| diarization | `pyannoteai/precision-3` | 5 of 38 | 6.57 | 100% | High (0.72) | 3–6 | 4 | —; AA-dependent: — |
| cloud-batch | `microsoft/mai-transcribe-2.5` | 1 of 60 | 8.54 | 75% | Medium (0.55) | 1–2 | provisional | unknown; AA-dependent: accuracy, attribution, speed |
| diarization | `microsoft/mai-transcribe-2.5` | 26 of 38 | 3.49 | 100% | High (0.72) | 24–30 | provisional | unknown; AA-dependent: consistency, meeting_der |

*Source: Artificial Analysis (artificialanalysis.ai), internal use only, supplies the criteria named as AA-dependent; the no-AA rank column leaves them out.*

No default is based on the AA-dependent criteria. The board's rank 1, `microsoft/mai-transcribe-2.5`, is not recommended as the basis of a default: its accuracy sub-score rests on AA rows, its lifecycle is unknown, and its coverage is incomplete. The no-AA variant orders AssemblyAI-STT-3.7 first and ElevenLabs Scribe v2 second, which is the order used below.

| Attribute | **A. AssemblyAI-STT-3.7 with native speaker labels** (`M-service`) | **B. Best word-timestamp batch ASR + pyannoteAI Precision-3** (`proposed`: untested pairing) |
|---|---|---|
| Evidence status | Vendor-run cpWER mean 24.22 over AMI, CallHome, DiPCo and NOTSOFAR-1 (B-WS05-752, Tier C; AssemblyAI ran the table and ranks itself first). Per set: AMI 21.6, CallHome 15.9, DiPCo 28.1, NOTSOFAR-1 31.2 (B-WS03-4492 to -4495). AA diarization-index cpWER 7.974 (Source: Artificial Analysis (artificialanalysis.ai), B-WS03-1678, internal use only). Board: rank 2 of 60 (rank 1 of 29 without AA) on `cloud-batch`. | No pair measurement. Component evidence for Precision-3: pyannoteAI self-reported DER AMI-IHM 10.7 and AMI-SDM 13.5 (B-WS05-892, -893, Tier C, scoring conditions not stated), but the Argmax OpenBench harness measured 30.0 and 32.0 on the forced-alignment AMI references (B-WS05-477, -479, Tier B) against 9.0 and 11.0 for Nemotron 3 Diarization (B-WS05-552, -554, Tier C). Board: rank 5 of 38 (rank 4 of 21 without AA) on `diarization`. |
| Compatibility | One call: `speaker_labels`, with `speakers_expected` or min/max speaker hints (hard bounds: extra speakers are merged into existing labels). Speaker cap depends on duration: no limit 0 to 2 min, 10 for 2 to 10 min, 30 above 10 min. US and EU regions only. Up to 10 h and 5 GB by URL (2.2 GB by upload). | ASR half: any model that returns word start and end times (AssemblyAI with diarization off, Scribe v2, hosted Whisper). Precision-3 is opt-in on the API (`model='precision-3'`; Precision-2 remains the default) and returns exclusive diarization, so each word maps to one turn. WS05 also records that pyannoteAI can itself run Parakeet-TDT v3 or faster-whisper large-v3-turbo as the transcription step (S-WS05-021 and WS05 section 4.5; not re-verified). |
| Expected benefits | Word times and speaker labels come from one vendor, so there is no cross-vendor clock drift. BYOK is supported. | The ASR can be swapped without touching diarization. Precision-3 exposes frame-level speech, crosstalk and speaker probabilities that can feed an overlap flag. |
| Resource requirements | Cloud only. List USD 0.21 per hour plus 0.02 for diarization (scored 0.230). | Cloud only. List prices sum to roughly USD 0.33 per hour (0.21 for ASR plus about 0.121 for Precision-3, which is EUR 0.112); two network round trips. |
| Timestamp alignment | Word-level times with a speaker per word; no forced alignment is needed. | Join ASR word times to Precision-3 exclusive turns by maximum overlap (section 5). Precision-3 reports segment-level times; no forced alignment is needed if the ASR gives word times. |
| Privacy implications | Audio is uploaded; uploads are deleted within 24 to 48 h and transcripts kept 30 days by default (TTL configurable). Training use is a Model Improvement Program with an implied opt-out for paid accounts. Labels are anonymous. | Audio goes to two vendors. pyannoteAI keeps outputs 24 h, deletes `media://` uploads within 48 h and states it does not train on customer audio. Batch jobs run in any region by default (may be processed outside the EEA); select the EU region. Voiceprint identification is a separate biometric feature and needs explicit consent (WS05 section 2.1, not legal advice). |
| Limitations | Evidence is vendor-run (Tier C). The pre-recorded ids `universal-3-5-pro` and `universal-3-pro` are deprecated from 2026-11-17, so STT-3.7 is the live id. Overlap handling is only weakly evidenced. | Lower DER does not guarantee lower tcpWER (section 2.3, item 3). The two DER sources above disagree about Precision-3 by a factor of about three because the reference convention differs; no protocol-matched comparison exists. |
| Evidence confidence | **Medium** | **Low** (components Medium, pair untested) |
| Primary URLs | https://www.assemblyai.com/llms/models.md ; https://www.assemblyai.com/benchmarks | https://www.pyannote.ai/blog/precision-3 ; https://www.pyannote.ai/pricing |

**Alternate host for A.** ElevenLabs Scribe v2 (`diarize=true`, up to 32 speakers, up to 15 h and 5 GB per file, USD 0.20 per hour list) is rank 3 of 60 (rank 2 of 29 without AA) on `cloud-batch` and rank 21 of 38 (rank 17 of 21 without AA) on `diarization`. Its vendor-run cpWER mean is 26.41 (B-WS05-756, Tier C, competitor-run). Self-serve content may be used for training by default and Zero Retention Mode is limited to select enterprise customers, which weighs against it for sensitive recordings.

### 4.2 Budget cloud batch

| Board | Model | Rank | Score (0–10) | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Flags and Artificial Analysis dependence |
|---|---|---|---|---|---|---|---|---|
| value-cloud | `openai/whisper-large-v3-turbo` | 1 of 47 | 7.91 | 100% | High (0.69) | 1–1 | 1 | —; AA-dependent: accuracy |
| cloud-batch | `openai/whisper-large-v3-turbo` | 19 of 60 | 6.65 | 85% | Medium (0.61) | 8–30 | 5 | —; AA-dependent: accuracy, speed |
| value-cloud | `elevenlabs/scribe_v2` | 6 of 47 | 6.30 | 100% | Medium (0.60) | 3–9 | 5 | —; AA-dependent: accuracy |
| value-cloud | `assemblyai/assemblyai-stt-3-7` | 11 of 47 | 6.02 | 100% | Medium (0.60) | 7–14 | 6 | —; AA-dependent: accuracy |
| diarization | `nvidia/nemotron-3-diarization` | 1 of 38 | 8.25 | 100% | Medium (0.60) | 1–1 | 1 | —; AA-dependent: — |
| diarization | `pyannote/speaker-diarization-community-1` | 8 of 38 | 5.78 | 100% | Medium (0.60) | 8–11 | 9 | —; AA-dependent: — |

*Source: Artificial Analysis (artificialanalysis.ai), internal use only, supplies the criteria named as AA-dependent; the no-AA rank column leaves them out.*

Whisper large-v3-turbo leads the value board, but its value rank is cost-driven: its accuracy and attribution sub-scores are modest and Whisper has no native diarization, so a budget pipeline needs a separate diarizer. Recorded ranks: value board rank 1 of 47 (rank 1 of 21 without AA), performance board rank 19 of 60 (rank 5 of 29 without AA).

| Attribute | **A. ElevenLabs Scribe v2 with `diarize=true`** (`M-service`) | **B. Hosted Whisper large-v3-turbo + a diarizer run by the app** (`proposed`: untested pairing) |
|---|---|---|
| Evidence status | Vendor-run cpWER mean 26.41 (B-WS05-756, Tier C, competitor-run); per set AMI 25.4, CallHome 14.2, DiPCo 34.3, NOTSOFAR-1 31.7 (B-WS03-4497 to -4500). Value board: rank 6 of 47 (rank 5 of 21 without AA). | No pair measurement. Components: Nemotron 3 Diarization is rank 1 of 38 (rank 1 of 21 without AA) and community-1 is rank 8 of 38 (rank 9 of 21 without AA) on `diarization`. Whisper hallucination on non-speech is measured (B-WS06-060, B-WS06-061). |
| Compatibility | One endpoint; `diarize=true`; `num_speakers` up to 32 (stated for the endpoint and on the capability page for Scribe v3, not per model); word timestamps; up to 15 h and 5 GB per file. | Whisper turbo is offered by several hosts (Cloudflare Workers AI, Groq); Groq direct upload is capped at 25 MB, larger files go by URL. Diarizer runs on the user's machine or own GPU: Nemotron 3 (up to 8 speakers, commercial-safe licence, GPU) or community-1 (no documented cap, CC-BY-4.0, gated download). Add VAD gating, because Whisper hallucinates on silence. |
| Expected benefits | The lowest-priced integrated option with measured speaker-attributed accuracy; 90+ languages. | Lowest list cost: scored USD 0.031 per hour for the ASR (Cloudflare; Groq lists 0.04), plus diarizer compute (community-1 is about 31 s of H100 time per audio hour, vendor-reported). Speaker embeddings never leave the machine. |
| Resource requirements | Cloud; USD 0.20 per hour list; the diarization surcharge is not published. | Cloud ASR plus a local diarizer: Nemotron 3 offline throughput is 1,340 to 15,113 times real time depending on batch size and compilation (vendor-reported, RTX PRO 5000). |
| Timestamp alignment | Word-level times with speaker labels. | Word times from the host where exposed (verify per host); join to exclusive turns as in section 5; cut long files with overlap because of the 30 s Whisper window. |
| Privacy implications | Self-serve content may be used for training by default; Zero Retention Mode only for select enterprise accounts. | Audio goes to the ASR host only. Cloudflare states zero data retention for standard inference and no training on customer content. Groq does not retain by default but keeps reliability and abuse logs up to 30 days unless zero data retention is enabled. Diarization stays local. pyannote 4.x telemetry must be disabled (`PYANNOTE_METRICS_ENABLED=0`). |
| Limitations | Evidence is competitor-run; the training default is the main privacy cost. | Hosted Whisper sits well below the integrated services on the performance board; hallucination risk on silence (words on 61.9% of 42 pure room-tone clips for large-v3, B-WS06-060); Nemotron 3 caps at 8 speakers. |
| Evidence confidence | **Medium** | **Low** |
| Primary URLs | https://elevenlabs.io/docs/capabilities/speech-to-text ; https://elevenlabs.io/docs/api-reference/speech-to-text/convert | https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/ ; https://console.groq.com/docs/speech-to-text ; https://huggingface.co/nvidia/Nemotron-3-Diarization ; https://huggingface.co/pyannote/speaker-diarization-community-1 |

AssemblyAI-STT-3.7 is the next integrated option if training-use terms matter more than price (value board rank 11 of 47 (rank 6 of 21 without AA); scored USD 0.230 per hour with diarization).


### 4.3 Premium real-time cloud

| Board | Model | Rank | Score (0–10) | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Flags and Artificial Analysis dependence |
|---|---|---|---|---|---|---|---|---|
| cloud-realtime | `meta/muse-voice-transcribe-1.0` | 3 of 48 | 7.31 | 90% | High (0.68) | 1–5 | 6 | —; AA-dependent: accuracy, latency |
| diarization | `meta/muse-voice-transcribe-1.0` | 18 of 38 | 4.75 | 100% | High (0.72) | 12–19 | provisional | —; AA-dependent: consistency, meeting_der |
| cloud-realtime | `zoom/zoom-scribe-en-pro` | 2 of 48 | 7.45 | 90% | High (0.68) | 1–4 | 3 | —; AA-dependent: — |
| diarization | `zoom/zoom-scribe-en-pro` | 19 of 38 | 4.27 | 100% | High (0.72) | 19–21 | provisional | —; AA-dependent: consistency, meeting_der |
| cloud-realtime | `aircaps/aircaps-live-1` | 1 of 48 | 7.59 | 100% | High (0.81) | 1–4 | 2 | —; AA-dependent: — |
| cloud-realtime | `assemblyai/assemblyai-stt-3-7-realtime` | provisional | 6.17 | 35% | Low | — | provisional | no evidence for required criterion accuracy, latency; AA-dependent: — |
| cloud-realtime | `assemblyai/assemblyai-stt-3-7-realtime-agent` | 6 of 48 | 6.92 | 100% | High (0.78) | 5–9 | 7 | —; AA-dependent: accuracy, latency |
| cloud-realtime | `elevenlabs/scribe_v3_live` | 11 of 48 | 6.57 | 100% | High (0.78) | 6–13 | 13 | —; AA-dependent: accuracy, latency |
| diarization | `pyannoteai/live-1` | provisional | 4.47 | 50% | Low | — | provisional | no evidence for required criterion meeting_der; AA-dependent: — |

*Source: Artificial Analysis (artificialanalysis.ai), internal use only, supplies the criteria named as AA-dependent; the no-AA rank column leaves them out.*

The real-time board must be read with care for meetings: `aircaps/aircaps-live-1` is rank 1 of 48 (rank 2 of 34 without AA), yet its API refuses diarization (a start message that asks for diarization or speaker identification is rejected with `invalid_start`) and it suppresses background voices by default, so it cannot attribute speech to speakers. This is the clearest case in the programme of the best ASR not being the best pipeline component. Zoom Scribe Pro is rank 2 of 48 (rank 3 of 34 without AA) on that board without any Artificial Analysis dependence in its criteria, but nothing measures its streaming speaker attribution. Cloud real-time diarization is weak in general: the nine streaming systems that have a vendor-run mean-DER row range from 14.51 for Meta Muse (B-WS05-641) to 41.35 (B-WS05-741), all Tier C and run by a competitor (AssemblyAI).

| Attribute | **A. Meta Muse Voice Transcribe 1.0 (diarization mode)** (`M-service`) | **B. Zoom Scribe Pro Live, then batch re-diarization after the meeting** (`proposed`: the two-stage flow is untested) |
|---|---|---|
| Evidence status | Vendor-run streaming cpWER mean 24.23 (B-WS05-642, Tier C, competitor-run) and DER mean 14.51 (B-WS05-641). Per set: CALLHOME-40 12.54, AMI-24 22.66, DiPCo 26.65, NOTSOFAR-1 35.07 (B-WS05-644, -646, -648, -650). Board: rank 3 of 48 (rank 6 of 34 without AA) on `cloud-realtime`, rank 18 of 38 (provisional without AA) on `diarization`. | No streaming speaker-attributed measurement for Zoom Scribe Pro. The only measurement is the AA batch diarization index (cpWER 7.568; Source: Artificial Analysis (artificialanalysis.ai), B-WS03-1677, internal use only). Board: rank 2 of 48 (rank 3 of 34 without AA) on `cloud-realtime`, rank 19 of 38 (provisional without AA) on `diarization`. |
| Compatibility | `DIARIZATION` is one of three session modes (the others are push-to-talk, the default, and endpointing) on both the file and real-time endpoints. Real-time sessions emit one `speaker` event per turn, labelling the preceding transcript span. File endpoint: at most 10 min and 32 MB per request, WAV only. | Live WebSocket with `config.diarization` (default false); 120 min per session with a 30 s idle timeout; English only (en-US). Labels are `Speaker N`. Zoom advises fewer than 20 speakers; no maximum and no speaker-count hint are documented. Live partial results ("Captions") are a preview feature. The batch pass re-runs the same service or the 4.1 pipeline on the stored recording. |
| Expected benefits | Lowest streaming DER and cpWER among the vendor-run table; 25 languages with code-switching; one vendor for words and labels. | Word-level timestamps in all three modes, so words can be joined to any later diarization result; a longer session than Muse. The post-meeting pass replaces the live labels with a more accurate batch result. |
| Resource requirements | Cloud only; USD 0.18 per hour for streaming and non-streaming alike; BYOK supported. | Cloud only; list USD 0.40 per hour streaming and 0.30 batch, plus a per-minute diarization surcharge (zoom.ai list prices; the credit rate per hour is not independently verified). |
| Timestamp alignment | **Segment-level times only**; a word-to-speaker join is not possible, so the live display attributes whole turns. A post-meeting forced alignment would be needed for word times (section 5). | Word-level; join to speaker spans by overlap (section 5). Live labels are provisional until the batch pass finishes. |
| Privacy implications | Standard mode: content is not used to train Meta models; the standard-mode retention period is not stated in the Model API docs. Zero data retention is offered at price parity (eligibility applies). Audio leaves the device. | Retention and training terms for the AI Services endpoint were not stated in the pages read; treat as unknown and obtain terms before use. Batch transcripts are written to the customer's own storage. Audio leaves the device. |
| Limitations | Sessions end at 60 min with no resume, so a long meeting needs reconnection and label reconciliation (labels are session-scoped, may repeat, and are not verified identities). Evidence is competitor-run. | English only; no streaming diarization accuracy measurement; preview-status captions; retention terms unknown; two billing steps. |
| Evidence confidence | **Medium** (competitor-run, Tier C) | **Low** |
| Primary URLs | https://dev.meta.ai/docs/speech-to-text | https://developers.zoom.us/docs/ai-services/scribe/speech-configuration.md |

**Other options recorded.** AssemblyAI-STT-3.7-Realtime (provisional on `cloud-realtime` (not ranked)) has beta streaming diarization with a vendor-reported cpWER of 24.25 on five undisclosed sets, 466 recordings, 83 h (B-WS01A-009, Tier C); its labels are final at turn end, overlapping speech is assigned to one speaker, the first one or two turns may be misassigned, turns of about a second or less are labelled `PENDING`, `max_speakers` is a hard cap of 10, and diarization adds USD 0.12 per hour on top of 0.30. pyannoteAI Live-1 is a diarization-only stream (up to 8 speakers, up to 5 h per stream, vendor-stated label latency under 300 ms, vendor DIHARD III DER 19.8 in B-WS05-902); whether it returns words was not verified, so pairing it with any streaming ASR is a `proposed` architecture. The Scribe v3 Live id supports real-time diarization (maximum speakers not stated, rank 11 of 48 (rank 13 of 34 without AA)).

### 4.4 Ultra-low-latency live

| Board | Model | Rank | Score (0–10) | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Flags and Artificial Analysis dependence |
|---|---|---|---|---|---|---|---|---|
| local-realtime | `nvidia/nemotron-3.5-asr-streaming-0.6b` | 1 of 7 | 8.27 | 90% | Medium (0.54) | 1–2 | 1 | —; AA-dependent: — |
| local-realtime | `nvidia/multitalker-parakeet-streaming-0.6b-v1` | provisional | 5.32 | 35% | Low | — | provisional | no evidence for required criterion accuracy, latency; AA-dependent: — |
| diarization | `nvidia/nemotron-3-diarization` | 1 of 38 | 8.25 | 100% | Medium (0.60) | 1–1 | 1 | —; AA-dependent: — |
| diarization | `nvidia/diar_streaming_sortformer_4spk-v2.1` | 6 of 38 | 6.57 | 100% | Medium (0.60) | 3–7 | 5 | —; AA-dependent: — |

The recommendation is local, because the lowest-latency path avoids the network and the cloud diarization evidence above is weak. Both combinations use NVIDIA's own pairing guide for Nemotron 3 Diarization (S-WS13TABT09-001, re-read 2026-12-14), which lists exactly two supported streaming-ASR partners and requires mono 16 kHz audio, a shared chunk geometry and a speaker cap of 8. The guide warns not to tune the two models independently, because the diarizer buffer (0.32, 0.64 or 1.04 s) and the ASR context must stay aligned.

| Attribute | **A. Multitalker-Parakeet Streaming 0.6B v1 + Nemotron 3 Diarization** (`M-pipeline`) | **B. Nemotron 3.5 ASR Streaming 0.6B + Nemotron 3 Diarization** (NVIDIA-documented pairing; no accuracy figure for the pair, so `proposed` for accuracy) |
|---|---|---|
| Evidence status | tcpWER at 1.12 s with hard diarization labels: AMI-SDM 21.18, NOTSOFAR-1 SC 31.65, AMI-MHM 13.84, NOTSOFAR-1 MHM 18.68 (B-WS05-146, -148, -145, -147); the oracle-diarization ceiling is 17.79 / 26.34 / 12.66 / 16.86 (B-WS05-138, -140, -137, -139). NVIDIA developer-reported, Tier B; 5 s collar, CHiME-8 normaliser. Same ASR with Sortformer v2.1 is far worse: 34.13 / 51.35 / 18.64 / 35.59 (B-WS05-142, -144, -141, -143). Board: provisional on `local-realtime` (not ranked) on `local-realtime`. | None for the pair. ASR alone (Tier C): average WER 8.84 over 19 FLEURS locales at 1.12 s (B-WS02-027), and 7.8 average over four English sets (B-WS03-1923). Board: rank 1 of 7 (rank 1 of 7 without AA) on `local-realtime`; diarizer rank 1 of 38 (rank 1 of 21 without AA). |
| Compatibility | NeMo Speech script `speech_to_text_multitalker_streaming_infer.py` with `masked_asr=false` and `att_context_size [70,13]`; English only; one model instance per active speaker, conditioned on the diarizer's speaker activity. The card pairs it with Sortformer, but the measured best partner is Nemotron 3. | Same script with `masked_asr=true`, `att_context_size [56,13]`, `target_lang=auto`; 32 locales usable out of the box (19 transcription-ready plus 13 broad-coverage; 8 more need fine-tuning). Output is NeMo SegLST (text, time range, anonymous speaker label). |
| Expected benefits | The only real-time pairing with a measured gap to oracle diarization (about 3.4 points on AMI-SDM and 5.3 on NOTSOFAR-1 SC; the offline DiCoW pairing in section 2 has a smaller gap). Algorithmic latency 1.12 s plus the diarizer buffer. | Multilingual live meetings; licence OpenMDW-1.1, which the catalog records as permitting commercial use; the ASR also has an NeMo-Speech.cpp GGUF build (q8_0) for CPU, CUDA, Metal and Vulkan. |
| Resource requirements | Models about 2.5 GB on disk (ASR) plus a roughly 99M-parameter diarizer; catalog devices: GPU workstation or server. Compute and memory grow with the number of simultaneous speaker streams. Diarizer throughput 12.5 to 292 times real time at 0.32 s on an RTX PRO 5000 (vendor-reported). | ASR about 2.55 GB on disk; devices listed from laptop CPU to server. The diarizer can run through NeMo or the FluidAudio CoreML port on Apple silicon. Speaker-stream compute grows with active speakers. |
| Timestamp alignment | Segment-level (SegLST); no word times in the catalog. Join is already done inside the pipeline; do not re-run a conventional ASR on diarized cuts, which the guide says is not equivalent when speakers overlap. | Catalog timestamp granularity is `unknown`; the pipeline emits segment-level SegLST. Obtain word times only by forced alignment on finished segments (section 5). |
| Privacy implications | Fully local; audio and speaker embeddings stay on the device. Weights download from the Hub on first run, so pre-stage them for no-egress use. Labels are session-local, not biometric identities; embeddings are still computed (WS05 section 2.1). | As A. |
| Limitations | English only; multitalker ASR licence is the NVIDIA Open Model License (use terms differ from the diarizer's OpenMDW-1.1, and NVIDIA licensing drifted between Sortformer releases); four test conditions; Nemotron 3 caps at 8 speakers and has no far-field multi-speaker evidence beyond AMI and NOTSOFAR-1. | No published accuracy for the pairing; the local real-time board has few ranked models, so its position carries little weight. Same 8-speaker cap. |
| Evidence confidence | **Medium** (single developer, Tier B, four conditions) | **Low** |
| Primary URLs | https://huggingface.co/nvidia/multitalker-parakeet-streaming-0.6b-v1 ; https://huggingface.co/nvidia/Nemotron-3-Diarization/blob/main/ASR_INTEGRATION_GUIDE.md | https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b ; https://huggingface.co/nvidia/Nemotron-3-Diarization |

A cloud fallback for this scenario should be used only with the user's explicit authorization: it sends audio off the device, and the cloud streaming evidence in 4.3 is the weaker option for speaker attribution.


### 4.5 Fully offline mobile

| Board | Model | Rank | Score (0–10) | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Flags and Artificial Analysis dependence |
|---|---|---|---|---|---|---|---|---|
| local-mobile | `moonshine-ai/moonshine-base` | 1 of 12 | 9.25 | 90% | Medium (0.60) | 1–1 | 1 | —; AA-dependent: — |
| local-mobile | `fermionresearch/phonon-2` | 2 of 12 | 9.14 | 90% | Medium (0.54) | 2–2 | 2 | —; AA-dependent: — |
| local-mobile | `openai/whisper-small` | 4 of 12 | 8.17 | 90% | Medium (0.54) | 3–5 | 4 | —; AA-dependent: — |
| local-mobile | `nvidia/parakeet-tdt-0.6b-v3` | 9 of 12 | 7.16 | 100% | Medium (0.60) | 7–9 | 9 | —; AA-dependent: — |
| diarization | `nvidia/nemotron-3-diarization` | 1 of 38 | 8.25 | 100% | Medium (0.60) | 1–1 | 1 | —; AA-dependent: — |
| diarization | `fluidinference/ls-eend-coreml` | provisional | 6.47 | 50% | Low | — | provisional | no evidence for required criterion meeting_der; AA-dependent: — |
| diarization | `pyannote/speaker-diarization-community-1` | 8 of 38 | 5.78 | 100% | Medium (0.60) | 8–11 | 9 | —; AA-dependent: — |
| diarization | `k2-fsa/sherpa-onnx-speaker-diarization` | provisional | 5.25 | 50% | Low | — | provisional | no evidence for required criterion meeting_der; AA-dependent: — |
| diarization | `picovoice/falcon` | 11 of 38 | 5.43 | 90% | Medium (0.54) | 7–18 | 12 | —; AA-dependent: — |

No benchmark in the programme scores a phone-class ASR-plus-diarizer pipeline, so both combinations are `proposed` architectures built from components with separate evidence. Device-tier guidance in the hardware workstream is an inference from vendor-run numbers, not a ranking: Whisper small on a flagship phone CPU runs at real-time factors of 0.18 to 0.36 on short utterances and 0.47 to 0.62 on a mid-range phone; entry Android (3 GB RAM or less) supports only models of about 24 to 71 million parameters; sustained one-hour thermal behaviour and battery drain were not measured for any phone runtime (WS08 section 3.6.3, 3.7).

| Attribute | **A. Apple devices: FluidAudio with Phonon-2 or Parakeet TDT v3 (Core ML) + Nemotron 3 Diarization (Core ML) or LS-EEND** (`proposed`) | **B. Android and cross-platform: sherpa-onnx with Moonshine Base or Whisper small + pyannote segmentation-3.0 and an embedding model** (`proposed`) |
|---|---|---|
| Evidence status | No pipeline measurement. ASR on a Mac (not a phone): Phonon-2 LibriSpeech test-clean WER 2.47 and a 60 min Earnings-22 file WER 17.2 at 480 times real time (B-WS08-064, -069, -068, Tier C, FluidAudio-run, Apple M5 Pro); Parakeet v3 WER 2.27 and 16.5 on the same file (B-WS08-050, -055). LS-EEND AMI DER 20.76 in its paper (B-WS05-869, Tier B, no collar, headset mix) and 20.7 in the FluidAudio harness (B-WS05-804, Tier C, M4 Max CPU). Boards: Phonon-2 rank 2 of 12 (rank 2 of 12 without AA); Parakeet v3 rank 9 of 12 (rank 9 of 12 without AA); LS-EEND provisional on `diarization` (not ranked). | No pipeline measurement, and no published DER for the sherpa-onnx diarization pipeline in the programme data. ASR: Moonshine Base mean WER 9.99 over the Open ASR Leaderboard sets and 17.49 on AMI short segments (B-WS03-2401, -2396, Tier C); real-time factor 0.0181 on an iPhone 16 Pro CPU, 0.0542 on a TECNO CAMON 40 Pro and 0.6065 on a 2 GB Android Go phone (B-WS08-374 to -376, Tier C, vendor paper, short utterance). Boards: Moonshine Base rank 1 of 12 (rank 1 of 12 without AA); Whisper small rank 4 of 12 (rank 4 of 12 without AA); sherpa-onnx diarization provisional on `diarization` (not ranked). |
| Compatibility | Phonon-2 is English only with word timestamps; its Core ML build cuts audio at pauses into windows of 15 s or less. Parakeet v3 covers 25 European languages with word timestamps. LS-EEND is the default FluidAudio streaming diarizer (up to 10 speakers per FluidAudio, 8 in the paper; 100 ms updates, 900 ms tentative preview). Nemotron 3 Diarization has a FluidAudio Core ML port (up to 8 speakers). Join words to speakers on the device by overlap. | sherpa-onnx has C, Kotlin, Swift and other bindings and runs Moonshine, Whisper and the diarizer in one runtime. Moonshine is English only and trained on 4 to 30 s inputs, so a VAD must segment long audio; Whisper small covers 99 languages with segment-level timestamps. The diarizer licence depends on the chosen models: pyannote segmentation-3.0 is MIT (the commercial-safe path); Rev's diarization model is non-commercial; embedding-model licences were not re-verified. |
| Expected benefits | Uses the neural engine; the strongest on-device speed evidence; no gated download. | Smallest footprint and widest device reach, including phones with 2 to 3 GB of RAM (Moonshine Base is 246 MB on disk). |
| Resource requirements | Phonon-2 Core ML 360 MB on disk (B-WS08-063; 164 MB packed download); Parakeet v3 Core ML 480 MB (B-WS08-049); first-load compile of Parakeet v3 on an iPhone 3 to 4 s with CPU and GPU units, ANE compile time not reported. LS-EEND runs at 74.5 times real time on an M4 Max CPU in the FluidAudio harness (vendor-reported, note on B-WS05-804). | Whisper small 488 MB on disk and about 0.85 GB RAM; Moonshine Base 246 MB. Cold start on a weak phone can be many seconds with stock ONNX Runtime (WS08 section 3.7). |
| Timestamp alignment | Word-level from Phonon-2 or Parakeet; diarizer frames at 100 ms; no forced alignment needed. | Moonshine reports word times in the catalog; Whisper small gives segment times, so add a forced aligner if word times are needed (licence caution in section 5). |
| Privacy implications | Fully on device. Speaker embeddings are still computed (WS05 section 2.1); do not persist them unless the user enrols voices with consent. Labels are session-local. | Fully on device after the models are bundled with the app; sherpa-onnx itself needs no account. |
| Limitations | English only for Phonon-2; no phone benchmark exists for any of these on the card or in the programme data; European languages only for Parakeet v3; LS-EEND is a research checkpoint and its DER is near 20 on AMI. | No accuracy evidence for the pipeline; entry-level devices cannot run Whisper small in real time; segmentation and embedding quality is unmeasured on meeting audio. |
| Evidence confidence | **Low** | **Low** |
| Primary URLs | https://github.com/FluidInference/FluidAudio ; https://huggingface.co/FermionResearch/Phonon-2 ; https://huggingface.co/FluidInference/ls-eend-coreml | https://k2-fsa.github.io/sherpa/onnx/speaker-diarization/index.html ; https://huggingface.co/moonshine-ai/moonshine-base ; https://huggingface.co/openai/whisper-small |

**Small alternative.** Picovoice Falcon runs on phones, Raspberry Pi-class boards, laptops and browsers with about 0.1 GB of RAM and 2 core-hours per audio hour (B-WS05-783, -785); the vendor-run DER is 10.3 on an English VoxConverse subset (B-WS05-779, Tier C; board rank 11 of 38 (rank 12 of 21 without AA)). Its licence requires an AccessKey validated against Picovoice servers, so it is not air-gap capable. The Picovoice terms still carry an open evidence item (WS06 COM-F16).

### 4.6 Fully offline desktop

| Board | Model | Rank | Score (0–10) | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Flags and Artificial Analysis dependence |
|---|---|---|---|---|---|---|---|---|
| local-desktop | `fermionresearch/phonon-2` | 1 of 33 | 8.70 | 90% | Medium (0.54) | 1–2 | 1 | —; AA-dependent: — |
| local-desktop | `moonshine-ai/moonshine-base` | 2 of 33 | 8.59 | 75% | Medium (0.53) | 1–2 | 2 | —; AA-dependent: — |
| local-desktop | `openai/whisper-small` | 4 of 33 | 7.62 | 90% | Medium (0.54) | 3–7 | 4 | —; AA-dependent: — |
| local-desktop | `openai/whisper-medium` | 7 of 33 | 7.17 | 100% | Medium (0.62) | 4–10 | 7 | —; AA-dependent: — |
| local-desktop | `nvidia/parakeet-tdt-0.6b-v3` | 9 of 33 | 6.97 | 100% | Medium (0.60) | 6–11 | 9 | —; AA-dependent: — |
| local-desktop | `openai/whisper-large-v3` | 17 of 33 | 6.12 | 85% | Medium (0.51) | 14–21 | 14 | —; AA-dependent: accuracy |
| local-desktop | `m-bain/whisperx` | provisional | 7.85 | 25% | Low | — | provisional | no evidence for required criterion accuracy; AA-dependent: — |
| diarization | `m-bain/whisperx` | provisional | 3.72 | 50% | Low | — | provisional | no evidence for required criterion meeting_der; AA-dependent: — |
| diarization | `pyannote/speaker-diarization-community-1` | 8 of 38 | 5.78 | 100% | Medium (0.60) | 8–11 | 9 | —; AA-dependent: — |
| diarization | `nvidia/nemotron-3-diarization` | 1 of 38 | 8.25 | 100% | Medium (0.60) | 1–1 | 1 | —; AA-dependent: — |

*Source: Artificial Analysis (artificialanalysis.ai), internal use only, supplies the criteria named as AA-dependent; the no-AA rank column leaves them out.*

AA-dependent criteria are shown in the table; the desktop board has little AA dependence. The board position of WhisperX is provisional because its accuracy criterion has no evidence (it is a pipeline, not a model), so its pipeline numbers below are the evidence that matters.

| Attribute | **A. WhisperX-style: faster-whisper + wav2vec2 forced alignment + pyannote community-1** (`M-pipeline` for WhisperX, with unstated versions) | **B. Parakeet TDT v3 or Phonon-2 + Nemotron 3 Diarization, through NeMo-Speech.cpp, FluidAudio or Argmax SpeakerKit** (`proposed`) |
|---|---|---|
| Evidence status | Microsoft Research ran WhisperX in the VibeVoice report (Tier B; versions and diarizer revision not stated): DER 18.27 on AMI-IHM, 23.05 on AMI-SDM, 35.53 on AliMeeting, 14.55 on AISHELL-4; WER (not cpWER) 24.12, 39.65, 36.62, 29.69 (B-WS05-354, -355, -356, -357, -358, -359, -352, -353). Boards: WhisperX provisional on `local-desktop` (not ranked), provisional on `diarization` (not ranked); community-1 rank 8 of 38 (rank 9 of 21 without AA). | No pair measurement for the desktop stack. Components: Nemotron 3 Diarization rank 1 of 38 (rank 1 of 21 without AA); Phonon-2 rank 1 of 33 (rank 1 of 32 without AA); Parakeet v3 rank 9 of 33 (rank 9 of 32 without AA). The Nemotron 3 evidence that carries over is its DiCoW pairing in section 2 and the NVIDIA integration guide. |
| Compatibility | WhisperX is code (BSD-2-Clause), not a model: it cuts audio with VAD, transcribes with faster-whisper, aligns words with per-language wav2vec2 CTC models, and assigns speakers by overlap. Runs on CPU or GPU (CTranslate2 int8 or whisper.cpp). The catalog lists it as an ASR-plus-diarization service with weights available and native diarization. | NeMo-Speech.cpp runs GGUF q8_0 builds of Parakeet v3 and Nemotron 3.5 ASR on CPU, CUDA, Metal and Vulkan; on a Mac use FluidAudio (Core ML) or Argmax's open `speakerkit-coreml` (framework MIT, models CC BY 4.0; SpeakerKit Pro needs a commercial licence). Parakeet v3 and Phonon-2 emit word times, so the join in section 5 applies directly. |
| Expected benefits | The most-used open recipe; commercial-safe licences for the core path; word-level speakers with forced alignment. | Higher throughput (Parakeet v3 about 36 times real time on a high-end desktop Ryzen with ONNX; Phonon-2 about 480 times real time on an M5 Pro ANE for a one-hour file, both vendor-reported) and a diarizer with the best board position. |
| Resource requirements | Whisper small on a recent desktop CPU runs 6 to 15 times real time with CTranslate2 int8 or whisper.cpp; RAM 1.0 to 4.2 GB across runtimes (WS08, Tier C/B). Larger Whisper models need a GPU for comfortable speed. community-1 is about 31 s per audio hour on an H100 (vendor-reported); CPU throughput was not measured in the sources read. | Parakeet v3 about 2 GB RAM and 2.5 GB disk; Nemotron 3 Diarization about 99 million parameters; no gated download. |
| Timestamp alignment | wav2vec2 forced alignment on each VAD segment of 30 s or less; forced-aligner error grows with segment length (measured for Qwen3-ForcedAligner in section 5), so align per VAD segment. | Native word times; no forced alignment; segment boundaries come from the diarizer. |
| Privacy implications | Fully local after setup. The pyannote weights are gated and need a Hugging Face token at download time; pyannote 4.x sends telemetry by default (`PYANNOTE_METRICS_ENABLED=0` disables it); set `HF_HUB_DISABLE_TELEMETRY=1` and `HF_HUB_OFFLINE=1` for offline builds. | Fully local; weights are ungated; pre-stage downloads (the NeMo-Speech.cpp CLI downloads a pinned GGUF on first use unless given a local path). |
| Limitations | WER, not cpWER, and the diarizer revision is unknown. Default aligners are non-commercial for French, German, Spanish, Italian and Vietnamese. Whisper hallucinates on silence, so VAD gating is mandatory. community-1's exclusive output assigns each word to one speaker, so overlapped words are attributed to a single speaker. | No end-to-end figure; Nemotron 3 caps at 8 speakers; OpenMDW-1.1 terms must be read for redistribution. |
| Evidence confidence | **Medium** (WER and DER only, third-party run) | **Low** |
| Primary URLs | https://github.com/m-bain/whisperX ; https://huggingface.co/pyannote/speaker-diarization-community-1 | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 ; https://huggingface.co/nvidia/Nemotron-3-Diarization ; https://github.com/FluidInference/FluidAudio |


### 4.7 High-end local workstation

| Board | Model | Rank | Score (0–10) | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Flags and Artificial Analysis dependence |
|---|---|---|---|---|---|---|---|---|
| local-server | `openai/whisper-medium` | 1 of 31 | 8.37 | 80% | Medium (0.52) | 1–2 | 1 | —; AA-dependent: — |
| local-server | `nvidia/parakeet-tdt-0.6b-v3` | 5 of 31 | 7.23 | 100% | High (0.65) | 4–12 | 7 | —; AA-dependent: — |
| local-server | `openai/whisper-large-v3` | 22 of 31 | 6.22 | 100% | High (0.65) | 17–25 | 20 | —; AA-dependent: accuracy |
| local-server | `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` | 21 of 31 | 6.44 | 85% | Medium (0.51) | 7–26 | 10 | —; AA-dependent: accuracy, attribution |
| diarization | `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` | 3 of 38 | 6.79 | 100% | High (0.72) | 2–6 | provisional | —; AA-dependent: consistency, meeting_der |
| diarization | `nvidia/nemotron-3-diarization` | 1 of 38 | 8.25 | 100% | Medium (0.60) | 1–1 | 1 | —; AA-dependent: — |
| local-server | `but-fit/dicow_v3_3_large` | provisional | 5.60 | 25% | Low | — | provisional | no evidence for required criterion accuracy; AA-dependent: — |
| diarization | `microsoft/vibevoice-asr` | provisional | 3.85 | 50% | Low | — | provisional | no evidence for required criterion meeting_der; AA-dependent: — |
| local-server | `microsoft/vibevoice-asr` | provisional | 5.58 | 30% | Low | — | provisional | no evidence for required criterion accuracy; AA-dependent: — |

*Source: Artificial Analysis (artificialanalysis.ai), internal use only, supplies the criteria named as AA-dependent; the no-AA rank column leaves them out.*

The local-server board scores single models on ASR attributes. It ranks the plain `openai/whisper-medium` first, a model with no speaker attribution, so board rank is not used to choose here; the evidence that decides this scenario is the speaker-attributed measurements in section 2. The two models that carry such measurements, DiCoW v3.3 and VibeVoice-ASR, are not ranked by the board (provisional, 25% and 30% coverage). The two combinations below were measured under different protocols and are not comparable with each other.

| Attribute | **A. DiCoW v3.3-large + Nemotron 3 Diarization (soft masks)** (`M-pipeline`) | **B. VibeVoice-ASR single pass** (`M-service`: joint model) |
|---|---|---|
| Evidence status | tcpWER (5 s collar, CHiME-8 normaliser) AMI-SDM 17.06, NOTSOFAR-1 SC 18.95, AMI-MHM 12.35, NOTSOFAR-1 MHM 10.30 (B-WS05-166, -168, -165, -167), against an oracle-diarization ceiling of 15.27 / 15.45 / 11.72 / 8.78 (B-WS05-150, -152, -149, -151). NVIDIA developer-reported, Tier B. The same ASR with Sortformer v2.1 gives 30.11 / 42.56 / 18.17 / 30.14 (B-WS05-158, -160, -157, -159). | Developer report, Tier B (Microsoft Research; MeetEval protocol, tcpWER collar not stated): AMI-IHM cpWER 20.41, tcpWER 20.82, DER 11.92; AMI-SDM cpWER 28.82, tcpWER 29.8, DER 13.43; MLC-SLM 2025 11-language average cpWER 14.81, tcpWER 15.66 (B-WS05-337, -338, -336, -341, -342, -340, -349, -350). Possible MLC-SLM train/test overlap is not disclosed. Boards: provisional on `local-server` (not ranked) (DiCoW); provisional on `local-server` (not ranked) (VibeVoice). |
| Compatibility | DiCoW is Whisper large-v3 conditioned on diarization masks, so it runs target-speaker ASR for each speaker in turn; it needs an external diarizer. Loading needs `trust_remote_code`, so review the vendor code before use. Nemotron 3 caps at 8 speakers. | One model does ASR, diarization and timestamping, for up to 60 min within a 64K-token context; 50+ languages claimed; transformers or vLLM. Output is serialized: overlapped speech is not handled (the dominant speaker is transcribed); maximum speakers not stated. |
| Expected benefits | Best published single-microphone speaker-attributed accuracy in the programme data, with a gap to oracle diarization of 1.79 and 3.50 points on the two single-microphone sets. | One artefact to deploy; no diarizer to align; MIT licence. |
| Resource requirements | DiCoW about 1.63 billion parameters (workstation GPU); Nemotron 3 about 99 million. Cost grows with the number of speakers because ASR runs per speaker. | 8.67 billion parameters, about 17.35 GB checkpoint; GPU workstation or server. |
| Timestamp alignment | Segment-level in the catalog; no word times from the pipeline, so add forced alignment if word times are required (section 5). | Segment-level (speaker turns); word-level not independently verified. |
| Privacy implications | Fully local; CC-BY-4.0 and OpenMDW-1.1 weights are ungated. | Fully local; vLLM sends anonymous usage statistics by default (`VLLM_NO_USAGE_STATS=1` disables), and Hub downloads send telemetry unless disabled. |
| Limitations | Research lifecycle; offline only; 8-speaker cap; measured on two corpora; NVIDIA-reported. | No overlap handling; 60 min ceiling per pass; vendor-run; long meetings need chunking and label reconciliation. |
| Evidence confidence | **Medium** | **Medium** (developer-reported; collar and train/test overlap caveats) |
| Primary URLs | https://huggingface.co/BUT-FIT/DiCoW_v3_3_large ; https://huggingface.co/nvidia/Nemotron-3-Diarization | https://huggingface.co/microsoft/VibeVoice-ASR ; https://arxiv.org/html/2601.18184 |

**Server-class third option.** Nemotron 3.5 Transcribe 30B-A4B is a joint model with prompt-driven speaker tags (about 34 billion parameters, 4.3 billion active, 80 GB of VRAM listed, 67.5 GB on disk, word timestamps, up to one hour, 40 languages, OpenMDW-1.1). Its model card reports cpWER of 17.34 on AMI-SDM, 25.91 on NOTSOFAR-1 single-channel and 15.80 as the mean of four corpora (B-WS02-047, -048, B-WS01C-019, Tier C); AMI is in its training-source list, so the AMI figure is not a held-out result. Board positions: rank 21 of 31 (rank 10 of 30 without AA), rank 3 of 38 (provisional without AA). It is the one server-class model whose own metadata lists native diarization and word timestamps.

### 4.8 Noisy conference room

| Board | Model | Rank | Score (0–10) | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Flags and Artificial Analysis dependence |
|---|---|---|---|---|---|---|---|---|
| noisy-meetings | `zoom/zoom-scribe-en-pro-v2.1` | 1 of 25 | 9.00 | 80% | High (0.72) | 1–1 | 1 | —; AA-dependent: — |
| noisy-meetings | `assemblyai/assemblyai-stt-3-7-realtime-agent` | 2 of 25 | 7.59 | 80% | High (0.72) | 2–3 | 2 | —; AA-dependent: — |
| noisy-meetings | `assemblyai/assemblyai-stt-3-7` | provisional | 9.48 | 40% | Low | — | provisional | no evidence for required criterion farfield_accuracy; AA-dependent: attribution |
| noisy-meetings | `qwen/qwen3-asr-1.7b` | 13 of 25 | 4.09 | 80% | High (0.72) | 10–15 | 13 | —; AA-dependent: — |
| noisy-meetings | `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` | provisional | 9.35 | 20% | Low | — | provisional | no evidence for required criterion farfield_accuracy; AA-dependent: attribution |
| diarization | `nvidia/nemotron-3-diarization` | 1 of 38 | 8.25 | 100% | Medium (0.60) | 1–1 | 1 | —; AA-dependent: — |
| diarization | `pyannoteai/precision-3` | 5 of 38 | 6.57 | 100% | High (0.72) | 3–6 | 4 | —; AA-dependent: — |

*Source: Artificial Analysis (artificialanalysis.ai), internal use only, supplies the criteria named as AA-dependent; the no-AA rank column leaves them out.*

The noisy board is built from Coval's WildASR far-field and telephony tests of streaming APIs (Tier A). It measures ASR word error only, not diarization, and it has almost no local models, so it cannot rank pipelines. The pipeline evidence for far-field speech is the NOTSOFAR-1 and AMI single-distant-microphone work in section 2. `assemblyai/assemblyai-stt-3-7` and Nemotron 3.5 Transcribe are provisional on this board because far-field accuracy has no evidence for them on the board's terms.

Preprocessing rules from the signal-chain workstream (WS06) apply to both options. Feed the ASR raw audio: denoising, automatic gain control and voice isolation are not recommended before strong ASR models and can hurt them. Apply acoustic echo cancellation only if the same device plays the far-end audio. Use neural VAD only to choose where to decode. Keep separate tracks where the hardware provides them. If the room has a microphone array, multichannel beamforming (guided source separation) is the one front-end with strong evidence.

| Attribute | **A. DiCoW v3.3 + Nemotron 3 Diarization on the distant-microphone mix; multichannel front-end as an extension** (`M-pipeline` single channel; front-end `proposed`) | **B. AssemblyAI-STT-3.7 with speaker labels on the raw track** (`M-service`) |
|---|---|---|
| Evidence status | Single distant microphone tcpWER: AMI-SDM 17.06 and NOTSOFAR-1 single-channel 18.95 (B-WS05-166, -168; oracle ceiling 15.27 and 15.45; NVIDIA developer-reported, Tier B). The NOTSOFAR-1 organisers' baseline scored 41.4 single-channel and 28.3 multichannel; the winning USTC-NERCSLIP system scored 22.2 and 10.8 (B-WS05-854, -856, -853, -855; Tier A; per-session mean, a different protocol from NVIDIA's, so the two sets of numbers are not comparable). The winner is a research system, not a product; WS06 records an oracle guided-source-separation ablation on the development set (B-WS06-057). | Vendor-run far-field cpWER: DiPCo 28.1 and NOTSOFAR-1 31.2 (B-WS03-4494, -4495, Tier C, AssemblyAI-run); batch mean over four sets 24.22 (B-WS05-752). Board: provisional on `noisy-meetings` (not ranked). |
| Compatibility | Offline, GPU. DiCoW takes the diarizer's soft masks, which helps in overlap. The multichannel extension needs the array geometry and a separation front-end such as guided source separation, which is a research component, not a packaged library. | One call with `speaker_labels`; hints for expected speaker counts; speaker cap rises with duration (see 4.1). |
| Expected benefits | On NOTSOFAR-1 the multichannel track's tcpWER is about half the single-channel figure for the winning system (10.8 against 22.2), the largest front-end effect in the programme data; it is a research-system result, not a packaged product. | No local compute; raw audio goes straight in, consistent with the no-preprocessing rule. |
| Resource requirements | Workstation GPU (see 4.7); the front-end adds compute proportional to channel count. | Cloud; USD 0.21 per hour plus 0.02 for diarization. |
| Timestamp alignment | Segment-level; word times need forced alignment per VAD segment (section 5). Keep multichannel timing aligned across channels before any alignment step. | Word-level with speaker labels. |
| Privacy implications | Local; array audio never leaves the room's machine. | Audio uploaded; 24 to 48 h upload deletion, 30 day transcript retention by default. |
| Limitations | Far-field plus more than 8 speakers breaks Nemotron 3's cap; research lifecycle; no meeting evidence beyond 8 speakers exists in the programme data. | Evidence is vendor-run; far-field accuracy has no independent measurement; the pre-recorded diarizer's speaker cap depends on duration. |
| Evidence confidence | **Medium** (single channel); **Low** (multichannel front-end as a product) | **Low** |
| Primary URLs | https://huggingface.co/BUT-FIT/DiCoW_v3_3_large ; https://arxiv.org/html/2501.17304v2 ; https://www.chimechallenge.org/challenges/chime8/task1/baseline | https://www.assemblyai.com/llms/models.md ; https://www.assemblyai.com/benchmarks |

**Why not the board's leaders.** Zoom Scribe Pro v2.1 is rank 1 of 25 (rank 1 of 25 without AA) on the noisy board, but that board measures transcription error, and no diarized far-field accuracy exists for it. The AirCaps live model also suppresses background voices by default and refuses diarization (S-WS12ORPHB-002), which is the wrong behaviour for a room with several speakers. The only local model with a ranked noisy-board position is Qwen3-ASR-1.7B (Apache-2.0, rank 13 of 25 (rank 13 of 25 without AA)), and it has no diarization.


### 4.9 Multilingual meetings

| Board | Model | Rank | Score (0–10) | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Flags and Artificial Analysis dependence |
|---|---|---|---|---|---|---|---|---|
| multilingual | `elevenlabs/scribe_v2` | 1 of 20 | 9.45 | 100% | Medium (0.60) | 1–1 | 1 | —; AA-dependent: — |
| diarization | `elevenlabs/scribe_v2` | 21 of 38 | 4.04 | 100% | Medium (0.62) | 19–23 | 17 | —; AA-dependent: consistency, meeting_der |
| multilingual | `assemblyai/assemblyai-stt-3-7` | 2 of 20 | 8.98 | 100% | Medium (0.60) | 2–2 | 2 | —; AA-dependent: — |
| diarization | `assemblyai/assemblyai-stt-3-7` | 9 of 38 | 5.51 | 100% | Medium (0.62) | 8–15 | 8 | —; AA-dependent: consistency, meeting_der |
| multilingual | `openai/whisper-large-v3` | 4 of 20 | 7.42 | 100% | High (0.75) | 4–6 | 4 | —; AA-dependent: — |
| multilingual | `qwen/qwen3-asr-1.7b` | 7 of 20 | 6.57 | 100% | High (0.83) | 6–12 | 7 | —; AA-dependent: — |
| diarization | `nvidia/nemotron-3-diarization` | 1 of 38 | 8.25 | 100% | Medium (0.60) | 1–1 | 1 | —; AA-dependent: — |
| diarization | `pyannote/speaker-diarization-community-1` | 8 of 38 | 5.78 | 100% | Medium (0.60) | 8–11 | 9 | —; AA-dependent: — |
| diarization | `pyannoteai/precision-3` | 5 of 38 | 6.57 | 100% | High (0.72) | 3–6 | 4 | —; AA-dependent: — |

*Source: Artificial Analysis (artificialanalysis.ai), internal use only, supplies the criteria named as AA-dependent; the no-AA rank column leaves them out.*

The multilingual board leaders rest largely on AssemblyAI-run batch results (Tier C, conflict of interest) plus Open ASR Leaderboard numbers, and neither source measures diarized multilingual meetings. Speaker-attributed multilingual evidence is thin: the English-heavy cpWER tables in 4.1 do not transfer, the Indic DiarBench is the only multi-language cpWER on commercial services, and the ETH per-language diarization study measures calls and broadcast, not meetings. Treat both combinations as low-confidence defaults for a language set that the product team must test itself.

| Attribute | **A. ElevenLabs Scribe v2 with `diarize=true`; AssemblyAI-STT-3.7 as the second host** (`M-service`, English evidence only) | **B. Whisper large-v3 or Qwen3-ASR-1.7B + a language-agnostic diarizer** (`proposed`: untested pairing) |
|---|---|---|
| Evidence status | Multilingual accuracy: board rank 1 of 20 (rank 1 of 20 without AA); AssemblyAI-STT-3.7 rank 2 of 20 (rank 2 of 20 without AA). Diarized multilingual accuracy: Indic DiarBench (22 Indian languages, about 108 h, near-field; collar 0 s, overlap scored; Tier B; the benchmark's authors include a speech vendor that ranked itself first): cpWER 58.3 for an ElevenLabs Scribe version the paper does not state (B-WS05-835), against 43.7 for Amazon Transcribe (B-WS05-829), 58.9 for Gemini 3 Pro (B-WS05-847), 60.8 for Azure (B-WS05-838), 83.1 for GPT-4o-transcribe (B-WS05-844) and 88.6 for Universal-2 (B-WS05-841). No AssemblyAI-STT-3.7 or Scribe v2 row exists. | No pair measurement. ASR: Qwen3-ASR-1.7B has a Mandarin real-meeting CER of 5.88 against 19.11 for Whisper large-v3 (WenetSpeech test_meeting, far-field; B-WS07-140, -138; Qwen-team report, Tier C). Boards: Whisper large-v3 rank 4 of 20 (rank 4 of 20 without AA); Qwen3-ASR rank 7 of 20 (rank 7 of 20 without AA). Diarizers: Nemotron 3 rank 1 of 38 (rank 1 of 21 without AA); community-1 rank 8 of 38 (rank 9 of 21 without AA); Precision-3 rank 5 of 38 (rank 4 of 21 without AA). |
| Compatibility | Scribe v2: 90+ languages, up to 32 speakers, word timestamps. AssemblyAI-STT-3.7: 32 languages with automatic language detection. Both are single calls. | Whisper large-v3 covers 99 languages (segment timestamps); Qwen3-ASR covers 52 languages and dialects with word timestamps and no diarization. Diarizers are acoustic and not tied to a language; Nemotron 3 lists English, Mandarin, Hindi, Kannada, Telugu and Bengali among its training languages without a formal list. VibeVoice-ASR (50+ languages claimed, code-switching claimed) is a joint-model alternative with the 60 min limit. |
| Expected benefits | Widest language reach in one call; board leader for transcription accuracy across languages. | Local control over language handling and the best open-weight board positions; no per-minute fees. |
| Resource requirements | Cloud; USD 0.20 per hour (Scribe v2) or 0.23 with diarization (AssemblyAI). | Whisper large-v3 or Qwen3-ASR (4.7 GB) on a GPU workstation plus a light diarizer. |
| Timestamp alignment | Word-level with speaker labels. | Whisper gives segment times; Qwen3-ASR gives word times; for the join use section 5. Forced-aligner licences differ by language (section 5): the default aligners are non-commercial for French, German, Spanish, Italian and Vietnamese. |
| Privacy implications | Scribe self-serve content may be used for training by default; AssemblyAI has an opt-out model for paid accounts. | Fully local; weights are ungated apart from pyannote's community-1 download. |
| Limitations | No diarized multilingual accuracy for either model; Indic DiarBench shows a spread from 43.7 to 88.6 across vendors, so service choice matters; the Scribe row there is version-ambiguous. | Diarization error varies by language and diarizer: the ETH study reports DER rising 2.0 to 2.7 times from the best to the worst of five languages (for example Precision-2 6.6 in English and 14.3 in Spanish, DiariZen v1 7.0 and 19.1; B-WS05-371, -389, -366, -384; Tier B, calls and broadcast). No code-switching diarization evidence exists. |
| Evidence confidence | **Low** | **Low** |
| Primary URLs | https://elevenlabs.io/docs/capabilities/speech-to-text ; https://www.assemblyai.com/llms/models.md ; https://arxiv.org/html/2607.23808 | https://huggingface.co/Qwen/Qwen3-ASR-1.7B ; https://huggingface.co/openai/whisper-large-v3 ; https://arxiv.org/html/2509.26177 |

For a challenge-grade reference, the MLC-SLM 2 organisers scored the best system at tcpMER 14.93 on two-speaker conversations in 14 languages (B-WS05-872, Tier A), but that is a team system and not a released model.

### 4.10 Long-duration recordings

| Board | Model | Rank | Score (0–10) | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Flags and Artificial Analysis dependence |
|---|---|---|---|---|---|---|---|---|
| cloud-batch | `assemblyai/assemblyai-stt-3-7` | 2 of 60 | 8.16 | 100% | Medium (0.61) | 1–3 | 1 | —; AA-dependent: accuracy, attribution, speed |
| cloud-batch | `elevenlabs/scribe_v2` | 3 of 60 | 8.04 | 100% | Medium (0.61) | 2–4 | 2 | —; AA-dependent: accuracy, attribution, speed |
| local-desktop | `nvidia/parakeet-tdt-0.6b-v3` | 9 of 33 | 6.97 | 100% | Medium (0.60) | 6–11 | 9 | —; AA-dependent: — |
| local-server | `nvidia/parakeet-tdt-0.6b-v3` | 5 of 31 | 7.23 | 100% | High (0.65) | 4–12 | 7 | —; AA-dependent: — |
| diarization | `nvidia/nemotron-3-diarization` | 1 of 38 | 8.25 | 100% | Medium (0.60) | 1–1 | 1 | —; AA-dependent: — |
| diarization | `pyannote/speaker-diarization-community-1` | 8 of 38 | 5.78 | 100% | Medium (0.60) | 8–11 | 9 | —; AA-dependent: — |
| diarization | `pyannoteai/precision-3` | 5 of 38 | 6.57 | 100% | High (0.72) | 3–6 | 4 | —; AA-dependent: — |

*Source: Artificial Analysis (artificialanalysis.ai), internal use only, supplies the criteria named as AA-dependent; the no-AA rank column leaves them out.*

No speaker-attributed benchmark in the programme data covers audio longer than about one hour, so every long-recording recommendation extrapolates. The design rule is to avoid single-pass limits and keep diarization at the session level: cut ASR into VAD segments, but run one diarizer over the whole recording (or merge chunk results by comparing speaker embeddings across chunks), so labels stay consistent. Single-pass limits to avoid: VibeVoice-ASR 60 min, MOSS-Transcribe-Diarize 90 min, Sortformer v1 about 12 min on a 48 GB GPU (research, non-commercial licence), Sortformer v2.1 may degrade on very long recordings, Meta Muse 10 min per file request and 60 min per real-time session.

| Attribute | **A. One cloud batch request: AssemblyAI-STT-3.7 or ElevenLabs Scribe v2** (`M-service` on short sets; long-file accuracy unmeasured) | **B. VAD-chunked Parakeet TDT v3 + a session-level diarizer (Nemotron 3 or community-1)** (`proposed`) |
|---|---|---|
| Evidence status | Cloud cpWER is measured on short sets only (4.1). Documented limits: AssemblyAI up to 10 h and 5 GB by URL; Scribe v2 up to 15 h and 5 GB; Azure batch diarization up to 240 min per file. Boards: Parakeet v3 rank 9 of 33 (rank 9 of 32 without AA) on `local-desktop`; cloud services as in 4.1. | No long-file measurement for the pair. Parakeet v3 card: up to 24 min with full attention on an 80 GB A100, up to 3 h with local attention. community-1 is benchmarked on whole AMI files of about one hour; Nemotron 3 runs in chunked streaming mode with no stated maximum duration. |
| Compatibility | One request; speaker cap rises with duration for AssemblyAI (30 above 10 min). Provider limits apply per file; upload size limits differ (2.2 GB by direct upload for AssemblyAI). | Segment the audio at pauses, offset each segment's times by its start, and join words to a single global diarization timeline (section 5). Re-use one diarizer instance so that labels persist. |
| Expected benefits | No chunk boundaries to reconcile; simplest operations. | Predictable memory; failure in one chunk does not lose the recording; resumable. |
| Resource requirements | Cloud; USD 0.23 per hour for AssemblyAI with diarization, USD 0.20 for Scribe v2. | GPU or Apple silicon for Parakeet v3; diarizer throughput as in 4.2. |
| Timestamp alignment | Word times with global offsets from the provider. | Word times from Parakeet; global offsets added by the app; forced alignment, if used, per VAD segment of 30 s or less (Whisper) or 60 s or less (Qwen3-ForcedAligner; at 300 s the vendor reports 52.9 ms and a third party 990.1 ms, section 5). |
| Privacy implications | One long upload; deletion and retention as in 4.1 (AssemblyAI) and 4.2 (Scribe). | Local; recording and labels remain on the device. The local recording is authoritative. |
| Limitations | Unmeasured beyond short sets; cloud limits on file size; privacy exposure grows with duration. | Label permanence over hours is unmeasured; chunk boundaries can split words; overlapping speech across a boundary needs the reconciliation in section 5. |
| Evidence confidence | **Low** | **Low** |
| Primary URLs | https://www.assemblyai.com/llms/models.md ; https://elevenlabs.io/docs/capabilities/speech-to-text | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 ; https://huggingface.co/nvidia/Nemotron-3-Diarization ; https://huggingface.co/pyannote/speaker-diarization-community-1 |

### 4.11 High-speaker-count meetings

| Board | Model | Rank | Score (0–10) | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Flags and Artificial Analysis dependence |
|---|---|---|---|---|---|---|---|---|
| diarization | `pyannoteai/precision-3` | 5 of 38 | 6.57 | 100% | High (0.72) | 3–6 | 4 | —; AA-dependent: — |
| diarization | `pyannote/speaker-diarization-community-1` | 8 of 38 | 5.78 | 100% | Medium (0.60) | 8–11 | 9 | —; AA-dependent: — |
| diarization | `elevenlabs/scribe_v2` | 21 of 38 | 4.04 | 100% | Medium (0.62) | 19–23 | 17 | —; AA-dependent: consistency, meeting_der |
| diarization | `assemblyai/assemblyai-stt-3-7` | 9 of 38 | 5.51 | 100% | Medium (0.62) | 8–15 | 8 | —; AA-dependent: consistency, meeting_der |
| diarization | `amazon/transcribe` | 13 of 38 | 5.38 | 100% | Medium (0.62) | 8–16 | 14 | —; AA-dependent: — |
| diarization | `nvidia/nemotron-3-diarization` | 1 of 38 | 8.25 | 100% | Medium (0.60) | 1–1 | 1 | —; AA-dependent: — |
| diarization | `nvidia/diar_streaming_sortformer_4spk-v2.1` | 6 of 38 | 6.57 | 100% | Medium (0.60) | 3–7 | 5 | —; AA-dependent: — |
| diarization | `speechmatics/enhanced` | 14 of 38 | 5.37 | 90% | Medium (0.56) | 8–16 | 7 | —; AA-dependent: consistency, meeting_der |

*Source: Artificial Analysis (artificialanalysis.ai), internal use only, supplies the criteria named as AA-dependent; the no-AA rank column leaves them out.*

No benchmark in the programme data tests meetings with more than eight speakers. The choice therefore turns on documented speaker caps and on how each method degrades above four or five speakers.

| Component | Documented speaker cap | Notes |
|---|---|---|
| Streaming Sortformer v2.1 | 4 | Degrades at 5 or more speakers; DER 34.81 on NOTSOFAR-1 and 38.9 on DIHARD III at 5 or more speakers (B-WS05-187, -188; Tier C) |
| Nemotron 3 Diarization | 8 | NVIDIA's pairing guide sets `max_num_of_spks=8` |
| pyannoteAI Live-1 | 8 | Vendor-stated |
| LS-EEND | 8 in the paper; 10 in FluidAudio | Research checkpoint |
| AssemblyAI streaming | 10 (hard cap) | Beta streaming diarization |
| AssemblyAI batch | no limit for 0 to 2 min; 10 for 2 to 10 min; 30 above 10 min | Hard bounds merge extra speakers into existing labels |
| Amazon Transcribe | 30 | Raised from 10 to 30 in 2024 |
| ElevenLabs Scribe | 32 | Stated for the endpoint; the capability page states it for Scribe v3 |
| Azure fast and batch | fast 2 to 35 speakers; batch under 36, mono only | Documentation values recorded by the catalog |
| Zoom Scribe Pro | none documented; fewer than 20 advised | |
| pyannote community-1, pyannoteAI Precision-3, DiariZen | none documented | DiariZen is CC-BY-NC-4.0 and not for commercial use |

| Attribute | **A. ElevenLabs Scribe v2 (up to 32 speakers)** (`M-service`) | **B. Any ASR + a clustering diarizer with no documented cap: community-1 (local) or Precision-3 (cloud)** (`proposed`) |
|---|---|---|
| Evidence status | Vendor-run cpWER mean 26.41 over the four AssemblyAI test sets (B-WS05-756, Tier C); no row in the programme data has more than 8 speakers. | In the ETH study, the 5-or-more-speaker bucket DER is 6.6 for Precision-2 (B-WS05-419), 7.1 for DiariZen v1 (B-WS05-414) and 10.6 for pyannote 3.1 (B-WS05-418), against 22.7 to 23.9 for Sortformer (B-WS05-415, -416; Tier B). That bucket is about 94% broadcast VoxConverse audio, so it shows scaling behaviour on broadcast speech, not meeting performance, and it measured Precision-2, not Precision-3 or community-1. |
| Compatibility | Single call with `num_speakers` up to 32 (stated for the endpoint). | Clustering diarizers take `num_speakers` or min/max hints and have no documented ceiling; pair with any ASR that returns word times and join as in section 5. |
| Expected benefits | Highest documented speaker cap among the integrated services with measured accuracy. | No documented cap; local option; word-to-speaker join under your control. |
| Resource requirements | Cloud; USD 0.20 per hour list. | community-1 local (CC-BY-4.0, gated download, telemetry on by default); Precision-3 cloud at about USD 0.121 per hour. |
| Timestamp alignment | Word-level with speaker labels. | Word times from the ASR; exclusive diarization turns. |
| Privacy implications | Self-serve content may be used for training by default. | Local, or cloud with 24 h output retention (Precision-3). |
| Limitations | No evidence above 8 speakers; accuracy at 20 or more speakers is unknown; speaker caps do not guarantee quality. | Over-merging or over-splitting is likely with many similar voices; supply min and max speaker hints where known. |
| Evidence confidence | **Low** | **Low** |
| Primary URLs | https://elevenlabs.io/docs/capabilities/speech-to-text | https://huggingface.co/pyannote/speaker-diarization-community-1 ; https://www.pyannote.ai/blog/precision-3 |

A fallback for more than eight speakers is to avoid whole-room diarization: if every participant has their own device or track, keeping the tracks separate (WS06) gives speaker identity without diarization error for those speakers, but it needs the platform to deliver a per-participant recording.


## 5. Timestamp alignment and merge rules common to all pipelines

The word-to-speaker join is where composite pipelines most often fail, and it is the part no benchmark isolates. The rules below combine the NVIDIA pairing guide, the signal-chain workstream (WS06) and the catalog's timestamp fields. They describe an interface contract, not an implementation.

### 5.1 Where each ASR's timestamps come from

| ASR | Timestamp granularity in the catalog | Consequence for the join |
|---|---|---|
| AssemblyAI-STT-3.7, ElevenLabs Scribe v2, Zoom Scribe Pro | Word | Service labels are already per word; for a custom join use word times directly |
| Meta Muse Voice Transcribe 1.0 | Segment (one speaker event per turn) | Turn-level attribution only; word times need forced alignment |
| Parakeet TDT v3, Phonon-2, Moonshine Base, Qwen3-ASR-1.7B | Word | Direct join |
| Nemotron 3.5 Transcribe 30B-A4B | Word | Direct join; speaker tags come from the model prompt |
| Whisper small | Segment | Add forced alignment on VAD segments of 30 s or less |
| Whisper large-v3-turbo | Word in the catalog; availability differs by host | Verify per host; otherwise align as for Whisper small |
| DiCoW v3.3, Multitalker-Parakeet, VibeVoice-ASR | Segment (VibeVoice word times not independently verified) | Keep the model's own speaker segments; do not re-split by another diarizer |
| Nemotron 3.5 ASR Streaming | Unknown in the catalog; the NVIDIA pipeline emits SegLST segments | Segment-level attribution only |

### 5.2 Forced aligners and their licences

| Aligner | Licence | Segment length and drift evidence |
|---|---|---|
| WhisperX default wav2vec2 aligners | WhisperX code BSD-2-Clause; per-language models: English MIT; French, German, Spanish, Italian CC-BY-NC-4.0 (non-commercial); Vietnamese CC-BY-NC-4.0; Hindi, Croatian, Hebrew and Galician declare no licence; many others Apache-2.0 | Align per VAD segment of 30 s or less. Vendor-reported drift on 300 s concatenations is 2708 ms average, driven by non-English audio (B-WS06-334, -352 to -354, Tier C) |
| NVIDIA NeMo Forced Aligner (NFA) | Code Apache-2.0; model licence varies per checkpoint | Memory-bound on audio of an hour or more; 246.7 ms average drift at 300 s in the vendor comparison (B-WS06-334, Tier C) |
| Montreal Forced Aligner | Code MIT; models CC BY 4.0 (confirm per model page) | Per-language models; check each model's licence |
| Qwen3-ForcedAligner-0.6B | Apache-2.0 | 11 languages, up to 5 min per call. At 300 s the vendor reports 52.9 ms average accumulated shift (B-WS06-334, Tier C) and a third party measured 990.1 ms mean boundary error against 37.9 ms at 60 s (B-WS06-351, Tier B); the contradiction is unexplained (WS06 C13), so align segments of 60 s or less |
| torchaudio MMS_FA and `ctc-forced-aligner` | CC-BY-NC-4.0 | Non-commercial; not usable in a product without a licence change |

### 5.3 Word-to-speaker merge rules

1. **One clock.** Express every time as seconds from the start of the authoritative local recording. Add each chunk's offset before any join. The local recording is authoritative; cloud streaming output is a preview.
2. **Join on exclusive turns.** Assign each word to the diarization turn with the largest overlap with the word's interval; break ties by the word midpoint; assign words that fall in gaps to the nearest turn within a small tolerance and flag them.
3. **Overlap flag.** Where the diarizer reports more than one active speaker (Nemotron 3 emits overlap-aware frame outputs; Precision-3 emits crosstalk probabilities), mark the words `overlap` and treat their speaker as low confidence. Serialized ASR such as Whisper or VibeVoice cannot recover the second speaker, and NVIDIA's guide states that running a conventional ASR on diarized cuts is not equivalent when speakers overlap.
4. **Segment-only ASR.** Attribute whole segments. Do not interpolate word times inside a segment unless a forced aligner runs on that segment.
5. **Chunk and session reconciliation.** Labels from chunked or session-limited services are session-local (Meta Muse sessions of 60 min, streaming services, Zoom Live). Reconcile them across chunks by comparing speaker embeddings or by a post-meeting diarization pass; never merge by label name.
6. **Keep the layers.** Store ASR words, aligner output and diarizer turns as separate versioned layers and join on read, so any one layer can be re-run without losing the others.
7. **Keep chunk geometry matched.** For the NVIDIA streaming pairings, ASR context and diarizer buffer must stay aligned; do not tune them independently.
8. **Labels are not identities.** Anonymous speaker labels are session-scoped. Embeddings are still biometric-adjacent data (GDPR Art. 4(14) and 9, Illinois BIPA, WS05 section 2.1, not legal advice): store them only for explicit, consented, deletable enrolment.

| Field in the merged word record | Meaning |
|---|---|
| `start`, `end` | Seconds from the start of the local recording |
| `text` | Word as returned by the ASR |
| `speaker` | Session-local label, or `unknown` |
| `speaker_confidence` | From the diarizer if it provides one; absent otherwise |
| `overlap` | True when more than one speaker is active |
| `time_source` | `native`, `forced-aligned` or `segment` |
| `layer_versions` | ASR, aligner and diarizer identifiers |

## Limitations and open questions

- **No independent cpWER for the recommended cloud services.** Every cloud speaker-attributed figure is vendor-run (Tier C) or from Artificial Analysis (internal use); the tables that rank AssemblyAI-STT-3.7 and ElevenLabs Scribe v2 were run by AssemblyAI.
- **No end-to-end measurement pairs the best ASR with the best diarizer.** The measured pipelines are NVIDIA-run (DiCoW and Multitalker-Parakeet with Nemotron 3 Diarization), challenge baselines, and WhisperX in a Microsoft report; all other combinations here are proposed architectures (untested). This programme did not run any benchmark, install or device test.
- **Protocols differ.** NVIDIA tcpWER (5 s collar, CHiME-8 normaliser), the NOTSOFAR organisers' per-session mean, Microsoft MeetEval (collar not stated), the AssemblyAI cpWER tables (no collar or overlap rule) and the AA index are not interchangeable; rows in section 2 must not be compared across protocols.
- **Evidence gaps:** no phone-level pipeline benchmark; thermal and battery behaviour unmeasured; no meeting evidence beyond 8 speakers; no code-switching diarization evidence; no speaker-attributed benchmark beyond about one hour.
- **Contamination risk.** Nemotron 3.5 Transcribe lists AMI among its training sources; MLC-SLM train/test overlap for VibeVoice-ASR is not disclosed.
- **Licence and terms items left open, not resolved by assumption:** the Sortformer licence conflict (WS08 COM-F07 and C16) and NVIDIA licence drift (Sortformer v2 CC-BY-4.0 to v2.1 NVIDIA Open Model License); pyannote 4.x telemetry on by default (`PYANNOTE_METRICS_ENABLED=0`); WS05 NUM-09 (the ETH 11.2% DER aggregation is unstated, so it is not described as pooled); the text of California Penal Code section 632 was not retrieved (WS06 COM-F12) and the Picovoice Cobra terms were not retrieved (COM-F16); the CHiME-6 licence conflict (WS07 C13) bears on any model trained on CHiME-6; the Whisper-based aligner licences in 5.2.
- **Version ambiguity.** The Indic DiarBench ElevenLabs row does not state a Scribe version; AssemblyAI-STT-3.7-Realtime diarization is beta; Scribe v3 has only an AA diarization-index row (Source: Artificial Analysis (artificialanalysis.ai), internal use only, B-WS03-1680) and Scribe v3 Live has no speaker-attributed row in section 2.
- **Lifecycle dates that affect choices:** AssemblyAI Universal-3.5 and Universal-3 Pro are deprecated from 2026-11-17; the OpenAI gpt-4o-transcribe family is scheduled to shut down on 2027-02-26; Mistral Transcribe 2 is deprecated from 2026-10-31 and retires on 2027-04-30; Soniox v5 is removed on 2026-12-15 (replaced by v6, which is unbenchmarked) and appears in the nine-system streaming table; the Alibaba hosted qwen3-asr service goes offline on 2027-03-01 (the open Qwen3-ASR weights recommended in 4.9 are separate).
- **Boards.** Board ranks come from the scoring output and measure single models. The noisy-meetings board measures transcription only; the multilingual board rests largely on vendor-run results; the local real-time board has few ranked models. See the results-problem list returned with this section.
- **Open question:** whether a protocol-matched test of Nemotron 3 Diarization, community-1 and Precision-3 with one fixed ASR on the same meeting audio would reorder the recommendations. The programme has no such measurement, and none of the combinations above should be adopted as a default without one.

## Sources used

Source ids are from `data/source-registry.csv`; tier in brackets. Primary URLs are given in the scenario tables.

**Vendor documentation, pricing and hosting terms.** S-WS01A-032 Pricing [C]; S-WS01A-033 Models reference (llms/models.md) [C]; S-WS01A-056 Speech to Text capability overview [C]; S-WS01A-057 Models [C]; S-WS01A-082 Speech to text [C]; S-WS01A-084 Pricing and rate limits [C]; S-WS01A-088 Scribe API speech configuration [C]; S-WS01C-001 Speech to Text - GroqDocs [C]; S-WS01C-006 Workers AI Pricing [C]; S-WS01C-007 whisper-large-v3-turbo (Workers AI model page) [C]; S-WS01C-027 NVIDIA-Nemotron-3.5-Transcribe-30B-A4B model card [C].

**Model cards, leaderboards and ASR benchmarks.** S-WS02-019 NVIDIA-Nemotron-3.5-Transcribe-30B-A4B model card [C]; S-WS02-020 nvidia/multitalker-parakeet-streaming-0.6b-v1 model card [C]; S-WS02-096 huggingface_hub environment variables reference [C]; S-WS03-008 Speech to Text leaderboard - non-streaming table (rende... [B]; S-WS03-026 Coval Benchmarks - Speech-to-Text leaderboard + per-dat... [A]; S-WS03-031 Benchmarks [C].

**Diarization and speaker-attributed benchmarks.** S-WS05-011 OpenMOSS-Team/MOSS-Transcribe-Diarize (Hub API) [C]; S-WS05-014 VibeVoice-ASR Technical Report (arXiv 2601.18184v2) [B]; S-WS05-016 Benchmarking Diarization Models (arXiv 2509.26177) [B]; S-WS05-021 Introducing Precision-3, our new diarization model [C]; S-WS05-022 Who said what, live: combining real-time diarization an... [C]; S-WS05-024 Nemotron 3 Diarization: Advancing the Accuracy-Efficien... [B]; S-WS05-028 Benchmarks [C]; S-WS05-029 Picovoice speaker diarization benchmark (docs page) [C]; S-WS05-031 FluidAudio README (Swift SDK, Core ML / Apple Neural En... [C]; S-WS05-032 FluidAudio Documentation/Benchmarks.md [C]; S-WS05-035 diarizers-community/DiarizationLM-Gemma-4-E4B-v2 model... [C]; S-WS05-036 google/DiarizationLM-8b-Fisher-v2 model card [C]; S-WS05-039 Amazon Transcribe Developer Guide - Partitioning speake... [C]; S-WS05-053 AssemblyAI docs - Universal Streaming speaker diarization [C]; S-WS05-058 Recent Trends in Distant Conversational Speech Recognit... [B]; S-WS05-059 Summary of the NOTSOFAR-1 Challenge: Highlights and Lea... [B]; S-WS05-061 Indic DiarBench: A Multilingual Joint Diarization and A... [B]; S-WS05-066 argmaxinc/speakerkit-coreml model card [C]; S-WS05-067 The Second MLC-SLM Challenge: Multilingual Conversation... [A]; S-WS05-068 How background noise affects speaker diarization accuracy [C]; S-WS05-070 NVIDIA NeMo Framework user guide - Speaker diarization... [C]; S-WS05-075 pyannoteAI pricing [C]; S-WS05-080 ElevenLabs API reference - Speech to text (convert) [C]; S-WS05-094 Picovoice/falcon README [C]; S-WS05-097 Regulation (EU) 2016/679 (GDPR) - EUR-Lex [B].

**Signal chain, alignment and real-world audio.** S-WS06-004 Summary of the NOTSOFAR-1 Challenge: Highlights and Lea... [B]; S-WS06-014 CAST: A Deployed Speech-to-Text Cascade for Closed Capt... [B]; S-WS06-051 Speech-to-Text best practices [C]; S-WS06-324 WhisperX: Time-Accurate Speech Transcription of Long-Fo... [B]; S-WS06-369 CHiME-8 Task 1 (DASR) baseline [B]; S-WS06-399 torchaudio.pipelines.VOXPOPULI_ASR_BASE_10K_FR (also _D... [C]; S-WS06-401 whisperx/alignment.py (default alignment models) [C]; S-WS07-053 Qwen3-ASR Technical Report (arXiv 2601.21337v2) [C].

**Licences, privacy and confirmation checks.** S-WS09-009 pyannote.audio telemetry/config.yaml (main branch) [B]; S-WS09-014 WhisperX whisperx/alignment.py [B]; S-WS09-015 WhisperX vads/pyannote.py and diarize.py [B]; S-WS09-437 Picovoice/falcon LICENSE (SDK wrapper code licence) [C]; S-WS12CONFA-015 Universal Streaming speaker diarization (.md) [C]; S-WS12CONFA-024 Speech to Text capability overview [C]; S-WS12ORPHB-002 AirCaps AI Live-1 guide [C]; S-WS13TABT09-001 Use Nemotron-3-Diarization with Streaming ASR (ASR_INTE... [C]; S-WS13TABT09-016 Hugging Face Hub API: nvidia/Nemotron-3-Diarization (ga... [C]; S-WS13TABT34-013 Falcon Speaker Diarization SDK - Introduction (Picovoic... [C].

**Workstream documents consulted.** WS05 (sections 2.1 and 4.5, including the audit corrections), WS06 (sections 3.1 to 3.5), WS07, WS08 (sections 3.6.3 to 3.8) and the WS10 audit notes for WS05 and WS06; the catalog (`data/model-catalog.json`) and benchmark table (`data/model-benchmarks.csv`) carry the per-model facts and the B- ids cited above.
