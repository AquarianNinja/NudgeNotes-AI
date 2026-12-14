# WS08 — Edge AI and Local Model Optimization

Status: COMPLETE for this pass (written incrementally; see §5 for open gaps).
Evidence accessed 2026-12-12 (report finished 2026-12-13). This report contains published evidence only. This workstream did not install, run, benchmark or test anything on a device. Every number below comes from a cited source. Values marked "derived" are arithmetic on published numbers, with the formula shown. The WS10 audit (2026-12-13) re-checked this report against live sources; its corrections are listed in the final section.

Registers:

- `data/partials/WS08-sources.csv`: 104 sources, S-WS08-001…104 (063–104 added by the WS10 audit).
- `data/partials/WS08-benchmarks.csv`: 439 datapoints, B-WS08-001…439 (422–439 added by the WS10 audit).

No `WS08-models.json` was written. The brief makes it optional, and runtime facts are kept in this report. Model identities are left to WS02.

---

## 1. Scope and method

### Scope

Local inference runtimes for ASR, including audio-LLMs used for transcription, and the operating-system speech engines. For each runtime this report covers:

- model support;
- precision and quantization formats;
- the measured impact of quantization on size, RAM, accuracy, speed and energy;
- device-tier evidence (entry, mid-range and flagship phones; CPU laptops and desktops; Apple Silicon; GPU workstations; edge GPUs; servers);
- cold-start, thermal and energy evidence;
- licences and internet dependencies.

### Method

- **Primary sources were read directly.** These were raw GitHub READMEs and docs (raw.githubusercontent.com), the GitHub Releases/Repos API (for latest version, date and licence field), official docs (Apple developer JSON endpoints, Android developer pages, ONNX Runtime, OpenVINO, AMD), Hugging Face model cards, and arXiv (API search plus full text via HTML or pdftotext).
- **Raw text was grepped rather than trusted to summaries.** An early summariser pass returned unfamiliar names: ANEForge, Parakeet Ultra, Nemotron 3.5 Transcribe Lite, LFM3-Audio-2B, Phonon-2 and Bark 3.0. Each one was confirmed in raw source text before use.
- **Tool limitations:**
  - The web-search tool failed with an API error throughout. Discovery therefore relied on the seed list, cross-links inside runtime READMEs, and arXiv API keyword searches.
  - GitHub's unauthenticated API limit (60 per hour) prevented release-date checks for a few repos (noted per row; filled in by the WS10 audit).
  - These limits mainly reduce coverage of Tier D community measurements (blogs and forums).
- **Tiering:**
  - Runtime maintainers' own benchmarks are Tier C, even when the code is open.
  - Vendor-authored arXiv papers are Tier C: the Argmax WhisperKit paper, the VoxNexus paper, and the Microsoft paper's rows about its own ONNX Runtime port.
  - Third-party academic papers are Tier B.
  - Community repos without maintainer backing are Tier D.
  - No Tier A (independent, reproducible, directly verified) device evidence was found for any runtime.

---

## 2. Discovery log

### 2.1 Runtime and engine candidates (42 considered)

Status key:

- **P** = profiled in §3.
- **R** = rejected or flagged (reason given).
- **G** = could not be verified (gap).

| # | Candidate | Status | Notes / reason | Sources |
|---|---|---|---|---|
| 1 | whisper.cpp | P | Most portable Whisper runtime; v1.9.6 | S-001, S-002 |
| 2 | faster-whisper | P | CTranslate2 Whisper wrapper; v1.2.1 | S-003 |
| 3 | CTranslate2 | P | Inference engine under faster-whisper and WhisperX; v4.9.3 | S-004 |
| 4 | WhisperX | P (wrapper) | faster-whisper, wav2vec2 alignment and pyannote; GPU reference | S-036 |
| 5 | insanely-fast-whisper | P (GPU reference) | CUDA and Apple MPS only, so not an edge runtime | S-035 |
| 6 | Argmax OSS (WhisperKit / SpeakerKit / TTSKit) | P | Repo renamed from argmaxinc/WhisperKit; v1.1.1 | S-005, S-058 |
| 7 | Argmax Pro SDK 2 | R (partial) | Commercial SDK. Benchmark numbers are only in images, so nothing was extracted. Pricing page: Pro costs USD 1.33 per device per month billed monthly (1,000-licence monthly minimum) or USD 1.00 billed yearly (10,000 minimum), and needs internet once every 30 days to renew each device licence (Enterprise can be fully offline). The Basic plan is free and MIT. | S-006, S-086 |
| 8 | FluidAudio | P | Core ML/ANE runtime with the richest published edge benchmarks; v0.18.7 (2026-12-12; v0.18.6 at access) | S-007, S-008, S-071 |
| 9 | Core ML / ANE (Apple framework) | P (via runtimes) | Covered through whisper.cpp, WhisperKit and FluidAudio evidence. Apple's own Core ML performance docs not fetched. | S-001, S-008, S-058 |
| 10 | mlx-whisper | P | MLX example package; MLX v0.32.5 | S-017 |
| 11 | parakeet-mlx | P | Community MLX port of Parakeet (Apache-2.0); PyPI 0.8.1 (2026-12-11), no GitHub releases | S-016 |
| 12 | lightning-whisper-mlx | **R** | Last push 2024-05-08; GitHub reports **no licence**; "10x faster than whisper.cpp" claim unverified. Stale and legally unusable as-is. | S-018 |
| 13 | mlx-audio | P | MLX library with the widest STT coverage on Apple Silicon, now maintained by Neywa Labs (formerly Blaizzy/mlx-audio); v0.6.10 (2026-12-07) | S-060 |
| 14 | ANEForge | **R (research only)** | Direct ANE dispatch through **private Apple framework symbols** ("may change without notice"); claims ~2x over Core ML for the whisper.cpp encoder (Tier D). App Store distribution conflicts with App Review Guideline 2.5.1 ("Apps may only use public APIs"). whisper.cpp now ships an optional ANEForge encoder backend, which must stay disabled in App Store builds. | S-034, S-092, S-001 |
| 15 | ONNX Runtime and its execution providers | P | v1.32.0; EP status changes captured in §3.2 | S-029, S-043, S-044 |
| 16 | onnx-asr | P | Pure-Python ONNX Runtime ASR (Parakeet, Canary, GigaAM, Whisper and others), MIT | S-012 |
| 17 | sherpa-onnx | P | Broadest platform and NPU coverage (Android, iOS, HarmonyOS, RISC-V, WASM) | S-009, S-010, S-011 |
| 18 | Transformers.js | P | Browser (WASM/WebGPU) and Node; 4.3.2 | S-020 |
| 19 | NVIDIA NeMo Speech | P | v3.0.0; training and reference inference (server/GPU) | S-019 |
| 20 | NVIDIA Riva / NIM ASR | **G** | Licensing, internet/licence-check behaviour and performance not verified this pass | — |
| 21 | TensorRT-LLM | P (Whisper only) | Whisper supported on the PyTorch backend. No Parakeet or Canary entry. The old Whisper example path returns 404. | S-061 |
| 22 | LiteRT-LM | P / **R for ASR** | LLM runtime with audio input for the Gemma family; not a dedicated ASR runtime; Apache-2.0 code licence (LICENSE). Gemma model weights have their own terms (WS09). | S-021, S-090 |
| 23 | LiteRT / MediaPipe (classic TFLite Whisper path) | **G** | No current official ASR model page verified | — |
| 24 | ExecuTorch | P | v1.6.0; official Parakeet, Voxtral Realtime, Whisper, Sortformer and Nemotron Diarization examples | S-028, S-039–041 |
| 25 | Qualcomm AI Hub Models (QNN/QAIRT) | P | v0.68.0; per-chip NPU latency cards | S-024–027, S-032, S-062 |
| 26 | Qualcomm GenieX (formerly NexaAI nexa-sdk) | P (narrow) | Snapdragon-only LLM/VLM runtime (llama.cpp + QAIRT). It has no dedicated ASR models, but Qualcomm's Qwen3-ASR 0.6B/1.7B cards (q8_0) deploy through it, so it is an audio-LLM ASR path. | S-023, S-065, S-066 |
| 27 | OpenVINO GenAI | P | 2026.5.1.0; ASRPipeline (Whisper, Qwen3-ASR, SenseVoice) | S-031, S-042 |
| 28 | AMD Ryzen AI Software | P (indirect) | The 1.9.0 docs have a whisper.cpp page: NPU encoder offload through an AMD-maintained fork (amd/whisper.cpp) on Ryzen AI 300, Windows only with Linux planned. Upstream whisper.cpp also ships a VitisAI encoder backend (Ryzen AI 300/400). | S-038, S-088, S-001 |
| 29 | vLLM | P (server) | v0.35.0; transcription and realtime APIs | S-030, S-059 |
| 30 | llama.cpp (mtmd audio) | P | Audio-LLM ASR (Voxtral, Qwen3-ASR, Qwen-Omni, Gemma 4) | S-015, S-033 |
| 31 | Vosk | P | Kaldi-based; small models ~40–50 MB (README says 50 MB; vosk-model-small-en-us-0.15 is 40 MB); model licences vary per model | S-037, S-063 |
| 32 | Moonshine Voice | P | Streaming-first tiny models plus a cross-platform library | S-013 |
| 33 | Kyutai delayed-streams-modeling (Kyutai STT) | P | PyTorch, Rust (candle) and MLX | S-014 |
| 34 | Cactus | P (Tier D) | Multi-platform runtime (17 prebuilt targets: Android, iOS/tvOS/watchOS, macOS, Linux incl. RISC-V/MIPS, Windows, WASM) and the "Whistle" model; downloads on first use; opt-out Python telemetry | S-022, S-057, S-098 |
| 35 | MNN | **G** | Seen only as a runtime inside a vendor paper (VoxNexus); docs not read | S-057 |
| 36 | Apple SpeechAnalyzer / SpeechTranscriber / DictationTranscriber | P | OS engine, iOS/macOS 26+ | S-046–048 |
| 37 | Android SpeechRecognizer (on-device) | P | On-device factory methods marked "Deprecated in API level 10000" | S-050 |
| 38 | ML Kit GenAI Speech Recognition | P | Beta; Basic and Advanced (Gemini Nano) modes | S-049 |
| 39 | Chrome / Web Speech API on-device | **G** | Not verified this pass | — |
| 40 | DirectML / WinML | P (status) | DirectML in sustained engineering; new work moved to WinML | S-044 |
| 41 | Android NNAPI | **R** | Deprecated in Android 15 | S-045 |
| 42 | Hugging Face Transformers (PyTorch) | P (baseline only) | Used as the comparison baseline in S-003, S-035, S-052, S-053 | — |

### 2.2 Model names surfaced in runtime docs (handed to WS02/WS03 for identity and licence verification)

These 31 entries are not profiled here. Runtime support for them is recorded in §3.3.

- **Parakeet derivatives and variants:** Parakeet Ultra and Redux are Moondream post-trainings of Parakeet TDT (moondream/parakeet-ultra, moondream/parakeet-redux); Parakeet-unified-en-0.6b is NVIDIA's (S-007, S-008, S-019, S-095).
- **Phonon-2 / 2.5** (Fermion Research Parakeet-TDT retrains, e.g. FermionResearch/Phonon-2; S-008, S-060, S-096).
- **Bark 3.0** (LoyalAI/Underdog-Bark-3.0, from Conway Research/LoyalAI): an English ASR fine-tune of Parakeet TDT v3 via moondream/parakeet-ultra. The upstream licence is **CC-BY-NC-4.0 (non-commercial)**, although FluidAudio's Core ML conversion is tagged cc-by-4.0 (S-007, S-079). Handed to WS02/WS09.
- **NVIDIA Nemotron:** 3.5 Transcribe 30B-A4B, 3.5 ASR Streaming 0.6B, Speech Streaming en 0.6B, Unified ASR 0.6B, and Parakeet Realtime EOU 120M (S-007, S-008, S-019, S-059, S-060).
- **FluidAudio "Nemotron 3.5 Transcribe Lite"** is **not an NVIDIA release**. It is FluidAudio's own configuration: the encoder and CTC head of nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B plus Nemotron-3-Diarization (Core ML repo FluidInference/nemotron-3.5-transcribe-lite-coreml; S-069).
- **LFM3-Audio-2B** (S-007).
- **Cohere Transcribe** 03-2026, 2.0 and 2.0-nano (S-010, S-059, S-060, S-070).
- **Qwen3-ASR** 0.6B/1.7B and Qwen3-ForcedAligner (S-010, S-015, S-042, S-059).
- **Voxtral-Mini-4B-Realtime-2602** and Voxtral Small 24B (S-040, S-059).
- **VoxNexus-ASR-v1** en-24M and zh-28M (S-057).
- **Cactus Whistle** (S-022, S-057).
- **GLM-ASR-Nano**, **FireRedASR2**, **FunASR Nano** and **Sirocco ASR** (S-059).
- **MOSS-Transcribe-Diarize** (S-059, S-060).
- **Granite Speech** 3.3, 4.0, 4.1 and 5.0 TurboCTC (S-020, S-059, S-060).
- **VibeVoice-ASR**, including Streaming 1.5B/7B (S-059, S-060).
- **Omnilingual ASR** (S-010, S-059).
- **Ming-3.0 ASR**, **SOV-Transcribe-1** (Salesforce) and **MiMo-V2.5-ASR** (S-059, S-060).
- **Gemma 4 E2B/E4B** audio and **Qwen3-Omni 30B-A3B** (S-015).
- **Canary-Qwen-2.5B** (S-019).
- **sherpa-onnx index:** GigaAM, Dolphin, MedASR and T-one (S-010, S-012).

**Candidates in total: 42 runtimes/engines plus 31 model names = 73.**

---

## 3. Findings

### 3.1 Runtime profiles

Versions are the latest at the access date. A licence is listed only where it was read from the LICENSE or README text, or from the GitHub API licence field.

#### 3.1.1 On-device / edge runtimes

| Runtime | Version (date) | Licence | Platforms | Accelerators | Precision / quantization | Streaming / extras | Internet dependency | Src |
|---|---|---|---|---|---|---|---|---|
| whisper.cpp | v1.9.6 (2026-11-23) | MIT | Linux, macOS, Windows, iOS, Android, WASM | CPU; Metal, CUDA, Vulkan, HIP/ROCm, MUSA, CANN, SYCL, OpenBLAS; **Core ML encoder on ANE** (">3x faster vs CPU", slow first run while the ANE compiles); OpenVINO encoder (recommends OpenVINO 2026.3.0); **VitisAI encoder on Ryzen AI 300/400 NPUs** (AMD's docs: via its fork, Windows only, Linux planned; the upstream README also gives Linux XRT setup); optional ANEForge encoder (private Apple APIs) | GGML F32/F16 plus integer quantization (README example `q5_0`; INT4/5/8 used in S-051) | `stream` example; Silero VAD v6.2.0; tinydiarize `-tdrz` (experimental) | Models fetched by a download script (HF). The VitisAI path also needs AMD XRT, a FlexML runtime binary from a third-party release (licence not stated) and AMD `.rai` encoder caches from HF (licence metadata incomplete). Redistribution rights are **Not Independently Verified** (WS10 audit, unresolved), so treat it as an opt-in, user-installed path. No telemetry found in the README. | S-001, S-002, S-088 |
| faster-whisper | v1.2.1 (2025-10-31) | MIT | Linux, Windows, macOS (CPU); NVIDIA GPU | CPU; CUDA 12 + cuDNN 9 | Via CTranslate2: fp32, fp16, int8 (and int8_float16) | Batched pipeline; Silero VAD; no native streaming | **Auto-downloads converted models from the HF Hub on first use** | S-003 |
| CTranslate2 | v4.9.3 (2026-12-12) | MIT | x86-64, ARM64 | CPU; CUDA; ROCm wheels; **Apple MPS experimental (opt-in)** | FP16, BF16, INT16, INT8, AWQ INT4 | — | None intrinsic | S-004 |
| Argmax OSS (WhisperKit, SpeakerKit, TTSKit) | v1.1.1 (2026-10-08) | MIT | macOS 14+, iOS | Core ML (ANE, GPU, CPU) | FP16 plus compressed Core ML variants (OD-MBP mixed-bit palettization in S-058) | Streaming; SpeakerKit (pyannote v4 community-1); local OpenAI-compatible server | **Auto-downloads models from HF on first run** | S-005, S-058 |
| FluidAudio | v0.18.7 (2026-12-12; v0.18.6 of 2026-12-08 at access) | Apache-2.0 (code). Model artefacts keep their upstream licences: Parakeet CC-BY-4.0; Nemotron streaming/EOU NVIDIA Open Model License; Nemotron Transcribe Lite OpenMDW-1.1; **Bark 3.0 upstream CC-BY-NC-4.0 (non-commercial)** although the conversion is tagged cc-by-4.0; LFM3-Audio "other"; Sortformer **conflicting sources** (conversion tagged cc-by-4.0, README says NVIDIA OML; unresolved, C16) | macOS, iOS; Windows "in development" | Core ML: ANE by default, with CPU options | fp16, int8, **6-bit palettization**; int4 per-tensor palettization tested and rejected (accuracy collapse) | Streaming ASR (Nemotron, Parakeet EOU); diarization (pyannote community-1, LS-EEND, Sortformer); VAD | Defaults to HF download. **`ModelHub.offlineMode = true` blocks all network fetches** when assets ship with the app. | S-007, S-008, S-070, S-079, S-099 |
| mlx-whisper | (MLX v0.32.5, 2026-11-25) | MIT | macOS on Apple Silicon | MLX (unified-memory GPU) | fp16; mlx-community quantized variants | Word timestamps | Auto-downloads from HF mlx-community | S-017 |
| parakeet-mlx | PyPI 0.8.1 (2026-12-11; no GitHub releases) | Apache-2.0 | Apple Silicon | MLX | **bf16 default**, fp32 option | TDT/RNNT/CTC/TDT-CTC; chunking plus local attention | HF download (default `mlx-community/parakeet-tdt-0.6b-v3`) | S-016 |
| mlx-audio (Neywa Labs) | v0.6.10 (2026-12-07) | MIT | Apple Silicon | MLX | 3/4/6/8-bit | Voxtral Realtime and Nemotron streaming; OpenAI-compatible server | HF download | S-060 |
| ONNX Runtime | v1.32.0 (2026-11-13) | MIT | All major OSes, mobile, web | EPs (status in §3.2) | INT8 static/dynamic; 4-bit weight-only block quantization (MatMulNBits, as used in S-053) | — | **Telemetry on by default in official builds since v1.29.0**: 1DS over HTTPS on Linux/macOS/Android/iOS (mobile keeps platform device IDs) and ETW on Windows; since v1.31.0, 1DS also covers non-app Windows builds. Private builds made with build.sh default to telemetry on (Windows build.bat too since v1.31.0). Disable with `ORT_DISABLE_TELEMETRY=1` set before initialisation, or build with `--no_telemetry`. WASM, tvOS, visionOS, Mac Catalyst and RISC-V builds have no telemetry. | S-029, S-043, S-072 |
| onnx-asr | v0.13.0 (2026-12-11) | MIT | Any ORT platform (Python) | Via ORT: CUDA/TensorRT, CoreML/MLX, ROCm/MIGraphX, OpenVINO, DirectML, WebGPU | ONNX fp32 and quantized exports | — | Loads from HF or a local directory. No telemetry of its own, but official ORT wheels send telemetry by default; the project recommends `ORT_DISABLE_TELEMETRY=1`, `HF_HUB_DISABLE_TELEMETRY=1` and `HF_HUB_OFFLINE=1`. | S-012, S-073 |
| sherpa-onnx | v2.0.4 (2026-12-09; S-057 used v2.0.2) | Apache-2.0 | Android, iOS, HarmonyOS, Windows, macOS, Linux, RISC-V, WASM | CPU; NPUs: **RKNN, QNN, Ascend, Axera, Intel NPU via OpenVINO** | int8 ONNX exports (e.g. Parakeet v2 int8, 622 MB) | Streaming (Zipformer; "streaming Nemotron" via third-party projects listed in its README, model not named), VAD, speaker ID, KWS, TTS | Models downloaded from GitHub releases or HF by the integrator; no runtime auto-download stated. Pins ORT 1.28.2 binaries, which predate ORT's 1DS telemetry (provenance of the re-hosted binaries not verified); re-check when it upgrades ORT. | S-009–011, S-072 |
| Transformers.js | 4.3.2 (2026-10-28) | Apache-2.0 | Browser and Node | WASM (CPU), **WebGPU** ("still experimental in many browsers") | Defaults: **q8 on WASM, fp32 on WebGPU**; fp16 and q4 options | — | **Models (HF Hub) and WASM binaries load from a CDN by default.** Self-hosting is a configuration task (not verified in detail). On Node it uses onnxruntime-node 1.30.0, an official ORT build with default-on telemetry; the browser WASM/WebGPU path has none. | S-020, S-083 |
| ExecuTorch | v1.6.0 (2026-11-12) | BSD | Android, iOS, desktop, embedded | XNNPACK, Vulkan (desktop paths experimental), Core ML, ROCm; **experimental:** MLX, Metal/AOTInductor, CUDA/AOTInductor (Linux/Windows), WebGPU; vendor backends: Qualcomm, MediaTek, Exynos, Arm (Cortex-M beta) | torchao configs **4w, 8w, 8da4w, 8da8w, fpa4w, nvfp4** (Parakeet example) | Voxtral Realtime streaming (80 ms); Sortformer; Nemotron 3 Diarization. The Whisper example builds for CUDA, Metal and CPU only. | Export-time HF download; Mistral publishes pre-exported `.pte` files | S-028, S-039–041 |
| Qualcomm AI Hub Models | v0.68.0 (2026-12-02) | Per card. The Whisper and Zipformer cards declare apache-2.0 in their front-matter; **the Parakeet-TDT-0.6B-v3 card declares cc-by-4.0**. The cards' licence section cites only the original implementation's licence. Running the assets needs QAIRT runtime libraries (Qualcomm licence; terms not verified). Code BSD-3-Clause. | Snapdragon phones, PCs, IoT | NPU via QNN / ORT QNN EP (QAIRT 2.50–2.51); the ORT QNN EP now ships as a separate Qualcomm MIT package (onnxruntime-qnn, 2.9.0 on PyPI) | float; **w8a16** (Whisper-Small-Quantized; quantized Medium and Large-V3-Turbo cards also exist, precision not checked); "mixed" (Zipformer); mixed_with_float (Parakeet v3) | — | Precompiled assets downloaded from Qualcomm S3/HF without an account (an account is needed only to compile or profile) | S-024–027, S-032, S-062, S-064–068 |
| OpenVINO GenAI | 2026.5.1.0 (2026-12-10) | Apache-2.0 | Intel CPU/GPU/NPU hosts (OS list not re-checked) | CPU, Intel GPU; **NPU only with static shapes** | Static INT8 export via optimum-cli | Whisper, Qwen3-ASR (+ForcedAligner), SenseVoiceSmall | Export-time HF download. Conversion and optimisation tooling (model conversion API, NNCF and others) sends anonymous telemetry to Google Analytics by default; opt out with `opt_in_out --opt_out` on build machines. Not documented for runtime inference. | S-031, S-042, S-077 |
| llama.cpp (mtmd) | v1.1.1 (2026-12-04); semantic-version releases now sit alongside the continuing bNNNN build tags (e.g. b13171 on 2026-12-11) | MIT | All | Same backends as ggml | GGUF quants (q4/q5/q8 families) | Audio-LLM ASR, not streaming ASR | HF GGUF download | S-015, S-033 |
| Moonshine Voice | v0.1.6 (2026-11-06) | MIT code. Models MIT (all streaming and English models), **except the legacy non-streaming Arabic, Japanese, Korean, Mandarin, Ukrainian and Vietnamese Base/Tiny and Spanish Base models: Moonshine Community License, free for research and non-commercial use; commercial use only for registered licensees under USD 1M annual revenue, with "Powered by Moonshine AI" attribution** (larger firms need an enterprise licence). | Python, JS/WASM, iOS, Android, macOS, Linux, Windows, Raspberry Pi | CPU (ONNX-based) | Not detailed in README | Streaming-first; "tiny 1 MB models" (micro) | Model download | S-013, S-091 |
| Kyutai STT (DSM) | no releases; last commit 2026-01-26 | Code MIT (Python) / Apache (Rust). Weights CC-BY-4.0. | Linux GPU servers; Mac/iPhone via MLX | CUDA (Rust moshi-server), MLX | Not detailed | Streaming with fixed delay (stt-1b-en_fr 0.5 s; stt-2.6b-en 2.5 s) | HF download | S-014 |
| Vosk | v0.3.50 (2024-04-22; PyPI 0.3.45 of 2022-12-14) | Apache-2.0 (code). **Model licences vary per model**: most Apache-2.0, some AGPL/GPL/LGPL (copyleft) and some CC-BY-NC-SA (non-commercial) | Android, iOS, Raspberry Pi, desktop, server | CPU | Small models ~40–50 MB (README says 50 MB; vosk-model-small-en-us-0.15 is 40 MB) | Streaming (Kaldi) | Model download | S-037, S-063 |
| Cactus (Tier D) | runtime 4.2.2; PyPI cactus-compute 4.3.1 (2026-11-29) | Apache-2.0 "including the prebuilt runtime binaries" | Multi-platform: 17 prebuilt targets (Android, iOS/tvOS/watchOS, macOS, Linux incl. RISC-V/MIPS, Windows, WASM) | CPU/NPU (not verified) | Whistle CQ-W2A8, 2.125 bits/weight (S-057) | Sliding-window re-decoding. The README says Whistle transcribes seven languages "with word timestamps and speech embeddings" (S-022). | **Downloads engine and weights on first use.** The Python package sends anonymous usage counts by default; opt out with `CACTUS_TELEMETRY=0`. | S-022, S-057, S-098 |

#### 3.1.2 Server / GPU runtimes

| Runtime | Version | Licence | ASR scope | Notes | Src |
|---|---|---|---|---|---|
| NVIDIA NeMo Speech | v3.0.0 (2026-08-07) | Apache-2.0 | Parakeet, Canary, Nemotron streaming, Nemotron 3.5 Transcribe, Sortformer | Reference implementation; repo pivoted to speech only | S-019 |
| vLLM | v0.35.0 (2026-12-08) | Apache-2.0 | `/v1/audio/transcriptions` and `/v1/realtime` | **By default, refuses audio longer than 600 s and uploads larger than 25 MB, and caps decoded audio at 256 MiB.** Change these with `VLLM_MAX_AUDIO_DECODE_DURATION_S` / `VLLM_MAX_AUDIO_CLIP_FILESIZE_MB` / `VLLM_MAX_AUDIO_DECODE_BYTES` (derived: 1 h of 48 kHz mono float32 is ~691 MB, 1 h at 16 kHz ~230 MB). **Anonymous usage stats go to stats.vllm.ai by default**; set `VLLM_NO_USAGE_STATS=1` or `DO_NOT_TRACK=1` for on-prem or offline deployments. In the Nemotron 3.5 Transcribe notes, `/v1/audio/transcriptions` splits longer audio into ≤1 h pieces, and the chat template's "thinking" must be disabled for transcription servers. Realtime: Voxtral-Mini-4B-Realtime-2602 and Qwen3-ASR-0.6B. Parakeet TDT, Nemotron diarization and "NVIDIA Nemotron 3.5 ASR" (`Nemotron3_5AsrForRNNT`) via plugins; VibeVoice-ASR via the officially supported Transformers modeling backend. Nemotron-3.5-Transcribe-30B-A4B ships FP8/NVFP4 checkpoints with speaker tags. | S-030, S-059, S-075, S-076 |
| TensorRT-LLM | main (2026-12) | Apache-2.0, except prebuilt kernel/cubin binaries in seven listed directories (NVIDIA Software License Agreement + Product Specific Terms for AI products); review before redistributing builds | Whisper (`openai/whisper-large-v3`) on the PyTorch backend | Decoder CUDA graph yes (except FP32); encoder CUDA graph no; beam search V1 only; TP yes, PP no | S-061, S-089 |
| WhisperX | v3.8.6 (2026-05-25) | BSD-2-Clause | Whisper (faster-whisper) with alignment and diarization | "70x realtime with large-v2", "<8GB GPU memory" (GPU unspecified). CPU int8 option. **Diarization needs an HF token and acceptance of the gated pyannote agreement.** | S-036 |
| insanely-fast-whisper | Inactive: last commit and PyPI 0.0.15 on 2024-05-27 | Apache-2.0 (LICENSE; PyPI metadata says MIT) | Whisper / distil-whisper via Transformers | **CUDA and MPS only**; A100 benchmark (§3.6) | S-035 |

#### 3.1.3 Operating-system speech engines

| Engine | Availability | Model delivery / internet | Constraints | Src |
|---|---|---|---|---|
| Apple SpeechAnalyzer + SpeechTranscriber | iOS, iPadOS, macOS, tvOS, visionOS, Mac Catalyst **26.0+** | **Assets are ML models downloaded from Apple's servers via AssetInventory**, system-managed and shared between apps; per-app locale reservations | SpeechTranscriber requires a device-support check. Models are updated by the system, so the revision is not pinned: re-validate accuracy after OS updates. | S-046–048 |
| Apple DictationTranscriber | iOS, iPadOS, macOS, visionOS, Mac Catalyst 26.0+ (**not tvOS**) | Same asset mechanism (system-updated models) | Works on older devices; contextual strings / custom vocabulary; far-field hint; does not support locales that SFSpeechRecognizer supports only via the network | S-048, S-087 |
| ML Kit GenAI Speech Recognition (Android) | **Beta** (no SLA or deprecation policy) | **Model download required.** Inference is on-device, but ML Kit sends performance and usage metrics to Google and may fetch model and compatibility updates; the app must disclose this. | **Basic mode:** API 31+, 15 locales (14 beta; only en-US is GA). **Advanced mode (Gemini Nano):** Pixel 10/11, SM8750/8845/8850/8950/8975, Dimensity MT6991/93/95, Exynos 2600 (Galaxy S26/Z Flip8/Fold8), 21 listed locales (9 beta) plus "additional locales". Not on unlocked bootloaders. Word timing only for streaming sources. GenAI terms: 18+ only and not for apps likely used by under-18s; no production use of Preview/Experimental-labelled features; no clinical use; no competing products. | S-049, S-084, S-085 |
| Android `SpeechRecognizer` on-device | `createOnDeviceSpeechRecognizer` and `isOnDeviceRecognitionAvailable` shown as **"Deprecated in API level 10000"** (an upcoming release) | `triggerModelDownload` for language packs | Class doc says the implementation "is likely to stream audio to remote servers" and is **not intended for continuous recognition**, so it is a poor fit for hour-long meetings. Only `createOnDeviceSpeechRecognizer` is local, and that factory is marked deprecated. | S-050 |

### 3.2 Accelerator and execution-provider status (what not to build on)

| Item | Status at access date | Implication | Src |
|---|---|---|---|
| Android NNAPI | **Deprecated in Android 15** | Do not target NNAPI. Use vendor delegates (QNN, MediaTek, Exynos via ExecuTorch, or LiteRT GPU) or CPU. | S-045 |
| ORT DirectML EP | **Sustained engineering only**; new development moved to WinML | Windows GPU path should plan for WinML | S-044 |
| ORT ROCm EP | **Deprecated** | AMD GPUs: MIGraphX EP, or CTranslate2/whisper.cpp ROCm builds | S-043 |
| ORT CoreML, VitisAI, RKNPU and CANN EPs | **Preview** | Expect gaps in operator coverage | S-043 |
| OpenVINO NPU | Requires static shapes | Fixed 30 s windows suit Whisper; streaming models are harder | S-042 |
| Apple ANE via Core ML | Supported. **First load compiles the model.** FluidAudio's iPhone compile table for Parakeet v3 uses computeUnits = cpuAndGPU for the encoder, decoder and joint (.all for the preprocessor): encoder 3.36 s cold (16 Pro Max) and 4.40 s (iPhone 13), 162 ms warm. **This is not an ANE compile; the ANE compile time for Parakeet v3 on iPhone is not reported.** The ANE-sharded Nemotron encoder takes ~130 s to load. | Pre-warm on install or first launch; measure the ANE path separately | S-001, S-008 |
| Apple ANE via private APIs (ANEForge) | Research | Not shippable through the App Store: Guideline 2.5.1 allows public APIs only. Direct-distributed macOS builds avoid App Review but can break when private symbols change. | S-034, S-092 |

### 3.3 Model × runtime support matrix

Cell legend:

- **O** = official: listed or documented in that runtime's own README/docs, or a maintainer-published conversion.
- **C** = community: third-party conversion, plugin, or project listed by the runtime.
- **P** = commercial (Pro) tier only. For Parakeet on WhisperKit this means Argmax Pro: USD 1.00–1.33 per active device per month, a 1,000-licence monthly minimum, and an online licence renewal every 30 days (Enterprise can be fully offline). FluidAudio offers an Apache-2.0 Parakeet path on Apple with no licence check (S-086).
- **R** = research re-implementation (paper), not a shipped artefact.
- **–** = not found in the docs checked. This is *not* proof that the combination is impossible.
- **?** = not checked. **C?** = community use is claimed, but the exact model is not named.

Runtime abbreviations:

- wcpp = whisper.cpp
- CT2 = CTranslate2/faster-whisper
- WK = Argmax OSS/WhisperKit
- FA = FluidAudio
- MLX = mlx-whisper / parakeet-mlx / mlx-audio. In this column **O** means Apple's ml-explore mlx-whisper (S-017) only; third-party MLX libraries (parakeet-mlx, mlx-audio) are **C** throughout.
- SO = sherpa-onnx
- OA = onnx-asr
- TJS = Transformers.js
- ET = ExecuTorch
- QAI = Qualcomm AI Hub
- OV = OpenVINO GenAI
- LC = llama.cpp
- NeMo = NVIDIA NeMo Speech
- vLLM = vLLM
- TRT = TensorRT-LLM

| Model family | wcpp | CT2 | WK | FA | MLX | SO | OA | TJS | ET | QAI | OV | LC | NeMo | vLLM | TRT |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Whisper tiny…large-v3 | O¹ | O³ | O⁵ | – | O¹⁷; C⁶⁰ | O⁹ ¹⁰ | O¹² | O²⁰ | O⁴¹ | O (tiny, base, small, small-v2, medium; quantized small/medium; older -En cards)²⁵⁻²⁷ ⁶⁷ ⁶⁸ | O⁴² | – | – | O⁵⁹ | O⁶¹ |
| whisper-large-v3-turbo (checkpoint explicitly named) | arch | arch | O⁵⁸ | – | arch¹⁷; C⁶⁰ | arch | arch | arch | arch | O (float; quantized card)²⁴ ⁶⁸ | arch | – | – | arch | arch |
| distil-whisper (large-v2/v3, small.en) | ? | O³ (distil-large-v3 benchmark); via WhisperX⁵⁶ | ? | – | C⁶⁰ | ? | ? | ? | ? | O (qualcomm/Distil-Whisper)⁶⁷ | ? | – | – | ? | ? |
| Parakeet TDT 0.6B v2/v3 | – | – | P⁶ ⁸⁶ | O⁷ ⁸ | C¹⁶ ⁶⁰ | O¹¹ | O¹² | O²⁰ | O³⁹ | O (v3; float, mixed_with_float)⁶⁴ | – | – | O¹⁹ | C (plugin)⁵⁹ | – |
| Canary 1b-flash / 1b-v2 | – | – | – | – | C⁶⁰ | – | O¹² | – | – | – | – | – | O¹⁹ | O (1b-v2)⁵⁹ | – |
| Nemotron Speech Streaming en 0.6B | – | – | – | O⁸ | C⁶⁰ | C? (README projects say only "streaming Nemotron")⁹ | –ᵃ | – | – | – | – | – | O¹⁹ | – | – |
| Nemotron-3.5-ASR-Streaming 0.6B | – | – | – | O⁸ | C⁶⁰ | C? (same caveat)⁹ | – | – | – | – | – | – | O¹⁹ | C (plugin; `Nemotron3_5AsrForRNNT`, named only "NVIDIA Nemotron 3.5 ASR")⁵⁹ | – |
| Moonshine (tiny/base, v2) | – | – | – | – | C⁶⁰ | O⁹ | – | O²⁰ | – | – (card not found) | – | – | – | – | – |
| Kyutai STT (1b-en_fr, 2.6b-en) | – | – | – | – | – (mlx-audio); own MLX impl O¹⁴ | – | – | – | – | – | – | – | – | – | – |
| Voxtral Mini 3B-2507 | – | – | – | – | C⁶⁰ | – | – | O²⁰ | – | – | – | O¹⁵ | – | O⁵⁹ | – |
| Voxtral-Mini-4B-Realtime-2602 | – | – | – | – | C (4bit/fp16)⁶⁰ | – | – | O²⁰ | O⁴⁰ | – | – | – | – | O (realtime)⁵⁹ | – |
| SenseVoiceSmall | – | – | – | O⁸ | – | O¹⁰ | – | – | – | – | O⁴² | – | – | – | – |
| Paraformer (zh) | – | – | – | O⁸ | – | O¹⁰ | – | – | – | – | – | – | – | – | – |
| Zipformer (k2/icefall) | – | – | – | – | – | O¹⁰ | O¹² | – | – | O (zh-en checkpoint)⁶² | – | – | – | – | – |
| Granite Speech (3.3/4.x/5.0) | – | – | – | – | C⁶⁰ | – | – | O²⁰ | – | – | – | – | – | O (3.3/4.0/4.1; 5.0 not listed)⁵⁹ | – |
| Qwen3-ASR 0.6B/1.7B | – | – | – | – | C⁶⁰ | O¹⁰ | – | – | – | O (q8_0 GGUF via GenieX/llama.cpp)⁶⁵ ⁶⁶ | O⁴² | O¹⁵ | – | O⁵⁹ | – |
| Cohere Transcribe (03-2026 / 2.0 / nano) | – | – | – | O (03-2026, 2.0, 2.0 Nano; Core ML, iOS 18+)⁷⁰ | C⁶⁰ | O¹⁰ | – | O²⁰ | – | – | – | – | – | O⁵⁹ | – |
| Nemotron 3.5 Transcribe 30B-A4B | – | – | – | – (derived "Lite" setup only; next row) | C⁶⁰ | – | – | – | – | – | – | – | O¹⁹ | O (FP8/NVFP4)⁵⁹ | – |
| FluidAudio "Nemotron 3.5 Transcribe Lite" (encoder + CTC head of 30B-A4B with Nemotron-3-Diarization; not an NVIDIA release) | – | – | – | O (GPU encoder, ANE diarizer; macOS 15 / iOS 18)⁶⁹ | – | – | – | – | – | – | – | – | – | – | – |
| VibeVoice-ASR | – | – | – | – | C⁶⁰ | – | – | – | – | – | – | – | – | O (Transformers modeling backend)⁵⁹ | – |

Superscripts are S-WS08 source numbers. "arch" means the Whisper architecture is supported but this checkpoint was not separately named in the docs checked. Kyutai's own repo ships an MLX implementation for Mac and iPhone (S-014).

ᵃ Microsoft's research re-implementation of Nemotron Speech Streaming en 0.6B directly on ONNX Runtime (R, S-053) is not part of onnx-asr. It was wrongly shown in the OA column before the WS10 audit.

**Matrix takeaways**

- **Whisper** is the only family with near-universal runtime coverage, including NPU paths (Core ML/ANE, QNN, OpenVINO NPU, VitisAI). This is a portability advantage independent of accuracy.
- **Parakeet TDT v2/v3** has official paths on Apple (FluidAudio Core ML), Android/embedded (sherpa-onnx int8; ExecuTorch XNNPACK/Vulkan), browser (Transformers.js) and desktop (onnx-asr). It also has an official **Qualcomm AI Hub NPU card for v3** (float and mixed_with_float; Snapdragon 8 Elite family, X Elite/X2 Elite and Dragonwing; vendor latency only, S-064). It has **no whisper.cpp or CTranslate2 path**.
- **Canary, Granite and Voxtral** are mostly served by GPU runtimes (vLLM, NeMo) or Apple-only MLX, and phone-class evidence for them is **absent** (§5). **Qwen3-ASR** has Qualcomm cards (q8_0 via GenieX; tokens/s only, no WER or RTF; S-065, S-066). **Cohere Transcribe** has an Apple Core ML path in FluidAudio (iOS 18+) but no published phone RTF.
- **Streaming-native edge options** with official runtime support: Nemotron streaming (FluidAudio, NeMo), Parakeet EOU 120M (FluidAudio), Voxtral Realtime (ExecuTorch, vLLM), Zipformer (sherpa-onnx, Qualcomm), Moonshine (Moonshine Voice, sherpa-onnx) and Kyutai (own runtime). For long recordings, Whisper streaming is a re-decoding approximation.

### 3.4 Precision and quantization formats by runtime

| Runtime | Formats documented | Weight-only vs weight+activation | Src |
|---|---|---|---|
| whisper.cpp / llama.cpp (GGML/GGUF) | F32, F16; integer block quants (q4/q5/q8 families; README example q5_0) | Weight-only block quantization; activations stay float | S-001, S-015, S-051 |
| CTranslate2 / faster-whisper / WhisperX | FP16, BF16, INT16, INT8, AWQ INT4 | Activation handling per type was not re-read this pass | S-004 |
| Core ML (WhisperKit, FluidAudio) | FP16; **palettization** (6-bit; OD-MBP mixed-bit; int4 per-tensor); int8 | Weight compression; FluidAudio and Argmax document weight-side formats only | S-008, S-058 |
| MLX (mlx-whisper, parakeet-mlx, mlx-audio) | bf16/fp16; 3/4/6/8-bit (mlx-audio) | Weight quantization; activation handling not documented in the READMEs read | S-016, S-017, S-060 |
| ONNX Runtime (sherpa-onnx, onnx-asr, Transformers.js) | fp32, fp16; int8 (incl. ConvInteger/MatMulInteger ops); 4-bit MatMulNBits (k-quant, RTN) (both S-053); Transformers.js q8/q4/fp16 | Both. S-053 shows the activation-quantized ConvInteger/MatMulInteger variant losing accuracy. | S-020, S-053 |
| ExecuTorch (torchao) | 4w, 8w, **8da4w, 8da8w** (dynamic activation + 4/8-bit weights), fpa4w, nvfp4 | Both | S-039 |
| Qualcomm QNN | float, **w8a16**, "mixed", mixed_with_float (Parakeet v3) | Weights 8-bit, activations 16-bit (w8a16) | S-025, S-062, S-064 |
| OpenVINO | INT8 static via optimum-cli | Weight + activation (static) | S-042 |
| vLLM | FP8, NVFP4 checkpoints (Nemotron 3.5 Transcribe) | Server GPU formats | S-059 |

### 3.5 Measured impact of quantization

Δ = quantized minus baseline.

- **WER** is in percentage points (pp).
- **RTFx** is batch throughput (audio seconds per compute second). It is not live latency.
- **RTF** is compute time divided by audio duration (lower is better).

| # | Model | Runtime / method | Baseline → quantized | Size | RAM / VRAM | Accuracy Δ | Speed Δ | Hardware | Tier | Benchmark IDs |
|---|---|---|---|---|---|---|---|---|---|---|
| Q1 | Whisper large-v2 | faster-whisper 1.1.0, beam 5 | fp16 → int8 (batch 1) | n.r. | VRAM 4525 → 2926 MB (**−35%**) | n.r. | 63 → 59 s for 13 min audio (RTFx 12.4 → 13.2) | RTX 3070 Ti 8 GB | C | B-007, 008, 011, 012 |
| Q2 | Whisper large-v2 | same, batch 8 | fp16 → int8 | n.r. | 6090 → 4500 MB | n.r. | 17 → 16 s (RTFx 45.9 → 48.8) | RTX 3070 Ti | C | B-009, 010, 013, 014 |
| Q3 | Whisper small | faster-whisper 1.1.0, CPU 8 threads | fp32 → int8 (batch 1) | n.r. | RAM 2257 → 1477 MB (−35%) | n.r. | 157 → 102 s (RTFx 5.0 → 7.6) | i7-12700K | C | B-025, 026, 029, 030 |
| Q4 | Whisper base | whisper.cpp (GGML) | F16 → q8 / q5 / q4 | 141.1 → 78.0 / 52.8 / 44.3 MB (−45% / −63% / −69%) | n.r. | WER 1.99 → 1.99 / 1.99 / 1.59 (**first 10 LibriSpeech files only**) | Avg latency 10.64 → 9.02 / 11.11 / 10.55 s (mixed) | Xeon 2 vCPU | B (weak n) | B-196…207 |
| Q5 | Whisper small | PyTorch dynamic int8 (CPU) | fp32 → int8 | n.r. in rows | n.r. | test-clean 3.48 → 3.72 (+0.24); **test-other 11.88 → 13.67 (+1.79)** | RTF 0.121 → 0.077 (1.6x faster) | 2x EPYC 9454 | B | B-208…213 |
| Q6 | Whisper small | Optimum-Quanto **static** int8/fp8 (CPU) | fp32 → static W+A | — | — | **5.95 / 15.92 (+2.47 / +4.04)** | RTF 0.169 (slower) | 2x EPYC 9454 | B | B-217…219 |
| Q7 | Whisper small | HQQ int4 (CPU) | fp32 → int4 | — | — | 3.52 / 14.09 (+0.04 / +2.21) | RTF 0.155 (slower) | 2x EPYC 9454 | B | B-214…216 |
| Q8 | Whisper small | Quanto dynamic int8 (GPU) | fp32 → int8 | — | — | 3.41 / **10.65 (−1.23, better)** | RTF 0.006 → 0.008 (slower) | H100 | B | B-220…225 |
| Q9 | Whisper small | bitsandbytes nf4 / HQQ int3 (GPU) | fp32 → 4-bit / 3-bit | paper reports ~70–71% smaller | — | nf4 3.54 / 13.49; int3 4.11 / 12.93 | RTF 0.008 / 0.019 | H100 | B | B-226…231 |
| Q10 | Whisper base / tiny | Quanto int8; bnb nf4 (GPU) | fp32 → int8 / nf4 | — | — | base other 12.87 → 14.72 / **18.09**; tiny other 23.69 → 24.64 / **32.19** | — | H100 | B | B-232…243 |
| Q11 | Whisper tiny/base/small; Moonshine tiny/base | Simulated PTQ (Qualcomm AI Research) | float → w8-a8 RTN | n.r. | — | Avg over 7 OpenASR sets: tiny 12.80 → 13.39; base 10.32 → 10.51; small 8.59 → 8.56; Moonshine tiny 12.72 → 13.05; Moonshine base 9.99 → 10.09 | **no device timing** | simulated | B | B-287…311 |
| Q12 | same | Simulated PTQ | float → **w4-a16 RTN** vs **GPTQ** | — | — | Whisper tiny 17.78 / 16.46; **Moonshine tiny 23.23 / 13.61**; Moonshine base 12.94 / 10.28; Whisper small 8.86 / 8.77 | — | simulated | B | B-289…310 |
| Q13 | Nemotron Speech Streaming en 0.6B | ONNX Runtime port, weight-only MatMulNBits (Microsoft) | ONNX FP32 → int8 / int4-mixed / int4 k-quant / int4 RTN | 2.47 GB → 1.28 / 0.73 / 0.67 / 0.66 GB | n.r. | Avg WER (8 OpenASR sets) 8.03 → 8.01 / 8.12 / 8.20 / 8.46; AMI 16.40 → 16.37 / 16.72 / 17.05 / 18.94 | RTFx 6.73 → 7.25 / 7.15 / 7.2 / 7.3 | EPYC 7V12, 32 cores | C (vendor's own runtime) | B-247…270 |
| Q14 | same | + ConvInteger/MatMulInteger (activation quant) | int4 k-quant → +W8A8 ops | 0.67 GB | — | **Avg 10.14 (+2.1); AMI 20.55** | RTFx 8.0 | EPYC 7V12 | C | B-263…266 |
| Q15 | whisper-large-v3-turbo | WhisperKit Core ML, **OD-MBP** palettization (Argmax) | FP16 → OD-MBP | **1.6 → 0.6 GB (−62%)** | n.r. | LS clean 1.93 → 1.96; Earnings-22 10% subset 11.55 → 12.35 (+0.80); CV17-en 12.13 → 13.03 (+0.90) | n.r. | M3 Max ANE | C | B-391…398 |
| Q16 | SenseVoiceSmall | FluidAudio Core ML | fp16 → int8 | 447 → 225 MB | peak 0.54 → 0.32 GB | LS clean WER 3.22 → 3.25; AISHELL-1 CER 3.09 → 3.09 | n.r. | M5 Pro | C | B-106…113 |
| Q17 | SenseVoiceSmall | FluidAudio, **int4 per-tensor palettization** | fp16 → int4 | — | — | **WER 31%** (collapse) | — | M5 Pro | C | B-114 |
| Q18 | Paraformer-large zh | FluidAudio Core ML | fp16 → int8 | 411 → 207 MB | 0.38 → 0.24 GB | CER 2.12 → 2.12 | RTFx 85 → 84 | M5 Pro ANE | C | B-116…123 |
| Q19 | Nemotron streaming en 0.6B | FluidAudio Core ML encoder | int8 → **6-bit palettization** | 564 → 422 MB | — | WER 2.24% (vendor: "beats int8 on every axis") | +9% RTFx (vendor) | M5 Pro | C | B-097…099 |
| Q20 | Parakeet-unified-en-0.6b | FluidAudio int8 encoder | — | — | — | Lossless on M-series, but **int8 encoder fails to load on A16 (iPhone 14 Pro); use fp16 on iOS** | — | M5 Pro / A16 | C | B-081…084; S-008 note |
| Q21 | Whisper-small | Qualcomm QNN | float → **w8a16** | n.r. | n.r. | **WER not reported** | Encoder per 30 s window: 8 Elite 65.9 → 34.4 ms; 8 Gen 3 86.1 → 43.9; 8 Gen 1 171.3 → 81.0; X Elite 117.6 → 60.9 (~1.9–2.1x). Per-token decode on 8 Elite 8.3 → 4.6 ms. | Snapdragon NPUs | C | B-155…178 |
| Q22 | Zipformer streaming (zh-en; 0.71 s of audio per encoder call) | Qualcomm QNN (ORT QNN EP) | float → "mixed" | encoder 242 MB float | — | not reported | **Slower when quantized:** 8 Elite 7.32 → 9.51 ms; 8 Gen 3 8.49 → 13.49; X Elite 12.67 → 17.24 | Snapdragon NPUs | C | B-413…420 |
| Q23 | Whisper tiny/base/small/medium | WhisperX (CTranslate2) on Jetson | fp32 → fp16 → int8 | — | — | — | **Energy per 328 s clip:** tiny 126 → 67 → 96 J; base 336 → 155 → 169 J; small 1003 → 515 → 530 J; medium fp32 OOM, fp16 1471 J, int8 1420 J | Jetson Orin Nano (GPU) | B | B-319…329 |
| Q24 | Whisper tiny / base | INT4 HQQ (fairness study) | FP16 → INT4 HQQ | — | — | **Catastrophic-loop rate 5–7x higher** on AfriSpeech accents (Kanuri 4.55 → 30.30%; Hausa 1.53 → 9.18%; Yoruba 1.23 → 6.33%). Whisper-base CV25 Canadian-accent WER 9.6 → 12.3% (+28% relative). | — | not stated | B | B-312…318 |

**What the quantization evidence supports (verdicts)**

1. **INT8 weight-only or dynamic quantization is near-lossless on clean English and cuts memory by about 26–50%.** The accuracy evidence comes from Core ML (Q16, Q18), ONNX weight-only (Q13) and simulated w8a8 (Q11). CTranslate2 (Q1–Q3) shows memory and speed only; its source reports no WER for those runs. It is **not** universally lossless on harder audio: PyTorch dynamic int8 adds +1.79 pp on test-other (Q5).
2. **Speed gains from INT8 depend on the runtime and hardware, and are often small or negative.**
   - Small gains: +7% on GPU (Q1), +54% on CPU (Q3), ~1.9x on the Qualcomm NPU encoder (Q21).
   - Negative: H100 (Q8), Qualcomm Zipformer "mixed" (Q22), and Jetson energy, where int8 used more energy than fp16 for tiny, base and small (Q23).
   - **On one Jetson Orin Nano clip, fp16 used the least energy for tiny, base and small, and int8 the least for medium (1420 vs 1471 J).** fp32 → fp16 roughly halved energy. This is one device and one 328 s clip, so do not generalise it to all GPUs.
3. **4-bit is model-size dependent.**
   - Whisper small tolerates 4-bit (Q12: +0.27 pp RTN). Tiny models (Whisper tiny, Moonshine tiny) degrade badly with naive RTN, and need GPTQ or similar calibration (Q12).
   - Core ML int4 per-tensor palettization can collapse a model (Q17).
   - Mixed-bit or 6-bit palettization is the safer Apple path (Q15, Q19).
4. **Static or activation quantization hurts Whisper-family accuracy more than weight-only quantization** (Q6, Q14).
5. **Low-bit quantization can amplify failure modes such as repetition loops on accented speech** (Q24). Averaged LibriSpeech WER hides this, so evaluation on meeting audio and accents is needed before shipping any INT4 build.
6. **Porting can cost more than quantizing.** The Microsoft ONNX port of Nemotron raises AMI WER from 11.80 (PyTorch) to 16.40 (ONNX FP32) before any quantization (B-245, B-248). The authors attribute the gap to kernel-implementation differences (PyTorch CUDA baseline vs ONNX Runtime CPU), not to the exported graph. See §4, C5.

### 3.6 Device-tier evidence and guidance

Spec instruction: do not assume that every downloadable model can run efficiently on a smartphone. The evidence below shows that this assumption fails badly on entry devices.

#### 3.6.1 Phones (RTF; lower is better; RTF < 1 means faster than real time)

Main source: VoxNexus vendor paper (S-057, Tier C). It used stock sherpa-onnx v2.0.2 on the CPU and **capped each model's decode at 150–240 s "to prevent thermal shutdown on budget devices"**.

| Model (runtime) | iPhone 16 Pro | Galaxy S25 Ultra | Pixel 8 | TECNO CAMON 40 Pro | Moto G05 | TECNO POP 7 (2 GB, 32-bit Go) | IDs |
|---|---|---|---|---|---|---|---|
| Whisper small, Mandarin AISHELL-100 | 0.365 | 0.272 | 0.473 (95/100 done) | 0.559 (84/100) | **2.21 (21/100)** | **7.66 (8/100)** | B-344…349 |
| Whisper small, 7.7 s English clip | 0.180 | — | — | 0.621 | — | **6.39** | B-371…373 |
| Whisper base.en, English clip | 0.056 | — | — | 0.181 | — | **2.25** | B-368…370 |
| Moonshine Base-EN v2 | 0.018 | — | — | 0.054 | — | 0.607 | B-374…376 |
| SenseVoiceSmall INT8 (240 MB) | 0.024 | 0.017 | 0.026 | 0.037 | 0.211 | 0.861 (47/100) | B-350…355 |
| Paraformer | 0.008 | 0.006 | 0.010 | 0.014 | 0.060 | 0.171 | B-356…361 |
| VoxNexus zh-28M INT8 (vendor's own model) | 0.024 | 0.033 | 0.108 | 0.063 | 0.193 | 0.591 (63/100) | B-362…367 |
| Cactus Whistle (16.9 MB, 2.125 bpw) | 0.037 | 0.044 | 0.123 | 0.119 | 0.400 | **1.11** | B-377…382 |

**Caveat on the Whisper rows (WS10 audit).** These are short-utterance RTFs. The AISHELL-100 utterances are 2.3–10.1 s and sorted by ascending duration, so the truncated Moto G05 and POP 7 runs cover only the shortest clips; the English rows use one 7.744 s clip. Whisper pads every input to a 30 s window, so per-utterance overhead inflates RTF (the paper's §6.1 says truncation slightly increases rather than understates slow-baseline RTF). Long-form RTF was not measured. The "Paraformer" row is the 71M vocab8358 model the paper cites (exact sherpa-onnx package not named), and "Moonshine Base-EN v2" is a newer export than the 2024 moonshine-base checkpoint (lineage not verified).

The same paper reports:

- **Cold-start on entry devices:** stock sherpa-onnx INT8 initialisation of VoxNexus-zh-28M took **23.2 s** on the POP 7 (graph optimisation plus weight prepacking), vs 720.6 ms for an MNN 8-bit build (B-389, B-390). The paper's text also gives stock sherpa-onnx initialisation of 353.6 ms–12.8 s for SenseVoiceSmall INT8 (234M) across the six phones, with 12.8 s on the POP 7 (B-350…355 notes); it does not give the other per-device values. All init times were measured in a fresh process with a warm page cache.
- **Peak RAM:** SenseVoice 329–450 MiB; VoxNexus 85.8 MiB PSS.

**Snapdragon NPU latency (Qualcomm AI Hub, Tier C, per 30 s Whisper window)**

| Chip (tier) | Whisper-large-v3-turbo float: encoder / per-token | Whisper-small w8a16: encoder / per-token | Whisper-tiny float: encoder / per-token |
|---|---|---|---|
| Snapdragon 8 Elite Extreme Gen 6 | 188.7 ms / 6.0 ms | 14.7 / 3.8 | 7.9 / 1.5 |
| Snapdragon 8 Elite Gen 6 | 274.0 / 6.4 | 17.9 / 4.4 | 12.6 / 1.6 |
| Snapdragon 8 Elite Gen 5 (Galaxy) | 288.3 / 6.4 | 27.4 / 4.0 | 11.9 / 1.5 |
| Snapdragon 8 Elite (Galaxy) | 300.0 / 6.7 | 34.4 / 4.6 | 14.2 / 1.6 |
| Snapdragon 8 Gen 3 | 401.1 / 7.8 | 43.9 / 6.1 | 17.8 / 1.9 |
| Snapdragon 8 Gen 1 (older flagship) | 844.0 / 11.3 (VOICE_AI runtime only) | 81.0 / 9.7 | 35.2 / 2.5 |
| Snapdragon 7 Gen 4 (mid-range) | — | 96.0 / 10.3 | — |
| QCS6490 (IoT / entry-class) | — | 237.7 / 23.5 | — |
| Q-6690 | — | 840.5 / 31.9 | — |

Cells filled by the WS10 audit come from the same cards (B-428…439). "—" means the card has no row for that chip.

**Derived upper bounds.** The cards assume at most 200 decoded tokens per window (S-024). Per-window compute is therefore at most encoder + 200 × per-token. These figures exclude pre/post-processing, model load and thermal effects, and they are not measured end-to-end:

- turbo on 8 Elite: ≈ 0.300 + 1.34 = 1.64 s per 30 s (RTF ≤ 0.055);
- Whisper-small w8a16 on 7 Gen 4: ≈ 2.15 s (RTF ≤ 0.072);
- on QCS6490: ≈ 4.94 s (RTF ≤ 0.165);
- on Q-6690: ≈ 7.23 s (RTF ≤ 0.24).

**Parakeet-TDT-0.6B-v3 on Snapdragon NPUs (Qualcomm AI Hub card, Tier C; added by the WS10 audit).** Encoder latency per call (ONNX, float): 8 Elite Extreme Gen 6 29.8 ms; 8 Elite Gen 5 (Galaxy) 32.5 ms; 8 Elite Gen 6 34.1 ms; 8 Elite (Galaxy) 40.5 ms; X2 Elite 36.2 ms; X Elite 74.7 ms. Decoder and joint take ~0.15–0.27 ms per call. The card does not state the audio length per call (the input is 128 mel bins × variable time) and gives WER 1.93/3.59 (LibriSpeech clean/other) without conditions, so these numbers cannot be turned into an RTF or compared with the Whisper 30 s-window figures (B-422…427). There are no 7 Gen 4 or QCS6490 rows.

**Qwen3-ASR on Snapdragon (GenieX, q8_0; Qualcomm cards, Tier C).** Response rate at context 512: 0.6B 66–76 tok/s on the 8 Elite Gen 5 (Galaxy) and 57–67 on the 8 Elite (Galaxy); 1.7B 29–31 and 24–30. No WER or RTF is given. The cards' "Usage and Limitations" section bans uses including emotion recognition, biometrics, and employment and workers management (S-065, S-066). Handed to WS09.

**Apple phones (FluidAudio, Tier C)**

- Parakeet v3 Core ML first-load compile with computeUnits = cpuAndGPU (encoder, decoder and joint; .all for the preprocessor): encoder 3.36 s on iPhone 16 Pro Max vs 4.40 s on iPhone 13, and 162 ms warm (B-070…080). The ANE compile time for Parakeet v3 on iPhone is not reported.
- Cohere Transcribe 2.0 Nano: ~70 ms per 35 s window on the ANE (FluidAudio Models.md, device not stated; S-070).
- Nemotron streaming on iOS: CPU encoder ~66 RTFx vs ~33 RTFx with 4-way ANE sharding. The ANE load wall is ~1.4 GB / ~130 s for the 24-layer encoder (B-100, B-101). **The ANE is not automatically the faster choice on iPhone.**
- Parakeet-unified int8 fails to load on A16 (S-008).

**Embedded ARM / older cores (Tier C)**

- sherpa-onnx Parakeet-TDT-0.6B-v2 int8 on RK3588 Cortex-A76: RTF 0.22 (1 thread) → 0.088 (4 threads) (B-128…131).
- onnx-asr Parakeet v3 int8 on an Arm **Cortex-A53** (Orange Pi Zero 3): RTFx 1.0, i.e. real time with no headroom (B-135). Many entry phones use these cores.

#### 3.6.2 Laptops, desktops, workstations, edge GPU and servers

| Tier | Evidence (model, runtime → result) | Tier | IDs |
|---|---|---|---|
| CPU desktop (i7-12700K, 8 threads; 13 min audio) | Whisper small: openai/whisper fp32 418 s (RTFx 1.9); whisper.cpp fp32 125 s (6.2x); whisper.cpp + OpenVINO encoder 105 s (7.4x); faster-whisper int8 102 s (7.6x), batched int8 51 s (15.3x) | C | B-019…032 |
| CPU desktop (Ryzen 7 9800X3D) | onnx-asr Parakeet v2/v3 RTFx 36 (README; detailed page V3 35.4 fp32 / 31.4 int8); Canary-1b-v2 RTFx 8 (8.3 fp32 / 14.9 int8) | C | B-134, B-138 |
| Server CPU (EPYC 7V12, 32 cores; streaming simulation) | Nemotron-streaming PyTorch RTFx 2.46; ONNX FP32 6.73; Parakeet v3 (chunked) 1.38; Canary-1b-v2 2.93; **Qwen3-ASR-1.7B 0.49 (slower than real time)** | B (PyTorch rows) / C (ONNX rows) | B-250, 271–278 |
| Apple Silicon laptop | FluidAudio Parakeet v3: M4 Pro RTFx 155.6 (LS clean) and 209.8 (FLEURS, 24 languages); the same vendor doc also gives 149–152x on the M5 Pro and 110x in its Unified section (see C15); M5 Pro, 1 h Earnings-22 concatenation: RTFx 335 (v3), 457 (Parakeet Ultra), 480 (Phonon-2). WhisperKit turbo encoder 612 ms per 30 s window (FP16, M3 Max ANE). | C | B-043…069, B-407 |
| Older Apple Silicon (M2) | Parakeet Realtime EOU 120M streaming: 320 ms chunk WER 4.88% / RTFx 19.25; 160 ms chunk 8.23% / 5.78 | C | B-124…127 |
| GPU workstation (RTX 3070 Ti 8 GB) | Whisper large-v2: faster-whisper fp16 batch-8 17 s for 13 min (45.9x), int8 batch-8 16 s (48.8x), VRAM 4.5–6.1 GB; whisper.cpp fp16 65 s (12.0x); Transformers fp16 112 s (7.0x) | C | B-001…014 |
| GPU workstation (RTX 5070 Ti / T4) | onnx-asr Parakeet v3: TensorRT EP fp16 RTFx 320 (default precision 290.8); T4 CUDA 57. Canary-1b-v2: 35.7 on the RTX 5070 Ti (CUDA EP; there is no TensorRT result) / 21 (T4 CUDA). | C | B-136, 137, 139, 140 |
| Data-centre GPU (A100 80 GB; 150 min audio) | insanely-fast-whisper large-v3 fp16 batch 24 + FA2: 98 s (92x); fp32: 1861 s (4.8x); distil-large-v2 FA2: 78 s (115x) | C | B-187…193 |
| Edge GPU (Jetson Orin Nano, 7–15 W; 328 s clip) | WhisperX fp16 processing time: tiny 64.3 s (RTF 0.196, derived); small 151.7 s (0.46); **medium 343.7 s (1.05, slower than real time)**; RAM 4.0–5.3 GB | B | B-330…337 |
| Serving capacity | Kyutai: H100 handles 400 real-time streams (**model not specified** by the source); L40S 64 connections at "3x real time" (model not specified) | C | B-185, B-186 |

#### 3.6.3 Device-tier guidance (inference from the evidence above; not a ranking)

| Device tier | What the evidence supports | What it does not support |
|---|---|---|
| **Entry Android** (≤3 GB RAM, Cortex-A53/A55-class, Android Go; e.g. POP 7, Moto G05) | Non-autoregressive or streaming models of ~24–71M parameters (VoxNexus 24–28M at RTF 0.19–0.59, Moonshine Base 61M at 0.61, Paraformer 71M at 0.06–0.17). SenseVoiceSmall is borderline (0.21 on G05; 0.86 and incomplete on POP 7). VoxNexus models use a registration licence: commercial use needs prior registration and a "Powered by VoxNexus" attribution (S-094). Cold start on the POP 7 with stock sherpa-onnx INT8 (warm page cache): 23.2 s init for VoxNexus-zh-28M and 12.8 s for SenseVoiceSmall, vs 720.6 ms for an 8-bit MNN build; SenseVoiceSmall ranged 353.6 ms–12.8 s across the six phones (other per-device values not given). Thermal limits apply. | **Whisper small (RTF 2.2–7.7) and Whisper base.en (2.25) are not viable on the published short-utterance evidence** (2.3–10.1 s utterances or one 7.7 s clip, with 30 s window padding; long-form was not measured). Parakeet 0.6B int8 on A53 is at real time with no headroom (RTFx 1.0). Hour-long meetings were not tested at all. |
| **Mid-range** (Snapdragon 7 Gen 4, Tensor G3/Pixel 8, Helio/Dimensity mid-tier) | Whisper small on CPU is offline-capable but slow (RTF 0.47–0.62, short-utterance). The NPU w8a16 Whisper-small path is much faster (≤0.072 RTF bound on 7 Gen 4). SenseVoice/Paraformer-class models are comfortably real time. | No measured Parakeet/Canary/Granite/Voxtral results on these devices. No battery measurements. |
| **Flagship phones** (A18 Pro, Snapdragon 8 Elite family, S25 Ultra) | Whisper small on CPU RTF 0.18–0.36 (short-utterance). Whisper-large-v3-turbo on the NPU is plausible (≤0.055 RTF bound on 8 Elite; vendor latency only). **Parakeet v3 has an official Qualcomm NPU card** (encoder ~30–40 ms per call on 8 Elite-family chips; audio length per call unstated, so no RTF). Parakeet v3 on Core ML is shipped by FluidAudio (first-load compile 3–4 s with cpuAndGPU compute units; the ANE compile time is not reported, so measure it). Nemotron streaming on iOS CPU is ~66 RTFx. Qwen3-ASR runs via GenieX on Snapdragon (tokens/s only). | Sustained 1 h thermal behaviour, battery drain per hour of audio, and accuracy of w8a16 builds are all undocumented. |
| **CPU-only laptops/desktops** | CTranslate2 int8 (faster-whisper) or whisper.cpp for Whisper small (6–15x on a recent desktop i7). ONNX Parakeet v3 gives ~36x on a high-end desktop Ryzen. | Low-power laptop CPUs (U-series, 8 GB) are unmeasured in the sources found. Audio-LLM ASR (Qwen3-ASR 1.7B) streams slower than real time on CPU. |
| **Apple Silicon Macs** | Best-documented edge tier: Parakeet v3/Ultra on ANE at 110–480 RTFx (vendor; definitions differ, see C15), and WhisperKit turbo with 0.6 GB OD-MBP. MLX supports almost every new model family (mlx-audio, maintained by Neywa Labs; maintainer claims, Tier C). | Most numbers are vendor-run (Tier C). There is no independent cross-runtime comparison of Core ML, MLX and whisper.cpp on the same audio. |
| **GPU workstations** | faster-whisper batched (≈46–49x on an RTX 3070 Ti for large-v2) and ONNX/TensorRT Parakeet (320x fp16 on an RTX 5070 Ti). On the RTX 3070 Ti, int8 was ~6–7% faster and used ~26–35% less VRAM than fp16. The source reports no accuracy impact, so validate WER before choosing. | The accuracy effect of int8 on these GPUs |
| **Local servers** | vLLM (Whisper, Canary-1b-v2, Granite, Qwen3-ASR, Voxtral, Nemotron 3.5 Transcribe FP8/NVFP4, realtime API), NeMo, TensorRT-LLM (Whisper), Kyutai (400 streams per H100; model not specified) | vLLM's default 600 s / 25 MB / 256 MiB-decoded audio limits must be raised for meetings, and its default-on usage stats should be disabled on-prem (S-059, S-075, S-076) |

### 3.7 RTF/RTFx, RAM peaks, cold start, thermal and energy

- **RTFx vs live latency.**
  - Every RTFx above is batch throughput.
  - Live-latency evidence is limited to the following, all vendor-reported (Tier C):
    - Streaming chunk sizes: FluidAudio Nemotron 560/1120/2240 ms; Parakeet EOU 160/320 ms; Voxtral Realtime 80 ms; Kyutai fixed delays of 0.5 s and 2.5 s.
    - WhisperKit's reported ~0.45–0.46 s mean per-word hypothesis latency on TIMIT, measured on a MacBook Pro M3 Max ANE (B-412).
    - Microsoft's streaming-mode RTFx (B-271…278).
- **RAM.**
  - whisper.cpp maintainer table (disk / RAM): tiny 75 MiB / ~273 MB; base 142 / 388; small 466 / 852; medium 1.5 GiB / 2.1 GB; large 2.9 GiB / 3.9 GB (B-033…042, hardware unstated).
  - Whisper small on CPU (i7-12700K): 1.0–4.2 GB across runtimes (whisper.cpp 1.05 GB; faster-whisper 1.48–4.23 GB depending on precision and batching; openai/whisper 2.3 GB) (B-020…032).
  - FluidAudio SenseVoice int8: 0.32 GB.
  - Phones (VoxNexus): SenseVoice 329–450 MiB.
- **Cold start.** First-run download (most runtimes) plus Core ML first-load compile (3–4 s for Parakeet v3 on iPhone with cpuAndGPU compute units; ANE compile not reported; ~130 s load for the 24-layer ANE-sharded Nemotron encoder) plus ORT graph optimisation on weak CPUs (on the POP 7 with stock sherpa-onnx: 23.2 s for VoxNexus-zh-28M and 12.8 s for SenseVoiceSmall).
- **Thermal.**
  - The only explicit evidence is VoxNexus's 150–240 s decode cap, imposed "to prevent thermal shutdown on budget devices" (S-057).
  - No throttling curves were found for any phone.
- **Energy.**
  - Jetson Orin Nano joules per clip (Tier B, Q23).
  - Argmax's Core ML stateful KV-cache decoder: 1.5 W → 0.3 W per forward pass (the paper says −75%; the arithmetic is −80%), latency 8.4 → 4.6 ms (B-411, Tier C).
  - **No battery-percentage or mAh-per-hour-of-audio measurement was found for any phone runtime.**

### 3.8 Licences and internet dependencies (runtime level only; model-weight licences belong to WS09)

| Runtime | Licence (verified from) | First-run download? | Can run fully offline? | Other network / account needs |
|---|---|---|---|---|
| whisper.cpp | MIT (README / API) | Script download | Yes, with pre-bundled ggml files | None found. The optional VitisAI path needs AMD XRT, a FlexML runtime binary of unstated licence and AMD `.rai` caches; their redistribution licences are **Not Independently Verified** (treat as user-installed). Do not enable the ANEForge backend in App Store builds. |
| faster-whisper / CTranslate2 | MIT / MIT | **Yes (HF Hub auto-download)** | Yes, with local model directories | Hugging Face Hub library telemetry and hf_xet transfer reports unless `HF_HUB_DISABLE_TELEMETRY=1`; set `HF_HUB_OFFLINE=1` for offline builds (S-078) |
| WhisperX | BSD-2-Clause (LICENSE) | Yes (HF) | ASR yes. **Diarization needs an HF token and the gated pyannote agreement** at download time. | HF account; HF Hub telemetry as above |
| Argmax OSS | MIT | **Yes (HF, first run)** | Yes, if models are bundled (documented path not verified) | Pro SDK = commercial licence: USD 1.00–1.33 per active device per month (1,000-licence monthly minimum) and an online licence renewal every 30 days (S-086) |
| FluidAudio | Apache-2.0 (code). Model weights keep their own licences, e.g. Bark 3.0 CC-BY-NC-4.0 (non-commercial), LFM3-Audio "other", NVIDIA OML for Nemotron streaming/EOU (NOTICE file required), OpenMDW-1.1 for Nemotron Lite, CC-BY-4.0 for Parakeet; Sortformer has conflicting sources (cc-by-4.0 tag vs NVIDIA OML in the README; unresolved, C16). Do not rely on the code licence for weights (WS09). | Yes (HF default) | **Yes: `ModelHub.offlineMode = true`** | None |
| mlx-whisper / parakeet-mlx / mlx-audio | MIT / Apache-2.0 / MIT | Yes (HF) | Yes, with local paths | HF Hub telemetry unless disabled |
| sherpa-onnx | Apache-2.0 | Integrator-managed | Yes | None documented. Its pinned ORT 1.28.2 predates ORT's 1DS telemetry; re-check when it upgrades ORT. |
| onnx-asr | MIT | HF or local | Yes | **ORT telemetry is on by default with official wheels (≥ 1.29.0)**; set `ORT_DISABLE_TELEMETRY=1`, `HF_HUB_DISABLE_TELEMETRY=1` and `HF_HUB_OFFLINE=1` (the project's own advice, S-073) |
| Transformers.js | Apache-2.0 | **Yes: models and WASM from CDN by default** | Only if self-hosted | Browser cache limits. On Node, onnxruntime-node 1.30.0 sends ORT telemetry by default; the browser path does not. |
| ExecuTorch | BSD | Export-time only | Yes (`.pte` bundled) | None |
| Qualcomm AI Hub assets | Per model card (Whisper/Zipformer apache-2.0; Parakeet v3 cc-by-4.0; the Qwen3-ASR cards add a prohibited-use list) | Asset download (public, no account) | Yes, after download | An AI Hub account is needed only for compiling/profiling. Deployment needs QAIRT runtime libraries (Qualcomm licence; terms not verified). |
| OpenVINO GenAI | Apache-2.0 | Export-time | Yes | Conversion/optimisation tooling sends anonymous telemetry by default (opt out with `opt_in_out --opt_out`); not documented for runtime inference (S-077) |
| llama.cpp | MIT | HF GGUF | Yes | None |
| vLLM / NeMo | Apache-2.0 / Apache-2.0 | HF | Yes (server) | Gated checkpoints may need an HF token. **vLLM sends anonymous usage stats to stats.vllm.ai by default**; set `VLLM_NO_USAGE_STATS=1` or `DO_NOT_TRACK=1` (S-075, S-076). |
| Moonshine Voice | MIT (code). Models MIT except the legacy non-streaming non-English models, which use the Moonshine Community License: commercial use only for registered licensees under USD 1M annual revenue, with "Powered by Moonshine AI"; an enterprise licence above that (S-091). | Yes | Yes | Registration for commercial use of the restricted models |
| Kyutai DSM | Code MIT/Apache; weights CC-BY-4.0 | Yes (HF) | Yes | Attribution required (CC-BY) |
| Vosk | Apache-2.0 (code); **model licences vary** (most Apache-2.0; some AGPL/GPL/LGPL; some CC-BY-NC-SA) (S-063) | Model download | Yes | Check each model's licence before bundling |
| Cactus | Apache-2.0 including binaries | **Yes (engine binary and weights on first use)** | Not verified (the engine itself is downloaded on first use) | Anonymous Python usage counts are on by default; opt out with `CACTUS_TELEMETRY=0` |
| Apple SpeechAnalyzer | OS API | **Yes: Apple servers via AssetInventory** | Yes, after assets are installed | Device-support check; locale reservation; system-updated models (revision not pinned) |
| ML Kit GenAI Speech Recognition | Google APIs Terms plus the ML Kit GenAI Additional Terms: 18+ only, not for apps likely used by under-18s; no production use of Preview/Experimental-labelled features; no clinical use; no competing products. Beta with no SLA or deprecation policy. (Summary, not legal advice; WS09.) | **Yes (model download)** | Inference is on-device after download, but the SDK sends performance and usage metrics to Google and may fetch updates; disclose this to users | Not on unlocked bootloaders; Advanced mode limited to listed chips |
| Android SpeechRecognizer on-device | OS API | Language-pack download | Yes, after download | On-device factory methods shown as deprecated in a future API level. The default (non-on-device) recognizer is documented as likely to stream audio to remote servers. |

**Telemetry and background network traffic (rewritten by the WS10 audit).** Several components send data by default:

- **ONNX Runtime** official builds since v1.29.0: 1DS over HTTPS on Linux, macOS, Android and iOS (with platform device IDs on mobile) and ETW on Windows; since v1.31.0 also non-app Windows builds. Disable with `ORT_DISABLE_TELEMETRY=1` before initialisation, or build with `--no_telemetry`. This affects onnx-asr and Transformers.js on Node by default. sherpa-onnx pins ORT 1.28.2, which predates 1DS (Windows official 1.28.x builds used ETW); re-check on upgrade. The browser WASM path has no ORT telemetry (S-072, S-073, S-083).
- **vLLM** anonymous usage stats (S-075, S-076).
- **Cactus** Python usage counts (S-022).
- **OpenVINO** conversion and optimisation tooling (S-077).
- **Hugging Face Hub** libraries: telemetry and hf_xet transfer reports (S-078).
- **ML Kit**: performance and usage metrics (S-085).
- The verifier reports that Windows builds of the ORT **QNN EP** plugin "may collect usage data". The fixer did not find this statement in the PyPI description, so it is **Not Independently Verified**.

Network traffic was not inspected for any runtime. "None found" elsewhere means only that the docs read say nothing. Collection is described as subject to user consent; any duty to tell users is an interpretation, not legal advice (WS09).

---

## 4. Contradictions and root-cause notes

| # | Contradiction | Hypothesis | Evidence | Verdict |
|---|---|---|---|---|
| C1 | FluidAudio Nemotron streaming RTFx. Table A (2620 files): 560 ms 40.7x, **1120 ms 24.3x**, 2240 ms 87.4x, i.e. not monotonic. Table B (100 files, "B1 fused decoder+joint"): 42.1x / 65.0x / 93.6x. | The two tables come from different decoder builds and sample sizes. The table-A 1120 ms figure is an outlier or regression. | Both tables are in the same vendor doc. B differs in decoder fusion and n (B-085…096). | **Unresolved.** Do not quote 24.3x without the caveat. Prefer table B and note n = 100. |
| C2 | WhisperKit paper: turbo encoder 602 ms (text) vs 612 ms (table). | Typo. | S-058. | Minor. Recorded 612 ms from the table (B-407) with a note. |
| C3 | distil-large-v3 WER: 13.527% (faster-whisper) vs 14.801% (Transformers), same model and dataset. | Decoding, chunking and normalisation differ by runtime. | B-016, B-018 (S-003, maintainer). | **Runtime choice moves WER by about 1.3 pp.** Cross-runtime WER comparisons are invalid unless the runtime is held fixed. |
| C4 | insanely-fast-whisper shows faster-whisper as slow (large-v2 fp16 563 s per 150 min on A100, 16x), while the faster-whisper README shows 45.9x batched on an RTX 3070 Ti. | The insanely-fast table predates faster-whisper's batched pipeline and uses unbatched beam 1. | Notes on B-192, B-193 vs B-009. | Both are true for their own configuration. **Throughput claims are dominated by batching, not the runtime brand.** |
| C5 | Microsoft ONNX port of Nemotron streaming: AMI 11.80% (PyTorch) → 16.40% (ONNX FP32), with average WER 7.28 → 8.03. | Runtime difference, not quantization. **The authors attribute it to kernel-implementation differences (PyTorch CUDA baseline vs ONNX Runtime CPU) that compound through 24 conformer layers, not to the exported graph, which they say is numerically equivalent.** | B-244…248. The paper attributes later deltas to quantization relative to ONNX FP32. | **Porting loss (+4.6 pp on AMI) exceeds int4 k-quant loss (+0.65 pp); int4 RTN adds +2.54 pp.** Any runtime conversion must be re-validated on meeting audio. |
| C6 | Andreyev (whisper.cpp base): q5 is *slower* than F16 (11.11 vs 10.64 s) while q8 is faster (9.02 s), and q4 shows *lower* WER (1.59 vs 1.99). | Noise from n = 10 files on 2 vCPUs. | B-196…207. | **Not decision-grade.** Use only the size reductions. |
| C7 | Söhler: int8 on CPU (PyTorch dynamic) worsens test-other by +1.79 pp, while int8 on GPU (Quanto dynamic) *improves* it by −1.23 pp. GPU int8 is also slower than fp32. | Different libraries and kernels; GPU int8 kernels dequantize. | B-208…225. | **"INT8 is lossless and faster" is library-specific.** Verify per runtime. |
| C8 | The common assumption that INT8 saves energy vs the Jetson result (int8 ≥ fp16 energy for tiny, base and small). | CTranslate2 int8 on Orin GPU lacks efficient int8 kernels or adds dequantization overhead. | B-319…329. | **On one Jetson Orin Nano clip, fp16 used the least energy for tiny, base and small; int8 was lowest for medium (1420 vs 1471 J).** Do not generalise to all GPUs. On NPUs, w8a16 roughly halves latency (energy not reported). |
| C9 | Qualcomm Zipformer: "mixed" precision is *slower* than float on every chip listed. | Quantize/dequantize overhead on a small model that is already fast. | B-413…420. | Quantization is not a free speed-up on NPUs for small streaming models. |
| C10 | ANE vs CPU on iPhone: FluidAudio Nemotron runs ~66x on the CPU vs ~33x ANE-sharded, while whisper.cpp says the Core ML/ANE encoder is ">3x faster vs CPU". | Large encoders must be sharded on the iPhone ANE (memory and compile limits); the gain depends on model size and device. | B-100, B-101; S-001. | Both are true in context. **Per-model, per-device measurement is needed.** |
| C11 | Kyutai "real-time factor of 3x" vs the RTF convention (lower is better). | Kyutai uses "RTF" to mean speed-up (i.e. RTFx). | B-186 note. | Recorded as stated, with a unit note. **Normalise before merging.** |
| C12 | Moonshine README: models "from higher accuracy than Whisper Large V3 down to tiny 1 MB models". | Vendor claim referencing the Open ASR Leaderboard. | S-013 (not verified against the leaderboard by WS08). | **Not Independently Verified.** Hand to WS03/WS04. |
| C13 | Android: on-device `SpeechRecognizer` factories shown as deprecated (API level 10000), while ML Kit GenAI Speech Recognition is still beta. | Platform is transitioning to an ML Kit/Gemini Nano path. | S-049, S-050. | **Android OS ASR is an unstable dependency.** Prefer a bundled runtime for the core path. |
| C14 | FluidAudio Parakeet-unified int8 is "lossless" on M-series but fails to load on A16. | Core ML int8 operator support differs by ANE generation. | S-008 note; B-081…084. | Quantized artefacts must be validated per Apple SoC generation. |
| C15 | FluidAudio's own doc gives three Parakeet v3 LibriSpeech test-clean speeds: 155.6x (M4 Pro), 149–152x (M5 Pro, v3-family table) and 110x (Unified section, "directly comparable"). WER is 2.5% (mean per file), 2.27% (corpus-level) and 2.6% (Unified section). | Different chips, OS versions, harness revisions and WER definitions (mean of per-file vs corpus-level). | B-045, B-046, B-050, B-052; S-008. | **Vendor-internal inconsistency (added by the WS10 audit).** Quote with chip, OS and WER definition; use 110–480 RTFx as the vendor range. |
| C16 | FluidAudio Sortformer Core ML weights: the HF conversion is tagged cc-by-4.0 but declares base_model nvidia/diar_streaming_sortformer_4spk-v2.1 (NVIDIA Open Model License), and the FluidAudio README says NVIDIA OML. | The repo mixes both upstreams. Its `*_v2` files derive from nvidia/…-v2 (cc-by-4.0, S-103) and its `*_v2.1` files from nvidia/…-v2.1 (NVIDIA OML, S-104), with v3/ rebuilds of both; the offline diarizer uses `SortformerOffline_v2.1`. The single repo tag fits only the v2 files, and the root default `Sortformer.mlmodelc` is not labelled with either version. | S-099, S-103, S-104, S-007, S-080. | **Unresolved: conflicting sources.** Both licences allow commercial use; the OML adds a NOTICE-file duty. Treat the default and v2.1 files as OML until clarified (WS09). |
| C17 | Bark 3.0: the upstream LoyalAI/Underdog-Bark-3.0 card says cc-by-nc-4.0 (commercial use by contacting Conway), while FluidInference/bark-3.0-coreml is tagged cc-by-4.0. | The upstream licence may have changed after the conversion (upstream modified 2026-11-05; conversion created 2026-10-21). | S-079, S-070. | **Use the upstream non-commercial licence.** When the licence changed is Not Independently Verified (WS09). |
| C18 | AMD whisper.cpp NPU support: AMD's Ryzen AI docs say NPU acceleration is "Windows only, with Linux support planned" (AMD fork), while the upstream whisper.cpp README gives Linux XRT install steps for its VitisAI backend. | Different code bases (AMD fork vs upstream backend) or docs updated at different times. | S-088, S-001. | **Unresolved.** Treat Linux NPU support as unverified until tested. |
| C19 | onnx-asr README lists Canary-1b-v2 at 36 RTFx under an "RTX 5070 Ti TensorRT" column, but the detailed benchmarks page has no TensorRT row for Canary; its CUDA EP result on that GPU is 35.7. | The README column mixes execution providers. | B-140; S-012, S-074. | Recorded as the CUDA EP figure (35.7) from the detailed page. |

---

## 5. Evidence gaps and open questions

1. **No Tier A device evidence.** Every phone number is vendor-reported (Tier C): VoxNexus, Qualcomm, FluidAudio and Argmax. No independent, reproducible cross-runtime phone benchmark was found. The failed web-search tool limited the hunt for Tier D community measurements.
2. **Battery and thermal data are essentially absent for phones.** There is no mAh or % per hour of transcription, and no sustained-throttling curves. The only proxies are Jetson joules (edge GPU), Argmax's per-forward-pass power, and the VoxNexus thermal decode cap.
3. **Accuracy of NPU-quantized builds is unknown.** Qualcomm w8a16 and "mixed" cards report no WER. Edge-ASR's w8a8/w4a16 results are simulated, not on-device.
4. **No meeting-length (≥1 h) on-device runs.** Phone tests use 100 short utterances or a 7.7 s clip. FluidAudio's 1 h Earnings-22 concatenation is on an M5 Pro Mac only.
5. **Modern models lack phone measurements.** Canary, Granite Speech, Voxtral (incl. Realtime) and Kyutai have no phone-class measurements. Qwen3-ASR has only Qualcomm tokens/s figures (no WER or RTF), and Cohere Transcribe only FluidAudio's ~70 ms per 35 s window for 2.0 Nano on the ANE (device not stated). Parakeet is measured on iPhone (load times), RK3588, A53 and, per Qualcomm's card, Snapdragon NPUs (encoder latency per call; audio length not stated). ExecuTorch Voxtral Realtime and Parakeet examples publish no device numbers.
6. **Browser runtimes are unmeasured.** No published Transformers.js WASM/WebGPU ASR throughput or memory was found.
7. **OS engines lack accuracy and latency data.** No Apple or Google-published WER/latency was found for SpeechTranscriber or ML Kit GenAI, and no independent measurements were checked.
8. **Unverified runtimes:** NVIDIA Riva/NIM (licence, licence-check/internet behaviour), LiteRT/MediaPipe classic ASR, MNN, Chrome on-device Web Speech, and Argmax Pro SDK numbers (images only).
9. **Runtime licences (updated by the WS10 audit).** TensorRT-LLM (Apache-2.0 except NVIDIA-licensed prebuilt kernels) and LiteRT-LM (Apache-2.0) are now verified. Still unverified: Qualcomm QAIRT runtime terms, and the FlexML runtime and AMD `.rai` caches used by whisper.cpp's VitisAI path. Model-weight licences are out of scope (WS09), but FluidAudio artefacts carry mixed weight licences (Bark 3.0 non-commercial; Sortformer conflicting, C16).
10. **Telemetry and network behaviour.** Network traffic was not inspected. The docs show default-on telemetry in ONNX Runtime (≥ 1.29.0), vLLM, Cactus, OpenVINO tooling, Hugging Face Hub libraries and ML Kit (§3.8). "None found" elsewhere means only that the docs read say nothing.
11. **Release dates (filled by the WS10 audit):** parakeet-mlx PyPI 0.8.1, mlx-audio v0.6.10, onnx-asr v0.13.0, sherpa-onnx v2.0.4, Moonshine v0.1.6, Vosk v0.3.50 and Cactus 4.3.1; Kyutai DSM has no releases.
12. **Datasets differ across sources** (LibriSpeech, AISHELL, FLEURS, Earnings-22, private YouTube sets, OpenSLR clips). No RTF/WER number here is directly comparable across sources without normalisation (WS04).
13. **Open items from the WS10 audit** (unresolved licences, unconfirmed model packages, hand-offs) are listed in `workstreams/WS10-audit/WS08.md`.

---

## 6. Self-verification checklist (spec §11 and §18)

| Criterion | Applies? | Result | Why |
|---|---|---|---|
| §11: a cloud model qualifies only if identity and availability are verified | No (no cloud models in WS08) | N/A | — |
| §11: a local model qualifies only if downloadable weights/artefacts and a functional offline path are verified | Yes (runtime side) | **PARTIAL** | The offline paths documented by each runtime were verified in docs (e.g. FluidAudio offlineMode, bundled `.pte`/ggml). First-run download dependencies and default-on telemetry (ORT, vLLM, Cactus, HF Hub, ML Kit) are listed in §3.8; a strictly offline build must disable them. Execution was not verified: no runs, by rule. Model-level qualification belongs to WS02. |
| §11: performance ranking only with sufficient comparable evidence | Yes | **PASS (no ranking made)** | Device-tier guidance is framed as evidence plus inference, not a ranking. Incomparable datasets are flagged (§5.12; C3, C4). |
| §11: native diarization claims need official docs or reproducible evidence | Partly | **PASS** | Only runtime-level diarization features are mentioned, each cited to official docs (FluidAudio, SpeakerKit, WhisperX/pyannote, ExecuTorch Sortformer, vLLM speaker tags). No diarization quality claims are made. |
| §11: numerical claims traceable to source and conditions | Yes | **PASS** | All 439 datapoints carry source_id, dataset/subset, condition, hardware and tier. Derived RTFx/RTF values show their formula in notes or text. |
| §11: commercial redistribution only with a verified licence | Yes (runtime licences) | **PARTIAL** | Most runtime licences were verified; the WS10 audit added TensorRT-LLM, LiteRT-LM, Argmax Pro pricing, the ML Kit GenAI terms and the Qualcomm per-card licences. QAIRT runtime terms and the AMD VitisAI dependencies remain unverified. lightning-whisper-mlx was rejected for having no licence. Moonshine's restricted legacy models and Vosk's per-model licences are flagged. |
| §18: evidence tiered A/B/C/D | Yes | **PASS** | B = 123 rows (third-party papers). C = 316 rows (vendor/maintainer docs and vendor papers). No Tier A. Tier D is used for sources only (lightning-whisper-mlx, ANEForge, Cactus and its HF release repo, two Core ML binding repos, one community checkpoint card). mlx-audio moved to Tier C as company-maintained docs. |
| §18: recheck versions, licences, supported runtimes | Yes | **PASS** | Versions/dates came from the Releases API, PyPI and Hugging Face; the WS10 audit filled the remaining gaps (§5.11). |
| §18: calculations correct | Yes | **PASS** | Derived values (e.g. RTFx = 780/143 = 5.5; Jetson RTF = 64.3/328 = 0.196; Qualcomm upper bounds) were recomputed for this report. |
| §18: never claim to have run, installed or tested anything | Yes | **PASS** | No such claim is made. All numbers are published evidence. |
| §18: unresolved blockers documented | Yes | **PASS** | §5 lists the gaps. The web-search failure and GitHub API limit are documented in §1. |

---

## Audit corrections (WS10, 2026-12-13)

The WS10 audit raised 63 findings against this report: 4 critical, 12 important and 47 minor. The fixer re-checked the evidence on live pages on 2026-12-13. **61 were applied** (some with a residual caveat), **2 are unresolved** with explicit caveats (Sortformer weight licence, C16; the licence of the FlexML runtime and AMD caches used by whisper.cpp's VitisAI path), and **none were rejected**. The full finding table, evidence URLs and open items are in `workstreams/WS10-audit/WS08.md`.

**Critical findings (all four re-checked and applied)**

- **Parakeet v3 has an official Qualcomm AI Hub NPU card** (cc-by-4.0; ONNX and QNN_DLC; encoder ~30–75 ms per call; audio length per call not stated). The matrix cell, takeaway, §3.6.1, §3.6.3 and §5 item 5 were corrected, and B-422…427 added (WS08-ID-01).
- **"Nemotron 3.5 Transcribe Lite" is FluidAudio's own encoder + CTC configuration** of the 30B-A4B model, not an NVIDIA release. It was moved out of the NVIDIA list and given its own matrix row (WS08-ID-04).
- **Three non-resolvable model ids were replaced:** Vosk → alphacephei/vosk-model-small-en-us-0.15 (40 MB, from the official list); the VoxNexus "Paraformer" → the ModelScope checkpoint the paper cites (exact sherpa-onnx package unconfirmed); the Qualcomm Zipformer → pfluo/k2fsa-zipformer-chinese-english-mixed (WS08-ID-08).
- **ONNX Runtime is not telemetry-free.** Official builds since v1.29.0 send telemetry by default. The ORT, onnx-asr, Transformers.js and sherpa-onnx rows and the §3.8 telemetry paragraph were rewritten (WS08-COM-F01).

**Other corrections**

- **Telemetry and network:** vLLM usage stats, Cactus usage counts, OpenVINO tooling telemetry, Hugging Face Hub telemetry and ML Kit metrics were added (COM-F02, F03, F06, F11, F14; ID-06).
- **Identity and runtime support:**
  - Qwen3-ASR has Qualcomm GenieX cards, and GenieX moved from R to P (narrow) (ID-02, ID-03).
  - FluidAudio supports Cohere Transcribe (ID-05).
  - Core ML conversion repos were re-keyed to upstream ids (ID-07).
  - Bark 3.0 was identified, with upstream licence CC-BY-NC-4.0 (ID-09).
  - Moonshine ids now use moonshine-ai/* (ID-10).
  - The MLX legend was made consistent and the Nemotron streaming row split; the ORT port moved to a footnote; the vLLM and Qualcomm cells were corrected (ID-16–19).
- **Numbers:**
  - The iPhone Core ML compile times are cpuAndGPU compiles, not ANE compiles (N01).
  - The Whisper phone RTFs are short-utterance figures (N02).
  - onnx-asr Canary changed from 36 to 35.7 (CUDA EP) (N04).
  - FluidAudio's inconsistent Parakeet v3 speeds are recorded as C15 (N05).
  - The GPU int8 and Jetson energy verdicts were narrowed (N06).
  - The WhisperKit latency metric, dataset and hardware were fixed (N07); 39/100 became 39/40 (N08).
  - Empty Snapdragon cells were filled (B-428…439) (N11).
  - The Kyutai serving model is marked unspecified (N12).
  - C5 now cites the authors' kernel explanation (N13).
  - The entry-tier cold-start, parameter-range, FLEURS-subset and RAM wording was corrected (N14–N17).
- **Licences and terms:**
  - VoxNexus uses a registration licence, not a non-commercial one (COM-F10).
  - The ML Kit GenAI terms are summarised (COM-F11).
  - The Moonshine Community License commercial terms are stated (COM-F04).
  - The TensorRT-LLM and LiteRT-LM licences were verified (ID-21, COM-F08, F09).
  - Argmax Pro pricing and its 30-day licence renewal were added (COM-F19).
  - Vosk's per-model licences were flagged (COM-F20).
  - ANEForge is now tied to App Review Guideline 2.5.1 (COM-F15).
  - FluidAudio's artefact licences are listed; the Sortformer weight licence stays **unresolved, conflicting sources** (COM-F07, C16).
  - The VitisAI dependencies are flagged, and their licences stay **unresolved, Not Independently Verified** (COM-F17). The QAIRT dependency is flagged too (COM-F18).
- **Versions, dates and platforms:**
  - Current versions: FluidAudio v0.18.7, sherpa-onnx v2.0.4, onnx-asr v0.13.0, parakeet-mlx 0.8.1, mlx-audio v0.6.10, Moonshine v0.1.6, Vosk v0.3.50, Cactus 4.3.1, WhisperX v3.8.6.
  - mlx-audio is now maintained by Neywa Labs, and its source tier moved from D to C.
  - insanely-fast-whisper has been inactive since 2024-05-27.
  - The arXiv v1/v2 dates and the llama.cpp tag wording were fixed.
  - The AMD whisper.cpp page was added, and DictationTranscriber is not available on tvOS.
  - tinydiarize and several ExecuTorch backends are now tagged experimental; Cactus is listed as multi-platform; Zipformer's 0.71 s chunk is recorded.
  - Finding ids: ID-11–15, ID-20, ID-22–26, N03, N09, N10, COM-F12, F13, F16.

**Data files**

- `WS08-benchmarks.csv`: benchmark ids are unchanged and no rows were deleted. 106 existing rows were corrected (re-keyed model ids, conditions, notes, and two values: B-140 36 → 35.7, and B-195 50 → 40 MB with its re-key), and 18 rows were added (B-422…439). Each changed row carries a "WS10 audit 2026-12-13" note.
- `WS08-sources.csv`: 37 existing sources were updated (notes, dates, and the mlx-audio URL/publisher/tier), and 42 sources were added (S-WS08-063…104), all accessed 2026-12-13. Some new sources back only the data-file corrections:
  - S-081 and S-082: Core ML MLComputeUnits raw values (N01).
  - S-093 and S-102: sherpa-onnx Paraformer and Moonshine v2 model pages (ID-08, ID-10).
  - S-097, S-100 and S-101: upstream model cards for the re-keyed ids (ID-07, ID-08).
