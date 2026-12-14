# Part A — Global ASR market landscape (deliverable 3)

### Key findings

1. **The catalogue holds 358 records, which are 350 distinct underlying models.** Eight build or label records are kept as evidence but never counted or ranked. Of the 350, 291 are speech-to-text models (219 dedicated ASR, 55 audio-language models, 11 ASR + diarization services or pipelines, 6 OS engines) and 59 are supporting components (26 diarization, 17 preprocessing, 8 VAD, 8 alignment).
2. **The spec targets are met many times over, but the totals are record counts, not a shortlist.** There are 155 verified, non-retired cloud ASR models against a target of 30 or more (169 in total; 140 are also not deprecated). There are 139 verified local models against a target of 10 or more (140 in total). Among the 169 cloud records, 24 are deprecated or retired, 11 are preview or beta, and 16 have no lifecycle label.
3. **Supply is concentrated in North America, and independent evidence follows supply.** North America accounts for 100 of the 169 cloud ASR models. Five developers (OpenAI, Google, NVIDIA, Alibaba, AssemblyAI) account for 67 (40%). 79 of the 100 North American models have an independent (Tier A or B) accuracy row. In Asia, India, the Middle East and Africa combined, 8 of 34 do, and 17 of the 34 have no accuracy row of any tier.
4. **One model has many routes, and the route changes the result.** 43 open-weight or open-source ASR models have at least one hosted route, spread over 15 third-party host organisations. Whisper large-v3 alone has 14 routes on 11 organisations. Artificial Analysis (AA) measured 4.07% to 10.06% on its AA-WER Index for those same weights across hosts (internal-use data; A4), so evidence has to be read per route.
5. **The market turns over in months.** 58 of the 105 cloud records that carry a release year were released in 2026. Dated shutdowns run from 2026-12-15 to 2027-05-24 (A6). OpenAI's `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe` and `gpt-4o-transcribe-diarize` shut down on 2027-02-26, and the named replacements return no speaker labels.
6. **Independent accuracy evidence is thinner than the counts suggest.** 114 of 169 cloud models and 61 of 140 local models have at least one Tier A or B accuracy row. Without the Artificial Analysis rows the cloud figure falls to 64 and the local figure to 59. 29 cloud and 60 local models rest on vendor claims alone (42 and 62 without AA), and 26 cloud and 19 local models have no accuracy row.
7. **For meetings, diarization is the main product differentiator, and it is sold three ways: bundled, surcharged, or absent.** 78 of the 169 cloud records document native diarization in at least one mode (64 of the 140 that are verified, not retired and not deprecated). Only 7 of the 140 local records do (4 models and 3 pipelines or baselines). Vendors also split "meeting or captions" product lines from "voice-agent" lines, and the agent or live lines often carry no speaker labels.
8. **List prices span about 66 times, and the cheapest route is rarely the meeting-fit route.** Scored batch prices run from USD 0.027 to 1.80 per audio hour (median 0.235, 88 priced models). Streaming costs a median 1.11 times the batch price on the same record, with outliers up to 8 times. The cheapest routes tend to carry short-request caps, region pins or broad data licences (A8).

### Scope and evidence base

This part describes the market as the catalogue records it on 2026-12-14. It is built from `data/model-catalog.json` (358 records, 271 routes), `data/model-benchmarks.csv` (6,580 rows), `data/source-registry.csv` (2,888 sources), the audited workstream reports WS01A, WS01B, WS01C, WS02, WS03 and WS08, and the reconciliation logs in `data/reconcile/`. This programme ran no benchmark, installation, device test or security audit: every figure is a published value or a count computed from the data files with the filters in A1. On 2026-12-14 the user dropped Deepgram, Sarvam AI, xAI/Grok (SpaceXSI), Inworld AI and the Together AI host from the programme because their official sites returned HTTP 503 from the research network, so 12 catalogue records and 588 benchmark rows were removed and this report neither discusses nor ranks them. Rankings, scores and confidence values appear in documents 03b onward and are taken only from `data/scoring/results*.json`; this part contains none.

### A1. The catalogue at a glance: taxonomy and counts

```mermaid
flowchart TD
  C["Catalogue: 358 records<br/>350 distinct models<br/>8 build or label records not counted"]
  C --> A["Speech-to-text models: 291"]
  C --> S["Supporting components: 59"]
  A --> A1["Dedicated ASR: 219"]
  A --> A2["Audio-language models: 55"]
  A --> A3["ASR + diarization services or pipelines: 11"]
  A --> A4["OS engines: 6"]
  S --> S1["Diarization: 26"]
  S --> S2["Preprocessing: 17"]
  S --> S3["VAD: 8"]
  S --> S4["Alignment: 8"]
  C --> O["Openness, all 350: proprietary 143, open-source 98, open-weight 97, unclassified 12"]
```

| Class (research plan section 4) | Catalogue category | Distinct models | Examples |
|---|---|---|---|
| Dedicated ASR, including proprietary transcription services | `dedicated-asr` | 219 | Whisper sizes, Parakeet and Canary, ElevenLabs Scribe, Soniox, Speechmatics, Google Chirp, Qwen3-ASR, Moonshine, Vosk |
| Multimodal audio-language model | `audio-llm` | 55 | General Gemini models, Voxtral Small, Granite Speech, Phi-4-multimodal, Qwen Omni, VibeVoice-ASR, Nemotron 3.5 Transcribe |
| ASR + diarization service or pipeline | `asr+diarization-service` | 11 | `gpt-4o-transcribe-diarize`, WhisperX, MOSS-Transcribe-Diarize Pro, challenge baselines and systems (NOTSOFAR-1, CHiME-8, MLC-SLM) |
| OS-provided engine | `os-engine` | 6 | Apple SpeechTranscriber and DictationTranscriber, Android SpeechRecognizer, ML Kit GenAI speech, Windows Speech, Web Speech API |
| Speaker diarization system | `diarization` | 26 | pyannote, NVIDIA Sortformer, DiariZen, Senko |
| Preprocessing, VAD and alignment | `preprocessing`, `vad`, `alignment` | 17 + 8 + 8 | DeepFilterNet, Demucs, WebRTC AEC3, Silero VAD, NeMo Forced Aligner |
| Cloud inference providers | not model records | 113 provider listings, 271 routes on 173 records | Product-level strings, so one company can appear more than once (A4) |
| Local inference runtimes | not model records | 42 candidates in WS08 | whisper.cpp, sherpa-onnx, Core ML, ONNX Runtime, MLX (A5) |

Deployment tags overlap and are counted on all 358 records: `local-server` 194, `local-desktop` 175, `cloud-api` 136, `local-mobile` 58, `cloud-hosted-open-weight` 40, `browser` 32.

**Counting rules used in this part (script filters, 2026-12-14).**

- A **cloud ASR model** is a distinct record (`count_as_distinct_model` is not false) in `dedicated-asr`, `audio-llm`, `asr+diarization-service` or `os-engine`, tagged `cloud-api` or `cloud-hosted-open-weight`.
- A **local ASR model** is a distinct record in the same categories except `os-engine`, with `weights_available` true and a `local-*` or `browser` tag. 39 models are both hosted and downloadable, so they count in both populations.
- A record counts toward a target only if it is `official-verified` and not `retired`. The 7 `leaderboard-only` records (5 of them cloud ASR) appear only in provisional lists. Deprecated models are listed with their shutdown dates and are never recommended for new integration.
- Openness follows one rule (wiring decision W16): "open-source" only when the weights and code licences are both OSI-approved and carry no added condition; otherwise "open-weight". 8 ambiguous records were left unchanged, and 77 licence-text mismatches are listed for review in `data/reconcile/openness-normalisation.md`. The 12 records without an openness label are challenge systems.

**Identity decisions that change what a count means.**

| Item | Decision carried into this report |
|---|---|
| WhisperX | Recorded as `asr+diarization-service` with downloadable weights and native diarization. It is a pipeline whose diarizer needs a Hugging Face token and acceptance of a gated model agreement (WS08). |
| Build records | Three FluidInference Core ML builds and one Qualcomm AI Hub build are consolidated into their canonical models. |
| Family or version-unstated labels | Four records are kept as evidence only: Vosk small models, ElevenLabs Scribe (no version), Omnilingual ASR LLM 7B (checkpoint not stated) and Moonshine Streaming (family repo). The versioned ElevenLabs records `scribe_v2` and `scribe_v3` carry the model facts. |
| Discovery funnel | WS01A considered 119 candidates, WS01B 55 named candidates and WS01C 25 hosts, against the spec's 40 to 60 cloud candidates. WS11 then ran 22 supplementary discovery batches. The catalogue now holds 169 distinct cloud ASR models. |

### A2. Spec targets (VT-09): what the counts mean

| Spec target | Counted as | Result | Reading |
|---|---|---|---|
| At least 30 cloud ASR models | Official-verified, not retired, distinct | **155** (169 distinct cloud ASR records; 9 retired and 5 leaderboard-only are excluded) | Met. 140 remain if deprecated records are also removed. 11 cloud records are preview or beta. |
| At least 10 local-only downloadable models | Official-verified, not retired, distinct, weights downloadable | **139** (140 distinct; 1 record is retired for its hosted route only) | Met. 39 of the 140 are also available as hosted routes, so "local-only" in the spec sense is a board filter applied in document 04, not a catalogue count. |

Per-board counts, for example how many models clear the evidence-coverage rule and are ranked, are printed in each board header in documents 03b, 04, 05, 06 and 07. Real-time and diarization targets are reported there as well, including any shortfall. They are not repeated here so that the generated boards remain the single source for ranked counts.

### A3. Providers by region

Region is the developer's headquarters, assigned for this report from the scope statements in WS01A and WS01B and, where those are silent, from general knowledge. **The catalogue has no headquarters field.** NVIDIA and Cohere are placed in North America from general knowledge, and Smallest AI is placed there because WS01B records it as a US legal entity with Indian origins. Developers with no region are listed separately. The table covers the 169 cloud ASR models.

| Region | Cloud ASR models | Developers (records) | What characterises the offer | Tier A/B accuracy row, with AA / without AA | No accuracy row, with AA / without AA |
|---|---|---|---|---|---|
| North America | 100 | OpenAI 18, Google 17, NVIDIA 13, AssemblyAI 9, Microsoft 7, ElevenLabs 5, Soniox 5, Zoom 5, IBM 4, Cartesia 3, Cohere 3, Amazon 2, Rev 2, Voicegain 2, Smallest AI 2, Meta 1, Alebex 1, Saidwire 1 | Hyperscalers and specialist speech-API vendors. Streaming diarization is documented on several routes (Soniox, Meta, ElevenLabs, AssemblyAI, AWS, IBM, Azure). All 9 retired and 9 of the 15 deprecated cloud records are here, as are 6 preview records. | 79 / 48 | 6 / 29 |
| Europe | 18 | Mistral AI 7, Speechmatics 5, Gladia 2, Reson8 2, Gradium 1, Lokutor 1 | EU-based vendors. Speechmatics lists no diarization surcharge. Mistral's Voxtral 3 models are Public Preview without zero-data-retention. 3 of the 18 are preview and 2 are deprecated. | 17 / 8 | 1 / 6 |
| China | 22 | Alibaba 10, ByteDance 3, Tencent 2, StepFun 2, MOSI.AI or OpenMOSS 2, iFLYTEK 1, MiniMax 1, Z.ai 1 | Lowest list prices (StepFun StepAudio 2.5 at USD 0.05 per hour; Alibaba Paraformer-v2 at USD 0.0432, Beijing region only). Many are short-request APIs (Z.ai 30 s, MiniMax 500 s, Alibaba sync 5 min). Alibaba inference location depends on the deployment scope, not only the storage region. StepFun's terms grant a perpetual, irrevocable licence over prompts including recordings (WS01B C-23). | 8 / 2 | 9 / 14 |
| Japan and Korea | 4 | Advanced Media AmiVoice 1, NAVER CLOVA Speech 1, ReturnZero (RTZR) 2 | Diarization is documented for file or batch use (RTZR batch only; NAVER long-sentence recognition, streaming not verified). | 0 / 0 | 4 / 4 |
| India | 3 | Gnani.ai 2, Reverie 1 | Gnani documents a code-mixed output style. Short REST limits (Gnani REST 30 s; batch up to 4 h per file; real-time sessions 15 min). Gnani diarization is batch only. | 0 / 0 | 3 / 3 |
| Middle East | 2 | CNTXT AI (Munsit), headquarters not verified | Arabic dialect STT with documented diarization (up to 8 speakers). | 0 / 0 | 0 / 0 (Tier C only) |
| Africa | 3 | Lelapa AI (South Africa) 1, Intron 2 (headquarters not recorded; African-language focus) | Lelapa: key issued on request; prices, limits and diarization not captured. | 0 / 0 | 1 / 1 |
| Region not recorded | 17 | Krisp 2, Modulate 2, Liquid AI 2, Hugging Face distil-whisper 2, AirCaps, Guava, Moondream, Nari Labs, PolyAI, Rime, Sprag, Trelis, Yoob | Mostly entrants added at reconciliation from leaderboards or orphan rows. | 10 / 6 | 2 / 6 |

Source for the two evidence columns: counts computed from `data/model-benchmarks.csv` (accuracy metrics WER, CER, cpWER, tcpWER, MER, WER_mean, WDER, DER, WER_partial and JER; Tier A and B counted as independent). Source: Artificial Analysis (artificialanalysis.ai). AA rows are internal-use data (A7); the "without AA" columns are the ones that could support a user-facing statement.

**Reading the table.**

- Independent evidence sits where the supply is: North America and Europe. The Asian, Indian, Japanese, Korean and African cloud APIs mostly have none, which is an evidence gap and not a finding that they are weak.
- Chinese-language and Indic benchmarks exist in the wider literature, but no row in this catalogue covers these APIs. Documents 07 (datasets) and 11 (roadmap) treat that as a targeted verification task.
- **Coverage gaps by region.**
  - Russia: Sber SaluteSpeech is excluded because Sberbank is on the OFAC SDN list (S-WS01B-110; not legal advice). Yandex SpeechKit was unreadable from the research network and is not verified.
  - Baidu AI Cloud lists no speech product on its international site and its mainland docs timed out, so it is not recorded.
  - Named but not checked or not verified: Vocapia, Phonexia (on-premises only), aiOla, Spitch, FPT.AI, Ola Krutrim, Shunya Labs (candidate, follow-up queued), Kakao, NTT, Toshiba, RevComm, Viettel AI, Zalo AI, Prosa.ai, A*STAR, Sestek, Tilde, Amberscript, Happy Scribe, Lingvanex, SenseTime, Amazon Nova Sonic, IBM's previous generation.
  - No Latin American provider is recorded. The search tool failed in WS01A and WS01B, so discovery of providers that could not be named in advance is weaker.

### A4. The host layer: one model, many routes

A host serves someone else's weights. The catalogue keeps one record per model and one `route` per host, so a host never inflates a model count. 43 open-weight or open-source ASR models carry at least one route, on 21 organisations in the catalogue. Six of those are the model developer's own API (Mistral, Cohere, OpenAI, Liquid AI, Nari Labs, Trelis) and 15 are third-party hosts. Routes also exist for proprietary models, and the same model on two platforms can have different shutdown dates (A6).

```mermaid
flowchart LR
  W["openai/whisper-large-v3<br/>one record, 14 routes, 11 organisations"]
  W --> H1["Hosted API: Groq, fal.ai x2, DeepInfra, Hugging Face hf-inference, Lemonfox, OVHcloud"]
  W --> H2["Per-compute or dedicated: Replicate x3, Baseten"]
  W --> H3["Customer-deployed endpoint: SageMaker JumpStart, Microsoft Foundry managed compute"]
  W --> H4["Trial endpoint: NVIDIA API catalogue"]
```

| Host organisation | Open-weight ASR models routed (routes) | How it is sold | What the evidence says |
|---|---|---|---|
| Microsoft Foundry, Azure ML | 14 (15) | Managed compute from a Hugging Face collection; serverless for some models | Foundry serverless APIs are stateless and not used to train Microsoft's or third-party models (WS01C, for Phi-4-multimodal). Managed-compute retention is not captured. |
| Amazon SageMaker JumpStart, Bedrock Marketplace | 11 (12) | Self-deployed endpoint in the customer's AWS account | Instance-billed; an endpoint must exist before the first call. |
| Replicate | 9 (11) | Per-second hardware billing; official and community wrappers | API predictions deleted after 1 hour. The `openai/whisper` listing is not an official Replicate model. Terms restrict credential sharing, so bring-your-own-key needs legal review. |
| DeepInfra | 8 | Hosted API | Host pages unreadable from the research network: price, retention and terms not verified. Routes come from Hugging Face mappings and AA's host list. |
| NVIDIA API catalogue and NIM | 7 (8) | Trial endpoints and self-hosted NIM | Trial terms allow NVIDIA to use content to improve its models and bar personal data, so real meeting audio must not be sent. The hosted `canary-1b-asr` endpoint is unsupported since 2026-11-23. |
| Prime Intellect | 6 | Hosted API | Not verified; routes come from Hugging Face mappings. |
| Baseten | 4 | Dedicated deployment, GPU-hour billing | WebSocket deployments for Voxtral Mini 4B Realtime and Qwen3-ASR. |
| fal.ai | 3 (4) | Hosted API, compute-second billing | Stores request inputs and outputs for 90 days by default; send `X-Fal-Store-IO: 0` for meeting audio. `wizper` is labelled experimental. |
| Groq | 3 | Hosted API | Logs kept up to 30 days unless zero data retention is enabled; retained data is stored in the US. One `distil-whisper` route was retired on 2025-08-23. |
| Hugging Face hf-inference and router | 3 | OpenAI-compatible router | Hugging Face stores no request bodies. |
| Cloudflare Workers AI | 3 | Hosted API, neuron billing | Zero data retention and no training on content. `@cf/openai/whisper-tiny-en` retired 2026-11-20 (HTTP 410). Terms allow third-party token use "at your sole risk". |
| OVHcloud AI Endpoints | 2 | Hosted API, EU | "Zero data retention" is a marketing-page claim; no data-processing agreement was checked. |
| Telnyx | 2 | Hosted API | Whisper turbo returns text only, with no timestamps. Prices not re-checked. |
| Lemonfox, OpenRouter | 1 each | Hosted API; aggregator | Lemonfox offers EU-only processing at +20%. OpenRouter routes the audio-input model to Mistral's own endpoint only. |
| Developer-run APIs (Mistral, Cohere, OpenAI, Liquid AI, Nari Labs, Trelis) | 6 organisations | First-party API for open weights | Not independent hosts. Mistral's hosted realtime route is deprecated (A6). |

Facts that matter when reading a host row:

- **The host changes the result.** On the AA-WER Index, Whisper large-v3 scored 4.07% on fal.ai (`fal-ai/whisper`, B-WS03-286) and 10.06% on a Replicate listing (`openai/whisper`, B-WS03-511). On long-form Earnings22 the spread was 6.93% to 29.18%, but that set is only 6 calls and is indicative (WS01C). WS01C attributes the gap to the host pipeline, such as chunking and request handling; AA lists chunking as unspecified for both. Never carry a model's leaderboard WER to a host without route-level evidence. Source: Artificial Analysis (artificialanalysis.ai); internal-use data, not for a user-facing preset.
- **A host serves the weights under its own terms and the model licence.** Licence labels also disagree between sources: Whisper's weights are MIT in OpenAI's README and Apache-2.0 in the Hugging Face metadata (both permissive; S-WS01C-110).
- **Technically possible is not the same as permitted for bring-your-own-key.** OpenAI's terms restrict transferring API keys, and Replicate's restrict credential sharing. Cloudflare allows it at the user's risk. Document 09 holds the full matrix.
- **Hosts considered with no recorded ASR route:** Fireworks, Novita, Modal, SambaNova and Google Vertex Model Garden.

### A5. Local runtimes

A runtime is not a model, so it has no catalogue record. WS08 considered 42 runtimes and engines: 34 profiled, 4 rejected (for example `lightning-whisper-mlx`, which carries no licence, and Android NNAPI, which is deprecated in Android 15) and 4 not verifiable. The runtime fields of the local records are free text, so the table counts records whose runtime text mentions each family (keyword match; one record can mention several).

| Runtime family | Local records mentioning it (of 138 with runtime text) | Typical use |
|---|---|---|
| Hugging Face Transformers | 86 | Server and workstation |
| NeMo | 24 | Server and workstation (NVIDIA) |
| vLLM | 24 | Server |
| sherpa-onnx | 19 | Desktop, mobile and embedded |
| MLX | 19 | Apple silicon |
| faster-whisper or CTranslate2 | 16 | Desktop and server |
| fairseq | 15 | Server |
| Core ML | 14 | Apple devices |
| whisper.cpp | 12 | Desktop and mobile |
| ONNX Runtime | 12 | Cross-platform |
| Transformers.js | 12 | Browser |
| llama.cpp | 9 | Desktop |
| WhisperKit | 8 | Apple devices |
| Qualcomm AI Hub or QNN | 5 | Qualcomm phones and PCs |

Source: keyword counts over `local.runtimes` in `data/model-catalog.json` on 2026-12-14. The names mix inference engines and packaging formats, so the counts show tooling prevalence, not quality. Things that change an "offline" claim, from WS08, WS09 and WS02:

- ONNX Runtime official builds have sent telemetry by default since v1.29.0 (disable with `ORT_DISABLE_TELEMETRY=1`). pyannote.audio 4.x sends metrics by default (disable with `PYANNOTE_METRICS_ENABLED=0`; S-WS09-008 to S-WS09-011). Transformers.js loads models and WASM binaries from a CDN by default. All three matter for an app that promises offline use.
- The multi-model `moonshine-ai/moonshine` repo is tagged MIT but also holds Community-licensed non-English Tiny files. The Moonshine Community Licence allows commercial use only below USD 1M annual revenue and with registration (WS09).
- No phone-class model with native diarization was found. The only measured phone speed figure is community evidence (Tier D; S-WS02-081), so phone suitability is mostly unmeasured (WS02 section 3.1).

### A6. Lifecycle churn

Of 169 cloud ASR records: 118 GA, 16 unknown, 15 deprecated, 11 preview or beta, 9 retired. 58 of the 105 records with a release year were released in 2026 (64 have no recorded date). Local records are steadier: 104 of 140 are GA and 30 are labelled research, and 54 of the 136 dated records are from 2026.

Dated events, oldest first. Past dates are already in force on 2026-12-14.

| Date | Event | Record or route | Source |
|---|---|---|---|
| 2026-03-09 | Shut down; the alias `gemini-3-pro-preview` now points to `gemini-3.1-pro-preview` | Gemini 3 Pro Preview | S-WS11CLOUD2B-001 |
| 2026-06-01 | Shut down | Gemini 2.0 Flash | S-WS11CLOUD2B-001 |
| 2026-06-30 | Model removed; the id stays as an alias and routes to v5 (v5 is itself removed on 2026-12-15) | Soniox `stt-rt-v4` | S-WS01A-061 |
| 2026-08-20 | `fusion` transcriber deprecated, no removal date | Rev AI `fusion` | S-WS11CLOUD8-003 |
| 2026-10-20 | Released as Public Preview | Mistral Voxtral Mini Transcribe 3 | S-WS01B-026 (index) |
| 2026-10-31 | Deprecated; retires 2027-04-30; the replacement is the Public Preview model. The hosted API route of Voxtral Mini 4B Realtime is deprecated on the same dates, while the open weights are not | Mistral `voxtral-mini-2602` | S-WS01B-030 |
| 2026-11-17 | Deprecated; STT-3.7 released. Batch retirement date to be announced; 2027-02-01 tentative for streaming | AssemblyAI Universal-3.5 Pro, Universal-3 Pro, Universal-Streaming English | S-WS03-045, S-WS01A-033 |
| 2026-11-20 | Retired (HTTP 410) | Cloudflare `@cf/openai/whisper-tiny-en` | S-WS01C-101 |
| 2026-11-23 | Hosted endpoint unsupported (weights remain CC-BY-NC-4.0) | NVIDIA `canary-1b-asr` | S-WS01C-053 |
| 2026-11-30 | Requests naming `scribe_v1` are transcribed by `scribe_v3` at v3 pricing | ElevenLabs Scribe v1 | S-WS11CLOUD3A-015 |
| 2026-12-01 | Shut down on the Gemini API; requests auto-route to a different model with breaking API changes. The Google Cloud platform route for 2.5 Flash carried a 2026-10-20 retirement date | Gemini 2.5 Pro, Gemini 2.5 Flash | S-WS11CLOUD2B-001, S-WS11CLOUD2B-003 |
| 2026-12-04 | Scheduled retirement (preview); pages dated after it still list the model, so status is not verified | Microsoft MAI-Transcribe-2-Streaming | S-WS01A-096 |
| **2026-12-15** | Removed; traffic auto-routes to v6 | Soniox `stt-async-v5`, `stt-rt-v5` | S-WS01A-061 |
| 2026-12-30 | New purchases stop | Alibaba `qwen3-asr-flash`, `-filetrans`, `-realtime` | S-WS01B-158 |
| 2027-01-01 | Paid prices double on the Gemini API | Gemini 3.6 Flash | S-WS11CLOUD2B-001 |
| 2027-01-20 | Shutdown | OpenAI `gpt-4o-mini-transcribe-2025-03-20` | S-WS01A-004 |
| 2027-01-28 | Permanent shutdown on the Google Cloud Gemini platform (the Gemini API names no date); new and inactive projects blocked since 2026-11-19 | Gemini 3.6 Flash | S-WS11CLOUD2B-003 |
| 2027-02-01 | Tentative retirement | AssemblyAI Universal-Streaming English | S-WS03-045 |
| **2027-02-26** | OpenAI API shutdown; the named replacements (`gpt-transcribe`, `gpt-live-transcribe`) return no speaker labels | OpenAI `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe`, `gpt-4o-transcribe-diarize` | S-WS01A-004 |
| 2027-03-01 | Offline (UTC+8); removes Alibaba's only US (Virginia) ASR route | Alibaba Qwen3-ASR-Flash family | S-WS01B-158 |
| 2027-04-15 | Azure Foundry route retires (Microsoft names Azure Transcribe, Azure LLM Speech and MAI-Transcribe-2.5 as replacements) | `gpt-4o-transcribe-diarize` | S-WS01A-096 |
| 2027-04-30 | Retires | Mistral `voxtral-mini-2602` | S-WS01B-030 |
| 2027-05-24 | Returns HTTP 410 Gone; the replacement is a different model, so transcripts will differ | Modulate Velma-2 English batch and streaming | S-WS11CLOUD6-014 |

What the pattern means for an integration:

- **Lifecycle belongs to the route, not the model.** Gemini 2.5 Flash had a Google Cloud retirement date six weeks before its Gemini API shutdown, and `gpt-4o-transcribe-diarize` retires on two different dates by platform.
- **Silent substitution.** Gemini 2.5 Pro and 2.5 Flash, Soniox v4, and ElevenLabs Scribe v1 keep answering at the old id while a different model serves it. Any measurement taken under such an id after the switch date describes the new model.
- **Replacement models differ in features.** Mistral's Voxtral 3 returns segment timestamps only and has no zero-data-retention. Mistral's lifecycle policy gives Public Preview models silent updates, one month of deprecation notice and no data-collection opt-out (S-WS01B-159). The Terms wording that preview data may be used for training comes from the WS10 verifier and is not independently verified (S-WS01B-160). This is a reading of vendor terms, not legal advice.
- **The newest models have the least independent evidence.** AssemblyAI STT-3.7 (2026-11-17), Gemini Transcribe 1 and Live 1 (2026-12-10), Cohere Transcribe 2 and 2 Nano (2026-12-07) and ElevenLabs Scribe v3 Live (2026-11-09) are weeks old. Check each board header for how such records are treated.

### A7. Where independent evidence exists and where only vendor claims exist

The catalogue's 6,580 benchmark rows come from 187 evaluator strings. Tier A is 425 rows, Tier B 3,119, Tier C 3,028 (121 evaluators) and Tier D 8.

| Evidence source | Rows | Tier | What it covers | Main limitation |
|---|---|---|---|---|
| Artificial Analysis STT (non-streaming, streaming and diarization tables) | 1,684 (26% of all rows); 1,682 Tier B, 2 Tier D | B | WER, latency, speed and price; the AA-WER Index mixes AA-AgentTalk (50%, proprietary), VoxPopuli (25%) and Earnings22 (25%) | Internal use only under the AA Data Platform Terms (S-WS03-040); closed harness; Earnings22 is only 6 calls |
| Coval Benchmarks | 380 (224 Tier A, 156 Tier B) | A for WER, B for latency | 34 streaming systems, voice-agent turns plus WildASR-style degradations, English | Latency comes from one probe per half hour in one region; public sets that providers may have trained on |
| HF Open ASR Leaderboard (paper snapshot of 27 Mar 2026) | 153 | A | 86 models (74 open); short-form, multilingual and long-form WER and RTFx | The current v1.19.0 table could not be read; the snapshot is used |
| WildASR (arXiv 2603.25727) | 300 | B | Controlled degradations: far-field, clipping, clean | Narrow system set |
| Pipecat stt-benchmark | 167 | B | 1,000 English single turns, semantic WER scored by an LLM judge | Judge and references are Gemini-derived, so a same-family advantage is possible for Gemini Transcribe Live 1 (W10) |
| HF Community Evals (values pushed to model repos) | 638 (498 Tier C, 140 Tier B) | C and B | Self-reported leaderboard values | Reported by model authors |
| Vendor self-benchmarks (AssemblyAI 1,105; Picovoice 159; AssemblyAI as competitor-runner 106; pyannoteAI 98; Argmax OpenBench 87; FluidInference 85; NVIDIA 62; Qualcomm 62) | Tier C rows total 3,028 across 121 evaluators | C | Wide, including meeting-style sets | Vendor-run, so Tier C by rule even when rigorous |

Evidence class of every cloud and local ASR model, using accuracy rows only:

| Population | Models | Tier A/B row, with AA | Tier A/B row, without AA | Tier C only, with AA / without AA | No accuracy row, with AA / without AA |
|---|---|---|---|---|---|
| Cloud ASR | 169 | 114 | 64 | 29 / 42 | 26 / 63 |
| Local ASR | 140 | 61 | 59 | 60 / 62 | 19 / 19 |

Source for this table: counts computed from `data/model-benchmarks.csv` on 2026-12-14. Source: Artificial Analysis (artificialanalysis.ai); AA rows are internal-use only, so the "without AA" columns are the ones that could support a user-facing preset. AA supplies the only Tier A/B accuracy row for 50 cloud models.

Observations:

- Independent evidence is English-first and voice-agent-first in the two largest open leaderboards for short turns (Coval and Pipecat score English turns).
- The largest vendor-only evidence cluster is one vendor's own comparison tables (1,105 rows). It is informative about competitors but is Tier C.
- Models whose only accuracy rows are Tier C include several of the newest open weights (Cohere Transcribe 2 and 2 Nano, MOSS-Transcribe-Diarize and Pro, Intron Sahara v2.5, Liquid LFM3-Audio) and two Asian APIs (ByteDance Doubao, Z.ai GLM-ASR).
- Version-ambiguous rows (for example ElevenLabs "Scribe" without a version) stay in the dataset as evidence but are never counted or ranked (W14).

### A8. Market dynamics that matter for a meeting-notes product

**1. Meeting-specific and first-party products are now a category.** All entries are vendor documentation (Tier C).

| Product | What the documentation says | Catalogue lifecycle | Source |
|---|---|---|---|
| Zoom Scribe API (`zoom-scribe-en`, `-en-pro`, `-multilingual`) | Fast, Batch and Live modes, each with `config.diarization`; fewer than 20 speakers advised; 2 h per file, 120-minute Live sessions | GA | S-WS01A-088 |
| Meta Muse Voice Transcribe 1.0 | Diarization is a documented mode on both endpoints; same price for streaming and file; zero data retention at price parity | Unknown (no label; Model API launched as public preview 2026-07-09) | S-WS01A-082 |
| Microsoft MAI-Transcribe-2 and 2.5 | Batch models with a `diarization.enabled` option; named by Microsoft as replacements for the retiring `gpt-4o-transcribe-diarize` on Azure. The streaming variant has no diarization | Unknown (batch); preview (streaming) | S-WS01A-096 |
| Krisp real-time STT | "humans" model: streaming diarization with provisional and committed segments. "agents" model: no diarization | Beta | S-WS11CLOUD6-023 |
| Google Gemini Transcribe 1 and Live 1 | Released 2026-12-10. Transcribe 1 diarizes files up to 15 min and 8 speakers per request; Live 1 does not diarize | GA | S-WS11CLOUD2B-001 |

**2. Vendors split "human meeting" lines from "voice-agent" lines.** AssemblyAI sells Realtime and Realtime-Agent as separate records ($0.30 and $0.45 per hour before the $0.12 diarization add-on). Krisp's "agents" model has no diarization. ElevenLabs Scribe v2 Realtime does not diarize, and AirCaps refuses diarization requests. For a meeting product, a low time-to-final-text on an agent line is a different goal from speaker-labelled captions.

**3. Diarization is bundled, surcharged or absent.** Prices are vendor list prices (Tier C) from the catalogue route notes.

| Model | Diarization price treatment | Caveat |
|---|---|---|
| Soniox v6 (batch and real-time) | Bundled | Token-billed; the per-hour figure is Soniox's own estimate (about 30,000 audio tokens per hour) |
| Speechmatics | No separate surcharge listed | A 33% discount requires allowing training-data use |
| Meta Muse Voice Transcribe | Same price streaming and file | Lifecycle unknown |
| Alibaba Fun-ASR | No surcharge | Documented for file models only; mono audio, 2 h per file recommended |
| Mistral Voxtral 3 | Bundled | Public Preview, no zero-data-retention |
| AssemblyAI STT-3.7 | +USD 0.02 per hour batch; +USD 0.12 per hour streaming | Per session-hour (connection time) billing for streaming |
| Azure Speech | Included in batch; +USD 0.30 per hour in real time | Real-time with diarization is about USD 1.30 per hour |
| Gladia Solaria-1 | Async included; live +EUR 0.11 per hour | Live diarization is priced but no API parameter is documented (contradiction preserved) |
| OpenAI `gpt-4o-transcribe-diarize` | Scored at USD 0.36 per hour batch | Deprecated; no diarization-capable OpenAI replacement |

Scale: 78 of the 169 cloud records document native diarization in some mode, against 7 of 140 local records. The 7 local ones are Nemotron 3.5 Transcribe 30B, VibeVoice-ASR and its streaming variant, MOSS-Transcribe-Diarize, and three pipelines or baselines (WhisperX, NOTSOFAR-1 and CHiME-8 baselines). Detail is in document 06.

**4. Streaming usually costs more than batch.** Across the 47 models with a scored batch and a scored streaming price on the same record, the median streaming-to-batch ratio is 1.11. For 19 the two prices are equal, for 26 streaming costs more, and for 2 (Lokutor and NAVER) it costs less. Vendors that sell batch and live as separate records show a wider spread. Values below are scored list prices (cheapest non-deferred pay-as-you-go tier, including any documented diarization surcharge) from `drafts/generated/matrix-prices.md`; the ratio is streaming divided by batch.

| Vendor line | Batch USD per hour | Streaming USD per hour | Ratio |
|---|---|---|---|
| Meta Muse Voice Transcribe 1.0 | 0.18 | 0.18 | 1.00 |
| Speechmatics Standard | 0.45 | 0.45 | 1.00 |
| ElevenLabs Scribe v3 and v3 Live | 0.2 | 0.22 | 1.10 |
| Soniox v6 | 0.1 | 0.12 | 1.20 |
| Gladia Solaria-1 | 0.303 | 0.4653 | 1.54 |
| AWS Transcribe | 0.36 | 0.6 | 1.67 |
| AssemblyAI STT-3.7 and Realtime | 0.23 | 0.42 | 1.83 |
| Google Gemini Transcribe 1 and Live 1 | 0.19 | 0.38 | 2.00 |
| Cartesia Ink-Whisper | 0.117 | 0.234 | 2.00 |
| Alibaba Qwen-Audio 3.0 ASR Flash | 0.126 | 0.324 | 2.57 |
| OpenAI `gpt-transcribe` and `gpt-live-transcribe` | 0.27 | 1.02 | 3.78 |
| Microsoft Azure Speech (default models) | 0.18 | 1.3 | 7.22 |
| StepFun StepAudio 2.5 ASR | 0.05 | 0.4 | 8.00 |

**5. Price dispersion is wide, and price alone misleads.** 88 models carry a scored batch price (USD 0.0272 to 1.80 per hour, median 0.235) and 68 a scored streaming price (USD 0.05 to 2.00, median 0.40). All scored prices are vendor list prices (Tier C), none from AA. Cloudflare-hosted Whisper sits at the bottom and Tencent's large-model tier at the top. Deferred tiers are not scored: Google STT V2 dynamic batch (24-hour turnaround) and the Gemini Batch API are excluded under W18, so the scored price is the standard tier. Headline rates also hide things that matter more for a product: short-request caps (Z.ai 30 s, MiniMax 500 s, Gnani REST 30 s), region pins (Paraformer-v2 is Beijing only) and broad data licences (StepFun, WS01B C-23). Pricing and total cost are in document 09.

**6. Platform vendors are moving in.** Zoom, Meta, Microsoft (MAI-Transcribe-2 released 2026-08-06) and Google (Gemini Transcribe 1 and Live 1, 2026-12-10) each offer first-party transcription APIs documented in 2026, and OpenAI's named replacements `gpt-transcribe` (2026-07-28) and `gpt-live-transcribe` take over from its older line. These carry less independent evidence than established vendors (A7) and differ in lifecycle stability (A6).

**7. Downloadable weights have meeting gaps.** Native diarization in downloadable weights exists only for server or GPU-class models, and no phone-class model has it (A5). The newest open-weight releases (Cohere Transcribe 2 and 2 Nano on 2026-12-07) document no diarization and carry only Tier C accuracy rows. Document 04 holds the ranks.

### A9. How to read the rest of the report

| Document | What it contains | Key rule for reading it |
|---|---|---|
| [02 Executive summary and decision framework](02-executive-summary.md) | Findings and the final decision framework | Recommendations are evidence-qualified; any that use AA rows are marked internal-use |
| **03 Cloud ASR models (this document)** | Part A landscape; Part B (03b): cloud Leaderboard A, best-value cloud (G1), overall production suitability, score-versus-price view; Part C (03c): complete model, route and scored-price matrices | Part A counts are catalogue counts, not recommendations; ranks exist only from 03b onward |
| [04 Local ASR models](04-local-asr-models.md) | Leaderboard B (local-only), device-class boards, local value (G2) | Boards are per device class; a rank on one says nothing about another |
| [05 Streaming ASR](05-streaming-asr.md) | Leaderboard C, cloud and local real-time | Latency is compared within an evaluator's group, never across evaluators |
| [06 Speaker diarization](06-speaker-diarization.md) | Leaderboard D and the ASR plus diarization combinations | Untested combinations are labelled **proposed architectures** |
| [07 Benchmark analysis](07-benchmark-analysis.md) | Datasets, Pareto frontiers, Leaderboards E (noisy meetings) and F (multilingual), reproducible protocol | Measurements from different evaluators are never put on one axis without a label |
| [08 Device compatibility](08-device-compatibility.md) | Phone, desktop and server matrix, runtimes, quantisation | Phone figures are mostly unmeasured and shown as such |
| [09 Pricing and licensing](09-pricing-and-licensing.md) | Scored prices, BYOK and retention, total cost, licences, security and privacy | Licence, BYOK and privacy rows are counsel items, not legal advice |
| [10 Recommended architecture](10-recommended-architecture.md) | Meeting audio capture paths, proposed architecture, model-selection experience | No preset or default may rest on AA numbers without AA's written consent |
| [11 Integration roadmap](11-integration-roadmap.md) | Prioritised model integration order | Deprecated models are never recommended for new integration |
| [12 Verification report](12-verification-report.md) | Review stages, audit findings, unresolved limitations | Lists what was not re-verified and any shortfall |
| [13 Bibliography](13-bibliography.md) | Every source with a direct URL | Source ids in square brackets resolve here |

Conventions used throughout: evidence tiers A to D and "Unknown" (missing evidence is never scored as zero); every board shows its shortfall against the spec target and keeps provisional models in a separate list; each board has a no-AA variant (`results-noaa.*`).

### Limitations and open questions

- **Counts are record counts.** They depend on the identity decisions in A1. The 8 non-distinct records are excluded, and "open-source" versus "open-weight" follows rule W16, with 8 ambiguous records left unchanged.
- **Regions are an editorial assignment.** The catalogue has no headquarters field. NVIDIA, Cohere and Smallest AI are placed from general knowledge or WS01B notes, and 17 cloud models have no region.
- **Evidence-class counts use accuracy metrics only** (WER, CER, cpWER, tcpWER, MER, WER_mean, WDER, DER, WER_partial, JER). A model with only price or latency rows is counted as having no accuracy row.
- **The current Open ASR Leaderboard (v1.19.0) could not be read.** Open-model numbers come from the 27 March 2026 paper snapshot and from model cards.
- **Several hosts were not verified.** DeepInfra and Prime Intellect pages were unreadable; their routes rest on Hugging Face mappings and AA's host list. Telnyx prices were not re-checked.
- **Open evidence items that touch this part (unresolved, not settled by assumption).**

| Item | State |
|---|---|
| Mistral Voxtral 3 Public Preview | No zero-data-retention. The Terms wording that preview data may be used for training is the WS10 verifier's reading and is not independently verified (S-WS01B-159, S-WS01B-160) |
| Alibaba `qwen3-asr-flash` family | Offline 2027-03-01; purchases stop 2026-12-30; no replacement named in readable sources (S-WS01B-158) |
| Reson8 price | The vendor lists EUR 0.16 per hour (batch) and EUR 0.24 per hour (real-time); AA lists about USD 1.34 per hour. Scored prices use the vendor figure. Unresolved |
| NVIDIA licence drift | Licences moved from CC-BY to the NVIDIA Open Model License to OpenMDW-1.1 across releases (WS09 C-03); `canary-1b` weights are CC-BY-NC-4.0. Check each checkpoint's card |
| Sortformer licence | Conflicting sources; treat default and v2.1 files as NVIDIA Open Model License until clarified (WS08 COM-F07). Unresolved |
| pyannote.audio 4.x telemetry | On by default; disable with `PYANNOTE_METRICS_ENABLED=0` (S-WS09-008 to S-WS09-011) |
| Whisper weights licence | MIT per OpenAI's README; Apache-2.0 per Hugging Face metadata for large-v3; both permissive; both kept |
| Microsoft MAI-Transcribe-2-Streaming | Retirement 2026-12-04 in the schedule; later pages still list it; status not verified |
| Gladia live diarization | Priced, but no API parameter documented; contradiction preserved |
| WhisperX category | Recorded as an ASR + diarization service; an alignment-versus-diarization category conflict between WS05 and WS06 is noted in the reconciliation logs |
| Items carried in documents 06 to 09, not landscape items | FlexML and AMD `.rai` licences (WS08 COM-F17); CHiME-6 licence conflict (WS07 C13); the ETH "overall" DER aggregation (WS05 NUM-09); California PC 632 and Picovoice Cobra terms (WS06 COM-F12 and COM-F16) |

- **Artificial Analysis data terms.** AA rows (1,684, 26% of the dataset) are internal-use only. The AA Terms of Use bar scraping (S-WS03-041), so how each AA row was obtained is a compliance item for counsel, repeated in document 12. Nothing in this part should be copied into a user-facing catalogue or preset without AA's written consent.
- **Not verified:** Chinese-language and Indic benchmark rows for the Asian and Indian APIs; Latin American and Southeast Asian providers; the current HF Open ASR Leaderboard table.

### Sources used

- **Catalogue and reconciliation (data files):** `data/model-catalog.json`, `data/merge-report.md`, `data/model-benchmarks.csv`, `data/source-registry.csv`, `data/reconcile/openness-normalisation.md`, `data/scoring/wiring-decisions.md` (W10, W14, W16, W18), `drafts/generated/matrix-prices.md`.
- **Cloud discovery workstreams:** WS01A (North America), WS01B (Europe, Asia, India, Africa, Middle East), WS01C (host layer), WS02 (local models), WS03 (leaderboards), WS08 (runtimes), WS09 (licensing, security and privacy), each with its WS10 audit corrections.
- **Lifecycle and deprecations:** [S-WS01A-004] OpenAI deprecations https://developers.openai.com/api/docs/deprecations; [S-WS11CLOUD2B-001] Gemini API deprecations https://ai.google.dev/gemini-api/docs/deprecations; [S-WS11CLOUD2B-003] Gemini platform model versions https://docs.cloud.google.com/vertex-ai/generative-ai/docs/learn/model-versions; [S-WS01A-096] Azure OpenAI in Foundry retirement schedule https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule; [S-WS01A-061] Soniox models https://docs.soniox.com/stt/models; [S-WS03-045] AssemblyAI model versions and deprecations https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations; [S-WS01A-033] AssemblyAI models reference https://www.assemblyai.com/llms/models.md; [S-WS01B-158] Alibaba model decommissioning policy https://www.alibabacloud.com/help/en/model-studio/model-depreciation; [S-WS01B-026] Mistral docs index https://docs.mistral.ai/llms.txt; [S-WS01B-030] Mistral Voxtral Mini Transcribe 2 model card https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-26-02/llms.txt; [S-WS01B-159] Mistral model lifecycle policy https://docs.mistral.ai/llms/inference/model-lifecycle/llms.txt; [S-WS01B-160] Mistral commercial terms https://legal.mistral.ai/terms/commercial-terms-of-service; [S-WS11CLOUD8-003] Rev AI fusion deprecation https://docs.rev.ai/api/asynchronous/changelogs/2026-08-20-fusion-deprecation.md; [S-WS11CLOUD3A-015] ElevenLabs changelog 2026-11-30 https://elevenlabs.io/docs/changelog/2026/11/30.md; [S-WS11CLOUD6-014] Modulate STT overview https://docs.modulate.ai/api-reference/stt/overview; [S-WS01C-101] Cloudflare planned model deprecations https://developers.cloudflare.com/changelog/post/2026-11-05-planned-model-deprecations/; [S-WS01C-053] NVIDIA canary-1b-asr https://build.nvidia.com/nvidia/canary-1b-asr.
- **Meeting-oriented products:** [S-WS01A-088] Zoom Scribe speech configuration https://developers.zoom.us/docs/ai-services/scribe/speech-configuration.md; [S-WS01A-082] Meta speech to text https://dev.meta.ai/docs/speech-to-text; [S-WS11CLOUD6-023] Krisp real-time STT https://developers-docs.krisp.ai/docs/realtime-stt.
- **Evidence landscape (Tier B, internal use for AA):** [S-WS01C-132] Source: Artificial Analysis (artificialanalysis.ai) non-streaming leaderboard https://artificialanalysis.ai/speech-to-text/non-streaming (alias S-WS03-008); [S-WS01C-079] Source: Artificial Analysis (artificialanalysis.ai) streaming leaderboard https://artificialanalysis.ai/speech-to-text/streaming (alias S-WS03-009); [S-WS01C-133] AA methodology https://artificialanalysis.ai/methodology/speech-to-text; [S-WS03-040] AA Data Platform Terms https://artificialanalysiscdn.com/legal/ProDataPlatformTerms.pdf; [S-WS03-041] AA Terms of Use https://artificialanalysis.ai/terms-of-use; [S-WS02-001] Open ASR Leaderboard paper https://arxiv.org/abs/2510.06961; [S-WS03-026] Coval STT benchmarks https://benchmarks.coval.ai/stt; [S-WS03-027] Pipecat stt-benchmark https://github.com/pipecat-ai/stt-benchmark; [S-WS03-022] WildASR https://arxiv.org/abs/2603.25727; [S-WS03-002] Open ASR Leaderboard Space source https://huggingface.co/spaces/hf-audio/open_asr_leaderboard/tree/main.
- **Regions, hosts and terms:** [S-WS01B-110] US Treasury sanctions release https://home.treasury.gov/news/press-releases/jy0705; [S-WS01B-165] StepFun privacy policy https://platform.stepfun.ai/docs/en/agreement/userprivacy; [S-WS01C-110] OpenAI Whisper README (licence) https://raw.githubusercontent.com/openai/whisper/main/README.md; [S-WS01B-050] Alibaba model pricing https://www.alibabacloud.com/help/en/model-studio/model-pricing; [S-WS01B-072] Tencent ASR billing https://www.tencentcloud.com/document/product/1118/43352; [S-WS01A-025] Azure Speech pricing https://azure.microsoft.com/en-us/pricing/details/speech/.
- **Benchmark and registry ids cited:** B-WS03-286 and B-WS03-511 (AA-WER Index, Whisper large-v3 on fal.ai and Replicate), in `data/model-benchmarks.csv`; S-WS02-081 and S-WS09-008 to S-WS09-011 resolve in `data/source-registry.csv`.
