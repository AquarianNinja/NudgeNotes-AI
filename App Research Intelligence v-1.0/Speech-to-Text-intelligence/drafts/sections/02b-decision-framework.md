# 02b — Final decision framework (spec §20)

### Key findings

1. **Four of the 13 decisions have a definitive pick; nine get a conditional choice.** Definitive: best overall cloud (AssemblyAI-STT-3.7), best cloud real-time for meetings with speaker labels (AssemblyAI-STT-3.7-Realtime-Agent), best diarization system (NVIDIA Nemotron 3 Diarization) and best cost-efficient cloud transcript (Whisper large-v3-turbo on a hosted route). The rest depend on language, device class or a missing measurement. No decision reaches more than **Medium** confidence: no candidate has an independent, reproducible measurement on meeting-room audio.
2. **Cloud: AssemblyAI-STT-3.7, then ElevenLabs Scribe v2.** They hold no-AA ranks 1 and 2 on the cloud batch board (A) and the overall production board (O), with narrow rank ranges. Both rest mainly on a benchmark run by AssemblyAI (Tier C, conflict of interest). The with-AA leader MAI-Transcribe-2.5 is not a pick: it becomes provisional without Artificial Analysis (AA) rows and has no scored price and no stated lifecycle.
3. **Local: the board leaders are thinly evidenced, so the pick splits by language and device.** Moonshine Base leads the overall local board (B), the phone board (M) and the local value board (G2) in both variants, but its accuracy score is one comparison group and its speed score one utterance on one phone. Recommendation: Moonshine Base for English; Whisper small and medium and Parakeet TDT 0.6B v3 elsewhere. Phonon-2 (rank 1 on desktop) stays experimental.
4. **Live: speaker labels decide the cloud pick, and no local live engine has them.** The cloud real-time leaders (AirCaps AI Live-1; Gemini Transcribe Live 1 without AA) emit no speaker labels. AssemblyAI-STT-3.7-Realtime-Agent is the one live row that passes every roadmap gate and documents live diarization. On device, Moonshine Streaming (English) ships first and Nemotron 3.5 ASR Streaming 0.6B (multilingual) next. Only 7 local real-time models are ranked, a shortfall of 3 against the target of 10.
5. **Speakers: Nemotron 3 Diarization, with pyannote community-1 as the CPU and above-8-speaker fallback.** Every local ASR-plus-diarizer pairing other than those with a published measurement is a **proposed architecture (untested)**. With one fixed ASR, changing only the diarizer moves tcpWER by 13 points on AMI-SDM (NVIDIA-reported, Tier B).
6. **Three answers are decided by evidence gaps, not by rank.** Phone-speaker audio has no study of a modern ASR model on a phone loudspeaker re-recorded by a second device (gate V6). The noisy-meetings board (E) is one simulated far-field condition on read English. The multilingual board (F) rests on one vendor's harness for 13 of its 20 models.
7. **Privacy-first means a fully local stack with telemetry switched off.** pyannote.audio 4.x, Hugging Face Hub libraries and ONNX Runtime builds from v1.29.0 send data by default. "Audio never leaves the device" is documented, not tested (gate V1). The cloud fallback with the cleanest data terms is Speechmatics Enhanced or Soniox real-time v6, both Next-release items.
8. **No recommendation, preset or default here rests on an AA rank.** With-AA ranks are shown only beside the no-AA rank, and each table that shows them carries the AA source and internal-use note.

### Scope and evidence base

This part answers spec §20: the 13 "best for" decisions, each with a recommendation, a runner-up, the supporting evidence, the limitations and a confidence label, followed by the integrate-now / next / experimental / excluded summary. Ranks, rank ranges and board confidence are copied from `data/scoring/results.json` and `data/scoring/results-noaa.json` (2026-12-14) by script. Lifecycle, price, licence and privacy facts are the catalogue and checklist values summarised in drafts 03a to 11. The tiering is that of the roadmap (11). The programme ran no benchmark, installation, device test or security audit, and nothing here is legal advice.

## How to read the recommendations

- **Rank cells** read `board R1-rank / no-AA rank (p5–p95, board confidence)`. The range and confidence are those of the no-AA variant. `no-AA prov. (AA-dependent; …)` means the model drops to provisional without AA rows; the range then comes from the with-AA run. `prov.` means provisional in both variants.
- **Board codes and sizes** (ranked with AA / without AA; target from spec §11):

| Code | Board | Ranked (with AA / no-AA) | Target | Shortfall |
|---|---|---|---|---|
| A | Cloud batch | 60 / 29 | 30 | none with AA; 1 without AA |
| C1 | Cloud real-time | 48 / 34 | 10 | none |
| C2 | Local real-time | 7 / 7 | 10 | 3 |
| B | Overall local (offline suitability) | 40 / 39 | 10 | none |
| M / Dk / S | Local phone / desktop / workstation and server | 12 / 12 · 33 / 32 · 31 / 30 | — | — |
| D | Diarization | 38 / 21 | 10 | none |
| E | Noisy multi-speaker meetings | 25 / 25 | — | — |
| F | Multilingual and code-switching | 20 / 20 | — | — |
| G1 / G2 | Value cloud / value local | 47 / 21 · 37 / 36 | — | — |
| O | Overall production (cloud) | 82 / 53 | — | — |

- **Decision confidence** uses the roadmap scale (11 §1.2). **Medium** is the ceiling: the pick is ranked in the no-AA variant with board confidence Medium or High, is GA, and has no open licence or terms item that affects use. **Low** applies when the pick is AA-dependent, rests on a single vendor-run benchmark or one comparison group, has an uncertain lifecycle, or carries an open licence, terms or identity item. Board confidence ("Medium (0.61)" and so on in the results files) measures coverage and evidence tier, not construct validity.
- **Definitive** means the evidence supports one pick for the stated scope. **Conditional** means the choice depends on a stated condition (language, device, speaker count) or that the evidence does not support a pick at all; the conditional choice is then given.
- **Lifecycle rule.** Deprecated or retired models are never recommended, whatever their rank. Dates are in the closing summary.
- **AA terms.** AA rows are internal decision material (`data/scoring/wiring-decisions.md`). *Source: Artificial Analysis (artificialanalysis.ai), internal use only*, applies to every with-AA rank in this document. Presets and in-product guidance use the no-AA variant (10c).
- **Every cloud pick is a counsel item.** Vendor terms were read as summaries (09b). "Integrate now" for a cloud model means "build now, ship after counsel clears the vendor terms".

## 1. Best overall cloud

**Verdict: definitive. Confidence: Medium.**

| Field | Content |
|---|---|
| Recommendation | **AssemblyAI-STT-3.7, pre-recorded** (`assemblyai/assemblyai-stt-3-7`). Words, word timestamps, speaker labels and language detection come from one request. Scored batch price $0.23 per audio hour including the $0.02/h diarization surcharge; 32 languages; native diarization. Roadmap tier: Integrate now. |
| Runner-up | **ElevenLabs Scribe v2** (`elevenlabs/scribe_v2`). $0.20/h; 90+ languages; diarization up to 32 speakers with no surcharge. Integrate now. |
| Board evidence | STT-3.7: A 2 / no-AA 1 (1–1, Medium); O 1 / no-AA 1 (1–4, Medium); D 9 / no-AA 8 (5–13, Medium); F 2 / no-AA 2 (2–2, Medium).<br>Scribe v2: A 3 / no-AA 2 (2–2, Medium); O 2 / no-AA 2 (2–4, Medium); F 1 / no-AA 1 (1–1, Medium); D 21 / no-AA 17 (15–17, Medium). |
| Decisive evidence | Accuracy over 13 comparison groups (STT-3.7) and 19 (Scribe v2) in AssemblyAI's batch harness at default settings, for example AMI-IHM WER 8.2 against 10.1 (B-WS03-3984, B-WS03-4002; Tier C, vendor-run). Speaker-attributed cpWER, mean of AMI, CallHome, DiPCo and NOTSOFAR-1: 24.22 against 26.41 (B-WS05-752, B-WS05-756; Tier C; AssemblyAI ran the table and ranks itself first). Both sit on the no-AA score–price frontier with Whisper large-v3-turbo (chart below). |
| Why not the with-AA leaders | MAI-Transcribe-2.5 is A 1 / no-AA prov. (AA-dependent; 1–2, Medium), with no scored price and lifecycle "unknown". Scribe v3, MAI-Transcribe-2, Zoom Scribe Pro v2.1 and Gemini Transcribe 1 also become provisional without AA (03b). |
| Limitations | STT-3.7: training on customer audio is on by default on the US endpoint and free accounts cannot opt out; no zero-retention option for pre-recorded audio; released 2026-11-17, the day Universal-3 Pro and Universal-3.5 Pro were deprecated, so pin the model id. Scribe v2: training on by default; zero retention for Enterprise only; version pinning "unknown". Both: one evaluator family for most accuracy and all cpWER evidence; no documented overlapping-speaker output; no measurement above about one hour or above 8 speakers (06b). |
| Primary URL | https://www.assemblyai.com/docs/getting-started/models · https://elevenlabs.io/docs/models |

*With-AA ranks: Source: Artificial Analysis (artificialanalysis.ai), internal use only. The pick rests on the no-AA rank.*

![Cloud batch: board score against scored price, no-AA variant](charts/p-cloud-batch-score-vs-price-noaa.svg)

No-AA frontier rows (`charts/data/p-cloud-batch-score-vs-price-noaa.csv`): Whisper large-v3-turbo $0.0308/h, score 7.41 (no diarization); Scribe v2 $0.20/h, 8.21; AssemblyAI-STT-3.7 $0.23/h, 8.42. The frontier is not capability-aware: the cheapest point has no speaker labels (07a §2.4).

Sources: [S-WS01A-031], [S-WS01A-057], [S-WS05-028], [S-WS03-031], [S-WS11CLOUD5A-011].

## 2. Best overall local

**Verdict: conditional on language. Confidence: Low for the English pick, Medium for the multilingual picks.**

| Field | Content |
|---|---|
| Recommendation, English meetings | **Moonshine Base** (`moonshine-ai/moonshine-base`). 246 MB fp32 (about 63 MB 8-bit ONNX); MIT for the English file; runtimes for iOS, Android, macOS, Linux, Windows, WASM and Raspberry Pi. Integrate now. |
| Recommendation, other languages | **Whisper small** on phones and laptops and **Whisper medium** on laptops and workstations (99 language tags, MIT). **Parakeet TDT 0.6B v3** for the 25 European languages on desktops, Apple silicon and servers (CC-BY-4.0). All Integrate now. |
| Runner-up | Whisper small (multilingual, smallest Whisper size with a phone measurement). |
| Board evidence | Moonshine Base: B 1 / no-AA 1 (1–1, Medium); M 1 / no-AA 1 (1–1, Medium); Dk 2 / no-AA 2 (1–2, Medium); G2 1 / no-AA 1 (1–1, High).<br>Whisper small: B 6 / no-AA 6 (4–10, Medium). Whisper medium: B 7 / no-AA 9 (6–15, Medium); S 1 / no-AA 1 (1–2, Medium).<br>Parakeet TDT 0.6B v3: B 10 / no-AA 12 (10–15, Medium); S 5 / no-AA 7 (5–15, High). |
| Decisive evidence | Moonshine Base accuracy is one comparison group: 10.09% mean WER on the 7-set Open ASR average under *simulated* 8-bit quantisation (B-WS08-308; Tier B, Feng et al.). Its speed score is one 7.7 s English utterance on one phone, RTF 0.0542 (B-WS08-375; Tier C). Parakeet v3 has Tier A cross-model evidence: in the Open ASR Leaderboard paper snapshot (A100) it pairs a 6.32 average WER with RTFx above 3,300 (04). |
| Why not the board's rank 2 | Phonon-2 (B 2 / no-AA 2 (2–2, Medium)): every score is vendor-run on one Apple M5 Pro laptop; open CHiME-6 (CC-BY-SA-4.0) training-audio item (WS07 C13); successors Phonon-2.5 (2026-10-22) and Phonon-Nano (2026-12-10) were not scored. Experimental. TheWhisper Large V3 Turbo (B 3): optimised engines need a vendor token. Experimental. |
| Limitations | Board B measures offline suitability: accuracy is 30% of the weight. The open models with the lowest Tier A average WER in that snapshot (Cohere Transcribe 5.42, Granite 4.0 1B Speech 5.52, Canary-Qwen-2.5B 5.63) rank 28, 22 and 40 on B (04). Moonshine is English only and its vendor acknowledges hallucination and repetition risk; the sherpa-onnx "Base-EN v2" package behind the speed figure may be a different release (WS08-ID-10). No local ASR model diarizes (see 7 and 8). Offline operation is documented for all ten top models and tested for none. |
| Primary URL | https://huggingface.co/moonshine-ai/moonshine-base · https://huggingface.co/openai/whisper-small · https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |

Sources: [S-WS09-167], [S-WS08-054], [S-WS08-057], [S-WS02-006], [S-WS11OPEN1-005], [S-WS01C-022], [S-WS02-001], [S-WS08-096].

## 3. Best mobile-only

**Verdict: conditional on language and phone class. Confidence: Low.**

| Field | Content |
|---|---|
| Recommendation | **Moonshine Base** (English) on mid-range and flagship phones; **Moonshine Tiny** (`moonshine-ai/moonshine-tiny`, 108 MB fp32, about 28 MB 8-bit) on low-end phones (2 to 3 GB RAM). Integrate now. |
| Runner-up | **Whisper small** for multilingual meetings on flagship and Pixel-class phones only. Integrate now. |
| Board evidence | Moonshine Base: M 1 / no-AA 1 (1–1, Medium). Moonshine Tiny: M 3 / no-AA 3 (3–5, Medium). Whisper small: M 4 / no-AA 4 (3–5, Medium). Parakeet TDT 0.6B v3: M 9 / no-AA 9 (7–10, Medium), Next release on phones. |
| Decisive evidence | On a 2 GB entry phone Moonshine Base reaches RTF 0.61, against 6.39 for Whisper small and 2.25 for Whisper base.en (04, 08; Tier C). The only cross-device phone table (six phones, stock sherpa-onnx, CPU) puts Whisper small at RTF 0.27–0.47 on flagship and Pixel-class phones and 2.21 and 7.66 on two entry devices, where 21 and 8 of 100 utterances finished (08). |
| Why not the board's rank 2 | Phonon-2 (M 2 / no-AA 2 (2–2, Medium)): its card lists no phone benchmark and its mobile speed score comes from a laptop. Parakeet v3 takes its mobile speed score from the same Apple M5 Pro laptop run. |
| Limitations | Speed evidence exists for 4 of the 12 ranked phone models, and only 2 were measured on a phone. No battery or thermal data exist for any phone runtime. Naive 4-bit quantisation roughly doubles Moonshine Tiny's WER (12.72% to 25.38%, Tier B; 11). Two phone-board models carry server-only device tags (10c). Offline mobile ASR-plus-diarization pipelines are proposed architectures only (06b scenario 5, Low). Gate V2 (phone runs on three phone classes) must pass before "recommended for this device" is shown. |
| Primary URL | https://huggingface.co/moonshine-ai/moonshine-base · https://huggingface.co/moonshine-ai/moonshine-tiny |

Sources: [S-WS09-167], [S-WS08-057], [S-WS02-006].

## 4. Best desktop-local

**Verdict: conditional on language and hardware. Confidence: Low (English pick), Medium (multilingual picks).**

| Field | Content |
|---|---|
| Recommendation, English on any laptop including CPU-only | **Moonshine Base**. Integrate now. |
| Recommendation, Apple silicon, NVIDIA GPU, long recordings, 25 European languages | **Parakeet TDT 0.6B v3** through FluidAudio Core ML or parakeet-mlx (Apple), ONNX or GGUF q8_0 (CPU), NeMo (GPU). Integrate now. |
| Runner-up | **Whisper medium and Whisper small** through whisper.cpp, faster-whisper, WhisperKit or MLX, for languages outside the Parakeet v3 set. Integrate now. |
| Board evidence | Moonshine Base: Dk 2 / no-AA 2 (1–2, Medium).<br>Parakeet TDT 0.6B v3: Dk 9 / no-AA 9 (6–12, Medium); S 5 / no-AA 7 (5–15, High).<br>Whisper medium: Dk 7 / no-AA 7 (4–11, Medium); S 1 / no-AA 1 (1–2, Medium). Whisper small: Dk 4 / no-AA 4 (3–8, Medium). |
| Decisive evidence | Parakeet v3: Tier A Open ASR Leaderboard paper snapshot (04); AMI-IHM WER 10.6 in AssemblyAI's harness (B-WS03-4074; Tier C). Whisper medium: LibriSpeech test-clean WER 3.3 in Picovoice's batch benchmark (B-WS03-1879; Tier C, vendor-run). Moonshine Base: as in 2. |
| Why not the board's rank 1 | Phonon-2 (Dk 1 / no-AA 1 (1–2, Medium)): see 2; it trails Parakeet v3 on most Open ASR sets in its vendor's own table (7-set mean 5.21 against 4.96; 11). Moondream Parakeet Ultra (Dk 5): its Photon runtime declares no licence and sends telemetry about every 60 seconds with no documented opt-out (09b). Granite Speech 5.0 470M TurboCTC (Dk 6): Next release. |
| Limitations | Speed evidence exists for 7 of 32 no-AA desktop models (10c); the Phonon-2 and Parakeet speed scores come from one Apple M5 Pro. INT8 gains depend on runtime and hardware (08). Parakeet v3 is CC-BY-4.0 (attribution). When paired with Nemotron 3 Diarization the 8-speaker cap applies (7). |
| Primary URL | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 · https://huggingface.co/openai/whisper-medium |

Sources: [S-WS01C-022], [S-WS11OPEN1-005], [S-WS03-012], [S-WS08-096].

## 5. Best cloud real-time

**Verdict: definitive for live meetings that need speaker labels (Medium); conditional for captions only (Low).**

| Field | Content |
|---|---|
| Recommendation | **AssemblyAI-STT-3.7-Realtime-Agent** (`assemblyai/assemblyai-stt-3-7-realtime-agent`), built as one adapter with `-Realtime`. $0.57/h streaming; 32 languages; live diarization documented. Integrate now. |
| Runner-up, with speaker labels | **Soniox STT real-time v6** (`soniox/stt-rt-v6`). $0.12/h; 60+ languages; diarization up to 15 speakers; 12 of 12 cloud checklist items met, including no training by default and a zero-retention option. Next release. |
| Runner-up, captions only | **Gemini Transcribe Live 1** (`google/gemini-transcribe-live-1`). No-AA rank 1 on C1; $0.38/h; 88 languages; no speaker labels and no word timestamps; released 2026-12-10. Next release. |
| Board evidence | STT-3.7-Realtime-Agent: C1 6 / no-AA 7 (6–10, High); E 2 / no-AA 2 (2–3, High); O 5 / no-AA 5 (3–7, High).<br>Soniox v6: C1 15 / no-AA 15 (13–17, High); E 12 / no-AA 11 (10–13, High).<br>Gemini Transcribe Live 1: C1 9 / no-AA 1 (1–6, High); O 9 / no-AA 3 (1–12, Medium). |
| Decisive evidence | Coval streaming WER 1.1% on spontaneous turns (B-WS03-2707; Tier A) and Pipecat pooled semantic WER 0.60 (B-WS01A-019; Tier B). Coval far-field WER 1.6% (B-WS03-2840; Tier A). Live speaker-attributed cpWER 24.25 for STT-3.7-Realtime streaming diarization on five vendor sets, 466 recordings, 83 h (B-WS01A-009; Tier C, vendor-reported). Time to final p50 is 51.7 ms on Coval (B-WS03-3100) and 289 ms on Pipecat (B-WS03-3168): the same service differs by evaluator, so latency is scored relative to each evaluator (wiring decision W5). |
| Why not the C1 leaders | AirCaps AI Live-1 (C1 1 / no-AA 2 (1–7, High)): its API refuses diarization, suppresses background voices by default and trains on customer audio by default. Zoom Scribe API Pro (C1 2 / no-AA 3 (2–5, High)): English only; terms bar sharing credentials or need consent; residency and retention unknown. Meta Muse Voice Transcribe 1.0 (C1 3 / no-AA 6 (1–9, High)): lowest streaming cpWER in a competitor-run table (24.23, B-WS05-642; Tier C) but turn-level timestamps only, O no-AA 25, and its model page was blocked during verification (not re-verified). Rumble-2 (C1 4 / no-AA 4 (2–5, High)): price conflict between AA ($1.34/h) and the vendor (EUR 0.16/0.24 per h), and its Coval attribution rests on a display label. Soniox v5 (C1 5): removed 2026-12-15, requests route to v6. |
| Limitations | Training on by default on the US endpoint (opt-out exists). Billed on connection time, so idle minutes cost money (09a). The only measured live diarization is vendor-run. Endpointing defaults are tuned for voice agents (gate V7). Streaming was less accurate than the same vendor's batch model in all 8 AA pairs (05). Gemini Transcribe Live 1's no-AA rank 1 rests on a benchmark that uses Gemini-generated references and judge (wiring decision W10; 10c). |
| Primary URL | https://www.assemblyai.com/docs/getting-started/models · https://docs.soniox.com/stt/models · https://aistudio.google.com/docs/models/gemini-transcribe-live-1 |

*With-AA ranks: Source: Artificial Analysis (artificialanalysis.ai), internal use only.*

![Cloud real-time: board score against scored price, no-AA variant](charts/p-cloud-realtime-score-vs-price-noaa.svg)

No-AA frontier rows (`charts/data/p-cloud-realtime-score-vs-price-noaa.csv`): Soniox real-time v5 $0.12/h (deprecated, removed 2026-12-15), Muse Voice Transcribe 1.0 $0.18/h, AirCaps AI Live-1 $0.20/h, Gemini Transcribe Live 1 $0.38/h. None of the frontier members that remain available documents both stable live speaker labels and word timestamps, which is why the pick sits off the frontier.

Sources: [S-WS01A-031], [S-WS01A-033], [S-WS01A-061], [S-WS09-316], [S-WS01A-044], [S-WS03-026], [S-WS01A-098], [S-WS05-028].

## 6. Best local real-time

**Verdict: conditional on language and hardware. Confidence: Low.**

| Field | Content |
|---|---|
| Recommendation, English on phones and laptops | **Moonshine Streaming**: Medium (1.07 GB) for flagship phones and laptops, Small (562 MB) for mid-range phones, Tiny (178 MB) for low-end phones. MIT. One adapter. Integrate now. |
| Runner-up, multilingual on desktop, Apple silicon or GPU | **NVIDIA Nemotron 3.5 ASR Streaming 0.6B** (`nvidia/nemotron-3.5-asr-streaming-0.6b`). OpenMDW-1.1; 2.55 GB (GGUF q8_0 742 MB); 40 language-locales, 32 usable without fine-tuning; no documented mobile build. Next release, after a licence re-read at the pinned revision and a telemetry-off configuration. |
| Board evidence | Nemotron 3.5 ASR Streaming: C2 1 / no-AA 1 (1–2, Medium).<br>Moonshine Streaming Medium: C2 2 / no-AA 2 (2–4, Medium); Small: C2 3 / no-AA 3 (2–3, Medium); Tiny: C2 4 / no-AA 4 (1–4, Medium). |
| Decisive evidence | Picovoice streaming benchmark (Tier C, vendor-run): LibriSpeech test-clean WER 3.4 (Nemotron) against 5.9 (Moonshine Medium) (B-WS03-1919, B-WS03-1954); test-other 7.8 against 11.4 (B-WS03-1920, B-WS03-1955). Moonshine Medium word-emission latency 640 ms (B-WS03-1974). |
| Limitations | 7 models ranked against a target of 10 (shortfall 3). Every score comes from one vendor-run benchmark, and its word-emission delay is not comparable with cloud time to final. None of the seven emits speaker labels; live labels on device are a proposed two-pass design (live captions, then batch re-diarization of the recording). Moonshine Streaming bundles `ten-vad.onnx` under the TEN VAD licence (exclude it when mirroring; 09b). Moonshine decoder latency grows with transcript length; Tiny's WER is high (28.7% on LibriSpeech other; 11). Apple SpeechTranscriber is provisional (coverage 20%). |
| Primary URL | https://huggingface.co/moonshine-ai/moonshine-streaming-medium · https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b |

Sources: [S-WS02-046], [S-WS09-170], [S-WS01C-023], [S-WS03-012].

## 7. Best speaker diarization system

**Verdict: definitive for desktops and servers up to 8 speakers (Medium); conditional above 8 speakers or on CPU-only devices.**

| Field | Content |
|---|---|
| Recommendation | **NVIDIA Nemotron 3 Diarization** (`nvidia/nemotron-3-diarization`). About 99M parameters; streaming at 0.32 s or offline; documented overlapping output; 9 of 9 diarization checklist items; OpenMDW-1.1, ungated; Core ML port for Apple devices. Integrate now (desktop and server). |
| Runner-up | **pyannote speaker-diarization community-1** (`pyannote/speaker-diarization-community-1`). CPU-capable, no fixed speaker cap, so it is the route above 8 speakers; CC-BY-4.0 weights (gated download), MIT code. Integrate now. |
| Board evidence | Nemotron 3 Diarization: D 1 / no-AA 1 (1–1, Medium), rank 1 in every weight set.<br>community-1: D 8 / no-AA 9 (7–11, Medium). |
| Decisive evidence | Argmax OpenBench DER, no collar, forced-alignment references (Tier C, port-vendor harness): AMI-IHM 9 against 36 for community-1 (B-WS05-552, B-WS05-502); AISHELL-4 11 against 12 (B-WS05-550, B-WS05-500). In a pipeline with one fixed ASR (DiCoW v3.3), AMI-SDM tcpWER is 17.06 with Nemotron 3 against 30.11 with Sortformer v2.1 (B-WS05-166, B-WS05-158; NVIDIA, Tier B). |
| Why not ranks 2 to 7 | Streaming Sortformer 4spk v2 (D 2 / no-AA 2 (2–4, Medium)): 4-speaker cap; open Core ML port licence conflict (WS08 COM-F07); v2.1 is under the NVIDIA Open Model License, one of six NVIDIA licence regimes (licence drift). Nemotron 3.5 Transcribe 30B-A4B (D 3 / no-AA prov., AA-dependent; 2–6, High): a joint ASR model, self-hosted only. pyannoteAI Precision-2 (D 4 / no-AA 3 (2–7, Medium)) and Precision-3 (D 5 / no-AA 4 (3–6, High)): the strongest third-party accuracy evidence (independent ETH study; lowest DER on 5 of 11 OpenBench sets), but closed, the commercial-use item reads "no" under the current terms, and the on-premises package requires usage telemetry. DiariZen (D 7): CC-BY-NC-4.0 weights, excluded. |
| Limitations | 8-speaker cap; Earnings-21 speaker-count accuracy 25% (OpenBench). Its DER evidence comes from NVIDIA and Argmax only, and forced-alignment references favour it. CPU and phone speed are unmeasured. Overlap handling is documented, not measured (wiring decision W13). DER is never pooled across scorers: the same community-1 output scores 9.4% or 20.3% depending on the scorer (06a). pyannote.audio 4.x sends telemetry by default (`PYANNOTE_METRICS_ENABLED=0`). The ETH study's 11.2% "overall" DER has no stated aggregation method (WS05 NUM-09, not independently verified). Gate V5 (same audio, same ASR, three diarizers) has not run. |
| Primary URL | https://huggingface.co/nvidia/Nemotron-3-Diarization · https://huggingface.co/pyannote/speaker-diarization-community-1 |

*With-AA ranks: Source: Artificial Analysis (artificialanalysis.ai), internal use only.*

Sources: [S-WS01C-076], [S-WS05-024], [S-WS05-018], [S-WS05-001], [S-WS05-032], [S-WS09-426].

## 8. Best ASR + diarization combination

**Verdict: conditional on where audio may go. Cloud: definitive (Medium). Local: the Whisper stack is the measured option (Medium for DER and WER only); the best published local pair is experimental.**

Status codes follow 06b: `M-service` and `M-pipeline` mean a published speaker-attributed or pipeline measurement exists; **proposed architecture (untested)** means it does not.

| Lane | Combination | Status | Evidence (tier) | Roadmap tier | Confidence |
|---|---|---|---|---|---|
| **Cloud batch — recommendation** | AssemblyAI-STT-3.7 with native speaker labels | `M-service` | cpWER 24.22, mean of AMI, CallHome, DiPCo, NOTSOFAR-1; per set 21.6 / 15.9 / 28.1 / 31.2 (B-WS05-752; B-WS03-4492 to -4495; C, AssemblyAI-run) | Integrate now | Medium |
| Cloud batch — runner-up | ElevenLabs Scribe v2, `diarize=true` | `M-service` | cpWER 26.41 on the same four sets (B-WS05-756; C, competitor-run) | Integrate now | Medium |
| Cloud live | AssemblyAI-STT-3.7-Realtime(-Agent) live diarization, then batch re-diarization of the local recording | live pass `M-service`; two-pass **proposed architecture (untested)** | cpWER 24.25 on five vendor sets (B-WS01A-009; C) | Integrate now (live); Next release (two-pass) | Low |
| **Local desktop, any language — recommendation** | Silero VAD → faster-whisper (Whisper small or medium) → forced alignment → pyannote community-1, joined on word time in the app | `M-pipeline` for DER and WER only (WhisperX) | WhisperX DER 18.27 / 23.05 and WER 24.12 / 39.65 on AMI-IHM / AMI-SDM (B-WS05-354 to -357; B, Microsoft Research, versions not stated); no cpWER | Integrate now | Medium |
| Local desktop, fast path | Silero VAD → Parakeet TDT 0.6B v3 → Nemotron 3 Diarization (community-1 above 8 speakers) | **proposed architecture (untested)** | Components only: Parakeet v3 S 5 / no-AA 7; Nemotron 3 D 1 / no-AA 1 | Integrate now as selectable; not a default before gates V4 and V5 | Low |
| Local GPU workstation, best published pair | DiCoW v3.3-large + Nemotron 3 Diarization (soft masks) | `M-pipeline` | tcpWER 17.06 / 18.95 on AMI-SDM / NOTSOFAR-1 SC against an oracle-diarization ceiling of 15.27 / 15.45 (B-WS05-166, -168, -150, -152; B, NVIDIA-reported) | Experimental | Low |
| Local live | Multitalker-Parakeet Streaming (1.12 s) + Nemotron 3 Diarization | `M-pipeline` | tcpWER 21.18 on AMI-SDM (B-WS05-146; B, NVIDIA) | Experimental | Low |
| Single joint model | Nemotron 3.5 Transcribe 30B-A4B; VibeVoice-ASR | `M-service` | cpWER 17.34 on AMI-SDM, AMI in its training-source list (B-WS02-047; C); VibeVoice 28.82 on AMI-SDM (B-WS05-341; B) | Experimental | Low |
| Mobile | Apple: FluidAudio with Parakeet v3 + Nemotron 3 Diarization (Core ML). Android: sherpa-onnx with Moonshine Base or Whisper small + pyannote segmentation and embeddings | **proposed architecture (untested)** | None | Experimental | Low |

Reading of the table:

- **Prefer an integrated service or a measured pairing over a hand-built join.** The word-to-speaker join is where labels and word times drift (06b §5), and no benchmark isolates it (gate V4).
- **The diarizer is the larger lever.** With DiCoW v3.3 fixed, AMI-SDM tcpWER is 17.06 with Nemotron 3, 19.32 with DiariZen and 30.11 with Sortformer v2.1 (B-WS05-166, -154, -158; NVIDIA, Tier B).
- **Build the Whisper stack's join in the app rather than embedding WhisperX.** WhisperX is catalogued "restricted" because its default aligners for fr, de, es, it and vi are CC-BY-NC-4.0 and its diarizer download is gated. The catalogue records WhisperX as an `asr+diarization-service` with `weights_available: true`; it is a pipeline of separately licensed parts, and each part's licence must hold on its own.
- **DiCoW is not a near-term pick** despite the best published numbers: catalogue lifecycle "research", provisional on every board (coverage 25%), loading needs `trust_remote_code`, and the 8-speaker cap applies.

Sources: [S-WS05-028], [S-WS03-031], [S-WS01A-033], [S-WS05-014], [S-WS05-024], [S-WS05-065], [S-WS02-019], [S-WS06-300].

## 9. Best for phone-speaker audio

**Verdict: the evidence does not support a pick. Conditional choice by capture path. Confidence: Low.**

"Phone-speaker audio" covers two conditions with different evidence: (a) telephone-band or codec-compressed audio, from a telephony bridge or an imported call recording, and (b) a phone loudspeaker (speakerphone) re-recorded by the app's microphone or a second device.

| Condition | What the evidence shows | Conditional choice |
|---|---|---|
| (a) Telephone band or codec compression | Board E's telephony criterion is Coval WildASR phone-codec WER on read English, two codec conditions (Tier A): AssemblyAI-STT-3.7-Realtime-Agent 1.3% (B-WS03-2907), Zoom Scribe Pro v2.1 1.3% (B-WS03-2908), Universal-3.6 Pro 1.4% (B-WS03-2909). For local models only older or proxy rows exist: Speech Robust Bench audio-processing NWERD 12.7 for Whisper large-v2 against 88.8 for Whisper base (B-WS06-014, B-WS06-013; Tier B); Parakeet TDT 0.6B v2 average 6.05 → 6.32 under µ-law (B-WS06-092; Tier C). Large modern models lose little; small models lose a lot. | **AssemblyAI-STT-3.7** (Realtime-Agent live, batch for recordings). Runner-up: Zoom Scribe Pro (English only, Next release). Locally, prefer Whisper medium or larger over tiny and base. Capture per-party channels where the platform gives them (Twilio dual-channel for two-party calls; conferences give one mixed channel for everyone except the first recorded participant). |
| (b) Speakerphone, acoustic re-recording | **No study** measures a modern ASR model on a phone loudspeaker re-recorded by a second device (10a A7). Proxies only: LibriCSS loudspeaker replay in a meeting room raised WER from 4.9 (anechoic) to 11.8 for a 2020 hybrid ASR (B-WS06-071, B-WS06-072; Tier B); Google's re-recorded set v2 gave 6.4 WER for a frozen 2022 RNN-T (B-WS06-106; Tier B). | **No pick.** Offer this capture mode only behind an experimental flag until gate V6 (suite S3 with capture procedure P3) passes. Prefer a meeting or telephony API, or import of the OS's own call recording. On iOS, read the user-selected Voice Isolation mode and warn, because it may suppress the loudspeaker voice. |
| Same-device call capture | iOS and Android expose no third-party route for cellular or VoIP call audio (10a). | Excluded (roadmap 11 §8.2). |

Sources: [S-WS03-026], [S-WS06-001], [S-WS06-043], [S-WS06-029], [S-WS06-034], [S-WS06-265].

## 10. Best for noisy multi-speaker meetings

**Verdict: conditional; the board measures one synthetic condition. Confidence: Low.**

| Field | Content |
|---|---|
| Recommendation | **AssemblyAI-STT-3.7 family**: STT-3.7-Realtime-Agent for live capture and STT-3.7 batch on the raw single-channel track (06b scenario 8B). Integrate now. Pair it with the capture rules below, which carry the strongest evidence in this decision. |
| Runner-up | **Zoom Scribe Pro v2.1 / Zoom Scribe API Pro** (one API id, two catalogue records). English only; Next release pending written answers from Zoom on credential sharing, residency and retention. |
| Board evidence | Zoom Scribe Pro v2.1: E 1 / no-AA 1 (1–1, High). STT-3.7-Realtime-Agent: E 2 / no-AA 2 (2–3, High). Universal-3.5 Pro: E 3 / no-AA 3 (2–3, High), deprecated 2026-11-17, not recommended. |
| Decisive evidence | Coval WildASR far-field WER (FLEURS read English re-rendered "as if recorded at distance", Tier A): Zoom Scribe Pro v2.1 1.2% (B-WS03-2839), STT-3.7-Realtime-Agent 1.6% (B-WS03-2840). Phone-codec WER 1.3% for both (B-WS03-2908, B-WS03-2907). |
| Capture rules that the evidence supports | (1) **Multichannel input when an array exists**: the NOTSOFAR-1 winner scored tcpWER 10.8 on the multichannel track against 22.2 single-channel (B-WS05-855, B-WS05-853; challenge organisers, Tier A; a research system). (2) **Raw audio into a strong ASR**: generic single-channel denoising raised semantic WER in 40 of 40 configurations (Tier B, vendor-authored study), and Google advises against noise reduction and automatic gain control. (3) **Distance is the largest error source**: Whisper large-v2 goes from 16.9 WER on AMI close-talk to 36.4 on a single distant microphone (Whisper paper, Tier B). (4) Keep microphone and system audio as separate tracks; use reference-based echo cancellation. |
| Local option | DiCoW v3.3-large + Nemotron 3 Diarization on a single distant microphone (tcpWER 17.06 AMI-SDM, 18.95 NOTSOFAR-1 SC; NVIDIA, Tier B). Experimental (see 8). No local model is ranked on E: 241 of the 247 provisional records lack any far-field row (07b). |
| Limitations | E ranks 25 cloud **streaming** APIs on one simulated far-field condition of read, single-speaker English. There is no per-model evidence for overlapping speakers, echo, speakerphone capture or measured reverberation. Attribution on E is a documentation rubric; long-form evidence exists for 3 of 25 models (all AssemblyAI vendor-run). "High" board confidence on E measures evidence tier and coverage, not construct validity: read E as an English streaming-robustness ordering, not a meeting-room ordering. |
| Primary URL | https://www.assemblyai.com/docs/getting-started/models · https://developers.zoom.us/docs/ai-services/scribe.md · https://benchmarks.coval.ai/stt |

Sources: [S-WS03-026], [S-WS05-059], [S-WS06-002], [S-WS06-051], [S-WS06-005], [S-WS01A-087], [S-WS05-024].

## 11. Best multilingual

**Verdict: conditional on the language list. Confidence: Low.**

| Field | Content |
|---|---|
| Recommendation, cloud | **ElevenLabs Scribe v2**: 90+ languages (the capability page names 100); diarization up to 32 speakers; $0.20/h. Integrate now. Filter by the user's languages: a model must document every language the user names (10c preset 7). |
| Runner-up, cloud | **AssemblyAI-STT-3.7**: 32 languages only, so it fits fewer language lists. Integrate now. |
| Recommendation, local | **Whisper large-v3** (100 language tags: the 99 of earlier Whisper plus Cantonese) and **Qwen3-ASR-1.7B** (30 languages plus 22 Chinese dialects) on GPU or Apple silicon. Both Next release. Whisper small and medium (Integrate now) are the lighter multilingual options. |
| Board evidence | Scribe v2: F 1 / no-AA 1 (1–1, Medium). AssemblyAI-STT-3.7: F 2 / no-AA 2 (2–2, Medium). Whisper large-v3: F 4 / no-AA 4 (4–6, High). Qwen3-ASR-1.7B: F 7 / no-AA 7 (6–12, High). |
| Decisive evidence | Scribe v2: multilingual accuracy over 14 language groups in AssemblyAI's harness, for example Dutch WER 3.8 and French 5.2 (B-WS03-4862, B-WS03-4858; Tier C, vendor-run); code-switching over 7 groups, for example conversational English–Spanish WER 26.7 (B-WS03-4661; Tier C). Qwen3-ASR-1.7B: WenetSpeech test_meeting CER 5.88 (B-WS07-140; Tier C, vendor). |
| Why not other high ranks | Whisper large (the 2022 v1 checkpoint), F 3 / no-AA 3 (3–3, High): each of its four criteria rests on one comparison group (Svarah, HiKE, FLEURS Korean), so large-v3, with broader coverage, is preferred. Universal-3.5 Pro (F 5) is deprecated; Soniox `stt-async-v5` (F 8) is removed 2026-12-15. The newest generations (MAI-Transcribe-2 and -2.5, Gemini Transcribe 1, Soniox v6, Scribe v3 and v3 Live) are provisional on F: no multilingual accuracy row. |
| Limitations | 13 of the 20 F models take their multilingual, code-switching and accent scores from AssemblyAI's own benchmark (Tier C, conflict of interest, competitors at default settings). Code-switching is measured for 35 of 155 records with a sub-score; no scored set covers Hindi-English or Taglish, or switching inside a long meeting. F contains no AA rows, so the no-AA variant is identical. Multilingual speaker attribution is measured for English and one Indic set only (06b scenario 9). |
| Primary URL | https://elevenlabs.io/docs/models · https://huggingface.co/openai/whisper-large-v3 · https://huggingface.co/Qwen/Qwen3-ASR-1.7B |

Sources: [S-WS01A-056], [S-WS01A-057], [S-WS03-031], [S-WS01C-019], [S-WS01B-055], [S-WS07-053].

## 12. Best cost-efficient

**Verdict: definitive for a cloud transcript without speaker labels (Medium); conditional when labels are needed.**

| Field | Content |
|---|---|
| Recommendation, cloud transcript only | **Whisper large-v3-turbo on a hosted route** (Cloudflare Workers AI; scored price $0.0308 per audio hour). MIT weights, so the same model also runs locally. Integrate now (one hosted route). |
| Recommendation, cloud with speaker labels | **ElevenLabs Scribe v2** at $0.20/h with diarization at no surcharge. Runner-up: **AssemblyAI-STT-3.7** at $0.23/h including the $0.02/h diarization surcharge. Both are on the no-AA batch frontier (chart in 1). For live audio, Soniox real-time v6 at $0.12/h (Next release) is the cheapest scored live row with speaker labels among the items the roadmap carries. |
| Recommendation, on device | **Moonshine Base** (English): no per-hour fee, hardware cost only. Whisper small for multilingual. |
| Board evidence | Whisper large-v3-turbo: G1 1 / no-AA 1 (1–1, High); A 19 / no-AA 5 (3–11, Medium); O 15 / no-AA 6 (2–12, Medium).<br>Scribe v2: G1 6 / no-AA 5 (3–5, Medium). AssemblyAI-STT-3.7: G1 11 / no-AA 6 (4–8, Medium).<br>Moonshine Base: G2 1 / no-AA 1 (1–1, High). |
| Decisive evidence | Whisper large-v3-turbo average WER 7.83 on the Open ASR short-form set (best 5.47) and 11.0 long-form (best 7.32) (B-WS03-1739, B-WS03-1841; Tier A). Price: $0.000513 per audio minute on the host's model page (Tier C). At the 2,000 audio hours a month profile, list price is $61.60 a month (09a). |
| Why not other high ranks | GPT-4o mini Transcribe (G1 24 / no-AA 2 (2–4, Medium)): deprecated, snapshot shutdown 2027-01-20 and family shutdown 2027-02-26. Gemini 2.5 Flash-Lite (G1 3 with AA, provisional without): a token-derived estimate on a route new projects cannot buy. Soniox `stt-async-v5` (G1 no-AA 4): removed 2026-12-15. Parakeet TDT 0.6B v3 hosted ($0.09/h, G1 5 / no-AA 3 (2–7, Medium)): the roadmap carries Parakeet v3 as a local model, not as a hosted lane. |
| Limitations | The price is one host's compute-metered rate and the accuracy depends on that host's build. No diarization; word timestamps depend on the route. Accuracy is well behind the dedicated APIs. TCO tables leave out plan fees, residency uplifts, idle-time billing and per-channel billing; seven price-table decisions are open (W19 to W22, W25 to W27; 09a). |
| Primary URL | https://huggingface.co/openai/whisper-large-v3-turbo · https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/ |

*With-AA ranks: Source: Artificial Analysis (artificialanalysis.ai), internal use only.*

Sources: [S-WS01C-020], [S-WS01C-007], [S-WS03-011], [S-WS01A-058], [S-WS11CLOUD5A-003], [S-WS09-167].

## 13. Best privacy-first solution

**Verdict: conditional; the fully local stack is the pick, its offline behaviour is documented but untested. Confidence: Medium for licences and documentation, Low for the claim "audio never leaves the device" until gate V1 passes.**

| Field | Content |
|---|---|
| Recommendation | **Fully local pipeline**: Silero VAD (MIT) → ASR chosen by device and language (Moonshine Base for English; Whisper small or medium; Parakeet TDT 0.6B v3) → **Nemotron 3 Diarization** (OpenMDW-1.1, ungated, no default telemetry documented), or pyannote community-1 above 8 speakers → word-time join and local storage. No automatic fallback to a cloud route without the user's explicit authorization (spec §15). Integrate now. |
| Required build settings | Switch off default telemetry in pyannote.audio 4.x (`PYANNOTE_METRICS_ENABLED=0`), Hugging Face Hub libraries, ONNX Runtime official builds from v1.29.0, vLLM, OpenVINO tooling and ML Kit. WhisperX alignment downloads ignore `HF_HUB_OFFLINE`. Bundle model weights (community-1's download is gated) and pin each artefact to a commit SHA, re-reading its licence on upgrade (NVIDIA licence labels drift across artefacts). |
| Components that are not offline | Picovoice (online AccessKey validation), pyannoteAI on-premises (required usage telemetry), TheStage SDKs (token validation and engine downloads), Moondream Photon (telemetry about every 60 s, no documented opt-out). |
| Runner-up, when audio must go to a cloud | **Speechmatics Enhanced**: no training by default, zero-retention option, region choice and stated attestations all "yes"; version pinning "no". A 16 / no-AA 10 (4–18, Medium); D 14 / no-AA 7 (3–12, Medium); $0.75/h batch, $0.80/h streaming. Or **Soniox real-time v6**: 12 of 12 checklist items (its batch sibling v6 has no zero-retention option). Both Next release. |
| Not privacy-first by default | AssemblyAI (training on by default on the US endpoint; no zero retention for pre-recorded audio); ElevenLabs (training on by default; zero retention for Enterprise only); AirCaps, Cartesia, Gladia Free and Self-serve and Rev (training on by default); Amazon Transcribe (may store voice inputs unless an organisation-level opt-out is set); Mistral Voxtral 3 Public Preview (no zero retention, no opt-out, and preview data may be used for training); Gemini API free tier (used to improve Google products). |
| Decisive evidence | Licence and privacy checklist readings of 2026-12-14 (09b §7 and §9; `data/scoring/tables/integration-local.d`, `integration-cloud.d`, `integration-diarization.d`). These are documentation readings, not traffic captures. |
| Limitations | No network-disabled run or traffic capture exists for any stack (gate V1), and the egress gate is a design property, not a tested one (V11). Anonymous diarization still computes speaker embeddings, which some biometric rules cover; they stay on the device in this design (09b §10). Consent and notice flows need counsel review per jurisdiction (V12). Under BYOK the cloud runner-up's retention and training controls sit in the user's own account. |
| Primary URL | https://huggingface.co/nvidia/Nemotron-3-Diarization · https://github.com/snakers4/silero-vad · https://docs.speechmatics.com/speech-to-text/models.md |

Sources: [S-WS01C-076], [S-WS06-300], [S-WS05-001], [S-WS09-021], [S-WS09-426], [S-WS01B-003], [S-WS09-316], [S-WS11CLOUD5A-011].

## Decision summary table

Ranks are the no-AA rank and range on the board named. "Tier" is the roadmap tier of the recommendation (11).

| # | Decision | Recommendation | Runner-up | Verdict | Key evidence (no-AA) | Confidence | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Overall cloud | AssemblyAI-STT-3.7 | ElevenLabs Scribe v2 | Definitive | A 1 (1–1); O 1 (1–4) | Medium | Integrate now |
| 2 | Overall local | English: Moonshine Base. Other languages: Whisper small and medium; Parakeet TDT 0.6B v3 (European) | Whisper small | Conditional | B 1 (1–1); Whisper small B 6 (4–10) | Low (English) / Medium | Integrate now |
| 3 | Mobile-only | Moonshine Base (Tiny on low-end phones), English | Whisper small (flagship phones, multilingual) | Conditional | M 1 (1–1); M 4 (3–5) | Low | Integrate now |
| 4 | Desktop-local | English: Moonshine Base. Apple silicon or GPU, European languages: Parakeet TDT 0.6B v3 | Whisper medium and small | Conditional | Dk 2 (1–2); Dk 9 (6–12), S 7 (5–15) | Low / Medium | Integrate now |
| 5 | Cloud real-time | AssemblyAI-STT-3.7-Realtime-Agent (live speaker labels) | Soniox real-time v6 (labels); Gemini Transcribe Live 1 (captions only) | Definitive for labels | C1 7 (6–10); E 2 (2–3) | Medium | Integrate now |
| 6 | Local real-time | Moonshine Streaming Medium, Small, Tiny (English) | Nemotron 3.5 ASR Streaming 0.6B (multilingual, desktop and GPU) | Conditional | C2 2–4; C2 1 (1–2) | Low | Integrate now / Next release |
| 7 | Speaker diarization | Nemotron 3 Diarization (up to 8 speakers) | pyannote community-1 (CPU, above 8 speakers) | Definitive up to 8 speakers | D 1 (1–1); D 9 (7–11) | Medium | Integrate now |
| 8 | ASR + diarization | Cloud: STT-3.7 integrated. Local: Whisper stack + community-1 | Cloud: Scribe v2. Local: Parakeet v3 + Nemotron 3 (proposed architecture) | Conditional | cpWER 24.22 vs 26.41 (Tier C); WhisperX DER/WER (Tier B) | Medium / Low | Integrate now |
| 9 | Phone-speaker audio | No pick for speakerphone capture. Codec audio: AssemblyAI-STT-3.7 | Zoom Scribe Pro (English) | Not supported | Coval phone-codec 1.3% (Tier A); no speakerphone study | Low | Experimental (capture mode) |
| 10 | Noisy multi-speaker | AssemblyAI-STT-3.7 family plus multichannel, raw-audio capture | Zoom Scribe Pro v2.1 | Conditional | E 2 (2–3); E 1 (1–1) | Low | Integrate now |
| 11 | Multilingual | Cloud: Scribe v2. Local: Whisper large-v3, Qwen3-ASR-1.7B | AssemblyAI-STT-3.7 (32 languages) | Conditional | F 1 (1–1); F 4 (4–6); F 7 (6–12) | Low | Integrate now / Next release |
| 12 | Cost-efficient | Whisper large-v3-turbo hosted ($0.0308/h, no labels); on device Moonshine Base | Scribe v2 ($0.20/h with labels); AssemblyAI-STT-3.7 ($0.23/h) | Definitive (transcript only) | G1 1 (1–1); G2 1 (1–1) | Medium | Integrate now |
| 13 | Privacy-first | Fully local stack (VAD → Moonshine, Whisper or Parakeet → Nemotron 3 Diarization), telemetry off | Speechmatics Enhanced; Soniox real-time v6 | Conditional | Checklists (documentation) | Medium (docs) / Low (offline untested) | Integrate now / Next release |

```mermaid
flowchart TD
  Q1{"May audio leave the device?"} -->|No| L1{"Live or recorded?"}
  Q1 -->|Yes| C1{"Live or recorded?"}
  L1 -->|Recorded| L2{"English only?"}
  L2 -->|Yes| LM["Moonshine Base (Tiny on low-end phones)"]
  L2 -->|No| LW["Whisper small or medium; Parakeet v3 on Apple silicon or GPU"]
  LM --> LD["+ Nemotron 3 Diarization; community-1 above 8 speakers"]
  LW --> LD
  L1 -->|Live| LS["Moonshine Streaming (English) or Nemotron 3.5 Streaming; captions only, re-diarize after"]
  C1 -->|Recorded| CB["AssemblyAI-STT-3.7; Scribe v2 for many languages or above 30 speakers"]
  C1 -->|Live| CL{"Speaker labels needed?"}
  CL -->|Yes| CR["AssemblyAI-STT-3.7-Realtime-Agent"]
  CL -->|No| CG["Gemini Transcribe Live 1 (Next release)"]
  CB --> G["Counsel review of terms; no default before 07c P12 gates"]
  CR --> G
```

## Integrate now / next / experimental / excluded

The tiers are those of the roadmap (11 §1.1, §2, §10); this summary adds no item and changes no tier. Integrate now means build the adapter in the first release as a user-selectable option; no item becomes a default until the 07c integration gates (P12) have run on the private corpus.

| Lane | Integrate now | Next release | Experimental |
|---|---|---|---|
| Cloud batch | AssemblyAI-STT-3.7; ElevenLabs Scribe v2; Whisper large-v3-turbo (one hosted route) | Gemini Transcribe 1; Speechmatics Enhanced; Amazon Transcribe; Azure Speech standard; Zoom Scribe API Pro (English) | Scribe v3; MAI-Transcribe-2.5 and -2; Voxtral Small Transcribe 3 (preview); Gladia Solaria-3; Rumble-2; Cohere Transcribe 2; GPT-Transcribe; Nemotron 3.5 Transcribe 30B-A4B (self-hosted) |
| Cloud streaming | AssemblyAI-STT-3.7-Realtime and -Realtime-Agent (one adapter) | Gemini Transcribe Live 1; Speechmatics Enhanced (real-time); Soniox real-time v6; Zoom Scribe (English live); Meta Muse Voice Transcribe 1.0; Scribe v3 Live; Amazon Transcribe (streaming) | AirCaps AI Live-1; Rumble-2 (live); MAI-Transcribe-2-Streaming; Azure real-time |
| Local ASR (batch) | Moonshine Base and Tiny (English); Whisper tiny, base, small, medium; Parakeet TDT 0.6B v3 (desktop, Apple silicon, workstation, server) | Granite Speech 5.0 470M; Qwen3-ASR-1.7B and 0.6B; Whisper large-v3 and large-v3-turbo (GPU and Apple); Parakeet v3 on phones | Phonon-2; TheWhisper Large V3 Turbo; Moondream Parakeet Ultra; Canary 1B v2; Cohere Transcribe 03-2026 open weights; OS speech engines (Apple, Android, ML Kit); browser builds |
| Local streaming | Moonshine Streaming Tiny, Small, Medium | Nemotron 3.5 ASR Streaming 0.6B | Voxtral Mini 4B Realtime; Kyutai STT 2.6B; Multitalker-Parakeet Streaming with Nemotron 3 Diarization; Whisper chunked streaming and Vosk (fallback only); Apple SpeechTranscriber live |
| Diarization | Nemotron 3 Diarization; pyannote community-1; native diarization in AssemblyAI-STT-3.7 and Scribe v2 | Native diarization of Speechmatics, Amazon and Azure; Core ML ports of Nemotron 3 and community-1 | Streaming Sortformer v2 and v2.1; pyannoteAI Precision-3 and -2; Picovoice Falcon; sherpa-onnx diarization; LS-EEND Core ML; pyannoteAI Live-1 |
| Preprocessing, VAD, alignment, capture | Raw or minimally processed audio; separate tracks on a shared clock; Silero VAD; reference-based echo cancellation; microphone capture, desktop system audio as a separate track, file import | NeMo Forced Aligner (segments of 60 s or less); FireRedVAD as a benchmark candidate; Chromium browser capture | Qwen3-ForcedAligner; Montreal Forced Aligner; DeepFilterNet and RNNoise (mild, optional); MarbleNet VAD; multichannel front-end; separation on detected overlap only; WPE; speakerphone or second-device capture; conferencing and telephony APIs |
| Pipelines | Integrated cloud batch (STT-3.7, Scribe v2); local Whisper stack with community-1; local Parakeet v3 with Nemotron 3 (proposed architecture) | Two-pass live (live captions, then batch re-diarization); composite cloud batch with Precision-3 | DiCoW v3.3 + Nemotron 3; Multitalker-Parakeet + Nemotron 3; VibeVoice-ASR; Nemotron 3.5 Transcribe joint model; offline mobile pipelines |

**Excluded** (roadmap 11 §10: 30 rows covering 56 catalogue records). Classes and examples:

| Class | Examples (date) |
|---|---|
| Retired | Gemini 2.5 Pro and 2.5 Flash (shut down 2026-12-01 on the Gemini API); Gemini 2.0 Flash (2026-06-01); Gemini 3 Pro Preview; Soniox `stt-rt-v4`; ElevenLabs `scribe_v1` (requests served by `scribe_v3` since 2026-11-30); AssemblyAI `u3-rt-pro` |
| Deprecated | AssemblyAI Universal-3.5 Pro and Universal-3 Pro (2026-11-17) and Universal-Streaming English (tentative retirement 2027-02-01); Soniox v5 (removed 2026-12-15, routes to v6); OpenAI `whisper-1` route and the gpt-4o transcribe family (shutdown 2027-02-26; mini snapshot 2027-01-20); Mistral Voxtral Mini Transcribe 2 (deprecated 2026-10-31, retires 2027-04-30); Alibaba Qwen3-ASR-Flash and -Flash-Realtime (purchases stop 2026-12-30, offline 2027-03-01); Modulate Velma-2 (HTTP 410 from 2027-05-24); Reson8 Resonant-1; Rev `fusion` (deprecated 2026-08-20); Cloudflare Whisper tiny.en route; CrisperWhisper v1; pyannote `segmentation-3.0` and `speech-separation-ami-1.0`; stable-ts; Facebook denoiser |
| Non-commercial licence | DiariZen; Sortformer 4spk v1; Rev Reverb diarization; Meta MMS and SeamlessM4T v2; Edge0 Audio8-ASR; Soundsgood Zipformer XL; NVIDIA Audio Flamingo 3 and Canary 1B; Granite 5.0 `-nc` conversions |
| Restricted licence or terms | Default MMS-based aligners and WhisperX default aligners for fr, de, es, it and vi; `whisper-timestamped`; TEN VAD; Picovoice Cobra |
| Identity unverified | Seven leaderboard-only records (for example Zoom Scribe v1, ByteDance Doubao, PolyAI Dialog Owl 1.0, Amazon Nova 2 Pro) |
| Unfit for the meeting job or superseded | Voice isolation for multi-party capture (Krisp voice SDK, NVIDIA Maxine); Android `SpeechRecognizer` as the meeting engine; same-device call recording by third-party apps; Google Meet Media API (endpoints shut down 2027-01-15); pyannote 3.1 (superseded by community-1) |

**Dated events that touch the picks** (no Integrate-now item has a dated shutdown in the horizon to 2027-05): Soniox v5 removal 2026-12-15 (v6 is the runner-up in 5 and 13); Alibaba qwen3-asr purchases stop 2026-12-30 and offline 2027-03-01 (cloud API only; the open Qwen3-ASR weights in 11 are unaffected); Gemini 3.6 Flash retires 2027-01-28; OpenAI family shutdown 2027-02-26; Mistral Transcribe 2 retires 2027-04-30.

## Limitations and open questions

- **Nothing here was run.** Gates V1 to V13 (10b) and the 07c P12 integration gates are untested. Each pick is a published-evidence ranking plus the roadmap gates; it is not a measurement on the app's own audio.
- **Vendor-run evidence dominates the cloud picks.** The no-AA cloud batch, multilingual and native-diarization evidence for the two cloud defaults comes mainly from AssemblyAI's harness (Tier C, conflict of interest). Running the 07c protocol with an independent harness is the first open question.
- **The local leaders rest on single studies.** Moonshine Base's accuracy is one comparison group under simulated quantisation, and the phone and desktop speed scores of several models come from one laptop.
- **Diarizer ordering is unproven (V5).** Nemotron 3 Diarization, community-1 and Precision-3 have not been compared on the same audio with one fixed ASR. Overlap handling is documented, not measured (W13).
- **Three decisions lack direct evidence.** Phone-speaker capture (V6), true meeting-room noise with overlap and reverberation, and code-switching inside long meetings (Hindi-English, Taglish) have no per-model measurement.
- **Open evidence items carried, unresolved:** Sortformer Core ML port licence conflict (WS08 COM-F07; affects 7); FlexML runtime and AMD `.rai` cache licences (WS08 COM-F17; affects NPU builds of the local picks); CHiME-6 licence conflict (WS07 C13; affects Phonon-2 and any CHiME-6 evaluation); ETH "overall" DER aggregation (WS05 NUM-09; affects the Precision-2 evidence in 7); California PC 632 primary text and Picovoice Cobra terms (WS06 COM-F12, COM-F16; affect consent design and the excluded list); NVIDIA licence drift across artefacts (affects 6, 7 and 13); pyannote.audio 4.x default telemetry (affects 7 and 13); Mistral Voxtral 3 Public Preview has no zero retention and preview data may be used for training (affects 13); Reson8 price conflict (AA $1.34/h against vendor EUR 0.16/0.24 per h; affects 5).
- **Catalogue residuals that touch the picks:** Zoom Scribe API Pro and "Zoom Scribe Pro v2.1" are two records for one API id (5, 9, 10); ElevenLabs `scribe_v1` requests are now served by `scribe_v3`, so older Scribe rows are version-ambiguous (1, 11); WhisperX is catalogued as an `asr+diarization-service` with `weights_available: true` although it is a pipeline of separately licensed parts (8); the Meta Muse model page, build.nvidia.com, mistral.ai/news and modelscope.cn were blocked during verification and their facts are not re-verified (5, 6, 7).
- **Preserved contradictions** (not resolved here): AssemblyAI STT-3.7-Realtime DER appears in its models page but not on its benchmarks page; the Whisper Hub tag says Apache-2.0 while the README says MIT; the Nemotron NIM page footer names OpenMDW-1.1; Qwen3-ASR punctuation and casing "yes" rests on an output-template example only.
- **Legal and privacy readings are not legal advice.** Every cloud pick is a counsel item, and BYOK moves retention and training controls into the user's account.

## Sources used

- **Cloud batch and multilingual:** [S-WS01A-031], [S-WS01A-033], [S-WS01A-056], [S-WS01A-057], [S-WS01A-058], [S-WS03-031], [S-WS05-028], [S-WS11CLOUD5A-003], [S-WS11CLOUD5A-011], [S-WS01C-019], [S-WS01B-055], [S-WS07-053].
- **Cloud real-time:** [S-WS01A-044], [S-WS01A-061], [S-WS01A-087], [S-WS01A-098], [S-WS03-026], [S-WS09-316].
- **Local ASR and streaming:** [S-WS09-167], [S-WS08-054], [S-WS08-057], [S-WS08-096], [S-WS02-006], [S-WS02-046], [S-WS09-170], [S-WS11OPEN1-005], [S-WS01C-020], [S-WS01C-022], [S-WS01C-023], [S-WS02-001], [S-WS03-011], [S-WS03-012].
- **Diarization and pipelines:** [S-WS01C-076], [S-WS05-001], [S-WS05-014], [S-WS05-018], [S-WS05-024], [S-WS05-032], [S-WS05-065], [S-WS02-019], [S-WS09-426].
- **Meeting audio, telephony and preprocessing:** [S-WS05-059], [S-WS06-001], [S-WS06-002], [S-WS06-005], [S-WS06-029], [S-WS06-034], [S-WS06-043], [S-WS06-051], [S-WS06-265], [S-WS06-300].
- **Pricing, licences and privacy:** [S-WS01C-007], [S-WS01B-003], [S-WS09-021].
- **Derived inputs:** `data/scoring/results.json`, `data/scoring/results-noaa.json`, `data/scoring/derived-noaa/*.csv`, `data/scoring/tables/integration-*.d/`, `charts/data/p-cloud-batch-score-vs-price-noaa.csv`, `charts/data/p-cloud-realtime-score-vs-price-noaa.csv`. Benchmark ids cited above are in `data/model-benchmarks.csv`. Artificial Analysis rows, where with-AA ranks are shown: [S-WS01C-077] (Source: Artificial Analysis (artificialanalysis.ai), internal use only).
