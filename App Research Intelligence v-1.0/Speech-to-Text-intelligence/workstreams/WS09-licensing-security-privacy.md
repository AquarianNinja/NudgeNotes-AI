# WS09 — Licensing, Security and Privacy

> **Not legal advice.** This report records what public licence texts, terms of service and technical
> documentation said when they were accessed on 2026-12-12 and 2026-12-13. It is research input for
> qualified counsel, not a legal opinion. Licences and terms change without notice, so re-check each one
> before you decide.

**Status:** complete for this pass (2026-12-13).
**Outputs:** this report; `data/partials/WS09-licenses.csv` (164 records: 163 original, plus 2 added by the WS10
audit (rows 164-165), minus 1 duplicate merged by the WS10 audit (row 138 into row 139); the §3.6 matrix keeps
numbers 1-165 with 138 as a "merged" placeholder); `data/partials/WS09-sources.csv` (268 original source rows,
267 distinct documents because S-WS09-016 duplicates S-WS09-059, plus those added by the WS10 audit from
S-WS09-418).
**WS10 audit (2026-12-13):** corrections from the independent audit are marked "WS10" in the text and in the CSV
notes. The disposition log is `workstreams/WS10-audit/WS09.md`. This workstream produces no performance data, so there is no
`WS09-benchmarks.csv` (0 benchmark rows) and no `WS09-models.json`. The licence records are in the licences CSV.

---

## 1. Scope and method

### 1.1 Questions covered

| Agent 09 item (spec §06) | Where answered |
|---|---|
| Model weight licences, source code licences, commercial use, redistribution, attribution | §3.1–§3.3, §3.6 (full matrix) |
| Gated model access | §3.4 |
| Training-data-derived restrictions | §3.5 |
| Open source vs open-weight | §3.3 |
| API terms of service (incl. BYOK-relevant clauses) | §3.7, §3.8 |
| Audio privacy, data retention and deletion | §3.7, §3.10 |
| Speaker embedding privacy (biometrics) | §3.9 |
| Credential security (BYOK) | §3.8, §3.11 |
| Telemetry | §3.12 |
| Offline guarantees and runtime internet dependencies | §3.13 |
| Supply-chain security | §3.14 |

### 1.2 What was done (read-only, published evidence only)

- **Hugging Face Hub API** (`https://huggingface.co/api/models/<repo>`): I pulled metadata for 139 speech-related
  repos. For each one I recorded the licence tag, `license_name`/`license_link`, gating flag, file list (to
  identify formats such as pickle `.pt`/`.bin`/`.nemo`/`.ckpt` or safetensors/ONNX/ggml) and the commit SHA. The
  SHA is in each model-card source title in `WS09-sources.csv` so the observation can be pinned.
- **I read these licence texts in full or in the relevant clauses:** NVIDIA Open Model License (S-WS09-001),
  OpenMDW-1.1 (S-WS09-002), the Moonshine LICENSE (S-WS09-003), FunASR MODEL_LICENSE v1.1 (S-WS09-004), CC BY 4.0
  legal code (S-WS09-020), Picovoice Terms (S-WS09-021), Argmax LICENSE_NOTICE (S-WS09-025), HAI-DEF Terms
  (S-WS09-026), LFM Open License v1.0 (S-WS09-028), Qwen Research License (S-WS09-029), Meta Llama 3 Community
  License (S-WS09-081) and the Covo-Audio licence (S-WS09-082).
- **Code licences:** I fetched LICENSE/COPYING files from `raw.githubusercontent.com` for 47 repositories
  (S-WS09-030…079; IDs 034, 044 and 048 are unused because those fetches failed). The files for `ibm-granite/granite-speech-models`, `MoonshotAI/Kimi-Audio` and
  `kotoba-tech/kotoba-whisper` could not be retrieved (404 or timeout).
- **Cloud provider terms and documentation** for 18 providers (S-WS09-300…330), fetched with WebFetch or curl.
- **Law texts:** GDPR Art. 9, EU AI Act Art. 5, Illinois BIPA §§10/15/20 and Texas Bus. & Com. Code §503.001
  (S-WS09-400…405). These are secondary reproductions, because the primary sites failed: ilga.gov refused the
  connection and statutes.capitol.texas.gov renders only in JavaScript. WS10 audit: the Texas row now also cites
  the enrolled text and bill history of Texas HB 149 (TRAIGA) from capitol.texas.gov, which are primary sources
  (S-WS09-424, S-WS09-425).
- **Platform security documentation:** Apple Keychain (through Apple's documentation JSON endpoint), AndroidX
  Security, Microsoft DPAPI, Electron safeStorage, OWASP and Hugging Face pickle scanning (S-WS09-406…414).
- **Published source code read (not executed):** the pyannote.audio telemetry and checkpoint loading, WhisperX,
  openai-whisper, faster-whisper, PyTorch `torch.load` defaults and the NeMo restore path (S-WS09-008…019,
  S-WS09-415…417).

### 1.3 Evidence tiers

- **Tier C:** licences, terms, model cards and provider documentation. Most sources are Tier C.
- **Tier B:** source code read to establish behaviour (telemetry defaults, download calls, `weights_only` flags).
  These files can be checked independently of vendor claims.
- **Law texts:** recorded as Tier C and flagged as secondary reproductions.
- **No Tier A evidence:** nothing was run, installed, tested or audited.

### 1.4 Verdict scale used in `WS09-licenses.csv`

| Verdict | Meaning (for a commercial, closed-source meeting-notes app that bundles or downloads the component) |
|---|---|
| **Cleared** | The weights are under MIT, Apache-2.0, BSD or OpenMDW-1.1, confirmed on the card or a LICENSE file, and the code licence is one of those too **or was not verified** (wording corrected by the WS10 audit, WS09-N-07: the pre-audit text said "weights and code", which 13 Cleared rows do not meet). Commercial use and redistribution of the weights (in the app binary or from your own CDN) need only the standard licence and notice retention. The 13 rows Cleared on the weights licence alone, with the code licence Not Independently Verified, are `kotoba-tech/kotoba-whisper-v2.2`, six `ibm-granite` speech rows (granite-speech-3.3-2b / 3.3-8b / 4.0-1b-speech / 4.1-2b / 5.0-2b / 5.0-470m-turboctc), `qwen/qwen2-audio-7b-instruct`, `google/gemma-4-e4b-it`, `google/gemma-4-e2b-it`, `coherelabs/cohere-transcribe-2.0`, `coherelabs/cohere-transcribe-2.0-nano` and `fluidinference/silero-vad-coreml`; `openbmb/minicpm-o-4_5` rests on a README statement with its LICENSE file not fetched. **If you ship or run code from those repos (in-repo modelling code, §3.14), check its licence first.** |
| **Cleared-with-conditions** | Commercial use and redistribution are allowed, but there is an obligation or risk that needs product or legal action: CC BY attribution and the technological-measures clause, NVIDIA OML notice and termination terms, a gate on automated download, pickle-only formats, inconsistent metadata, or a base-LLM licence dependency. |
| **Restricted** | Commercial use is allowed only within limits: a revenue or user threshold, registration, a paid or proprietary licence, or use-policy restrictions that must be passed on to end users. |
| **Not permitted** | Non-commercial, research-only or academic-only licence. |
| **Unknown** | The licence text could not be read, or the metadata conflicts and cannot be resolved. |

### 1.5 Limits of the method

- **No web search.** The WebSearch tool failed with a provider error throughout the session. Discovery relied on
  Hugging Face organisation listings, direct repo lookups and provider documentation sites, so models published
  outside those channels may be missing.
- **Partial organisation listings.** GitHub REST API calls hung, so code licences came from raw files. Very large
  Hugging Face organisation listings were truncated at the API page limit (200–300 entries).
- **Unreachable pages:** Fireworks AI data pages (HTTP 503 and connection failures), the Gemma 4 licence page and
  llama.com (503; WS10 audit: the Gemma 4 licence text was read on 2026-12-13, see C-08), pyannoteAI terms (404 at the URL tried; WS10 audit: found at `pyannote.ai/terms-of-use` and read on 2026-12-13, §3.7), Speechmatics retention pages and ilga.gov. These are listed in §5.
  **WS10 audit:** the Fireworks "HTTP 503" responses are the research environment's corporate web-filter block
  page, not a Fireworks outage; the same filter blocked Deepgram, Mistral help, Sarvam, Together, dev.meta.ai and
  ai.google.dev during the audit. Treat these as unreachable from this environment, not as provider facts.
  Speechmatics retention is resolved (§3.7).
- **What "verified" means here.** "Verified" means the statement appeared on the cited live page on the access
  date. Whether a model actually runs offline was not executed or measured.

---

## 2. Discovery log

### 2.1 Search channels

| Channel | Coverage | Result |
|---|---|---|
| HF organisation listings (`/api/models?author=`) | 53 organisations, about 4,500 repo entries listed (4,494 as counted; WS10 audit: a point-in-time count over listings truncated at the API page limit, and the organisation list and per-org counts were not recorded, so the figure cannot be reproduced) | Speech-relevant repos were screened by name and pipeline tag. 139 were examined in detail. |
| Direct HF lookups | Known IDs from the assignment list, plus siblings found in cards (variants, `-nc`, conversions) | Included in the 139 |
| GitHub raw LICENSE files | 50 repos attempted | 47 retrieved, 3 not retrievable |
| Provider legal and docs sites | 18 cloud providers plus Picovoice, Argmax and pyannoteAI | 17 providers had usable pages. Fireworks was not retrievable (WS10 audit: blocked by the research environment's web filter, not a provider outage). pyannoteAI ToS returned 404 at the URL tried (WS10 audit: the terms are live at `pyannote.ai/terms-of-use`, S-WS09-426). |

These organisation listings returned no models: CohereForAI (Cohere models are now under CohereLabs),
UsefulSensors (Moonshine models are under moonshine-ai), deepgram, iic, nyrahealth (the API redirects to
nyralabs), revdotcom (models are under Revai), snakers4 (an ONNX copy of Silero VAD under onnx-community was used)
and speechmatics.

### 2.2 Candidates examined by family

The full list with verdicts is in §3.6. Every candidate has one row in `WS09-licenses.csv` except two conversions
kept only as supporting evidence (`FunAudioLLM/SenseVoiceSmall-GGUF` and `kotoba-tech/kotoba-whisper-v2.0-faster`).

| Family | Repos or components examined | Notes |
|---|---|---|
| OpenAI Whisper and derivatives | whisper tiny / medium.en / large-v2 / large-v3 / large-v3-turbo; distil-large-v3 / v3.5; Systran faster-whisper-large-v3; ggerganov whisper.cpp; kotoba-whisper v2.2 (+ v2.0-faster); nyralabs CrisperWhisper; BUT-FIT DiCoW v3.3; argmaxinc whisperkit-coreml; dropbox-dash faster-whisper-large-v3-turbo (WS10 audit addition) | Other Whisper sizes were not queried one by one. The openai/whisper README states that all code and weights are MIT (S-WS09-083). |
| NVIDIA NeMo ASR and diarization | 21 checkpoints: Parakeet TDT/CTC/RNNT, Canary (1B, 1B-v2, flash, 180M-flash, Qwen-2.5B), Sortformer v1 / v2 / v2.1, multitalker-parakeet-streaming, nemotron-speech-streaming, parakeet-unified, parakeet_realtime_eou, Nemotron 3.5 ASR streaming, nemotron-labs-unified-asr, Nemotron-3.5-Transcribe-30B-A4B, Nemotron-3-Diarization | NVIDIA's licences moved from CC BY → NVIDIA OML → OpenMDW-1.1 (C-03) |
| Moonshine | 9 repos (MIT streaming and English models; Community-licensed legacy non-English models) | **WS10 audit correction:** the multi-model `moonshine-ai/moonshine` repo is tagged MIT but also holds Community-licensed non-English Tiny files (`onnx/merged/tiny-{ar,ja,ko,uk,vi,zh}/`), so it is Cleared-with-conditions, not Cleared (C-14). `moonshine-streaming` bundles Agora's TEN VAD file (C-14). |
| Kyutai, Mistral, IBM, Microsoft, Cohere | Kyutai STT 2.6B-en and 1B-en_fr; Voxtral Mini 3B, Small 24B, Mini 4B Realtime 2602 and its Arabic variant; Granite Speech 3.3 / 4.0 / 4.1 / 5.0 (incl. 470M turboctc and `-nc`); Phi-4-multimodal; VibeVoice-ASR (+ streaming-7b); WavLM large / base-plus; Cohere Transcribe 03-2026, 2.0, 2.0-nano | |
| Chinese labs | Qwen3-ASR (1.7B, 0.6B), Qwen3-ForcedAligner, Qwen2-Audio, Qwen2.5-Omni 7B and 3B, Qwen3-Omni-30B-A3B; SenseVoiceSmall, Fun-ASR-Nano / MLT-Nano 2512, FunASR paraformer-zh / en, fsmn-vad, campplus; FireRedASR AED-L / LLM-L, FireRedASR2 AED / LLM, FireRedVAD; Dolphin base / small; Kimi-Audio-7B-Instruct; MiMo-V2.5-ASR, MiMo-Audio-7B; Step-Audio-2-mini; GLM-ASR-Nano-2512; MiniCPM-o 4.5; Tencent Covo-Audio-Chat | |
| Meta, Google, Liquid, Sarvam, AI4Bharat, ESPnet, Vosk, Rev | omniASR LLM-7B and CTC-1B; MMS-1b-all, MMS-300m, Seamless M4T v2; Gemma 4 E2B / E4B, Gemma 3n E4B, MedASR; LFM2-Audio-1.5B, LFM3-Audio-2B; Shuka-1; indic-conformer-600m-multilingual, IndicConformer, indic-seamless; OWSM v4 medium and CTC; vosk-model-ru; Reverb ASR and diarization v1 / v2 | |
| Diarization, embedding and VAD weights | pyannote segmentation-3.0, speaker-diarization-3.1, community-1 (+ cloud), precision, wespeaker-resnet34-LM, brouhaha; DiariZen (3 WavLM checkpoints + meeting-base); SpeechBrain ECAPA / ResNet / VAD-CRDNN; WeSpeaker ResNet34 / ResNet221-LM / ResNet34-LM; Silero VAD (ONNX, Core ML); FluidInference Core ML conversions; sherpa-onnx pyannote ONNX; Argmax WhisperKit Pro / SpeakerKit Pro; TEN VAD (added by the WS10 audit: bundled inside `moonshine-streaming`) | |
| Runtimes and libraries (code licences) | NeMo, openai-whisper, whisper.cpp, CTranslate2, faster-whisper, WhisperKit / argmax-oss-swift (one renamed repo, merged into one record by the WS10 audit), sherpa-onnx, ONNX Runtime, MLX, Transformers.js, FluidAudio, WhisperX, pyannote.audio, DiariZen, SpeechBrain, WeSpeaker, 3D-Speaker, FunASR, Vosk, Silero VAD, DeepFilterNet, RNNoise, Omnilingual ASR, mistral-common; Picovoice SDK | |
| Cloud APIs (Part 2) | OpenAI, Gemini API, Google Cloud STT, AWS Transcribe, Azure Speech, Deepgram, AssemblyAI, Speechmatics, Gladia, ElevenLabs, Rev.ai, Soniox, Mistral, Groq, Fireworks, Together, Alibaba Model Studio, Sarvam | |

**Recent releases found beyond the assignment list** (the HF `lastModified` dates are in WS09-sources.csv):
- **NVIDIA:** Nemotron 3.5 ASR streaming 0.6B, Nemotron-3.5-Transcribe-30B-A4B, Nemotron-3-Diarization,
  nemotron-labs-unified-asr, parakeet-unified-en, multitalker-parakeet-streaming and parakeet_realtime_eou.
- **Other vendors:** Cohere Transcribe (03-2026, 2.0, 2.0-nano), VibeVoice-ASR, Qwen3-ASR, Fun-ASR-Nano-2512,
  FireRedASR2 and FireRedVAD, GLM-ASR-Nano-2512, MiMo-V2.5-ASR, Granite Speech 5.0, Gemma 4 E2B/E4B (audio input),
  LFM3-Audio, Voxtral Mini 4B Realtime 2602 (and Arabic), Omnilingual ASR, Moonshine streaming, MiniCPM-o 4.5,
  DiCoW v3.3, MedASR, Covo-Audio-Chat and Reverb.

**Successors, mirrors and renames found by the WS10 audit (2026-12-13).** Screened from live HF metadata and
cards. Only `dropbox-dash/faster-whisper-large-v3-turbo` was given a matrix row (row 165); the others have no row
because their licence text was not read, and they are not commercially cleared by this report.

- **CrisperWhisper 2.0** (`nyralabs/CrisperWhisper2.0_turbo`, `_small`, `_medium`, `_large`, created 2026-07-15):
  `license_name: nyra-health-non-commercial-research`. The v1 card (row 11) is marked deprecated and points to
  2.0. The `_pro` variants are gated (manual) and their licence was not read (S-WS09-431). Avoid conclusion
  unchanged.
- **Indic-Transcribe** (`bodhan-ai/indic-transcribe-core`, `bodhan-ai/indic-transcribe-flex`; gated auto; base
  `nvidia/canary-1b-v2`; 25 languages): the AI4Bharat cards (rows 85, 87) now recommend it. Licence: "Indic Open
  Model License v1.0", per the card's plain-language summary: credit, share-alike for distributed or hosted
  derivatives, Bodhan AI's written sign-off before hosting it as an API for others, use restrictions, and a
  separate commercial licence above 500M MAU or US$250M revenue; the base model's own terms also apply
  (S-WS09-433). The full licence text is behind the gate and is **Not Independently Verified**. On the summary
  alone it would be Restricted (use-policy and threshold terms, §1.4), not Cleared.
- **Dolphin mirrors:** the DataoceanAI cards (rows 77-78) name `DataoceanAI1` as the maintainer's
  organisation repository for the same files. `DataoceanAI1` also lists 2026-05 Chinese-dialect models
  (`dolphi-cn-dialect-small` (sic), `dolphin-cn-dialect-small-streaming`, `-small-prompt`, `-base`,
  `-base-streaming`), all tagged Apache-2.0; cards not read (S-WS09-434).
- **faster-whisper turbo:** see §3.13 (row 165, S-WS09-429).

### 2.3 Rejected or not assessed

| Candidate or category | Reason |
|---|---|
| TTS, voice-cloning and voice-agent-only repos in the same listings (e.g. nari-labs) | Out of scope: no ASR, diarization or preprocessing function |
| tencent/Universal_Audio_Tokenizer, tencent/Unified_Audio_Schema | Tokenizer and schema artefacts, not recognisers |
| ByteDance-Seed, bytedance-research, baidu, ufal listings | No speech-recognition weights matched the screen. Not exhaustive. |
| GGUF, ONNX, MLX and Core ML conversions | Given their own row only when the licence tag or format differs from upstream (e.g. SenseVoiceSmall-GGUF tag, FluidInference Core ML, sherpa-onnx pyannote) |
| ModelScope-only weights (e.g. 3D-Speaker CAM++ variants on ModelScope) | Not reachable through HF metadata. CAM++ is covered through `funasr/campplus`. Gap (§5). |
| Vosk language models other than `vosk-model-ru` | Distributed from alphacephei.com with per-model licences, which were not checked. Gap. |
| Proprietary ASR APIs (e.g. `deepgram/nova-3`, `openai/gpt-4o-transcribe`) | No weights. Their terms are covered in Part 2 (§3.7). Model identity and availability belong to other workstreams. |

---

## 3. Findings

### 3.1 Licence landscape — summary

| Verdict | Rows | of which runtime/library rows |
|---|---|---|
| Cleared | 71 | 24 |
| Cleared-with-conditions | 59 | 0 |
| Restricted | 14 | 0 |
| Not permitted | 13 | 0 |
| Unknown | 7 | 0 |
| **Total** | **164** | **24** |

*WS10 audit: tallies recomputed from the corrected `WS09-licenses.csv`. Pre-audit values were 73 Cleared,
57 Cleared-with-conditions, 11 Restricted, 13 Not permitted, 9 Unknown (163 rows). Changes so far: WS09-ID-01
(`moonshine-ai/moonshine` Cleared → Cleared-with-conditions); WS09-ID-02 (`moonshine-ai/moonshine-streaming`
Cleared → Cleared-with-conditions; new row 164 `ten-framework/ten-vad`, Restricted); WS09-N-01 (WeSpeaker
resnet34 and resnet221-LM Cleared → Cleared-with-conditions); WS09-COM-11 (Gemma 4 E2B / E4B Cleared-with-conditions
→ Cleared); WS09-COM-17 (pyannoteAI `speaker-diarization-precision` and `speaker-diarization-community-1-cloud`
Unknown → Restricted). Pass B (minor findings): WS09-ID-09 merged the duplicate `argmaxinc/whisperkit` runtime
row into `argmaxinc/argmax-oss-swift` (Cleared −1, runtime rows 25 → 24) and WS09-ID-05 added row 165
`dropbox-dash/faster-whisper-large-v3-turbo` (Cleared +1), so the verdict totals are unchanged at 164 records.*

Weights-licence families across the rows:

| Weights licence family | Rows |
|---|---|
| Apache-2.0 | 42 |
| MIT (incl. WS10 addition row 165) | 26 |
| MIT + Moonshine AI Community License (mixed repo, WS10 / C-14) | 1 |
| n/a - runtime/library (code licence only; WS10 merge of rows 138/139) | 24 |
| CC BY 4.0 (incl. 2 Apache-tagged WeSpeaker conflicts, WS10 / C-10) | 22 |
| CC BY-NC 4.0 | 10 |
| NVIDIA Open Model License | 5 |
| FunASR Model License (incl. Apache-tagged conflicts) | 5 |
| OpenMDW-1.1 | 4 |
| Moonshine AI Community License | 3 |
| Proprietary service / SDK | 3 |
| No licence declared | 3 |
| 'other' (text behind gate) | 3 |
| LFM Open License v1.0 | 2 |
| Argmax proprietary | 2 |
| CC BY-NC-SA 4.0 | 1 |
| Qwen Research License | 1 |
| Gemma Terms | 1 |
| HAI-DEF Terms | 1 |
| OpenRAIL | 1 |
| CC BY 4.0 (scoped NOTICE) | 1 |
| Llama 3 Community License | 1 |
| Covo-Audio Terms (academic only) | 1 |
| TEN VAD Open Source License (Apache-2.0 + Agora conditions; WS10 addition) | 1 |

**Commercially clear options by function.** This table covers licence only. Accuracy and fit are other
workstreams' remit.

| Function | Cleared (MIT, Apache or OpenMDW) | Cleared-with-conditions (main condition) | Avoid for commercial use |
|---|---|---|---|
| Batch ASR (English or multilingual) | Whisper large-v3 / turbo, distil-whisper, Granite Speech 3.3–5.0, Voxtral 3B / 24B / Realtime, Qwen3-ASR, VibeVoice-ASR, Phi-4-MM, Cohere Transcribe 2.0 / 2.0-nano, GLM-ASR-Nano, MiMo-V2.5-ASR, Qwen3-Omni, Qwen2-Audio, Gemma 4 E2B / E4B (WS10: licence page read, plain Apache-2.0; C-08) | Nemotron-3.5-Transcribe-30B (OpenMDW, but third-party notices and an unread base-model licence), Parakeet TDT v2 / v3 and Canary 1B-v2 / flash / Qwen (CC BY), Kyutai STT (CC BY), Omnilingual ASR (pickle `.pt`), FireRedASR(2) and Dolphin (format and base LLM), SenseVoice / Paraformer (FunASR licence) | canary-1b, CrisperWhisper, MMS, Seamless, indic-seamless, Qwen2.5-Omni-3B, granite-…-turboctc-nc, Covo-Audio, DiariZen weights |
| Streaming ASR | Nemotron 3.5 ASR streaming 0.6B (OpenMDW), Moonshine streaming-medium / streaming-small-ja (MIT), Voxtral Mini 4B Realtime 2602 | nemotron-speech-streaming-en, parakeet-unified-en, multitalker-parakeet-streaming, parakeet_realtime_eou (NVIDIA OML); `moonshine-streaming` (MIT weights, but bundles Agora's TEN VAD `ten-vad.onnx`: exclude it; WS10) | Moonshine legacy non-English (revenue threshold) |
| Diarization | Nemotron-3-Diarization (OpenMDW) | pyannote community-1 (CC BY, gated), segmentation-3.0 (MIT, gated) + wespeaker-resnet34-LM (CC BY), Streaming Sortformer v2 (CC BY), v2.1 (NVIDIA OML) | diar_sortformer_4spk-v1, DiariZen checkpoints, Reverb diarization (licence unread) |
| Speaker embeddings | — (WS10: WeSpeaker ResNet34 / ResNet221-LM moved to the next column) | WeSpeaker ResNet34 / ResNet221-LM (ONNX; Apache-2.0 tag vs CC BY 4.0 upstream policy, so CC BY attribution applies; WS10, C-10), SpeechBrain ECAPA / ResNet (Apache, pickle `.ckpt`), campplus (licence ambiguity) | WavLM (no licence declared) |
| VAD and denoise | Silero VAD (MIT), DeepFilterNet (MIT OR Apache), RNNoise (BSD-3-Clause) | FireRedVAD (format), fsmn-vad (licence ambiguity) | brouhaha (OpenRAIL use restrictions); TEN VAD (Apache-2.0 + Agora non-compete and own-application conditions, Restricted; WS10) |
| Runtimes | whisper.cpp, CTranslate2, faster-whisper, WhisperKit (open; the repo is now `argmax-oss-swift`, WS10), sherpa-onnx, ONNX Runtime, MLX, Transformers.js, FluidAudio, NeMo, WhisperX (BSD-2), pyannote.audio (MIT), SpeechBrain, WeSpeaker, Vosk | — | WhisperKit Pro / SpeakerKit Pro and Picovoice need commercial agreements (Restricted, not prohibited). WhisperX's default fr/de/es/it alignment models (torchaudio VoxPopuli, CC BY-NC 4.0) must be replaced or disabled (WS10, §3.13). |

### 3.2 Licence classes and what they require

| Licence | OSI-approved? | Commercial | Bundle in app / own CDN | Required notices | Gotchas | Source |
|---|---|---|---|---|---|---|
| MIT | Yes | Yes | Yes | Copyright and permission notice | — | e.g. S-WS09-030 |
| Apache-2.0 | Yes | Yes | Yes | LICENSE, NOTICE (if present), mark changes | Patent-suit termination | HF cards |
| BSD-2 / BSD-3 | Yes | Yes | Yes | Reproduce notice in documentation of binary distributions | — | S-WS09-058, S-WS09-059 |
| OpenMDW-1.1 | **No**: not on OSI's approved-licence list, and `opensource.org/license/openmdw-1-1` returns 404 (checked 2026-12-13; WS10 audit, S-WS09-445) | Yes | Yes ("deal in the Model Materials without restriction") | Retain the licence copy and notices of origin | Patent and copyright suit termination. No restrictions on outputs. | S-WS09-002, S-WS09-007, S-WS09-445 |
| CC BY 4.0 | No (not a software licence) | Yes | Yes | Credit, licence link and change indication (s.3(a)), "in any reasonable manner" | s.2(a)(5)(B): you may not add terms or apply Effective Technological Measures that restrict recipients' licensed rights. Ask counsel about encrypted or DRM-wrapped model files and EULA wording that covers bundled weights. | S-WS09-020 |
| NVIDIA Open Model License (2025-10-24) | No | Yes | Yes ("any medium") | Copy of the Agreement and the Notice "Licensed by NVIDIA Corporation under the NVIDIA Open Model License" | Rights terminate automatically if guardrails are circumvented; patent and copyright suit termination; Trustworthy AI terms; revocable; Delaware law | S-WS09-001 |
| FunASR Model License v1.1 | No | Yes in text, but disclaimer says "reference and learning purposes only" | Yes, with attribution | Source, author and model name | Non-disparagement clause causes forfeiture; unilateral revisions take effect automatically; governing law left as a placeholder | S-WS09-004 |
| Meta Llama 3 Community License | No | Yes (≤700M MAU at the release date) | Yes, with Agreement copy | "Built with Meta Llama 3"; derivative model names must begin "Llama 3" | Acceptable Use Policy incorporated; California law | S-WS09-081 |
| Moonshine AI Community License | No | Only below US$1M annual revenue **and** with registration | Yes, with Agreement and Notice | "Powered by Moonshine AI" | Licence ends when the revenue threshold is crossed. The header says "non-commercial" (C-04). | S-WS09-003 |
| LFM Open License v1.0 | No | Only below US$10M annual revenue | Yes | Licence copy, change notices, NOTICE | A separate licence is needed above the threshold | S-WS09-028 |
| TEN VAD Open Source License (Agora; WS10 addition) | No (Apache-2.0 text plus extra conditions) | Yes, but only to deploy your own Application(s) for you and your direct End Users | Yes, under the same licence | Apache-2.0 notices; "Powered by ten-vad" optional | No deployment "in a way that competes with Agora's offerings" or that enables third parties to develop or deploy Applications; derivatives stay under the licence. Ships inside `moonshine-streaming` under an MIT tag (C-14). | S-WS09-418 |
| HAI-DEF Terms | No | Yes, with use restrictions | Only if the s.3.2 restrictions are passed on as enforceable terms | Notice file | Health regulatory authorisation may be required | S-WS09-026 |
| Gemma Terms, OpenRAIL | No | Yes, with use-based restrictions | Restrictions flow down | Notice | Texts not re-read in this pass, so these verdicts are provisional | HF cards |
| CC BY-NC(-SA) 4.0, Qwen Research License, Covo-Audio Terms | No | **No** | Non-commercial only | — | Covo-Audio's grant copies the MIT wording but adds "only for academic purposes". It has no HF licence tag, so tag filters miss it. | S-WS09-029, S-WS09-082 |
| Proprietary (Argmax Pro, Picovoice, pyannoteAI) | No | Under a paid agreement | Only as the contract allows | Per contract | Argmax: "Under NDA". Picovoice: AccessKey, usage reporting, no competing products or ML training. pyannoteAI (WS10 audit): personal, limited, non-exclusive licence; no resale, sub-licensing or "commercial exploitation of its personal account on the Solution with third parties"; no training similar diarization software on results; on-premises deployments must allow usage telemetry. | S-WS09-021, S-WS09-025, S-WS09-426 |

### 3.3 Open source vs open-weight

| Classification | Rows | Examples |
|---|---|---|
| OSI licence on weights | 68 | openai/whisper-tiny, openai/whisper-medium.en, openai/whisper-large-v2, openai/whisper-large-v3, openai/whisper-large-v3-turbo; WS10: dropbox-dash/faster-whisper-large-v3-turbo added |
| open-weight, permissive non-OSI | 32 | nvidia/parakeet-tdt-0.6b-v2, nvidia/parakeet-tdt-0.6b-v3, nvidia/parakeet-ctc-1.1b, nvidia/parakeet-rnnt-1.1b, nvidia/parakeet-tdt-1.1b; WS10: wespeaker resnet34 / resnet221-lm moved here (C-10) |
| OSI code (runtime/library) | 24 (WS10: argmaxinc/whisperkit merged into argmaxinc/argmax-oss-swift) | nvidia-nemo/nemo, openai/whisper (package), ggml-org/whisper.cpp, opennmt/ctranslate2, systran/faster-whisper |
| open-weight, non-commercial | 13 | nyralabs/crisperwhisper, nvidia/canary-1b, nvidia/diar_sortformer_4spk-v1, ibm-granite/granite-speech-5.0-470m-turboctc-nc, qwen/qwen2.5-omni-3b |
| open-weight, restricted | 9 | moonshine-ai/moonshine-tiny-ja, moonshine-ai/moonshine-base-zh, moonshine-ai/moonshine-es, google/gemma-3n-e4b-it, google/medasr, ten-framework/ten-vad (WS10) |
| unknown | 7 | but-fit/diarizen-meeting-base, microsoft/wavlm-large, microsoft/wavlm-base-plus, speechbrain/vad-crdnn-libriparty, revai/reverb-asr |
| open-weight, custom licence | 6 | funaudiollm/sensevoicesmall, funasr/paraformer-zh, funasr/paraformer-en, funasr/fsmn-vad, funasr/campplus |
| proprietary | 5 | pyannote/speaker-diarization-precision, pyannote/speaker-diarization-community-1-cloud, argmaxinc/whisperkit-pro, argmaxinc/speakerkit-pro, picovoice/sdk (leopard, cheetah, falcon, porcupine) |

*WS10 audit note:* `moonshine-ai/moonshine` is still counted under "OSI licence on weights" for its English files,
but the same repo holds Community-licensed non-English Tiny files (C-14), so the class applies to part of the repo
only.

**Key points:**
- **Code and weights carry different licences.** A permissive code licence often hides a restrictive weights
  licence:
  - DiariZen: MIT code, CC BY-NC weights (S-WS09-023, S-WS09-052).
  - CrisperWhisper: MIT code, CC BY-NC weights (S-WS09-047).
  - Reverb: Apache-2.0 code; the README says the licence "applies only to the code not the models"
    (S-WS09-079, S-WS09-080).
  - FunASR: MIT code, Model License for weights (S-WS09-004, S-WS09-005).
  - WhisperKit: MIT open code, proprietary Pro models (S-WS09-025, S-WS09-063).
- **"Open source" for AI models is not settled.** No model here was checked against the OSI Open Source AI
  Definition, and almost none disclose their full training data. "OSI licence on weights" in the CSV means only
  that the weights carry an OSI-approved licence.
- **The HF licence tag is a starting point, not evidence.** Several tags disagree with the repo text (C-01, C-02,
  C-05, C-06), and Covo-Audio has no tag even though its terms are academic-only. A single tag can also describe
  only part of a repo's files (C-14, added by the WS10 audit: `moonshine-ai/moonshine`).

### 3.4 Gated models

| Model | Gate | Weights licence | Verdict | Source |
|---|---|---|---|---|
| `ai4bharat/indic-conformer-600m-multilingual` | yes (auto click-through) | MIT (HF tag) | Cleared-with-conditions | S-WS09-101 |
| `ai4bharat/indicconformer` | yes (auto) | CC-BY-4.0 | Cleared-with-conditions | S-WS09-102 |
| `ai4bharat/indic-seamless` | yes (auto) | CC-BY-NC-4.0 | Not permitted | S-WS09-228 |
| `google/gemma-3n-e4b-it` | yes (manual/click-through) | Gemma Terms of Use | Restricted | S-WS09-144 |
| `google/medasr` | yes (auto) | Health AI Developer Foundations Terms (2024-11-15) | Restricted | S-WS09-147 |
| `coherelabs/cohere-transcribe-03-2026` | yes (auto) | Apache-2.0 | Cleared-with-conditions | S-WS09-112 |
| `pyannote/segmentation-3.0` | yes (auto; HF contact-info click-through) | MIT | Cleared-with-conditions | S-WS09-204 |
| `pyannote/speaker-diarization-3.1` | yes (auto) | MIT (pipeline config) | Cleared-with-conditions | S-WS09-205 |
| `pyannote/speaker-diarization-community-1` | yes (auto; share HF account info + consent to pyannote marketing emails) | CC-BY-4.0 | Cleared-with-conditions | S-WS09-206 |
| `pyannote/brouhaha` | yes (auto) | OpenRAIL | Restricted | S-WS09-203 |
| `revai/reverb-asr` | yes (auto; share HF account info) | other (HF tag) - LICENSE file behind HF gate, not read | Unknown | S-WS09-235 |
| `revai/reverb-diarization-v1` | yes (auto; share HF account info) | other (HF tag) - LICENSE file behind HF gate, not read | Unknown | S-WS09-236 |
| `revai/reverb-diarization-v2` | yes (auto; share HF account info) | other (HF tag) - LICENSE file behind HF gate, not read | Unknown | S-WS09-237 |

What gating means in practice:
- Automated downloads (CI, first-run download, user devices) need an HF access token from an account that has
  accepted the gate.
- huggingface_hub sends the logged-in token implicitly unless `HF_HUB_DISABLE_IMPLICIT_TOKEN=1` is set (S-WS09-013).
- pyannote community-1 asks users to share HF account information and consent to pyannote marketing emails
  (S-WS09-024).
- Under MIT or CC BY, a gated model obtained once can be mirrored to your own CDN with its notices. An ungated
  third-party mirror exists for pyannote segmentation-3.0 (`csukuangfj/sherpa-onnx-pyannote-segmentation-3-0`, S-WS09-115). Mirroring cannot cure a
  non-commercial licence.
- The Reverb repos keep even the LICENSE file behind the gate, so the licence cannot be checked before accepting it.

### 3.5 Training-data-derived restrictions

| Model | Restriction and stated reason | Source |
|---|---|---|
| DiariZen WavLM checkpoints | CC BY-NC 4.0 chosen "to ensure compliance with the most restrictive training datasets" (RAMC, MSDWild, DIHARD-3); "research and academic purposes only" | S-WS09-023 |
| diar_sortformer_4spk-v1, canary-1b, MMS, Seamless, indic-seamless | Non-commercial licences. The training-data rationale is not stated on the cards. | HF cards |
| OWSM v4 (CC BY 4.0) | Trained on public corpora, some of which carry their own licences. Whether those terms carry through to the weights is an open legal question; the data list was not audited. | HF card |
| Whisper, Parakeet, Canary, Voxtral, Granite, Qwen etc. | Training data is not released or only partly described, so open-source status under OSAID cannot be established | cards |

### 3.6 Full licence matrix

Columns are abbreviated. The CSV has the redistribution, attribution and notes fields in full. "Class" is derived
from the licence fields: OSI = the weights or code carry an OSI-approved licence.

| # | Model / component | Type | Weights licence | Code licence | Commercial | Gated | Class | Verdict | Sources |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `openai/whisper-tiny` | asr-weights | Apache-2.0 (HF card tag) | MIT (openai/whisper) | yes | no | OSI licence on weights | **Cleared** | S-WS09-201; S-WS09-030; S-WS09-083 |
| 2 | `openai/whisper-medium.en` | asr-weights | Apache-2.0 (HF card tag) | MIT (openai/whisper) | yes | no | OSI licence on weights | **Cleared** | S-WS09-200; S-WS09-030; S-WS09-083 |
| 3 | `openai/whisper-large-v2` | asr-weights | Apache-2.0 (HF card tag) | MIT (openai/whisper) | yes | no | OSI licence on weights | **Cleared** | S-WS09-197; S-WS09-030; S-WS09-083 |
| 4 | `openai/whisper-large-v3` | asr-weights | Apache-2.0 (HF card tag) | MIT (openai/whisper) | yes | no | OSI licence on weights | **Cleared** | S-WS09-198; S-WS09-030; S-WS09-083 |
| 5 | `openai/whisper-large-v3-turbo` | asr-weights | MIT (HF card tag) | MIT (openai/whisper) | yes | no | OSI licence on weights | **Cleared** | S-WS09-199; S-WS09-030; S-WS09-083 |
| 6 | `distil-whisper/distil-large-v3` | asr-weights | MIT | MIT (huggingface/distil-whisper) | yes | no | OSI licence on weights | **Cleared** | S-WS09-118; S-WS09-031 |
| 7 | `distil-whisper/distil-large-v3.5` | asr-weights | MIT | MIT (huggingface/distil-whisper) | yes | no | OSI licence on weights | **Cleared** | S-WS09-119; S-WS09-031 |
| 8 | `systran/faster-whisper-large-v3` | asr-weights (CTranslate2 conversion) | MIT (HF tag) | MIT (SYSTRAN/faster-whisper) | yes | no | OSI licence on weights | **Cleared** | S-WS09-221; S-WS09-062 |
| 9 | `ggerganov/whisper.cpp` | asr-weights (ggml conversions) | MIT (HF tag) | MIT (ggml-org/whisper.cpp) | yes | no | OSI licence on weights | **Cleared** | S-WS09-143; S-WS09-060 |
| 10 | `kotoba-tech/kotoba-whisper-v2.2` | asr-weights (Japanese distil-whisper) | Apache-2.0 | Not Independently Verified (kotoba-tech/kotoba-whisper) | yes | no | OSI licence on weights | **Cleared** | S-WS09-154; S-WS09-153 |
| 11 | `nyralabs/crisperwhisper` (v1, deprecated: superseded by CrisperWhisper 2.0, itself non-commercial; WS10) | asr-weights (verbatim Whisper fine-tune) | CC-BY-NC-4.0 (HF tag) | MIT (nyrahealth/CrisperWhisper) | no | no | open-weight, non-commercial | **Not permitted** | S-WS09-234; S-WS09-047 |
| 12 | `nvidia/parakeet-tdt-0.6b-v2` | asr-weights | CC-BY-4.0 | Apache-2.0 (NVIDIA-NeMo/NeMo) toolkit | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-191; S-WS09-020; S-WS09-032 |
| 13 | `nvidia/parakeet-tdt-0.6b-v3` | asr-weights | CC-BY-4.0 | Apache-2.0 (NVIDIA-NeMo/NeMo) toolkit | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-192; S-WS09-020; S-WS09-032 |
| 14 | `nvidia/parakeet-ctc-1.1b` | asr-weights | CC-BY-4.0 | Apache-2.0 (NVIDIA-NeMo/NeMo) toolkit | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-189; S-WS09-020; S-WS09-032 |
| 15 | `nvidia/parakeet-rnnt-1.1b` | asr-weights | CC-BY-4.0 | Apache-2.0 (NVIDIA-NeMo/NeMo) toolkit | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-190; S-WS09-020; S-WS09-032 |
| 16 | `nvidia/parakeet-tdt-1.1b` | asr-weights | CC-BY-4.0 | Apache-2.0 (NVIDIA-NeMo/NeMo) toolkit | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-193; S-WS09-020; S-WS09-032 |
| 17 | `nvidia/canary-1b-flash` | asr-weights | CC-BY-4.0 | Apache-2.0 (NVIDIA-NeMo/NeMo) toolkit | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-177; S-WS09-020; S-WS09-032 |
| 18 | `nvidia/canary-180m-flash` | asr-weights | CC-BY-4.0 | Apache-2.0 (NVIDIA-NeMo/NeMo) toolkit | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-175; S-WS09-020; S-WS09-032 |
| 19 | `nvidia/canary-1b-v2` | asr-weights | CC-BY-4.0 | Apache-2.0 (NVIDIA-NeMo/NeMo) toolkit | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-178; S-WS09-020; S-WS09-032 |
| 20 | `nvidia/canary-qwen-2.5b` | asr-weights | CC-BY-4.0 (LICENSES file also carries Apache-2.0 for base Qwen3-1.7B; WS10) | Apache-2.0 (NVIDIA-NeMo/NeMo) toolkit | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-179; S-WS09-020; S-WS09-032; S-WS09-446 |
| 21 | `nvidia/diar_streaming_sortformer_4spk-v2` | diarization-weights | CC-BY-4.0 | Apache-2.0 (NVIDIA-NeMo/NeMo) toolkit | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-181; S-WS09-020; S-WS09-032 |
| 22 | `nvidia/canary-1b` | asr-weights | CC-BY-NC-4.0 | Apache-2.0 (NVIDIA-NeMo/NeMo) | no | no | open-weight, non-commercial | **Not permitted** | S-WS09-176; S-WS09-032 |
| 23 | `nvidia/diar_sortformer_4spk-v1` | diarization-weights | CC-BY-NC-4.0 | Apache-2.0 (NVIDIA-NeMo/NeMo) | no | no | open-weight, non-commercial | **Not permitted** | S-WS09-180; S-WS09-032 |
| 24 | `nvidia/diar_streaming_sortformer_4spk-v2.1` | diarization-weights | NVIDIA Open Model License (2025-10-24) | Apache-2.0 (NVIDIA-NeMo/NeMo) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-182; S-WS09-001; S-WS09-032 |
| 25 | `nvidia/multitalker-parakeet-streaming-0.6b-v1` | asr-weights | NVIDIA Open Model License (2025-10-24) | Apache-2.0 (NVIDIA-NeMo/NeMo) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-183; S-WS09-001; S-WS09-032 |
| 26 | `nvidia/nemotron-speech-streaming-en-0.6b` | asr-weights | NVIDIA Open Model License (2025-10-24) | Apache-2.0 (NVIDIA-NeMo/NeMo) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-187; S-WS09-001; S-WS09-032 |
| 27 | `nvidia/parakeet-unified-en-0.6b` | asr-weights | NVIDIA Open Model License (2025-10-24) | Apache-2.0 (NVIDIA-NeMo/NeMo) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-194; S-WS09-001; S-WS09-032 |
| 28 | `nvidia/parakeet_realtime_eou_120m-v1` | asr-weights | NVIDIA Open Model License (2025-10-24) | Apache-2.0 (NVIDIA-NeMo/NeMo) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-195; S-WS09-001; S-WS09-032 |
| 29 | `nvidia/nemotron-3.5-asr-streaming-0.6b` | asr-weights | OpenMDW-1.1 | Apache-2.0 (NVIDIA-NeMo/NeMo) | yes | no | open-weight, permissive non-OSI | **Cleared** | S-WS09-185; S-WS09-002; S-WS09-007; S-WS09-032; S-WS09-445 |
| 30 | `nvidia/nemotron-labs-unified-asr-0.6b` | asr-weights | OpenMDW-1.1 | Apache-2.0 (NVIDIA-NeMo/NeMo) | yes | no | open-weight, permissive non-OSI | **Cleared** | S-WS09-186; S-WS09-002; S-WS09-007; S-WS09-032; S-WS09-445 |
| 31 | `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` | audio-llm-weights | OpenMDW-1.1 | Apache-2.0 (NVIDIA-NeMo/NeMo) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-188; S-WS09-002; S-WS09-007; S-WS09-032; S-WS09-445 |
| 32 | `nvidia/nemotron-3-diarization` | diarization-weights | OpenMDW-1.1 | Apache-2.0 (NVIDIA-NeMo/NeMo) | yes | no | open-weight, permissive non-OSI | **Cleared** | S-WS09-184; S-WS09-002; S-WS09-007; S-WS09-032; S-WS09-445 |
| 33 | `moonshine-ai/moonshine-tiny` | asr-weights | MIT | MIT (moonshine-ai/moonshine) | yes | no | OSI licence on weights | **Cleared** | S-WS09-173; S-WS09-003; S-WS09-006 |
| 34 | `moonshine-ai/moonshine-base` | asr-weights | MIT | MIT (moonshine-ai/moonshine) | yes | no | OSI licence on weights | **Cleared** | S-WS09-167; S-WS09-003; S-WS09-006 |
| 35 | `moonshine-ai/moonshine` | asr-weights | Mixed (WS10): MIT for the English Tiny/Base files; `onnx/merged/tiny-{ar,ja,ko,uk,vi,zh}/` under the Moonshine AI Community License | MIT (moonshine-ai/moonshine) | yes (English files); restricted (non-English tiny-* files) | no | OSI licence on weights (English files only; C-14) | **Cleared-with-conditions** (bundle or mirror only the English files) | S-WS09-166; S-WS09-003; S-WS09-006 |
| 36 | `moonshine-ai/moonshine-streaming` | asr-weights | MIT (Moonshine weights); bundled `ten-vad.onnx` is Agora TEN VAD (Apache-2.0 + Agora conditions) (WS10) | MIT (moonshine-ai/moonshine) | yes | no | OSI licence on weights | **Cleared-with-conditions** (exclude `ten-vad.onnx` or clear the Agora terms) | S-WS09-170; S-WS09-003; S-WS09-006; S-WS09-418; S-WS09-419 |
| 37 | `moonshine-ai/moonshine-streaming-medium` | asr-weights | MIT | MIT (moonshine-ai/moonshine) | yes | no | OSI licence on weights | **Cleared** | S-WS09-171; S-WS09-003; S-WS09-006 |
| 38 | `moonshine-ai/moonshine-streaming-small-ja` | asr-weights | MIT | MIT (moonshine-ai/moonshine) | yes | no | OSI licence on weights | **Cleared** | S-WS09-172; S-WS09-003; S-WS09-006 |
| 39 | `moonshine-ai/moonshine-tiny-ja` | asr-weights | Moonshine AI Community License (2025-06-15) | MIT (moonshine-ai/moonshine) | restricted | no (but commercial use requires registration) | open-weight, restricted | **Restricted** | S-WS09-174; S-WS09-003 |
| 40 | `moonshine-ai/moonshine-base-zh` | asr-weights | Moonshine AI Community License (2025-06-15) | MIT (moonshine-ai/moonshine) | restricted | no (but commercial use requires registration) | open-weight, restricted | **Restricted** | S-WS09-168; S-WS09-003 |
| 41 | `moonshine-ai/moonshine-es` | asr-weights | Moonshine AI Community License (2025-06-15) | MIT (moonshine-ai/moonshine) | restricted | no (but commercial use requires registration) | open-weight, restricted | **Restricted** | S-WS09-169; S-WS09-003 |
| 42 | `kyutai/stt-2.6b-en` | asr-weights | CC-BY-4.0 | MIT (Python parts and web client) + Apache-2.0 (Rust backend), per the README (kyutai-labs/delayed-streams-modeling; WS10) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-156; S-WS09-020; S-WS09-033 |
| 43 | `kyutai/stt-1b-en_fr` | asr-weights | CC-BY-4.0 | MIT (Python parts and web client) + Apache-2.0 (Rust backend), per the README (kyutai-labs/delayed-streams-modeling; WS10) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-155; S-WS09-020; S-WS09-033 |
| 44 | `mistralai/voxtral-mini-3b-2507` | audio-llm-weights | Apache-2.0 | Apache-2.0 (mistralai/mistral-common) (tokenizer lib) | yes | no | OSI licence on weights | **Cleared** | S-WS09-163; S-WS09-073 |
| 45 | `mistralai/voxtral-small-24b-2507` | audio-llm-weights | Apache-2.0 | Apache-2.0 (mistralai/mistral-common) (tokenizer lib) | yes | no | OSI licence on weights | **Cleared** | S-WS09-232; S-WS09-073 |
| 46 | `mistralai/voxtral-mini-4b-realtime-2602` | asr-weights | Apache-2.0 | Apache-2.0 (mistralai/mistral-common) (tokenizer lib) | yes | no | OSI licence on weights | **Cleared** | S-WS09-164; S-WS09-073 |
| 47 | `mistralai/voxtral-mini-4b-realtime-arabic` | asr-weights | Apache-2.0 (card body) / none in YAML | Apache-2.0 (mistralai/mistral-common) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-165; S-WS09-073 |
| 48 | `ibm-granite/granite-speech-3.3-2b` | asr-weights | Apache-2.0 | Not Independently Verified (ibm-granite/granite-speech-models) | yes | no | OSI licence on weights | **Cleared** | S-WS09-149 |
| 49 | `ibm-granite/granite-speech-3.3-8b` | asr-weights | Apache-2.0 | Not Independently Verified (ibm-granite/granite-speech-models) | yes | no | OSI licence on weights | **Cleared** | S-WS09-150 |
| 50 | `ibm-granite/granite-4.0-1b-speech` | asr-weights | Apache-2.0 | Not Independently Verified (ibm-granite/granite-speech-models) | yes | no | OSI licence on weights | **Cleared** | S-WS09-148 |
| 51 | `ibm-granite/granite-speech-4.1-2b` | asr-weights | Apache-2.0 | Not Independently Verified (ibm-granite/granite-speech-models) | yes | no | OSI licence on weights | **Cleared** | S-WS09-151 |
| 52 | `ibm-granite/granite-speech-5.0-2b` | asr-weights | Apache-2.0 | Not Independently Verified (ibm-granite/granite-speech-models) | yes | no | OSI licence on weights | **Cleared** | S-WS09-152 |
| 53 | `ibm-granite/granite-speech-5.0-470m-turboctc` | asr-weights | Apache-2.0 | Not Independently Verified (ibm-granite/granite-speech-models) | yes | no | OSI licence on weights | **Cleared** | S-WS09-230 |
| 54 | `ibm-granite/granite-speech-5.0-470m-turboctc-nc` | asr-weights | CC-BY-NC-SA-4.0 | n/a | no | no | open-weight, non-commercial | **Not permitted** | S-WS09-229 |
| 55 | `microsoft/phi-4-multimodal-instruct` | audio-llm-weights | MIT | MIT | yes | no | OSI licence on weights | **Cleared** | S-WS09-231 |
| 56 | `microsoft/vibevoice-asr` | asr-weights | MIT | MIT (microsoft/VibeVoice) | yes | no | OSI licence on weights | **Cleared** | S-WS09-159; S-WS09-035 |
| 57 | `microsoft/vibevoice-asr-streaming-7b` | asr-weights | MIT | MIT (microsoft/VibeVoice) | yes | no | OSI licence on weights | **Cleared** | S-WS09-160; S-WS09-035 |
| 58 | `qwen/qwen3-asr-1.7b` | asr-weights | Apache-2.0 | Apache-2.0 (QwenLM/Qwen3-ASR) | yes | no | OSI licence on weights | **Cleared** | S-WS09-214; S-WS09-036 |
| 59 | `qwen/qwen3-asr-0.6b` | asr-weights | Apache-2.0 | Apache-2.0 (QwenLM/Qwen3-ASR) | yes | no | OSI licence on weights | **Cleared** | S-WS09-213; S-WS09-036 |
| 60 | `qwen/qwen3-forcedaligner-0.6b` | alignment-weights | Apache-2.0 | Apache-2.0 (QwenLM/Qwen3-ASR) | yes | no | OSI licence on weights | **Cleared** | S-WS09-215; S-WS09-036 |
| 61 | `qwen/qwen2-audio-7b-instruct` | audio-llm-weights | Apache-2.0 | Not Independently Verified | yes | no | OSI licence on weights | **Cleared** | S-WS09-210 |
| 62 | `qwen/qwen2.5-omni-7b` | audio-llm-weights | Apache-2.0 (license_name; tag 'other'; LICENSE in repo) | Apache-2.0 (QwenLM/Qwen2.5-Omni) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-212; S-WS09-038 |
| 63 | `qwen/qwen2.5-omni-3b` | audio-llm-weights | Qwen Research License | Apache-2.0 (QwenLM/Qwen2.5-Omni) | no | no | open-weight, non-commercial | **Not permitted** | S-WS09-211; S-WS09-029; S-WS09-038 |
| 64 | `qwen/qwen3-omni-30b-a3b-instruct` | audio-llm-weights | Apache-2.0 (license_name; tag 'other') | Apache-2.0 (QwenLM/Qwen3-Omni) | yes | no | OSI licence on weights | **Cleared** | S-WS09-216; S-WS09-037 |
| 65 | `funaudiollm/sensevoicesmall` | asr-weights | FunASR Model License v1.1 | MIT (FunAudioLLM/SenseVoice) | yes (ambiguous) | no | open-weight, custom licence | **Cleared-with-conditions** | S-WS09-141; S-WS09-004; S-WS09-142; S-WS09-039 |
| 66 | `funaudiollm/fun-asr-nano-2512` | asr-weights | Apache-2.0 | Apache-2.0 (FunAudioLLM/Fun-ASR) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-140; S-WS09-040 |
| 67 | `funaudiollm/fun-asr-mlt-nano-2512` | asr-weights | Apache-2.0 | Apache-2.0 (FunAudioLLM/Fun-ASR) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-139; S-WS09-040 |
| 68 | `funasr/paraformer-zh` | asr-weights | Apache-2.0 (HF tag) vs FunASR Model License (repo) | MIT (modelscope/FunASR) | yes | no | open-weight, custom licence | **Cleared-with-conditions** | S-WS09-138; S-WS09-004; S-WS09-005 |
| 69 | `funasr/paraformer-en` | asr-weights | FunASR Model License (license_name model-license) | MIT (modelscope/FunASR) | yes (ambiguous) | no | open-weight, custom licence | **Cleared-with-conditions** | S-WS09-137; S-WS09-004; S-WS09-005 |
| 70 | `funasr/fsmn-vad` | vad-weights | Apache-2.0 (HF tag) vs FunASR Model License | MIT (modelscope/FunASR) | yes | no | open-weight, custom licence | **Cleared-with-conditions** | S-WS09-136; S-WS09-004 |
| 71 | `funasr/campplus` | speaker-embedding-weights | Apache-2.0 (HF tag) vs FunASR Model License | MIT (modelscope/FunASR) | yes | no | open-weight, custom licence | **Cleared-with-conditions** | S-WS09-135; S-WS09-004 |
| 72 | `fireredteam/fireredasr-aed-l` | asr-weights | Apache-2.0 | Apache-2.0 (FireRedTeam/FireRedASR) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-127; S-WS09-041 |
| 73 | `fireredteam/fireredasr-llm-l` | asr-weights | Apache-2.0 | Apache-2.0 (FireRedTeam/FireRedASR) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-128; S-WS09-041 |
| 74 | `fireredteam/fireredasr2-aed` | asr-weights | Apache-2.0 | Apache-2.0 (FireRedTeam/FireRedASR2S) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-129; S-WS09-042 |
| 75 | `fireredteam/fireredasr2-llm` | asr-weights | Apache-2.0 | Apache-2.0 (FireRedTeam/FireRedASR2S) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-130; S-WS09-042 |
| 76 | `fireredteam/fireredvad` | vad-weights | Apache-2.0 | Apache-2.0 (FireRedTeam/FireRedASR2S) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-131; S-WS09-042 |
| 77 | `dataoceanai/dolphin-base` (legacy org; same files at `DataoceanAI1/dolphin-base`, pin one; WS10) | asr-weights | Apache-2.0 | Apache-2.0 (DataoceanAI/Dolphin) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-116; S-WS09-043; S-WS09-434 |
| 78 | `dataoceanai/dolphin-small` (legacy org; same files at `DataoceanAI1/dolphin-small`, pin one; WS10) | asr-weights | Apache-2.0 | Apache-2.0 (DataoceanAI/Dolphin) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-117; S-WS09-043; S-WS09-434 |
| 79 | `moonshotai/kimi-audio-7b-instruct` | audio-llm-weights | MIT (HF tag) | Apache-2.0 (Qwen2.5-7B-derived parts) + MIT (other parts), per the README; no root LICENSE file (MoonshotAI/Kimi-Audio, branch master; WS10) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-233; S-WS09-432 |
| 80 | `facebook/omniasr-llm-7b` | asr-weights | Apache-2.0 | Apache-2.0 (facebookresearch/omnilingual-asr) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-125; S-WS09-045 |
| 81 | `facebook/omniasr-ctc-1b` | asr-weights | Apache-2.0 | Apache-2.0 (facebookresearch/omnilingual-asr) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-124; S-WS09-045 |
| 82 | `facebook/mms-1b-all` | asr-weights | CC-BY-NC-4.0 | MIT (facebookresearch/fairseq) | no | no | open-weight, non-commercial | **Not permitted** | S-WS09-122; S-WS09-046 |
| 83 | `facebook/mms-300m` | ssl-encoder-weights (needs fine-tuning; not an ASR model; WS10) | CC-BY-NC-4.0 | MIT (facebookresearch/fairseq) | no | no | open-weight, non-commercial | **Not permitted** | S-WS09-123; S-WS09-046 |
| 84 | `facebook/seamless-m4t-v2-large` | asr-weights | CC-BY-NC-4.0 | Not Independently Verified | no | no | open-weight, non-commercial | **Not permitted** | S-WS09-126 |
| 85 | `ai4bharat/indic-conformer-600m-multilingual` (card recommends successor `bodhan-ai/indic-transcribe-core`; WS10) | asr-weights | MIT (HF tag) | MIT (AI4Bharat/IndicConformerASR) | yes | yes (auto click-through) | OSI licence on weights | **Cleared-with-conditions** | S-WS09-101; S-WS09-049 |
| 86 | `ai4bharat/indicconformer` | asr-weights | CC-BY-4.0 | MIT (AI4Bharat/IndicConformerASR) | yes | yes (auto) | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-102; S-WS09-049 |
| 87 | `ai4bharat/indic-seamless` (card recommends successor `bodhan-ai/indic-transcribe-core`; WS10) | asr-weights | CC-BY-NC-4.0 | n/a | no | yes (auto) | open-weight, non-commercial | **Not permitted** | S-WS09-228 |
| 88 | `alphacep/vosk-model-ru` | asr-weights | Apache-2.0 | Apache-2.0 (alphacep/vosk-api) | yes | no | OSI licence on weights | **Cleared** | S-WS09-103; S-WS09-050 |
| 89 | `google/gemma-4-e4b-it` | audio-llm-weights | Apache-2.0 (card; the Gemma 4 licence page is the unmodified Apache License 2.0 text, read 2026-12-13, WS10, C-08) | Not Independently Verified | yes | no | OSI licence on weights | **Cleared** | S-WS09-146; S-WS09-027; S-WS09-423 |
| 90 | `google/gemma-4-e2b-it` | audio-llm-weights | Apache-2.0 (card; the Gemma 4 licence page is the unmodified Apache License 2.0 text, read 2026-12-13, WS10, C-08) | Not Independently Verified | yes | no | OSI licence on weights | **Cleared** | S-WS09-145; S-WS09-027; S-WS09-423 |
| 91 | `google/gemma-3n-e4b-it` | audio-llm-weights | Gemma Terms of Use | Not Independently Verified | restricted | yes (manual/click-through) | open-weight, restricted | **Restricted** | S-WS09-144 |
| 92 | `google/medasr` | asr-weights | Health AI Developer Foundations Terms (2024-11-15) | Apache-2.0 (HAI-DEF source code, per terms) | restricted | yes (auto) | open-weight, restricted | **Restricted** | S-WS09-147; S-WS09-026 |
| 93 | `liquidai/lfm2-audio-1.5b` | audio-llm-weights | LFM Open License v1.0 | LFM Open License v1.0 (Liquid4All/liquid-audio) | restricted | no | open-weight, restricted | **Restricted** | S-WS09-157; S-WS09-028; S-WS09-077 |
| 94 | `liquidai/lfm3-audio-2b` | audio-llm-weights | LFM Open License v1.0 | LFM Open License v1.0 (Liquid4All/liquid-audio) | restricted | no | open-weight, restricted | **Restricted** | S-WS09-158; S-WS09-028; S-WS09-077 |
| 95 | `xiaomimimo/mimo-v2.5-asr` | asr-weights | MIT | Apache-2.0 (XiaomiMiMo/MiMo-Audio) | yes | no | OSI licence on weights | **Cleared** | S-WS09-226; S-WS09-074 |
| 96 | `xiaomimimo/mimo-audio-7b-instruct` | audio-llm-weights | MIT | Apache-2.0 (XiaomiMiMo/MiMo-Audio) | yes | no | OSI licence on weights | **Cleared** | S-WS09-225; S-WS09-074 |
| 97 | `stepfun-ai/step-audio-2-mini` | audio-llm-weights | Apache-2.0 | Apache-2.0 (stepfun-ai/Step-Audio2) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-220; S-WS09-076 |
| 98 | `zai-org/glm-asr-nano-2512` | asr-weights | MIT | Apache-2.0 (zai-org/GLM-ASR) | yes | no | OSI licence on weights | **Cleared** | S-WS09-227; S-WS09-075 |
| 99 | `coherelabs/cohere-transcribe-03-2026` | asr-weights | Apache-2.0 | Not Independently Verified | yes | yes (auto) | OSI licence on weights | **Cleared-with-conditions** | S-WS09-112 |
| 100 | `coherelabs/cohere-transcribe-2.0` | asr-weights | Apache-2.0 | Not Independently Verified | yes | no | OSI licence on weights | **Cleared** | S-WS09-113 |
| 101 | `coherelabs/cohere-transcribe-2.0-nano` | asr-weights | Apache-2.0 | Not Independently Verified | yes | no | OSI licence on weights | **Cleared** | S-WS09-114 |
| 102 | `espnet/owsm_v4_medium_1b` | asr-weights | CC-BY-4.0 | Apache-2.0 (espnet/espnet) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-121; S-WS09-072 |
| 103 | `espnet/owsm_ctc_v4_1b` | asr-weights | CC-BY-4.0 | Apache-2.0 (espnet/espnet) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-120; S-WS09-072 |
| 104 | `openbmb/minicpm-o-4_5` | audio-llm-weights | Apache-2.0 (HF tag + README Model License section) | Apache-2.0 per README (links OpenBMB/MiniCPM-V LICENSE; file not fetched) | yes | no | OSI licence on weights | **Cleared** | S-WS09-202 |
| 105 | `but-fit/dicow_v3_3` | asr-weights (diarization-conditioned Whisper) | CC-BY-4.0 | Not Independently Verified | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-111 |
| 106 | `pyannote/segmentation-3.0` | diarization-weights (segmentation) | MIT | MIT (pyannote/pyannote-audio) | yes | yes (auto; HF contact-info click-through) | OSI licence on weights | **Cleared-with-conditions** | S-WS09-204; S-WS09-051 |
| 107 | `pyannote/speaker-diarization-3.1` (legacy: superseded by community-1, row 108; WS10) | diarization-pipeline | MIT (pipeline config) | MIT (pyannote/pyannote-audio) | yes | yes (auto) | OSI licence on weights | **Cleared-with-conditions** | S-WS09-205; S-WS09-209; S-WS09-051; S-WS09-206 |
| 108 | `pyannote/speaker-diarization-community-1` | diarization-pipeline | CC-BY-4.0 | MIT (pyannote/pyannote-audio) 4.x | yes | yes (auto; share HF account info + consent to pyannote marketing emails) | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-206; S-WS09-024; S-WS09-051 |
| 109 | `pyannote/speaker-diarization-precision` | diarization-service-client | proprietary (pyannoteAI cloud service; repo declares no licence, holds README + config.yaml only) | client = pyannote.audio MIT (pyannote/pyannote-audio) | yes (paid API; free credits), under the pyannoteAI General Terms (WS10) | no (pyannoteAI API key required) | proprietary | **Restricted** (WS10: terms read; paid personal licence, no resale or sub-licensing) | S-WS09-208; S-WS09-051; S-WS09-426; S-WS09-427; S-WS09-428 |
| 110 | `pyannote/speaker-diarization-community-1-cloud` | diarization-service-client | proprietary hosting of community-1 (repo declares no licence) | client = pyannote.audio MIT (pyannote/pyannote-audio) | yes (paid API; free credits), under the pyannoteAI General Terms (WS10) | no (pyannoteAI API key required) | proprietary | **Restricted** (WS10: terms read; paid personal licence, no resale or sub-licensing) | S-WS09-207; S-WS09-051; S-WS09-426; S-WS09-427; S-WS09-428 |
| 111 | `pyannote/wespeaker-voxceleb-resnet34-lm` | speaker-embedding-weights | CC-BY-4.0 | MIT (pyannote/pyannote-audio) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-209; S-WS09-020 |
| 112 | `pyannote/brouhaha` | vad+snr-weights | OpenRAIL | MIT (pyannote/pyannote-audio) | restricted (use-based restrictions) | yes (auto) | open-weight, restricted | **Restricted** | S-WS09-203 |
| 113 | `but-fit/diarizen-wavlm-large-s80-md` | diarization-weights | CC-BY-NC-4.0 | MIT (BUTSpeechFIT/DiariZen) | no | no | open-weight, non-commercial | **Not permitted** (the `plda/` files alone are CC BY 4.0, commercial use allowed; WS10) | S-WS09-109; S-WS09-023; S-WS09-052; S-WS09-448 |
| 114 | `but-fit/diarizen-wavlm-large-s80-md-v2` | diarization-weights | CC-BY-NC-4.0 | MIT (BUTSpeechFIT/DiariZen) | no | no | open-weight, non-commercial | **Not permitted** (the `plda/` files alone are CC BY 4.0, commercial use allowed; WS10) | S-WS09-110; S-WS09-023; S-WS09-052; S-WS09-448 |
| 115 | `but-fit/diarizen-wavlm-base-s80-md` | diarization-weights | CC-BY-NC-4.0 | MIT (BUTSpeechFIT/DiariZen) | no | no | open-weight, non-commercial | **Not permitted** (the `plda/` files alone are CC BY 4.0, commercial use allowed; WS10) | S-WS09-108; S-WS09-023; S-WS09-052; S-WS09-448 |
| 116 | `but-fit/diarizen-meeting-base` | diarization-weights | MIT (HF tag) | MIT (BUTSpeechFIT/DiariZen) | unknown | no | unknown | **Unknown** | S-WS09-107; S-WS09-023 |
| 117 | `microsoft/wavlm-large` | ssl-encoder-weights | none declared on HF card | MIT (microsoft/unilm) (code repo) | unknown | no | unknown | **Unknown** | S-WS09-162; S-WS09-071 |
| 118 | `microsoft/wavlm-base-plus` | ssl-encoder-weights | none declared on HF card | MIT (microsoft/unilm) (code repo) | unknown | no | unknown | **Unknown** | S-WS09-161; S-WS09-071 |
| 119 | `speechbrain/spkrec-ecapa-voxceleb` | speaker-embedding-weights | Apache-2.0 | Apache-2.0 (speechbrain/speechbrain) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-217; S-WS09-053 |
| 120 | `speechbrain/spkrec-resnet-voxceleb` | speaker-embedding-weights | Apache-2.0 | Apache-2.0 (speechbrain/speechbrain) | yes | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-218; S-WS09-053 |
| 121 | `speechbrain/vad-crdnn-libriparty` | vad-weights | none declared on HF card | Apache-2.0 (speechbrain/speechbrain) | unknown | no | unknown | **Unknown** | S-WS09-219; S-WS09-053 |
| 122 | `wespeaker/wespeaker-voxceleb-resnet34` | speaker-embedding-weights | Apache-2.0 (bare HF tag) vs CC BY 4.0 (WeSpeaker policy for VoxCeleb models) (WS10, C-10) | Apache-2.0 (wenet-e2e/wespeaker) | yes | no | open-weight, permissive non-OSI (stricter reading) | **Cleared-with-conditions** | S-WS09-223; S-WS09-054; S-WS09-422 |
| 123 | `wespeaker/wespeaker-voxceleb-resnet221-lm` | speaker-embedding-weights | Apache-2.0 (bare HF tag) vs CC BY 4.0 (WeSpeaker policy for VoxCeleb models) (WS10, C-10) | Apache-2.0 (wenet-e2e/wespeaker) | yes | no | open-weight, permissive non-OSI (stricter reading) | **Cleared-with-conditions** | S-WS09-222; S-WS09-054; S-WS09-422 |
| 124 | `wespeaker/wespeaker-voxceleb-resnet34-lm` | speaker-embedding-weights | CC-BY-4.0 | Apache-2.0 (wenet-e2e/wespeaker) | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-224; S-WS09-054 |
| 125 | `onnx-community/silero-vad` | vad-weights | MIT | MIT (snakers4/silero-vad) | yes | no | OSI licence on weights | **Cleared** | S-WS09-196; S-WS09-056 |
| 126 | `fluidinference/silero-vad-coreml` | vad-weights (Core ML) | MIT | Not Independently Verified | yes | no | OSI licence on weights | **Cleared** | S-WS09-133 |
| 127 | `fluidinference/parakeet-tdt-0.6b-v3-coreml` | asr-weights (Core ML) | CC-BY-4.0 | Not Independently Verified | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-132 |
| 128 | `fluidinference/speaker-diarization-coreml` | diarization-weights (Core ML) | scoped-cc-by-4.0 (NOTICE.md, read by WS10: CC BY 4.0 for the Community-1-derived files and the legacy wespeaker models; MIT for the legacy pyannote_segmentation model; attribution to pyannote, WeSpeaker, BUT Speech@FIT and Fluid Inference) | Not Independently Verified | yes | no | open-weight, permissive non-OSI | **Cleared-with-conditions** | S-WS09-134; S-WS09-447 |
| 129 | `csukuangfj/sherpa-onnx-pyannote-segmentation-3-0` | diarization-weights (ONNX) | LICENSE in repo (upstream MIT) | Apache-2.0 (k2-fsa/sherpa-onnx) | yes (upstream MIT) | no | OSI licence on weights | **Cleared-with-conditions** | S-WS09-115; S-WS09-065 |
| 130 | `argmaxinc/whisperkit-pro` | asr-weights (proprietary SDK models; WS10 retype) | Argmax proprietary (argmax-fmod-license; 'Under NDA') | proprietary SDK | restricted (licence from Argmax required) | no (HF gate off per API; LICENSE_NOTICE requires an Argmax licence/NDA) | proprietary | **Restricted** | S-WS09-106; S-WS09-025 |
| 131 | `argmaxinc/speakerkit-pro` | diarization-weights (proprietary SDK models; WS10 retype; repackages Nemotron-3-Diarization (OpenMDW-1.1, which "remains" under OpenMDW per its NOTICE), Sortformer v2.1 and pyannote components) | Argmax proprietary (argmax-fmod-license; 'Under NDA') | proprietary SDK | restricted (licence from Argmax required) | no (HF gate off per API; LICENSE_NOTICE requires an Argmax licence/NDA) | proprietary | **Restricted** | S-WS09-104; S-WS09-025; S-WS09-430 |
| 132 | `argmaxinc/whisperkit-coreml` | asr-weights (Core ML) | MIT | MIT (argmaxinc/WhisperKit) | yes | no | OSI licence on weights | **Cleared** | S-WS09-105; S-WS09-063 |
| 133 | `nvidia-nemo/nemo` | toolkit | n/a | Apache-2.0 (NVIDIA-NeMo/NeMo) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-032 |
| 134 | `openai/whisper (package)` (label for the openai-whisper PyPI package, not an org/name slug; WS10) | runtime | n/a | MIT (openai/whisper) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-030; S-WS09-017; S-WS09-018 |
| 135 | `ggml-org/whisper.cpp` | runtime | n/a | MIT (ggml-org/whisper.cpp) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-060 |
| 136 | `opennmt/ctranslate2` | runtime | n/a | MIT (OpenNMT/CTranslate2) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-061 |
| 137 | `systran/faster-whisper` | runtime | n/a | MIT (SYSTRAN/faster-whisper) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-062; S-WS09-019 |
| 138 | ~~`argmaxinc/whisperkit`~~ **merged into row 139 by the WS10 audit** (WS09-ID-09: the GitHub repo was renamed, so this was a duplicate record; removed from the CSV; number kept, not reused) | — | — | — | — | — | — | — (not a separate record) | S-WS09-063 |
| 139 | `argmaxinc/argmax-oss-swift` (formerly `argmaxinc/WhisperKit`; products WhisperKit, SpeakerKit, TTSKit; WS10 merge) | runtime | n/a | MIT (argmaxinc/argmax-oss-swift, formerly argmaxinc/WhisperKit) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-064; S-WS09-063 |
| 140 | `k2-fsa/sherpa-onnx` | runtime | n/a | Apache-2.0 (k2-fsa/sherpa-onnx) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-065 |
| 141 | `microsoft/onnxruntime` | runtime | n/a | MIT (microsoft/onnxruntime) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-066 |
| 142 | `ml-explore/mlx` | runtime | n/a | MIT (ml-explore/mlx) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-067 |
| 143 | `huggingface/transformers.js` | runtime | n/a | Apache-2.0 (huggingface/transformers.js) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-068 |
| 144 | `fluidinference/fluidaudio` | runtime | n/a | Apache-2.0 (FluidInference/FluidAudio) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-069 |
| 145 | `m-bain/whisperx` | pipeline | n/a | BSD-2-Clause (m-bain/whisperX) | yes | no | OSI code (runtime/library) | **Cleared** (code only; the default fr/de/es/it alignment models it downloads are CC BY-NC 4.0, WS10, §3.13) | S-WS09-059; S-WS09-014; S-WS09-015; S-WS09-016; S-WS09-420; S-WS09-421 |
| 146 | `pyannote/pyannote-audio` | library | n/a | MIT (pyannote/pyannote-audio) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-051; S-WS09-008; S-WS09-009 |
| 147 | `butspeechfit/diarizen` | library | n/a | MIT (BUTSpeechFIT/DiariZen) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-052 |
| 148 | `speechbrain/speechbrain` | library | n/a | Apache-2.0 (speechbrain/speechbrain) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-053 |
| 149 | `wenet-e2e/wespeaker` | library | n/a | Apache-2.0 (wenet-e2e/wespeaker) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-054 |
| 150 | `modelscope/3d-speaker` | library | n/a | Apache-2.0 (modelscope/3D-Speaker) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-055 |
| 151 | `modelscope/funasr` | library | n/a | MIT (modelscope/FunASR) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-005; S-WS09-004 |
| 152 | `alphacep/vosk-api` | library | n/a | Apache-2.0 (alphacep/vosk-api) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-050 |
| 153 | `snakers4/silero-vad` | vad-library | n/a | MIT (snakers4/silero-vad) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-056 |
| 154 | `rikorose/deepfilternet` | denoise-library+weights | n/a | MIT OR Apache-2.0 (dual) (Rikorose/DeepFilterNet) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-057 |
| 155 | `xiph/rnnoise` | denoise-library+weights | n/a | BSD-3-Clause (xiph/rnnoise) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-058 |
| 156 | `facebookresearch/omnilingual-asr` | library | n/a | Apache-2.0 (facebookresearch/omnilingual-asr) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-045 |
| 157 | `mistralai/mistral-common` | library | n/a | Apache-2.0 (mistralai/mistral-common) | yes | no | OSI code (runtime/library) | **Cleared** | S-WS09-073 |
| 158 | `picovoice/sdk (leopard, cheetah, falcon, porcupine)` (composite label, not an org/name slug; Porcupine is wake-word, out of scope; WS10) | proprietary-sdk | proprietary (models embedded in SDK) | engine/model files proprietary; open SDK wrapper repos Picovoice/leopard, cheetah, falcon and porcupine are each Apache-2.0 (WS10) | yes (paid; free trial one-time) | AccessKey required (Picovoice Console account) | proprietary | **Restricted** | S-WS09-021; S-WS09-022; S-WS09-070; S-WS09-435; S-WS09-436; S-WS09-437 |
| 159 | `revai/reverb-asr` | asr-weights | other (HF tag) - LICENSE file behind HF gate, not read | Apache-2.0 (revdotcom/reverb; README: applies only to code, not models) | unknown | yes (auto; share HF account info) | unknown | **Unknown** | S-WS09-235; S-WS09-079; S-WS09-080 |
| 160 | `revai/reverb-diarization-v1` | diarization-weights | other (HF tag) - LICENSE file behind HF gate, not read | Apache-2.0 (revdotcom/reverb; README: applies only to code, not models) | unknown | yes (auto; share HF account info) | unknown | **Unknown** | S-WS09-236; S-WS09-079; S-WS09-080 |
| 161 | `revai/reverb-diarization-v2` | diarization-weights | other (HF tag) - LICENSE file behind HF gate, not read | Apache-2.0 (revdotcom/reverb; README: applies only to code, not models) | unknown | yes (auto; share HF account info) | unknown | **Unknown** | S-WS09-237; S-WS09-079; S-WS09-080 |
| 162 | `sarvamai/shuka-1` | audio-llm-weights (Saaras v1 encoder + Llama-3-8B-Instruct decoder) | Llama 3 Community License (HF tag llama3) | Not Independently Verified (custom pipeline code in repo) | yes (<=700M MAU) | no | open-weight, custom licence | **Cleared-with-conditions** | S-WS09-238; S-WS09-081 |
| 163 | `tencent/covo-audio-chat` | audio-llm-weights (speech-to-speech chat) | License Terms of Covo-Audio (academic use only) | same licence (covers training + inference code) | no | no | open-weight, non-commercial | **Not permitted** | S-WS09-239; S-WS09-082 |
| 164 | `ten-framework/ten-vad` (WS10 audit addition) | vad-weights (+ library code) | TEN VAD Open Source License (Apache-2.0 + Agora conditions) | same licence | restricted (own Application(s) for direct End Users only; no use that competes with Agora's offerings) | no | open-weight, restricted | **Restricted** | S-WS09-418; S-WS09-419 |
| 165 | `dropbox-dash/faster-whisper-large-v3-turbo` (WS10 audit addition: faster-whisper's default `turbo` download, reached by HF redirect from `mobiuslabsgmbh/faster-whisper-large-v3-turbo`) | asr-weights (CTranslate2 conversion) | MIT (HF tag) | MIT (SYSTRAN/faster-whisper) | yes | no | OSI licence on weights | **Cleared** | S-WS09-429; S-WS09-019; S-WS09-062 |

### 3.7 Cloud API terms and privacy

| Provider | Training on API data (default) | Retention defaults | No-retention option | Deletion | Residency | Certifications (as stated) | Sources |
|---|---|---|---|---|---|---|---|
| OpenAI API | Not used for training since 2023-03-01 unless you opt in | Abuse-monitoring logs up to 30 days by default. `/v1/audio/transcriptions` and `/translations`: abuse retention None, app state None. `/v1/realtime`: 30 days. | ZDR available for audio endpoints with prior approval | Nothing stored for transcriptions | WS10 audit (guide read 2026-12-13): per-project data residency for eligible organisations (via sales); 10% uplift for models released on or after 2026-03-05. Audio endpoints (`/v1/audio/transcriptions`, `/translations`, `/speech`): regional storage **and processing** in the US and Europe (EEA + Switzerland); storage only in Australia, Canada, Japan, India, Singapore, South Korea, UK and UAE. System data is excluded, and without regional processing OpenAI "may also process and temporarily store Customer Content outside of the Region". | Not checked | S-WS09-300, S-WS09-301, S-WS09-439 |
| Gemini API (AI Studio / Developer API) | **Unpaid tier: content used to improve products and human reviewers may read it.** Paid tier: not used. | Paid: logged for a limited period for abuse. Grounding with Google Search/Maps stored 30 days (cannot be disabled). Files API persists until deleted or expired. | "Approved zero data retention exception"; for guaranteed ZDR Google points to Vertex AI | Files API delete | Not stated | Not checked | S-WS09-303, S-WS09-307 |
| Google Cloud Speech-to-Text | No logging by default. Data logging is opt-in, for a discount. | — | Default | — | V2 regional locations | Not checked | S-WS09-326, S-WS09-327 |
| AWS Transcribe | **May store and use voice inputs to improve AWS/Amazon AI, including training, possibly in another Region** | — | Opt out with an AWS Organizations AI-services opt-out policy (deletes stored copies) | Delete APIs for job data | Improvement copies may be stored in another Region | Not checked | S-WS09-324, S-WS09-325 |
| Azure Speech | No training statement on the cited page (WS10: re-read, still none) | Real-time and fast transcription: no data at rest. Batch: output in customer or Microsoft storage. | Real-time is no-trace; fast transcription's no-data-trace policy covers standard models, LLM Speech `enhancedMode` and MAI-Transcribe models (WS10) | Batch delete API or `timeToLive` | WS10 audit: fast transcription "Processing stays in the Speech resource's region or data zone"; batch storage location is chosen by the customer | Not checked | S-WS09-322 |
| Deepgram | Data included under the Model Improvement Partnership Program may be stored and used for training | Opted-out requests are "retained only for the duration necessary to process" | Per-request `mip_opt_out=true` | Not checked | Not checked | SOC 2 Type 2 and HIPAA mentioned | S-WS09-304 |
| AssemblyAI | **Licence to train on Customer Data, opt-out by plan.** De-identified data may be used for any purpose. | Uploads deleted within 24–48 h; transcripts after 30 days by default; TTL as low as 1 h | Paid plans can opt out in Data Controls; a signed BAA opts out automatically; data sent to EU servers is never used for training | Delete API | US and EU endpoints | SOC 2 Type 2 | S-WS09-308, S-WS09-310 |
| Speechmatics | Not stated on the security page. WS10 audit: the Privacy Policy says Customer Data is processed "solely on behalf of, and as directed by, our customers" (processor role); no explicit training statement or opt-out for standard customers was found. Separately supplied "Partner Data" is used to "develop and enhance our Services". | WS10 audit: Batch SaaS keeps audio, transcripts and configuration data **7 days**, then returns HTTP 404 / `expired` | Not found | WS10 audit: delete a job (audio or transcript) before the 7 days via the API | Batch regions eu / usa / au | ISO/IEC 27001:2022, SOC 2 Type II, HIPAA, GDPR | S-WS09-311, S-WS09-312, S-WS09-440, S-WS09-441 |
| ElevenLabs (Scribe) | **Content may be used to improve services unless you opt out** in "Data use" (not retroactive) | History is kept by default | Zero Retention Mode for select enterprise customers only (`enable_logging=false`) | Not checked | Not checked | Not checked | S-WS09-313, S-WS09-315 |
| Soniox | Never used to improve models | Nothing stored unless the Async API is used; async data auto-deleted after 30 days | Default for real-time | Console or API | WS10 audit: per-project region (US, EU, Japan or India) with matching regional API domains; content (audio and transcripts) processed and stored in-region; system data excluded | SOC 2 Type 2, ISO 27001:2022, GDPR, HIPAA | S-WS09-316, S-WS09-442 |
| Gladia | **May train**; individual accounts opt out in Settings > Data retention; content kept for training up to 2 years | Audio 30 days, transcripts 90 days | ZDR by agreement | Not checked | Sub-processors at trust.gladia.io | Not checked | S-WS09-317 |
| Rev.ai | "Never use your content to train external AI models". Internal use is not addressed. | Not stated | Not stated | Not checked | Not checked | SOC 2 Type II, HIPAA (enterprise), PCI, CJIS (enterprise) | S-WS09-318 |
| Groq (hosted Whisper) | Not retained by default | May log up to 30 days for reliability or abuse | Self-serve ZDR in Data Controls | — | Stored in GCP, United States; SCCs | Not checked | S-WS09-319 |
| Mistral (Voxtral API) | Free mode may train (opt-out). Pay-as-you-go: "right to opt out at any time", so the default is ambiguous (C-11). **WS10 audit correction:** the "Enterprise is opted out by default" statement belongs to Vibe (Enterprise), the chat product, not to Mistral Studio / the API that serves Voxtral. The default for Studio/API enterprise contracts is **Unknown** until the Mistral ToS/DPA is read. (This follows the WS10 verifiers' reading of the article on 2026-12-13. The fixer could not re-read it because the corporate web filter blocked help.mistral.ai.) WS10 pass B, on the verifier's reading of the opt-out article (Not Independently Verified by the fixer, same block): API users switch off "Anonymous improvement data" in Admin > Privacy, a toggle separate from Vibe's, which implies sharing is on until disabled. **Set it off for every workspace.** | Not captured | ZDR article (WS10 pass B, verifier reading, Not Independently Verified by the fixer): "available only with pay-as-you-go and only for stateless API calls", including `/v1/audio/transcriptions`; `/v1/files` and batch are excluded; granted on a justified request at Mistral's discretion | Not checked | Not checked | Not checked | S-WS09-320, S-WS09-443, S-WS09-444 |
| Together AI | Setting-based: choosing "No" enables ZDR (2026-12-12 reading; **not re-verified** by the WS10 audit, whose re-checks got HTTP 503) | — | ZDR setting | — | Not checked | Not checked | S-WS09-321 |
| Fireworks AI | **Unknown.** The pages could not be read from the research environment. WS10 audit: the HTTP 503 was the environment's corporate web-filter block page, not a Fireworks outage. Re-check from an unfiltered network before relying on Fireworks. | Unknown | Unknown | Unknown | Unknown | Unknown | — |
| Alibaba Model Studio | "Will never use your data for model training" | WS10 audit: "Model Studio stores data generated from model and application calls"; the period is left to the Related agreements (not read) | Not stated | Not stated | Not stated | SOC 2 (as stated, "unqualified opinion"; WS10) | S-WS09-329 |
| Sarvam AI | Per Privacy Policy and, where required, consent; may use usage data to improve | Not captured | Not captured | Not checked | India-incorporated. WS10 audit (verifier reading; Not Independently Verified by the fixer, web filter): s.8.2 "We process and store information in India and may transfer it to other countries where we and our service providers operate" | Not checked | S-WS09-328 |
| pyannoteAI (precision and community-1-cloud pipelines; added by the WS10 audit) | **Never used for training:** "We never use your audio data, outputs produced by jobs or streams, or any other customer data to train our AI models"; Terms s.16: no training use unless explicit consent | Audio URLs: no copy kept after processing. Media API uploads: deleted within 48 h. Stream audio: never stored. Job outputs, including generated voiceprints: 24 h. The privacy policy keeps "job input data, job metadata and voiceprint usage counts" for 18 months after contract end for billing and audit; whether that includes audio is not stated (ask pyannoteAI). | Streams are not stored; audio URLs leave no copy | Delete-media endpoint; DPA: personal data deleted or returned within 15 working days of termination, on written request | Core services in the EEA. Job workers may run in any region by default; choose the "EU" processing region to keep processing in the EEA. Streaming always runs in the EEA. | Trust Center referenced (not checked) | S-WS09-426, S-WS09-427, S-WS09-428 |

Sub-processor lists, HIPAA BAA terms and SOC/ISO reports were not collected for most providers (§5).

### 3.8 BYOK-relevant terms and ephemeral credentials

**Clauses that matter when end users bring their own keys**

| Provider | Clause | Implication for a BYOK app (not legal advice) | Source |
|---|---|---|---|
| OpenAI | s.3.3(g): you may not "buy, sell, or transfer API keys from, to, or with a third party"; s.3.1: no sharing of credentials between users; s.2.2: Customer Applications for End Users are allowed; s.3.3(e): no using Output to build competing models | A device-only BYOK design (the key never leaves the user's device) avoids the question. Whether a user uploading their key to the app vendor's server vault is a "transfer to a third party" is an **open question for counsel**. Never pool or reuse keys across users. | S-WS09-301 |
| Gemini API | Only Paid Services may be used when making API clients available to users in the EEA, Switzerland or UK; unpaid-tier content can be read by human reviewers; no competing-model development | **An app offered in the EEA, UK or CH should require or warn about paid-tier keys.** Free-tier keys also expose meeting audio to human review. | S-WS09-303 |
| AssemblyAI | s.2.1: licence for "internal business purposes"; s.2.4(d): no making the Services available to third parties; s.2.4(f): no competitive products **and no "competitive analysis or benchmarking"** (WS10 audit; ToS effective 2026-12-08); s.2.4(i): no training STT/TTS on outputs | BYOK (the user is the customer) fits better than a vendor key serving many end users, which may need a separate agreement. Training happens by default unless the plan opts out. **A head-to-head benchmark of AssemblyAI (the spec §11 practical protocol) or an in-app vendor comparison needs counsel review or AssemblyAI's written permission** (WS10). | S-WS09-308 |
| ElevenLabs | s.1(c): free users non-commercial only; s.3: no sharing credentials; s.5(b): the licence is "non-transferable, non-sublicensable"; the **OEM Terms**, named in the ToS preamble's Supplemental Terms list (not in s.5(b); corrected by the WS10 audit), "apply to your bundling, making available and sublicensing of certain Services (ex. incorporating the ElevenLabs Services in your own solution)" | Tell users that free-tier keys cannot be used commercially. An app that embeds Scribe under a vendor key falls under the OEM Terms, which were not read (gap, §5). | S-WS09-315 |
| Sarvam | s.3.2: credentials must be kept confidential and not disclosed to third parties. WS10 audit (verifier reading; the fixer's re-check was blocked by the web filter, so Not Independently Verified by the fixer): s.10.5(d) also bars giving third parties access to the APIs or models, and making B2B2B or B2B2C use of the Offerings or their Output available to end users "on terms less restrictive or more permissive than these Terms" | Same server-vault question as OpenAI. A vendor-key (B2B2C) deployment must flow down terms at least as restrictive as Sarvam's; with BYOK the user stays the Sarvam customer. | S-WS09-328 |
| Together | Third-party model terms govern when they conflict (2026-12-12 reading; not re-verified by the WS10 audit, HTTP 503 on 2026-12-13) | Hosted open models carry their own licences. Re-read the ToS before relying on this row. | S-WS09-321 |
| Picovoice | AccessKey tied to a Console account; licence conditioned on fees; no competing products or ML training | Not a BYOK service: one vendor key per app | S-WS09-021 |
| pyannoteAI (WS10 audit) | s.9.1: "personal, limited and non-exclusive License"; keep "passwords and account" confidential; no "commercial exploitation of its personal account on the Solution with third parties"; no transfer, rental or sub-licensing; reasonable efforts to prevent "sale, resale, leasing" of the Services or a "substituting or similar service"; no training similar diarization software on results | BYOK (the user is the pyannoteAI customer) fits the terms. One vendor key serving many end users may conflict with the resale and account-exploitation clauses, so confirm with pyannoteAI or use an Enterprise quotation. **Open question for counsel.** | S-WS09-426 |
| Deepgram, Speechmatics, Soniox, Gladia, Rev.ai, Groq, Mistral, Azure, AWS, GCP, Alibaba, Fireworks | Main ToS not read for key-sharing or BYOK clauses | Gap (§5) | — |

**Short-lived client credentials.** Use these instead of shipping long-lived keys to clients.

| Provider | Mechanism | Lifetime | Notes | Source |
|---|---|---|---|---|
| OpenAI Realtime | `POST /v1/realtime/client_secrets` → ephemeral client secret for WebRTC/WebSocket | Default 600 s (10 min); configurable 10–7,200 s via `expires_after.seconds` (API reference; the WebRTC guide does not state it; WS10 audit) | "Standard OpenAI API keys on the server, not in the browser". The secret is **not single-use**: "A secret can be used to create multiple sessions until it expires", and a session may continue after expiry (WS10). | S-WS09-302, S-WS09-438 |
| Gemini Live API | Ephemeral tokens (v1beta) | Defaults: 1 min to start a session, 30 min expiry, 1 use | Can be locked to a model and config. Live API only. | S-WS09-306 |
| Deepgram | `POST /v1/auth/grant` → JWT | 30 s by default; configurable with `ttl_seconds` up to 3,600 s (corrected by the WS10 audit) | Only the initial connection needs a valid token, so an open stream can outlast it. WS10 correction follows three concurring verifier readings; the fixer's re-check was blocked by the web filter. | S-WS09-305 |
| AssemblyAI | `POST https://token.assemblyai.com/v1/token` (also token.us / token.eu), `product=streaming` | 1–600 s; `max_session_duration_seconds` ≥60 | Not single-use within the window | S-WS09-309 |
| Azure Speech | STS `issueToken` | 10 min | Or Microsoft Entra ID | S-WS09-323 |
| Speechmatics | `POST https://mp.speechmatics.com/v1/jwts?type=rt\|batch` | 60–86,400 s | Batch keys need region, and `client_ref` when exposed to end users | S-WS09-311 |
| ElevenLabs | `POST /v1/single-use-token/{realtime_scribe\|batch_scribe\|tts_websocket}` | 15 min, consumed on use | | S-WS09-314 |
| Soniox | `POST https://api.soniox.com/v1/auth/temporary-api-key`, `usage_type=transcribe_websocket` | Short (example 60 s) | Optional `client_reference_id` | S-WS09-330 |

For providers without a documented short-lived credential in this pass, send batch uploads and live streams
through a server relay so raw keys never reach browsers.

### 3.9 Speaker embeddings and biometric law

| Regime | What triggers it | Core obligations | Enforcement | Source |
|---|---|---|---|---|
| GDPR Art. 9 | "Biometric data for the purpose of uniquely identifying a natural person" | Prohibited unless an Art. 9(2) exception applies, typically (a) explicit consent for specified purposes | GDPR fines (Art. 83 not re-read) | S-WS09-400 |
| EU AI Act Art. 5(1)(f) | AI that infers emotions of people in the workplace or education | Prohibited from 2 Feb 2025, except for medical or safety reasons | AI Act penalties (not re-read) | S-WS09-401 |
| Illinois BIPA (740 ILCS 14) | "Biometric identifier" includes **voiceprint** | Public written retention and destruction policy; destroy when the purpose is satisfied or within 3 years of the last interaction, whichever is first; written notice of purpose and term **plus a written release before collection** (electronic signature counts); no selling or profiting; disclosure only with consent or legal exception | Private right of action: US$1,000 (negligent) / US$5,000 (intentional or reckless) or actual damages. Repeated collection from the same person by the same method is one violation (current text). | S-WS09-402, S-WS09-403, S-WS09-404 |
| Texas CUBI (Bus. & Com. Code §503.001), as amended by HB 149 (TRAIGA), effective 2026-01-01 (WS10 audit) | Voiceprint captured for a commercial purpose | Inform and get consent before capture; no sale or disclosure except listed cases; destroy within a reasonable time and no later than the first anniversary of the purpose expiring. **HB 149 additions:** (b-1) a voice or image that is publicly available online is not consent unless the person made it public; (e)(2) the section does not apply to "the training, processing, or storage of biometric identifiers involved in developing, training, evaluating, disseminating, or otherwise offering artificial intelligence models or systems, unless a system is used or deployed for the purpose of uniquely identifying a specific individual"; (e)(3) security and fraud exemptions; (f) training data later used for another commercial purpose falls back under the section. | Attorney General: up to US$25,000 per violation (unchanged by HB 149) | S-WS09-405 (pre-amendment copy, verified 2025-05-26), S-WS09-424, S-WS09-425 |

**Diarization vs identification.**
- **Diarization** produces anonymous labels ("Speaker 1/2") within one recording. Azure documents its diarization
  as discarding voice-characteristic signals after the job and not supporting identity enrolment. It also makes the
  customer responsible for biometric notices and consents (S-WS09-322).
- **Identification or enrolment** stores an embedding to recognise "Alice" across meetings. That is processing for
  the purpose of uniquely identifying a person (GDPR Art. 9) and creates a voiceprint under BIPA and CUBI.
- **pyannoteAI Voiceprint Add-on (WS10 audit):** the Terms say it "processes biometric data and enables speaker
  identification". The customer alone must obtain users' consents (including for "voice and voice prints") and the
  legal basis. Whether a deployment is a high-risk or remote-biometric-identification system under the AI Act
  "depends on the Customer's own conditions of use" (S-WS09-426).
- **Open question:** whether transient embeddings computed only for within-recording clustering count as BIPA or
  CUBI "voiceprints". Case law was not researched (§5).
  - **Texas (WS10 audit):** since 2026-01-01, HB 149's new §503.001(e)(2) exempts AI processing of biometric
    identifiers "unless a system is used or deployed for the purpose of uniquely identifying a specific
    individual" (S-WS09-424). Diarization-only processing may therefore fall within the exemption, but speaker
    identification or enrolment does not. Ask counsel; this is not legal advice. The exemption does not change the
    BIPA or GDPR analysis.

**Architecture implications (design input, not legal advice):**
1. **Default to diarization only.** Keep embeddings in memory or in the per-job scratch area, delete them when the
   job ends, and never sync them to the cloud.
2. **Make named speaker profiles opt-in for each enrolled person.** That means explicit consent (GDPR) and a written
   release (BIPA), shown before any capture. Enrolment needs the consent of the person whose voice is enrolled,
   which may not be the app user.
3. **Publish a retention schedule** with automatic destruction (BIPA ≤3 years after last interaction; CUBI ≤1 year
   after the purpose expires). Delete profiles when an account is deleted.
4. **Never sell or share voiceprints.** Disclose them to processors only under contract.
5. **Keep emotion or sentiment inference on people out of workplace deployments in the EU** (AI Act Art. 5(1)(f)).
6. **Speaker-embedding models in the matrix** (WeSpeaker, SpeechBrain ECAPA, CAM++, pyannote/wespeaker) are
   cleared for commercial use, all of them with conditions after the WS10 audit (C-10). The licence says nothing
   about biometric compliance.

### 3.10 Audio privacy, retention and deletion

**Local and offline processing.**
- Audio never leaves the device only if every component is local and the stack runs with no network access.
  §3.12 and §3.13 list the components that make network calls.
- Cloud "diarization" add-ons, pyannoteAI precision and community-1-cloud pipelines send audio to the vendor
  (S-WS09-207, S-WS09-208). pyannoteAI's retention and training terms are in the §3.7 table (WS10 audit).

**Cloud processing.** Choose the provider mode with no retention and no training:
- OpenAI: transcription endpoints (no abuse-monitoring retention) or ZDR.
- Gemini: the Paid tier only.
- AWS: an Organizations opt-out policy.
- Deepgram: `mip_opt_out=true`.
- AssemblyAI: Data Controls opt-out or a BAA, with a short TTL.
- ElevenLabs: opt out under "Data use"; ZRM is enterprise only.
- Gladia: Settings > Data retention opt-out.
- Groq and Together: ZDR setting.
- pyannoteAI: the "EU" processing region, audio URLs rather than Media API uploads (or delete the upload after the
  job), and copy job outputs before the 24 h deletion (WS10 audit).
- Azure: real-time or fast transcription, or batch with `timeToLive`.

**Deletion design.** One meeting delete should remove:
- the audio and transcripts;
- the embeddings and diarization labels;
- summaries and any derived index;
- cached copies held by the provider (call their delete API where one exists: AssemblyAI, AWS, Azure batch,
  Gemini Files, Soniox async);
- crash and telemetry logs that could contain content.

For BYOK, provider-side data sits in the user's own provider account. The app should show users how to delete it
there.

### 3.11 Credential security for BYOK keys

| Platform | Recommended store and settings | Pitfalls | Source |
|---|---|---|---|
| iOS / iPadOS | Keychain item with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` (foreground use) or `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly` (background upload). `ThisDeviceOnly` items do not migrate to a new device or backup. Leave `kSecAttrSynchronizable` unset unless the user opts into iCloud Keychain sync. | Synchronizable items leave the device | S-WS09-407, S-WS09-408, S-WS09-409 |
| macOS | Data-protection keychain: `kSecUseDataProtectionKeychain = true` ("highly recommended") | The legacy file keychain behaves differently | S-WS09-410 |
| Android | Encrypt the key with a non-exportable Android Keystore key and store only the ciphertext | `androidx.security:security-crypto` (EncryptedSharedPreferences) deprecated **all APIs** in 1.1.0-alpha07 (2025-04-09); stable 1.1.0 (2025-07-30) is deprecated. Do not build new code on it. | S-WS09-406 |
| Windows | DPAPI `CryptProtectData` in user scope | `CRYPTPROTECT_LOCAL_MACHINE` lets any local user decrypt. Same-user processes can decrypt. The prompt-struct flow is deprecated and will be removed in April 2027. | S-WS09-411 |
| Electron desktop | `safeStorage` | Windows: protected from other users but not other apps in the same session. macOS: needs consistent code signing. **Linux: may fall back to `basic_text` (hard-coded password).** Detect it with `getSelectedStorageBackend()` and warn or refuse. | S-WS09-413 |
| Web / PWA | Do not persist provider keys in `localStorage` / `sessionStorage` / IndexedDB. Use a server vault and short-lived tokens (§3.8), or keep the key in memory only. | "A single Cross Site Scripting can be used to steal all the data in these objects" | S-WS09-412 |
| Server vault (if used) | Encrypt each user's key with KMS-managed keys; never return the raw key to clients after entry; mint short-lived provider tokens; audit-log use; revoke on account deletion | Raises the OpenAI and Sarvam "third party" question (§3.8) | — (design guidance; vault products not researched) |

### 3.12 Telemetry in runtimes and libraries

| Component | Default | What is sent | Where | How to disable | Source |
|---|---|---|---|---|---|
| **pyannote.audio ≥ 4.0** | **ON**: `metrics_enabled: true` in the shipped config; `metrics.py` sets `PYANNOTE_METRICS_ENABLED` from the config if unset | Model or pipeline origin (official pyannote / pyannoteAI name, "huggingface" or "local"), pipeline class, per-file duration, num/min/max speakers, random session UUID | OTLP to `https://otel.pyannote.ai/v1/traces` | `PYANNOTE_METRICS_ENABLED=0`; `set_telemetry_metrics(False)` for the current session; add `save_choice_as_default=True` to persist | S-WS09-008…011 |
| huggingface_hub-based libraries (transformers, datasets, …) | ON ("some data is collected") | Library-specific usage, plus hf_xet transfer reports | Hugging Face | `HF_HUB_DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1` | S-WS09-013 |
| `hf` CLI (build pipelines) | Daily update check (PyPI / GitHub) | Version check | PyPI / GitHub | `HF_HUB_DISABLE_UPDATE_CHECK=1` | S-WS09-013 |
| Picovoice SDKs | Usage data stored on device and pushed to Picovoice when online | Usage for licensing and billing | Picovoice | Not documented as user-disableable | S-WS09-021, S-WS09-022 |
| whisper.cpp, CTranslate2, faster-whisper, sherpa-onnx, ONNX Runtime, MLX, WhisperKit, FluidAudio, NeMo, SpeechBrain | **Not inspected** | — | — | — | Gap (§5) |

### 3.13 Offline guarantees: internet dependencies of "local" stacks

| Component | Network behaviour found | Offline control | Source |
|---|---|---|---|
| WhisperX (corrected by the WS10 audit) | Alignment calls `nltk.download('punkt_tab')` at runtime if the data is missing. **Alignment (on by default) also downloads a wav2vec2 model:** for en/fr/de/es/it through torchaudio `bundle.get_model(dl_kwargs={"model_dir": model_dir})`, which fetches from `download.pytorch.org/torchaudio/models/`. `HF_HUB_OFFLINE` does not block that path, and `--model_cache_only` is not applied to it. Other languages load HF models with `from_pretrained(..., local_files_only=model_cache_only)`. Diarization (`--diarize`) loads `pyannote/speaker-diarization-community-1` from HF (gated, token). The default pyannote VAD uses a checkpoint **bundled in the package** (no download). The optional `--vad_method silero` calls `torch.hub.load('snakers4/silero-vad', trust_repo=True)`, which fetches and runs repository code from GitHub. | Pre-install `punkt_tab`; pre-populate the alignment models in `model_dir` (torchaudio hub cache for en/fr/de/es/it) and run with `--model_cache_only True`; `HF_HUB_OFFLINE=1`; do not use `--vad_method silero`, or vendor the silero-vad package. **Licence:** torchaudio states the fr/de/es/it default alignment models (VoxPopuli) are CC BY-NC 4.0; the en default is MIT. Use a commercially licensed `--align_model` or `--no_align` for those languages. | S-WS09-014, S-WS09-015, S-WS09-420, S-WS09-421 |
| faster-whisper (corrected by the WS10 audit) | `download_model()` → `huggingface_hub.snapshot_download`. Size names map to `Systran/faster-whisper-*` (standard sizes), `Systran/faster-distil-whisper-*` (distil sizes), `distil-whisper/distil-large-v3.5-ct2` (`distil-large-v3.5`) and `mobiuslabsgmbh/faster-whisper-large-v3-turbo` (`large-v3-turbo` and `turbo`). The last repo now redirects (HTTP 307) to `dropbox-dash/faster-whisper-large-v3-turbo` (MIT, row 165): a live org rename on a default download path. | Pass a local directory or `local_files_only=True`; pin repo **and** `revision` rather than a size name | S-WS09-019, S-WS09-429 |
| openai-whisper | Downloads `.pt` from `openaipublic.azureedge.net` into `download_root`, SHA256-checked; tokenizer `.tiktoken` files ship in the package | Pre-download and point `download_root` at the files | S-WS09-017, S-WS09-018 |
| Anything using `from_pretrained` / `hf_hub_download` (transformers, pyannote, NeMo HF loaders) | Even cached files trigger an HTTP check for newer versions | `HF_HUB_OFFLINE=1` (raises an error instead of calling the network) | S-WS09-013 |
| pyannote.audio 4.x | HF downloads (gated) and telemetry | Local paths and `PYANNOTE_METRICS_ENABLED=0`. The community-1 card documents offline use after cloning. | S-WS09-024, S-WS09-009 |
| Picovoice | AccessKey and usage reporting when online | Not fully offline by contract | S-WS09-021, S-WS09-022 |
| pyannoteAI Precision, self-hosted (on-premises; WS10 audit) | The Terms require the customer to allow the Appendix 2 telemetry requests for usage tracking and invoicing. The privacy policy lists the API key, software version, operating system, job identifiers and audio durations, "to the exclusion of any audio content, transcript, voiceprint or output". | Not fully offline by contract | S-WS09-426, S-WS09-428 |
| Transformers.js, FluidAudio, WhisperKit, sherpa-onnx | Model fetch behaviour **not verified** in this pass | Bundle the models; verify before claiming offline | — |

**Offline-mode controls for the build:**
- **Environment variables:** `HF_HUB_OFFLINE=1`, `HF_HUB_DISABLE_TELEMETRY=1`, `DO_NOT_TRACK=1`,
  `HF_HUB_DISABLE_IMPLICIT_TOKEN=1` and `PYANNOTE_METRICS_ENABLED=0`.
- **Bundled data:** ship the NLTK `punkt_tab` data and all model files, pinned by commit SHA. For WhisperX this
  includes the alignment models in `model_dir`, used with `--model_cache_only True`. torchaudio bundles download
  from `download.pytorch.org` and ignore `HF_HUB_OFFLINE` (WS10 audit).
- **No runtime code fetches:** avoid `torch.hub.load` paths such as WhisperX `--vad_method silero` (WS10 audit).
- **Platform enforcement:** a sandbox or entitlement with no network permission in offline mode, rather than
  relying on library flags.
- **Validation:** a network-disabled test run. This is a methodology recommendation; it was not executed here.

### 3.14 Supply-chain security

**Formats seen in the HF file lists:**
- **Pickle-based** (arbitrary code execution on load if the file is untrusted):
  - NVIDIA `.nemo`: a tar holding a PyTorch checkpoint. Some NVIDIA repos also ship safetensors (see the matrix
    notes).
  - pyannote and Reverb diarization `pytorch_model.bin`.
  - SpeechBrain `.ckpt`.
  - `.pt` files: FunASR, Fun-ASR-Nano, Dolphin, Omnilingual ASR and Reverb (`.pt` plus a TorchScript `.jit.zip`).
  - ESPnet OWSM `.pth`.
- **Non-pickle:** safetensors (Whisper HF, Voxtral, Granite, Qwen3-ASR, VibeVoice, Kyutai, Cohere, Nemotron 3.5);
  ONNX (Silero, WeSpeaker, sherpa-onnx, IndicConformer-600M); ggml/gguf (whisper.cpp, some NVIDIA conversions);
  CTranslate2 `model.bin` (faster-whisper); Core ML (WhisperKit, FluidAudio).

**How loaders handle pickle:**
- **PyTorch:** `torch.load` defaults to `weights_only=True` when no `pickle_module` is passed.
  `TORCH_FORCE_NO_WEIGHTS_ONLY_LOAD` can override this when the call site did not set the flag (S-WS09-415).
- **openai-whisper:** loads with `weights_only=True` after a SHA256 check of the download (S-WS09-017).
- **pyannote.audio:** loads checkpoints with **`weights_only=False`**, meaning full unpickling (S-WS09-416).
- **NeMo:** restores `.nemo` weights with torch's default, so the override variable is honoured (S-WS09-417).
- **Implication:** pyannote checkpoints must be trusted and hash-pinned, and
  `TORCH_FORCE_NO_WEIGHTS_ONLY_LOAD` must never be set in production.

**Hub protections are limited.**
- HF scans pickles for imports and runs ClamAV, but ClamAV "doesn't cover pickle exploits" (S-WS09-414).
- GPG-signed commits prove who committed a file, not that it is safe (S-WS09-414).
- Repos with custom code (e.g. `sarvamai/shuka-1`, Covo-Audio) require `trust_remote_code`, which executes Python
  from the repo. **WS10 audit (WS09-N-09): full list from the live HF file lists of all examined repos
  (2026-12-13).** Python modelling code with an `auto_map` (transformers needs `trust_remote_code`):
  `BUT-FIT/DiCoW_v3_3`, `CohereLabs/cohere-transcribe-03-2026`, `LiquidAI/LFM3-Audio-2B`,
  `ai4bharat/indic-conformer-600m-multilingual`, `microsoft/Phi-4-multimodal-instruct`,
  `moonshotai/Kimi-Audio-7B-Instruct`, `openbmb/MiniCPM-o-4_5`, `sarvamai/shuka-1`, `stepfun-ai/Step-Audio-2-mini`
  and `tencent/Covo-Audio-Chat`. Model or pipeline code without an `auto_map`:
  `ibm-granite/granite-speech-5.0-470m-turboctc-nc` and `kotoba-tech/kotoba-whisper-v2.2` (custom pipeline).
  Several of these are Cleared or Cleared-with-conditions; the licence verdict does not cover the security risk of
  running that code. Other repos ship only example, export or handler scripts (SenseVoiceSmall, vosk-model-ru,
  sherpa-onnx pyannote, mms-1b-all, multitalker-parakeet, Voxtral Realtime Arabic, pyannote 3.1 `handler.py`,
  TEN VAD), which a loader does not run.

**Controls:**
1. Pin every model to an HF commit SHA. The SHAs observed are in the source titles.
2. Verify file SHA256 values against the LFS pointers.
3. Mirror to your own CDN where the licence allows (MIT, Apache, BSD, OpenMDW, CC BY, NVIDIA OML; not NC,
   Argmax or Picovoice). Ship the notices with the files.
4. Prefer safetensors, ONNX, ggml or Core ML. Convert pickle checkpoints offline in a sandbox.
5. Do not use `trust_remote_code` in production. Vendor the reviewed code instead.
6. Watch for org renames and redirects: nyrahealth → nyralabs (API redirect), Cohere models under CohereLabs,
   Moonshine under moonshine-ai. Also watch for ungated third-party mirrors of gated models. Resolve each model to
   one canonical org and SHA. WS10 audit additions: `mobiuslabsgmbh/faster-whisper-large-v3-turbo` →
   `dropbox-dash/faster-whisper-large-v3-turbo` (HF 307, on faster-whisper's default `turbo` path);
   GitHub `argmaxinc/WhisperKit` → `argmaxinc/argmax-oss-swift` (301); Dolphin is published under both
   `DataoceanAI` (legacy) and `DataoceanAI1` (same files).

---

## 4. Contradictions and root-cause notes

| ID | Hypothesis | Evidence | Verdict |
|---|---|---|---|
| C-01 | Whisper weights could be Apache-2.0 or MIT | HF tags whisper-tiny / medium.en / large-v2 / large-v3 as Apache-2.0 and large-v3-turbo as MIT. The GitHub README says "code and model weights are released under the MIT License" (S-WS09-083); the LICENSE file is MIT (S-WS09-030). | Metadata inconsistency in the HF uploads. Both are permissive, so in practice there is no conflict. Keep the MIT notice, plus the Apache notice for HF-converted files. |
| C-02 | SenseVoice and FunASR models could be Apache-2.0 or under the FunASR Model License | SenseVoiceSmall uses the FunASR Model License; its GGUF conversion is tagged Apache-2.0 (S-WS09-142). paraformer-zh, fsmn-vad and campplus are tagged Apache-2.0, while the FunASR repo ships a separate MODEL_LICENSE for its models (S-WS09-004). | Uploader tags differ from the governing model licence. Treat these as FunASR Model License (the stricter reading) until the vendor clarifies. |
| C-03 | Sortformer and NVIDIA diarization licences could be inconsistent | v1 is CC BY-NC; streaming v2 is CC BY 4.0; v2.1 is NVIDIA OML; Nemotron-3-Diarization is OpenMDW-1.1 | Licences changed across NVIDIA releases (2025–2026). The licence belongs to each checkpoint version, so pin the exact version. |
| C-04 | Moonshine legacy models could be non-commercial | The LICENSE header calls the Community License "non-commercial", but s.III grants commercial use below US$1M revenue with registration (S-WS09-003) | Header wording versus operative clause. The operative clause governs, so these are limited commercial (Restricted). Use the MIT streaming models instead. |
| C-05 | The repo licence could cover the weights | DiariZen code is MIT but its README says the weights are CC BY-NC; `diarizen-meeting-base` is tagged MIT but is not among the README checkpoints. CrisperWhisper: MIT code, NC weights. Reverb README: the licence "applies only to the code". | Code and weight licences are separate. diarizen-meeting-base is **Unknown**. Never infer a weights licence from the repo licence. |
| C-06 | Voxtral Mini 4B Realtime Arabic could be unlicensed | No YAML licence tag; the README "License" section says Apache 2.0 | Metadata omission. Probably Apache-2.0; confirm with Mistral before shipping. |
| C-07 | Qwen2.5-Omni could be uniformly Apache-2.0 | The 7B is Apache-2.0 (license_name; LICENSE file). The 3B is under the Qwen Research License (S-WS09-029). | Licences differ by model size. The 3B is Not permitted. |
| C-08 (resolved by the WS10 audit) | Gemma audio models could share one licence | Gemma 3n uses the Gemma Terms. The Gemma 4 E2B/E4B cards say "License: Apache 2.0" (S-WS09-027), but the linked licence page returned 503 on 2026-12-12. WS10 audit (2026-12-13): the "Gemma 4 license" page in the Gemma docs Legal menu (`gemma.ai/resources/apache-2/`, S-WS09-423) is the full Apache License 2.0 text with nothing added after "END OF TERMS AND CONDITIONS". The card's `ai.google.dev` link was blocked by the fixer's corporate web filter; the WS10 verifiers report that it redirects (301) to the gemma.ai page. | **Resolved:** Google relicensed Gemma 4 to plain Apache-2.0; Gemma 3n stays on the Gemma Terms (Restricted). Gemma 4 E2B/E4B move from Cleared-with-conditions to **Cleared** (code licence still Not Independently Verified, as for other Apache-weights rows). |
| C-09 | pyannote telemetry could be opt-in | The README says it is "optional… you can choose to send"; the shipped config has `metrics_enabled: true` and `metrics.py` exports it when the variable is unset (S-WS09-008…010; re-fetched 2026-12-13) | Documentation wording versus code default. **Treat it as on by default** and set `PYANNOTE_METRICS_ENABLED=0`. |
| C-10 (rewritten by the WS10 audit) | WeSpeaker checkpoints could share one licence | The HF tags differ: resnet34 and resnet221-LM are tagged Apache-2.0, resnet34-LM is tagged CC BY 4.0, and so is pyannote's wrapper of it. But the Apache-2.0 cards are bare 31-byte YAML blocks with no body, and WeSpeaker's own policy says pretrained models follow their dataset's licence: models trained on VoxCeleb follow CC BY 4.0 (S-WS09-422). pyannote quotes that policy on its wrapper card (S-WS09-209). All three checkpoints are VoxCeleb-trained. | **Tag versus upstream policy, not a per-checkpoint licence choice** (the pre-audit reading "Follow each repo's tag" is withdrawn). Apply the stricter reading, as for FunASR in C-02: treat all three as CC BY 4.0, which makes them Cleared-with-conditions (attribution, no-technological-measures clause). Commercial use stays allowed. pyannote 3.1 still carries CC BY attribution. |
| C-11 | Mistral API data could be excluded from training by default | The help article says Free mode may train with an opt-out, and pay-as-you-go users "retain full control… right to opt out at any time" | The article does not state the pay-as-you-go default. **Unknown.** Read the Mistral ToS/DPA and set the opt-out. WS10 audit: the article's Enterprise opt-out applies to Vibe (Enterprise) only, so no Enterprise default is documented for the API either. WS10 pass B (verifier reading of the opt-out article, Not Independently Verified by the fixer): the API opt-out is an "Anonymous improvement data" toggle in Admin > Privacy, separate from Vibe's, which suggests sharing is on until switched off. Still Unknown as a documented default; switch it off. |
| C-12 | Rev.ai could never train on customer data | "Never use your content to train external AI models" (S-WS09-318) | The wording is scoped to external models; internal training is not addressed. Ask Rev. |
| C-13 | Picovoice could be fully offline | Processing is on-device, but the Terms and FAQ say usage data is stored on device and pushed to Picovoice when online, and an AccessKey is required | Offline-capable, but not zero-network or free of licence telemetry. |
| C-14 (WS10 audit) | A repo's single HF licence tag could cover every file in it | `moonshine-ai/moonshine` is tagged `license: mit` (sha 48b4e427b5), but its file list includes `onnx/merged/tiny-{ar,ja,ko,uk,vi,zh}/`. The repo LICENSE puts the legacy non-streaming non-English models (Arabic, Japanese, Korean, Mandarin, Ukrainian and Vietnamese Base/Tiny; Spanish Base) under the Moonshine AI Community License, "a non-commercial license" (S-WS09-003, S-WS09-166; re-checked 2026-12-13). | Multi-model repo with one card tag; the tag describes only part of the contents. A full `snapshot_download` brings Community-licensed files in under an MIT label. Mirror by explicit file list (English `tiny/` and `base/` paths only) and treat the row as Cleared-with-conditions. **Second instance:** `moonshine-ai/moonshine-streaming` (MIT tag, sha da30bae714) bundles `onnx/{tiny,small,medium}/ten-vad.onnx`, byte-identical (LFS SHA-256 `e10b98a0…4cdf4`) to Agora's TEN VAD, whose licence adds non-compete and own-application conditions to Apache-2.0 (S-WS09-418, S-WS09-419). Exclude that file or clear the Agora terms. |

---

## 5. Evidence gaps and open questions

**Unreachable sources**
- Fireworks AI data, retention and ToS pages (HTTP 503 / connection failures). WS10 audit: the 503 is the research
  environment's corporate web-filter block page (also for the Wayback copy, per the verifier). Fireworks terms stay
  **Unknown**; re-check from an unfiltered network before relying on Fireworks.
- Speechmatics retention and training policy (no page found). **Resolved by the WS10 audit:** 7-day Batch SaaS
  retention with early deletion (S-WS09-440) and processor-only use of Customer Data (S-WS09-441); no explicit
  training statement (§3.7).
- Pages blocked by the web filter during the WS10 audit, so their WS10 corrections rest on verifier readings and
  are marked Not Independently Verified by the fixer: Deepgram token guide (S-WS09-305), Mistral opt-out and ZDR
  articles (S-WS09-443, S-WS09-444), Sarvam ToS s.10.5(d) and s.8.2 (S-WS09-328). The Together ToS (S-WS09-321)
  could not be re-checked at all.
- pyannoteAI terms of service (404 at the URL tried). **Resolved by the WS10 audit:** the terms, retention doc and
  privacy policy were read on 2026-12-13 (S-WS09-426…428; §3.7, §3.8). Still open: whether the privacy policy's
  18-month retention of "job input data" covers audio, given the 48 h upload deletion in the retention doc.
- The llama.com licence page (503; the GitHub copy was used). WS10 audit: a verifier reports the Llama 3 licence is
  now served at `dev.meta.ai/llama/llama3/license`; the fixer could not open it (web filter), so the GitHub copy
  remains the source. The Gemma 4 licence page
  (`ai.google.dev/gemma/docs/gemma_4_license`, 503 on 2026-12-12) is no longer a gap: the WS10 audit read the text at
  `gemma.ai/resources/apache-2/` on 2026-12-13 (plain Apache-2.0, S-WS09-423; C-08).

**Licence texts not read**
- Gemma Terms (gemma-3n) and OpenRAIL (brouhaha). These verdicts are provisional.
- Reverb weights licence (behind the HF gate).
- WavLM weights: no HF licence is declared, and the `microsoft/unilm` repo licence (MIT) is not proven to cover
  separately hosted weights.

**Code licences not retrieved**
- ibm-granite/granite-speech-models and kotoba-tech/kotoba-whisper (404 or timeout). MoonshotAI/Kimi-Audio is
  resolved by the WS10 audit: its default branch is `master`, and the README licence section gives Apache-2.0 for
  Qwen2.5-derived code and MIT for the rest; there is no root LICENSE file (S-WS09-432).
- Vosk per-language model licences (only vosk-model-ru was checked).
- WhisperX alignment models (WS10 audit, WS09-ID-03): only the torchaudio defaults were checked (en MIT;
  fr/de/es/it CC BY-NC 4.0, from torchaudio's docstrings). The HF defaults for other languages
  (`DEFAULT_ALIGN_MODELS_HF`, e.g. `jonatasgrosman/wav2vec2-large-xlsr-53-*`) have no licence rows. The HF fallback
  ids that WhisperX maps the VoxPopuli bundles to (`facebook/wav2vec2-base-10k-voxpopuli-{fr,de,es,it}`) returned
  HTTP 401 from the HF API on 2026-12-13.
- ModelScope-hosted 3D-Speaker weights.

**Base-LLM dependencies not traced**
- FireRedASR2-LLM ships `Qwen2-7B-Instruct/LICENSE`. Nemotron-3.5-Transcribe-30B has base_model
  `nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16` (exact HF id, corrected by the WS10 audit; S-WS09-188) and
  ships THIRD_PARTY_NOTICES.md plus Qwen3-ASR and vLLM licence files. None of these third-party texts were read.
- ~~Canary-Qwen-2.5B (base_model `Qwen/Qwen3-1.7B`, ships a LICENSES file).~~ **Traced by the WS10 audit:** the
  LICENSES file is CC-BY-4.0 (Canary-1B-Flash) plus Apache-2.0 (Qwen3-1.7B); both allow commercial use, so ship
  both notices (S-WS09-446). The verdict stays Cleared-with-conditions for CC BY attribution.
- FireRedASR-LLM-L and Step-Audio-2-mini declare no base_model in HF metadata, so their base-LLM licences were not
  traced. Kimi-Audio also declares none, but its README says it is "based and modified from Qwen 2.5-7B"
  (Apache-2.0 on the Hub), which is compatible (WS10 audit, S-WS09-432).
- Same-vendor base models were not checked separately. Examples: Granite Speech on `ibm-granite/granite-*`,
  Voxtral on `mistralai/Ministral-3-3B-Base-2512` / `Mistral-Small-24B-Base-2501`, and DiCoW on Whisper turbo
  (from HF base_model tags). These are assumed to be covered by the derived model's licence.

**OSI status**
- ~~Whether OpenMDW-1.1 is OSI-approved: no statement was found on openmdw.ai.~~ **Closed by the WS10 audit:**
  OpenMDW is not on OSI's approved-licence list and `opensource.org/license/openmdw-1-1` returns 404 (checked
  2026-12-13, S-WS09-445). The "permissive non-OSI" class was already correct.

**Biometric law not researched**
- Whether diarization-only embeddings are BIPA or CUBI "voiceprints" (case law). For Texas, the HB 149 (e)(2)
  AI exemption (in force 2026-01-01) may cover diarization-only processing, but not identification or enrolment
  (WS10 audit, §3.9; ask counsel).
- Washington RCW 19.375 and the My Health My Data Act, Colorado's biometric amendment, CCPA/CPRA "sensitive
  personal information", UK GDPR / ICO guidance, EDPB guidance on voice, and India's DPDP Act.
- The public-act number of the BIPA single-violation amendment. FindLaw's text, current to 2025-01-01, contains
  the single-violation rule.

**Provider details not collected**
- Sub-processor lists, HIPAA BAA availability, SOC/ISO reports and data residency options for most providers.
- ~~The OpenAI data-residency guide and the TTL of `client_secrets`.~~ Resolved by the WS10 audit (§3.7, §3.8;
  S-WS09-438, S-WS09-439). Residency is now also recorded for Azure fast transcription and Soniox (§3.7).
- The ElevenLabs OEM Terms (govern embedding ElevenLabs in your own solution; named in the ToS preamble, not
  read; WS10 audit).
- Short-lived credential mechanisms for Gladia, Rev.ai, Groq, Mistral, Together, Fireworks, Alibaba, Sarvam, AWS
  and GCP.
- BYOK and key-sharing clauses in the main ToS of Deepgram, Speechmatics, Soniox, Gladia, Rev.ai, Groq, Mistral,
  Azure, AWS, GCP, Alibaba and Fireworks.

**Runtime telemetry not inspected**
- whisper.cpp, CTranslate2, sherpa-onnx, ONNX Runtime, MLX, WhisperKit, FluidAudio, NeMo and SpeechBrain.
- Transformers.js and FluidAudio model-download behaviour.

**Not researched at all**
- Model artefact signing or attestation (e.g. Sigstore for models).
- App Store and Play policies on downloading ML models after install.
- Export-control classification.

**Open legal questions for counsel**
1. Does a server-side BYOK vault breach OpenAI s.3.3(g) or Sarvam s.3.2?
2. Does encrypting CC BY weights inside the app conflict with CC BY 4.0 s.2(a)(5)(B)?
3. How enforceable and how risky are the FunASR Model License's "reference and learning purposes only" disclaimer
   and its non-disparagement forfeiture?
4. Do licences of NC training datasets carry through to CC BY weights such as OWSM?
5. (WS10 audit) Does one vendor pyannoteAI key serving many app users breach the pyannoteAI Terms' resale,
   sub-licensing and account-exploitation clauses (s.9.1)?

---

## 6. Self-verification checklist (spec §11 and brief §2)

| Criterion | Status | Why |
|---|---|---|
| §11: "A model cannot be described as commercially redistributable without verifying the applicable license" | **PARTIAL** | All 164 records (163 original + 2 WS10 additions − 1 WS10 duplicate merge) cite the licence source they rest on. Only rows whose **weights** licence (MIT, Apache, BSD or OpenMDW) is confirmed on the card or a LICENSE file are marked "Cleared" (see the §1.4 wording, corrected by the WS10 audit). 7 rows are Unknown (9 before the WS10 audit). Gemma 3n and brouhaha verdicts depend on texts not re-read (provisional); the Gemma 4 licence text was read by the WS10 audit (C-08). 20 rows carry a code licence marked "Not Independently Verified" (21 before the WS10 audit, which resolved Kimi-Audio); 13 of them are Cleared on the weights licence alone (listed in §1.4). |
| §11: a cloud model qualifies only if its identity and cloud availability can be verified | **N/A, with PARTIAL relevance** | WS09 assessed terms, not model availability. Terms pages were verified live for 17 of 18 providers; Fireworks failed (WS10 audit: blocked by the research environment's web filter). |
| §11: a local model qualifies only if downloadable weights and a functional offline inference path can be verified | **PARTIAL** | Downloadable files and gating were checked through the HF API file lists, and internet dependencies were identified (§3.13). Offline inference was not executed. |
| §11: numerical benchmark claims must be traceable | **N/A** | No benchmark rows. The legal and operational numbers (TTLs, retention days, penalties, thresholds) each cite a source. |
| §11: native diarization claims need documentation | **N/A** | Not assessed here. The Azure diarization doc was used only for privacy behaviour. |
| Brief §2.1: no fabrication; unknowns marked | **PASS** | Unretrievable items are marked Unknown or Not Independently Verified, with the attempt described (§1.5, §5) |
| Brief §2.3: evidence tiered | **PASS** | Every source has a tier. Code reading is Tier B; documentation and licences are Tier C. |
| Brief §2.4: do not conflate categories | **PASS** | `component_type` separates ASR weights, audio-LLMs, diarization, embedding, VAD, runtime, library, proprietary SDK and service clients |
| Brief §2.5: one underlying model = one record | **PASS (with caveat)** | Conversions get their own row only when licence or format differs. Cloud-hosted variants of pyannote are service clients, not duplicate models. |
| Brief §2.8: preserve contradictions | **PASS** | C-01…C-14 (C-14 added by the WS10 audit) |
| Brief §2.9: do not claim to have run anything | **PASS** | Only read-only fetches and reading of published files |
| Brief §3: lowercase HF ids | **PASS** | Runtime and library rows use lowercase `org/repo` slugs (one composite Picovoice row) |
| Brief §4: incremental writes, exact paths and headers | **PASS** | Both CSV headers match the brief exactly; the files were regenerated after each verification batch |

---

### Appendix A. HF repositories examined (139)

- **ai4bharat**: indic-conformer-600m-multilingual (S-WS09-101), IndicConformer (S-WS09-102), indic-seamless (S-WS09-228)
- **alphacep**: vosk-model-ru (S-WS09-103)
- **argmaxinc**: speakerkit-pro (S-WS09-104), whisperkit-coreml (S-WS09-105), whisperkit-pro (S-WS09-106)
- **BUT-FIT**: diarizen-meeting-base (S-WS09-107), diarizen-wavlm-base-s80-md (S-WS09-108), diarizen-wavlm-large-s80-md (S-WS09-109), diarizen-wavlm-large-s80-md-v2 (S-WS09-110), DiCoW_v3_3 (S-WS09-111)
- **CohereLabs**: cohere-transcribe-03-2026 (S-WS09-112), cohere-transcribe-2.0 (S-WS09-113), cohere-transcribe-2.0-nano (S-WS09-114)
- **csukuangfj**: sherpa-onnx-pyannote-segmentation-3-0 (S-WS09-115)
- **DataoceanAI**: dolphin-base (S-WS09-116), dolphin-small (S-WS09-117)
- **distil-whisper**: distil-large-v3 (S-WS09-118), distil-large-v3.5 (S-WS09-119)
- **espnet**: owsm_ctc_v4_1B (S-WS09-120), owsm_v4_medium_1B (S-WS09-121)
- **facebook**: mms-1b-all (S-WS09-122), mms-300m (S-WS09-123), omniASR-CTC-1B (S-WS09-124), omniASR-LLM-7B (S-WS09-125), seamless-m4t-v2-large (S-WS09-126)
- **FireRedTeam**: FireRedASR-AED-L (S-WS09-127), FireRedASR-LLM-L (S-WS09-128), FireRedASR2-AED (S-WS09-129), FireRedASR2-LLM (S-WS09-130), FireRedVAD (S-WS09-131)
- **FluidInference**: parakeet-tdt-0.6b-v3-coreml (S-WS09-132), silero-vad-coreml (S-WS09-133), speaker-diarization-coreml (S-WS09-134)
- **funasr**: campplus (S-WS09-135), fsmn-vad (S-WS09-136), paraformer-en (S-WS09-137), paraformer-zh (S-WS09-138)
- **FunAudioLLM**: Fun-ASR-MLT-Nano-2512 (S-WS09-139), Fun-ASR-Nano-2512 (S-WS09-140), SenseVoiceSmall (S-WS09-141), SenseVoiceSmall-GGUF (S-WS09-142)
- **ggerganov**: whisper.cpp (S-WS09-143)
- **google**: gemma-3n-E4B-it (S-WS09-144), gemma-4-E2B-it (S-WS09-145), gemma-4-E4B-it (S-WS09-146), medasr (S-WS09-147)
- **ibm-granite**: granite-4.0-1b-speech (S-WS09-148), granite-speech-3.3-2b (S-WS09-149), granite-speech-3.3-8b (S-WS09-150), granite-speech-4.1-2b (S-WS09-151), granite-speech-5.0-2b (S-WS09-152), granite-speech-5.0-470m-turboctc-nc (S-WS09-229), granite-speech-5.0-470m-turboctc (S-WS09-230)
- **kotoba-tech**: kotoba-whisper-v2.0-faster (S-WS09-153), kotoba-whisper-v2.2 (S-WS09-154)
- **kyutai**: stt-1b-en_fr (S-WS09-155), stt-2.6b-en (S-WS09-156)
- **LiquidAI**: LFM2-Audio-1.5B (S-WS09-157), LFM3-Audio-2B (S-WS09-158)
- **microsoft**: VibeVoice-ASR (S-WS09-159), VibeVoice-ASR-Streaming-7B (S-WS09-160), wavlm-base-plus (S-WS09-161), wavlm-large (S-WS09-162), Phi-4-multimodal-instruct (S-WS09-231)
- **mistralai**: Voxtral-Mini-3B-2507 (S-WS09-163), Voxtral-Mini-4B-Realtime-2602 (S-WS09-164), Voxtral-Mini-4B-Realtime-Arabic (S-WS09-165), Voxtral-Small-24B-2507 (S-WS09-232)
- **moonshine-ai**: moonshine (S-WS09-166), moonshine-base (S-WS09-167), moonshine-base-zh (S-WS09-168), moonshine-es (S-WS09-169), moonshine-streaming (S-WS09-170), moonshine-streaming-medium (S-WS09-171), moonshine-streaming-small-ja (S-WS09-172), moonshine-tiny (S-WS09-173), moonshine-tiny-ja (S-WS09-174)
- **moonshotai**: Kimi-Audio-7B-Instruct (S-WS09-233)
- **nvidia**: canary-180m-flash (S-WS09-175), canary-1b (S-WS09-176), canary-1b-flash (S-WS09-177), canary-1b-v2 (S-WS09-178), canary-qwen-2.5b (S-WS09-179), diar_sortformer_4spk-v1 (S-WS09-180), diar_streaming_sortformer_4spk-v2 (S-WS09-181), diar_streaming_sortformer_4spk-v2.1 (S-WS09-182), multitalker-parakeet-streaming-0.6b-v1 (S-WS09-183), Nemotron-3-Diarization (S-WS09-184), nemotron-3.5-asr-streaming-0.6b (S-WS09-185), nemotron-labs-unified-asr-0.6b (S-WS09-186), nemotron-speech-streaming-en-0.6b (S-WS09-187), NVIDIA-Nemotron-3.5-Transcribe-30B-A4B (S-WS09-188), parakeet-ctc-1.1b (S-WS09-189), parakeet-rnnt-1.1b (S-WS09-190), parakeet-tdt-0.6b-v2 (S-WS09-191), parakeet-tdt-0.6b-v3 (S-WS09-192), parakeet-tdt-1.1b (S-WS09-193), parakeet-unified-en-0.6b (S-WS09-194), parakeet_realtime_eou_120m-v1 (S-WS09-195)
- **nyralabs**: CrisperWhisper (S-WS09-234)
- **onnx-community**: silero-vad (S-WS09-196)
- **openai**: whisper-large-v2 (S-WS09-197), whisper-large-v3 (S-WS09-198), whisper-large-v3-turbo (S-WS09-199), whisper-medium.en (S-WS09-200), whisper-tiny (S-WS09-201)
- **openbmb**: MiniCPM-o-4_5 (S-WS09-202)
- **pyannote**: brouhaha (S-WS09-203), segmentation-3.0 (S-WS09-204), speaker-diarization-3.1 (S-WS09-205), speaker-diarization-community-1 (S-WS09-206), speaker-diarization-community-1-cloud (S-WS09-207), speaker-diarization-precision (S-WS09-208), wespeaker-voxceleb-resnet34-LM (S-WS09-209)
- **Qwen**: Qwen2-Audio-7B-Instruct (S-WS09-210), Qwen2.5-Omni-3B (S-WS09-211), Qwen2.5-Omni-7B (S-WS09-212), Qwen3-ASR-0.6B (S-WS09-213), Qwen3-ASR-1.7B (S-WS09-214), Qwen3-ForcedAligner-0.6B (S-WS09-215), Qwen3-Omni-30B-A3B-Instruct (S-WS09-216)
- **Revai**: reverb-asr (S-WS09-235), reverb-diarization-v1 (S-WS09-236), reverb-diarization-v2 (S-WS09-237)
- **sarvamai**: shuka-1 (S-WS09-238)
- **speechbrain**: spkrec-ecapa-voxceleb (S-WS09-217), spkrec-resnet-voxceleb (S-WS09-218), vad-crdnn-libriparty (S-WS09-219)
- **stepfun-ai**: Step-Audio-2-mini (S-WS09-220)
- **Systran**: faster-whisper-large-v3 (S-WS09-221)
- **tencent**: Covo-Audio-Chat (S-WS09-239)
- **TEN-framework** (WS10 audit addition, not counted in the 139): ten-vad (S-WS09-419)
- **dropbox-dash** (WS10 audit addition, not counted in the 139): faster-whisper-large-v3-turbo (S-WS09-429)
- **Wespeaker**: wespeaker-voxceleb-resnet221-LM (S-WS09-222), wespeaker-voxceleb-resnet34 (S-WS09-223), wespeaker-voxceleb-resnet34-LM (S-WS09-224)
- **XiaomiMiMo**: MiMo-Audio-7B-Instruct (S-WS09-225), MiMo-V2.5-ASR (S-WS09-226)
- **zai-org**: GLM-ASR-Nano-2512 (S-WS09-227)

---

## Audit corrections (WS10, 2026-12-13)

The independent WS10 audit checked 652 WS09 claims through three lenses and raised 48 findings (1 critical,
7 important, 40 minor). The fixer re-checked them against live pages on 2026-12-13. The full disposition log, with
evidence URLs, is `workstreams/WS10-audit/WS09.md`; it takes precedence over the pre-audit text. Corrections in the
body are marked "WS10".

**Outcome:** 45 applied (2 of them only in part), 1 rejected with evidence, 2 left unresolved with caveats. No
critical finding is open.

**Record counts after the audit:** `WS09-licenses.csv` holds 164 records: 163 original, plus row 164
`ten-framework/ten-vad` and row 165 `dropbox-dash/faster-whisper-large-v3-turbo`, minus the duplicate
`argmaxinc/whisperkit` (row 138, merged into row 139). The §3.6 matrix keeps numbers 1-165, and 138 is a "merged"
placeholder; no number was reused. Verdicts: **71 Cleared / 59 Cleared-with-conditions / 14 Restricted / 13 Not
permitted / 7 Unknown** (pre-audit: 73 / 57 / 11 / 13 / 9 over 163 rows). `WS09-sources.csv` has 300 rows: 268
original (267 distinct documents) plus S-WS09-418 to S-WS09-449.

**Verdict changes (pass A, critical and important findings):**

| Record | Before → after | Finding | Why |
|---|---|---|---|
| `moonshine-ai/moonshine` | Cleared → Cleared-with-conditions | WS09-ID-01 (critical) | The MIT-tagged repo also holds Community-licensed (non-commercial) non-English Tiny files. Mirror the English files only. New contradiction **C-14**. |
| `moonshine-ai/moonshine-streaming` | Cleared → Cleared-with-conditions | WS09-ID-02 | Bundles Agora's TEN VAD (`ten-vad.onnx`). New row 164 `ten-framework/ten-vad` (Restricted). |
| `wespeaker/wespeaker-voxceleb-resnet34`, `-resnet221-lm` | Cleared → Cleared-with-conditions | WS09-N-01 | WeSpeaker's upstream policy makes VoxCeleb models CC BY 4.0 despite the bare Apache-2.0 tag. C-10 rewritten. |
| `google/gemma-4-e4b-it`, `-e2b-it` | Cleared-with-conditions → Cleared | WS09-COM-11 (with ID-07, N-06) | The Gemma 4 licence page is plain Apache-2.0. C-08 resolved. |
| `pyannote/speaker-diarization-precision`, `-community-1-cloud` | Unknown → Restricted | WS09-COM-17 | pyannoteAI Terms found and read (no resale, sub-licensing or account exploitation; no training on customer data). |

**Other pass A corrections:**
- WhisperX offline inventory: torchaudio alignment downloads ignore `HF_HUB_OFFLINE`, and the default fr/de/es/it
  alignment models are CC BY-NC 4.0 (WS09-ID-03).
- Mistral: the "Enterprise opted out" statement applies to Vibe, not the API (WS09-N-05, with ID-06 and COM-07).
- Texas CUBI as amended by HB 149 (TRAIGA), effective 2026-01-01, with its AI exemption (WS09-COM-14).

**Pass B (minor findings): what changed**
- **Records:**
  - WS09-ID-09: `argmaxinc/whisperkit` and `argmaxinc/argmax-oss-swift` are one renamed GitHub repo, so they are
    now one record.
  - WS09-ID-05: row 165 added for faster-whisper's default `turbo` download, which now redirects from
    `mobiuslabsgmbh` to `dropbox-dash`. §3.13 lists all of faster-whisper's size-name mappings.
  - Net effect on verdicts: none (Cleared −1 +1). Runtime/library rows: 25 → 24.
- **Types and lifecycle:**
  - `facebook/mms-300m` retyped as an SSL encoder that needs fine-tuning (WS09-ID-16).
  - Argmax Pro rows retyped as ASR and diarization respectively. SpeakerKit Pro repackages Nemotron-3-Diarization
    (still OpenMDW), Sortformer v2.1 and pyannote components (WS09-ID-04).
  - CrisperWhisper v1 deprecated; 2.0 is also non-commercial (WS09-ID-08).
  - pyannote 3.1 is legacy (WS09-ID-14).
  - The AI4Bharat cards recommend Indic-Transcribe (WS09-ID-13).
  - Dolphin has a `DataoceanAI1` mirror (WS09-ID-15).
  - New candidates are recorded in §2.2 without matrix rows, because their licence texts were not read.
- **Licence facts:**
  - Kimi-Audio code licence: Apache-2.0 for the Qwen2.5-derived parts and MIT for the rest; base LLM Qwen2.5-7B
    (WS09-ID-12).
  - Kyutai code split: MIT for Python and the web client, Apache-2.0 for the Rust backend (WS09-N-02).
  - OpenMDW-1.1 is not OSI-approved (WS09-N-11).
  - Exact Nemotron-3.5-Transcribe base-model id (WS09-N-12).
  - Canary-Qwen LICENSES file: CC BY 4.0 plus Apache-2.0 (WS09-COM-13).
  - FluidInference NOTICE scope, and the CC BY 4.0 `plda/` files in the DiariZen repos (WS09-COM-16).
  - Picovoice wrapper licences: all four checked (WS09-ID-17).
  - §1.4 "Cleared" reworded to match practice: weights confirmed, code licence permissive or not verified. The 13
    rows that rest on the weights licence alone are listed there (WS09-N-07).
- **Provider terms (§3.7, §3.8):**
  - OpenAI client secrets: default 600 s, configurable 10-7,200 s, and not single-use (WS09-COM-01).
  - OpenAI data residency, with storage-only regions for audio (WS09-COM-15).
  - Deepgram token TTL: configurable up to 3,600 s (WS09-ID-10, N-03, COM-02).
  - ElevenLabs OEM Terms citation corrected (WS09-ID-11, N-04, COM-06).
  - AssemblyAI bans "competitive analysis or benchmarking", which matters for any head-to-head benchmark
    (WS09-COM-04).
  - Azure fast-transcription region (WS09-COM-03).
  - Speechmatics 7-day retention (WS09-COM-05).
  - Alibaba stores call data (WS09-COM-08).
  - Soniox regions (WS09-COM-10).
  - Mistral API opt-out toggle and ZDR scope (WS09-COM-07).
  - Sarvam s.10.5(d) flow-down and s.8.2 transfers (WS09-COM-09).
- **Supply chain (§3.14):**
  - Full list of the 12 examined repos that ship modelling or pipeline code (`trust_remote_code` risk; WS09-N-09).
  - New org renames to watch.
- **Method notes:**
  - The Fireworks "503" (and later blocks on several sites) is the research environment's corporate web filter,
    not a provider outage (WS09-COM-12).
  - S-WS09-016 duplicates S-WS09-059 (WS09-N-10).
  - The "4,494 entries" count is approximate and cannot be reproduced (WS09-N-13).

**Rejected:** WS09-N-08. The Hugging Face pickle page itself says a GPG signature "does not guarantee that your
file is safe, but it does guarantee the origin of the file", so the §3.14 sentence and its citation stand.

**Still open, or resting on readings the fixer could not repeat:**
- **Together AI (WS09-ID-18):** the terms could not be re-read, and the rows carry a "not re-verified" caveat.
- **Fireworks:** terms are still Unknown.
- **Corrections that rest on WS10 verifier readings,** because the web filter blocked the fixer: Deepgram TTL,
  the Mistral opt-out and ZDR details, Sarvam s.10.5(d) / s.8.2, and the Gemma 4 `ai.google.dev` redirect. Each
  is marked "Not Independently Verified by the fixer".
- **Not given rows,** because their licence texts are gated or unread: Indic-Transcribe, the CrisperWhisper 2.0
  `_pro` models, the Dolphin dialect models and the ElevenLabs OEM Terms.
- **Kept as they are:** the Picovoice composite record and the `openai/whisper (package)` id, so existing
  references stay valid. Use `picovoice/leopard` / `cheetah` / `falcon` as join keys.
