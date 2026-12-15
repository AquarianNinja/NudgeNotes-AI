# WS02 — Local and Offline ASR Model Discovery

> Status: COMPLETE (2026-12-13); audited and corrected by WS10 on 2026-12-13 (corrections are marked "WS10 audit" inline; disposition log and re-review verdict: `workstreams/WS10-audit/WS02.md`).
> Data: `data/partials/WS02-models.json` (61 records), `data/partials/WS02-benchmarks.csv` (179 rows),
> `data/partials/WS02-sources.csv` (111 sources).
> Sources accessed 2026-12-12 to 2026-12-13. Nothing in this report was run, installed or benchmarked by
> WS02. Every number is published evidence, tagged with its tier.

## 1. Scope and method

- **Assignment** (spec §06 Agent 02, §11, §13 Leaderboard B):
  - Find at least 20–30 downloadable ASR candidates and shortlist the 10 strongest.
  - Evaluate size, memory, installation complexity, speed, accuracy and device compatibility.
  - Keep mobile-local, desktop-local and server-local suitability separate.
  - List OS engines without downloadable weights separately.
- **Qualification rule** (§11): a local model qualifies only if downloadable weights (or equivalent local
  artefacts) and a documented offline inference path were verified. For every Hugging Face record, WS02
  read the Hub API: revision SHA, created and modified dates, gating, licence field and file sizes.
  WS02 also read the model card (raw README) and at least one documented local runtime.
- **Sources**:
  - Hugging Face Hub API and raw model cards.
  - `.eval_results/open_asr_leaderboard.yaml` mirrors inside model repos.
  - Open ASR Leaderboard (OAL) paper, arXiv 2510.06961v4 (Tier A).
  - OAL Space source code and changelog (v1.19.0).
  - Vendor technical reports: VibeVoice-ASR 2601.18184 and VibeVoice-ASR-BitNet 2607.21075.
  - Runtime READMEs: whisper.cpp, faster-whisper, WhisperKit, NeMo-Speech.cpp, FluidAudio, parakeet-mlx,
    onnx-asr, sherpa-onnx, transcribe.cpp, Moonshine, Kyutai DSM, Picovoice Leopard.
  - Official platform docs from Apple, Android, ML Kit, MDN and Microsoft Learn.
- **Environment limits**:
  - WebSearch was unavailable (provider error), so discovery used Hub API listings by author and task
    instead of open web search.
  - The live OAL Space (`*.hf.space`) was unreachable and its results datasets are gated, so no live
    leaderboard row was read. OAL numbers come from:
    - the OAL paper (Tier A);
    - vendor-repo yaml mirrors (Tier C);
    - OAL tables relayed in model cards: v1.18.0 (4 Dec 2026) in the Cohere Transcribe 2 card, and
      v1.18.2 (9 Dec 2026) in the TheStage card. These are Tier C, labelled "relayed". In the Cohere card
      only the competitor rows come from v1.18.0. The Cohere 2.0 and Nano rows are vendor-supplied, because
      OAL listed those models only from v1.18.1 (7 Dec 2026) (WS10 audit).
  - Gated cards could not be read: IndicConformer, Kroko XL, cohere-transcribe-03-2026, VoxNexus, MedASR.
- **OAL methodology drift**, from the Space changelog, S-WS02-002. Numbers from different dates are not
  comparable:
  - Tedlium removed 2026-05-20.
  - H200 hardware and a new English normaliser from 2026-06-24.
  - Cleaned AMI, GigaSpeech and VoxPopuli splits from 2026-07-07.
  - Earnings22-Cleaned-AA-chunked from 2026-08-21.
  - URGENT24 added 2026-10-09.
  - LibriSpeech removed from the default average 2026-11-02.
  - Current default: 7 public sets plus 2 private sets ("9-set average").
- **Record policy**:
  - One model is one record. All `routes` are empty because these are local-only records.
  - The model id is the lowercase Hugging Face repo id. There are two exceptions: the Vosk model is hosted at
    alphacephei.com, and OS engines use `<vendor>/<api-name>`.
  - Picovoice Leopard is a proprietary on-device SDK and is labelled separately.
  - The six OS or browser engines are records with `category: os-engine` and are listed separately in §3.9.
  - **Release dates (WS10 audit).** `release_date` is the vendor's public release date where a vendor page
    states one: a model-card "Release Date" section, an announcement or a GitHub news entry. Hub repo
    creation (`createdAt`) can precede the public release by days or weeks. For example, the Nemotron 3.5
    Transcribe repo was created 2026-10-07, and the model was released 2026-10-28. No day-level vendor date
    was found for 29 records. For those, `release_date` is still the repo creation date, or a value
    corroborated only at month level (SenseVoice, Dolphin, and Fun-ASR-Nano / GLM-ASR-Nano by their "2512"
    suffix), and `notes` flags it as Not Independently Verified.
  - **Category rule (WS10 audit).** `audio-llm` means the decoder is a pretrained LLM. This covers:
    - general audio LLMs: Voxtral, Phi-4-multimodal, Gemma 4, Nemotron 3.5 Transcribe 30B;
    - ASR-specialised speech-LLMs: Qwen3-ASR and its fine-tune Rumble-2-Flash, Fun-ASR-Nano, GLM-ASR-Nano,
      Granite Speech 5.0 2B / 4.0-1B, Canary-Qwen, OmniASR-LLM, the VibeVoice-ASR family, MOSS.

    `dedicated-asr` means an encoder with a CTC, transducer or task-specific attention decoder: Whisper,
    Parakeet, Canary, Cohere Transcribe, Granite TurboCTC, Moonshine and others. LLM-decoder models carry
    extra hallucination and latency caveats in Leaderboard B.

## 2. Discovery log

**Counts:**
- 61 records in total: 54 downloadable-weight model records, 1 proprietary on-device SDK and 6 OS or browser
  engines.
- The discovery log in §2.2 has 35 more rows (3 added by the WS10 audit), covering about 43 further named
  candidates. These are variants,
  superseded releases, gated or unreadable repos, and rejected candidates. Some have checked metadata.
- Candidates considered in total: **about 100**.

### 2.1 Candidates with records (54 downloadable + 1 proprietary SDK)

| Family | Records (model_id) | Notes |
|---|---|---|
| Whisper + derivatives | openai/whisper-large-v3, openai/whisper-large-v3-turbo, openai/whisper-small, distil-whisper/distil-large-v3.5, nyralabs/crisperwhisper, thestageai/thewhisper-large-v3-turbo, kotoba-tech/kotoba-whisper-v2.2 | CrisperWhisper is CC-BY-NC (non-commercial). TheStage optimised engines need a vendor token. |
| NVIDIA | nvidia/parakeet-tdt-0.6b-v2, nvidia/parakeet-tdt-0.6b-v3, nvidia/nemotron-speech-streaming-en-0.6b, nvidia/nemotron-3.5-asr-streaming-0.6b, nvidia/canary-1b-v2, nvidia/canary-qwen-2.5b, nvidia/canary-180m-flash, nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b, nvidia/multitalker-parakeet-streaming-0.6b-v1 | canary-qwen-2.5b was removed from OAL on 2026-12-09 (no reason stated). |
| Parakeet derivatives | moondream/parakeet-ultra | Runs on the Moondream Photon runtime: NVIDIA GPUs only, no API key needed for local models, runtime licence not declared. |
| Qwen | qwen/qwen3-asr-1.7b, qwen/qwen3-asr-0.6b | Qwen3-ASR-Flash is API-only (Hub returns 401). |
| Mistral | mistralai/voxtral-mini-3b-2507, mistralai/voxtral-mini-4b-realtime-2602, mistralai/voxtral-small-24b-2507 | The Transcribe 3 models are API-only (no weights in the org listing, S-WS02-035). The hosted API twin of Voxtral Realtime 2602 is deprecated from 2026-10-31 (retiring 2027-04-30); the open weights remain available (S-WS02-088). |
| Cohere | coherelabs/cohere-transcribe-03-2026, coherelabs/cohere-transcribe-2.0, coherelabs/cohere-transcribe-2.0-nano | 03-2026 is gated (auto) and still listed as Live by Cohere: superseded, not deprecated. The 2.0 family is ungated and was publicly released 2026-12-07 (repos created 2026-12-04). |
| IBM | ibm-granite/granite-speech-5.0-2b, ibm-granite/granite-speech-5.0-470m-turboctc, ibm-granite/granite-4.0-1b-speech | Releases 3.3, 4.1 and 4.1-plus/nar are superseded (discovery log). |
| Microsoft | microsoft/vibevoice-asr, microsoft/vibevoice-asr-bitnet, microsoft/vibevoice-asr-streaming-7b, microsoft/phi-4-multimodal-instruct | VibeVoice-ASR family: MIT, but Microsoft's VibeVoice README says the models are intended for research and development, and does not recommend commercial or real-world use without further testing (S-WS02-093). |
| Speaker-attributed LLM | openmoss-team/moss-transcribe-diarize | |
| Google | google/gemma-4-e4b-it | Gemma 4 E2B and Gemma 4 12B Unified are in the discovery log. |
| On-device specialists | moonshine-ai/moonshine-streaming-tiny, moonshine-ai/moonshine-streaming-small, moonshine-ai/moonshine-streaming-medium, kyutai/stt-1b-en_fr, kyutai/stt-2.6b-en, cactus-compute/whistle, banafo/kroko-asr, alphacephei/vosk-model-small-en-us-0.15 | |
| FunASR / Chinese ecosystem | funaudiollm/sensevoicesmall, funaudiollm/fun-asr-nano-2512, fireredteam/fireredasr2-aed, dataoceanai/dolphin-small, zai-org/glm-asr-nano-2512 | |
| Regional / multilingual | ai-sage/gigaam-v4, ai-sage/gigaam-multilingual-v2, hf-audio/omniasr-llm-7b-v2, hf-audio/omniasr-ctc-300m-v2, facebook/mms-1b-all, reazon-research/reazonspeech-k2-v2, reson8/rumble-2-flash | facebook/mms-1b-all also represents the wav2vec2/XLS-R family. reson8/rumble-2-flash is a fine-tune of Qwen3-ASR-0.6B (`audio-llm`). |
| Proprietary on-device SDK | picovoice/leopard | Model files are downloadable but run only inside the proprietary engine. AccessKey validation needs internet. Excluded from the top 10. |

### 2.2 Discovery-log-only candidates (metadata verified, no record) and rejections

| Candidate | Verified metadata | Disposition / reason |
|---|---|---|
| openai/whisper-tiny, -base | Apache-2.0. ggml: tiny 78 MB, base 148 MB. whisper.cpp RAM: tiny ~273 MB, base ~388 MB (S-WS02-009/010) | Covered by the whisper-small record. Accuracy too low for meetings. |
| nvidia/parakeet-tdt_ctc-110m | CC-BY-4.0, 459 MB, 2024-09 | English-only. No recent evidence. |
| nvidia/parakeet-unified-en-0.6b | 2026-04-07, NVIDIA Open Model License, 2.47 GB | Card not read. Follow-up candidate (WS08). |
| nvidia/nemotron-labs-unified-asr-0.6b | 2026-08-21, OpenMDW-1.1, 2.51 GB. Listing text: "unified … offline and streaming multilingual" | Card not read. Follow-up candidate. |
| "Nemotron 3.5 Transcribe Lite" (FluidInference/nemotron-3.5-transcribe-lite-coreml) | OpenMDW-1.1, 2026-10-28, English. Unofficial community Core ML port: the ~600M Nemotron 3.5 Transcribe ASR encoder plus the CTC timestamp head, without the LLM, paired with Nemotron-3-Diarization (S-WS02-091) | Identity verified (WS10 audit). Not an NVIDIA release; the card says the transcript is "much rougher" without the LLM. Apple-device lead only. |
| moondream/parakeet-redux | CC-BY-4.0, 179 MB ternary, 2026-09-18. "Built for CPUs and Apple silicon" (S-WS02-074) | Strong phone/laptop lead. No independent numbers. FluidAudio has a Core ML port. |
| FermionResearch/Phonon-2 / Phonon-2.5 | CC-BY-4.0, MLX. 164 MB / 319 MB. Phonon-2.5 yaml (self-sourced): mean 5.70, AMI 8.99 | Phonon-2 was removed from OAL 2026-11-20. Cards not read. Apple-silicon lead. |
| ishiki-labs/ishiki-asr-1.0 | CC-BY-4.0, 26.6 GB, 13.31B "weight-space programming", trust_remote_code. OAL v1.18.0 relay: Avg(9) 5.02 | **Rejected for the shortlist**: opaque provenance, single 26.6 GB checkpoint, remote code. Relay rows kept in the benchmarks CSV. |
| Musci-research/Musci-ASR-qwen-1019-hf | Apache-2.0, 2026-10-27, 2.04B, 4.08 GB. Community GRPO fine-tune of Qwen3-ASR-1.7B ("not an official Qwen release"), trained on a mixture built from the public OAL training datasets. Cohere-card relay (OAL v1.18.0): Avg(9) 5.70, AMI-Cleaned 6.53, private conversational 12.32, RTFx 775 (S-WS02-076, S-WS02-032) | Added by the WS10 audit; not shortlisted. In-domain for the public OAL sets (contamination caveat). On the held-out private sets it matches its base model (conversational 12.32 vs 12.29; scripted 2.96 vs 2.87). Relay rows B-WS02-171..174. |
| Banafo/KrokoMusci | Gated (auto), licence "other", 2026-11-27. Bundles the same Musci-ASR checkpoint (identical size and hash prefix) with a Kroko Zipformer; added to OAL in v1.18.0 (S-WS02-077) | Added by the WS10 audit. Gated, custom licence. Not evaluated. |
| Edge0/Audio8-ASR-Infinite | Apache-2.0, 8.19 GB, 2026-09-21 | Sibling Audio8-ASR-0.1B was removed from OAL 2026-12-09. Card not read. |
| netease-youdao/Confucius4-R2T2 | NetEase model-use licence, 4.09 GB | Custom licence. Card not read. |
| FluidVoice-Labs/fluid-speech-pro | CC-BY-4.0, 5.14 GB, 25 languages | Card not read. |
| voxnexusai/VoxNexus-ASR-en-24M-v1 | Gated, community licence, 337 MB | Gated. Not evaluated. |
| google/medasr | Gated, Health AI Developer Foundations licence | Medical domain. Out of scope. |
| XiaomiMiMo/MiMo-V2.5-ASR | MIT, 32.1 GB | Server-only. Card not read. |
| moonshotai/Kimi-Audio-7B-Instruct | MIT, 42.6 GB, 2025-05 | General audio LLM, 42 GB. Superseded on ASR evidence. |
| stepfun-ai/Step-Audio-2-mini | Apache-2.0, 17.9 GB | General audio LLM. Card not read. |
| Qwen/Qwen3-Omni-30B-A3B-Instruct | Licence field "other / apache-2.0", 70.5 GB | Omni model. Server-only. Not ASR-specialised. |
| mistralai/Voxtral-Mini-4B-Realtime-Arabic | 2026-10-08, 17.7 GB. No licence field in the Hub metadata, but the card text says Apache 2.0 (S-WS02-108) | Regional variant. |
| nyralabs/CrisperWhisper2.0_large | nyra-health non-commercial research licence | Non-commercial. |
| FireRedTeam/FireRedASR2-LLM | Apache-2.0, 18.9 GB (includes Qwen2-7B-Instruct) | Server variant of the FireRedASR2-AED record. |
| FunAudioLLM/Fun-ASR-MLT-Nano-2512 | Apache-2.0, 31 languages, 1.99 GB | Variant of the fun-asr-nano record. |
| funasr/paraformer-zh | Apache-2.0, 889 MB, 2024-02 | Mandarin Paraformer seed. Older than SenseVoice and Fun-ASR. |
| efficient-speech/lite-whisper-large-v3-turbo | Apache-2.0, 2.46 GB, 2025-02 | Whisper derivative. No 2026 evidence. |
| aiola/whisper-medusa-v1 | MIT, 6.25 GB, 2024-08 | Whisper derivative. No 2026 evidence. |
| google/gemma-4-E2B-it | Apache-2.0, 10.3 GB. FLEURS 0.09 (card) | Variant of the gemma-4-e4b record. 30 s audio limit. |
| google/gemma-4-12B-it (Gemma 4 12B Unified) | Apache-2.0, released 2026-06-03, 11.96B, encoder-free with native audio input (S-WS02-089, S-WS02-090) | Added by the WS10 audit. Identity verified, not benchmarked. Same family as the gemma-4-e4b record. |
| ai4bharat/indic-conformer-600m-multilingual | Gated (auto), MIT, ONNX, custom_code, 2.56 GB | Card unreadable (login required). **Languages Not Independently Verified.** |
| Banafo/Kroko-ASR-XL-EN-Offline | Gated, "kroko-community-model-license-2.1" | Card unreadable. |
| sherpa-onnx streaming Zipformer packs (e.g. csukuangfj/sherpa-onnx-streaming-zipformer-zh-2025-06-30, -small-ru-vosk-2025-08-16) | Hub listing (S-WS02-003) | Runtime model packs. ReazonSpeech and Kroko records cover the Zipformer family. |
| IBM granite-speech-4.1-2b / -plus / -nar, 3.3-2b/8b | Family listing | Superseded by Granite Speech 5.0. |
| ibm-granite/granite-speech-5.0-470m-turboctc-nc | CC-BY-NC-SA-4.0, research and non-commercial use only, English-only 470M CTC, released 2026-08-25, repo created 2026-08-17 (S-WS02-082) | Verified (WS10 audit). Not eligible for the commercial shortlist. Do not confuse it with the Apache-2.0 turboctc record: several community conversions with an `-nc` suffix (GGUF, MLX) carry this non-commercial licence. |
| Picovoice Cheetah | — | Not verified this session. |
| ai-sage/GigaAM-v3, FunAudioLLM Fun-ASR-Nano-2512-hf, Cactus-Compute Phonon-Nano | Names seen in listings or OAL changelog | Not checked further. |

## 3. Findings

### 3.1 Headline findings
1. **The open frontier moved in Q4 2026.** The 9-set average table in the Cohere Transcribe 2 card (Tier C,
   S-WS02-032) relays its competitor rows from OAL v1.18.0 (4 Dec 2026). Its two Cohere rows are
   vendor-supplied, because OAL listed those models only from v1.18.1 (7 Dec 2026). The table below is a
   subset of the open models in that table; ishiki-asr-1.0 (5.02), rejected for the shortlist, is left out.

   | Model | 9-set average WER |
   |---|---|
   | Cohere Transcribe 2.0 (2B, Apache-2.0) | 4.97 (vendor-supplied) |
   | TheStage thewhisper-large-v3-turbo (809M, CC-BY-4.0; optimised engines token-gated) | 5.65 |
   | Musci-ASR-qwen-1019-hf (2.04B, Apache-2.0; community fine-tune of Qwen3-ASR-1.7B) | 5.70 |
   | Cohere Transcribe 2.0 Nano (450M) | 5.77 (vendor-supplied) |
   | Nemotron 3.5 Transcribe 30B | 6.13 |
   | Qwen3-ASR-1.7B | 6.15 |
   | Parakeet TDT 0.6B v3 | 6.95 |
   | Whisper large-v3 | 8.24 |

   - Both Cohere models are about a week old (public release 2026-12-07). They have only vendor evidence,
     and 4.97 / 5.77 have not been checked against the live board (WS03).
   - Nano ranks 5th among the open models in that table, but it is still the most accurate per byte.
   - Musci-ASR was trained on a mixture built from the OAL training sets. On the held-out private
     conversational set it scores 12.32, the same as its base Qwen3-ASR-1.7B (12.29).
2. **Parakeet TDT 0.6B v3 is the most portable strong model.**
   - Tier A evidence: OAL paper 6.32 WER, RTFx 3330. The paper's authors include NVIDIA NeMo researchers.
     Code and data are open, but for NVIDIA models it is not a fully third-party evaluation (S-WS02-001).
   - CC-BY-4.0 licence.
   - Official or vendor runtimes across iOS/macOS (FluidAudio Core ML/ANE), Android/WASM (sherpa-onnx),
     CPU (onnx-asr, NeMo-Speech.cpp), MLX and NeMo.
   - On low-end ARM it is only about real-time: RTFx 1.0 int8 on an Orange Pi Zero 3 (Cortex-A53) (Tier D,
     S-WS02-080).
3. **Native diarization in downloadable weights now exists.** It is vendor-evidenced only, and is limited to
   server/GPU-class models plus one 0.9B model:
   - NVIDIA Nemotron 3.5 Transcribe 30B-A4B (1 h, AMI-SDM cpWER 17.34). Its speaker tags are open-ended
     (`<spk:N>`) with no stated speaker cap, and its speaker encoder handles up to 8 speakers.
   - Microsoft VibeVoice-ASR 7B (60 min, AMI-SDM DER 13.43).
   - VibeVoice-ASR-Streaming-7B (streaming, no metrics read).
   - MOSS-Transcribe-Diarize 0.9B (90 min, Apache-2.0).
   - No phone-class model with native diarization was found. Picovoice Leopard (proprietary SDK) has
     speaker tags.
4. **Phone suitability is mostly unmeasured.** Apart from one community measurement, only qualitative or
   vendor statements exist:
   - WhisperKit recommends a 626 MB compressed turbo "across iOS and macOS".
   - Kyutai 1B "works fine on an iPhone 16 Pro".
   - Moonshine targets sub-1 GB memory.
   - Granite 5.0 2B LiteRT-LM was "tested on Android".
   - The only measured phone figure is community evidence (Tier D, S-WS02-081). A LiteRT int8 conversion of
     Granite Speech 5.0 TurboCTC processes a 30 s window in 666 ms on a Galaxy S26 CPU. That is about 45x
     real time, and the thermal state did not change.
   - No phone RAM or battery figure was found, and no phone figure from a vendor-independent evaluator.
5. **Several "offline" paths still have internet dependencies:**
   - First-run weight downloads:
     - Most Python and Swift runtimes (Transformers, faster-whisper, qwen-asr, vLLM, WhisperKit, Photon,
       Cactus) fetch weights on first use unless given a local path or an offline flag.
     - whisper.cpp and sherpa-onnx take explicit model files, which can be bundled so nothing is fetched at
       run time.
     - The NeMo-Speech.cpp CLI downloads its default GGUF only when no local path is given.
   - Default-on telemetry in recommended runtimes (WS10 audit; per-record detail in
     `local.internet_dependencies`):
     - vLLM usage stats: opt out with `VLLM_NO_USAGE_STATS=1` or `DO_NOT_TRACK=1`.
     - Official ONNX Runtime builds, which also keep platform device IDs on Android and iOS: disable with
       `ORT_DISABLE_TELEMETRY=1` or use a `--no_telemetry` build.
     - Hugging Face libraries: disable with `HF_HUB_DISABLE_TELEMETRY=1`. They also revalidate cached files
       over HTTP on each load unless `HF_HUB_OFFLINE=1` is set.
     - Cactus Python usage counts: disable with `CACTUS_TELEMETRY=0`.
     - ML Kit diagnostics and usage analytics.

     A guaranteed-offline mode must set these flags and pre-stage the weights.
   - Apple SpeechTranscriber assets downloaded from Apple's servers.
   - Android `triggerModelDownload`.
   - Picovoice AccessKey online validation.
   - TheStage engine access tokens. The Android SDK needs the INTERNET permission for token validation and
     engine downloads.
   - The Cactus package downloads its engine on first use.
   - Gated pyannote models for kotoba-whisper diarization.

### 3.2 Discovery table — downloadable models (54)
Column key:
- **Disk** is the repo or primary weight size at native precision. "Smallest" is the smallest published
  local artefact found.
- **Stream**: N = native, S = simulated/VAD, — = none, ? = unknown.
- **TS** is the timestamp level.
- **Diar.** is native diarization.
- **Tiers** are documented or claimed deployment tiers: P = phone, D = desktop/laptop, S = server.
- **Conf** is the confidence level.
- **Released** is the vendor's public release date where one was found; otherwise it is the Hub repo creation
  date (see §1; WS10 audit).

| model_id | Params | Weights licence (commercial) | Released | Disk / smallest | Stream | TS | Diar. | Langs | Tiers | Key evidence (tier) | Conf |
|---|---|---|---|---|---|---|---|---|---|---|---|
| openai/whisper-large-v3 | 1550M | Apache-2.0 (yes) | 2023-11 | 3.09 GB / q5_0 1.08 GB | S | word | no | 99 | D,S | OAL paper 7.44, RTFx 146 (A); relay 9-set 8.24 (C) | high |
| openai/whisper-large-v3-turbo | 809M | MIT (yes) | 2024-10 | 1.62 GB / q5_0 574 MB; WhisperKit 626 MB | S | word | no | 99 | P,D,S | OAL paper 7.83, RTFx 200 (A); v1.18.2 relay 8.75 (C) | high |
| openai/whisper-small | 244M | Apache-2.0 (yes) | 2022-09 | 488 MB / q5_1 190 MB | S | segment | no | 99 | P,D | whisper.cpp RAM ~852 MB (C) | medium |
| distil-whisper/distil-large-v3.5 | 756M | MIT (yes) | 2024-12 | 3.03 GB | S | segment | no | en | D,S | OAL paper 7.21 (A); removed from OAL 2026-11-20 | high |
| nyralabs/crisperwhisper | ~1550M | CC-BY-NC-4.0 (**no**) | 2024-08 | 3.22 GB | — | word | no | en,de | D,S | OAL paper 6.67 (A); verbatim style | medium |
| thestageai/thewhisper-large-v3-turbo | 809M | CC-BY-4.0 repo; engines need token (restricted) | 2025-10 | per-GPU engines | S | word | no | 39 | P,D,S | v1.18.2 relay 9-set 5.65 vs turbo 8.75 (C) | medium |
| kotoba-tech/kotoba-whisper-v2.2 | 756M | Apache-2.0 (yes) | 2024-10 | 3.03 GB | — | segment | no (pipeline) | ja | D,S | none collected | low |
| nvidia/parakeet-tdt-0.6b-v2 | 600M | CC-BY-4.0 (yes) | 2025-05 | 2.47 GB | — | word | no | en | P,D,S | OAL paper 6.05, RTFx 3390 (A) | high |
| nvidia/parakeet-tdt-0.6b-v3 | 600M | CC-BY-4.0 (yes) | 2025-08 | 2.51 GB / q8_0 714 MB | — | word | no | 25 | P,D,S | OAL paper 6.32 / ML 4.81 / LF 10.7 (A); relay 6.95 (C) | high |
| moondream/parakeet-ultra | 0.6B | CC-BY-4.0 (yes) | 2026-09 | 1.26 GB | — | word | no | 25 | D,S | vendor 7-set 5.80; relay 9-set 6.56 (C) | low |
| nvidia/nemotron-speech-streaming-en-0.6b | 600M | NVIDIA Open Model License (yes*) | 2026-01 | 2.47 GB / q8_0 700 MB | N | ? | no | en | D,S | vendor AMI 11.73 at 1.12 s; CPU 27.0 ms compute per 160 ms chunk, i7-11700K, 8 threads (C) | high |
| nvidia/nemotron-3.5-asr-streaming-0.6b | 600M | OpenMDW-1.1 (yes*) | 2026-06 | 2.55 GB / q8_0 742 MB | N | ? | no | 40 locales | D,S | FLEURS-19 8.84 at 1.12 s (C); competitor-run 7-set 9.51 (C) | medium |
| nvidia/multitalker-parakeet-streaming-0.6b-v1 | 600M | NVIDIA Open Model License (yes*) | 2025-10 | 2.49 GB | N | ? | no (needs Sortformer) | en | S | card only | medium |
| nvidia/canary-1b-v2 | 978M | CC-BY-4.0 (yes) | 2025-08 | 3.92 GB | — | word | no | 25 | D,S | OAL paper 7.15 / ML 4.60 (A); MUSAN 134.7 chars/min (C) | high |
| nvidia/canary-qwen-2.5b | 2.5B | CC-BY-4.0 (yes) | 2025-07 | 5.12 GB | — | none | no | en | S | OAL paper 5.63 (A); removed from OAL 2026-12-09 | high |
| nvidia/canary-180m-flash | 182M | CC-BY-4.0 (yes) | 2025-03 | 737 MB | — | word | no | 4 | D,S | vendor AMI 14.86 (C) | medium |
| nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | 34B / 4.3B active | OpenMDW-1.1 (yes*) | 2026-10 | 67.5 GB / IQ4_NL GGUF ~22.0 GB total (20.35 GB decoder + 1.67 GB encoder) | — | word | **yes** | 40 | S, D (24 GB+ NVIDIA GPU: IQ4_NL; 32 GB+ Blackwell: NVFP4) | vendor OAL 4.71 vs relay 6.13; cpWER AMI-SDM 17.34 (C) | medium |
| qwen/qwen3-asr-1.7b | 1.7B LLM | Apache-2.0 (yes) | 2026-01 | 4.70 GB | N (vLLM) | word (aligner) | no | 52 | D,S | OAL paper 5.76 / ML 5.11 (A); relay 6.15 (C) | high |
| qwen/qwen3-asr-0.6b | 0.6B LLM | Apache-2.0 (yes) | 2026-01 | 1.88 GB / INT8 ~1 GB | N (vLLM) | word (aligner) | no | 52 | P,D,S | relay 7.07 (C); Android int8 apps (D) | medium |
| mistralai/voxtral-mini-3b-2507 | ~4.7B ckpt | Apache-2.0 (yes) | 2025-07 | 9.35 GB | — | segment | no | 8+ | D,S | card only | medium |
| mistralai/voxtral-mini-4b-realtime-2602 | ~4B | Apache-2.0 (yes) | 2026-02 | 8.86 GB | N | ? | no | 13 | D,S | FLEURS-13 8.72 at 480 ms; AMI-IHM 15.05 (C) | medium |
| mistralai/voxtral-small-24b-2507 | 24B | Apache-2.0 (yes) | 2025-07 | 48.5 GB | — | ? | no | 8+ | S | OAL paper 6.62 / ML 3.70, best open-weight multilingual in paper; closed APIs score lower (A) | medium |
| coherelabs/cohere-transcribe-03-2026 | 2.07B | Apache-2.0 (yes), gated auto | 2026-03 | 4.13 GB | — | none | no | 14 | D,S | OAL paper 5.42 / LF 9.73 (A); relay 6.72 (C) | medium |
| coherelabs/cohere-transcribe-2.0 | 2B | Apache-2.0 (yes) | 2026-12-07 | 4.30 GB / Q4_K_M 1.41 GB | S | word | no | 14 | D,S | card 9-set 4.97, AMI-cl 6.52, priv-conv 11.61 (vendor-supplied; OAL-listed from v1.18.1); HushBench 0.0 (C) | medium |
| coherelabs/cohere-transcribe-2.0-nano | 450M | Apache-2.0 (yes) | 2026-12-07 | 912 MB / Q4_K_M 335 MB | S | word | no | 14 | P,D,S (+browser) | card 9-set 5.77, AMI-cl 7.70, RTFx 20,472 (vendor-supplied) (C) | medium |
| ibm-granite/granite-speech-5.0-2b | 2.31B | Apache-2.0 (yes) | 2026-10 | 5.05 GB / GGUF Q2_K + mmproj ~1.93 GB; LiteRT 2.8 GB | — | ? | no | 6 | P,D,S (+browser) | card images only; keyword biasing ≤2000 | medium |
| ibm-granite/granite-speech-5.0-470m-turboctc | 470M | Apache-2.0 (yes) | 2026-08-25 (multilingual 2026-10-21) | 949 MB / LiteRT int8 518 MB | — | word (audio.cpp) | no | 7 | P,D,S | relay 7.41, AMI-cl 7.71, RTFx 21,435 (C; English-only revision 947f59a); LiteRT on Galaxy S26 ~45x real time (D) | medium |
| ibm-granite/granite-4.0-1b-speech | 2.31B (1B LLM) | Apache-2.0 (yes) | 2026-03 | 4.64 GB | — | ? | no | 6 | D,S | OAL paper 5.52 (A) | low |
| microsoft/vibevoice-asr | 8.67B | MIT (yes; vendor: R&D use only) | 2026-01 | 17.35 GB | — | segment | **yes** | 50+ | S | AMI-SDM DER 13.43 / cpWER 28.82 (C) | medium |
| microsoft/vibevoice-asr-bitnet | ~1.7B LM + ~0.65B VAE | MIT (yes; vendor: R&D use only) | 2026-07 | GGUF 1.58 GB | — | ? | ? | 7 | D (CPU) | RTF 0.77 with 3 threads on EPYC server CPU (C) | low |
| microsoft/vibevoice-asr-streaming-7b | 8.67B | MIT (yes; vendor: R&D use only) | 2026-09 | 17.36 GB | N | ? | **yes** | 10 | S | card only | low |
| microsoft/phi-4-multimodal-instruct | 5.6B | MIT (yes) | 2025-02 | 12.9 GB | — | none | no | 8 | D,S | OAL paper 6.02 / ML 4.41 (A) | medium |
| openmoss-team/moss-transcribe-diarize | 0.9B | Apache-2.0 (yes) | 2026-07 | 1.83 GB | — | segment | **yes** | 50+ | D,S | cpCER AISHELL-4 15.83, AliMeeting 22.17; yaml AMI 8.40 (C) | medium |
| google/gemma-4-e4b-it | 4.5B eff. | Apache-2.0 (yes) | 2026-03 | 16.0 GB / QAT q4_0 | — | none | no | multi | P,D | FLEURS 0.08 (C); 30 s audio limit | low |
| moonshine-ai/moonshine-streaming-tiny | 34M (ckpt 44M) | MIT (yes) | 2026-01 | 178 MB | N | ? | no | en (+7 variants) | P,D (+browser) | vendor 8-set 12.01 (C) | medium |
| moonshine-ai/moonshine-streaming-small | 123M (ckpt 140M) | MIT (yes) | 2026-01 | 562 MB | N | ? | no | en (+es,de,ja) | P,D (+browser) | vendor 8-set 7.84 (C) | medium |
| moonshine-ai/moonshine-streaming-medium | 245M (ckpt 266M) | MIT (yes) | 2026-01 | 1.07 GB | N | ? | no | en | P,D (+browser) | vendor 8-set 6.65, AMI 10.68 (C) | medium |
| kyutai/stt-1b-en_fr | ~1B | CC-BY-4.0 (yes) | 2025-06 | 2.36 GB | N (0.5 s) | word | no | en,fr | P,D,S | "fine on iPhone 16 Pro" (C) | medium |
| kyutai/stt-2.6b-en | ~2.6B | CC-BY-4.0 (yes) | 2025-06 | 5.62 GB | N (2.5 s) | word | no | en | D,S | DSM paper: old OAL 8-set 6.4, AMI 12.2 at 2.5 s delay (C; repo identity inferred) | medium |
| funaudiollm/sensevoicesmall | n/s | FunASR Model Licence v1.1 (unknown) | 2024-07 | 944 MB / GGUF q8 254 MB | S | ? | no | zh,yue,en,ja,ko | P,D,S (+browser) | 70 ms per 10 s audio, hardware n/s (C) | medium |
| funaudiollm/fun-asr-nano-2512 | 800M | Apache-2.0 (yes) | 2025-12 | 1.99 GB / GGUF ~953 MB | ? | none | no | zh(+dialects),en,ja | D,S | WenetSpeech-Meeting 6.60 (C) | medium |
| fireredteam/fireredasr2-aed | n/s | Apache-2.0 (yes) | 2026-02 | 4.73 GB | — | ? | no | zh,en | D,S | Mandarin CER 3.05 (C) | medium |
| dataoceanai/dolphin-small | 372M | Apache-2.0 (yes) | 2025-03 | 1.49 GB | — | ? | no | 40 + 22 dialects | D,S | avg WER 25.2 (C) | low |
| zai-org/glm-asr-nano-2512 | 1.5B (ckpt 2.26B) | MIT (yes) | 2025-12 | 4.52 GB | — | ? | no | zh,en,yue | D,S | yaml mean 7.03, AMI 16.15 (C) | medium |
| ai-sage/gigaam-v4 | 238M | MIT (yes) | 2026-11 | 492 MB | N (160–640 ms) | ? | no | ru,en | D,S | vendor AMI-Cleaned 7.47, 7-set 7.28 (C) | medium |
| ai-sage/gigaam-multilingual-v2 | 776M | MIT (yes) | 2026-11 | 1.58 GB | N | ? | no | 21 | D,S | vendor 21-language 3.96 (C) | medium |
| hf-audio/omniasr-llm-7b-v2 | 7.80B | Apache-2.0 (yes) | 2026-11 (HF) | 31.2 GB | — | ? | no | 1,600+ | S | OAL paper EN 8.14 / ML 4.39 (A) | medium |
| hf-audio/omniasr-ctc-300m-v2 | 325M | Apache-2.0 (yes) | 2026-11 (HF) | 1.31 GB | — | ? | no | 1,600+ | D,S | none collected; lowercase, no punctuation | medium |
| facebook/mms-1b-all | ~1B | CC-BY-NC-4.0 (**no**) | 2023-05 | 3.86 GB | — | ? | no | adapters | D,S | none collected | low |
| reazon-research/reazonspeech-k2-v2 | 159M | Apache-2.0 (yes) | 2024-07 | int8 encoder 155 MB | — | ? | no | ja | P,D (+browser) | none collected; ≤30 s clips | low |
| reson8/rumble-2-flash | 0.5B (card; 509M ckpt) | Apache-2.0 (yes) | 2026-10 | 1.39 GB | ? | ? | no | 45 | D,S | relay 9-set 6.60, RTFx 6,338; same on the vendor card, OAL v1.16.1 (C) | low |
| cactus-compute/whistle | n/s | Apache-2.0 (yes) | 2026-09 | 16.9 MB .cact / 2 × 220.6 MB checkpoints | ? | word | no | 7 | P,D (+browser) | none collected | low |
| banafo/kroko-asr | n/s | CC-BY-SA, version unstated; LICENSE file empty (restricted) | 2025-01 | ~156 MB per model | N | ? | no | 10 (de,en,es,fr,it,iw,nl,pt,sv,tr) | P,D (+browser) | none collected | low |
| alphacephei/vosk-model-small-en-us-0.15 | n/s | Apache-2.0 (yes) | n/s | 40 MB | ? | ? | no | en-us | P,D | LibriSpeech-clean 9.85 (C) | low |

Table notes:
- "(yes*)" marks custom licences (NVIDIA Open Model License, OpenMDW-1.1). WS02 recorded the licence field only, with no
  legal review; see WS09.
- Licence obligations (WS10 audit; not legal advice, WS09 to review). Each affected record's `notes` carries
  an obligation line.
  - NVIDIA Open Model License: redistribution needs a copy of the agreement and a "Notice" attribution file.
    Rights end automatically if guardrails are bypassed, use must follow NVIDIA's Trustworthy AI terms, and
    NVIDIA may update the agreement.
  - OpenMDW-1.1: keep the licence and notices. Rights end on patent or copyright litigation.
  - CC-BY-4.0: attribution is required when the weights are bundled in an app.
- "MIT (yes; vendor: R&D use only)": the licence permits commercial use, but Microsoft's VibeVoice README says
  the models are intended for research and development only (S-WS02-093).
- "n/s" means not stated by the source.
- ML = OAL multilingual average. LF = OAL long-form average. AMI-cl = AMI-Cleaned.

### 3.3 Mobile-local suitability (phones)
No vendor-independent on-phone RAM or battery figure exists for any candidate. The only measured phone speed
figure is a community LiteRT run of Granite TurboCTC (Tier D). The "Evidence" column gives the strongest
available statement.

| Model | Phone runtime(s) | Size on device | Evidence of phone execution | Caveats |
|---|---|---|---|---|
| Parakeet TDT 0.6B v3 / v2 | FluidAudio (Core ML/ANE, iOS + macOS); sherpa-onnx (Android, iOS, HarmonyOS) | q8 ~714 MB; Core ML ports | Vendor runtime docs (C). onnx-asr int8 on an Orange Pi Zero 3 (Cortex-A53): RTFx 1.0 (D) | Card needs ≥2 GB RAM to load. Low-end ARM is only about real-time. |
| Cohere Transcribe 2.0 Nano | transcribe.cpp/CrispASR GGUF; ONNX Runtime Web (community) | Q4_K_M 335 MB | Size plus third-party apps (D) | About a week old (public release 2026-12-07). No measured phone data. |
| Whisper large-v3-turbo | WhisperKit (Core ML), whisper.cpp | 626 MB compressed (WhisperKit) / q5_0 574 MB | WhisperKit recommends it "across iOS and macOS" (C) | 30 s windows (simulated streaming). Hallucination risk. |
| Whisper small | whisper.cpp, WhisperKit, sherpa-onnx | q5_1 190 MB; ~852 MB RAM | whisper.cpp memory table (C) | Lower accuracy. |
| Moonshine Streaming tiny / small / medium | Moonshine Voice (iOS, Android, WASM, RPi) | 178 MB / 562 MB / 1.07 GB (fp32) | Design target 0.1–1 TOPS, under 1 GB (C) | Mostly English. Vendor-only accuracy on old OAL sets. |
| Kyutai STT 1B en/fr | MLX via moshi-swift | ~2.4 GB bf16 | "tested to work fine on an iPhone 16 Pro" (C) | 2 languages. No WER published. |
| Granite Speech 5.0 470M TurboCTC | LiteRT int8 .tflite (community, 518 MB); mlx-audio, transcribe.cpp | 949 MB; LiteRT int8 518 MB | Vendor: "well suited for … smartphones" (C). Galaxy S26 CPU: 30 s window in 666 ms (~45x real time), load 2.6 s, thermal state unchanged (D, S-WS02-081) | CPU only (the mobile GPU delegate fails). The LiteRT conversion appears to predate the 2026-10-21 multilingual weights (language tag en). Parity checked on 20 clips only. |
| Granite Speech 5.0 2B | LiteRT-LM (.litertlm int8) | 2.8 GB | "tested on Android and macOS" (C) | 4,096-token context (~2 min of audio). No device or RTF given. |
| Qwen3-ASR-0.6B | sherpa-onnx INT8 | ~1 GB | Third-party Android/Windows apps (D) | No measured data. |
| Gemma 4 E4B / E2B | QAT q4_0 GGUF, mobile-transformers | n/s | "Designed for … mobile" (C) | 30 s audio limit. Not a dedicated ASR model. |
| SenseVoice Small | sherpa-onnx (APKs, WASM), FunASR llama.cpp | GGUF q8 254 MB | sherpa-onnx demos (C) | Custom FunASR licence (see §4 item 9). 5 languages. |
| ReazonSpeech k2 v2 (ja) | sherpa-onnx | int8 155 MB | sherpa-onnx demo (C) | Clips ≤30 s. |
| Kroko community | Kroko Android (ONNX Runtime), WASM | ~156 MB | Vendor demo app (C) | CC-BY-SA, version unstated (LICENSE file empty). 10 languages. iOS "coming soon". |
| Vosk small en-us | Vosk (Kaldi) | 40 MB | "for Android and RPi" (C) | WER 9.85 on LibriSpeech-clean. Not meeting-grade. |
| Cactus Whistle | Cactus engine, WASM | 16.9 MB (.cact) | Vendor (C) | Engine downloads on first use. Python usage counts are on by default (`CACTUS_TELEMETRY=0`). No benchmarks collected. |
| TheWhisper turbo (TheStage) | TheStage Android SDK (Snapdragon), Apple SDK | n/s | Vendor (C) | Access token required; the Android SDK needs network access for token validation and engine downloads. Paid offers for some engines. |

### 3.4 Desktop-local suitability (laptop CPU, Apple silicon, consumer GPU)
| Class | Best-documented options (evidence) |
|---|---|
| Laptop / desktop CPU | <ul><li>**whisper.cpp / faster-whisper** (Whisper family). faster-whisper small int8: 13 min of audio in 1m42s at 1.48 GB on an i7-12700K (C, S-WS02-011).</li><li>**NeMo-Speech.cpp**: Nemotron Speech Streaming Q8_0 takes 27.0 ms of compute per 160 ms chunk on an Intel Core i7-11700K (8 threads), 5.6x real time, with WER 3.00% on a 100-utterance LibriSpeech test-clean subset. This is compute per chunk, not end-to-end latency (C, S-WS02-078).</li><li>**onnx-asr**: Parakeet v3 CPU RTFx 35.4 fp32 / 31.4 int8 on a Ryzen 7 9800X3D (D, S-WS02-080).</li><li>**VibeASR.cpp BitNet**: RTF 0.76–0.89 at 3 threads and 0.41–0.54 at 8 threads (5–40 s clips), measured on an AMD EPYC 7V13 server CPU, not a laptop. It is not real time below 3 threads (C).</li><li>**FunASR llama.cpp**: SenseVoice, Fun-ASR-Nano.</li><li>**transcribe.cpp**: Cohere 2.0 / Nano, Granite TurboCTC, MOSS, Qwen3-ASR.</li><li>**Kyutai Rust server.**</li></ul> |
| Apple silicon (M-series, ANE) | <ul><li>FluidAudio Parakeet: about 190x on an M4 Pro (C).</li><li>parakeet-mlx (D).</li><li>WhisperKit (Core ML).</li><li>mlx-audio (Cohere 2.0, Granite 5.0).</li><li>Kyutai MLX.</li><li>Voxtral Realtime ExecuTorch MacBook demo, labelled "untested" (C).</li><li>TheStage Apple SDK (ANE, macOS 15+, token).</li><li>Granite TurboCTC LiteRT int8 on an M4 Max CPU: 30 s window in 239 ms, about 126x real time (D, S-WS02-081).</li></ul> |
| Consumer NVIDIA GPU | <ul><li>NeMo-Speech.cpp on RTX 4090: 2.3 ms per 160 ms chunk (C).</li><li>Nemotron 3.5 Transcribe 30B GGUF via NeMo-Speech.cpp, on Linux and Windows. IQ4_NL runs on 24 GB GPUs such as the RTX 3090/4090 (with the guide's 24 GB settings) or on the CPU. NVFP4 runs on 32 GB+ Blackwell GPUs (RTX 5090, RTX PRO 6000). The IQ4_NL download is about 22 GB (C, vendor-documented, not measured).</li><li>Voxtral Mini 4B Realtime needs ≥16 GB of GPU memory (C).</li></ul> |
| AMD GPU | No AMD-specific measurements found. NeMo-Speech.cpp and transcribe.cpp list Vulkan (and transcribe.cpp lists HIP) backends, but no AMD numbers were published. |

### 3.5 Server-local suitability (offline workstations / customer-controlled servers)
| Model | Footprint (documented) | Serving path | Why |
|---|---|---|---|
| Nemotron 3.5 Transcribe 30B-A4B | BF16 67.5 GB. Reference: 1× H100 80 GB. FP8 and NVFP4 variants. GGUF path documented for 24 GB+ GPUs | vLLM + NeMo plugin, SGLang-Omni, Transformers, GGML | Native speaker-attributed transcription, 1 h single pass, 40 languages |
| VibeVoice-ASR 7B | 17.35 GB bf16 | Transformers, vLLM plugin | Native who/when/what, 60 min, hotwords. MIT, but Microsoft says R&D use only |
| Cohere Transcribe 2.0 | 4.3 GB bf16 | vLLM (VAD-segmented WebSocket streaming), fast-gpu-asr FP8 | Highest 9-set average in the Cohere card table (4.97, vendor-supplied; OAL-listed from v1.18.1). RTFx 4,310 with 128 concurrent long recordings (C) |
| Qwen3-ASR-1.7B | 4.7 GB | vLLM batch + streaming | Tier A accuracy, 52 languages |
| Voxtral Small 24B | 48.5 GB | vLLM | Best open-weight multilingual result in the OAL paper (3.70). The closed ElevenLabs Scribe v2 (2.67) and AssemblyAI Universal 3 Pro (3.23) score lower |
| MOSS-Transcribe-Diarize 0.9B | 1.83 GB | vLLM (pinned nightly), SGLang-Omni | Diarization at small cost. 90 min |
| Omnilingual ASR LLM 7B v2 | 31.2 GB | Transformers | 1,600+ languages for long-tail locales |

### 3.6 Accuracy evidence snapshot (only like-for-like sets are compared)
**A. OAL paper v4, Tier A** (A100, batch 64, old 8-set English average including LibriSpeech/TED-LIUM, S-WS02-001).

English WER:

| Model | WER (RTFx) |
|---|---|
| Cohere 03-2026 | 5.42 |
| Granite 4.0-1B | 5.52 |
| Canary-Qwen-2.5B | 5.63 |
| Qwen3-ASR-1.7B | 5.76 |
| Phi-4-MM | 6.02 |
| Parakeet v2 | 6.05 (RTFx 3390) |
| Parakeet v3 | 6.32 (RTFx 3330) |
| Voxtral Small 24B | 6.62 |
| CrisperWhisper | 6.67 |
| Canary-1B-v2 | 7.15 |
| distil-large-v3.5 | 7.21 |
| Whisper large-v3 | 7.44 |
| Whisper turbo | 7.83 |
| Omnilingual LLM 7B v2 | 8.14 |

Multilingual (de/fr/it/es/pt):

| Model | WER |
|---|---|
| Voxtral Small | 3.70 |
| Cohere 03-2026 | 3.83 |
| Omnilingual LLM 7B v2 | 4.39 |
| Phi-4-MM | 4.41 |
| Canary-1B-v2 | 4.60 |
| Parakeet v3 | 4.81 |
| Whisper large-v3 | 4.81 |
| Qwen3-ASR-1.7B | 5.11 |

Closed APIs in the same multilingual table score lower than any open model: ElevenLabs Scribe v2 2.67 and
AssemblyAI Universal 3 Pro 3.23. The paper's authors include NVIDIA NeMo researchers. Code and data are open,
but for NVIDIA models these Tier A numbers are not a fully third-party evaluation (WS10 audit).

**B. Cohere Transcribe 2 card table, Tier C.** H200 hardware. Cleaned splits plus private sets. Competitor
rows are relayed from OAL v1.18.0 (4 Dec 2026). The Cohere 2.0 and Nano rows are vendor-supplied: OAL v1.18.0
did not list them, and they were added in v1.18.1 (7 Dec 2026), so their live board values are not verified.

| Model | Avg(9) | AMI-Cleaned | Private conversational | RTFx (H200, pooled) |
|---|---|---|---|---|
| Cohere Transcribe 2.0 (vendor-supplied) | 4.97 | 6.52 | 11.61 | 8,718 |
| ishiki-asr-1.0 (rejected) | 5.02 | 6.11 | 11.75 | 281 |
| TheStage thewhisper-large-v3-turbo | 5.65 | 7.01 | 12.31 | 1,211 |
| Musci-ASR-qwen-1019-hf (community; discovery log) | 5.70 | 6.53 | 12.32 | 775 |
| Cohere Transcribe 2.0 Nano (vendor-supplied) | 5.77 | 7.70 | 12.26 | 20,472 |
| Nemotron 3.5 Transcribe 30B | 6.13 | 7.78 | 13.01 | 473 |
| Qwen3-ASR-1.7B | 6.15 | 8.31 | 12.29 | 836 |
| Rumble-2-Flash | 6.60 | 9.24 | 13.14 | 6,338 |
| Cohere 03-2026 | 6.72 | 7.02 | 13.42 | 924 |
| Parakeet TDT 0.6B v3 | 6.95 | 9.01 | 13.40 | 14,320 |
| Qwen3-ASR-0.6B | 7.07 | 9.33 | 13.47 | 750 |
| Granite 5.0 470M TurboCTC | 7.41 | 7.71 | 14.69 | 21,435 |
| Voxtral Small 24B | 7.44 | 13.25 | 15.46 | 101 |
| Whisper large-v3 | 8.24 | 13.63 | 15.66 | 471 |

Notes on table B (WS10 audit):

- The Granite TurboCTC row is the English-only revision 947f59a. IBM's card says the OAL entry was not
  updated to the 2026-10-21 multilingual weights.
- The Nemotron row does not say whether it is the BF16 or the FP8 (MTP8) entry. Its per-set values differ
  slightly from NVIDIA's card (AMI 7.78 vs 7.81). **Unresolved**: WS03 to read both live rows.
- Musci-ASR is trained on OAL training sets, so it is in-domain for the public sets. Its private-set results
  match its base Qwen3-ASR-1.7B.

**C. OAL v1.18.2 (9 Dec 2026), relayed in the TheStage card, Tier C.**

| Model | 9-set average | AMI | Long-form mean |
|---|---|---|---|
| TheWhisper turbo XL | 5.65 | 7.01 | 10.68 |
| Original Whisper turbo | 8.75 | 13.88 | 12.82 |

RTFx figures are batch throughput, not live latency. Streaming latency evidence exists only as vendor
chunk-size sweeps:
- Nemotron streaming: AMI 11.73 at 1.12 s chunks to 18.29 at 0.08 s.
- Voxtral Realtime: FLEURS-13 12.60 at 160 ms to 6.73 at 2.4 s delay.
- GigaAM-v4: AMI-Cleaned 8.47 at 640 ms.
- Kyutai: fixed 0.5 s or 2.5 s delay. Kyutai's DSM preprint reports the 2.6B English model at 6.4 on the old
  8-set average and 12.2 on AMI at the 2.5 s delay (Tier C, S-WS02-079; it is inferred that the paper's model
  is this repo).

### 3.7 Native diarization verification (spec §11)
| Model | Verdict | Evidence |
|---|---|---|
| nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | **Yes (documented)** | Open-ended `<spk:N>` speaker tags: the card's example prompt lists `<spk:0>`…`<spk:3>`, but its evaluation prompts assign "a different N to every speaker". No speaker cap is stated. The speaker encoder (Nemotron-3-Diarization) handles up to 8 speakers, and training mixtures have up to 8. Word timestamps. cpWER (vendor): AMI-IHM 10.29, AMI-SDM 17.34, CH109 11.50, NOTSOFAR-SC 25.91. AMI and NOTSOFAR are in its training mix (contamination risk). |
| microsoft/vibevoice-asr | **Yes (documented)** | Card plus tech report. DER: AMI-SDM 13.43, AISHELL-4 6.77, AliMeeting 10.92. No overlap handling (dominant speaker only). |
| microsoft/vibevoice-asr-streaming-7b | **Yes (claimed in card)** | "Streaming speaker-attributed transcription". No DER or latency read. |
| openmoss-team/moss-transcribe-diarize | **Yes (documented)** | `[S01]`… labels in one pass. cpCER: AISHELL-4 15.83, AliMeeting 22.17. Won first place in the 2nd MLC-SLM Challenge (INTERSPEECH 2026) per the card. |
| microsoft/vibevoice-asr-bitnet | Unknown | The report evaluates WER/CER only. |
| nvidia/multitalker-parakeet-streaming-0.6b-v1 | No | Needs an external Streaming Sortformer, with one instance per speaker. |
| kotoba-tech/kotoba-whisper-v2.2 | No (pipeline) | Uses diarizers + pyannote (gated models). |
| coherelabs/cohere-transcribe-2.0 / nano | No | Card states there is no diarization. |
| picovoice/leopard (proprietary SDK) | Yes (SDK feature) | `speaker_tag` per word since v2.0.0. Quality not evaluated. |

### 3.8 Shortlist — top 10 downloadable, offline-capable models (Leaderboard B input)
Selection criteria:
- Verified weights plus an offline runtime (§11).
- Commercial-use licence.
- Meeting-relevant evidence: conversational or AMI results, long-form, timestamps or diarization.
- Breadth of device runtimes.
- Evidence tier.

Ranking within the list is **provisional**. Evidence tiers are mixed, so this is not a performance ranking
under §11.3. Each tier column records whether a model is suitable for phone, laptop/desktop, or
workstation/server use:
- **Doc** = official or vendor documentation.
- **D-tier** = community evidence only.
- **Size** = inferred from size only.
- **—** = not suitable or no evidence.

| # | Model | Phone | Laptop / desktop | Workstation / server | Rationale |
|---|---|---|---|---|---|
| 1 | nvidia/parakeet-tdt-0.6b-v3 | Doc (FluidAudio, sherpa-onnx) | Doc | Doc | <ul><li>Only candidate with Tier A accuracy (6.32), extreme throughput (RTFx 3330) and official mobile, CPU, Apple and GPU runtimes. The OAL paper is co-authored by NVIDIA NeMo staff, so this Tier A result is not fully third-party.</li><li>25 languages, word timestamps, CC-BY-4.0.</li><li>Weaknesses: no native streaming, no keyword biasing documented, mid-pack AMI-Cleaned (9.01).</li></ul> |
| 2 | coherelabs/cohere-transcribe-2.0 | — | Doc (mlx-audio, GGUF Q4 1.4 GB) | Doc (vLLM) | <ul><li>Best 9-set average in the Cohere card table (4.97), AMI-Cleaned 6.52 and private conversational 11.61. These rows are vendor-supplied; the live OAL value is not verified.</li><li>Vendor long-form 7.77, HushBench 0.0, word timestamps, Apache-2.0.</li><li>Risks: publicly released 2026-12-07 with Tier C evidence only. 14 languages, no diarization, no custom vocabulary.</li></ul> |
| 3 | coherelabs/cohere-transcribe-2.0-nano | Size + D-tier (GGUF 335 MB, ONNX Web) | Doc | Doc | <ul><li>Best accuracy per byte in the Cohere card table (5.77 at 450M, vendor-supplied; AMI-Cleaned 7.70; RTFx 20,472). It ranks 5th among the open models there, behind Cohere 2.0, ishiki-asr, TheStage and Musci-ASR.</li><li>Word timestamps.</li><li>Phone use is unmeasured.</li></ul> |
| 4 | qwen/qwen3-asr-1.7b (0.6B variant for phones, D-tier) | 0.6B: D-tier | Doc (1.7B on Apple silicon/GPU) | Doc (vLLM) | <ul><li>Tier A 5.76, 52 languages and dialects, native streaming (vLLM only, with no timestamps or batching while streaming), context prompting.</li><li>Word timestamps via a separate aligner (11 of 52 languages, up to 5 min per call).</li><li>Apache-2.0.</li><li>Re-checked by the WS10 audit after adding Musci-ASR (5.70), a community GRPO fine-tune of this model trained on OAL training sets. No change: Musci shows no gain on the held-out private sets (conversational 12.32 vs 12.29; scripted 2.96 vs 2.87) and has no vendor support.</li></ul> |
| 5 | nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | — | Doc (24 GB+ NVIDIA GPU: IQ4_NL GGUF, e.g. RTX 3090/4090; NVFP4 on RTX 5090 / PRO 6000) | Doc (1× H100 reference) | <ul><li>Strongest documented native speaker-attributed transcription: no stated speaker cap (the speaker encoder handles up to 8), 1 h single pass, 40 languages.</li><li>Vendor 4.71 vs relay 6.13 (see §4).</li><li>OpenMDW licence.</li></ul> |
| 6 | openmoss-team/moss-transcribe-diarize | — | Size (1.83 GB; transcribe.cpp community) | Doc (vLLM/SGLang) | <ul><li>Native diarization + timestamps in 0.9B, 90 min single pass.</li><li>Apache-2.0, 50+ languages.</li><li>Evidence: vendor and Chinese-meeting heavy; yaml AMI 8.40.</li></ul> |
| 7 | openai/whisper-large-v3-turbo | Doc (WhisperKit 626 MB) | Doc (whisper.cpp, faster-whisper, MLX) | Doc | <ul><li>Widest ecosystem, 99 languages, Tier A 7.83.</li><li>Weaker AMI (13.88 relay) and Whisper-style hallucination risk.</li><li>The TheStage fine-tune of the same architecture relays 5.65; its plain checkpoint is token-free.</li></ul> |
| 8 | nvidia/nemotron-3.5-asr-streaming-0.6b | — (no mobile build documented) | Doc (NeMo-Speech.cpp CPU/Metal/Vulkan, q8 742 MB) | Doc | <ul><li>Cache-aware native streaming (80–1120 ms) across 40 locales, OpenMDW.</li><li>Competitor-run 7-set 9.51 at 1.12 s: weaker than GigaAM-v4 streaming (ru/en only).</li><li>Alternatives: Voxtral Mini 4B Realtime (13 languages, ≥16 GB GPU; the open weights are GA, while its hosted API twin is deprecated from 2026-10-31) or the English nemotron-speech-streaming.</li></ul> |
| 9 | moonshine-ai/moonshine-streaming-medium (small/tiny for weaker phones) | Doc (Moonshine Voice iOS/Android) | Doc | — | <ul><li>Only MIT native-streaming family designed for sub-1 GB devices.</li><li>Vendor 8-set 6.65 (medium) / 7.84 (small).</li><li>Mostly English, vendor-only evidence, hallucination warning.</li></ul> |
| 10 | ibm-granite/granite-speech-5.0-470m-turboctc | Doc (vendor) + D-tier (LiteRT, Galaxy S26) | Doc (mlx-audio, transcribe.cpp) | Doc | <ul><li>Non-autoregressive CTC (no LLM-style hallucination loop), punctuation/casing.</li><li>7 languages, Apache-2.0.</li><li>Relay AMI-Cleaned 7.71 and RTFx 21,435.</li><li>Weak on entities (VoiceCodeBench 58.03).</li><li>Pin a revision: the weights changed on 2026-10-21. The relay figures describe the English-only revision 947f59a, because the OAL entry was not updated.</li><li>Do not confuse it with the CC-BY-NC-SA `-nc` sibling or the community conversions with an `-nc` suffix.</li></ul> |

Runners-up and why they are not in the 10:
- microsoft/vibevoice-asr: diarization, but it is a 7B GPU model with no overlap handling, MOSS is smaller, and
  Microsoft says the VibeVoice models are intended for research and development only.
- nvidia/canary-qwen-2.5b: Tier A 5.63, but English-only, no timestamps, and removed from OAL on 2026-12-09.
- mistralai/voxtral-small-24b-2507: best open-weight multilingual Tier A result (closed APIs score lower), but
  server-only at 48.5 GB.
- mistralai/voxtral-mini-4b-realtime-2602.
- ibm-granite/granite-speech-5.0-2b: 2000-keyword biasing and LiteRT-LM on Android, but numbers only as images.
- kyutai/stt-1b-en_fr: iPhone-tested streaming, but no WER.
- ai-sage/gigaam-v4: ru/en only.
- funaudiollm/sensevoicesmall: licence unclear.
- thestageai/thewhisper-large-v3-turbo: engines are token-gated.
- Musci-research/Musci-ASR-qwen-1019-hf (discovery log, WS10 audit): relays 5.70, but it is a community
  fine-tune trained on OAL training sets, with no held-out gain over Qwen3-ASR-1.7B.

Per-tier picks:

| Tier | Picks |
|---|---|
| Phones | Parakeet v3 (iOS via FluidAudio; Android via sherpa-onnx); Whisper turbo (WhisperKit); Moonshine Streaming (live); Cohere Nano (pending device tests). Watch list: Parakeet Redux (178 MB ternary). |
| Laptops / desktops | Cohere 2.0 or Nano; Parakeet v3; Qwen3-ASR-1.7B on Apple silicon; Nemotron 3.5 ASR Streaming via NeMo-Speech.cpp (live); MOSS for diarized offline notes. |
| Workstations / servers | Nemotron 3.5 Transcribe 30B or VibeVoice-ASR (diarized; VibeVoice is MIT-licensed, but its developer says R&D use only); Cohere 2.0 / Qwen3-ASR via vLLM (throughput); Voxtral Small or Omnilingual for multilingual long tail. |

### 3.9 OS engines and proprietary on-device SDK (separate; not in the downloadable top 10)
| Engine (model_id) | Platforms | Offline / internet dependency (documented) | Capabilities (documented) | Source |
|---|---|---|---|---|
| Apple SpeechAnalyzer + SpeechTranscriber (`apple/speechtranscriber`) | iOS, iPadOS, macOS, tvOS, visionOS, Mac Catalyst 26.0+ | Locale assets are ML models downloaded from Apple's servers via AssetInventory. They are system-managed and may be removed if unused. Device support is checked with `isAvailable` / `supportedLocales`. | Live or file input. Locale-dependent. Time-code attributes (`audioTimeRange`; granularity not stated) and confidence attributes. No speaker module in the pages reviewed. | S-WS02-068, S-WS02-102 |
| Apple DictationTranscriber / on-device SFSpeechRecognizer (`apple/dictationtranscriber`) | 26.0+ (SFSpeechRecognizer: iOS 13+ / macOS 10.15+) | When `supportsOnDeviceRecognition` is false, SFSpeechRecognizer needs a network. DictationTranscriber excludes network-only locales. | contextualStrings, custom vocabulary (SFSpeechLanguageModel), far-field hint. Works on older devices. | S-WS02-069 |
| Android SpeechRecognizer on-device (`google/android-speechrecognizer`) | Android | `triggerModelDownload` and `checkRecognitionSupport` handle language models. The class docs say the default implementation is "likely to stream audio to remote servers" and is "not intended … for continuous recognition". | `createOnDeviceSpeechRecognizer` and `isOnDeviceRecognitionAvailable` are shown as "Deprecated in API level 10000". API level 10000 is `CUR_DEVELOPMENT`, an unreleased build, so this is a pending deprecation of two methods, not of the engine; no replacement is named. Language detection and switching extras. | S-WS02-070, S-WS02-100 |
| ML Kit GenAI Speech Recognition (`google/mlkit-genai-speech-recognition`) | Android, minSdk 26. Advanced mode: Pixel 10/11 and listed Snapdragon/Dimensity/Exynos devices. Basic mode: API 31+ | Model download when status is DOWNLOADABLE. The page does not state fully offline operation. Beta, no SLA. The SDK sends diagnostics and usage analytics to Google (device and app information, identifiers, performance metrics, configured languages), which must be disclosed. Terms: users must be 18+, not for apps likely to be used by under-18s, no clinical use, rate limits possible (commercial use: restricted). | Advanced mode uses the on-device Gemini model. 21 / 15 locales. Streaming partials with word timing. | S-WS02-071, S-WS02-098, S-WS02-099 |
| Windows.Media.SpeechRecognition (`microsoft/windows-media-speechrecognition`) | Windows 10+ | Topic (dictation) constraints use "pre-defined, web-service grammars", so free-form dictation is not offline. Custom grammars run locally. | Continuous recognition session, hypothesis events. | S-WS02-073 |
| Web Speech API `processLocally` (`w3c/web-speech-api-processlocally`) | Desktop browsers only: Chrome/Edge 139+, Opera 123+, Firefox 160+. Not supported in Safari, iOS Safari, Android browsers or WebViews (MDN BCD, 2026-12-13) | `true` forces on-device. The default lets the browser use remote servers. `available()` / `install()` language packs exist (details not read). | Streaming recognition. | S-WS02-072, S-WS02-101 |
| **Picovoice Leopard** (`picovoice/leopard`, proprietary SDK) | Linux, macOS, Windows, Android, iOS, major browsers, Raspberry Pi 3/4/5 | Recognition runs offline, but the AccessKey must be validated with Picovoice licence servers, which needs internet connectivity. The model files (.pv) are in the public repo but run only inside the proprietary engine. No public price list (the pricing page redirects to /contact). | 8 languages, word timestamps + confidence, punctuation, speaker diarization, GPU and multi-core (v3.0.0, 2025-12-09). | S-WS02-066 |

## 4. Contradictions and root-cause notes
Each item gives the hypothesis (H), the evidence (E) and the verdict (V).

1. **Nemotron 3.5 Transcribe 30B: OAL 4.71 (vendor card) vs 6.13 (OAL v1.18.0 relay).**
   - H: different set definitions.
   - E: the card's 4.71 is a "9 public sets" mean dated 2026-10, which included LibriSpeech. The relay is
     the 9-set average with 2 private sets, after LibriSpeech was removed on 2026-11-02 (S-WS02-002).
   - V: methodology and date difference. Neither is wrong, and they are not comparable.
2. **Parakeet v3 long-form: 10.7 (OAL paper) vs 13.37 (cited in the Nemotron card).**
   - H: board version.
   - E: the OAL long-form sets and normaliser changed after the paper (changelog).
   - V: methodology version.
3. **Cohere 03-2026 long-form: 9.73 (OAL paper) vs 14.07 (Cohere 2.0 card, 6-set).**
   - V: different set composition (6 vendor sets vs OAL long-form). Not comparable.
4. **AMI original split vs AMI-Cleaned: the value ranges overlap.**
   - E: the cleaned split was introduced 2026-07-07. WS10 audit: in the benchmarks CSV, AMI-Cleaned values run
     from 6.11 (ishiki) to 13.66 (Whisper large-v3), and original-split values from 8.44 (Granite-4.0-1B) to
     19.03 (Moonshine Streaming tiny). The earlier ranges (~10–15% original, ~6–9% Cleaned) were wrong.
   - V: a value cannot identify its split. Every AMI row records its split; read it from the source and never
     compare across splits.
5. **Low AMI for verbatim-style models on the original split (CrisperWhisper 8.71, Granite-4.0-1B 8.44).**
   - H: verbatim or disfluency output matches the original AMI references.
   - E: CrisperWhisper is explicitly verbatim.
   - V: plausible hypothesis, **not verified**.
6. **Diarization quality: VibeVoice AMI-SDM cpWER 28.82 vs Nemotron 17.34.**
   - H: different segmentation, references and protocol (both vendor-run). Nemotron also trained on AMI.
   - V: unresolved. Needs a WS05 same-protocol run.
7. **GLM-ASR-Nano WenetSpeech-Meeting: 6.73 (GLM-reported) vs 8.21 (FunASR team, open checkpoint).**
   - H: evaluator or decoding differences, or a model revision.
   - V: preserved both. Competitor-run.
8. **GigaAM-v4 card vs NVIDIA claims.**
   - E: ai-sage measured Nemotron 3.5 ASR Streaming (1120 ms, English-forced) at a 7-set 9.51 and
     AMI-Cleaned 12.19, worse than GigaAM-v4 640 ms streaming (8.49 / 8.47).
   - V: a vendor-vs-competitor comparison, so both are Tier C. Needs neutral evaluation.
9. **SenseVoice Small licence.**
   - E: the original weights use the FunASR Model Licence v1.1, but the SenseVoiceSmall-GGUF repo is labelled
     Apache-2.0. WS10 audit: the licence grants use, copying, modification and sharing, with attribution and
     model-name retention (§2). "Reference and learning purposes only" sits in the risk disclaimer (§3), not
     in the grant. Disparagement causes "automatic forfeiture of all licenses" (§4.2), revisions take effect
     automatically (§6), and the governing law is left as "[Country/Region]". The GGUF is published by the
     same FunAudioLLM organisation, not by a third party.
   - V: not a third-party relabelling. WS09 should decide whether the same-organisation Apache-2.0 GGUF
     validly relicenses the weights. Until then, treat the stricter licence as binding (`commercial_use`
     unknown).
10. **Kroko licence.**
    - E: the card says the community models are CC-BY-SA, while the Hub `license_name` is "test". WS10 audit:
      the CC-BY-SA version is not stated and the repo's LICENSE file is empty (0 bytes). The card pitches the
      community models as "Perfect for hobby projects, research, or free tiers" and sells commercial and OEM
      models separately.
    - V: metadata error likely. Follow the card text, pending WS09. CC-BY-SA itself permits commercial use
      with attribution and share-alike, so `commercial_use: restricted` reflects the ambiguity and the
      vendor's positioning, not a non-commercial term.
11. **Cactus Whistle size (resolved by the WS10 audit).**
    - E: the card says "16.9 MB", but the repo also has 220.6 MB safetensors. The Hub file listing shows
      whistle.cact at 16,919,407 bytes at the repo root, plus two separate 220.6 MB checkpoints
      (checkpoints/whistle.safetensors and checkpoints/whistle_cq4.safetensors).
    - V: no contradiction. 16.9 MB is the shipped .cact artefact; the safetensors files are checkpoints.
12. **"Edge" claims measured on servers.**
    - E: VibeVoice-ASR-BitNet RTF figures were measured on an AMD EPYC 7V13 server CPU.
    - V: not evidence for laptops or phones.
13. **MOSS release date.**
    - E: the Hub repo was created 2026-05-19, but the card news says "2026-07-09: Released".
    - V: private repo before the public release. The record uses 2026-07-09.
14. **Removals from OAL with no stated reason:**
    - distil-large-v3.5 and Phonon-2 (2026-11-20).
    - canary-qwen-2.5b, Edge0/Audio8-ASR-0.1B and Fun-ASR-Nano-2512-hf (2026-12-09).
    - V: reasons unknown. Do not read removal as a quality signal.
15. **Moonshine Streaming and Parakeet Ultra vendor tables** use OAL-style sets that include LibriSpeech and
    TED-LIUM, or a vendor 7-set. Example: Parakeet Ultra's vendor 7-set is 5.80 while the relay 9-set is
    6.56.
    - V: not comparable with the current OAL relays.
16. **Release dates vs Hub repo creation (WS10 audit).**
    - E: 51 of the 53 Hugging Face records used the Hub `createdAt` as the release date. That is when the repo
      was created, which can be weeks before the public release (for example, Parakeet v3: repo 2025-08-04,
      card release date 2025-08-14).
    - V: method error. 21 dates were corrected from vendor cards, announcements, changelogs or READMEs. 25
      remain repo-creation dates and are caveated as Not Independently Verified. 4 are corroborated only at
      month level (SenseVoice, Dolphin, Fun-ASR-Nano, GLM-ASR-Nano) and carry the same caveat. 3 match a
      vendor date (VibeVoice-ASR, MOSS, and FireRedASR2-AED per the verifier).
17. **Cohere Transcribe 2 card: vendor-supplied rows vs relayed OAL rows (WS10 audit).**
    - E: the card caption says the competitor values are from OAL v1.18.0 (4 Dec 2026). The OAL changelog shows
      that v1.18.0 added only the Urdu/Vietnamese sets and KrokoMusci; Cohere Transcribe 2.0 and Nano were
      added in v1.18.1 (7 Dec 2026). The card's 2026-12-04 revision already showed 4.97 / 5.77.
    - V: the Cohere rows are vendor-supplied, and only the competitor rows are the v1.18.0 relay. All are
      Tier C. **Unresolved**: WS03 to read the live rows, which could not be read during the audit.

## 5. Evidence gaps and open questions
- **On-device measurements.** No independent phone peak-RAM, battery or WER data was found for any candidate.
  WS10 audit: the only phone throughput figure is a Tier D community LiteRT conversion of Granite TurboCTC on
  a Galaxy S26 CPU (int8, 30 s window in 666.4 ms, about 45x real time; base revision not stated, likely the
  English-only one; S-WS02-081). The only other ARM figure is onnx-asr on an Orange Pi Zero 3 (Cortex-A53,
  Tier D). WS08 should commission or locate device runs for:
  - Parakeet v3 (FluidAudio / sherpa-onnx);
  - Cohere Nano (GGUF / ONNX);
  - Moonshine Streaming;
  - Whisper turbo (WhisperKit);
  - Granite TurboCTC;
  - Qwen3-ASR-0.6B INT8.
- **RAM documentation.** RAM is documented only for:
  - whisper.cpp sizes;
  - Parakeet ("at least 2 GB");
  - Voxtral Realtime (≥16 GB GPU);
  - Nemotron 30B (H100 80 GB BF16 reference; the vendor-documented IQ4_NL GGUF path in NeMo-Speech.cpp
    needs a 24 GB+ GPU, not measured);
  - the faster-whisper benchmark.
  For all other records `ram_gb` is null.
- **Live OAL board.** It was not readable from this environment, so current numbers rely on vendor relays.
  WS03 should confirm the v1.18.x rows directly. WS10 audit: this includes the Cohere Transcribe 2.0 / Nano
  rows (vendor-supplied in the card; added to OAL in v1.18.1) and whether the Nemotron 30B relay row is the
  BF16 or the FP8 (MTP8) entry.
- **Diarization.** All metrics are vendor-reported, and there is contamination risk (AMI and NOTSOFAR in
  Nemotron training). No overlap-handling evidence exists for MOSS. VibeVoice does not handle overlap.
- **Hallucination.** Metrics exist only for Canary (MUSAN chars/min) and Cohere (HushBench). Whisper-family,
  LLM-decoder and Moonshine risks are documented only qualitatively.
- **Unread or unreadable material:**
  - VibeVoice-Streaming report 2609.02812 and the FireRedASR2S report 2603.10420.
  - Cards for omniasr-llm-7b-v2 (fetch failed; the CTC card was used), parakeet-unified,
    nemotron-labs-unified and Phonon. (The Rumble-2-Flash card was read in the WS10 audit.)
  - Gated cards: IndicConformer, Kroko XL, cohere-transcribe-03-2026, VoxNexus, MedASR.
  - Picovoice Cheetah.
  - Apple supported-locale and device lists, and Android API levels for on-device recognition. (WS10 audit:
    browser support for `processLocally` was read from MDN browser-compat-data, S-WS02-101; API level 10000
    is `CUR_DEVELOPMENT`, S-WS02-100.)
- **Licences.** Custom licences were recorded verbatim, but not legally reviewed (WS09):
  - NVIDIA Open Model License, OpenMDW-1.1;
  - FunASR Model Licence;
  - Kroko community licence;
  - the TheStage engine terms;
  - Moondream Photon terms (the runtime licence is not declared on the pages read);
  - the ML Kit GenAI API Additional Terms (18+ users, no apps likely used by under-18s, no clinical use);
  - Microsoft's statement that the VibeVoice models are intended for research and development only, alongside
    their MIT licence.
  - WS10 audit: the records now carry obligation notes (not legal advice) for the NVIDIA Open Model License
    (Notice file, guardrail termination, Trustworthy AI terms, unilateral updates), OpenMDW-1.1 (keep the
    licence and notices; rights terminate for anyone who sues alleging the materials infringe a patent or
    copyright) and CC BY 4.0 (§3(a) attribution).
- **Runtime trust.** Several runtimes need `trust_remote_code`, which executes repo code at load time:
  GigaAM, MOSS (Transformers and vLLM; pin revision 10304d926740 and review the remote code), Phi-4-MM,
  Ishiki. This is a supply-chain review item for WS09.
- **Telemetry (WS10 audit).** Several "offline" runtimes send usage data by default: vLLM (disable with
  `VLLM_NO_USAGE_STATS=1` or `DO_NOT_TRACK=1`), official ONNX Runtime builds (`ORT_DISABLE_TELEMETRY=1` or a
  `--no_telemetry` build; Privacy.md does not cover WASM), Hugging Face libraries (`HF_HUB_DISABLE_TELEMETRY=1`;
  set `HF_HUB_OFFLINE=1` to stop cache revalidation requests) and Cactus (`CACTUS_TELEMETRY=0`). The ML Kit SDK
  sends diagnostics to Google. WS08 should test no-egress configurations, and WS09 should review the
  disclosures.

## 6. Self-verification checklist (spec §11 criteria that apply to WS02)
| Criterion | Status | Why |
|---|---|---|
| A local model qualifies only if downloadable weights (or equivalent local artefacts) and a functional offline inference path are verified | **PARTIAL** | <ul><li>All 54 downloadable records have a Hub revision SHA or vendor download page plus a documented local runtime (`offline_inference_verified: documented`).</li><li>Exceptions are flagged: Cactus Whistle and Parakeet Ultra (`unknown`, runtime terms or first-use engine download), TheStage engines (token). The Rumble-2-Flash card was read in the WS10 audit, and its Transformers and vLLM paths are documented.</li><li>"Functional" means documented: WS02 did not execute anything.</li></ul> |
| A model is eligible for a performance ranking only with sufficient comparable evidence | **PARTIAL** | <ul><li>The shortlist is explicitly labelled provisional and mixes evidence tiers.</li><li>Like-for-like comparisons are confined to the OAL paper (Tier A) and individual relay snapshots (Tier C).</li><li>No cross-methodology ranking is claimed.</li></ul> |
| Native diarization only if official documentation or reproducible evidence confirms it | **PASS** | <ul><li>Only Nemotron 30B, VibeVoice-ASR, VibeVoice-Streaming and MOSS (plus the Picovoice SDK) are marked yes, each from official cards.</li><li>BitNet is unknown.</li><li>Multitalker Parakeet and kotoba-whisper are marked no (external pipelines).</li></ul> |
| Numerical claims traceable to the original source and conditions | **PARTIAL** | <ul><li>All 179 benchmark rows carry a source_id, dataset/subset, metric, evaluator, tier and date.</li><li>Model revision and hardware are blank where the source did not state them (vendor cards, relays).</li><li>WS10 audit: B-WS02-029 is flagged as a large-v2 proxy, the Cohere 2.0 / Nano rows are labelled vendor-supplied, and the Nemotron 30B relay variant is unresolved.</li></ul> |
| Not described as commercially redistributable without verifying the licence | **PARTIAL** | <ul><li>The licence field is recorded verbatim from the Hub or card for every record, and non-commercial licences are flagged (CrisperWhisper, MMS, CrisperWhisper 2.0).</li><li>`commercial_use` is a licence-field reading, not legal advice. Custom licences are deferred to WS09.</li><li>WS10 audit: obligation notes were added for the NVIDIA Open Model License, OpenMDW-1.1 and CC BY 4.0 records. The VibeVoice records keep `yes` (MIT) with Microsoft's R&D-only intended-use statement. ML Kit GenAI is now `restricted` under its Additional Terms.</li></ul> |
| Cloud identity criterion | N/A | Local-only workstream. All `routes` are empty. |
| Brief rules: OS engines separate; Picovoice labelled; mobile / desktop / server separated; no fabricated values | **PASS** | <ul><li>§3.3–§3.5 and §3.9 keep the tiers and engine types separate.</li><li>Unknowns are recorded as null, "unknown" or "Not Independently Verified".</li></ul> |
