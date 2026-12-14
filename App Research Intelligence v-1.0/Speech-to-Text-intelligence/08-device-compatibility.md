# 08 — Mobile, Desktop and Server Compatibility



## Key findings

- **No device figure in this section is independent.** Every phone, laptop, Apple, GPU and server number is a vendor, maintainer or paper-author measurement (Tier C), or a Tier B simulation or small-sample run. WS08 found no Tier A (independent, reproducible) device evidence for any runtime. This programme ran no device test.
- **Phone evidence is thin, and it covers mostly small models.** The only cross-device phone table (six phones, stock sherpa-onnx, CPU) puts Whisper small at real-time factor (RTF) 0.27–0.47 on flagship and Pixel-class phones, but 2.21 and 7.66 on the two entry devices, where only 21 and 8 of 100 utterances finished. Moonshine Base, Paraformer, SenseVoice and the VoxNexus models are the models with published phone RTFs under 1 on entry hardware. Canary, Granite Speech, Voxtral and Kyutai have no phone-class measurements.
- **NPU evidence is latency only.** Qualcomm AI Hub cards give encoder latency per 30 s Whisper window and per-call Parakeet encoder latency. They give no WER or real-time factor for the quantised builds, and the Parakeet audio length per call is not stated.
- **Quantisation is safe for some models, not all.** INT8 weight-only or dynamic quantisation is near-lossless on clean English for Core ML and ONNX paths (memory down about 26–50%). It is not safe in general: PyTorch dynamic INT8 adds 1.79 pp on test-other. Naive INT4 round-to-nearest collapses the tiny models, and per-tensor Core ML INT4 collapsed SenseVoice to 31% WER. Low-bit builds also raised catastrophic-loop rates 5–7x on accented speech.
- **Speed gains from INT8 depend on runtime and hardware.** They are small or negative on some hardware, for example an H100 GPU, Qualcomm "mixed" Zipformer, and Jetson energy.
- **Battery and thermal data are absent for phones.** No phone runtime has a published battery-per-hour figure or a throttling curve. The only proxies are Jetson joules per clip, Argmax's per-forward-pass power on Apple silicon, and VoxNexus's 150–240 s decode cap "to prevent thermal shutdown on budget devices".
- **Offline is available after install, but default telemetry is on in several components.** ONNX Runtime builds from v1.29.0, vLLM, Cactus, OpenVINO tooling, Hugging Face Hub libraries and ML Kit all send data by default. A strictly offline build must disable these explicitly (§7).

## Scope and evidence base

- Built from the WS08 edge-runtime report and its WS10 audit (2026-12-13), the WS08 benchmark and source partials, the canonical catalogue (209 local-artefact records, `data/model-catalog.json`), and the local leaderboards in §04 (`drafts/generated/lb-local-*.md`). Accessed 2026-12-12 to 2026-12-14.
- Sources were **not re-opened** for this section, except where the WS08 audit already re-checked them. Items marked "not re-verified" rely on that audit.
- Device classes come from the catalogue `local.devices` field. It is free text and is inclusive: a tag means a runtime or artefact exists for that class, not that a benchmark was run there.
- Suitability per device class is in §04 §3. This section covers the runtime, budget and evidence view, and cross-references §04 rather than repeating it.

## 1. Device classes and what the evidence supports

Catalogue counts are of the 209 local-artefact records, by exact device token. One record can carry several tags. Disk medians use the numeric `disk_size_mb` field, which is not normalised across records (multi-variant records are counted once).

| Device class | Records tagged (catalogue) | Disk median MB (n) | Published device evidence (Tier) | Not supported by evidence |
|---|---|---|---|---|
| **phone-low**: ≤3 GB RAM, Cortex-A53/A55-class, Android Go (TECNO POP 7, 2 GB, 32-bit; Moto G05) | 19 | 77.7 (13) | POP 7: Moonshine Base RTF 0.607; Paraformer 0.171; VoxNexus zh-28M 0.591 (63/100); SenseVoice INT8 0.861 (47/100); Whisper small 6.39 (7.7 s clip); Whisper base.en 2.25; Whistle 1.11. Moto G05: SenseVoice 0.211, Paraformer 0.060, VoxNexus 0.193, Whisper small 2.21 (21/100). (C; B-WS08-349…382) | Whisper small and base.en and the Whistle build at these RTFs. Modern models (Canary, Granite, Voxtral, Kyutai) |
| **phone-mid**: Pixel 8 class, Snapdragon 7 Gen 4, Tensor G3, Helio/Dimensity mid-range | 27 | 148.0 (21) | Pixel 8: Whisper small RTF 0.473 (95/100 done); SenseVoice 0.026; Paraformer 0.010; VoxNexus 0.108. Snapdragon 7 Gen 4 NPU, Whisper small w8a16: encoder 96.0 ms and 10.3 ms per token per window, so RTF ≤ 0.072 as a derived bound. (C; B-WS08-155…178, B-428…439) | Measured Parakeet, Canary, Granite or Voxtral results; battery; WER of w8a16 builds |
| **phone-flagship**: A18 Pro, Snapdragon 8 Elite family, Galaxy S25 Ultra | 40 | 423.8 (34) | iPhone 16 Pro: Whisper small 0.18–0.36; Moonshine Base 0.018; SenseVoice 0.024; Paraformer 0.008; Whistle 0.037. NPU Whisper-large-v3-turbo encoder 188.7 ms per window (8 Elite Extreme Gen 6; RTF ≤ 0.055 as a derived bound). Parakeet v3 encoder 29.8–40.5 ms per call across the 8 Elite family and X Elite 74.7 ms (B-422…427). Parakeet v3 Core ML first load 3.36 s (16 Pro Max) (C; B-070…080) | Sustained one-hour thermal behaviour; per-hour battery; WER of w8a16 builds. The catalogue tag on Phonon-2 says "no phone benchmark on the card" |
| **laptop-cpu**: CPU-only desktops and laptops | 104 | 912 (81) | i7-12700K, 8 threads, 13 min: whisper.cpp fp32 6.2x; faster-whisper int8 7.6x; batched int8 15.3x (B-019…032). Ryzen 7 9800X3D: Parakeet v2/v3 ONNX RTFx 36 (B-134). Canary-1b-v2 RTFx 8 (fp32) (C) | Low-power U-series laptops and 8 GB RAM machines. None measured in the sources found |
| **apple-silicon**: M-series Macs | 59 | 1,007 (50) | M4 Pro: Parakeet v3 RTFx 155.6 (LibriSpeech clean). M5 Pro, 1 h Earnings-22 concatenation: Parakeet v3 RTFx 335; Parakeet Ultra 457; Phonon-2 480 (B-043…069, B-407). WhisperKit turbo encoder 612 ms per 30 s window (M3 Max ANE). Parakeet Realtime EOU on M2 (320 ms chunk) RTFx 19.25 (C) | Cross-runtime comparisons on the same audio; most figures are vendor-run |
| **gpu-workstation**: consumer and data-centre GPUs | 133 | 2,508 (105) | RTX 3070 Ti 8 GB: faster-whisper large-v2 batch 8, 16–17 s for 13 min (45.9–48.8x), VRAM 4.5–6.1 GB; whisper.cpp fp16 12.0x. RTX 5070 Ti: Parakeet v3 TensorRT fp16 RTFx 320; T4 CUDA 57. A100 80 GB: insanely-fast-whisper large-v3 fp16 batch 24 98 s (92x) (C; B-001…014, B-136…140, B-187…193). Jetson Orin Nano (7–15 W) WhisperX: tiny 64.3 s, small 151.7 s, **medium 343.7 s on a 328 s clip (slower than real time)** (B; B-330…337) | INT8 accuracy on these GPUs (no WER reported); newer GPU generations have few rows |
| **server**: multi-core CPU and GPU server | 121 | 2,474 (109) | EPYC 7V12 (32 cores, CPU): Nemotron streaming ONNX FP32 RTFx 6.73; Parakeet v3 chunked 1.38; Canary-1b-v2 2.93; Qwen3-ASR-1.7B **0.49, slower than real time** (B-250, B-271…278). vLLM, NeMo and TensorRT-LLM serving (C). Kyutai: 400 real-time streams on one H100 (model not specified in the source; see §8 caveat) (B-185) | Concurrency numbers for most models; the Kyutai model |

Derived bounds above are arithmetic on the cards' latency figures (encoder + 200 tokens × per-token time, as the cards assume), not measured real-time factors. They exclude pre- and post-processing, model load and thermal effects.

## 2. Runtime landscape

### 2.1 What each runtime covers

| Runtime (licence) | Device classes with published evidence | Quantised formats documented | Offline after install | Limits recorded in the evidence |
|---|---|---|---|---|
| **whisper.cpp / ggml** (MIT) | laptop-cpu, apple-silicon, gpu-workstation, server (phone rows in the evidence use other runtimes) | F32, F16; block integer quants (q8, q5, q4 families) | Yes, with pre-bundled ggml files | Tiny and base quantisation evidence is from 10 files on 2 vCPUs, not decision-grade (C6) |
| **faster-whisper / CTranslate2** (MIT) | laptop-cpu, gpu-workstation, server, Jetson (WhisperX) | FP16, BF16, INT16, INT8, AWQ INT4 | Yes, with local model directories | Hugging Face Hub downloads and telemetry by default (§7) |
| **WhisperKit / Argmax OSS** (MIT; Pro is commercial) | apple-silicon, phone-flagship (iOS) | FP16; OD-MBP palettisation (6-bit mixed) | Yes, if models are bundled (documented path not verified) | Pro SDK: USD 1.00–1.33 per active device per month, 1,000-licence minimum, online licence renewal every 30 days |
| **FluidAudio** (Apache-2.0 code; weights carry their own licences) | apple-silicon, phone-flagship (iOS, ANE) | FP16, int8, palettisation; per-SoC behaviour differs | Yes: `ModelHub.offlineMode = true` | Parakeet int8 encoder fails to load on A16 (iPhone 14 Pro); int4 per-tensor collapses SenseVoice |
| **Core ML / Apple Neural Engine** (OS) | apple-silicon, phone-flagship | FP16, palettised, int8 | Yes | First load compiles the model; large encoders must be sharded (Nemotron encoder load about 130 s). The ANE is not automatically faster on iPhone (B-100, B-101) |
| **MLX** (mlx-whisper: MIT; parakeet-mlx: Apache-2.0; mlx-audio: MIT) | apple-silicon | bf16, fp16, 3/4/6/8-bit (mlx-audio) | Yes, with local paths | Third-party MLX builds are maintainer claims (Tier C) |
| **sherpa-onnx + ONNX Runtime** (Apache-2.0) | phone-low, phone-mid, phone-flagship (Android and embedded), laptop-cpu | FP32, FP16, int8 (incl. ConvInteger/MatMulInteger), 4-bit MatMulNBits | Yes; integrator-managed download | Pins ORT 1.28.2, which predates ORT's 1DS telemetry; re-check on upgrade |
| **onnx-asr** (MIT) | laptop-cpu, gpu-workstation (TensorRT, CUDA EP), Cortex-A53 | int8, fp16, fp32 | Yes | ORT telemetry is on by default for official wheels ≥1.29.0 |
| **ONNX Runtime execution providers** (MIT) | Mixed: CPU, CUDA, TensorRT, DirectML, QNN, OpenVINO, CoreML | Model-dependent | Yes | ROCm EP deprecated; DirectML in sustained engineering (new work moved to WinML); CoreML, VitisAI, RKNPU and CANN EPs in preview |
| **Qualcomm AI Hub / QAIRT** (per-card licence; QAIRT terms not verified) | phone-flagship (Snapdragon NPU), phone-mid (7 Gen 4) | float, w8a16, "mixed", mixed_with_float | Yes after asset download | Accuracy of quantised builds not reported; deployment needs the QAIRT runtime (terms unverified, COM-F18) |
| **OpenVINO GenAI** (Apache-2.0) | laptop-cpu, NPU (Intel); static shapes | INT8 static (optimum-cli) | Yes | Conversion tooling sends anonymous telemetry by default |
| **ExecuTorch** (BSD) | phone-flagship (XNNPACK, Vulkan), Android/iOS | 4w, 8w, 8da4w, 8da8w, fpa4w, nvfp4 | Yes (`.pte` bundled) | No device numbers published for the Voxtral Realtime or Parakeet examples |
| **LiteRT / LiteRT-LM** (Apache-2.0) | Android (GPU, CPU) | per model | Yes | Classic LiteRT ASR is unverified (WS08 §5); LiteRT-LM is a text-LLM runtime |
| **llama.cpp / GGUF** (MIT) | laptop-cpu, server; audio-LLM ASR (Qwen3-ASR q8_0) | Block quants (q8_0 and others) | Yes | Qwen3-ASR-1.7B ran slower than real time on a 32-core EPYC CPU (runtime not stated in that row); GenieX route on Snapdragon reports tokens/s only |
| **NVIDIA NeMo, TensorRT-LLM, vLLM** (Apache-2.0; TensorRT-LLM prebuilt kernels under NVIDIA licence) | gpu-workstation, server | FP16, FP8, NVFP4 (server GPUs) | Yes (server) | vLLM sends anonymous usage stats by default; default 600 s / 25 MB request limits must be raised for meetings |
| **Transformers.js / ONNX Runtime Web** (Apache-2.0) | browser (WASM, WebGPU) | q8, q4, fp16 | Only if self-hosted | Models and WASM load from a CDN by default. No browser throughput or memory found |
| **Android NNAPI** (OS) | Android | — | — | **Deprecated in Android 15.** Do not target |
| **Android SpeechRecognizer / ML Kit GenAI Speech** (OS or Google) | phone-mid, phone-flagship (Android) | Not documented | After language-pack or model download | On-device factory methods are shown as deprecated for a future API level. ML Kit GenAI is beta, 18+ only, with a disclosure duty (§7) |
| **Apple SpeechAnalyzer / DictationTranscriber** (OS) | apple-silicon, phone-flagship (iOS) | Not documented | After assets install from Apple servers | System-updated models; revision not pinned |
| **Cactus** (Apache-2.0 incl. binaries) | phone-low, phone-mid, phone-flagship (Whistle 16.9 MB) | 2.125 bpw (Whistle) | Not verified; engine downloaded on first use | Anonymous Python usage counts on by default |
| **Vosk / Kaldi** (Apache-2.0 code) | phone-low, phone-mid, laptop-cpu, server | Single build | Yes | Per-model licences vary (some AGPL, GPL, CC-BY-NC-SA) |
| **AMD Ryzen AI / VitisAI whisper.cpp path** | Windows NPU | Not documented | Not verified | Depends on the FlexML runtime and AMD `.rai` caches; their licences are **Not Independently Verified** (COM-F17). Linux support conflicts between AMD's docs and the upstream README (C18) |
| **ANEForge** (private Apple APIs; Tier D) | apple-silicon (research) | — | — | Not shippable through the App Store (Guideline 2.5.1). Direct-distributed builds can break when private symbols change |

### 2.2 Accelerator and execution-provider status

| Item | Status at access date | Implication |
|---|---|---|
| Android NNAPI | Deprecated in Android 15 | Use vendor delegates (QNN, MediaTek, Exynos via ExecuTorch, LiteRT GPU) or CPU |
| ORT DirectML EP | Sustained engineering only; new work on WinML | Windows GPU path should plan for WinML |
| ORT ROCm EP | Deprecated | AMD GPUs: MIGraphX EP, or CTranslate2 or whisper.cpp ROCm builds |
| ORT CoreML, VitisAI, RKNPU, CANN EPs | Preview | Expect operator-coverage gaps |
| OpenVINO NPU | Needs static shapes | Fixed 30 s windows suit Whisper; streaming models are harder |
| Apple ANE via Core ML | Supported; first load compiles the model | Pre-warm on install or first launch. Parakeet v3 iPhone first-load compile: 3.36 s (16 Pro Max), 4.40 s (iPhone 13) with `cpuAndGPU` compute units. ANE compile time is not reported (B-070…080) |

The following diagram shows which device classes each runtime family has published evidence for. An absent link means no evidence was found, not that the combination is impossible.

```mermaid
flowchart LR
  PL[phone-low]
  PM[phone-mid]
  PF[phone-flagship]
  LC[laptop-cpu]
  AS[apple-silicon]
  GW[gpu-workstation]
  SV[server]
  BR[browser]
  SO[sherpa-onnx / ONNX Runtime] --> PL
  SO --> PM
  SO --> PF
  SO --> LC
  CM[Core ML / FluidAudio / WhisperKit] --> PF
  CM --> AS
  QN[Qualcomm QNN / AI Hub] --> PF
  QN --> PM
  CT[CTranslate2 / faster-whisper] --> LC
  CT --> GW
  WC[whisper.cpp] --> LC
  WC --> AS
  ML[MLX] --> AS
  TR[TensorRT / NeMo / vLLM] --> GW
  TR --> SV
  LL[llama.cpp GGUF] --> LC
  LL --> SV
  TJ[Transformers.js] --> BR
```

## 3. Model × runtime support

- **Whisper** has the widest runtime coverage, including NPU paths (Core ML/ANE, QNN, OpenVINO NPU, VitisAI). This is a portability advantage independent of accuracy. Phone evidence for Whisper is largest, and the same models show the phone-speed gap in §1.
- **Parakeet TDT v2/v3** has official paths on Apple (FluidAudio Core ML), Android and embedded (sherpa-onnx int8; ExecuTorch XNNPACK and Vulkan), browser (Transformers.js) and desktop (onnx-asr). It has an official Qualcomm NPU card for v3 (float and mixed_with_float; S-WS08-064). It has **no whisper.cpp or CTranslate2 path**.
- **Moonshine** has phone evidence (sherpa-onnx, Moonshine Voice, MLX, Transformers.js). Its Base-EN v2 phone numbers come from a sherpa-onnx export whose lineage to the 2024 checkpoint is **unverified** (WS10 ID-10).
- **Canary, Granite Speech and Voxtral** are mostly served by GPU runtimes (vLLM, NeMo) or Apple-only MLX. Phone-class evidence is absent. Voxtral Realtime has an ExecuTorch example with no device numbers.
- **Qwen3-ASR** runs on Snapdragon through GenieX with q8_0 (tokens per second only, no WER or RTF). Its Qualcomm cards list prohibited uses, handed to WS09.
- **Cohere Transcribe** has a Core ML path in FluidAudio (iOS 18+) with no published phone real-time factor. Cohere Transcribe 2.0 Nano runs at about 70 ms per 35 s window on the ANE (device not stated).
- **Streaming-native edge options** with official runtime support are Nemotron streaming (FluidAudio, NeMo), Parakeet EOU 120M (FluidAudio), Voxtral Realtime (ExecuTorch, vLLM), Zipformer (sherpa-onnx, Qualcomm), Moonshine (Moonshine Voice, sherpa-onnx) and Kyutai (own runtime). Whisper streaming on long recordings is a re-decoding approximation.

The model-level compatibility table (209 records, device classes, runtimes, quantisations, offline status and network dependencies) is generated from the catalogue in §9.

## 4. Quantisation and its published accuracy cost

### 4.1 Formats by runtime

| Runtime | Formats documented | Weight-only or weight + activation | Source |
|---|---|---|---|
| whisper.cpp / llama.cpp (GGML/GGUF) | F32, F16; integer block quants (q4, q5, q8 families) | Weight-only block quantisation; activations stay float | S-WS02-010, S-WS08-015 |
| CTranslate2 / faster-whisper / WhisperX | FP16, BF16, INT16, INT8, AWQ INT4 | Activation handling per type not re-read | S-WS08-004 |
| Core ML (WhisperKit, FluidAudio) | FP16; palettisation (6-bit; OD-MBP mixed-bit; int4 per-tensor); int8 | Weight compression only, as documented | S-WS08-058, S-WS08-070 |
| MLX | bf16, fp16; 3/4/6/8-bit (mlx-audio) | Weight quantisation; activations not documented | S-WS08-017, S-WS08-060 |
| ONNX Runtime (sherpa-onnx, onnx-asr, Transformers.js) | fp32, fp16; int8 (ConvInteger/MatMulInteger); 4-bit MatMulNBits (k-quant, RTN); q8, q4, fp16 | Both. The W8A8 integer variant lost accuracy in the Microsoft port | S-WS08-053 |
| ExecuTorch (torchao) | 4w, 8w, 8da4w, 8da8w, fpa4w, nvfp4 | Both | S-WS08-039 |
| Qualcomm QNN | float; w8a16; "mixed"; mixed_with_float (Parakeet v3) | Weights 8-bit, activations 16-bit (w8a16) | S-WS08-025, S-WS08-062, S-WS08-064 |
| OpenVINO | INT8 static (optimum-cli) | Weight and activation (static) | S-WS08-042 |
| vLLM | FP8, NVFP4 checkpoints | Server GPU formats | S-WS08-059 |

### 4.2 Measured effect on size, memory, accuracy and speed

Δ is quantised minus baseline. WER is in percentage points (pp). RTFx is batch throughput, not live latency. Every row cites its benchmark IDs. Tier B rows are simulated or academic runs, and Tier C rows are vendor or maintainer runs.

| # | Model | Runtime / method | Change | Size | Memory | Accuracy Δ | Speed Δ | Tier | IDs |
|---|---|---|---|---|---|---|---|---|---|
| Q1 | Whisper large-v2 | faster-whisper, GPU | fp16 → int8 | n.r. | VRAM 4525 → 2926 MB (−35%) | not reported | 63 → 59 s, 13 min audio | C | B-007, 008, 011, 012 |
| Q3 | Whisper small | faster-whisper, CPU | fp32 → int8 | n.r. | RAM 2257 → 1477 MB (−35%) | not reported | 157 → 102 s (RTFx 5.0 → 7.6) | C | B-025, 026, 029, 030 |
| Q4 | Whisper base | whisper.cpp | F16 → q8 / q5 / q4 | 141.1 → 78.0 / 52.8 / 44.3 MB | n.r. | WER 1.99 → 1.99 / 1.99 / 1.59 (10 files only) | mixed (not decision-grade) | B | B-196…207 |
| Q5 | Whisper small | PyTorch dynamic int8, CPU | fp32 → int8 | n.r. | n.r. | test-clean +0.24; **test-other +1.79** | RTF 0.121 → 0.077 | B | B-208…213 |
| Q6 | Whisper small | Optimum-Quanto static int8/fp8, CPU | fp32 → static W+A | — | — | +2.47 / +4.04 (clean / other) | slower (RTF 0.169) | B | B-217…219 |
| Q7 | Whisper small | HQQ int4, CPU | fp32 → int4 | — | — | +0.04 / +2.21 | slower | B | B-214…216 |
| Q8 | Whisper small | Quanto dynamic int8, GPU | fp32 → int8 | — | — | −1.23 on test-other (better) | slower (RTF 0.006 → 0.008) | B | B-220…225 |
| Q9 | Whisper small | bitsandbytes nf4; HQQ int3, GPU | fp32 → 4-bit / 3-bit | ~70% smaller (paper) | — | absolute: nf4 3.54 / 13.49; int3 4.11 / 12.93 (baseline as in the paper) | RTF 0.008 / 0.019 | B | B-226…231 |
| Q10 | Whisper base / tiny | Quanto int8; bnb nf4, GPU | fp32 → int8 / nf4 | — | — | base test-other 12.87 → 14.72 (int8), 18.09 (nf4); tiny 23.69 → 24.64 / 32.19 | — | B | B-232…243 |
| Q11 | Whisper tiny/base/small; Moonshine tiny/base | Simulated PTQ, w8-a8 RTN | float → w8a8 | — | — | Avg over 7 Open ASR sets: tiny 12.80 → 13.39; base 10.32 → 10.51; small 8.59 → 8.56; Moonshine tiny 12.72 → 13.05; Moonshine base 9.99 → 10.09 | **no device timing** | B | B-287…311 |
| Q12 | Same | Simulated PTQ, w4a16 RTN vs GPTQ | float → w4a16 | — | — | Whisper tiny 17.78 (RTN) / 16.46 (GPTQ); **Moonshine tiny 23.23 / 13.61**; Moonshine base 12.94 / 10.28; Whisper small 8.86 / 8.77 | — | B | B-289…310 |
| Q13 | Nemotron Speech Streaming en 0.6B | ONNX Runtime port, MatMulNBits (Microsoft) | ONNX FP32 → int8 / int4-mixed / int4 k-quant / int4 RTN | 2.47 GB → 1.28 / 0.73 / 0.67 / 0.66 GB | n.r. | Avg WER 8.03 → 8.01 / 8.12 / 8.20 / 8.46; AMI 16.40 → 16.37 / 16.72 / 17.05 / 18.94 | RTFx 6.73 → 7.2–7.3 | C | B-247…270 |
| Q14 | Same | + ConvInteger/MatMulInteger (activation quant) | int4 k-quant → +W8A8 | 0.67 GB | — | Avg 10.14 (+2.1); AMI 20.55 | RTFx 8.0 | C | B-263…266 |
| Q15 | Whisper-large-v3-turbo | WhisperKit Core ML, OD-MBP | FP16 → OD-MBP | **1.6 → 0.6 GB (−62%)** | n.r. | LibriSpeech clean 1.93 → 1.96; Earnings-22 11.55 → 12.35; CV17-en 12.13 → 13.03 | n.r. | C | B-391…398 |
| Q16 | SenseVoiceSmall | FluidAudio Core ML | fp16 → int8 | 447 → 225 MB | peak 0.54 → 0.32 GB | LS clean 3.22 → 3.25; AISHELL-1 CER 3.09 → 3.09 | n.r. | C | B-106…113 |
| Q17 | SenseVoiceSmall | FluidAudio, int4 per-tensor | fp16 → int4 | — | — | **WER 31% (collapse)** | — | C | B-114 |
| Q18 | Paraformer-large zh | FluidAudio Core ML | fp16 → int8 | 411 → 207 MB | 0.38 → 0.24 GB | CER 2.12 → 2.12 | RTFx 85 → 84 | C | B-116…123 |
| Q19 | Nemotron streaming en 0.6B | FluidAudio Core ML encoder | int8 → 6-bit palettisation | 564 → 422 MB | — | WER 2.24% (vendor says it beats int8 on every axis) | +9% RTFx (vendor) | C | B-097…099 |
| Q21 | Whisper small | Qualcomm QNN | float → w8a16 | n.r. | n.r. | **WER not reported** | Encoder per 30 s window: 8 Elite 65.9 → 34.4 ms; 8 Gen 3 86.1 → 43.9; 8 Gen 1 171.3 → 81.0; X Elite 117.6 → 60.9 | C | B-155…178 |
| Q22 | Zipformer streaming (zh-en) | Qualcomm QNN | float → "mixed" | encoder 242 MB float | — | not reported | **slower**: 8 Elite 7.32 → 9.51 ms; 8 Gen 3 8.49 → 13.49; X Elite 12.67 → 17.24 | C | B-413…420 |
| Q23 | Whisper tiny / base / small / medium | WhisperX (CTranslate2), Jetson Orin Nano | fp32 → fp16 → int8 | — | — | — | Energy per 328 s clip: tiny 126 → 67 → 96 J; base 336 → 155 → 169 J; small 1003 → 515 → 530 J; medium fp32 OOM, fp16 1471 J, int8 1420 J | B | B-319…329 |
| Q24 | Whisper tiny / base | INT4 HQQ, fairness study | FP16 → INT4 | — | — | **Catastrophic-loop rate 5–7x higher** on AfriSpeech accents (Kanuri 4.55 → 30.30%; Hausa 1.53 → 9.18%; Yoruba 1.23 → 6.33%). Whisper base CV25 Canadian accent 9.6 → 12.3% | — | B | B-312…318 |

n.r. = not reported in the source. The Parakeet ANE-and-int8 failure on A16 (Q20, B-081…084) is an operator-support limit, not an accuracy figure.

### 4.3 What the quantisation evidence supports

1. **INT8 weight-only or dynamic quantisation is near-lossless on clean English and cuts memory by roughly 26–50%.** The accuracy evidence comes from Core ML (Q16, Q18), ONNX weight-only (Q13) and simulated w8a8 (Q11). CTranslate2 (Q1, Q3) shows memory and speed only. It is **not** universally lossless on harder audio: PyTorch dynamic INT8 adds +1.79 pp on test-other (Q5).
2. **Speed gains from INT8 depend on runtime and hardware, and are often small or negative.** Gains: about 7% on GPU (Q1), 54% on CPU (Q3), about 1.9x on the Qualcomm NPU encoder (Q21). Losses: H100 (Q8), Qualcomm Zipformer "mixed" (Q22), and Jetson energy (Q23).
3. **On one Jetson Orin Nano clip, fp16 used the least energy for tiny, base and small**, and int8 was lowest for medium (1,420 J vs 1,471 J). This is one device and one 328 s clip. Do not generalise it.
4. **4-bit depends on model size and quantiser.** Whisper small tolerates round-to-nearest 4-bit (+0.27 pp, Q12). Tiny models (Whisper tiny, Moonshine tiny) degrade badly with naive RTN and need GPTQ or similar calibration (Q12). Core ML int4 per-tensor palettisation can collapse a model (Q17). Mixed-bit or 6-bit palettisation is the safer Apple path (Q15, Q19).
5. **Static or activation quantisation hurts Whisper-family accuracy more than weight-only quantisation** (Q6, Q14).
6. **Low-bit quantisation can amplify failure modes such as repetition loops on accented speech** (Q24). Averaged LibriSpeech WER hides this. Evaluate on meeting audio and accents before shipping any INT4 build.
7. **Porting can cost more than quantising.** The Microsoft ONNX port of Nemotron raises AMI WER from 11.8% (PyTorch, B-245) to 16.4% (ONNX FP32, B-248) before any quantisation. The authors attribute the gap to kernel differences, not to the graph. Porting loss (+4.6 pp on AMI) exceeds int4 k-quant loss (+0.65 pp on AMI, Q13).

**Cross-runtime caveat.** The same distil-large-v3 model scores 13.5% WER under faster-whisper and 14.8% under Transformers (B-016, B-018). Quantisation effects are therefore library-specific. Verify on the shipping runtime.

## 5. Memory and disk budgets per device class

Published figures are shown first. The planning budget column is inference from those figures, not a tested limit.

| Device class | Disk, published examples | RAM or VRAM, published examples | Planning budget (inference) | Notes |
|---|---|---|---|---|
| phone-low (≤3 GB) | Whistle 16.9 MB; VoxNexus zh-28M 30.9 MB; VoxNexus en-24M 25.7 MB; SenseVoice INT8 240 MB (report) / 225 MB (Core ML) | VoxNexus 85.8 MiB PSS; SenseVoice 329–450 MiB PSS (VoxNexus paper); Paraformer 0.24 GB peak (Core ML INT8) | Models under about 250 MB with peak under about 0.5 GB. Whisper small (852 MB RAM in the maintainer table) is outside this budget | Entry devices have 2 GB total RAM. The POP 7 cold start is 23.2 s for VoxNexus (see §6) |
| phone-mid | Paraformer Core ML INT8 207 MB; SenseVoice Core ML INT8 225 MB; Whisper tiny 75 MiB; Whisper base 142 MiB | Whisper small 852 MB RAM (maintainer table, hardware unstated) | Models up to about 250 MB comfortably. Whisper small on CPU needs the NPU or accepts RTF near 0.5 | Whisper small w8a16 encoder 96.0 ms per 30 s window on Snapdragon 7 Gen 4 (Qualcomm card; Tier C) |
| phone-flagship | Published Core ML builds: Whisper-large-v3-turbo OD-MBP 0.6 GB (FP16 1.6 GB, Mac-measured); SenseVoice INT8 225 MB; Paraformer INT8 207 MB | Nemotron 24-layer encoder, ANE-sharded: about 1.4 GB to load, about 130 s; RTFx 33 on iPhone (vs 66 on CPU) | Models of 0.2–0.6 GB on disk are shipped as Core ML builds. Larger encoders need sharding, and load time must be measured on the device | Parakeet v3 iPhone first load: 3.36 s (16 Pro Max) |
| laptop-cpu | Whisper small artefact 466 MiB (whisper.cpp maintainer table) | Whisper small CPU RAM 1.05–4.23 GB across runtimes (i7-12700K); openai/whisper 2.3 GB | 8 GB RAM machines: small models plus headroom. Not measured on U-series | whisper.cpp fp32 small 1.05 GB vs faster-whisper 1.48–4.23 GB by precision and batching (not like-for-like) |
| apple-silicon | WhisperKit turbo 0.6 GB (OD-MBP); Parakeet realtime EOU 120M Core ML about 225 MB per chunk-size build | Paraformer-large zh Core ML: 0.38 GB peak (fp16) and 0.24 GB (int8) | 16 GB Macs: all published models fit. Model load time is the constraint | First-load compile on each SoC generation |
| gpu-workstation (8 GB VRAM class) | faster-whisper large-v2 weights (size per catalogue record) | VRAM 2.9 GB (int8, batch 1); 4.5–6.1 GB (large-v2, batch 8, fp16 and int8) | Large-v2 fits 8 GB at batch 1; batch 8 needs 4.5–6.1 GB | int8 saved 26–35% VRAM with no WER reported |
| server | Nemotron 3.5 30B-A4B FP8 and NVFP4 (vLLM); Cohere Transcribe 03-2026 safetensors 4.13 GB | A100 80 GB for large-v3 fp16 batch 24 (92x); H100 400 Kyutai streams (model not stated); RTX PRO 6000 Blackwell 96 GB for AssemblyAI self-host (up to 50 streams) | Plan from the GPU card's stated concurrency and VRAM, not from throughput alone | vLLM default limits (600 s, 25 MB, 256 MiB decoded) must be raised |
| Jetson Orin Nano (edge GPU) | WhisperX weights (catalogue) | RAM 4.0–5.3 GB at fp16 (tiny to medium); medium RTF 1.05 (slower than real time) | Not a phone class. Usable for batch only | 7–15 W power envelope |

Note on sizes: the catalogue `disk_size_mb` is not normalised. Some records give a single artefact, others a whole variant set. Medians above describe the field, not one file.

## 6. Energy, thermal and cold-start evidence

### 6.1 Energy and power

| Evidence | Device | Value | Tier | ID |
|---|---|---|---|---|
| Whisper tiny / base / small / medium energy per 328 s clip (fp32 / fp16 / int8) | Jetson Orin Nano (GPU) | tiny 126 / 67 / 96 J; base 336 / 155 / 169 J; small 1003 / 515 / 530 J; medium fp32 OOM, fp16 1471 J, int8 1420 J | B | B-319…329 |
| Argmax stateful KV-cache decoder, per forward pass | Apple M3 ANE | 1.5 W → 0.3 W (the paper says −75%; the arithmetic gives −80%); latency 8.4 → 4.6 ms | C | B-411 |
| Qualcomm w8a16 and "mixed" builds | Snapdragon NPUs | Latency halved for w8a16 (Q21). Energy not reported | C | B-155…178 |
| Phone battery per hour of transcription | Any phone runtime | **Not found** | — | — |
| Sustained throttling curves | Any phone | **Not found.** The only thermal evidence is the VoxNexus decode cap of 150–240 s "to prevent thermal shutdown on budget devices" | C | S-WS08-057 |

### 6.2 Cold start and first load

| Measurement | Device | Value | Tier | ID |
|---|---|---|---|---|
| VoxNexus zh-28M, stock sherpa-onnx INT8, fresh process, warm page cache | TECNO POP 7 (2 GB, 32-bit) | **23.2 s** init (graph optimisation plus weight prepacking) | C | B-390 |
| Same model, 8-bit MNN build | TECNO POP 7 | 720.6 ms init | C | B-389 |
| SenseVoiceSmall INT8 init across six phones | Six phones (POP 7 is the slowest) | 353.6 ms to 12.8 s (POP 7 at 12.8 s; other per-device values not given) | C | B-350…355 |
| Parakeet v3 Core ML first load, `cpuAndGPU` compute units | iPhone 16 Pro Max / iPhone 13 | 3.36 s / 4.40 s; 162 ms warm. ANE compile time not reported | C | B-070…080 |
| Nemotron 24-layer ANE-sharded encoder | iPhone (ANE) | About 130 s load (about 1.4 GB) | C | B-100, B-101 |

## 7. Offline guarantees and default telemetry

"Offline after install" means the documented path. Network traffic was **not inspected** for any runtime. "None found" means only that the docs read say nothing.

| Component | Offline after install? | Network at first run | Default telemetry or background traffic | Documented way to disable or go offline |
|---|---|---|---|---|
| whisper.cpp | Yes, with bundled ggml files | Script download | None found | Pre-bundle model files |
| faster-whisper / CTranslate2 | Yes, with local model directories | Hugging Face Hub auto-download | Hugging Face Hub library telemetry and hf_xet transfer reports | `HF_HUB_OFFLINE=1`; `HF_HUB_DISABLE_TELEMETRY=1` |
| WhisperX (ASR) | Yes for ASR | Hugging Face download | Hugging Face Hub as above. **Diarization needs an HF token and the gated pyannote agreement** at download time | As above; diarization is not offline until the gated files are cached |
| Argmax OSS (WhisperKit) | Yes, if models are bundled (path not verified) | Hugging Face, first run | None found in OSS. Pro SDK checks the licence online every 30 days (Enterprise can be fully offline) | Bundle models; Enterprise licence for offline |
| FluidAudio | Yes | Hugging Face, default | None found | `ModelHub.offlineMode = true` |
| sherpa-onnx | Yes | Integrator-managed | None documented. Pinned ORT 1.28.2 predates 1DS telemetry. Re-check on upgrade (WS10 COM-F01) | Confirm the ORT build when upgrading |
| onnx-asr and ONNX Runtime ≥1.29.0 | Yes | HF or local | **ORT telemetry on by default** with official wheels: 1DS over HTTPS (Linux, macOS, Android, iOS with platform device IDs) and ETW on Windows; non-app Windows builds since v1.31.0 | `ORT_DISABLE_TELEMETRY=1` before initialisation, or build with `--no_telemetry`; also `HF_HUB_DISABLE_TELEMETRY=1`, `HF_HUB_OFFLINE=1` |
| Transformers.js | Only if self-hosted | Models and WASM from a CDN by default | Browser path: no ORT telemetry. On Node, `onnxruntime-node` 1.30.0 sends ORT telemetry | Self-host model and WASM files |
| ExecuTorch | Yes (`.pte` bundled) | Export time only | None found | Not applicable |
| OpenVINO GenAI | Yes | Export time | Conversion and optimisation tooling sends anonymous telemetry; not documented for runtime inference | `opt_in_out --opt_out` |
| llama.cpp | Yes | HF GGUF | None found | Not applicable |
| vLLM / NeMo | Yes (server) | HF; gated checkpoints need a token | **vLLM sends anonymous usage stats to stats.vllm.ai by default** | `VLLM_NO_USAGE_STATS=1` or `DO_NOT_TRACK=1` |
| Cactus | Not verified (engine downloaded on first use) | Engine and weights on first use | Anonymous Python usage counts on by default | `CACTUS_TELEMETRY=0` |
| Apple SpeechAnalyzer | Yes, after assets install | Apple servers through AssetInventory | Device-support check; locale reservation | Not documented |
| ML Kit GenAI Speech Recognition | Inference on device after download | Model download; may fetch updates | **SDK sends performance and usage metrics to Google** (S-WS08-085) | Disclose to users. Terms: 18+ only, beta, no clinical use (S-WS02-098) |
| Android SpeechRecognizer (on-device) | Yes, after language-pack download | Language pack | The default (non-on-device) recognizer is documented as likely to stream audio to remote servers | Use the on-device factory where available; it is shown as deprecated for a future API level |
| Qualcomm AI Hub assets | Yes, after download | Public asset download; no account for runtime use | Windows QNN EP plugin "may collect usage data": **Not Independently Verified** | AI Hub account needed only for compile and profile. QAIRT terms unverified (COM-F18) |
| Moonshine Voice | Yes | Model download | None found | Restricted legacy non-English models need registration (§8) |
| Vosk | Yes | Model download | None found | Check each model's licence before bundling |

Telemetry items on the WS10 list still open at the device layer: pyannote 4.x default telemetry (not assessed by WS08; not re-verified in this section), and the QAIRT runtime terms (COM-F18).

## 8. Which models are realistic per class (cross-reference to the local boards)

The table names models whose published evidence reaches each device class. It does not repeat scores. Ranks are read from the generated local boards in §04 (`drafts/generated/lb-local-*.md`), which take their values from `data/scoring/results.json`. A rank shows where a model sits on a board. It is not a recommendation.

| Device class | Models with published evidence on this class | Where they rank (board, rank) | Not realistic on current evidence |
|---|---|---|---|
| phone-low | Moonshine Base (RTF 0.607 on POP 7; Moonshine Base-EN v2 lineage unverified); Paraformer-zh 71M (0.171); VoxNexus zh-28M and en-24M (0.591 and 0.193 on G05); SenseVoice-Small INT8 (0.861 on POP 7; borderline) | Mobile: Moonshine Base #1, Moonshine Tiny #3. Desktop: Moonshine Base #2, Moonshine Tiny #3 | Whisper small and base.en (RTF 2.2–7.7 on entry phones); Whistle (1.11 on POP 7); any model above about 250 MB |
| phone-mid | SenseVoice-Small (0.026 on Pixel 8); Paraformer (0.010); Moonshine family; Whisper small on CPU (RTF 0.47 on Pixel 8, 95 of 100 done, so marginal); Whisper small w8a16 on Snapdragon 7 Gen 4 NPU (encoder 96 ms per window) | Mobile: Whisper small #4; Parakeet TDT v3 #9. Desktop: Whisper small #4 | Measured Parakeet, Canary, Granite and Voxtral results on this class |
| phone-flagship | Whisper small (CPU 0.18–0.36; NPU encoder 14.7 ms per window on 8 Elite Extreme Gen 6); Whisper-large-v3-turbo on NPU (encoder 188.7 ms per window; derived RTF bound 0.055); Parakeet TDT v3 (NPU encoder 30–40 ms per call; Core ML on iPhone); Moonshine streaming; Nemotron streaming (iOS CPU 66 RTFx); Phonon-2 (Core ML and Android libraries; no phone benchmark on the card); Cohere Transcribe 2.0 Nano (ANE, device not stated); Qwen3-ASR via GenieX (tokens per second only) | Mobile: Moonshine Base #1, Phonon-2 #2, Whisper large-v3-turbo #12. Desktop: Phonon-2 #1 | Sustained one-hour thermal behaviour; per-hour battery; WER of w8a16 builds |
| laptop-cpu | Whisper small and medium (faster-whisper int8 and whisper.cpp; desktop-class CPUs measured); Parakeet v3 and v2 ONNX (about 36x on a Ryzen 9800X3D); Canary-1b-v2 (RTFx 8, fp32) | Desktop: Parakeet TDT v3 #9; Whisper medium #7; Whisper small #4 | Low-power U-series laptops and 8 GB machines (not measured). Qwen3-ASR-1.7B on CPU (slower than real time on a 32-core server CPU) |
| apple-silicon | Parakeet v3 and Ultra on ANE (110–480 RTFx, vendor); Phonon-2 Core ML (480 RTFx, 1 h); WhisperKit turbo (0.6 GB with OD-MBP); Cohere Transcribe 2.0 Nano; MLX models (maintainer claims) | Server: Parakeet TDT v3 #5. Mobile and desktop rankings include the same models above | Cross-runtime comparisons on identical audio (none found). Most figures are vendor-run |
| gpu-workstation | faster-whisper batched large-v2 and large-v3 (45.9–48.8x on RTX 3070 Ti, 8 GB); Parakeet v3 TensorRT (RTFx 320 on RTX 5070 Ti); Canary-1b-v2 (35.7 on RTX 5070 Ti CUDA EP); insanely-fast-whisper large-v3 fp16 batch 24 (92x on A100 80 GB); Jetson Orin Nano WhisperX up to medium (edge, batch only) | Server: Whisper medium #1; Parakeet TDT v3 #5; Canary-1b-v2 #6 | int8 accuracy on these GPUs; medium-size models on Jetson run slower than real time |
| server | vLLM (Whisper, Canary-1b-v2, Granite, Qwen3-ASR, Voxtral, Nemotron 3.5 FP8/NVFP4); NeMo; TensorRT-LLM (Whisper); Kyutai streaming (400 streams on one H100, model not stated) | Server: Whisper medium #1, Granite Speech 5.0 470M #2, TheWhisper Large V3 Turbo #3 | Concurrency figures for most models; Nemotron 3.5 30B-A4B on phones or laptops |

Four cautions apply to this table.

1. **The phone evidence is short-utterance.** Phone RTFs come from 100 short utterances (2.3–10.1 s) or one 7.7 s clip, with Whisper's 30 s window padding. Long-form phone RTF was not measured.
2. **The catalogue device tags are inclusive.** A tag means a runtime or artefact exists for that class, not that a benchmark was run there. Some phone-flagship tags, such as Phonon-2, state explicitly that the card has no phone benchmark.
3. **Board rankings and device realism are different questions.** §04 §3 gives the suitability reading by device class and §04 §2 gives the board profiles. The mobile board's footprint and speed criteria are scored from catalogue fields and benchmark rows that are not all phone measurements (see the checks in Limitations).
4. **No model-selection preset or default may rest on Artificial Analysis rows.** The no-AA variant (`results-noaa.*`) is reported in §04. On the mobile board, removing the AA rows moves no ranked model by three or more places or drops it from the ranking. The server board changes materially, for example Whisper large-v2 moves from rank 20 to rank 5 in the no-AA variant. The realtime board has a shortfall: 7 ranked against a target of 10.

## 9. Full device and runtime compatibility matrix (generated)

The matrix below is generated from the canonical catalogue by `scripts/build_matrices.py` and includes all 209 local-artefact records. Each row gives the model's device classes, runtimes, quantisations, disk and RAM fields, offline status and network dependencies. Free text is shortened; full values are in the catalogue. Values are published figures, not tests run by this programme.

### Device and runtime compatibility matrix

*Generated by `scripts/build_matrices.py` from `data/model-catalog.json` (catalog generated 2026-12-14). Free text is shortened; full values are in the CSV and the catalog.* 209 models with local artefacts. Values are published figures (model cards, runtime docs, benchmarks), not tests run by this programme.

| Model id | Category | Devices | Runtimes | Disk MB | RAM GB | VRAM GB | Quantisations | Offline | Network dependencies |
|---|---|---|---|---|---|---|---|---|---|
| iic/speech_paraformer_asr_nat-zh-cn-16k-common-vocab8358-tensorflow1 | dedicated-asr | phone-mid, phone-flagship, laptop-cpu, server | sherpa-onnx (int8 ONNX package sherpa-onnx-paraformer-zh-small-2024-0… | 81.8 | ? | ? | sherpa-onnx int8 ONNX 81,828,675 bytes (converted… | documented | Download only (sherpa-onnx GitHub release, HF csukuangfj re… |
| funaudiollm/sensevoicesmall | dedicated-asr | phone-mid, phone-flagship, laptop-cpu, apple-sili… | funasr, funasr-onnx, libtorch, FunASR llama.cpp/GGUF runtime (CPU, bu… | 944 | ? | ? | model.pt 936 MB; GGUF f16 470 MB, q8 254 MB | documented | Model download (ModelScope/Hub) on first run. Default-on te… |
| alphacephei/vosk-model-en-us | dedicated-asr | laptop-cpu, server | Vosk API (Kaldi) - Python (pip vosk), Java, Node.js, C#, C++, Rust, G… | 1913 | 7.2 | ? | Single build; zip download 1,913,365,522 bytes (1… | documented | None at inference. Model(lang=...) or Model(model_name=...)… |
| alphacephei/vosk-model-small | dedicated-asr | phone-low, phone-mid, laptop-cpu | Vosk API (Kaldi) - Python, Java/Android, iOS, Node.js, C#, C++, Rust,… | 50 | 0.3 | ? | None; vendor: 'Small model typically is around 50… | documented | Model download from alphacephei.com (or Model(lang=...) aut… |
| alphacephei/vosk-model-small-en-us-0.15 | dedicated-asr | phone-low, phone-mid, laptop-cpu | Vosk API (Kaldi) | 40 | ? | ? | ? | documented | Model download from alphacephei.com |
| abr-ai/niagara-19m-batch.en | dedicated-asr | laptop-cpu, gpu-workstation, server | Hugging Face transformers + PyTorch with trust_remote_code=True (mode… | 265 | ? | ? | float32 only (the exported graph is float32; dtyp… | documented | Model and remote-code download from Hugging Face (trust_rem… |
| abr-ai/niagara-38m-batch.en | dedicated-asr | laptop-cpu, gpu-workstation, server | Hugging Face transformers + PyTorch with trust_remote_code=True (mode… | 438 | ? | ? | float32 only (the exported graph is float32; dtyp… | documented | Model and remote-code download from Hugging Face (trust_rem… |
| abr-ai/niagara-84m-batch.en | dedicated-asr | laptop-cpu, gpu-workstation, server | Hugging Face transformers + PyTorch with trust_remote_code=True (mode… | 872 | ? | ? | float32 only (the exported graph is float32; dtyp… | documented | Model and remote-code download from Hugging Face (trust_rem… |
| abr-ai/niagara-9m-batch.en | dedicated-asr | laptop-cpu, gpu-workstation, server | Hugging Face transformers + PyTorch with trust_remote_code=True (mode… | 140 | ? | ? | float32 only (the exported graph is float32; dtyp… | documented | Model and remote-code download from Hugging Face (trust_rem… |
| assemblyai/assemblyai-stt-3-7-realtime-agent | dedicated-asr | server | AssemblyAI self-hosted streaming stack (Docker Compose; image self-ho… | ? | ? | Supported GPUs: NVIDIA RTX PRO 6000 Blackwell 96 GB (up to 50 concurrent streams), L40S 48 GB (up to 25), RTX PRO 4500 Blackwell 32 GB (up to 15, from v1.5.1); about 72 GB of GPU memory in use on an RTX PRO 6000 (v1.5.0 changelog) | ? | unknown | Not open weights. Self-hosting needs an upfront commercial… |
| banafo/kroko-asr | dedicated-asr | phone-mid, phone-flagship, laptop-cpu | Kroko engine (ONNX Runtime), sherpa-onnx-compatible (not verified), W… | 156 | ? | ? | ~156 MB per community model file | documented | Model download; commercial models need separate licence. De… |
| but-fit/dicow_v3_3_large | dedicated-asr | gpu-workstation | PyTorch / Transformers (BUT inference pipeline), ONNX community | ? | ? | ? | ? | documented | ? |
| but/chime9-mcorec-system | dedicated-asr | gpu-workstation / server | NVIDIA NeMo, PyTorch, Lhotse | 4981 | ? | ? | ? | unknown | Checkpoints from Hugging Face (BUT-FIT/AV-Parakeet_v0.1, MC… |
| cactus-compute/whistle | dedicated-asr | phone-low, phone-mid, phone-flagship, laptop-cpu | cactus-compute package / Cactus engine, WebAssembly (tag) | 17 | ? | ? | whistle.cact 16.9 MB (deployable artefact); check… | unknown | Package downloads and caches engine + weights on first use.… |
| coherelabs/cohere-transcribe-03-2026 | dedicated-asr | gpu-workstation, server | transformers, vLLM, transcribe.cpp (GGUF) | 4132 | ? | ? | safetensors 4132 MB | documented | Gated (auto-approve): HF login + terms acceptance needed to… |
| coherelabs/cohere-transcribe-2.0 | dedicated-asr | laptop-cpu, apple-silicon, gpu-workstation, server | transformers, vLLM (CohereLabs/cohere-transcribe-2.0-vllm; VAD-segmen… | 4295 | ? | ? | bf16 safetensors 4295 MB; GGUF BF16 4343, Q8_0 23… | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| coherelabs/cohere-transcribe-2.0-nano | dedicated-asr | phone-flagship, laptop-cpu, apple-silicon, gpu-wo… | transformers, vLLM, transcribe.cpp / CrispASR (GGUF), ONNX (community… | 912 | ? | ? | bf16 912 MB; GGUF Q8_0 528, Q6_K 421, Q5_K_M 386,… | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| dataoceanai/dolphin-small | dedicated-asr | laptop-cpu, gpu-workstation, server | dataoceanai-dolphin (pip), sherpa-onnx (Dolphin-base WASM demo) | 1491 | ? | ? | small.pt 1.49 GB | documented | Model download on first run. Default-on telemetry (WS10 aud… |
| espnet/owsm_ctc_v3.1_1b | dedicated-asr | gpu-workstation, server | ESPnet (PyTorch): espnet2.bin.s2t_inference.Speech2Text + espnet_mode… | 4021 | ? | ? | None official: fp32 .pth checkpoints, 4.02 GB eac… | documented | Model download from Hugging Face on first from_pretrained;… |
| espnet/owsm_ctc_v4_1b | dedicated-asr | gpu-workstation, server, laptop-cpu (CPU only via… | ESPnet (PyTorch): espnet2.bin.s2t_inference.Speech2Text + espnet_mode… | 4046 | ? | ? | Official: fp32 .pth (4.05 GB). Community GGUF (au… | documented | Model download from Hugging Face on first from_pretrained;… |
| fermionresearch/phonon-2 | dedicated-asr | phone-flagship (Android arm64 libraries and Core… | fermion-research CLI / server (MLX + mlx-audio on Apple silicon; CPU… | 164 | ? | ? | Five-value encoder + int6 tables (single profile)… | documented | Weights downloaded from Hugging Face once (cache volume in… |
| fireredteam/fireredasr2-aed | dedicated-asr | gpu-workstation, server | fireredasr2s (PyTorch) | 4732 | ? | ? | model.pth.tar 4.73 GB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| fluidinference/phonon-2-coreml | dedicated-asr | phone-flagship, apple-silicon | FluidAudio (Swift; AsrModels.downloadAndLoad(version: .phonon2); flui… | 360 | ? | ? | Alternative exact encoders: Encoder.mlmodelc ladd… | documented | FluidAudio downloads the model directory from Hugging Face… |
| fluidinference/parakeet-realtime-eou-120m-coreml | dedicated-asr | apple-silicon | FluidAudio (Swift; StreamingEouAsrManager; fluidaudiocli parakeet-eou… | 225 | ? | ? | One Core ML build per chunk size (~225 MB each: e… | documented | Model files downloaded once from Hugging Face by FluidAudio… |
| fluidinference/paraformer-large-zh-coreml | dedicated-asr | apple-silicon | FluidAudio (Swift; fluidaudiocli paraformer-transcribe, --int8 for th… | 411 | 0.38 | ? | fp16 encoder+decoder 411 MB (default); int8 207 M… | documented | Model files downloaded once from Hugging Face by FluidAudio… |
| funasr/paraformer-zh | dedicated-asr | laptop-cpu, apple-silicon, gpu-workstation, server | FunASR AutoModel (PyTorch; hub='hf' or ModelScope), FunASR ONNX expor… | 881 | ? | ? | PyTorch model.pt 880 MB; CoreML fp16 411 MB / int… | documented | Model download from Hugging Face or ModelScope on first use… |
| distil-whisper/distil-large-v3.5 | dedicated-asr | laptop-cpu, apple-silicon, gpu-workstation, server | transformers, whisper.cpp, faster-whisper, speculative-decoding draft… | 3026 | ? | ? | fp32 safetensors 3026 MB (repo); ggml/CTranslate2… | documented | Hub download on first run unless pre-bundled. Default-on te… |
| distil-whisper/distil-large-v2 | dedicated-asr | laptop-cpu, apple-silicon, gpu-workstation, server | Hugging Face Transformers (PyTorch, JAX/Flax), openai-whisper package… | 1512.5 | ? | ? | fp16 safetensors 1,512.5 MB; fp32 3,024.9 MB; whi… | documented | Weights from the Hugging Face Hub on first use; none at inf… |
| distil-whisper/distil-small.en | dedicated-asr | phone-mid, phone-flagship, laptop-cpu, apple-sili… | Hugging Face Transformers (PyTorch), openai-whisper package (original… | 332.3 | ? | ? | fp16 safetensors 332.3 MB; fp32 664.6 MB; whisper… | documented | Weights from the Hugging Face Hub (or Qualcomm's S3 release… |
| ibm-granite/granite-speech-5.0-470m-turboctc | dedicated-asr | phone-flagship, laptop-cpu, apple-silicon, gpu-wo… | transformers >=5.16, mlx-audio, transcribe.cpp (GGUF), audio.cpp (loa… | 949 | ? | ? | safetensors 949 MB (repo total); GGUF via transcr… | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| ishiki-labs/ishiki-asr-1.0 | dedicated-asr | gpu-workstation, server | Hugging Face transformers with trust_remote_code=True (custom IshikiA… | 26622 | ? | 24.8 | BF16 only (single model.safetensors, 26,622,141,5… | documented | Weights and custom code from the Hugging Face Hub on first… |
| kotoba-tech/kotoba-whisper-v2.2 | dedicated-asr | laptop-cpu, gpu-workstation, server | transformers pipeline, pyannote.audio + diarizers, punctuators | 3032 | ? | ? | fp32 3.03 GB | documented | Hub download; pyannote models require HF login + terms acce… |
| kyutai/stt-1b-en_fr | dedicated-asr | phone-flagship, apple-silicon, gpu-workstation, s… | moshi (PyTorch), Rust server (websocket), MLX (kyutai/stt-1b-en_fr-ml… | 2363 | ? | ? | bf16 1978 MB + Mimi codec 385 MB; MLX variant (si… | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| kyutai/stt-2.6b-en | dedicated-asr | apple-silicon, gpu-workstation, server | moshi (PyTorch), Rust server, MLX (-mlx), candle (-candle), transform… | 5619 | ? | ? | bf16 5234 MB + Mimi 385 MB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| facebook/mms-1b-all | dedicated-asr | laptop-cpu, gpu-workstation, server | transformers | 3860 | ? | ? | model.safetensors 3.86 GB (+ adapters) | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| facebook/data2vec-audio-base-960h | dedicated-asr | laptop-cpu / gpu-workstation / server | PyTorch via Hugging Face transformers (Data2VecAudioForCTC), fairseq… | 373 | ? | ? | ? | documented | None after the one-time weight download (model card shows l… |
| facebook/data2vec-audio-large-960h | dedicated-asr | laptop-cpu / gpu-workstation / server | PyTorch via Hugging Face transformers (Data2VecAudioForCTC), fairseq… | 1253 | ? | ? | ? | documented | None after the one-time weight download (model card shows l… |
| facebook/hubert-large-ls960-ft | dedicated-asr | laptop-cpu / gpu-workstation / server | PyTorch via Hugging Face transformers (HubertForCTC), TensorFlow via… | 1262 | ? | ? | ? | documented | None after the one-time weight download (model card shows l… |
| facebook/hubert-xlarge-ls960-ft | dedicated-asr | gpu-workstation / server (3.85 GB fp32 checkpoint… | PyTorch via Hugging Face transformers (HubertForCTC; safetensors), Te… | 3850 | ? | ? | ? | documented | None after the one-time weight download (model card shows l… |
| facebook/mms-1b-fl102 | dedicated-asr | gpu-workstation / server (3.9 GB fp32 checkpoint;… | PyTorch via Hugging Face transformers >= 4.30 (Wav2Vec2ForCTC + load_… | 3859 | ? | ? | ? | documented | None after the one-time weight download (model card shows l… |
| facebook/wav2vec2-base-960h | dedicated-asr | laptop-cpu / gpu-workstation / server | PyTorch via Hugging Face transformers (Wav2Vec2ForCTC; safetensors),… | 378 | ? | ? | ? | documented | None after the one-time weight download (model card shows l… |
| facebook/wav2vec2-conformer-rel-pos-large-960h-ft | dedicated-asr | gpu-workstation / server (2.5 GB fp32 checkpoint;… | PyTorch via Hugging Face transformers (Wav2Vec2ConformerForCTC, trans… | 2475 | ? | ? | ? | documented | None after the one-time weight download (model card shows l… |
| facebook/wav2vec2-conformer-rope-large-960h-ft | dedicated-asr | gpu-workstation / server (2.4 GB fp32 checkpoint;… | PyTorch via Hugging Face transformers (Wav2Vec2ConformerForCTC, trans… | 2374 | ? | ? | ? | documented | None after the one-time weight download (model card shows l… |
| facebook/wav2vec2-large | dedicated-asr | laptop-cpu / gpu-workstation / server | PyTorch via Hugging Face transformers (Wav2Vec2ForPreTraining / as en… | 1270 | ? | ? | ? | unknown | None after the one-time weight download. |
| facebook/wav2vec2-large-960h | dedicated-asr | laptop-cpu / gpu-workstation / server | PyTorch via Hugging Face transformers (Wav2Vec2ForCTC), fairseq (orig… | 1262 | ? | ? | ? | documented | None after the one-time weight download (model card shows l… |
| facebook/wav2vec2-large-960h-lv60-self | dedicated-asr | laptop-cpu / gpu-workstation / server | PyTorch via Hugging Face transformers, TensorFlow via transformers (t… | 1262 | ? | ? | ? | documented | None after the one-time weight download (model card shows l… |
| facebook/wav2vec2-large-robust-ft-libri-960h | dedicated-asr | laptop-cpu / gpu-workstation / server | PyTorch via Hugging Face transformers (Wav2Vec2ForCTC; safetensors),… | 1262 | ? | ? | ? | documented | None after the one-time weight download (model card shows l… |
| hf-audio/omniasr-ctc-300m-v2 | dedicated-asr | laptop-cpu, gpu-workstation, server | transformers (install from source) | 1305 | ? | ? | fp32 1.3 GB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| hf-audio/omniasr-ctc-7b-v2 | dedicated-asr | gpu-workstation, server | transformers >= 5.24.0 (OmniASRForCTC / AutoModelForCTC); the card (2… | 26024 | ? | 15 | FP32 safetensors 26.0 GB (HF conversion); origina… | documented | Weights from the Hugging Face Hub (or dl.fbaipublicfiles.co… |
| facebook/seamless-m4t-v2-large | dedicated-asr | laptop-cpu, apple-silicon, gpu-workstation, server | seamless_communication / fairseq2 (m4t_predict <audio> --task asr --t… | 9237 | ? | ? | FP32 safetensors 9.24 GB (2 shards); fairseq2 che… | documented | Weights from the Hugging Face Hub on first use; none at inf… |
| libricss/hybrid-asr-baseline-2020 | dedicated-asr | gpu-workstation / server | PyKaldi2 (Kaldi + PyTorch) in Docker | ? | ? | ? | ? | unknown | One-time Docker image pull and Google Drive AM download |
| mistralai/voxtral-mini-4b-realtime-2602 | dedicated-asr | gpu-workstation | vLLM (per vendor; Not Independently Verified here) | 8860 | ? | 14 | bf16 8860 MB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| moondream/parakeet-ultra | dedicated-asr | gpu-workstation | Moondream Photon | 1257 | ? | ? | fp32 1.26 GB; ternary sibling Parakeet Redux 178… | documented | Photon downloads the checkpoint from Hugging Face on first… |
| moondream/parakeet-redux | dedicated-asr | laptop-cpu, apple-silicon, gpu-workstation, server | Moondream Photon (pip install moondream >= 2.4.0; device cpu, mps or… | 179 | ? | ? | Ternary (1.58-bit) encoder, packed U8; 178 MB wei… | documented | Photon downloads the checkpoint from Hugging Face on first… |
| moonshine-ai/moonshine-base | dedicated-asr | phone-low, phone-mid, phone-flagship, laptop-cpu,… | Hugging Face Transformers (MoonshineForConditionalGeneration; batch d… | 246 | ? | ? | fp32 safetensors 246 MB; official ONNX merged 8-b… | documented | Model download only (Hugging Face or Moonshine CDN download… |
| moonshine-ai/moonshine-tiny | dedicated-asr | phone-low, phone-mid, phone-flagship, laptop-cpu,… | Hugging Face Transformers (MoonshineForConditionalGeneration; batch d… | 108 | ? | ? | fp32 safetensors 108 MB; official ONNX merged 8-b… | documented | Model download only (Hugging Face or Moonshine CDN). Moonsh… |
| usefulsensors/moonshine-streaming | dedicated-asr | phone-low, phone-mid, phone-flagship, laptop-cpu,… | ONNX Runtime (.onnx / .ort exports in this repo), Moonshine Voice lib… | 3445 | ? | ? | Repo total 3.44 GB across three sizes and formats… | documented | Model download only |
| moonshine-ai/moonshine-streaming-medium | dedicated-asr | phone-flagship, laptop-cpu, apple-silicon | Moonshine Voice (Python, JS/WASM, iOS, Android, macOS, Linux, Windows… | 1065 | ? | ? | fp32 safetensors 1064 MB | documented | Model download (mechanism not documented). Default-on telem… |
| moonshine-ai/moonshine-streaming-small | dedicated-asr | phone-mid, phone-flagship, laptop-cpu, apple-sili… | Moonshine Voice (Python, JS/WASM, iOS, Android, macOS, Linux, Windows… | 562 | ? | ? | fp32 safetensors 561 MB | documented | Model download (mechanism not documented). Default-on telem… |
| moonshine-ai/moonshine-streaming-tiny | dedicated-asr | phone-low, phone-mid, phone-flagship, laptop-cpu,… | Moonshine Voice (Python, JS/WASM, iOS, Android, macOS, Linux, Windows… | 178 | ? | ? | fp32 safetensors 176 MB; Moonshine Voice package… | documented | Model download (mechanism not documented). Default-on telem… |
| nvidia/canary-180m-flash | dedicated-asr | laptop-cpu, gpu-workstation, server | NeMo | 737 | ? | ? | .nemo 737 MB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| nvidia/canary-1b-v2 | dedicated-asr | laptop-cpu, gpu-workstation, server | NeMo, onnx-asr (ONNX Runtime) | 3916 | ? | ? | safetensors 3916 MB; .nemo 6359 MB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| nvidia/multitalker-parakeet-streaming-0.6b-v1 | dedicated-asr | gpu-workstation, server | NeMo | 2490 | ? | ? | .nemo 2490 MB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| nvidia/nemotron-3.5-asr-streaming-0.6b | dedicated-asr | laptop-cpu, apple-silicon, gpu-workstation, server | NeMo, NVIDIA NeMo-Speech.cpp (GGUF q8_0; CPU/CUDA/Metal/Vulkan) | 2552 | ? | ? | safetensors 2552 MB; .nemo 2368 MB; q8_0 GGUF 742… | documented | NeMo-Speech.cpp CLI downloads pinned default GGUF from HF o… |
| nvidia/nemotron-speech-streaming-en-0.6b | dedicated-asr | laptop-cpu, apple-silicon, gpu-workstation, server | NeMo, Riva 2.25+, NVIDIA NeMo-Speech.cpp (GGUF q8_0; CPU/CUDA/Metal/V… | 2472 | ? | Support-matrix GPU memory per en-US profile: 4 GB (batch 32), 13 GB (batch 128), 23 GB (batch 512, but deploy only on GPUs with >=48 GB). General ASR NIM requirement: compute capability >=8.0 and >=16 GB VRAM. FP8 builds fail below CC 8.9 unless FP16 fallback is allowed | safetensors 2472 MB; .nemo 2473 MB; q8_0 GGUF 700… | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| nvidia/parakeet-ctc-1.1b | dedicated-asr | server | NeMo | ? | ? | ? | ? | documented | ? |
| nvidia/parakeet-ctc-1.1b-asr | dedicated-asr | server | NVIDIA ASR NIM (parakeet-1-1b-ctc-en-us) | ? | ? | ? | FP16 (NIM) | documented | ? |
| nvidia/parakeet-tdt-0.6b-v2 | dedicated-asr | server | NVIDIA ASR NIM (parakeet-0.6b-tdt), NeMo | 2472 | 2 | ? | FP16 (NIM) | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| nvidia/parakeet-tdt-0.6b-v3 | dedicated-asr | phone-flagship, laptop-cpu, apple-silicon, gpu-wo… | NeMo (PyTorch), transformers, NVIDIA NeMo-Speech.cpp (GGUF q8_0), onn… | 2508 | 2 | ? | safetensors 2508 MB; .nemo 2509 MB; q8_0 GGUF 714… | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| nvidia/parakeet_realtime_eou_120m-v1 | dedicated-asr | gpu-workstation, server, apple-silicon (via Core… | NVIDIA NeMo 2.5.3+ (ASRModel.from_pretrained; NeMo Voice Agent), Flui… | 460 | ? | ? | .nemo checkpoint 460 MB; Core ML builds per chunk… | documented | Checkpoint download from Hugging Face on first from_pretrai… |
| nvidia/stt_en_conformer_ctc_large | dedicated-asr | laptop-cpu / gpu-workstation / server | NVIDIA NeMo (PyTorch), EncDecCTCModelBPE | 451 | ? | ? | .nemo 451,486,220 bytes (single checkpoint; preci… | unknown | One-time .nemo download from Hugging Face (from_pretrained)… |
| nvidia/stt_en_conformer_ctc_small | dedicated-asr | laptop-cpu / gpu-workstation / server | NVIDIA NeMo (PyTorch), EncDecCTCModelBPE | 49 | ? | ? | ? | unknown | One-time .nemo download from Hugging Face (from_pretrained)… |
| nvidia/stt_en_fastconformer_ctc_large | dedicated-asr | laptop-cpu / gpu-workstation / server | NVIDIA NeMo (PyTorch), EncDecCTCModelBPE | 463 | ? | ? | ? | unknown | One-time .nemo download from Hugging Face (from_pretrained)… |
| nvidia/stt_en_fastconformer_transducer_large | dedicated-asr | laptop-cpu / gpu-workstation / server | NVIDIA NeMo (PyTorch), EncDecRNNTBPEModel | 457 | ? | ? | ? | unknown | One-time .nemo download from Hugging Face (from_pretrained)… |
| nvidia/parakeet-ctc-0.6b | dedicated-asr | laptop-cpu, gpu-workstation, server (card Transfo… | NeMo (EncDecCTCModelBPE), HF Transformers (AutoModelForCTC / pipeline) | 2436 | ? | ? | FP32 only (model.safetensors 2,435.5 MB and .nemo… | documented | Hugging Face Hub download on first run |
| nvidia/parakeet-rnnt-0.6b | dedicated-asr | gpu-workstation, server; CPU possible via Transfo… | NeMo (EncDecRNNTBPEModel), HF Transformers >=5.13.0 (AutoModelForRNNT) | 2467 | ? | ? | FP32 only (model.safetensors 2,467.1 MB and .nemo… | documented | Hugging Face Hub download on first run |
| nvidia/parakeet-tdt-1.1b | dedicated-asr | gpu-workstation, server | NeMo (EncDecRNNTBPEModel) | 4283 | ? | ? | FP32 .nemo only (4,283.1 MB) | documented | Hugging Face Hub download on first run |
| nvidia/parakeet-tdt_ctc-110m | dedicated-asr | gpu-workstation, server (CPU use not stated on ca… | NeMo (ASRModel) | 459 | ? | ? | FP32 .nemo only (459.2 MB) | documented | Hugging Face Hub download on first run |
| nvidia/canary-1b-flash | dedicated-asr | gpu-workstation, server (card: Ampere, Blackwell,… | NeMo (EncDecMultiTaskModel) | 3541 | ? | ? | FP32 (.nemo 3,540.7 MB; model.safetensors 3,244.3… | documented | Hugging Face Hub download on first run |
| nvidia/parakeet-unified-en-0.6b | dedicated-asr | gpu-workstation, server (card: Ampere, Blackwell,… | NeMo 2.7.3 (ASRModel; buffered streaming scripts / PipelineBuilder),… | 2474 | ? | ? | FP32 .nemo (2,474.1 MB); third-party CoreML FP16… | documented | Hugging Face Hub download on first run |
| nyralabs/crisperwhisper | dedicated-asr | gpu-workstation, server | transformers (custom fork) | 3220 | ? | ? | fp16 safetensors 3220 MB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| openai/whisper-base | dedicated-asr | phone-low, phone-mid, phone-flagship, laptop-cpu,… | openai-whisper (PyTorch reference, name 'base'), whisper.cpp (ggml-ba… | 148.0 | 0.388 | 1.0 | ggml f16 148.0 MB / q8_0 81.8 MB / q5_1 59.7 MB;… | documented | None at inference. One-time weight download: openai-whisper… |
| openai/whisper-base.en | dedicated-asr | phone-low, phone-mid, phone-flagship, laptop-cpu,… | openai-whisper (PyTorch reference, name 'base.en'), whisper.cpp (ggml… | 148.0 | 0.388 | 1.0 | ggml f16 148.0 MB / q8_0 81.8 MB / q5_1 59.7 MB;… | documented | None at inference. One-time weight download: openai-whisper… |
| openai/whisper-large | dedicated-asr | apple-silicon, gpu-workstation, server (basis: ~3… | openai-whisper (PyTorch reference; must request 'large-v1' - 'large'… | 3094.6 | 3.9 | 10.0 | ggml f16 3,094.6 MB (no quantized large-v1 file i… | documented | None at inference. One-time weight download: openai-whisper… |
| openai/whisper-large-v3 | dedicated-asr | server | NVIDIA ASR NIM (whisper-large-v3 container, FP16), Transformers, fast… | 3087 | 3.9 | 4.5 | FP16 on NIM | documented | Hub download on first run unless weights pre-bundled; no ru… |
| openai/whisper-large-v3-turbo | dedicated-asr | phone-flagship, laptop-cpu, apple-silicon, gpu-wo… | transformers, whisper.cpp (ggml), faster-whisper / CTranslate2, mlx,… | 1618 | ? | ? | fp16 safetensors 1618 MB; ggml f16 1625 MB; ggml… | documented | Hub download on first run; WhisperKit auto-downloads the re… |
| openai/whisper-medium | dedicated-asr | phone-flagship, laptop-cpu, apple-silicon, gpu-wo… | openai-whisper (PyTorch reference, name 'medium'), whisper.cpp (ggml-… | 1533.8 | 2.1 | 5.0 | ggml f16 1,533.8 MB / q8_0 823.4 MB / q5_0 539.2… | documented | None at inference. One-time weight download: openai-whisper… |
| openai/whisper-medium.en | dedicated-asr | phone-flagship, laptop-cpu, apple-silicon, gpu-wo… | openai-whisper (PyTorch reference, name 'medium.en'), whisper.cpp (gg… | 1533.8 | 2.1 | 5.0 | ggml f16 1,533.8 MB / q8_0 823.4 MB / q5_0 539.2… | documented | None at inference. One-time weight download: openai-whisper… |
| openai/whisper-small | dedicated-asr | phone-mid, phone-flagship, laptop-cpu, apple-sili… | whisper.cpp, faster-whisper (CTranslate2), WhisperKit (Core ML), tran… | 488 | 0.852 | ? | ggml f16 488 MB, q8_0 265 MB, q5_1 190 MB | documented | Model download on first run. Default-on telemetry (WS10 aud… |
| openai/whisper-small.en | dedicated-asr | phone-mid, phone-flagship, laptop-cpu, apple-sili… | openai-whisper (PyTorch reference, name 'small.en'), whisper.cpp (ggm… | 487.6 | 0.852 | 2.0 | ggml f16 487.6 MB / q8_0 264.5 MB / q5_1 190.1 MB… | documented | None at inference. One-time weight download: openai-whisper… |
| openai/whisper-tiny | dedicated-asr | phone-low, phone-mid, phone-flagship, laptop-cpu,… | openai-whisper (PyTorch reference, name 'tiny'), whisper.cpp (ggml-ti… | 77.7 | 0.273 | 1.0 | ggml f16 77.7 MB / q8_0 43.5 MB / q5_1 32.2 MB; H… | documented | None at inference. One-time weight download: openai-whisper… |
| pfluo/k2fsa-zipformer-chinese-english-mixed | dedicated-asr | phone-flagship, laptop-cpu, server | k2-fsa Icefall (PyTorch pretrained.pt, TorchScript cpu_jit.pt), ONNX… | 295 | ? | ? | PyTorch fp32 (pretrained.pt 302 MB); ONNX fp32 (e… | documented | One-time download from the Hugging Face Hub; inference full… |
| picovoice/cheetah | dedicated-asr | phone-mid, phone-flagship, laptop-cpu, apple-sili… | Cheetah SDK: Python (pvcheetah), Node.js, Android, iOS, Java, .NET, R… | 34 | 0.26 | ? | Single proprietary .pv model per language (27.95-… | documented | README: 'You would need internet connectivity to validate y… |
| picovoice/leopard | dedicated-asr | phone-mid, phone-flagship, laptop-cpu, apple-sili… | Leopard SDK (C, Python, Android, iOS, Web, ...) | ? | ? | ? | ? | documented | AccessKey validated with Picovoice licence servers - README… |
| k2-fsa/zipformer-streaming-(qualcomm/zipformer) | dedicated-asr | phone-flagship, laptop-cpu | Qualcomm AI Hub pre-exported PRECOMPILED_QNN_ONNX (QAIRT 2.51, ONNX R… | 267 | ? | ? | float (encoder 242 MB, decoder 13.2 MB, joiner 12… | documented | Pre-exported assets are downloaded once from Qualcomm's pub… |
| reazon-research/reazonspeech-k2-v2 | dedicated-asr | phone-mid, phone-flagship, laptop-cpu, apple-sili… | reazonspeech library, sherpa-onnx (ReazonSpeech Zipformer WASM/VAD de… | 775 | ? | ? | ONNX fp32 encoder 592 MB, int8 155 MB | documented | Model download on first run. Default-on telemetry (WS10 aud… |
| reson8/rumble-2 | dedicated-asr | server | Reson8 self-hosted deployment (vendor container images on Kubernetes… | ? | ? | ? | ? | unknown | Not open weights. Self-hosting 'available on request' (home… |
| ai-sage/gigaam-multilingual-v2 | dedicated-asr | laptop-cpu, gpu-workstation, server | transformers (trust_remote_code) | 1580 | ? | ? | safetensors 1575 MB | documented | Hub download on first run; trust_remote_code. Default-on te… |
| ai-sage/gigaam-v4 | dedicated-asr | laptop-cpu, apple-silicon, gpu-workstation, server | transformers (trust_remote_code), ONNX export (full-context and strea… | 492 | ? | ? | safetensors 486 MB; ONNX export | documented | Hub download on first run; trust_remote_code executes repo… |
| soundsgoodai/zipformer-cr-ctc-transducer-xl-290m | dedicated-asr | gpu-workstation, server | k2-fsa Icefall (zipformer/pretrained.py transducer decoding; zipforme… | 1155 | ? | ? | Single PyTorch model.pt (1.16 GB); no ONNX / int8… | documented | Download the repo from the Hugging Face Hub once; decoding… |
| soundsgoodai/zipformer-transducer-xl-290m | dedicated-asr | gpu-workstation, server | k2-fsa Icefall (zipformer/pretrained.py; greedy_search, modified_beam… | 1153 | ? | ? | Single PyTorch model.pt (1.15 GB); no ONNX / sher… | documented | Download the repo from the Hugging Face Hub once (huggingfa… |
| speechbrain/asr-conformer-loquacious | dedicated-asr | gpu-workstation, server (CPU default in SpeechBra… | SpeechBrain (PyTorch) EncoderDecoderASR.from_hparams | 1944 | ? | ? | None official (asr.ckpt 1,943 MB, fp32) | documented | Model download from Hugging Face on first from_hparams; non… |
| speechbrain/asr-wav2vec2-librispeech | dedicated-asr | laptop-cpu / gpu-workstation / server | SpeechBrain (PyTorch) EncoderASR, with Hugging Face transformers for… | 1270 | ? | ? | ? | unknown | First load downloads the repo files and, per hyperparams.ya… |
| thestageai/thewhisper-large-v3-turbo | dedicated-asr | phone-flagship, apple-silicon, gpu-workstation, s… | transformers (plain checkpoint, no token), TheStage ElasticModels (NV… | ? | ? | ? | Engines XL (equivalent) / L / M / S per GPU; repo… | documented | Plain CC-BY-4.0 checkpoint: none after download (Transforme… |
| voxnexusai/voxnexus-asr-en-24m-v1 | dedicated-asr | phone-low, phone-mid, phone-flagship, laptop-cpu,… | VoxNexus-sherpa-mnn (C/C++, MNN 3.6.2, Android/iOS/macOS/Windows/Linu… | 25.7 | ? | ? | MNN W8 (8-bit weights) streaming 26.6 MiB / zip 2… | documented | Gated download from the Hugging Face Hub (HF login + licenc… |
| voxnexusai/voxnexus-asr-zh-28m-v1 | dedicated-asr | phone-low, phone-mid, phone-flagship, laptop-cpu,… | VoxNexus-sherpa-mnn (C/C++, MNN 3.6.2, Android/iOS/macOS/Windows/Linu… | 30.9 | 0.09 | ? | MNN W8 (8-bit weights) streaming 32.5 MiB / zip 2… | documented | Gated download from the Hugging Face Hub (HF login + licenc… |
| chime8/nemo-dasr-baseline | asr+diarization-service | gpu-workstation / server | NVIDIA NeMo (pinned fork chimechallenge/C8DASR-Baseline-NeMo), KenLM,… | 2718 | ? | ? | ? | documented | One-time download of the HF checkpoints and challenge data;… |
| m-bain/whisperx | asr+diarization-service | gpu-workstation / laptop-cpu (slow) | faster-whisper/CTranslate2, PyTorch | ? | ? | 8 | ? | documented | HF token for pyannote gated model |
| microsoft/notsofar1-baseline | asr+diarization-service | gpu-workstation / server | Python / PyTorch pipeline (openai-whisper, NVIDIA NeMo) on Linux or D… | ? | ? | ? | ? | unknown | First run downloads the dev set, CSS models (NOTSOFAR HF da… |
| qwen/qwen2-audio-7b | audio-llm | gpu-workstation, server | Hugging Face Transformers (Qwen2AudioForConditionalGeneration; card s… | 16794 | ? | ? | Official BF16 safetensors only (5 shards, 16.79 G… | documented | Weights from the Hugging Face Hub or ModelScope on first us… |
| qwen/qwen2.5-omni-7b | audio-llm | gpu-workstation, server | Hugging Face Transformers (config architecture Qwen2_5OmniModel; READ… | 22363 | ? | 31 | Official BF16 (+F32) safetensors 22.36 GB. Offici… | documented | Weights from the Hugging Face Hub or ModelScope on first us… |
| qwen/qwen3-omni-30b-a3b | audio-llm | server | vLLM (Qwen3OmniMoeThinkerForConditionalGeneration; also listed for th… | 70523 | ? | 79 | Official BF16 safetensors only (Instruct 70.52 GB… | documented | Weights from the Hugging Face Hub or ModelScope on first us… |
| qwen/qwen3-asr-0.6b | audio-llm | gpu-workstation | qwen-asr, qwen-asr[vllm] | 1876 | ? | ? | bf16 1876 MB; sherpa-onnx INT8 ~1 GB (per third-p… | documented | qwen-asr/vLLM auto-download weights by model name; third-pa… |
| qwen/qwen3-asr-1.7b | audio-llm | gpu-workstation | qwen-asr (transformers backend), qwen-asr[vllm] | 4699 | ? | ? | bf16 safetensors 4699 MB; community GGUF ports ex… | documented | qwen-asr/vLLM auto-download weights by model name unless a… |
| funaudiollm/fun-asr-nano-2512 | audio-llm | laptop-cpu, apple-silicon, gpu-workstation, server | funasr / Fun-ASR repo, FunASR llama.cpp/GGUF runtime (CPU, no Python)… | 1989 | ? | ? | model.pt 1971 MB; GGUF encoder f16 469 MB + Qwen3… | documented | Model download on first run. Default-on telemetry (WS10 aud… |
| bosonai/higgs-audio-v3-8b-stt | audio-llm | gpu-workstation, server | Hugging Face Transformers with trust_remote_code (transformers>=4.51.… | 17812 | ? | 18 | Official BF16 merged safetensors only (17.81 GB i… | documented | Weights and remote code from the Hugging Face Hub; transcri… |
| bosonai/higgs-audio-v3-8b-stt-v2 | audio-llm | gpu-workstation, server | Hugging Face Transformers with trust_remote_code (transformers>=4.51.… | 17812 | ? | ? | Official BF16 merged safetensors only (17.81 GB,… | documented | Weights and remote code from the Hugging Face Hub plus the… |
| edge0/audio8-asr-0.1b | audio-llm | iPhone (tier not specified), laptop-cpu (ONNX Run… | HF Transformers (trust_remote_code), ONNX Runtime (official Edge0/Aud… | 648 | About 1.1 GB peak (ONNX Runtime package) and about 0.2 GB peak (iOS package), per vendor, depending on device and workload | ? | BF16 (648 MB safetensors); ONNX INT8 and INT4 var… | documented | Hugging Face Hub download; trust_remote_code runs repositor… |
| edge0/ark-asr-0.6b | audio-llm | gpu-workstation, server; laptop-cpu (card example… | HF Transformers (trust_remote_code), open-audio-opd inference/eval sc… | 2599 | ? | ? | BF16 (2,599 MB safetensors); official INT8 ONNX p… | documented | Hugging Face Hub download; trust_remote_code runs repositor… |
| edge0/ark-asr-3b | audio-llm | gpu-workstation, server | HF Transformers (trust_remote_code), vLLM online service (open-audio-… | 8127 | ? | ? | BF16 (2 safetensors shards, 8,127 MB) | documented | Hugging Face Hub download; trust_remote_code runs repositor… |
| google/gemma-3n | audio-llm | phone-flagship, laptop-cpu, apple-silicon, gpu-wo… | Hugging Face Transformers (gemma3n), llama.cpp, Ollama, MLX, Google A… | 15744 | 3 | ? | BF16 safetensors (E4B-it repo 15.74 GB in four sh… | documented | Gated Hugging Face repos (gated=manual: log in and accept t… |
| google/gemma-4-e4b-it | audio-llm | phone-flagship, laptop-cpu, apple-silicon, gpu-wo… | transformers, GGUF QAT q4_0 (google/gemma-4-E4B-it-qat-q4_0-gguf), mo… | 16025 | ? | ? | bf16 16.0 GB repo total; QAT q4_0 GGUF (size not… | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| ibm-granite/granite-4.0-1b-speech | audio-llm | laptop-cpu, apple-silicon, gpu-workstation, server | transformers, GGUF (ibm-granite/granite-4.0-1b-speech-GGUF), transcri… | 4638 | ? | ? | bf16 ~4.6 GB; GGUF repo exists (sizes not read) | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| ibm-granite/granite-speech-4.1-2b | audio-llm | gpu-workstation | transformers>=4.52.1 | ? | ? | ? | ? | documented | ? |
| ibm-granite/granite-speech-5.0-2b | audio-llm | phone-flagship, laptop-cpu, apple-silicon, gpu-wo… | transformers >=4.52.1, vLLM, llama.cpp (GGUF), Ollama (ibm/granite5-s… | 5051 | ? | ? | bf16 ~5.0 GB; GGUF decoder Q2_K 769 MB, Q4_K_M 11… | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| ibm-granite/granite-speech-3.3-2b | audio-llm | gpu-workstation, server (Transformers CPU fallbac… | transformers>=4.52.4 (GraniteSpeechForConditionalGeneration; peft nee… | 6092 | ? | ? | BF16 safetensors only (official). No official GGU… | documented | Weights from the Hugging Face Hub on first use (needed file… |
| ibm-granite/granite-speech-3.3-8b | audio-llm | gpu-workstation, server | transformers>=4.52.4 (GraniteSpeechForConditionalGeneration; peft nee… | 17439 | ? | ? | BF16 safetensors only (official; 17.3 GB weights… | documented | Weights from the Hugging Face Hub on first use (17.44 GB);… |
| liquidai/lfm3-audio-2b | audio-llm | laptop-cpu, apple-silicon, gpu-workstation, serve… | transformers>=5.20.2 with trust_remote_code (docs pin 5.23.0), vLLM,… | 4152 | ? | ? | BF16 safetensors (4.0 GB + 147 MB codec); officia… | documented | Weights from the Hugging Face Hub on first use (BF16 ~4.15… |
| liquidai/lfm3-omni-2b | audio-llm | laptop-cpu, apple-silicon, gpu-workstation, serve… | transformers>=5.20.2 with trust_remote_code (docs pin 5.23.0), SGLang… | 4481 | ? | ? | BF16 safetensors (4.33 GB + 147 MB codec); offici… | documented | Weights from the Hugging Face Hub on first use (BF16 ~4.48… |
| hf-audio/omniasr-llm-7b-v2 | audio-llm | gpu-workstation, server | transformers (install from source), facebookresearch/omnilingual-asr… | 31249 | ? | ? | fp32 safetensors 31.2 GB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| facebook/omniasr_llm_7b | audio-llm | gpu-workstation, server | omnilingual-asr pip package / fairseq2 (cards omniASR_LLM_7B or omniA… | 31205 | ? | 17 | FP32 30.0 GiB (both versions); BF16 inference per… | documented | Checkpoint download on first use (dl.fbaipublicfiles.com or… |
| meta/omniasr_llm_7b | audio-llm | gpu-workstation, server | omnilingual-asr pip package (fairseq2; ASRInferencePipeline(model_car… | 31205 | ? | 17 | FP32 .pt 31.2 GB (30.0 GiB); BF16 inference per M… | documented | fairseq2 asset card downloads the checkpoint and tokenizer… |
| microsoft/phi-4-multimodal-instruct | audio-llm | gpu-workstation, server | transformers, vLLM (card: --trust-remote-code, --enable-lora) | 12879 | ? | ? | bf16 ~11.2 GB base + speech LoRA 923 MB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| microsoft/vibevoice-asr | audio-llm | gpu-workstation, server | transformers, vLLM (VibeVoice plugin) | 17350 | ? | ? | bf16 17.35 GB; compressed edge variant = microsof… | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| microsoft/vibevoice-asr-bitnet | audio-llm | laptop-cpu, server | VibeASR.cpp (CPU, SIMD AVX2 kernels) | 1580 | ? | 0 | GGUF: vae-encoder I8_S 703 MB + lm I2_S/Q6_K 993… | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| microsoft/vibevoice-asr-streaming-7b | audio-llm | gpu-workstation, server | transformers / microsoft VibeVoice repo | 17361 | ? | ? | bf16 17.36 GB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| mistralai/voxtral-mini-3b-2507 | audio-llm | apple-silicon, gpu-workstation, server | vLLM >=0.10, transformers >=4.54 | 9349 | ? | 9.5 | bf16 consolidated 9349 MB (plus duplicate HF-form… | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| mistralai/voxtral-small-24b-2507 | audio-llm | server | vLLM (vendor) | 48520 | ? | 54 | fp8 27 GB, fp4 14 GB min GPU RAM (vendor) | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| mlc-slm/baseline-2026 | audio-llm | gpu-workstation / server | PyTorch / transformers (VibeVoice-ASR), peft (LoRA) | ? | ? | ? | ? | unknown | ? |
| moonshotai/kimi-audio-7b | audio-llm | gpu-workstation, server | kimia_infer (MoonshotAI/Kimi-Audio, PyTorch; pip install git+https://… | 22627 | ? | ? | BF16 LLM weights, encoder as shipped; no official… | documented | Weights from the Hugging Face Hub on first use; custom code… |
| moonshotai/kimi-audio-7b-instruct | audio-llm | gpu-workstation, server | kimia_infer (MoonshotAI/Kimi-Audio, PyTorch; pip install git+https://… | 22627 | ? | ? | BF16 LLM weights, encoder as shipped; no official… | documented | Weights from the Hugging Face Hub on first use; custom code… |
| musci-research/musci-asr-qwen-1019-hf | audio-llm | gpu-workstation | Hugging Face Transformers (version that includes the native Qwen3-ASR… | 4088 | ? | ? | BF16 safetensors only (model.safetensors 4,076,19… | unknown | from_pretrained by Hub repo id downloads the weights unless… |
| nvidia/audio-flamingo-3 | audio-llm | gpu-workstation, server (card: NVIDIA Ampere A100… | HF Transformers (AudioFlamingo3ForConditionalGeneration via nvidia/au… | 16535 | ? | ? | BF16 (single model.safetensors 16,534.5 MB in -hf… | documented | Hugging Face Hub download on first run |
| nvidia/canary-qwen-2.5b | audio-llm | gpu-workstation, server | NeMo | 5119 | ? | ? | safetensors 5119 MB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | audio-llm | server | NVIDIA ASR NIM nemotron-transcribe:1.0.0 (OpenAI-compatible HTTP), Ne… | 67496 | ? | 80 | BF16, FP8, NVFP4 (HF repos -FP8, -NVFP4), GGUF | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| openmoss-team/moss-transcribe-diarize | audio-llm | laptop-cpu, apple-silicon, gpu-workstation, server | transformers (moss_transcribe_diarize package), vLLM (pinned nightly,… | 1833 | ? | ? | bf16 1833 MB (repo total) | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| openmoss-team/moss-transcribe-preview-2b | audio-llm | gpu-workstation, server | transformers with trust_remote_code (AutoModelForCausalLM + MossProce… | 4838 | ? | ? | BF16 safetensors, one 4.84 GB shard; no official… | documented | Weights, custom code and chat template downloaded from the… |
| reson8/rumble-2-flash | audio-llm | gpu-workstation, server | Hugging Face Transformers, vLLM | 1386 | ? | ? | ? | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| trelis/streaming-transcription-1 | audio-llm | ? | PyTorch + safetensors (the card shows weight and tokenizer loading an… | 4699 | ? | ? | BF16 | unknown | Hugging Face Hub download |
| zai-org/glm-asr-nano-2512 | audio-llm | gpu-workstation, server | transformers (from source) | 4523 | ? | ? | bf16 4.5 GB | documented | Hub download on first run. Default-on telemetry (WS10 audit… |
| apple/dictationtranscriber | os-engine | phone-mid, phone-flagship, apple-silicon | Speech framework | ? | ? | ? | ? | documented | Asset download; SFSpeechRecognizer requires network when su… |
| apple/speechtranscriber | os-engine | phone-flagship, apple-silicon | Speech framework (Swift) | ? | ? | ? | ? | documented | Locale assets (ML models) downloaded from Apple's servers v… |
| google/mlkit-genai-speech-recognition | os-engine | phone-flagship | ML Kit (Android, minSdk 26) | ? | ? | ? | ? | unknown | Model download when status DOWNLOADABLE; page does not stat… |
| google/android-speechrecognizer | os-engine | phone-mid, phone-flagship | Android framework | ? | ? | ? | ? | documented | triggerModelDownload for language models; default SpeechRec… |
| microsoft/windows-media-speechrecognition | os-engine | laptop-cpu | WinRT API | ? | ? | ? | ? | unknown | Topic (dictation) constraints use 'pre-defined, web-service… |
| w3c/web-speech-api-processlocally | os-engine | laptop-cpu | Browser | ? | ? | ? | ? | unknown | processLocally=true forces on-device; default lets the brow… |
| modelscope/3d-speaker-diarization | diarization | ? | PyTorch, ONNX Runtime | ? | ? | ? | ? | documented | ? |
| but-fit/diarizen-wavlm-large-s80-md-v2 | diarization | gpu-workstation / laptop-cpu (slow) | DiariZen (PyTorch, bundled pyannote-audio), community CoreML/QNN/ONNX… | ? | ? | ? | ? | documented | ? |
| but-fit/diarizen-wavlm-base-s80-md | diarization | ? | DiariZen | ? | ? | ? | ? | documented | ? |
| but-fit/diarizen-wavlm-large-s80-md | diarization | ? | DiariZen | ? | ? | ? | ? | documented | ? |
| diarizers-community/diarizationlm-gemma-4-e4b-v2 | diarization | ? | Transformers, GGUF (mradermacher) | ? | ? | ? | ? | documented | ? |
| google/diarizationlm-8b-fisher-v2 | diarization | gpu-workstation | Transformers, GGUF | ? | ? | ? | ? | documented | ? |
| k2-fsa/sherpa-onnx-speaker-diarization | diarization | phone-low / phone-mid / laptop-cpu / browser | sherpa-onnx (C/C++/Python/Kotlin/Swift/Dart/Go/Rust/C#/WASM) | ? | ? | ? | int8 | documented | ? |
| nvidia/diar_sortformer_4spk-v1 | diarization | gpu-workstation | NeMo | ? | ? | ? | ? | documented | ? |
| nvidia/diar_streaming_sortformer_4spk-v2 | diarization | ? | NeMo, FluidAudio CoreML | ? | ? | ? | ? | documented | ? |
| nvidia/diar_streaming_sortformer_4spk-v2.1 | diarization | gpu-workstation / apple-silicon / phone (CoreML) | NeMo, FluidAudio CoreML (V2/V3), Argmax SpeakerKit, GGUF/MLX/ONNX com… | ? | ? | ? | ? | documented | None after download |
| nvidia/nemo-clustering-msdd | diarization | gpu-workstation / server | NeMo | ? | ? | ? | ? | documented | ? |
| nvidia/nemotron-3-diarization | diarization | gpu-workstation / server / apple-silicon (via Cor… | NeMo Framework 3.0 (PyTorch), Hugging Face Transformers (from source)… | ? | ? | ? | ? | documented | None after download (ungated per HF listing; not re-verifie… |
| picovoice/falcon | diarization | phone-low / phone-mid / laptop-cpu (Linux, macOS,… | Picovoice Falcon SDK (AccessKey required) | ? | 0.1 | ? | ? | documented | Online AccessKey validation against Picovoice licence serve… |
| pyannote/speaker-diarization-3.1 | diarization | laptop-cpu / gpu-workstation / server | pyannote.audio 3.1+, FluidAudio (streaming adaptation), Argmax Speake… | ? | ? | ? | ? | documented | Gated HF download |
| pyannote/speaker-diarization-community-1 | diarization | laptop-cpu / apple-silicon / gpu-workstation / se… | pyannote.audio (PyTorch CPU/GPU), FluidAudio CoreML/ANE, Argmax Speak… | ? | ? | ? | ? | documented | Gated HF download (token + accept conditions) once; offline… |
| revai/reverb-diarization-v2 | diarization | ? | pyannote.audio, sherpa-onnx (reverb diarization v1 segmentation, same… | ? | ? | ? | ? | documented | ? |
| narcotic-sh/senko | diarization | laptop-cpu / apple-silicon / gpu-workstation | PyTorch, CoreML (FluidAudio segmentation on Mac), RAPIDS GPU clusteri… | ? | ? | ? | ? | documented | ? |
| speechbrain/ecapa-sc-ami | diarization | laptop-cpu / gpu-workstation / server | SpeechBrain (PyTorch) | 89 | ? | ? | ? | documented | One-time download of speechbrain/spkrec-ecapa-voxceleb; rec… |
| juanmc2005/diart | diarization | ? | PyTorch, ONNX embeddings | ? | ? | ? | ? | documented | ? |
| fluidinference/ls-eend-coreml | diarization | apple-silicon / phone (CoreML) | FluidAudio CoreML (CPU/ANE), ONNX community | ? | ? | ? | ? | documented | ? |
| qwen/qwen3-forcedaligner-0.6b | alignment | gpu-workstation | PyTorch / Transformers (Qwen3-ASR toolkit) | ? | ? | ? | ? | documented | Model download |
| jianfch/stable-ts | alignment | laptop-cpu | openai-whisper, faster-whisper, HF Transformers, MLX | ? | ? | ? | ? | documented | Model download |
| linto-ai/whisper-timestamped | alignment | laptop-cpu | openai-whisper, HF Transformers | ? | ? | ? | ? | documented | Model download |
| mahmoudashraf97/ctc-forced-aligner | alignment | laptop-cpu | PyTorch, HF Transformers | ? | ? | ? | ? | documented | Model download |
| montrealcorpustools/montreal-forced-aligner | alignment | laptop-cpu | conda-forge (Kaldi) | ? | ? | ? | ? | documented | Model download |
| nvidia/nemo-forced-aligner | alignment | gpu-workstation | NeMo | ? | ? | ? | ? | documented | Model download |
| torchaudio/mms_fa | alignment | laptop-cpu | torchaudio | ? | ? | ? | ? | documented | Model download |
| lowerquality/gentle | alignment | laptop-cpu | Kaldi | ? | ? | ? | ? | unknown | ? |
| funasr/fsmn-vad | vad | laptop-cpu | FunASR | ? | ? | ? | ? | documented | Model download |
| fireredteam/fireredvad | vad | laptop-cpu | Python (pip fireredvad), NCNN | 2.2 | ? | ? | ? | documented | Model download |
| nvidia/frame_vad_multilingual_marblenet_v2.0 | vad | gpu-workstation | NeMo, PyTorch, ONNX Runtime (CPU EP shown) | ? | ? | ? | ? | documented | Model download from HF |
| picovoice/cobra | vad | phone-low | C, Python, Node.js, .NET, Android, iOS, WASM | ? | ? | ? | ? | documented | AccessKey validation against Picovoice account limits |
| pyannote/segmentation-3.0 | vad | laptop-cpu | pyannote.audio 3.4.x (vendor 'Legacy' collection); loading on 4.x not… | ? | ? | ? | ? | documented | Gated HF download needs token |
| snakers4/silero-vad | vad | laptop-cpu | PyTorch JIT, ONNX Runtime, tinygrad (16k only) | 2.2 | ? | ? | ? | documented | pip install; weights bundled in package |
| ten-framework/ten-vad | vad | phone-low | C library, Python, Java, Go, WASM/JS, ONNX Runtime, sherpa-onnx | 0.7 | ? | ? | ? | documented | none stated |
| webrtc/webrtc-vad | vad | phone-low | C, Python (py-webrtcvad) | ? | ? | ? | ? | documented | none |
| alibabasglab/mossformer2_se_48k | preprocessing | gpu-workstation | ClearerVoice-Studio (pip clearvoice) | ? | ? | ? | ? | documented | Model download |
| asteroid-team/asteroid | preprocessing | gpu-workstation | PyTorch | ? | ? | ? | ? | unknown | ? |
| desh2608/gss | preprocessing | gpu-workstation | CuPy (CUDA) | ? | ? | ? | ? | documented | none |
| rikorose/deepfilternet | preprocessing | laptop-cpu | Rust libDF, deep-filter binary, Python, LADSPA (PipeWire) | ? | ? | ? | ? | documented | none |
| krisp/voice-sdk | preprocessing | phone-mid | C, Python, Node.js, Go, Rust, JS/WASM, iOS, Android, LiveKit, Pipecat | ? | ? | ? | ? | unknown | ? |
| facebookresearch/demucs | preprocessing | gpu-workstation | PyTorch | ? | ? | ? | ? | documented | none |
| facebookresearch/denoiser | preprocessing | laptop-cpu | PyTorch | ? | ? | ? | ? | documented | none |
| nvidia/afx-sdk | preprocessing | gpu-workstation | AFX SDK (Windows x64/ARM64), AFX SDK Linux (server/containers) | ? | ? | ? | ? | unknown | ? |
| fgnt/nara_wpe | preprocessing | laptop-cpu | NumPy, TensorFlow 1.12 | ? | ? | ? | ? | documented | none |
| pyannote/speech-separation-ami-1.0 | preprocessing | gpu-workstation | pyannote.audio[separation]==3.3.2 | ? | ? | ? | ? | documented | Gated HF download needs token |
| resemble-ai/resemble-enhance | preprocessing | gpu-workstation | PyTorch | ? | ? | ? | ? | documented | Model download |
| speechbrain/sepformer-wham16k-enhancement | preprocessing | gpu-workstation | SpeechBrain | ? | ? | ? | ? | documented | Model download |
| speechbrain/sepformer-whamr | preprocessing | gpu-workstation | SpeechBrain | ? | ? | ? | ? | documented | Model download |
| webrtc/aec3 | preprocessing | phone-low | WebRTC native C++ | ? | ? | ? | ? | documented | none |
| xiaobin-rong/gtcrn | preprocessing | laptop-cpu | PyTorch, streaming version | ? | ? | ? | ? | documented | none |
| xiph/speexdsp | preprocessing | phone-low | C library | ? | ? | ? | ? | documented | none |
| xiph/rnnoise | preprocessing | laptop-cpu | C library | ? | ? | ? | ? | documented | none |

## Limitations and open questions

**Limits of the evidence**

- **No independent device evidence.** Every phone, laptop, Apple, GPU and server figure is Tier C or Tier B, and most are vendor-run. The programme ran no device test and measured nothing.
- **Battery and thermal evidence is missing for phones.** There is no battery-per-hour figure and no throttling curve for any phone runtime. The only proxies are Jetson energy, Argmax's Apple ANE power, and the VoxNexus decode cap.
- **Quantised NPU accuracy is unknown.** Qualcomm w8a16 and "mixed" cards report no WER. Simulated w8a8 and w4a16 results (Q11, Q12) are not on-device.
- **No hour-long on-device runs** on phones. The only one-hour run is on an M5 Pro Mac (Earnings-22 concatenation).
- **Modern models lack phone measurements**: Canary, Granite Speech, Voxtral (including Realtime) and Kyutai.
- **Browser runtimes are unmeasured**: no Transformers.js WASM or WebGPU throughput or memory figure was found.
- **OS engines lack published accuracy or latency** for SpeechTranscriber, DictationTranscriber and ML Kit GenAI.

**Results to check (reported, not changed here)**

1. **Granite Speech 5.0 470M TurboCTC** (mobile, desktop, server boards): the primary-source URL in the generated board is `CohereLabs/cohere-transcribe-2.0`, not a Granite page. The record's own source should be checked.
2. **"Whisper large-v2 (OpenAI API whisper-1)"** (server board, rank 20): the row name combines open weights (`openai/whisper-large-v2`) with a hosted API name. The brief records the OpenAI whisper-1 and gpt-4o-transcribe family shutdown on 2027-02-26. Confirm which route the score uses. The no-AA variant moves this row from 20 to 5.
3. **Moonshine Base accuracy** (mobile and desktop boards): the accuracy criterion cites B-WS08-308, which is a **simulated w8a8** Open ASR WER (10.09%, no device). The float baseline in the same paper is 9.99%. Confirm whether the criterion should use a simulated quantised figure at all.
4. **Phonon-2 speed on the mobile board** (speed 10.0, B-WS08-068): the cited benchmark is an Apple M5 Pro RTFx for a 60 min file (480x). The catalogue states "no phone benchmark on the card". The phone-deployment speed rank therefore rests on laptop evidence.
5. **Moonshine Base speed** (mobile board, B-WS08-375): the phone RTF is for the Moonshine Base-EN v2 sherpa-onnx export. WS08 audit item ID-10 records that its lineage to `moonshine-ai/moonshine-base` is unverified, and the row may belong to a different record.
6. **B-WS08-185** lists `kyutai/stt-2.6b-en` as the model, but WS08 §3.6.2 says the source does not name the model. Treat the Kyutai model as unknown.
7. **Realtime board shortfall** (lb-local-realtime): 7 ranked against a target of 10, as stated on the board. Not changed here.

**Open evidence items carried into this section (not resolved by assumption)**

| Item | Device-layer effect | Status |
|---|---|---|
| COM-F07, Sortformer Core ML weights (cc-by-4.0 tag vs NVIDIA OML) | Apple on-device diarisation (FluidAudio) | Unresolved; needs per-file licences from FluidInference (C16) |
| COM-F17, FlexML runtime and AMD `.rai` caches | AMD NPU path in whisper.cpp (VitisAI) | Not Independently Verified; treat as user-installed |
| COM-F18, QAIRT runtime terms and QNN plugin telemetry | Snapdragon NPU deployment | Terms unverified; plugin telemetry Not Independently Verified |
| C17, Bark 3.0 upstream CC-BY-NC-4.0 vs CC-BY-4.0 conversion | FluidAudio Bark artefact | Use the upstream non-commercial licence; the change date is unknown |
| VoxNexus registration licence; Moonshine Community License | Phone-class models (entry phones) | Commercial use needs registration; attribution duties apply |
| Argmax Pro 30-day online licence check | Commercial on-device iOS SDK | Documented; offline only on Enterprise |
| ML Kit GenAI Additional Terms (18+; beta; metrics to Google) | Android on-device speech | Disclose; not for under-18 users |
| NVIDIA Riva / Speech NIM licensing and licence-check behaviour | Server and self-hosted NVIDIA stacks | Gap. build.nvidia.com was blocked during verification (not re-verified) |
| pyannote 4.x default telemetry | WhisperX and local diarisation | Not assessed by WS08 and not re-verified here |
| Alibaba qwen3-asr hosted route goes offline 2027-03-01 (purchases stop 2026-12-30) | Hosted route only; local-weight status not assessed here | Lifecycle to confirm before relying on any hosted Qwen3-ASR route |
| ModelScope (`modelscope.cn`) blocked during verification | FunASR and Paraformer downloads from ModelScope | Not re-verified; Hugging Face mirrors were used where listed |

**Not in this section**: the two-stage written-report review (spec §17), which was not run on this section; and all cloud-route, pricing and lifecycle decisions (§03, §05 and §12).

## Sources used

- **Device, runtime and quantisation evidence (WS08, Tier B/C):** S-WS08-002 (whisper.cpp v1.9.6), S-WS02-010 (whisper.cpp README, memory table), S-WS08-004 (CTranslate2), S-WS02-011 (faster-whisper README), S-WS08-005, S-WS08-006, S-WS08-058 (Argmax, WhisperKit paper), S-WS02-022, S-WS08-069, S-WS08-070, S-WS08-071, S-WS05-032 (FluidAudio), S-WS08-010, S-WS08-011, S-WS08-093, S-WS08-102, S-WS02-025 (sherpa-onnx), S-WS08-015, S-WS08-017, S-WS08-060 (llama.cpp, MLX, mlx-audio), S-WS08-020, S-WS08-083 (Transformers.js), S-WS08-021, S-WS08-090 (LiteRT-LM), S-WS08-023 (GenieX), S-WS08-028, S-WS08-039, S-WS08-040, S-WS08-041 (ExecuTorch), S-WS08-029, S-WS08-043, S-WS08-044 (ONNX Runtime and EPs), S-WS08-030, S-WS08-059, S-WS08-061 (vLLM, TensorRT-LLM), S-WS08-031, S-WS08-042 (OpenVINO), S-WS08-032, S-WS08-024 to S-WS08-027, S-WS08-062, S-WS08-064 to S-WS08-068 (Qualcomm AI Hub cards and release), S-WS08-038, S-WS08-088 (AMD Ryzen AI), S-WS08-045 (NNAPI), S-WS08-046, S-WS08-047, S-WS02-068, S-WS02-069 (Apple speech APIs), S-WS02-070, S-WS02-071 (Android speech APIs), S-WS08-096 (Phonon-2 card), S-WS08-097 (Parakeet EOU card), S-WS08-099, S-WS08-103, S-WS05-006 (Sortformer), S-WS08-100 (FunASR Paraformer card), S-WS08-101 (Zipformer Chinese-English checkpoint, Tier D), S-WS08-079 (Bark 3.0 card), S-WS08-057, S-WS08-094 (VoxNexus paper and licence), S-WS08-091 (Moonshine licence), S-WS08-098, S-WS02-097 (Cactus), S-WS08-053 (Microsoft ONNX streaming port), S-WS08-054 (Edge-ASR), S-WS08-051, S-WS08-052 (quantisation studies), S-WS08-018, S-WS08-034 (Tier D: lightning-whisper-mlx, ANEForge), S-WS05-033 (WhisperX), S-WS08-089, S-WS08-090 (TensorRT-LLM and LiteRT-LM licences), S-WS08-086 (Argmax pricing), S-WS08-035 (insanely-fast-whisper).
- **Telemetry, licence and terms:** S-WS08-072 (ONNX Runtime Privacy.md), S-WS08-073 (onnx-asr privacy), S-WS08-076 (vLLM envs), S-WS02-094 (vLLM usage stats), S-WS08-077 (OpenVINO telemetry), S-WS02-096 (Hugging Face Hub environment variables), S-WS08-085 (ML Kit terms and privacy), S-WS02-098 (ML Kit GenAI additional terms), S-WS02-064 (Vosk models page), S-WS02-080 (onnx-asr benchmarks, Tier D).
- **Local boards and catalogue (internal):** `drafts/generated/lb-local-mobile.md`, `lb-local-desktop.md`, `lb-local-server.md`, `lb-local-realtime.md`, `matrix-devices.md`; `data/model-catalog.json` (209 local records); `data/model-benchmarks.csv` and `data/partials/WS08-benchmarks.csv` (benchmark IDs B-WS08-…); `workstreams/WS08-edge-runtimes.md` and `workstreams/WS10-audit/WS08.md`; `data/reconcile/identity-and-conflicts-summary.md` §5.
