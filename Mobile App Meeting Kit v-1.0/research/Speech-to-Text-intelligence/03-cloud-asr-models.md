# 03 — Global ASR Landscape, Cloud Leaderboard A and Cloud Value (G1)

> Assembled from section files by `scripts/assemble_docs.py`; each part was written by a separate synthesis agent and reviewed in the verification stages (see [12-verification-report.md](12-verification-report.md)).

**Parts:** Part A — Global ASR market landscape (deliverable 3) · Appendix — Complete model-provider comparison matrix (deliverable 8)


## Part A — Global ASR market landscape (deliverable 3)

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

### Leaderboard A — Cloud batch transcription — generated ranking (`cloud-batch`)

*Generated by `scripts/render_leaderboards.py` from `data/scoring/results.json` and `results-noaa.json` — do not edit numbers by hand.*

Weights R1: accuracy 35%, attribution 15%, speed 5%, robustness 15%, cost 10%, integration 20% · Spearman ρ(H0, R1) = 0.962

**Target:** Leaderboard A (spec §13: at least 30 cloud models) — 60 models ranked — target met.

| Rank | Model | Developer | Deployment | Score | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Decisive evidence (criterion score [tier] evidence) | Flags | Primary source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | MAI-Transcribe-2.5 (`microsoft/mai-transcribe-2.5`) | Microsoft (Microsoft AI) | cloud-api | 8.54 | 75% | Medium (0.55) | 1–2 | prov. | accuracy 7.5 [B, AA] B-WS03-009;B-WS03-011;B-WS03-010; integration 10.0 [C] S-WS01A-021;S-WS01A-022;S-WS01A-024;S-W…; attribution 8.5 [C, AA] S-WS01A-021;S-WS01A-022;S-WS01A-025;S-W… | unknown | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 2 | AssemblyAI-STT-3.7 (pre-recorded) (`assemblyai/assemblyai-stt-3-7`) | AssemblyAI | cloud-api | 8.16 | 100% | Medium (0.61) | 1–3 | 1 | accuracy 8.1 [C, AA] B-WS03-086;B-WS03-088;B-WS03-087;B-WS03…; integration 8.3 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS…; attribution 9.6 [C, AA] S-WS01A-031;S-WS01A-032;S-WS01A-033;S-W… | — | https://www.assemblyai.com/docs/getting-started/models |
| 3 | Scribe v2 (`elevenlabs/scribe_v2`) | ElevenLabs | cloud-api | 8.04 | 100% | Medium (0.61) | 2–4 | 2 | accuracy 8.0 [C, AA] B-WS03-044;B-WS03-046;B-WS03-045;B-WS03…; integration 9.1 [C] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W…; robustness 9.3 [C] B-WS03-3903;B-WS03-4003;B-WS03-4251;B-W… | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 4 | Scribe v3 (`elevenlabs/scribe_v3`) | ElevenLabs | cloud-api | 7.69 | 85% | Medium (0.61) | 4–6 | prov. | accuracy 7.7 [B, AA] B-WS03-016;B-WS03-018;B-WS03-017; integration 9.1 [C] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W…; attribution 8.2 [C, AA] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W… | — | https://huggingface.co/OpenMOSS-Team/MOSS-Transcribe-Diarize |
| 5 | MAI-Transcribe-2 (`microsoft/mai-transcribe-2`) | Microsoft (Microsoft AI) | cloud-api | 7.62 | 85% | Medium (0.61) | 4–10 | prov. | accuracy 7.1 [B, AA] B-WS03-023;B-WS03-025;B-WS03-024; integration 10.0 [C] S-WS01A-021;S-WS01A-022;S-WS01A-023;S-W…; attribution 9.1 [C, AA] S-WS01A-020;S-WS01A-021;S-WS01A-023;S-W… | unknown | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 6 | Zoom Scribe Pro v2.1 (English; product name 'Scribe API Pro High-Accuracy') (`zoom/zoom-scribe-en-pro-v2.1`) | Zoom | cloud-api | 7.48 | 100% | High (0.76) | 4–9 | prov. | accuracy 7.4 [B, AA] B-WS03-030;B-WS03-032;B-WS03-031; integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W…; robustness 10.0 [A] B-WS03-2805;B-WS03-2839;B-WS03-2873;B-W… | — | https://developers.zoom.us/docs/ai-services/scribe/speech-configuration.md |
| 7 | Gemini Transcribe 1 (`google/gemini-transcribe-1`) | Google | cloud-api | 7.30 | 85% | Medium (0.61) | 6–10 | prov. | accuracy 7.0 [B, AA] B-WS03-051;B-WS03-053;B-WS03-052; integration 10.0 [C] S-WS01A-040;S-WS01A-103;S-WS01A-104;S-W…; attribution 6.0 [C] S-WS01A-040;S-WS01A-041;S-WS01A-042;S-W… | — | https://aistudio.google.com/docs/models/gemini-transcribe-1 |
| 8 | Universal-3.5 Pro (`assemblyai/universal-3-5-pro`) | AssemblyAI | cloud-api | 7.25 | 100% | Medium (0.61) | 6–13 | 3 | accuracy 7.6 [C, AA] B-WS03-150;B-WS03-152;B-WS03-151;B-WS03…; attribution 9.0 [C, AA] S-WS01A-031;S-WS01A-032;B-WS03-1578;B-W…; integration 6.7 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS… | deprecated: Pre-recorded ids universal-3-5-pro / universal-… | https://www.assemblyai.com/docs/getting-started/models |
| 9 | Granite Speech 3.3 8B (`ibm-granite/granite-speech-3.3-8b`) | IBM (IBM Research / ibm-grani… | cloud-hosted-open-weight, local-server | 7.11 | 70% | Medium (0.56) | 4–28 | 8 | accuracy 9.5 [A] B-WS03-1708; integration 7.5 [C] S-WS01C-082;S-WS01C-124;S-WS11OPEN5B-00…; attribution 1.0 [C] S-WS11OPEN5B-002;S-WS11OPEN5B-003;S-WS1… | — | https://huggingface.co/ibm-granite/granite-speech-3.3-8b |
| 10 | NVIDIA Nemotron 3.5 Transcribe 30B-A4B (`nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b`) | NVIDIA | cloud-hosted-open-weight, local-server, local-desktop | 6.97 | 75% | Medium (0.46) | 6–22 | 4 | accuracy 6.0 [C, AA] B-WS03-199;B-WS03-201;B-WS03-200;B-WS02…; attribution 9.3 [C, AA] S-WS01C-027;S-WS01C-026;S-WS01C-077;S-W…; integration 6.7 [C] S-WS01C-027;S-WS01C-043;S-WS01C-097;S-W… | — | https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B |
| 11 | Qwen3-ASR-0.6B (`qwen/qwen3-asr-0.6b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.96 | 70% | Medium (0.42) | 7–19 | 11 | accuracy 7.6 [C] B-WS02-123;B-WS02-124; integration 8.0 [C] S-WS01C-043;S-WS01C-127;S-WS13TABT28-00…; attribution 4.0 [C] S-WS01C-029;S-WS01C-028;S-WS02-025;S-WS… | — | https://huggingface.co/Qwen/Qwen3-ASR-0.6B |
| 12 | Qwen3-ASR-1.7B (`qwen/qwen3-asr-1.7b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-desktop | 6.85 | 85% | Medium (0.57) | 8–25 | 12 | accuracy 8.5 [C] B-WS03-2125;B-WS03-2126;B-WS03-2127;B-W…; integration 8.0 [C] S-WS01C-043;S-WS01C-127;S-WS13TABT28-00…; robustness 4.2 [A] B-WS03-2815;B-WS03-2848;B-WS03-2882;B-W… | — | https://huggingface.co/Qwen/Qwen3-ASR-1.7B |
| 13 | Voxtral Mini Transcribe 2 (`mistralai/voxtral-mini-2602`) | Mistral AI (France) | cloud-api | 6.81 | 100% | Medium (0.61) | 10–21 | 9 | accuracy 6.4 [C, AA] B-WS03-227;B-WS03-229;B-WS03-228;B-WS03…; integration 7.1 [C] S-WS01B-030;S-WS01B-035;S-WS01B-041;S-W…; robustness 7.8 [C] B-WS03-3859;B-WS03-4111;B-WS03-4266;B-W… | deprecated: Deprecated 2026-10-31; retires 2027-04-30; repl… | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-26-02/llms.txt |
| 14 | Zoom Scribe API Pro High-Accuracy (zoom-scribe-en-pro) (`zoom/zoom-scribe-en-pro`) | Zoom | cloud-api | 6.80 | 85% | Medium (0.61) | 9–22 | prov. | accuracy 5.8 [B, AA] B-WS03-114;B-WS03-116;B-WS03-115; integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W…; attribution 8.7 [C, AA] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W… | — | https://developers.zoom.us/docs/ai-services/scribe.md |
| 15 | Azure Speech standard speech-to-text ('Azure Transcribe' base models) (`microsoft/azure-transcribe`) | Microsoft | cloud-api, local-server | 6.79 | 95% | Medium (0.57) | 11–19 | 16 | accuracy 5.9 [C] B-WS03-4092;B-WS03-4095;B-WS03-4096;B-W…; integration 10.0 [C] S-WS01A-022;S-WS01A-023;S-WS01A-024;S-W…; robustness 7.0 [C] B-WS03-3958;B-WS03-4093;B-WS03-4281;B-W… | — | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 16 | Speechmatics Enhanced (`speechmatics/enhanced`) | Speechmatics (UK) | cloud-api, local-server | 6.71 | 100% | Medium (0.61) | 10–26 | 10 | accuracy 6.3 [C, AA] B-WS03-271;B-WS03-273;B-WS03-272;B-WS03…; integration 9.2 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; attribution 7.9 [C, AA] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W… | — | https://docs.speechmatics.com/speech-to-text/models.md |
| 17 | Cohere Transcribe (03-2026) (`coherelabs/cohere-transcribe-03-2026`) | Cohere Labs | cloud-hosted-open-weight, local-desktop, local-server | 6.71 | 100% | Medium (0.61) | 10–29 | 14 | accuracy 7.6 [C, AA] B-WS03-379;B-WS03-381;B-WS03-380;B-WS03…; integration 10.0 [C] S-WS01C-042;S-WS01C-111;S-WS01C-112;S-W…; robustness 7.2 [C] B-WS03-3837;B-WS03-4147;B-WS03-4286;B-W… | — | https://huggingface.co/CohereLabs/cohere-transcribe-03-2026 |
| 18 | Gemini 3.5 Transcribe (+ Live variant) (`google/gemini-3.5-transcribe`) | Google | cloud-api | 6.70 | 100% | Medium (0.61) | 13–22 | 18 | accuracy 6.9 [C, AA] B-WS03-093;B-WS03-095;B-WS03-094;B-WS03…; integration 9.1 [C] S-WS01A-042;S-WS01A-045;S-WS01A-103;S-W…; attribution 6.6 [C, AA] S-WS01A-041;S-WS01A-042;S-WS01A-045;S-W… | — | https://aistudio.google.com/docs/models |
| 19 | Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 6.65 | 85% | Medium (0.61) | 8–30 | 5 | integration 10.0 [C] S-WS01C-007;S-WS01C-012;S-WS01C-013;S-W…; accuracy 4.5 [B, AA] B-WS03-467;B-WS03-469;B-WS03-468;B-WS03…; cost 9.6 [C] S-WS01C-007;S-WS01C-006;S-WS13TABT06-01… | — | https://huggingface.co/openai/whisper-large-v3-turbo |
| 20 | Parakeet TDT 0.6B v2 (English) (`nvidia/parakeet-tdt-0.6b-v2`) | NVIDIA | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.62 | 90% | Medium (0.64) | 14–25 | 6 | accuracy 6.0 [B, AA] B-WS03-497;B-WS03-499;B-WS03-498;B-WS03…; integration 8.9 [C] S-WS02-012;S-WS13TABT06-009;S-WS13TABT0…; robustness 7.0 [C] B-WS07-096;B-WS07-117 | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 21 | Rumble-2 (`reson8/rumble-2`) | Reson8 (Resonate Labs B.V., A… | cloud-api, local-server | 6.53 | 100% | High (0.76) | 17–24 | prov. | accuracy 5.6 [B, AA] B-WS03-107;B-WS03-109;B-WS03-108; integration 9.1 [C] S-WS11CLOUD4-013;S-WS11CLOUD4-015;S-WS1…; robustness 6.3 [A] B-WS03-2812;B-WS03-2845;B-WS03-2875;B-W… | — | https://reson8.dev/ |
| 22 | Amazon Transcribe (standard; batch, streaming, sync; Call Analytics variant) (`amazon/transcribe`) | Amazon Web Services | cloud-api | 6.50 | 100% | Medium (0.61) | 16–26 | 13 | accuracy 6.4 [C, AA] B-WS03-310;B-WS03-312;B-WS03-311;B-WS03…; integration 8.3 [C] S-WS01A-051;S-WS01A-053;S-WS01A-054;S-W…; attribution 7.0 [C] S-WS01A-051;S-WS01A-052;S-WS01A-053;S-W… | — | https://docs.aws.amazon.com/transcribe/latest/dg/what-is.html |
| 23 | Gladia Solaria-3 (`gladia/solaria-3`) | Gladia (France) | cloud-api | 6.42 | 85% | Medium (0.61) | 15–30 | prov. | integration 9.1 [C] S-WS01B-016;S-WS01B-017;S-WS01B-018;S-W…; accuracy 4.8 [B, AA] B-WS03-164;B-WS03-166;B-WS03-165; attribution 7.5 [C, AA] S-WS01B-016;S-WS01B-017;S-WS01B-018;S-W… | — | https://docs.gladia.io/chapters/introduction/models.md |
| 24 | Azure LLM Speech (`microsoft/azure-llm-speech`) | Microsoft | cloud-api | 6.36 | 85% | Medium (0.61) | 20–31 | prov. | accuracy 5.7 [B, AA] B-WS03-100;B-WS03-102;B-WS03-101; integration 9.1 [C] S-WS01A-022;S-WS01A-024;S-WS01A-025;S-W…; attribution 6.0 [C] S-WS01A-022;S-WS01A-024;S-WS01A-029;S-W… | — | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits |
| 25 | Chirp 2 (Cloud Speech-to-Text V2) (`google/chirp_2`) | Google | cloud-api | 6.28 | 95% | High (0.77) | 13–39 | 20 | accuracy 8.5 [A] B-WS03-1722; integration 10.0 [C] S-WS01A-048;S-WS01A-101;S-WS01A-102;S-W…; attribution 4.0 [C] S-WS01A-046;S-WS01A-048;S-WS01A-101;S-W… | — | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 26 | Soniox stt-async-v5 (v5 async generation; deprecated) (`soniox/stt-async-v5`) | Soniox | cloud-api | 6.28 | 100% | Medium (0.61) | 20–32 | 19 | accuracy 5.9 [C, AA] B-WS03-234;B-WS03-236;B-WS03-235;B-WS03…; integration 6.7 [C] S-WS01A-061;S-WS09-316;S-WS09-330;S-WS0…; attribution 6.4 [C, AA] S-WS05-049;S-WS05-028;S-WS05-020;S-WS05… | deprecated: Soniox models page (2026-12-13): stt-async-v5 a… | https://docs.soniox.com/stt/concepts/speaker-diarization |
| 27 | Universal-3 Pro (pre-recorded) (`assemblyai/universal-3-pro`) | AssemblyAI | cloud-api | 6.25 | 85% | Medium (0.61) | 23–33 | 7 | accuracy 6.6 [B, AA] B-WS03-157;B-WS03-159;B-WS03-158;B-WS03…; integration 6.7 [C] S-WS01A-039;S-WS03-045;S-WS11CLOUD5A-00…; attribution 6.0 [C] S-WS11CLOUD5A-001;S-WS11CLOUD5A-002;S-W… | deprecated: Deprecated 2026-11-17; retirement date 'To be a… | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 28 | Phi-4-multimodal-instruct (`microsoft/phi-4-multimodal-instruct`) | Microsoft | cloud-hosted-open-weight, local-server, local-desktop | 6.19 | 80% | Medium (0.57) | 15–39 | 21 | accuracy 8.1 [B] B-WS03-2348;B-WS03-2349;B-WS03-2350;B-W…; integration 7.5 [C] S-WS01C-060;S-WS01C-129;S-WS13TABT25-02…; cost 4.5 [C] S-WS13TABT25-027;S-WS13TABT25-028;S-WS1… | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 29 | Universal-2 (`assemblyai/universal-2`) | AssemblyAI | cloud-api | 6.13 | 85% | Medium (0.61) | 17–39 | prov. | integration 8.3 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS…; accuracy 3.9 [B, AA] B-WS03-241;B-WS03-243;B-WS03-242; attribution 8.9 [C, AA] S-WS01A-031;S-WS01A-032;B-WS03-1581;B-W… | — | https://www.assemblyai.com/docs/getting-started/models |
| 30 | Gladia Solaria-1 (`gladia/solaria-1`) | Gladia (France) | cloud-api | 6.02 | 100% | Medium (0.61) | 26–39 | 22 | accuracy 5.6 [C, AA] B-WS03-295;B-WS03-297;B-WS03-296;B-WS03…; integration 9.1 [C] S-WS01B-016;S-WS01B-017;S-WS01B-018;S-W…; attribution 7.2 [C] S-WS01B-016;S-WS01B-017;S-WS01B-018;S-W… | — | https://docs.gladia.io/chapters/introduction/models.md |
| 31 | Pulse Pro (`smallest/pulse-pro`) | Smallest AI (Smallest, Inc.) | cloud-api | 6.01 | 75% | Medium (0.55) | 23–38 | prov. | integration 9.2 [C] S-WS01B-099;S-WS01B-101;S-WS01B-102;S-W…; accuracy 4.6 [B, AA] B-WS03-192;B-WS03-194;B-WS03-193; attribution 4.0 [C] S-WS01B-099;S-WS01B-101;S-WS01B-102;S-W… | — | https://docs.smallest.ai/model-cards/speech-to-text/pulse-pro |
| 32 | Resonant-1 (`reson8/resonant-1`) | Reson8 (Resonate Labs B.V., A… | cloud-api | 5.98 | 90% | High (0.70) | 27–37 | prov. | accuracy 4.8 [B, AA] B-WS03-185;B-WS03-187;B-WS03-186; integration 8.2 [C] S-WS11CLOUD4-013;S-WS11CLOUD4-015;S-WS1…; attribution 6.0 [C] S-WS11CLOUD4-012;S-WS11CLOUD4-013;S-WS1… | deprecated: Models page: 'Resonant-1 is deprecated. It keep… | https://reson8.dev/ |
| 33 | Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | NVIDIA | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 5.96 | 75% | Medium (0.45) | 25–39 | 24 | accuracy 6.5 [C] B-WS03-4074;B-WS03-4077;B-WS03-4078;B-W…; robustness 6.4 [C] B-WS03-3936;B-WS03-4075;B-WS03-4301;B-W…; cost 6.5 [C] S-WS13TABT08-001;S-WS13TABT08-002;S-WS1… | — | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |
| 34 | Whisper large-v2 (OpenAI API whisper-1) (`openai/whisper-large-v2`) | OpenAI | cloud-api, cloud-hosted-open-weight, local-desktop, local-server | 5.93 | 100% | High (0.65) | 24–41 | 17 | integration 9.2 [C] S-WS01A-001;S-WS01A-004;S-WS01A-009;S-W…; robustness 10.0 [B] B-WS06-010;B-WS06-011;B-WS06-014; accuracy 4.1 [C, AA] B-WS03-279;B-WS03-320;B-WS03-280;B-WS01… | — | https://huggingface.co/api/models/openai/whisper-large-v2 |
| 35 | Voxtral Small Transcribe 3 (`mistralai/voxtral-small-transcribe-3-0`) | Mistral AI (France) | cloud-api | 5.80 | 85% | Medium (0.61) | 20–51 | prov. | accuracy 7.1 [B, AA] B-WS03-037;B-WS03-039;B-WS03-038; attribution 8.4 [C, AA] S-WS01B-026;S-WS01B-034;S-WS01B-036;S-W…; integration 2.2 [C] S-WS01B-028;S-WS01B-034;S-WS01B-036;S-W… | preview | https://docs.mistral.ai/llms/models/voxtral-small-transcribe-3-0/llms.txt |
| 36 | Whisper large-v3 (`openai/whisper-large-v3`) | OpenAI | cloud-hosted-open-weight, local-desktop, local-server | 5.75 | 70% | Medium (0.43) | 30–42 | prov. | accuracy 5.7 [C, AA] B-WS03-287;B-WS03-358;B-WS03-490;B-WS03…; robustness 6.4 [C] B-WS07-102;B-WS07-114; attribution 4.0 [C] S-WS01C-019;S-WS01C-026;S-WS01C-077;S-W… | — | https://huggingface.co/openai/whisper-large-v3 |
| 37 | Parakeet CTC 0.6B (English) (`nvidia/parakeet-ctc-0.6b`) | NVIDIA (NeMo team, jointly wi… | local-desktop, local-server, cloud-hosted-open-weight | 5.74 | 70% | Medium (0.56) | 25–46 | 25 | integration 10.0 [C] S-WS11OPEN2-001;S-WS11OPEN2-046;S-WS13T…; accuracy 5.3 [A] B-WS03-1852; attribution 1.0 [C] S-WS11OPEN2-001;S-WS11OPEN2-002;S-WS11O… | — | https://huggingface.co/nvidia/parakeet-ctc-0.6b |
| 38 | Parakeet RNNT 1.1B (`nvidia/parakeet-rnnt-1.1b`) | NVIDIA + Suno.ai | cloud-hosted-open-weight | 5.70 | 85% | Medium (0.58) | 28–46 | 26 | accuracy 7.2 [B] B-WS03-2506;B-WS03-2507;B-WS03-2508;B-W…; integration 6.7 [D] S-WS01C-082;S-WS01C-124;S-WS13TABT41-01…; robustness 5.6 [B] B-WS06-002;B-WS06-003 | unknown | https://huggingface.co/api/models/nvidia/parakeet-rnnt-1.1b |
| 39 | Pulse STT (`smallest/pulse`) | Smallest AI (Smallest, Inc.;… | cloud-api | 5.67 | 100% | High (0.76) | 31–45 | prov. | integration 9.2 [C] S-WS01B-099;S-WS01B-100;S-WS01B-102;S-W…; accuracy 4.4 [B, AA] B-WS03-178;B-WS03-180;B-WS03-179; attribution 7.1 [C, AA] S-WS01B-099;S-WS01B-100;S-WS01B-102;S-W… | — | https://docs.smallest.ai/model-cards/speech-to-text/pulse |
| 40 | Gemini 3.1 Flash-Lite (`google/gemini-3.1-flash-lite`) | Google (Google DeepMind) | cloud-api | 5.66 | 85% | Medium (0.61) | 31–43 | prov. | integration 9.2 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0…; accuracy 4.5 [B, AA] B-WS03-206;B-WS03-208;B-WS03-207; cost 7.2 [C] S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-W… | — | https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-3-Pro-Model-Card.pdf |
| 41 | Speechmatics Melia 1 (`speechmatics/melia-1`) | Speechmatics (UK) | cloud-api | 5.52 | 85% | Medium (0.61) | 32–49 | prov. | integration 9.1 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; accuracy 3.0 [B, AA] B-WS03-423;B-WS03-425;B-WS03-424; attribution 6.9 [C, AA] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W… | unknown | https://docs.speechmatics.com/speech-to-text/models.md |
| 42 | Voxtral Mini Transcribe 3 (`mistralai/voxtral-mini-transcribe-3-0`) | Mistral AI (France) | cloud-api | 5.49 | 85% | Medium (0.61) | 29–55 | prov. | accuracy 6.6 [B, AA] B-WS03-058;B-WS03-060;B-WS03-059; attribution 7.6 [C, AA] S-WS01B-026;S-WS01B-034;S-WS01B-036;S-W…; integration 2.2 [C] S-WS01B-027;S-WS01B-034;S-WS01B-036;S-W… | preview | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-3-0/llms.txt |
| 43 | GPT-4o Transcribe (`openai/gpt-4o-transcribe`) | OpenAI | cloud-api | 5.45 | 100% | Medium (0.61) | 36–47 | 27 | accuracy 6.1 [C, AA] B-WS03-263;B-WS03-265;B-WS03-264;B-WS03…; integration 8.3 [C] S-WS01A-001;S-WS01A-004;S-WS01A-005;S-W…; robustness 6.0 [C] B-WS03-3870;B-WS03-4183;B-WS03-4296;B-W… | deprecated: OpenAI notice 2026-08-26; shutdown 2027-02-26;… | https://developers.openai.com/api/docs/deprecations |
| 44 | Gemini 3.1 Pro Preview (`google/gemini-3.1-pro-preview`) | Google (Google DeepMind) | cloud-api | 5.21 | 85% | Medium (0.61) | 40–53 | prov. | accuracy 6.3 [B, AA] B-WS03-129;B-WS03-131;B-WS03-130; integration 7.3 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0…; attribution 2.0 [C] S-WS11CLOUD2A-001;S-WS11CLOUD2A-002;S-W… | preview | https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-3-Pro-Model-Card.pdf |
| 45 | Gemini 3 Flash Preview (`google/gemini-3-flash-preview`) | Google (Google DeepMind) | cloud-api | 5.16 | 85% | Medium (0.61) | 43–50 | prov. | accuracy 5.2 [B, AA] B-WS03-143;B-WS03-145;B-WS03-144; integration 7.3 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0…; cost 5.1 [C] S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-W… | preview | https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-3-Pro-Model-Card.pdf |
| 46 | Voxtral Small (24B, 25.07) (`mistralai/voxtral-small-24b-2507`) | Mistral AI (France) | cloud-api, local-server | 5.09 | 85% | Medium (0.52) | 43–53 | 29 | accuracy 5.6 [C, AA] B-WS03-213;B-WS03-123;B-WS03-122;B-WS03…; integration 7.5 [C] S-WS01B-032;S-WS01B-036;S-WS01B-037;S-W…; cost 3.7 [C] S-WS01B-042;S-WS01B-032;S-WS13TABT30-00… | — | https://docs.mistral.ai/llms/models/voxtral-small-25-07/llms.txt |
| 47 | GPT-4o mini Transcribe (`openai/gpt-4o-mini-transcribe`) | OpenAI | cloud-api | 5.08 | 85% | Medium (0.52) | 42–53 | 15 | integration 9.2 [C] S-WS01A-001;S-WS01A-004;S-WS01A-005;S-W…; accuracy 4.3 [C, AA] B-WS03-348;B-WS03-350;B-WS03-349;B-WS01…; cost 4.5 [C] S-WS01A-006;S-WS13TABT03-014 | deprecated: gpt-4o-mini-transcribe-2025-03-20: notice 2026-… | https://developers.openai.com/api/docs/deprecations |
| 48 | GPT-Transcribe (`openai/gpt-transcribe`) | OpenAI | cloud-api | 5.08 | 85% | Medium (0.61) | 42–54 | prov. | integration 9.2 [C] S-WS01A-001;S-WS01A-002;S-WS01A-004;S-W…; accuracy 4.7 [B, AA] B-WS03-171;B-WS03-173;B-WS03-172; speed 7.0 [B, AA] B-WS03-174 | — | https://developers.openai.com/api/docs/guides/speech-to-text |
| 49 | Speechmatics Standard (`speechmatics/standard`) | Speechmatics (UK) | cloud-api, local-server | 5.07 | 85% | Medium (0.61) | 39–54 | prov. | integration 9.2 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; accuracy 2.9 [B, AA] B-WS03-437;B-WS03-439;B-WS03-438; attribution 6.0 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W… | — | https://docs.speechmatics.com/speech-to-text/models.md |
| 50 | Modulate Velma-2 STT Batch English VFast (English Fast Transcription, batch) (`modulate/velma-2-stt-batch-english-vfast`) | Modulate | cloud-api | 5.01 | 75% | Medium (0.55) | 42–54 | prov. | accuracy 3.7 [B, AA] B-WS03-326;B-WS03-328;B-WS03-327; integration 6.2 [C] S-WS11CLOUD6-013;S-WS11CLOUD6-014;S-WS1…; attribution 6.0 [C] S-WS11CLOUD6-013;S-WS11CLOUD6-014;S-WS1… | deprecated: Deprecated: keeps working unchanged until 2027-… | https://docs.modulate.ai/get-started/stt |
| 51 | Rev Reverb ASR (Rev.ai 'machine' transcriber) (`rev/reverb`) | Rev | cloud-api | 5.01 | 85% | Medium (0.61) | 39–56 | prov. | integration 8.3 [C] S-WS01A-070;S-WS01A-073;S-WS09-318;S-WS…; attribution 7.3 [C, AA] S-WS01A-070;S-WS01A-071;S-WS01A-072;S-W…; accuracy 2.5 [B, AA] B-WS03-482;B-WS03-484;B-WS03-483 | — | https://docs.rev.ai/api/asynchronous/ |
| 52 | Chirp 3: Transcription (Cloud Speech-to-Text V2) (`google/chirp_3`) | Google | cloud-api | 4.93 | 100% | High (0.74) | 43–55 | prov. | integration 9.1 [C] S-WS01A-048;S-WS01A-102;S-WS05-047;S-WS…; accuracy 3.9 [B, AA] B-WS03-341;B-WS03-343;B-WS03-342; attribution 6.0 [C] S-WS01A-046;S-WS01A-047;S-WS01A-048;S-W… | — | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 53 | Gemini 2.5 Flash-Lite (`google/gemini-2.5-flash-lite`) | Google (Google DeepMind) | cloud-api | 4.85 | 85% | Medium (0.61) | 42–56 | prov. | integration 7.3 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0…; accuracy 3.1 [B, AA] B-WS03-452;B-WS03-454;B-WS03-453; cost 9.0 [C] S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-W… | — | https://aistudio.google.com/docs/deprecations.md |
| 54 | Canary-Qwen-2.5B (`nvidia/canary-qwen-2.5b`) | NVIDIA | cloud-hosted-open-weight, local-server, local-desktop | 4.84 | 75% | Medium (0.55) | 47–56 | 23 | accuracy 5.1 [B, AA] B-WS03-333;B-WS03-335;B-WS03-334;B-WS03…; integration 7.5 [C] S-WS01C-082;S-WS01C-124;S-WS02-017;S-WS…; speed 3.8 [B, AA] B-WS03-336 | — | https://huggingface.co/api/models/nvidia/canary-qwen-2.5b?expand[]=cardData&expand[]=inferenceProviderMapping |
| 55 | StepAudio 2.5 ASR (`stepfun/stepaudio-2.5-asr`) | StepFun (Shanghai, China) | cloud-api | 4.66 | 85% | Medium (0.61) | 45–58 | prov. | accuracy 3.2 [B, AA] B-WS03-394;B-WS03-396;B-WS03-395; integration 5.0 [C] S-WS01B-112;S-WS01B-113;S-WS01B-114;S-W…; cost 8.2 [C] S-WS01B-114;S-WS01B-112;S-WS01B-115 | unknown | https://platform.stepfun.ai/docs/en/guides/models/audio |
| 56 | Chirp (Cloud Speech-to-Text V2, first generation) (`google/chirp`) | Google | cloud-api | 4.46 | 85% | Medium (0.61) | 51–58 | 28 | integration 9.0 [C] S-WS01A-102;S-WS11CLOUD2B-009;S-WS11CLO…; accuracy 3.2 [B, AA] B-WS03-527;B-WS03-529;B-WS03-1851; attribution 4.0 [C] S-WS11CLOUD2B-009;S-WS11CLOUD2B-010;S-W… | — | https://cloud.google.com/speech-to-text/docs/transcription-model |
| 57 | StepAudio 3 ASR Max (`stepfun/stepaudio-3-asr-max`) | StepFun (Shanghai, China) | cloud-api | 4.37 | 85% | Medium (0.61) | 50–59 | prov. | accuracy 5.9 [B, AA] B-WS03-079;B-WS03-081;B-WS03-080; integration 5.0 [C] S-WS01B-111;S-WS01B-112;S-WS01B-113;S-W…; speed 7.6 [B, AA] B-WS03-082 | unknown | https://platform.stepfun.ai/docs/en/guides/models/stepaudio-3-asr |
| 58 | Qwen3.5-Omni-Flash (`alibaba/qwen3.5-omni-flash`) | Alibaba Cloud (Qwen) - China | cloud-api | 4.11 | 75% | Medium (0.55) | 55–60 | prov. | integration 9.2 [C] S-WS01B-050;S-WS01B-158;S-WS01B-163;S-W…; accuracy 2.0 [B, AA] B-WS03-520;B-WS03-522;B-WS03-521; speed 7.7 [B, AA] B-WS03-523 | — | https://www.alibabacloud.com/help/en/model-studio/model-depreciation |
| 59 | Gradium Speech-to-Text (model_name "default") (`gradium/default`) | Gradium (Paris, France; Kyuta… | cloud-api | 3.91 | 100% | High (0.76) | 57–60 | prov. | integration 9.2 [C] S-WS01B-087;S-WS01B-088;S-WS01B-089;S-W…; accuracy 2.2 [B, AA] B-WS03-505;B-WS03-507;B-WS03-506; attribution 4.0 [C] S-WS01B-087;S-WS01B-088;S-WS01B-089;S-W… | — | https://docs.gradium.ai/guides/speech-to-text-overview |
| 60 | Voxtral Mini 1.0 (3B) - 2507 (`mistralai/voxtral-mini-3b-2507`) | Mistral AI | cloud-hosted-open-weight, local-server, local-desktop | 3.90 | 70% | Medium (0.52) | 57–60 | prov. | accuracy 3.9 [B, AA] B-WS03-249;B-WS03-251;B-WS03-250; robustness 5.9 [C] B-WS07-112; speed 6.9 [B, AA] B-WS03-252 | — | https://huggingface.co/api/models/nvidia/canary-qwen-2.5b?expand[]=cardData&expand[]=inferenceProviderMapping |

**Provisional — not ranked** (74): shown for completeness; coverage < 70%, identity leaderboard-only, or a required criterion without evidence.

| Model | Score | Coverage | Reason |
|---|---|---|---|
| Zoom Scribe v1 (HF Open ASR Leaderboard label for the Zoom Scribe API's default English model, March 2026) (`zoom/scribe_v1`) | 9.48 | 55% | verification_status leaderboard-only (identity not confirmed on an official page) |
| Vulavula Transcribe (`lelapa/vulavula-transcribe`) | 8.89 | 20% | no evidence for required criterion accuracy |
| Qwen-Audio 3.1 ASR Flash (sync / filetrans / streaming / message) (`alibaba/qwen-audio-3.1-asr-flash`) | 8.29 | 35% | no evidence for required criterion accuracy |
| Whisper large (v1) (`openai/whisper-large`) | 8.20 | 50% | no evidence for required criterion accuracy |
| MOSS-Transcribe-Diarize 0.9B (`openmoss-team/moss-transcribe-diarize`) | 7.86 | 35% | no evidence for required criterion accuracy |
| Whisper medium (`openai/whisper-medium`) | 7.80 | 50% | no evidence for required criterion accuracy |
| Munsit (Arabic STT) (`cntxt/munsit`) | 7.77 | 35% | no evidence for required criterion accuracy |
| Munsit EN-AR (Arabic-English code-switching STT) (`cntxt/munsit-en-ar`) | 7.77 | 35% | no evidence for required criterion accuracy |
| Muse Voice Transcribe 1.0 (`meta/muse-voice-transcribe-1.0`) | 7.66 | 45% | no evidence for required criterion accuracy |
| Soniox STT async v6 (`soniox/stt-async-v6`) | 7.58 | 45% | no evidence for required criterion accuracy |
| Intron Sahara v2 (`intron/sahara-v2`) | 7.57 | 35% | no evidence for required criterion accuracy |
| Paraformer v2 (file and realtime) (`alibaba/paraformer-v2`) | 7.56 | 45% | no evidence for required criterion accuracy |
| Whisper (Cloudflare @cf/openai/whisper; undisclosed checkpoint - route alias, not a distinct model) (`openai/whisper`) | 7.56 | 45% | no evidence for required criterion accuracy |
| Fun-ASR (file, flash and realtime API) (`alibaba/fun-asr`) | 7.49 | 45% | no evidence for required criterion accuracy |
| NVIDIA Parakeet CTC 1.1B ASR NIM (en-US, Riva ASR set 6.0) (`nvidia/parakeet-ctc-1.1b-asr`) | 7.43 | 35% | no evidence for required criterion accuracy |
| Whisper base.en (`openai/whisper-base.en`) | 7.43 | 35% | no evidence for required criterion accuracy |
| Whisper medium.en (`openai/whisper-medium.en`) | 7.43 | 35% | no evidence for required criterion accuracy |
| Whisper small.en (`openai/whisper-small.en`) | 7.43 | 35% | no evidence for required criterion accuracy |
| Whisper tiny (`openai/whisper-tiny`) | 7.43 | 35% | no evidence for required criterion accuracy |
| Qwen-Audio 3.0 ASR Flash (sync / filetrans / streaming) (`alibaba/qwen-audio-3.0-asr-flash`) | 7.28 | 45% | no evidence for required criterion accuracy |
| Doubao speech recognition (generation and API not stated; MOSS benchmark label 'Doubao') (`bytedance/doubao`) | 7.14 | 35% | verification_status leaderboard-only (identity not confirmed on an official page) |
| Zoom Scribe English (zoom-scribe-en) (`zoom/zoom-scribe-en`) | 7.04 | 60% | no evidence for required criterion accuracy |
| Gnani Prisma v2.5 (`gnani/prisma-v2.5`) | 7.00 | 45% | no evidence for required criterion accuracy |
| Gnani Prisma v3.0 (`gnani/prisma-v3.0`) | 7.00 | 45% | no evidence for required criterion accuracy |
| Moondream Parakeet Ultra (`moondream/parakeet-ultra`) | 6.90 | 50% | coverage 50% < 70% |
| Cohere Transcribe 2 (`coherelabs/cohere-transcribe-2.0`) | 6.86 | 35% | no evidence for required criterion accuracy |
| Cohere Transcribe 2 Nano (`coherelabs/cohere-transcribe-2.0-nano`) | 6.86 | 35% | no evidence for required criterion accuracy |
| Seed ASR 2.0 / Doubao ASR 2.0 (streaming and file) (`bytedance/seed-asr-2.0`) | 6.83 | 45% | no evidence for required criterion accuracy |
| Speechmatics Oak 1 (medical multilingual) (`speechmatics/oak-1`) | 6.72 | 45% | no evidence for required criterion accuracy |
| Lokutor Conv 2.0 (`lokutor/conv-2.0`) | 6.69 | 45% | no evidence for required criterion accuracy |
| Intron Sahara v2.5 (`intron/sahara-v2.5`) | 6.67 | 20% | no evidence for required criterion accuracy |
| Distil-Whisper distil-large-v2 (`distil-whisper/distil-large-v2`) | 6.57 | 35% | no evidence for required criterion accuracy |
| Zoom Scribe Multilingual (zoom-scribe-multilingual) (`zoom/zoom-scribe-multilingual`) | 6.54 | 45% | no evidence for required criterion accuracy |
| Rev AI 'fusion' transcriber (Whisper Fusion) (`rev/fusion`) | 6.54 | 55% | coverage 55% < 70% |
| Doubao ASR 1.0 (Volcengine big-model ASR 1.0; 'Doubao-ASR' in Qwen3-ASR report) (`bytedance/doubao-asr`) | 6.48 | 45% | no evidence for required criterion accuracy |
| Cloud Speech-to-Text latest_long (V2 table name: long) (`google/latest-long`) | 6.41 | 45% | no evidence for required criterion accuracy |
| GPT-4o Transcribe Diarize (`openai/gpt-4o-transcribe-diarize`) | 6.17 | 45% | no evidence for required criterion accuracy |
| Trelis Streaming Transcription 1 (`trelis/streaming-transcription-1`) | 6.17 | 45% | no evidence for required criterion accuracy |
| Distil-Whisper distil-large-v3 (`distil-whisper/distil-large-v3`) | 6.14 | 35% | no evidence for required criterion accuracy |
| Parakeet RNNT 0.6B (English) (`nvidia/parakeet-rnnt-0.6b`) | 6.14 | 35% | no evidence for required criterion accuracy |
| … 34 more provisional models in `data/scoring/results.md` | | | |

**Evidence coverage by criterion (ranked models with a score):** accuracy 60/60, attribution 60/60, speed 51/60, robustness 26/60, cost 45/60, integration 57/60.

**Sensitivity.** Rank moves of ≥3 places under the H0 or stress weight sets: `microsoft/mai-transcribe-2.5` 1→unranked (cost-heavy); `microsoft/mai-transcribe-2` 5→9 (cost-heavy); `ibm-granite/granite-speech-3.3-8b` 9→unranked (H0); `ibm-granite/granite-speech-3.3-8b` 9→6 (accuracy-heavy); `ibm-granite/granite-speech-3.3-8b` 9→unranked (cost-heavy); `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` 10→13 (accuracy-heavy); `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` 10→unranked (cost-heavy); `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` 10→19 (privacy-heavy); `qwen/qwen3-asr-0.6b` 11→unranked (H0); `qwen/qwen3-asr-0.6b` 11→unranked (cost-heavy); `qwen/qwen3-asr-1.7b` 12→6 (cost-heavy); `qwen/qwen3-asr-1.7b` 12→16 (privacy-heavy); `mistralai/voxtral-mini-2602` 13→10 (H0); `mistralai/voxtral-mini-2602` 13→21 (privacy-heavy); `zoom/zoom-scribe-en-pro` 14→11 (H0); `zoom/zoom-scribe-en-pro` 14→18 (accuracy-heavy); `zoom/zoom-scribe-en-pro` 14→17 (cost-heavy); `microsoft/azure-transcribe` 15→12 (cost-heavy); `microsoft/azure-transcribe` 15→8 (privacy-heavy); `speechmatics/enhanced` 16→24 (cost-heavy); `coherelabs/cohere-transcribe-03-2026` 17→24 (H0); `coherelabs/cohere-transcribe-03-2026` 17→12 (accuracy-heavy); `coherelabs/cohere-transcribe-03-2026` 17→13 (cost-heavy); `coherelabs/cohere-transcribe-03-2026` 17→13 (privacy-heavy); `google/gemini-3.5-transcribe` 18→13 (H0) … (+105 more). Wide Dirichlet rank ranges (p95−p5 ≥ 5): `microsoft/mai-transcribe-2` (4–10), `zoom/zoom-scribe-en-pro-v2.1` (4–9), `assemblyai/universal-3-5-pro` (6–13), `ibm-granite/granite-speech-3.3-8b` (4–28), `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` (6–22), `qwen/qwen3-asr-0.6b` (7–19), `qwen/qwen3-asr-1.7b` (8–25), `mistralai/voxtral-mini-2602` (10–21), `zoom/zoom-scribe-en-pro` (9–22), `microsoft/azure-transcribe` (11–19), `speechmatics/enhanced` (10–26), `coherelabs/cohere-transcribe-03-2026` (10–29), `google/gemini-3.5-transcribe` (13–22), `openai/whisper-large-v3-turbo` (8–30), `nvidia/parakeet-tdt-0.6b-v2` (14–25), `reson8/rumble-2` (17–24), `amazon/transcribe` (16–26), `gladia/solaria-3` (15–30), `microsoft/azure-llm-speech` (20–31), `google/chirp_2` (13–39).
**No-AA variant** (Artificial Analysis rows removed; required by AA's data terms): rank changes of ≥3 places or loss of rank: `microsoft/mai-transcribe-2.5` 1→provisional; `elevenlabs/scribe_v3` 4→provisional; `microsoft/mai-transcribe-2` 5→provisional; `zoom/zoom-scribe-en-pro-v2.1` 6→provisional; `google/gemini-transcribe-1` 7→provisional; `assemblyai/universal-3-5-pro` 8→3; `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` 10→4; `mistralai/voxtral-mini-2602` 13→9; `zoom/zoom-scribe-en-pro` 14→provisional; `speechmatics/enhanced` 16→10; `coherelabs/cohere-transcribe-03-2026` 17→14; `openai/whisper-large-v3-turbo` 19→5; `nvidia/parakeet-tdt-0.6b-v2` 20→6; `reson8/rumble-2` 21→provisional; `amazon/transcribe` 22→13; `gladia/solaria-3` 23→provisional; `microsoft/azure-llm-speech` 24→provisional; `google/chirp_2` 25→20; `soniox/stt-async-v5` 26→19; `assemblyai/universal-3-pro` 27→7; `microsoft/phi-4-multimodal-instruct` 28→21; `assemblyai/universal-2` 29→provisional; `gladia/solaria-1` 30→22; `smallest/pulse-pro` 31→provisional; `reson8/resonant-1` 32→provisional; `nvidia/parakeet-tdt-0.6b-v3` 33→24; `openai/whisper-large-v2` 34→17; `mistralai/voxtral-small-transcribe-3-0` 35→provisional; `openai/whisper-large-v3` 36→provisional; `nvidia/parakeet-ctc-0.6b` 37→25 … (+23 more).

> Evidence marked AA: Artificial Analysis (artificialanalysis.ai). Internal decision material under AA's data terms — not for redistribution as a table and not for use in product presets without AA's written consent (see `data/scoring/wiring-decisions.md`).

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

### Leaderboard G1 — Best value cloud — generated ranking (`value-cloud`)

*Generated by `scripts/render_leaderboards.py` from `data/scoring/results.json` and `results-noaa.json` — do not edit numbers by hand.*

Weights R1: cost 50%, accuracy 35%, integration 15%

| Rank | Model | Developer | Deployment | Score | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Decisive evidence (criterion score [tier] evidence) | Flags | Primary source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 7.91 | 100% | High (0.69) | 1–1 | 1 | cost 9.6 [C] S-WS01C-007;S-WS01C-006;S-WS13TABT06-01…; accuracy 4.5 [B, AA] B-WS03-467;B-WS03-469;B-WS03-468;B-WS03…; integration 10.0 [C] S-WS01C-007;S-WS01C-012;S-WS01C-013;S-W… | — | https://huggingface.co/openai/whisper-large-v3-turbo |
| 2 | Fun-ASR-Realtime (snapshot 2026-02-28) (`alibaba/fun-asr-realtime-2026-02-28`) | Alibaba Cloud (Tongyi Lab / T… | cloud-api | 6.74 | 100% | High (0.69) | 2–6 | prov. | accuracy 8.9 [B, AA] B-WS03-002;B-WS03-004;B-WS03-003; cost 4.7 [C] S-WS01B-050;S-WS13TABT01-011; integration 8.3 [C] S-WS01B-050;S-WS01B-052;S-WS01B-158;S-W… | — | https://www.alibabacloud.com/help/en/model-studio/real-time-speech-recognition-user-guide |
| 3 | Gemini 2.5 Flash-Lite (`google/gemini-2.5-flash-lite`) | Google (Google DeepMind) | cloud-api | 6.65 | 100% | High (0.69) | 2–12 | prov. | cost 9.0 [C] S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-W…; integration 7.3 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0…; accuracy 3.1 [B, AA] B-WS03-452;B-WS03-454;B-WS03-453 | — | https://aistudio.google.com/docs/deprecations.md |
| 4 | Gemini 3.1 Flash-Lite (`google/gemini-3.1-flash-lite`) | Google (Google DeepMind) | cloud-api | 6.51 | 100% | High (0.69) | 3–10 | prov. | cost 7.2 [C] S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-W…; accuracy 4.5 [B, AA] B-WS03-206;B-WS03-208;B-WS03-207; integration 9.2 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0… | — | https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-3-Pro-Model-Card.pdf |
| 5 | Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | NVIDIA | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 6.51 | 85% | Medium (0.51) | 3–8 | 3 | cost 6.5 [C] S-WS13TABT08-001;S-WS13TABT08-002;S-WS1…; accuracy 6.5 [C] B-WS03-4074;B-WS03-4077;B-WS03-4078;B-W… | — | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |
| 6 | Scribe v2 (`elevenlabs/scribe_v2`) | ElevenLabs | cloud-api | 6.30 | 100% | Medium (0.60) | 3–9 | 5 | accuracy 8.0 [C, AA] B-WS03-044;B-WS03-046;B-WS03-045;B-WS03…; cost 4.2 [C] S-WS01A-058;S-WS11CLOUD3A-048;S-WS05-08…; integration 9.1 [C] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W… | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 7 | Phi-4-multimodal-instruct (`microsoft/phi-4-multimodal-instruct`) | Microsoft | cloud-hosted-open-weight, local-server, local-desktop | 6.22 | 100% | High (0.69) | 4–11 | 7 | accuracy 8.1 [B] B-WS03-2348;B-WS03-2349;B-WS03-2350;B-W…; cost 4.5 [C] S-WS13TABT25-027;S-WS13TABT25-028;S-WS1…; integration 7.5 [C] S-WS01C-060;S-WS01C-129;S-WS13TABT25-02… | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 8 | Soniox stt-async-v5 (v5 async generation; deprecated) (`soniox/stt-async-v5`) | Soniox | cloud-api | 6.19 | 100% | Medium (0.60) | 6–12 | 4 | cost 6.2 [C] S-WS01A-062;S-WS01A-061;S-WS05-049;S-WS…; accuracy 5.9 [C, AA] B-WS03-234;B-WS03-236;B-WS03-235;B-WS03…; integration 6.7 [C] S-WS01A-061;S-WS09-316;S-WS09-330;S-WS0… | deprecated: Soniox models page (2026-12-13): stt-async-v5 a… | https://docs.soniox.com/stt/concepts/speaker-diarization |
| 9 | Scribe v3 (`elevenlabs/scribe_v3`) | ElevenLabs | cloud-api | 6.17 | 100% | High (0.69) | 5–11 | prov. | accuracy 7.7 [B, AA] B-WS03-016;B-WS03-018;B-WS03-017; cost 4.2 [C] S-WS01A-058;S-WS11CLOUD3A-048;S-WS05-08…; integration 9.1 [C] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W… | — | https://huggingface.co/OpenMOSS-Team/MOSS-Transcribe-Diarize |
| 10 | Gemini Transcribe 1 (`google/gemini-transcribe-1`) | Google | cloud-api | 6.14 | 100% | High (0.69) | 5–11 | prov. | accuracy 7.0 [B, AA] B-WS03-051;B-WS03-053;B-WS03-052; cost 4.4 [C] S-WS01A-040;S-WS01A-042;S-WS13TABT12-004; integration 10.0 [C] S-WS01A-040;S-WS01A-103;S-WS01A-104;S-W… | — | https://aistudio.google.com/docs/models/gemini-transcribe-1 |
| 11 | AssemblyAI-STT-3.7 (pre-recorded) (`assemblyai/assemblyai-stt-3-7`) | AssemblyAI | cloud-api | 6.02 | 100% | Medium (0.60) | 7–14 | 6 | accuracy 8.1 [C, AA] B-WS03-086;B-WS03-088;B-WS03-087;B-WS03…; cost 3.8 [C] S-WS01A-032;S-WS11CLOUD5A-003; integration 8.3 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS… | — | https://www.assemblyai.com/docs/getting-started/models |
| 12 | StepAudio 2.5 ASR (`stepfun/stepaudio-2.5-asr`) | StepFun (Shanghai, China) | cloud-api | 5.99 | 100% | High (0.69) | 4–22 | prov. | cost 8.2 [C] S-WS01B-114;S-WS01B-112;S-WS01B-115; accuracy 3.2 [B, AA] B-WS03-394;B-WS03-396;B-WS03-395; integration 5.0 [C] S-WS01B-112;S-WS01B-113;S-WS01B-114;S-W… | unknown | https://platform.stepfun.ai/docs/en/guides/models/audio |
| 13 | Cohere Transcribe (03-2026) (`coherelabs/cohere-transcribe-03-2026`) | Cohere Labs | cloud-hosted-open-weight, local-desktop, local-server | 5.95 | 100% | Medium (0.60) | 8–14 | 8 | accuracy 7.6 [C, AA] B-WS03-379;B-WS03-381;B-WS03-380;B-WS03…; cost 3.6 [C] S-WS13TABT23-018;S-WS01C-042;S-WS13TABT…; integration 10.0 [C] S-WS01C-042;S-WS01C-111;S-WS01C-112;S-W… | — | https://huggingface.co/CohereLabs/cohere-transcribe-03-2026 |
| 14 | Azure Speech standard speech-to-text ('Azure Transcribe' base models) (`microsoft/azure-transcribe`) | Microsoft | cloud-api, local-server | 5.83 | 100% | Medium (0.60) | 11–14 | 11 | cost 4.5 [C] S-WS01A-025;S-WS01A-020;S-WS01A-026; accuracy 5.9 [C] B-WS03-4092;B-WS03-4095;B-WS03-4096;B-W…; integration 10.0 [C] S-WS01A-022;S-WS01A-023;S-WS01A-024;S-W… | — | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 15 | Voxtral Mini Transcribe 2 (`mistralai/voxtral-mini-2602`) | Mistral AI (France) | cloud-api | 5.59 | 100% | Medium (0.60) | 14–17 | 10 | cost 4.5 [C] S-WS01B-046;S-WS01B-030;S-WS01B-042; accuracy 6.4 [C, AA] B-WS03-227;B-WS03-229;B-WS03-228;B-WS03…; integration 7.1 [C] S-WS01B-030;S-WS01B-035;S-WS01B-041;S-W… | deprecated: Deprecated 2026-10-31; retires 2027-04-30; repl… | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-26-02/llms.txt |
| 16 | Gemini 3 Flash Preview (`google/gemini-3-flash-preview`) | Google (Google DeepMind) | cloud-api | 5.48 | 100% | High (0.69) | 15–21 | prov. | cost 5.1 [C] S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-W…; accuracy 5.2 [B, AA] B-WS03-143;B-WS03-145;B-WS03-144; integration 7.3 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0… | preview | https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-3-Pro-Model-Card.pdf |
| 17 | Rumble-2 (`reson8/rumble-2`) | Reson8 (Resonate Labs B.V., A… | cloud-api, local-server | 5.47 | 100% | High (0.69) | 15–19 | prov. | cost 4.3 [C] S-WS11CLOUD4-024;S-WS01B-001; accuracy 5.6 [B, AA] B-WS03-107;B-WS03-109;B-WS03-108; integration 9.1 [C] S-WS11CLOUD4-013;S-WS11CLOUD4-015;S-WS1… | — | https://reson8.dev/ |
| 18 | Gemini 3.5 Transcribe (+ Live variant) (`google/gemini-3.5-transcribe`) | Google | cloud-api | 5.32 | 100% | Medium (0.60) | 15–24 | 13 | accuracy 6.9 [C, AA] B-WS03-093;B-WS03-095;B-WS03-094;B-WS03…; cost 3.1 [C] S-WS01A-045;S-WS01A-042; integration 9.1 [C] S-WS01A-042;S-WS01A-045;S-WS01A-103;S-W… | — | https://aistudio.google.com/docs/models |
| 19 | Universal-3.5 Pro (`assemblyai/universal-3-5-pro`) | AssemblyAI | cloud-api | 5.31 | 100% | Medium (0.60) | 15–25 | 12 | accuracy 7.6 [C, AA] B-WS03-150;B-WS03-152;B-WS03-151;B-WS03…; cost 3.3 [C] S-WS11CLOUD5A-003;S-WS03-045; integration 6.7 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS… | deprecated: Pre-recorded ids universal-3-5-pro / universal-… | https://www.assemblyai.com/docs/getting-started/models |
| 20 | Gladia Solaria-3 (`gladia/solaria-3`) | Gladia (France) | cloud-api | 5.29 | 100% | High (0.69) | 17–24 | prov. | cost 4.5 [C] S-WS01B-022;S-WS01B-001;S-WS01B-016; accuracy 4.8 [B, AA] B-WS03-164;B-WS03-166;B-WS03-165; integration 9.1 [C] S-WS01B-016;S-WS01B-017;S-WS01B-018;S-W… | — | https://docs.gladia.io/chapters/introduction/models.md |
| 21 | Zoom Scribe Pro v2.1 (English; product name 'Scribe API Pro High-Accuracy') (`zoom/zoom-scribe-en-pro-v2.1`) | Zoom | cloud-api | 5.25 | 100% | High (0.69) | 15–26 | prov. | accuracy 7.4 [B, AA] B-WS03-030;B-WS03-032;B-WS03-031; integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W…; cost 2.6 [C] S-WS11CLOUD3A-006;S-WS11CLOUD3B-015;S-W… | — | https://developers.zoom.us/docs/ai-services/scribe/speech-configuration.md |
| 22 | Universal-3 Pro (pre-recorded) (`assemblyai/universal-3-pro`) | AssemblyAI | cloud-api | 5.22 | 100% | High (0.69) | 19–25 | 9 | accuracy 6.6 [B, AA] B-WS03-157;B-WS03-159;B-WS03-158;B-WS03…; cost 3.8 [C] S-WS11CLOUD5A-021;S-WS11CLOUD5A-023;S-W…; integration 6.7 [C] S-WS01A-039;S-WS03-045;S-WS11CLOUD5A-00… | deprecated: Deprecated 2026-11-17; retirement date 'To be a… | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 23 | Pulse STT (`smallest/pulse`) | Smallest AI (Smallest, Inc.;… | cloud-api | 5.18 | 100% | High (0.69) | 19–26 | prov. | cost 4.5 [C] S-WS01B-102;S-WS01B-105; accuracy 4.4 [B, AA] B-WS03-178;B-WS03-180;B-WS03-179; integration 9.2 [C] S-WS01B-099;S-WS01B-100;S-WS01B-102;S-W… | — | https://docs.smallest.ai/model-cards/speech-to-text/pulse |
| 24 | GPT-4o mini Transcribe (`openai/gpt-4o-mini-transcribe`) | OpenAI | cloud-api | 5.16 | 100% | Medium (0.60) | 20–27 | 2 | cost 4.5 [C] S-WS01A-006;S-WS13TABT03-014; accuracy 4.3 [C, AA] B-WS03-348;B-WS03-350;B-WS03-349;B-WS01…; integration 9.2 [C] S-WS01A-001;S-WS01A-004;S-WS01A-005;S-W… | deprecated: gpt-4o-mini-transcribe-2025-03-20: notice 2026-… | https://developers.openai.com/api/docs/deprecations |
| 25 | Universal-2 (`assemblyai/universal-2`) | AssemblyAI | cloud-api | 4.96 | 100% | High (0.69) | 21–36 | prov. | cost 4.7 [C] S-WS01A-032;S-WS11CLOUD5A-003; accuracy 3.9 [B, AA] B-WS03-241;B-WS03-243;B-WS03-242; integration 8.3 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS… | — | https://www.assemblyai.com/docs/getting-started/models |
| 26 | Voxtral Small (24B, 25.07) (`mistralai/voxtral-small-24b-2507`) | Mistral AI (France) | cloud-api, local-server | 4.92 | 100% | Medium (0.60) | 25–29 | 14 | accuracy 5.6 [C, AA] B-WS03-213;B-WS03-123;B-WS03-122;B-WS03…; cost 3.7 [C] S-WS01B-042;S-WS01B-032;S-WS13TABT30-00…; integration 7.5 [C] S-WS01B-032;S-WS01B-036;S-WS01B-037;S-W… | — | https://docs.mistral.ai/llms/models/voxtral-small-25-07/llms.txt |
| 27 | Gladia Solaria-1 (`gladia/solaria-1`) | Gladia (France) | cloud-api | 4.85 | 100% | Medium (0.60) | 25–30 | 15 | accuracy 5.6 [C, AA] B-WS03-295;B-WS03-297;B-WS03-296;B-WS03…; cost 3.0 [C] S-WS01B-022;S-WS01B-001;S-WS01B-020; integration 9.1 [C] S-WS01B-016;S-WS01B-017;S-WS01B-018;S-W… | — | https://docs.gladia.io/chapters/introduction/models.md |
| 28 | Amazon Transcribe (standard; batch, streaming, sync; Call Analytics variant) (`amazon/transcribe`) | Amazon Web Services | cloud-api | 4.76 | 100% | Medium (0.60) | 27–32 | 16 | accuracy 6.4 [C, AA] B-WS03-310;B-WS03-312;B-WS03-311;B-WS03…; cost 2.5 [C] S-WS13TABT32-037;S-WS01A-052;S-WS01A-051; integration 8.3 [C] S-WS01A-051;S-WS01A-053;S-WS01A-054;S-W… | — | https://docs.aws.amazon.com/transcribe/latest/dg/what-is.html |
| 29 | GPT-Transcribe (`openai/gpt-transcribe`) | OpenAI | cloud-api | 4.71 | 100% | High (0.69) | 27–37 | prov. | cost 3.4 [C] S-WS01A-006;S-WS01A-002;S-WS01A-010; accuracy 4.7 [B, AA] B-WS03-171;B-WS03-173;B-WS03-172; integration 9.2 [C] S-WS01A-001;S-WS01A-002;S-WS01A-004;S-W… | — | https://developers.openai.com/api/docs/guides/speech-to-text |
| 30 | MAI-Transcribe-2 (`microsoft/mai-transcribe-2`) | Microsoft (Microsoft AI) | cloud-api | 4.69 | 100% | High (0.69) | 24–38 | prov. | accuracy 7.1 [B, AA] B-WS03-023;B-WS03-025;B-WS03-024; integration 10.0 [C] S-WS01A-021;S-WS01A-022;S-WS01A-023;S-W…; cost 1.4 [C] S-WS11CLOUD5B-027;S-WS01A-025;S-WS01A-0… | unknown | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 31 | Zoom Scribe API Pro High-Accuracy (zoom-scribe-en-pro) (`zoom/zoom-scribe-en-pro`) | Zoom | cloud-api | 4.68 | 100% | High (0.69) | 29–34 | prov. | accuracy 5.8 [B, AA] B-WS03-114;B-WS03-116;B-WS03-115; integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W…; cost 2.6 [C] S-WS11CLOUD3A-006;S-WS01A-090;S-WS01A-0… | — | https://developers.zoom.us/docs/ai-services/scribe.md |
| 32 | Voxtral Small Transcribe 3 (`mistralai/voxtral-small-transcribe-3-0`) | Mistral AI (France) | cloud-api | 4.68 | 100% | High (0.69) | 22–40 | prov. | accuracy 7.1 [B, AA] B-WS03-037;B-WS03-039;B-WS03-038; cost 3.7 [C] S-WS01B-042;S-WS01B-028;S-WS01B-159;S-W…; integration 2.2 [C] S-WS01B-028;S-WS01B-034;S-WS01B-036;S-W… | preview | https://docs.mistral.ai/llms/models/voxtral-small-transcribe-3-0/llms.txt |
| 33 | Voxtral Mini Transcribe 3 (`mistralai/voxtral-mini-transcribe-3-0`) | Mistral AI (France) | cloud-api | 4.68 | 100% | High (0.69) | 23–40 | prov. | accuracy 6.6 [B, AA] B-WS03-058;B-WS03-060;B-WS03-059; cost 4.1 [C] S-WS01B-042;S-WS01B-027; integration 2.2 [C] S-WS01B-027;S-WS01B-034;S-WS01B-036;S-W… | preview | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-3-0/llms.txt |
| 34 | GPT-4o Transcribe (`openai/gpt-4o-transcribe`) | OpenAI | cloud-api | 4.66 | 100% | Medium (0.60) | 30–35 | 17 | accuracy 6.1 [C, AA] B-WS03-263;B-WS03-265;B-WS03-264;B-WS03…; cost 2.5 [C] S-WS01A-006;S-WS01A-004; integration 8.3 [C] S-WS01A-001;S-WS01A-004;S-WS01A-005;S-W… | deprecated: OpenAI notice 2026-08-26; shutdown 2027-02-26;… | https://developers.openai.com/api/docs/deprecations |
| 35 | Azure LLM Speech (`microsoft/azure-llm-speech`) | Microsoft | cloud-api | 4.64 | 100% | High (0.69) | 31–36 | prov. | accuracy 5.7 [B, AA] B-WS03-100;B-WS03-102;B-WS03-101; integration 9.1 [C] S-WS01A-022;S-WS01A-024;S-WS01A-025;S-W…; cost 2.5 [C] S-WS01A-025;S-WS01A-020;S-WS01A-029 | — | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits |
| 36 | Gemini 3.1 Pro Preview (`google/gemini-3.1-pro-preview`) | Google (Google DeepMind) | cloud-api | 4.58 | 100% | High (0.69) | 32–37 | prov. | accuracy 6.3 [B, AA] B-WS03-129;B-WS03-131;B-WS03-130; cost 2.6 [C] S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-W…; integration 7.3 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0… | preview | https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-3-Pro-Model-Card.pdf |
| 37 | Chirp 2 (Cloud Speech-to-Text V2) (`google/chirp_2`) | Google | cloud-api | 4.48 | 100% | High (0.74) | 22–41 | 19 | accuracy 8.5 [A] B-WS03-1722; integration 10.0 [C] S-WS01A-048;S-WS01A-101;S-WS01A-102;S-W…; cost 0.0 [C] S-WS01A-049 | — | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 38 | Speechmatics Melia 1 (`speechmatics/melia-1`) | Speechmatics (UK) | cloud-api | 4.27 | 100% | High (0.69) | 32–41 | prov. | cost 3.7 [C] S-WS01B-002; integration 9.1 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; accuracy 3.0 [B, AA] B-WS03-423;B-WS03-425;B-WS03-424 | unknown | https://docs.speechmatics.com/speech-to-text/models.md |
| 39 | Rev Reverb ASR (Rev.ai 'machine' transcriber) (`rev/reverb`) | Rev | cloud-api | 4.24 | 100% | High (0.69) | 31–42 | prov. | cost 4.2 [C] S-WS13TABT19-022;S-WS11CLOUD8-014; integration 8.3 [C] S-WS01A-070;S-WS01A-073;S-WS09-318;S-WS…; accuracy 2.5 [B, AA] B-WS03-482;B-WS03-484;B-WS03-483 | — | https://docs.rev.ai/api/asynchronous/ |
| 40 | Whisper large-v2 (OpenAI API whisper-1) (`openai/whisper-large-v2`) | OpenAI | cloud-api, cloud-hosted-open-weight, local-desktop, local-server | 4.08 | 100% | Medium (0.60) | 38–41 | 18 | accuracy 4.1 [C, AA] B-WS03-279;B-WS03-320;B-WS03-280;B-WS01…; integration 9.2 [C] S-WS01A-001;S-WS01A-004;S-WS01A-009;S-W…; cost 2.5 [C] S-WS01A-006;S-WS01A-014;S-WS01A-001;S-W… | — | https://huggingface.co/api/models/openai/whisper-large-v2 |
| 41 | MAI-Transcribe-1.5 (`microsoft/mai-transcribe-1.5`) | Microsoft (Microsoft AI) | cloud-api | 4.05 | 85% | Medium (0.60) | 38–44 | prov. | accuracy 6.2 [B, AA] B-WS03-072;B-WS03-074;B-WS03-073; cost 2.5 [C] S-WS01A-025;S-WS11CLOUD5B-046 | preview | https://ai.azure.com/catalog/models/MAI-Transcribe-1.5 |
| 42 | Speechmatics Enhanced (`speechmatics/enhanced`) | Speechmatics (UK) | cloud-api, local-server | 3.81 | 100% | Medium (0.60) | 38–44 | 20 | accuracy 6.3 [C, AA] B-WS03-271;B-WS03-273;B-WS03-272;B-WS03…; integration 9.2 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; cost 0.4 [C] S-WS01B-002 | — | https://docs.speechmatics.com/speech-to-text/models.md |
| 43 | Gradium Speech-to-Text (model_name "default") (`gradium/default`) | Gradium (Paris, France; Kyuta… | cloud-api | 3.43 | 100% | High (0.69) | 41–45 | prov. | integration 9.2 [C] S-WS01B-087;S-WS01B-088;S-WS01B-089;S-W…; cost 2.5 [C] S-WS01B-093;S-WS01B-092;S-WS01B-089; accuracy 2.2 [B, AA] B-WS03-505;B-WS03-507;B-WS03-506 | — | https://docs.gradium.ai/guides/speech-to-text-overview |
| 44 | StepAudio 3 ASR Max (`stepfun/stepaudio-3-asr-max`) | StepFun (Shanghai, China) | cloud-api | 3.36 | 100% | High (0.69) | 43–45 | prov. | accuracy 5.9 [B, AA] B-WS03-079;B-WS03-081;B-WS03-080; integration 5.0 [C] S-WS01B-111;S-WS01B-112;S-WS01B-113;S-W…; cost 1.1 [C] S-WS01B-114;S-WS01B-111;S-WS01B-112 | unknown | https://platform.stepfun.ai/docs/en/guides/models/stepaudio-3-asr |
| 45 | Speechmatics Standard (`speechmatics/standard`) | Speechmatics (UK) | cloud-api, local-server | 3.33 | 100% | High (0.69) | 43–45 | prov. | integration 9.2 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; accuracy 2.9 [B, AA] B-WS03-437;B-WS03-439;B-WS03-438; cost 1.9 [C] S-WS01B-002 | — | https://docs.speechmatics.com/speech-to-text/models.md |
| 46 | Chirp 3: Transcription (Cloud Speech-to-Text V2) (`google/chirp_3`) | Google | cloud-api | 2.71 | 100% | High (0.69) | 46–46 | prov. | integration 9.1 [C] S-WS01A-048;S-WS01A-102;S-WS05-047;S-WS…; accuracy 3.9 [B, AA] B-WS03-341;B-WS03-343;B-WS03-342; cost 0.0 [C] S-WS01A-049;S-WS13TABT10-001 | — | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 47 | Chirp (Cloud Speech-to-Text V2, first generation) (`google/chirp`) | Google | cloud-api | 2.49 | 100% | High (0.69) | 47–47 | 21 | integration 9.0 [C] S-WS01A-102;S-WS11CLOUD2B-009;S-WS11CLO…; accuracy 3.2 [B, AA] B-WS03-527;B-WS03-529;B-WS03-1851; cost 0.0 [C] S-WS01A-049;S-WS11CLOUD2B-023 | — | https://cloud.google.com/speech-to-text/docs/transcription-model |

**Provisional — not ranked** (109): shown for completeness; coverage < 70%, identity leaderboard-only, or a required criterion without evidence.

| Model | Score | Coverage | Reason |
|---|---|---|---|
| Qwen-Audio 3.1 ASR Flash (sync / filetrans / streaming / message) (`alibaba/qwen-audio-3.1-asr-flash`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Distil-Whisper distil-large-v2 (`distil-whisper/distil-large-v2`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Distil-Whisper distil-large-v3 (`distil-whisper/distil-large-v3`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Gemini Transcribe Live 1 (`google/gemini-transcribe-live-1`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| NVIDIA Parakeet CTC 1.1B ASR NIM (en-US, Riva ASR set 6.0) (`nvidia/parakeet-ctc-1.1b-asr`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Parakeet RNNT 0.6B (English) (`nvidia/parakeet-rnnt-0.6b`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Parakeet TDT 1.1B (English) (`nvidia/parakeet-tdt-1.1b`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Whisper base (`openai/whisper-base`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Whisper base.en (`openai/whisper-base.en`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Whisper large (v1) (`openai/whisper-large`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Whisper medium (`openai/whisper-medium`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Whisper medium.en (`openai/whisper-medium.en`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Whisper small.en (`openai/whisper-small.en`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Whisper tiny (`openai/whisper-tiny`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| MOSS-Transcribe-Diarize 0.9B (`openmoss-team/moss-transcribe-diarize`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Soniox STT real-time v6 (`soniox/stt-rt-v6`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Speechmatics Linden 1 (Agent STT) (`speechmatics/linden-1`) | 10.00 | 15% | no evidence for required criterion cost, accuracy |
| Whisper (Cloudflare @cf/openai/whisper; undisclosed checkpoint - route alias, not a distinct model) (`openai/whisper`) | 9.77 | 65% | no evidence for required criterion accuracy |
| Zoom Scribe v1 (HF Open ASR Leaderboard label for the Zoom Scribe API's default English model, March 2026) (`zoom/scribe_v1`) | 9.57 | 50% | verification_status leaderboard-only (identity not confirmed on an official page) |
| AssemblyAI-STT-3.7-Realtime (`assemblyai/assemblyai-stt-3-7-realtime`) | 9.17 | 15% | no evidence for required criterion cost, accuracy |
| AssemblyAI-STT-3.7-Realtime-Agent (`assemblyai/assemblyai-stt-3-7-realtime-agent`) | 9.17 | 15% | no evidence for required criterion cost, accuracy |
| Munsit (Arabic STT) (`cntxt/munsit`) | 9.09 | 15% | no evidence for required criterion cost, accuracy |
| Munsit EN-AR (Arabic-English code-switching STT) (`cntxt/munsit-en-ar`) | 9.09 | 15% | no evidence for required criterion cost, accuracy |
| GPT-Live-Transcribe (`openai/gpt-live-transcribe`) | 9.09 | 15% | no evidence for required criterion cost, accuracy |
| GPT-Realtime-Whisper (`openai/gpt-realtime-whisper`) | 9.09 | 15% | no evidence for required criterion cost, accuracy |
| Cohere Transcribe 2 (`coherelabs/cohere-transcribe-2.0`) | 9.00 | 15% | no evidence for required criterion cost, accuracy |
| Cohere Transcribe 2 Nano (`coherelabs/cohere-transcribe-2.0-nano`) | 9.00 | 15% | no evidence for required criterion cost, accuracy |
| Scribe v2 Realtime (`elevenlabs/scribe_v2_realtime`) | 9.00 | 15% | no evidence for required criterion cost, accuracy |
| Scribe v3 Live (`elevenlabs/scribe_v3_live`) | 9.00 | 15% | no evidence for required criterion cost, accuracy |
| Parakeet TDT-CTC 110M PnC (English) (`nvidia/parakeet-tdt_ctc-110m`) | 9.00 | 15% | no evidence for required criterion cost, accuracy |
| Granite Speech 3.3 8B (`ibm-granite/granite-speech-3.3-8b`) | 8.90 | 50% | no evidence for required criterion cost |
| Vulavula Transcribe (`lelapa/vulavula-transcribe`) | 8.89 | 15% | no evidence for required criterion cost, accuracy |
| Doubao speech recognition (generation and API not stated; MOSS benchmark label 'Doubao') (`bytedance/doubao`) | 8.75 | 15% | verification_status leaderboard-only (identity not confirmed on an official page) |
| Voicegain Kappa (`voicegain/kappa`) | 8.75 | 15% | no evidence for required criterion cost, accuracy |
| Paraformer v2 (file and realtime) (`alibaba/paraformer-v2`) | 8.55 | 65% | no evidence for required criterion accuracy |
| Trelis Streaming Transcription 1 (`trelis/streaming-transcription-1`) | 8.42 | 65% | no evidence for required criterion accuracy |
| Qwen3-ASR-1.7B (`qwen/qwen3-asr-1.7b`) | 8.38 | 50% | no evidence for required criterion cost |
| MAI-Transcribe-2.5 (`microsoft/mai-transcribe-2.5`) | 8.28 | 50% | no evidence for required criterion cost |
| Ink 2 (`cartesia/ink-2`) | 8.18 | 15% | no evidence for required criterion cost, accuracy |
| Moondream Parakeet Ultra (`moondream/parakeet-ultra`) | 8.14 | 35% | no evidence for required criterion cost |
| … 69 more provisional models in `data/scoring/results.md` | | | |

**Evidence coverage by criterion (ranked models with a score):** cost 47/47, accuracy 47/47, integration 45/47.

**Sensitivity.** Rank moves of ≥3 places under the H0 or stress weight sets: `google/gemini-2.5-flash-lite` 3→10 (accuracy-heavy); `google/gemini-3.1-flash-lite` 4→9 (accuracy-heavy); `elevenlabs/scribe_v2` 6→3 (accuracy-heavy); `soniox/stt-async-v5` 8→12 (accuracy-heavy); `elevenlabs/scribe_v3` 9→6 (accuracy-heavy); `assemblyai/assemblyai-stt-3-7` 11→7 (accuracy-heavy); `stepfun/stepaudio-2.5-asr` 12→15 (accuracy-heavy); `google/gemini-3-flash-preview` 16→20 (accuracy-heavy); `assemblyai/universal-3-5-pro` 19→16 (accuracy-heavy); `zoom/zoom-scribe-en-pro-v2.1` 21→17 (accuracy-heavy); `assemblyai/universal-2` 25→34 (accuracy-heavy); `gladia/solaria-1` 27→30 (accuracy-heavy); `openai/gpt-transcribe` 29→37 (accuracy-heavy); `microsoft/mai-transcribe-2` 30→26 (accuracy-heavy); `mistralai/voxtral-small-transcribe-3-0` 32→28 (accuracy-heavy); `google/chirp_2` 37→25 (accuracy-heavy); `rev/reverb` 39→42 (accuracy-heavy); `microsoft/mai-transcribe-1.5` 41→38 (accuracy-heavy); `speechmatics/enhanced` 42→39 (accuracy-heavy). Wide Dirichlet rank ranges (p95−p5 ≥ 5): `google/gemini-2.5-flash-lite` (2–12), `google/gemini-3.1-flash-lite` (3–10), `nvidia/parakeet-tdt-0.6b-v3` (3–8), `elevenlabs/scribe_v2` (3–9), `microsoft/phi-4-multimodal-instruct` (4–11), `soniox/stt-async-v5` (6–12), `elevenlabs/scribe_v3` (5–11), `google/gemini-transcribe-1` (5–11), `assemblyai/assemblyai-stt-3-7` (7–14), `stepfun/stepaudio-2.5-asr` (4–22), `coherelabs/cohere-transcribe-03-2026` (8–14), `google/gemini-3-flash-preview` (15–21), `google/gemini-3.5-transcribe` (15–24), `assemblyai/universal-3-5-pro` (15–25), `gladia/solaria-3` (17–24), `zoom/zoom-scribe-en-pro-v2.1` (15–26), `assemblyai/universal-3-pro` (19–25), `smallest/pulse` (19–26), `openai/gpt-4o-mini-transcribe` (20–27), `assemblyai/universal-2` (21–36).
**No-AA variant** (Artificial Analysis rows removed; required by AA's data terms): rank changes of ≥3 places or loss of rank: `alibaba/fun-asr-realtime-2026-02-28` 2→provisional; `google/gemini-2.5-flash-lite` 3→provisional; `google/gemini-3.1-flash-lite` 4→provisional; `soniox/stt-async-v5` 8→4; `elevenlabs/scribe_v3` 9→provisional; `google/gemini-transcribe-1` 10→provisional; `assemblyai/assemblyai-stt-3-7` 11→6; `stepfun/stepaudio-2.5-asr` 12→provisional; `coherelabs/cohere-transcribe-03-2026` 13→8; `microsoft/azure-transcribe` 14→11; `mistralai/voxtral-mini-2602` 15→10; `google/gemini-3-flash-preview` 16→provisional; `reson8/rumble-2` 17→provisional; `google/gemini-3.5-transcribe` 18→13; `assemblyai/universal-3-5-pro` 19→12; `gladia/solaria-3` 20→provisional; `zoom/zoom-scribe-en-pro-v2.1` 21→provisional; `assemblyai/universal-3-pro` 22→9; `smallest/pulse` 23→provisional; `openai/gpt-4o-mini-transcribe` 24→2; `assemblyai/universal-2` 25→provisional; `mistralai/voxtral-small-24b-2507` 26→14; `gladia/solaria-1` 27→15; `amazon/transcribe` 28→16; `openai/gpt-transcribe` 29→provisional; `microsoft/mai-transcribe-2` 30→provisional; `zoom/zoom-scribe-en-pro` 31→provisional; `mistralai/voxtral-small-transcribe-3-0` 32→provisional; `mistralai/voxtral-mini-transcribe-3-0` 33→provisional; `openai/gpt-4o-transcribe` 34→17 … (+13 more).

> Evidence marked AA: Artificial Analysis (artificialanalysis.ai). Internal decision material under AA's data terms — not for redistribution as a table and not for use in product presets without AA's written consent (see `data/scoring/wiring-decisions.md`).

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

### Overall production suitability — cloud (ranking #10, cloud models) — generated ranking (`overall-production`)

*Generated by `scripts/render_leaderboards.py` from `data/scoring/results.json` and `results-noaa.json` — do not edit numbers by hand.*

Weights R1: accuracy 25%, attribution 15%, latency 10%, robustness 15%, cost 10%, integration 25%

| Rank | Model | Developer | Deployment | Score | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Decisive evidence (criterion score [tier] evidence) | Flags | Primary source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | AssemblyAI-STT-3.7 (pre-recorded) (`assemblyai/assemblyai-stt-3-7`) | AssemblyAI | cloud-api | 8.17 | 90% | Medium (0.54) | 1–4 | 1 | integration 8.3 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS…; accuracy 8.1 [C, AA] B-WS03-086;B-WS03-088;B-WS03-087;B-WS03…; attribution 9.6 [C, AA] S-WS01A-031;S-WS01A-032;S-WS01A-033;S-W… | — | https://www.assemblyai.com/docs/getting-started/models |
| 2 | Scribe v2 (`elevenlabs/scribe_v2`) | ElevenLabs | cloud-api | 8.12 | 90% | Medium (0.54) | 1–3 | 2 | integration 9.1 [C] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W…; accuracy 8.0 [C, AA] B-WS03-044;B-WS03-046;B-WS03-045;B-WS03…; robustness 9.3 [C] B-WS03-3903;B-WS03-4003;B-WS03-4251;B-W… | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 3 | Scribe v3 (`elevenlabs/scribe_v3`) | ElevenLabs | cloud-api | 7.79 | 75% | Medium (0.51) | 3–6 | prov. | integration 9.1 [C] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W…; accuracy 7.7 [B, AA] B-WS03-016;B-WS03-018;B-WS03-017; attribution 8.2 [C, AA] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W… | — | https://huggingface.co/OpenMOSS-Team/MOSS-Transcribe-Diarize |
| 4 | MAI-Transcribe-2 (`microsoft/mai-transcribe-2`) | Microsoft (Microsoft AI) | cloud-api | 7.71 | 75% | Medium (0.51) | 2–12 | prov. | integration 10.0 [C] S-WS01A-021;S-WS01A-022;S-WS01A-023;S-W…; accuracy 7.1 [B, AA] B-WS03-023;B-WS03-025;B-WS03-024; attribution 9.1 [C, AA] S-WS01A-020;S-WS01A-021;S-WS01A-023;S-W… | unknown | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 5 | AssemblyAI-STT-3.7-Realtime-Agent (`assemblyai/assemblyai-stt-3-7-realtime-agent`) | AssemblyAI | cloud-api, local-server | 7.67 | 90% | High (0.69) | 3–8 | 5 | integration 9.2 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS…; accuracy 7.0 [B, AA] B-WS03-733;B-WS03-735;B-WS03-734;B-WS03…; robustness 8.1 [A] B-WS03-2806;B-WS03-2840;B-WS03-2874;B-W… | — | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 6 | Zoom Scribe API Pro High-Accuracy (zoom-scribe-en-pro) (`zoom/zoom-scribe-en-pro`) | Zoom | cloud-api | 7.50 | 85% | Medium (0.60) | 5–12 | 9 | integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W…; accuracy 7.0 [B, AA] B-WS03-114;B-WS03-116;B-WS03-115;B-WS03…; attribution 8.7 [C, AA] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W… | — | https://developers.zoom.us/docs/ai-services/scribe.md |
| 7 | Gemini Transcribe 1 (`google/gemini-transcribe-1`) | Google | cloud-api | 7.45 | 75% | Medium (0.51) | 5–11 | prov. | integration 10.0 [C] S-WS01A-040;S-WS01A-103;S-WS01A-104;S-W…; accuracy 7.0 [B, AA] B-WS03-051;B-WS03-053;B-WS03-052; attribution 6.0 [C] S-WS01A-040;S-WS01A-041;S-WS01A-042;S-W… | — | https://aistudio.google.com/docs/models/gemini-transcribe-1 |
| 8 | Muse Voice Transcribe 1.0 (`meta/muse-voice-transcribe-1.0`) | Meta | cloud-api | 7.43 | 85% | Medium (0.60) | 6–11 | 25 | integration 8.9 [C] S-WS01A-082;S-WS01A-084;S-WS01A-085;S-W…; accuracy 6.9 [B, AA] B-WS03-643;B-WS03-645;B-WS03-644;B-WS03…; attribution 8.1 [C, AA] S-WS01A-082;S-WS01A-083;S-WS01A-084;S-W… | — | https://dev.meta.ai/docs/speech-to-text |
| 9 | Gemini Transcribe Live 1 (`google/gemini-transcribe-live-1`) | Google | cloud-api | 7.40 | 75% | Medium (0.54) | 1–23 | 3 | integration 10.0 [C] S-WS01A-044;S-WS01A-103;S-WS01A-104;S-W…; accuracy 9.0 [B, AA] B-WS03-571;B-WS03-573;B-WS03-572;B-WS03…; latency 6.4 [B, AA] B-WS03-578;B-WS03-3350;B-WS03-3351 | — | https://aistudio.google.com/docs/models/gemini-transcribe-live-1 |
| 10 | Zoom Scribe Pro v2.1 (English; product name 'Scribe API Pro High-Accuracy') (`zoom/zoom-scribe-en-pro-v2.1`) | Zoom | cloud-api | 7.27 | 100% | High (0.75) | 5–20 | 4 | integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W…; accuracy 8.3 [B, AA] B-WS03-030;B-WS03-032;B-WS03-031;B-WS03…; robustness 10.0 [A] B-WS03-2805;B-WS03-2839;B-WS03-2873;B-W… | — | https://developers.zoom.us/docs/ai-services/scribe/speech-configuration.md |
| 11 | Fun-ASR-Realtime (snapshot 2026-02-28) (`alibaba/fun-asr-realtime-2026-02-28`) | Alibaba Cloud (Tongyi Lab / T… | cloud-api | 7.18 | 75% | Medium (0.51) | 6–20 | prov. | accuracy 8.9 [B, AA] B-WS03-002;B-WS03-004;B-WS03-003; integration 8.3 [C] S-WS01B-050;S-WS01B-052;S-WS01B-158;S-W…; attribution 4.0 [C] S-WS11CLOUD5B-001;S-WS11CLOUD5B-002;S-W… | — | https://www.alibabacloud.com/help/en/model-studio/real-time-speech-recognition-user-guide |
| 12 | Zoom Scribe English (zoom-scribe-en) (`zoom/zoom-scribe-en`) | Zoom | cloud-api | 6.97 | 100% | High (0.75) | 12–17 | 10 | integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W…; accuracy 6.4 [B, AA] B-WS03-877;B-WS03-879;B-WS03-878;B-WS03…; robustness 7.4 [A] B-WS03-2809;B-WS03-2841;B-WS03-2879;B-W… | — | https://developers.zoom.us/docs/ai-services/scribe.md |
| 13 | Rumble-2 (`reson8/rumble-2`) | Reson8 (Resonate Labs B.V., A… | cloud-api, local-server | 6.95 | 100% | High (0.75) | 12–18 | 7 | integration 9.1 [C] S-WS11CLOUD4-013;S-WS11CLOUD4-015;S-WS1…; accuracy 6.7 [B, AA] B-WS03-107;B-WS03-109;B-WS03-108;B-WS03…; robustness 6.3 [A] B-WS03-2812;B-WS03-2845;B-WS03-2875;B-W… | — | https://reson8.dev/ |
| 14 | Scribe v3 Live (`elevenlabs/scribe_v3_live`) | ElevenLabs | cloud-api | 6.95 | 90% | High (0.69) | 9–25 | 21 | integration 9.0 [C] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W…; accuracy 7.8 [B, AA] B-WS03-607;B-WS03-609;B-WS03-608;B-WS03…; attribution 6.0 [C] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W… | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 15 | Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server | 6.93 | 75% | Medium (0.51) | 5–30 | 6 | integration 10.0 [C] S-WS01C-007;S-WS01C-012;S-WS01C-013;S-W…; accuracy 4.5 [B, AA] B-WS03-467;B-WS03-469;B-WS03-468;B-WS03…; cost 9.6 [C] S-WS01C-007;S-WS01C-006;S-WS13TABT06-01… | — | https://huggingface.co/openai/whisper-large-v3-turbo |
| 16 | AirCaps AI Live-1 (`aircaps/aircaps-live-1`) | AirCaps AI | cloud-api | 6.88 | 90% | High (0.72) | 6–36 | 16 | accuracy 9.0 [A] B-WS03-2704; integration 7.0 [C] S-WS12ORPHB-001;S-WS12ORPHB-002;S-WS12O…; robustness 6.9 [A] B-WS03-2810;B-WS03-2844;B-WS03-2876;B-W… | — | https://aircaps.ai/docs/llms.txt |
| 17 | Universal-3.6 Pro Realtime (`assemblyai/universal-3-6-pro`) | AssemblyAI | cloud-api | 6.85 | 100% | High (0.75) | 14–22 | 14 | integration 9.2 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS…; accuracy 6.3 [B, AA] B-WS03-823;B-WS03-825;B-WS03-824;B-WS03…; robustness 7.5 [A] B-WS03-2807;B-WS03-2842;B-WS03-2880;B-W… | — | https://www.assemblyai.com/docs/getting-started/models |
| 18 | Universal-3.5 Pro (`assemblyai/universal-3-5-pro`) | AssemblyAI | cloud-api | 6.82 | 100% | Medium (0.62) | 10–30 | 13 | integration 6.7 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS…; accuracy 6.6 [C, AA] B-WS03-150;B-WS03-152;B-WS03-151;B-WS03…; attribution 9.0 [C, AA] S-WS01A-031;S-WS01A-032;B-WS03-1578;B-W… | deprecated: Pre-recorded ids universal-3-5-pro / universal-… | https://www.assemblyai.com/docs/getting-started/models |
| 19 | Voxtral Mini Transcribe 2 (`mistralai/voxtral-mini-2602`) | Mistral AI (France) | cloud-api | 6.81 | 90% | Medium (0.54) | 12–26 | 12 | integration 7.1 [C] S-WS01B-030;S-WS01B-035;S-WS01B-041;S-W…; accuracy 6.4 [C, AA] B-WS03-227;B-WS03-229;B-WS03-228;B-WS03…; robustness 7.8 [C] B-WS03-3859;B-WS03-4111;B-WS03-4266;B-W… | deprecated: Deprecated 2026-10-31; retires 2027-04-30; repl… | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-26-02/llms.txt |
| 20 | Gladia Solaria-3 (`gladia/solaria-3`) | Gladia (France) | cloud-api | 6.72 | 75% | Medium (0.51) | 12–28 | prov. | integration 9.1 [C] S-WS01B-016;S-WS01B-017;S-WS01B-018;S-W…; accuracy 4.8 [B, AA] B-WS03-164;B-WS03-166;B-WS03-165; attribution 7.5 [C, AA] S-WS01B-016;S-WS01B-017;S-WS01B-018;S-W… | — | https://docs.gladia.io/chapters/introduction/models.md |
| 21 | Parakeet TDT 0.6B v2 (English) (`nvidia/parakeet-tdt-0.6b-v2`) | NVIDIA | cloud-hosted-open-weight, local-server, local-mobile, local-desktop | 6.72 | 80% | Medium (0.54) | 14–27 | 8 | integration 8.9 [C] S-WS02-012;S-WS13TABT06-009;S-WS13TABT0…; accuracy 6.0 [B, AA] B-WS03-497;B-WS03-499;B-WS03-498;B-WS03…; robustness 7.0 [C] B-WS07-096;B-WS07-117 | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 22 | Cohere Transcribe (03-2026) (`coherelabs/cohere-transcribe-03-2026`) | Cohere Labs | cloud-hosted-open-weight, local-desktop, local-server | 6.65 | 90% | Medium (0.54) | 13–39 | 18 | integration 10.0 [C] S-WS01C-042;S-WS01C-111;S-WS01C-112;S-W…; accuracy 7.6 [C, AA] B-WS03-379;B-WS03-381;B-WS03-380;B-WS03…; robustness 7.2 [C] B-WS03-3837;B-WS03-4147;B-WS03-4286;B-W… | — | https://huggingface.co/CohereLabs/cohere-transcribe-03-2026 |
| 23 | Azure Speech standard speech-to-text ('Azure Transcribe' base models) (`microsoft/azure-transcribe`) | Microsoft | cloud-api, local-server | 6.58 | 100% | Medium (0.62) | 18–31 | 20 | integration 10.0 [C] S-WS01A-022;S-WS01A-023;S-WS01A-024;S-W…; accuracy 5.0 [C, AA] B-WS03-4092;B-WS03-4095;B-WS03-4096;B-W…; robustness 7.0 [C] B-WS03-3958;B-WS03-4093;B-WS03-4281;B-W… | — | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 24 | Soniox STT real-time v5 (`soniox/stt-rt-v5`) | Soniox | cloud-api | 6.51 | 75% | Medium (0.54) | 15–36 | 30 | integration 7.5 [C] S-WS01A-061;S-WS09-316;S-WS09-330;S-WS0…; accuracy 4.7 [B, AA] B-WS03-1093;B-WS03-1095;B-WS03-1094;B-W…; latency 9.2 [B, AA] B-WS03-1100;B-WS03-3301;B-WS03-3302 | deprecated: Deprecated - 'Will be removed Dec 15, 2026'. Af… | https://docs.soniox.com/stt/models |
| 25 | Azure LLM Speech (`microsoft/azure-llm-speech`) | Microsoft | cloud-api | 6.48 | 75% | Medium (0.51) | 20–36 | prov. | integration 9.1 [C] S-WS01A-022;S-WS01A-024;S-WS01A-025;S-W…; accuracy 5.7 [B, AA] B-WS03-100;B-WS03-102;B-WS03-101; attribution 6.0 [C] S-WS01A-022;S-WS01A-024;S-WS01A-029;S-W… | — | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits |
| 26 | Universal-2 (`assemblyai/universal-2`) | AssemblyAI | cloud-api | 6.47 | 75% | Medium (0.51) | 13–42 | prov. | integration 8.3 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS…; attribution 8.9 [C, AA] S-WS01A-031;S-WS01A-032;B-WS03-1581;B-W…; accuracy 3.9 [B, AA] B-WS03-241;B-WS03-243;B-WS03-242 | — | https://www.assemblyai.com/docs/getting-started/models |
| 27 | Zoom Scribe Multilingual (zoom-scribe-multilingual) (`zoom/zoom-scribe-multilingual`) | Zoom | cloud-api | 6.45 | 85% | Medium (0.60) | 20–37 | 23 | integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W…; accuracy 4.9 [B] B-WS03-3335; attribution 6.0 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W… | — | https://developers.zoom.us/docs/ai-services/scribe.md |
| 28 | Ink 2 (`cartesia/ink-2`) | Cartesia | cloud-api | 6.38 | 75% | Medium (0.60) | 18–39 | 31 | integration 8.2 [C] S-WS01A-065;S-WS01A-067;S-WS13TABT18-00…; accuracy 6.5 [B, AA] B-WS03-679;B-WS03-681;B-WS03-680;B-WS03…; latency 6.7 [B, AA] B-WS03-686;B-WS03-3019;B-WS03-3020;B-WS… | — | https://docs.cartesia.ai/build-with-cartesia/stt-models |
| 29 | Soniox STT real-time v6 (`soniox/stt-rt-v6`) | Soniox | cloud-api | 6.38 | 90% | High (0.69) | 19–39 | 26 | integration 10.0 [C] S-WS01A-061;S-WS01A-062;S-WS09-316;S-WS…; accuracy 4.9 [B, AA] B-WS03-1111;B-WS03-1113;B-WS03-1112;B-W…; attribution 6.0 [C] S-WS01A-061;S-WS01A-062;S-WS01A-063;S-W… | — | https://docs.soniox.com/stt/models |
| 30 | Qwen3-ASR-1.7B (`qwen/qwen3-asr-1.7b`) | Alibaba Qwen | cloud-hosted-open-weight, local-server, local-desktop | 6.38 | 80% | Medium (0.54) | 19–38 | 24 | integration 8.0 [C] S-WS01C-043;S-WS01C-127;S-WS13TABT28-00…; accuracy 7.5 [C] B-WS03-2125;B-WS03-2126;B-WS03-2127;B-W…; robustness 4.2 [A] B-WS03-2815;B-WS03-2848;B-WS03-2882;B-W… | — | https://huggingface.co/Qwen/Qwen3-ASR-1.7B |
| 31 | Gemini 3.5 Transcribe (+ Live variant) (`google/gemini-3.5-transcribe`) | Google | cloud-api | 6.32 | 100% | Medium (0.62) | 24–38 | 29 | integration 9.1 [C] S-WS01A-042;S-WS01A-045;S-WS01A-103;S-W…; accuracy 6.2 [C, AA] B-WS03-093;B-WS03-095;B-WS03-094;B-WS03…; attribution 6.6 [C, AA] S-WS01A-041;S-WS01A-042;S-WS01A-045;S-W… | — | https://aistudio.google.com/docs/models |
| 32 | Whisper large-v2 (OpenAI API whisper-1) (`openai/whisper-large-v2`) | OpenAI | cloud-api, cloud-hosted-open-weight, local-desktop, local-server | 6.30 | 90% | Medium (0.58) | 19–45 | 15 | integration 9.2 [C] S-WS01A-001;S-WS01A-004;S-WS01A-009;S-W…; robustness 10.0 [B] B-WS06-010;B-WS06-011;B-WS06-014; accuracy 4.1 [C, AA] B-WS03-279;B-WS03-320;B-WS03-280;B-WS01… | — | https://huggingface.co/api/models/openai/whisper-large-v2 |
| 33 | Soniox stt-async-v5 (v5 async generation; deprecated) (`soniox/stt-async-v5`) | Soniox | cloud-api | 6.28 | 90% | Medium (0.54) | 24–41 | 22 | integration 6.7 [C] S-WS01A-061;S-WS09-316;S-WS09-330;S-WS0…; accuracy 5.9 [C, AA] B-WS03-234;B-WS03-236;B-WS03-235;B-WS03…; attribution 6.4 [C, AA] S-WS05-049;S-WS05-028;S-WS05-020;S-WS05… | deprecated: Soniox models page (2026-12-13): stt-async-v5 a… | https://docs.soniox.com/stt/concepts/speaker-diarization |
| 34 | Ink Preview (`cartesia/ink-preview`) | Cartesia | cloud-api | 6.21 | 75% | Medium (0.54) | 23–44 | prov. | accuracy 7.1 [B, AA] B-WS03-661;B-WS03-663;B-WS03-662; integration 6.4 [C] S-WS01A-065;S-WS01A-067;S-WS13TABT18-00…; latency 6.8 [B, AA] B-WS03-668 | preview | https://docs.cartesia.ai/build-with-cartesia/stt-models |
| 35 | Amazon Transcribe (standard; batch, streaming, sync; Call Analytics variant) (`amazon/transcribe`) | Amazon Web Services | cloud-api | 6.16 | 100% | Medium (0.62) | 29–43 | 28 | integration 8.3 [C] S-WS01A-051;S-WS01A-053;S-WS01A-054;S-W…; accuracy 5.2 [C, AA] B-WS03-310;B-WS03-312;B-WS03-311;B-WS03…; attribution 7.0 [C] S-WS01A-051;S-WS01A-052;S-WS01A-053;S-W… | — | https://docs.aws.amazon.com/transcribe/latest/dg/what-is.html |
| 36 | Speechmatics Enhanced (`speechmatics/enhanced`) | Speechmatics (UK) | cloud-api, local-server | 6.15 | 100% | Medium (0.62) | 23–48 | 11 | integration 9.2 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; attribution 7.9 [C, AA] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; accuracy 4.6 [C, AA] B-WS03-271;B-WS03-273;B-WS03-272;B-WS03… | — | https://docs.speechmatics.com/speech-to-text/models.md |
| 37 | Universal-3 Pro (pre-recorded) (`assemblyai/universal-3-pro`) | AssemblyAI | cloud-api | 6.12 | 75% | Medium (0.51) | 29–45 | 17 | integration 6.7 [C] S-WS01A-039;S-WS03-045;S-WS11CLOUD5A-00…; accuracy 6.6 [B, AA] B-WS03-157;B-WS03-159;B-WS03-158;B-WS03…; attribution 6.0 [C] S-WS11CLOUD5A-001;S-WS11CLOUD5A-002;S-W… | deprecated: Deprecated 2026-11-17; retirement date 'To be a… | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 38 | Speechmatics Linden 1 (Agent STT) (`speechmatics/linden-1`) | Speechmatics (UK) | cloud-api | 6.07 | 90% | High (0.69) | 27–46 | 33 | integration 10.0 [C] S-WS01B-002;S-WS01B-003;S-WS01B-005;S-W…; accuracy 4.8 [B, AA] B-WS03-1039;B-WS03-1041;B-WS03-1040;B-W…; attribution 5.0 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W… | unknown | https://docs.speechmatics.com/speech-to-text/models.md |
| 39 | Resonant-1 (`reson8/resonant-1`) | Reson8 (Resonate Labs B.V., A… | cloud-api | 6.07 | 90% | High (0.69) | 31–45 | 27 | integration 8.2 [C] S-WS11CLOUD4-013;S-WS11CLOUD4-015;S-WS1…; accuracy 5.8 [B, AA] B-WS03-185;B-WS03-187;B-WS03-186;B-WS03…; attribution 6.0 [C] S-WS11CLOUD4-012;S-WS11CLOUD4-013;S-WS1… | deprecated: Models page: 'Resonant-1 is deprecated. It keep… | https://reson8.dev/ |
| 40 | Scribe v2 Realtime (`elevenlabs/scribe_v2_realtime`) | ElevenLabs | cloud-api | 6.03 | 90% | High (0.69) | 30–45 | 34 | integration 9.0 [C] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W…; accuracy 5.7 [B, AA] B-WS03-841;B-WS03-843;B-WS03-842;B-WS03…; latency 7.2 [B, AA] B-WS03-848;B-WS03-2965;B-WS03-2966;B-WS… | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 41 | Phi-4-multimodal-instruct (`microsoft/phi-4-multimodal-instruct`) | Microsoft | cloud-hosted-open-weight, local-server, local-desktop | 6.01 | 75% | Medium (0.51) | 22–52 | 32 | accuracy 8.1 [B] B-WS03-2348;B-WS03-2349;B-WS03-2350;B-W…; integration 7.5 [C] S-WS01C-060;S-WS01C-129;S-WS13TABT25-02…; cost 4.5 [C] S-WS13TABT25-027;S-WS13TABT25-028;S-WS1… | — | https://huggingface.co/api/models/mistralai/Voxtral-Small-24B-2507 |
| 42 | Speechmatics Melia 1 (`speechmatics/melia-1`) | Speechmatics (UK) | cloud-api | 5.90 | 75% | Medium (0.51) | 30–53 | prov. | integration 9.1 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; attribution 6.9 [C, AA] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; accuracy 3.0 [B, AA] B-WS03-423;B-WS03-425;B-WS03-424 | unknown | https://docs.speechmatics.com/speech-to-text/models.md |
| 43 | Gemini 3.1 Flash-Lite (`google/gemini-3.1-flash-lite`) | Google (Google DeepMind) | cloud-api | 5.90 | 75% | Medium (0.51) | 28–51 | prov. | integration 9.2 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0…; accuracy 4.5 [B, AA] B-WS03-206;B-WS03-208;B-WS03-207; cost 7.2 [C] S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-W… | — | https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-3-Pro-Model-Card.pdf |
| 44 | Pulse STT (`smallest/pulse`) | Smallest AI (Smallest, Inc.;… | cloud-api | 5.87 | 100% | High (0.75) | 34–51 | 38 | integration 9.2 [C] S-WS01B-099;S-WS01B-100;S-WS01B-102;S-W…; accuracy 4.3 [B, AA] B-WS03-178;B-WS03-180;B-WS03-179;B-WS03…; attribution 7.1 [C, AA] S-WS01B-099;S-WS01B-100;S-WS01B-102;S-W… | — | https://docs.smallest.ai/model-cards/speech-to-text/pulse |
| 45 | Nari Labs Qwen3-ASR Fast (hosted, qwen3-asr-fast) (`nari/qwen3-asr-fast`) | Nari Labs (serving); underlyi… | cloud-hosted-open-weight | 5.81 | 90% | High (0.72) | 31–57 | 35 | accuracy 7.5 [A] B-WS03-2709; integration 5.0 [C] S-WS11CLOUD7-001;S-WS11CLOUD7-002;S-WS1…; robustness 5.3 [A] B-WS03-2813;B-WS03-2847;B-WS03-2881;B-W… | — | https://docs.narilabs.com/transcribe-audio |
| 46 | Parakeet RNNT 1.1B (`nvidia/parakeet-rnnt-1.1b`) | NVIDIA + Suno.ai | cloud-hosted-open-weight | 5.57 | 80% | Medium (0.52) | 38–60 | 37 | accuracy 7.2 [B] B-WS03-2506;B-WS03-2507;B-WS03-2508;B-W…; integration 6.7 [D] S-WS01C-082;S-WS01C-124;S-WS13TABT41-01…; robustness 5.6 [B] B-WS06-002;B-WS06-003 | unknown | https://huggingface.co/api/models/nvidia/parakeet-rnnt-1.1b |
| 47 | Speechmatics Standard (`speechmatics/standard`) | Speechmatics (UK) | cloud-api, local-server | 5.46 | 75% | Medium (0.51) | 41–65 | prov. | integration 9.2 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; attribution 6.0 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; accuracy 2.9 [B, AA] B-WS03-437;B-WS03-439;B-WS03-438 | — | https://docs.speechmatics.com/speech-to-text/models.md |
| 48 | MAI-Transcribe-2-Streaming (`microsoft/mai-transcribe-2-streaming`) | Microsoft (Microsoft AI) | cloud-api | 5.39 | 75% | Medium (0.54) | 33–72 | prov. | accuracy 8.8 [B, AA] B-WS03-553;B-WS03-555;B-WS03-554; integration 4.3 [C] S-WS01A-096;S-WS03-049;S-WS11CLOUD5B-02…; latency 6.2 [B, AA] B-WS03-560 | preview | https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule |
| 49 | Whisper base (`openai/whisper-base`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 5.32 | 80% | Medium (0.52) | 43–69 | 41 | integration 10.0 [C] S-WS11OPEN1-023;S-WS11OPEN1-025;S-WS11O…; accuracy 3.8 [C] B-WS03-1929;B-WS03-1930;B-WS03-1931;B-W…; attribution 4.0 [C] S-WS11OPEN1-003;S-WS11OPEN1-004;S-WS11O… | — | https://huggingface.co/openai/whisper-base |
| 50 | Rime STT (Rime speech-to-text) (`rime/stt`) | Rime Labs | cloud-api | 5.31 | 85% | Medium (0.60) | 42–70 | 43 | integration 8.0 [C] S-WS12ORPHA-023;S-WS12ORPHA-024;S-WS12O…; latency 9.9 [B] B-WS03-3273;B-WS03-3274; accuracy 3.2 [B] B-WS03-3272 | — | https://docs.rime.ai/docs/speech-to-text.md |
| 51 | GPT-4o mini Transcribe (`openai/gpt-4o-mini-transcribe`) | OpenAI | cloud-api | 5.31 | 75% | Medium (0.45) | 45–68 | 19 | integration 9.2 [C] S-WS01A-001;S-WS01A-004;S-WS01A-005;S-W…; accuracy 4.3 [C, AA] B-WS03-348;B-WS03-350;B-WS03-349;B-WS01…; cost 4.5 [C] S-WS01A-006;S-WS13TABT03-014 | deprecated: gpt-4o-mini-transcribe-2025-03-20: notice 2026-… | https://developers.openai.com/api/docs/deprecations |
| 52 | Voxtral Small Transcribe 3 (`mistralai/voxtral-small-transcribe-3-0`) | Mistral AI (France) | cloud-api | 5.28 | 75% | Medium (0.51) | 35–76 | prov. | accuracy 7.1 [B, AA] B-WS03-037;B-WS03-039;B-WS03-038; attribution 8.4 [C, AA] S-WS01B-026;S-WS01B-034;S-WS01B-036;S-W…; integration 2.2 [C] S-WS01B-028;S-WS01B-034;S-WS01B-036;S-W… | preview | https://docs.mistral.ai/llms/models/voxtral-small-transcribe-3-0/llms.txt |
| 53 | GPT-Transcribe (`openai/gpt-transcribe`) | OpenAI | cloud-api | 5.27 | 75% | Medium (0.51) | 46–69 | prov. | integration 9.2 [C] S-WS01A-001;S-WS01A-002;S-WS01A-004;S-W…; accuracy 4.7 [B, AA] B-WS03-171;B-WS03-173;B-WS03-172; cost 3.4 [C] S-WS01A-006;S-WS01A-002;S-WS01A-010 | — | https://developers.openai.com/api/docs/guides/speech-to-text |
| 54 | Gemini 3.1 Pro Preview (`google/gemini-3.1-pro-preview`) | Google (Google DeepMind) | cloud-api | 5.26 | 75% | Medium (0.51) | 47–66 | prov. | integration 7.3 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0…; accuracy 6.3 [B, AA] B-WS03-129;B-WS03-131;B-WS03-130; attribution 2.0 [C] S-WS11CLOUD2A-001;S-WS11CLOUD2A-002;S-W… | preview | https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-3-Pro-Model-Card.pdf |
| 55 | Gladia Solaria-1 (`gladia/solaria-1`) | Gladia (France) | cloud-api | 5.25 | 100% | Medium (0.62) | 45–68 | 42 | integration 9.1 [C] S-WS01B-016;S-WS01B-017;S-WS01B-018;S-W…; attribution 7.2 [C] S-WS01B-016;S-WS01B-017;S-WS01B-018;S-W…; accuracy 4.3 [C, AA] B-WS03-295;B-WS03-297;B-WS03-296;B-WS03… | — | https://docs.gladia.io/chapters/introduction/models.md |
| 56 | Gemini 3 Flash Preview (`google/gemini-3-flash-preview`) | Google (Google DeepMind) | cloud-api | 5.24 | 75% | Medium (0.51) | 51–64 | prov. | integration 7.3 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0…; accuracy 5.2 [B, AA] B-WS03-143;B-WS03-145;B-WS03-144; cost 5.1 [C] S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-W… | preview | https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-3-Pro-Model-Card.pdf |
| 57 | GPT-Live-Transcribe (`openai/gpt-live-transcribe`) | OpenAI | cloud-api | 5.23 | 75% | Medium (0.54) | 43–74 | prov. | integration 9.1 [C] S-WS01A-003;S-WS01A-004;S-WS01A-005;S-W…; accuracy 5.7 [B, AA] B-WS03-913;B-WS03-915;B-WS03-914; attribution 1.0 [C] S-WS01A-003;S-WS01A-005;S-WS01A-006;S-W… | — | https://developers.openai.com/api/docs/models/gpt-live-transcribe |
| 58 | Universal-Streaming English (`assemblyai/universal-streaming-english`) | AssemblyAI | cloud-api | 5.22 | 90% | High (0.69) | 44–72 | 48 | integration 7.5 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS…; latency 10.0 [B, AA] B-WS03-1460; attribution 6.0 [C] S-WS11CLOUD5A-001;S-WS11CLOUD5A-002;S-W… | deprecated: Deprecated 2026-11-17; tentative retirement 202… | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 59 | Chirp 2 (Cloud Speech-to-Text V2) (`google/chirp_2`) | Google | cloud-api | 5.14 | 100% | High (0.79) | 46–74 | 44 | integration 10.0 [C] S-WS01A-048;S-WS01A-101;S-WS01A-102;S-W…; accuracy 6.6 [A] B-WS03-1722;B-WS03-2723; attribution 4.0 [C] S-WS01A-046;S-WS01A-048;S-WS01A-101;S-W… | — | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 60 | Qwen3-ASR-Flash-Realtime (`alibaba/qwen3-asr-flash-realtime`) | Alibaba Cloud (Qwen) - China | cloud-api | 5.14 | 75% | Medium (0.54) | 48–71 | prov. | integration 7.5 [C] S-WS01B-052;S-WS01B-158;S-WS01B-163;S-W…; accuracy 6.2 [B, AA] B-WS03-859;B-WS03-861;B-WS03-860; latency 2.9 [B, AA] B-WS03-866 | deprecated: Alibaba 'Model decommissioning policy' (updated… | https://www.alibabacloud.com/help/en/model-studio/real-time-speech-recognition-user-guide |
| 61 | Cloud Speech-to-Text latest_long (V2 table name: long) (`google/latest-long`) | Google | cloud-api | 5.12 | 85% | Medium (0.60) | 44–77 | 45 | integration 9.2 [C] S-WS01A-048;S-WS09-327;S-WS11CLOUD2B-01…; attribution 7.0 [C] S-WS11CLOUD2B-009;S-WS11CLOUD2B-010;S-W…; latency 6.6 [B] B-WS03-3231;B-WS03-3232 | — | https://cloud.google.com/speech-to-text/docs/transcription-model |
| 62 | Lokutor Conv 2.0 (`lokutor/conv-2.0`) | Lokutor (Hashing Works S.L.L.… | cloud-api | 5.10 | 85% | Medium (0.60) | 50–71 | prov. | integration 8.3 [C] S-WS11CLOUD6-001;S-WS11CLOUD6-002;S-WS1…; attribution 6.0 [C] S-WS11CLOUD6-001;S-WS11CLOUD6-002;S-WS1…; accuracy 2.9 [B, AA] B-WS03-1417;B-WS03-1419;B-WS03-1418 | — | https://docs.lokutor.com/sdk/stt |
| 63 | Rev Reverb ASR (Rev.ai 'machine' transcriber) (`rev/reverb`) | Rev | cloud-api | 5.08 | 85% | Medium (0.60) | 46–75 | prov. | integration 8.3 [C] S-WS01A-070;S-WS01A-073;S-WS09-318;S-WS…; attribution 7.3 [C, AA] S-WS01A-070;S-WS01A-071;S-WS01A-072;S-W…; accuracy 2.4 [B, AA] B-WS03-482;B-WS03-484;B-WS03-483;B-WS03… | — | https://docs.rev.ai/api/asynchronous/ |
| 64 | Voxtral Small (24B, 25.07) (`mistralai/voxtral-small-24b-2507`) | Mistral AI (France) | cloud-api, local-server | 5.05 | 75% | Medium (0.45) | 54–72 | 39 | integration 7.5 [C] S-WS01B-032;S-WS01B-036;S-WS01B-037;S-W…; accuracy 5.6 [C, AA] B-WS03-213;B-WS03-123;B-WS03-122;B-WS03…; cost 3.7 [C] S-WS01B-042;S-WS01B-032;S-WS13TABT30-00… | — | https://docs.mistral.ai/llms/models/voxtral-small-25-07/llms.txt |
| 65 | Modulate Velma-2 STT Streaming English v2 (English Fast Transcription, streaming) (`modulate/velma-2-stt-streaming-english-v2`) | Modulate | cloud-api | 5.05 | 75% | Medium (0.54) | 50–72 | prov. | integration 6.2 [C] S-WS11CLOUD6-013;S-WS11CLOUD6-014;S-WS1…; accuracy 4.6 [B, AA] B-WS03-1147;B-WS03-1149;B-WS03-1148; attribution 6.0 [C] S-WS11CLOUD6-013;S-WS11CLOUD6-014;S-WS1… | deprecated: Deprecated: works unchanged until 2027-05-24, t… | https://docs.modulate.ai/get-started/stt |
| 66 | Gemini 2.5 Flash-Lite (`google/gemini-2.5-flash-lite`) | Google (Google DeepMind) | cloud-api | 5.05 | 75% | Medium (0.51) | 47–74 | prov. | integration 7.3 [C] S-WS01A-103;S-WS01A-104;S-WS11CLOUD2A-0…; cost 9.0 [C] S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-W…; accuracy 3.1 [B, AA] B-WS03-452;B-WS03-454;B-WS03-453 | — | https://aistudio.google.com/docs/deprecations.md |
| 67 | GPT-4o Transcribe (`openai/gpt-4o-transcribe`) | OpenAI | cloud-api | 5.03 | 100% | Medium (0.62) | 55–72 | 46 | integration 8.3 [C] S-WS01A-001;S-WS01A-004;S-WS01A-005;S-W…; accuracy 3.9 [C, AA] B-WS03-263;B-WS03-265;B-WS03-264;B-WS03…; robustness 6.0 [C] B-WS03-3870;B-WS03-4183;B-WS03-4296;B-W… | deprecated: OpenAI notice 2026-08-26; shutdown 2027-02-26;… | https://developers.openai.com/api/docs/deprecations |
| 68 | Voxtral Mini Transcribe 3 (`mistralai/voxtral-mini-transcribe-3-0`) | Mistral AI (France) | cloud-api | 4.99 | 75% | Medium (0.51) | 43–78 | prov. | accuracy 6.6 [B, AA] B-WS03-058;B-WS03-060;B-WS03-059; attribution 7.6 [C, AA] S-WS01B-026;S-WS01B-034;S-WS01B-036;S-W…; integration 2.2 [C] S-WS01B-027;S-WS01B-034;S-WS01B-036;S-W… | preview | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-3-0/llms.txt |
| 69 | Chirp (Cloud Speech-to-Text V2, first generation) (`google/chirp`) | Google | cloud-api | 4.88 | 75% | Medium (0.51) | 53–78 | 36 | integration 9.0 [C] S-WS01A-102;S-WS11CLOUD2B-009;S-WS11CLO…; accuracy 3.2 [B, AA] B-WS03-527;B-WS03-529;B-WS03-1851; attribution 4.0 [C] S-WS11CLOUD2B-009;S-WS11CLOUD2B-010;S-W… | — | https://cloud.google.com/speech-to-text/docs/transcription-model |
| 70 | Chirp 3: Transcription (Cloud Speech-to-Text V2) (`google/chirp_3`) | Google | cloud-api | 4.84 | 100% | High (0.72) | 54–78 | 40 | integration 9.1 [C] S-WS01A-048;S-WS01A-102;S-WS05-047;S-WS…; accuracy 4.5 [B, AA] B-WS03-341;B-WS03-343;B-WS03-342;B-WS03…; attribution 6.0 [C] S-WS01A-046;S-WS01A-047;S-WS01A-048;S-W… | — | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 71 | Yoob-ASR-Turbo v1 (`yoob/yoob-asr-turbo-v1`) | Yoob | cloud-api | 4.78 | 85% | Medium (0.60) | 60–75 | prov. | integration 5.5 [C] S-WS12ORPHA-007;S-WS12ORPHA-008;S-WS13T…; accuracy 5.1 [B, AA] B-WS03-1129;B-WS03-1131;B-WS03-1130; attribution 4.0 [C] S-WS12ORPHA-007;S-WS12ORPHA-008;S-WS12O… | — | https://app.yoob.com/public/docs/speech-to-text |
| 72 | Sprag Rhythm (`sprag/rhythm`) | Sprag | cloud-api | 4.75 | 85% | Medium (0.60) | 51–79 | prov. | integration 4.5 [C] S-WS12ORPHA-001;S-WS12ORPHA-002;S-WS12O…; attribution 6.0 [C] S-WS12ORPHA-001;S-WS12ORPHA-002;S-WS12O…; latency 7.7 [B, AA] B-WS03-1514 | — | https://sprag.ai/models/rhythm.md |
| 73 | GPT-Realtime-Whisper (`openai/gpt-realtime-whisper`) | OpenAI | cloud-api | 4.62 | 90% | High (0.69) | 63–79 | 47 | integration 9.1 [C] S-WS01A-004;S-WS01A-005;S-WS01A-007;S-W…; accuracy 4.4 [B, AA] B-WS03-1183;B-WS03-1185;B-WS03-1184;B-W…; robustness 2.3 [A] B-WS03-2833;B-WS03-2864;B-WS03-2890;B-W… | — | https://developers.openai.com/api/docs/changelog |
| 74 | StepAudio 2.5 ASR (`stepfun/stepaudio-2.5-asr`) | StepFun (Shanghai, China) | cloud-api | 4.61 | 85% | Medium (0.60) | 58–79 | prov. | integration 5.0 [C] S-WS01B-112;S-WS01B-113;S-WS01B-114;S-W…; accuracy 3.4 [B, AA] B-WS03-394;B-WS03-396;B-WS03-395;B-WS03…; cost 8.2 [C] S-WS01B-114;S-WS01B-112;S-WS01B-115 | unknown | https://platform.stepfun.ai/docs/en/guides/models/audio |
| 75 | Krisp Realtime STT for Agents v1 (`krisp/krisp-realtime-stt-agents-v1`) | Krisp | cloud-api | 4.55 | 90% | High (0.72) | 66–78 | 49 | integration 5.5 [C] S-WS11CLOUD6-023;S-WS11CLOUD6-025;S-WS1…; accuracy 4.5 [A] B-WS03-2725; latency 6.1 [B] B-WS03-3070;B-WS03-3071 | beta | https://developers-docs.krisp.ai/docs/realtime-stt |
| 76 | Voxtral Mini 4B Realtime 2602 (`mistralai/voxtral-mini-4b-realtime-2602`) | Mistral AI (France) | cloud-api, local-server, local-desktop, cloud-hosted-open-weight | 4.55 | 75% | Medium (0.54) | 66–79 | 53 | integration 6.7 [C] S-WS01B-031;S-WS01B-043;S-WS01B-044;S-W…; accuracy 4.4 [B, AA] B-WS03-1057;B-WS03-1059;B-WS03-1058;B-W…; latency 4.9 [B, AA] B-WS03-1064;B-WS03-3252;B-WS03-3253 | — | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-realtime-26-02/llms.txt |
| 77 | Saidwire Wire-1 (saidwire-en, build 2026-10-30) (`saidwire/saidwire-en-2026-10-30`) | Saidwire LLC (Kansas City, Mi… | cloud-api | 4.55 | 100% | High (0.79) | 62–79 | 50 | integration 6.7 [C] S-WS12ORPHA-018;S-WS12ORPHA-019;S-WS12O…; accuracy 3.8 [A] B-WS03-2727; latency 9.3 [B] B-WS03-3088;B-WS03-3089 | — | https://saidwire.com/llms.txt |
| 78 | Gradium Speech-to-Text (model_name "default") (`gradium/default`) | Gradium (Paris, France; Kyuta… | cloud-api | 4.54 | 100% | High (0.75) | 66–80 | 51 | integration 9.2 [C] S-WS01B-087;S-WS01B-088;S-WS01B-089;S-W…; accuracy 2.5 [B, AA] B-WS03-505;B-WS03-507;B-WS03-506;B-WS03…; attribution 4.0 [C] S-WS01B-087;S-WS01B-088;S-WS01B-089;S-W… | — | https://docs.gradium.ai/guides/speech-to-text-overview |
| 79 | Voxtral Mini Transcribe Realtime 3 (`mistralai/voxtral-mini-transcribe-realtime-3-0`) | Mistral AI (France) | cloud-api | 4.10 | 75% | Medium (0.54) | 64–81 | prov. | accuracy 6.8 [B, AA] B-WS03-751;B-WS03-753;B-WS03-752; attribution 5.0 [C] S-WS01B-026;S-WS01B-034;S-WS01B-036;S-W…; integration 2.5 [C] S-WS01B-029;S-WS01B-034;S-WS01B-041;S-W… | preview | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-realtime-3-0/llms.txt |
| 80 | StepAudio 3 ASR Max (`stepfun/stepaudio-3-asr-max`) | StepFun (Shanghai, China) | cloud-api | 3.98 | 75% | Medium (0.51) | 75–81 | prov. | accuracy 5.9 [B, AA] B-WS03-079;B-WS03-081;B-WS03-080; integration 5.0 [C] S-WS01B-111;S-WS01B-112;S-WS01B-113;S-W…; attribution 1.0 [C] S-WS01B-111;S-WS01B-112;S-WS01B-113;S-W… | unknown | https://platform.stepfun.ai/docs/en/guides/models/stepaudio-3-asr |
| 81 | Krisp Realtime STT for Humans v1 (`krisp/krisp-realtime-stt-humans-v1`) | Krisp | cloud-api | 3.90 | 90% | High (0.72) | 77–82 | 52 | integration 5.5 [C] S-WS11CLOUD6-023;S-WS11CLOUD6-024;S-WS1…; attribution 6.0 [C] S-WS11CLOUD6-023;S-WS11CLOUD6-024;S-WS1…; accuracy 2.9 [A] B-WS03-2731 | beta | https://developers-docs.krisp.ai/docs/realtime-stt |
| 82 | Alebex STT (streaming speech-to-text) (`alebex/alebex-stt-realtime`) | ALEBEX AI Corp. (Vancouver, B… | cloud-api | 3.47 | 75% | Medium (0.54) | 81–82 | prov. | accuracy 5.6 [B, AA] B-WS03-931;B-WS03-933;B-WS03-932; integration 3.8 [C] S-WS11CLOUD5B-034;S-WS11CLOUD5B-035;S-W…; attribution 1.0 [C] S-WS11CLOUD5B-034;S-WS11CLOUD5B-035;S-W… | — | https://www.alebex.ai/models-speech-to-text |

**Provisional — not ranked** (78): shown for completeness; coverage < 70%, identity leaderboard-only, or a required criterion without evidence.

| Model | Score | Coverage | Reason |
|---|---|---|---|
| Zoom Scribe v1 (HF Open ASR Leaderboard label for the Zoom Scribe API's default English model, March 2026) (`zoom/scribe_v1`) | 9.29 | 50% | verification_status leaderboard-only (identity not confirmed on an official page) |
| Vulavula Transcribe (`lelapa/vulavula-transcribe`) | 8.89 | 25% | no evidence for required criterion accuracy |
| MAI-Transcribe-2.5 (`microsoft/mai-transcribe-2.5`) | 8.72 | 65% | coverage 65% < 70% |
| Qwen-Audio 3.1 ASR Flash (sync / filetrans / streaming / message) (`alibaba/qwen-audio-3.1-asr-flash`) | 8.50 | 40% | no evidence for required criterion accuracy |
| Whisper large (v1) (`openai/whisper-large`) | 8.36 | 55% | no evidence for required criterion accuracy |
| Ink Whisper (`cartesia/ink-whisper`) | 8.20 | 35% | no evidence for required criterion accuracy |
| MOSS-Transcribe-Diarize 0.9B (`openmoss-team/moss-transcribe-diarize`) | 8.12 | 40% | no evidence for required criterion accuracy |
| Whisper medium (`openai/whisper-medium`) | 8.00 | 55% | no evidence for required criterion accuracy |
| AssemblyAI-STT-3.7-Realtime (`assemblyai/assemblyai-stt-3-7-realtime`) | 7.98 | 40% | no evidence for required criterion accuracy |
| Munsit (Arabic STT) (`cntxt/munsit`) | 7.93 | 40% | no evidence for required criterion accuracy |
| Munsit EN-AR (Arabic-English code-switching STT) (`cntxt/munsit-en-ar`) | 7.93 | 40% | no evidence for required criterion accuracy |
| NVIDIA Parakeet CTC 1.1B ASR NIM (en-US, Riva ASR set 6.0) (`nvidia/parakeet-ctc-1.1b-asr`) | 7.75 | 40% | no evidence for required criterion accuracy |
| Whisper base.en (`openai/whisper-base.en`) | 7.75 | 40% | no evidence for required criterion accuracy |
| Whisper medium.en (`openai/whisper-medium.en`) | 7.75 | 40% | no evidence for required criterion accuracy |
| Whisper small.en (`openai/whisper-small.en`) | 7.75 | 40% | no evidence for required criterion accuracy |
| Soniox STT async v6 (`soniox/stt-async-v6`) | 7.74 | 50% | no evidence for required criterion accuracy |
| Whisper (Cloudflare @cf/openai/whisper; undisclosed checkpoint - route alias, not a distinct model) (`openai/whisper`) | 7.70 | 50% | no evidence for required criterion accuracy |
| Paraformer v2 (file and realtime) (`alibaba/paraformer-v2`) | 7.62 | 50% | no evidence for required criterion accuracy |
| Fun-ASR (file, flash and realtime API) (`alibaba/fun-asr`) | 7.57 | 50% | no evidence for required criterion accuracy |
| Qwen-Audio 3.0 ASR Flash (sync / filetrans / streaming) (`alibaba/qwen-audio-3.0-asr-flash`) | 7.46 | 50% | no evidence for required criterion accuracy |
| Intron Sahara v2 (`intron/sahara-v2`) | 7.38 | 40% | no evidence for required criterion accuracy |
| Doubao speech recognition (generation and API not stated; MOSS benchmark label 'Doubao') (`bytedance/doubao`) | 7.34 | 40% | verification_status leaderboard-only (identity not confirmed on an official page) |
| Voicegain Kappa (`voicegain/kappa`) | 7.34 | 40% | no evidence for required criterion accuracy |
| Gnani Prisma v2.5 (`gnani/prisma-v2.5`) | 7.30 | 50% | no evidence for required criterion accuracy |
| Gnani Prisma v3.0 (`gnani/prisma-v3.0`) | 7.30 | 50% | no evidence for required criterion accuracy |
| PolyAI Dialog Owl 1.0 (`polyai/dialog-owl-1.0`) | 7.23 | 40% | verification_status leaderboard-only (identity not confirmed on an official page) |
| Cohere Transcribe 2 (`coherelabs/cohere-transcribe-2.0`) | 7.12 | 40% | no evidence for required criterion accuracy |
| Cohere Transcribe 2 Nano (`coherelabs/cohere-transcribe-2.0-nano`) | 7.12 | 40% | no evidence for required criterion accuracy |
| NVIDIA Nemotron 3.5 Transcribe 30B-A4B (`nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b`) | 7.01 | 65% | coverage 65% < 70% |
| Distil-Whisper distil-large-v2 (`distil-whisper/distil-large-v2`) | 7.00 | 40% | no evidence for required criterion accuracy |
| Speechmatics Oak 1 (medical multilingual) (`speechmatics/oak-1`) | 6.96 | 50% | no evidence for required criterion accuracy |
| Seed ASR 2.0 / Doubao ASR 2.0 (streaming and file) (`bytedance/seed-asr-2.0`) | 6.94 | 50% | no evidence for required criterion accuracy |
| Qwen3-ASR-0.6B (`qwen/qwen3-asr-0.6b`) | 6.94 | 65% | coverage 65% < 70% |
| Granite Speech 3.3 8B (`ibm-granite/granite-speech-3.3-8b`) | 6.77 | 65% | coverage 65% < 70% |
| Doubao ASR 1.0 (Volcengine big-model ASR 1.0; 'Doubao-ASR' in Qwen3-ASR report) (`bytedance/doubao-asr`) | 6.71 | 50% | no evidence for required criterion accuracy |
| Intron Sahara v2.5 (`intron/sahara-v2.5`) | 6.67 | 25% | no evidence for required criterion accuracy |
| Distil-Whisper distil-large-v3 (`distil-whisper/distil-large-v3`) | 6.62 | 40% | no evidence for required criterion accuracy |
| Parakeet RNNT 0.6B (English) (`nvidia/parakeet-rnnt-0.6b`) | 6.62 | 40% | no evidence for required criterion accuracy |
| Parakeet TDT 1.1B (English) (`nvidia/parakeet-tdt-1.1b`) | 6.62 | 40% | no evidence for required criterion accuracy |
| Moondream Parakeet Ultra (`moondream/parakeet-ultra`) | 6.59 | 40% | coverage 40% < 70% |
| … 38 more provisional models in `data/scoring/results.md` | | | |

**Evidence coverage by criterion (ranked models with a score):** accuracy 82/82, attribution 81/82, latency 49/82, robustness 39/82, cost 55/82, integration 82/82.

**Sensitivity.** Rank moves of ≥3 places under the H0 or stress weight sets: `google/gemini-transcribe-1` 7→10 (accuracy-heavy); `meta/muse-voice-transcribe-1.0` 8→11 (accuracy-heavy); `google/gemini-transcribe-live-1` 9→4 (accuracy-heavy); `alibaba/fun-asr-realtime-2026-02-28` 11→7 (accuracy-heavy); `zoom/zoom-scribe-en` 12→15 (accuracy-heavy); `zoom/zoom-scribe-en` 12→15 (privacy-heavy); `openai/whisper-large-v3-turbo` 15→22 (accuracy-heavy); `openai/whisper-large-v3-turbo` 15→11 (privacy-heavy); `aircaps/aircaps-live-1` 16→12 (accuracy-heavy); `aircaps/aircaps-live-1` 16→23 (privacy-heavy); `assemblyai/universal-3-5-pro` 18→26 (privacy-heavy); `mistralai/voxtral-mini-2602` 19→24 (privacy-heavy); `gladia/solaria-3` 20→23 (accuracy-heavy); `coherelabs/cohere-transcribe-03-2026` 22→17 (accuracy-heavy); `coherelabs/cohere-transcribe-03-2026` 22→17 (privacy-heavy); `microsoft/azure-transcribe` 23→20 (privacy-heavy); `soniox/stt-rt-v5` 24→32 (accuracy-heavy); `soniox/stt-rt-v5` 24→31 (privacy-heavy); `microsoft/azure-llm-speech` 25→28 (accuracy-heavy); `microsoft/azure-llm-speech` 25→21 (privacy-heavy); `assemblyai/universal-2` 26→36 (accuracy-heavy); `zoom/zoom-scribe-multilingual` 27→31 (accuracy-heavy); `cartesia/ink-2` 28→24 (accuracy-heavy); `soniox/stt-rt-v6` 29→34 (accuracy-heavy); `soniox/stt-rt-v6` 29→22 (privacy-heavy) … (+70 more). Wide Dirichlet rank ranges (p95−p5 ≥ 5): `microsoft/mai-transcribe-2` (2–12), `assemblyai/assemblyai-stt-3-7-realtime-agent` (3–8), `zoom/zoom-scribe-en-pro` (5–12), `google/gemini-transcribe-1` (5–11), `meta/muse-voice-transcribe-1.0` (6–11), `google/gemini-transcribe-live-1` (1–23), `zoom/zoom-scribe-en-pro-v2.1` (5–20), `alibaba/fun-asr-realtime-2026-02-28` (6–20), `zoom/zoom-scribe-en` (12–17), `reson8/rumble-2` (12–18), `elevenlabs/scribe_v3_live` (9–25), `openai/whisper-large-v3-turbo` (5–30), `aircaps/aircaps-live-1` (6–36), `assemblyai/universal-3-6-pro` (14–22), `assemblyai/universal-3-5-pro` (10–30), `mistralai/voxtral-mini-2602` (12–26), `gladia/solaria-3` (12–28), `nvidia/parakeet-tdt-0.6b-v2` (14–27), `coherelabs/cohere-transcribe-03-2026` (13–39), `microsoft/azure-transcribe` (18–31).
**No-AA variant** (Artificial Analysis rows removed; required by AA's data terms): rank changes of ≥3 places or loss of rank: `elevenlabs/scribe_v3` 3→provisional; `microsoft/mai-transcribe-2` 4→provisional; `zoom/zoom-scribe-en-pro` 6→9; `google/gemini-transcribe-1` 7→provisional; `meta/muse-voice-transcribe-1.0` 8→25; `google/gemini-transcribe-live-1` 9→3; `zoom/zoom-scribe-en-pro-v2.1` 10→4; `alibaba/fun-asr-realtime-2026-02-28` 11→provisional; `reson8/rumble-2` 13→7; `elevenlabs/scribe_v3_live` 14→21; `openai/whisper-large-v3-turbo` 15→6; `assemblyai/universal-3-6-pro` 17→14; `assemblyai/universal-3-5-pro` 18→13; `mistralai/voxtral-mini-2602` 19→12; `gladia/solaria-3` 20→provisional; `nvidia/parakeet-tdt-0.6b-v2` 21→8; `coherelabs/cohere-transcribe-03-2026` 22→18; `microsoft/azure-transcribe` 23→20; `soniox/stt-rt-v5` 24→30; `microsoft/azure-llm-speech` 25→provisional; `assemblyai/universal-2` 26→provisional; `zoom/zoom-scribe-multilingual` 27→23; `cartesia/ink-2` 28→31; `soniox/stt-rt-v6` 29→26; `qwen/qwen3-asr-1.7b` 30→24; `openai/whisper-large-v2` 32→15; `soniox/stt-async-v5` 33→22; `cartesia/ink-preview` 34→provisional; `amazon/transcribe` 35→28; `speechmatics/enhanced` 36→11 … (+46 more).

> Evidence marked AA: Artificial Analysis (artificialanalysis.ai). Internal decision material under AA's data terms — not for redistribution as a table and not for use in product presets without AA's written consent (see `data/scoring/wiring-decisions.md`).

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


## Appendix — Complete model-provider comparison matrix (deliverable 8)

This appendix lists every record in `data/model-catalog.json`, one row per underlying model (hosting providers are
routes, listed per model in the cloud route matrix of [09-pricing-and-licensing.md](09-pricing-and-licensing.md)).
It is generated from the catalogue, so it matches the machine-readable files exactly:
[`data/matrices/model-matrix.csv`](data/matrices/model-matrix.csv) (all columns, full text) and
[`data/model-catalog.json`](data/model-catalog.json) (all fields, sources and benchmark references).

How to read it:

- **Category** follows the report taxonomy: dedicated ASR, ASR + diarization service, audio-LLM, OS engine,
  diarization, alignment, VAD, preprocessing. Categories are never merged.
- **Openness**: `open-source` only when the weights and code licences are both OSI-approved without added conditions.
  `open-weight` means the weights can be downloaded under any other licence. `proprietary` means API-only (see
  wiring decision W16 and `data/reconcile/openness-normalisation.md`).
- **Verification**: `official-verified` means the model identity was confirmed on an official page;
  `leaderboard-only` means it is known only from a leaderboard or paper (never ranked, shown as provisional).
- **Distinct = no** marks build or route records (for example a Core ML conversion) and version-ambiguous family
  labels. They are kept for their evidence, but they are never ranked or counted separately (wiring decision W14).
- `?` means the catalogue has no value. That is unknown, not "no".

### Complete model comparison matrix

*Generated by `scripts/build_matrices.py` from `data/model-catalog.json` (catalog generated 2026-12-14). Free text is shortened; full values are in the CSV and the catalog.* 358 records; `Distinct = no` marks build/route or version-ambiguous family records that are never ranked or counted separately.

| Model id | Name | Developer | Category | Openness | Deployment | Languages | Streaming | Batch | Native diarization | Timestamps | Lifecycle | Verification | Routes | Distinct |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| advanced-media/amivoice-api | AmiVoice API (AmiVoice Cloud Platform) | Advanced Media, Inc. (J… | dedicated-asr | proprietary | cloud-api | Japanese (primary) plus Engli… | native | True | yes | word | GA | official-verified | 1 | yes |
| aircaps/aircaps-live-1 | AirCaps AI Live-1 | AirCaps AI | dedicated-asr | proprietary | cloud-api | 9: English, Spanish, French,… | native | False | no | unknown | GA | official-verified | 1 | yes |
| alebex/alebex-stt-realtime | Alebex STT (streaming speech-to-text) | ALEBEX AI Corp. (Vancou… | dedicated-asr | proprietary | cloud-api | Not published: start.language… | native | ? | no | none | GA | official-verified | 1 | yes |
| alibaba/paraformer-v2 | Paraformer v2 (file and realtime) | Alibaba Cloud (DAMO/Ton… | dedicated-asr | proprietary | cloud-api | Chinese (incl. dialects), Eng… | native | True | yes | word | GA | official-verified | 2 | yes |
| alibaba/qwen-audio-3.0-asr-flash | Qwen-Audio 3.0 ASR Flash (sync / filetr… | Alibaba Cloud (Qwen) -… | dedicated-asr | proprietary | cloud-api | Chinese varieties + ~30 other… | native | True | yes | word | GA | official-verified | 2 | yes |
| alibaba/qwen-audio-3.1-asr-flash | Qwen-Audio 3.1 ASR Flash (sync / filetr… | Alibaba Cloud (Qwen) -… | dedicated-asr | proprietary | cloud-api | Chinese (Mandarin, Cantonese,… | native | True | yes | word | GA | official-verified | 4 | yes |
| alibaba/qwen3-asr-flash | Qwen3-ASR-Flash (API) | Alibaba Cloud (Qwen) -… | dedicated-asr | proprietary | cloud-api | Chinese incl. Sichuanese, Hok… | none | True | no | word | deprecated | official-verified | 2 | yes |
| alibaba/qwen3-asr-flash-realtime | Qwen3-ASR-Flash-Realtime | Alibaba Cloud (Qwen) -… | dedicated-asr | proprietary | cloud-api | 27 language codes: zh (Mandar… | native | False | no | none | deprecated | official-verified | 1 | yes |
| alibaba/fun-asr | Fun-ASR (file, flash and realtime API) | Alibaba Cloud (Tongyi F… | dedicated-asr | proprietary | cloud-api | fun-asr / fun-asr-flash: broa… | native | True | yes | word | GA | official-verified | 3 | yes |
| alibaba/fun-asr-realtime-2026-02-28 | Fun-ASR-Realtime (snapshot 2026-02-28) | Alibaba Cloud (Tongyi L… | dedicated-asr | proprietary | cloud-api | 3: Chinese (Mandarin, Cantone… | native | False | no | word | GA | official-verified | 1 | yes |
| iic/speech_paraformer_asr_nat-zh-cn-16k-common-vocab8358-tensorflow1 | Paraformer zh-cn vocab8358 (FunASR mode… | Alibaba DAMO Academy sp… | dedicated-asr | open-weight | local-mobile, local-desktop, local-serv… | Mandarin Chinese + English (F… | none | True | no | none | unknown | official-verified | 0 | yes |
| funaudiollm/sensevoicesmall | SenseVoice Small | Alibaba Tongyi Lab (Fun… | dedicated-asr | open-weight | local-mobile, local-desktop, local-serv… | ASR language options zh, yue,… | simulated | True | no | unknown | GA | official-verified | 0 | yes |
| alphacephei/vosk-model-en-us | Vosk en-us 0.22 (large) | Alpha Cephei | dedicated-asr | open-source | local-desktop, local-server | 1 (US English; 'Accurate gene… | native | True | no | word | GA | official-verified | 0 | yes |
| alphacephei/vosk-model-small | Vosk small models (family; language and… | Alpha Cephei | dedicated-asr | open-source | local-mobile, local-desktop, local-serv… | 32 language/locale codes amon… | native | True | no | word | GA | official-verified | 0 | no |
| alphacephei/vosk-model-small-en-us-0.15 | Vosk small en-us 0.15 | Alpha Cephei | dedicated-asr | open-source | local-mobile, local-desktop | English (US); other Vosk mode… | unknown | True | no | unknown | GA | official-verified | 0 | yes |
| amazon/transcribe | Amazon Transcribe (standard; batch, str… | Amazon Web Services | dedicated-asr | proprietary | cloud-api | Language count not verified t… | native | True | yes | word | GA | official-verified | 1 | yes |
| abr-ai/niagara-19m-batch.en | Niagara 19M batch.en | Applied Brain Research… | dedicated-asr | open-weight | local-desktop, local-server | English only | none | True | no | none | research | official-verified | 0 | yes |
| abr-ai/niagara-38m-batch.en | Niagara 38M batch.en | Applied Brain Research… | dedicated-asr | open-weight | local-desktop, local-server | English only | none | True | no | none | research | official-verified | 0 | yes |
| abr-ai/niagara-84m-batch.en | Niagara 84M batch.en | Applied Brain Research… | dedicated-asr | open-weight | local-desktop, local-server | English only | none | True | no | none | research | official-verified | 0 | yes |
| abr-ai/niagara-9m-batch.en | Niagara 9M batch.en | Applied Brain Research… | dedicated-asr | open-weight | local-desktop, local-server | English only | none | True | no | none | research | official-verified | 0 | yes |
| assemblyai/assemblyai-stt-3-7 | AssemblyAI-STT-3.7 (pre-recorded) | AssemblyAI | dedicated-asr | proprietary | cloud-api | 32 languages with automatic l… | none | True | yes | word | GA | official-verified | 2 | yes |
| assemblyai/assemblyai-stt-3-7-realtime | AssemblyAI-STT-3.7-Realtime | AssemblyAI | dedicated-asr | proprietary | cloud-api | 32 languages in one stream wi… | native | False | yes | word | GA | official-verified | 2 | yes |
| assemblyai/assemblyai-stt-3-7-realtime-agent | AssemblyAI-STT-3.7-Realtime-Agent | AssemblyAI | dedicated-asr | proprietary | cloud-api, local-server | 32 languages in one stream wi… | native | False | yes | word | GA | official-verified | 2 | yes |
| assemblyai/u3-rt-pro | Universal-3 Pro Streaming (API id u3-rt… | AssemblyAI | dedicated-asr | proprietary | cloud-api | At launch (March-April 2026):… | native | False | yes | word | retired | official-verified | 1 | yes |
| assemblyai/universal-2 | Universal-2 | AssemblyAI | dedicated-asr | proprietary | cloud-api | 99 languages | none | True | yes | word | GA | official-verified | 1 | yes |
| assemblyai/universal-3-5-pro | Universal-3.5 Pro | AssemblyAI | dedicated-asr | proprietary | cloud-api | 18 languages | none | True | yes | word | deprecated | official-verified | 1 | yes |
| assemblyai/universal-3-6-pro | Universal-3.6 Pro Realtime | AssemblyAI | dedicated-asr | proprietary | cloud-api | 32 languages with native code… | native | False | yes | word | GA | official-verified | 1 | yes |
| assemblyai/universal-3-pro | Universal-3 Pro (pre-recorded) | AssemblyAI | dedicated-asr | proprietary | cloud-api | 6 at launch: English, Spanish… | none | True | yes | word | deprecated | official-verified | 1 | yes |
| assemblyai/universal-streaming-english | Universal-Streaming English | AssemblyAI | dedicated-asr | proprietary | cloud-api | English only | native | False | yes | word | deprecated | official-verified | 1 | yes |
| assemblyai/unnamed-2024-system | Universal-1 (AssemblyAI 2024 ASR system… | AssemblyAI | dedicated-asr | proprietary | ? | 4: English, Spanish, French,… | none | True | unknown | word | research | official-verified | 0 | yes |
| banafo/kroko-asr | Kroko ASR community models | Banafo (Kroko) | dedicated-asr | open-weight | local-mobile, local-desktop, browser | 10 languages shipped as commu… | native | True | no | unknown | GA | official-verified | 0 | yes |
| but-fit/dicow_v3_3_large | DiCoW v3.3 large (Diarization-Condition… | Brno University of Tech… | dedicated-asr | open-weight | local-server | ? | none | True | no | segment | research | official-verified | 0 | yes |
| but/chime9-mcorec-system | BUT CHiME-9 MCoRec system (long-context… | Brno University of Tech… | dedicated-asr | open-weight | local-server | 1 (English, MCoRec) | none | True | no | word | research | official-verified | 0 | yes |
| bytedance/doubao-asr | Doubao ASR 1.0 (Volcengine big-model AS… | ByteDance (Volcengine /… | dedicated-asr | proprietary | cloud-api | Shared 1.0/2.0 API docs: with… | native | True | yes | word | GA | official-verified | 2 | yes |
| bytedance/doubao | Doubao speech recognition (generation a… | ByteDance (Volcengine) | dedicated-asr | proprietary | cloud-api | See candidate records; MOSS e… | unknown | True | yes | unknown | unknown | leaderboard-only | 1 | yes |
| bytedance/seed-asr-2.0 | Seed ASR 2.0 / Doubao ASR 2.0 (streamin… | ByteDance Seed (China) | dedicated-asr | proprietary | cloud-api | BytePlus ASR 2.0 page: 51 lan… | native | True | yes | word | GA | official-verified | 4 | yes |
| cactus-compute/whistle | Whistle | Cactus Compute | dedicated-asr | open-source | local-mobile, local-desktop, browser | 7 (en, de, fr, es, it, nl, pl) | unknown | True | no | word | GA | official-verified | 0 | yes |
| cartesia/ink-2 | Ink 2 | Cartesia | dedicated-asr | proprietary | cloud-api | 5 languages (en, fr, hi, ja,… | native | False | unknown | unknown | GA | official-verified | 1 | yes |
| cartesia/ink-preview | Ink Preview | Cartesia | dedicated-asr | proprietary | cloud-api | 44 languages | native | False | unknown | word | preview | official-verified | 1 | yes |
| cartesia/ink-whisper | Ink Whisper | Cartesia | dedicated-asr | proprietary | cloud-api | Multilingual (extensive list;… | native | False | unknown | unknown | GA | official-verified | 1 | yes |
| cntxt/munsit-en-ar | Munsit EN-AR (Arabic-English code-switc… | CNTXT AI | dedicated-asr | proprietary | cloud-api | Arabic and English with code-… | native | True | yes | word | GA | official-verified | 1 | yes |
| cntxt/munsit | Munsit (Arabic STT) | CNTXT AI (Munsit produc… | dedicated-asr | proprietary | cloud-api | Arabic only; 25+ dialects cla… | native | True | yes | word | GA | official-verified | 1 | yes |
| coherelabs/cohere-transcribe-03-2026 | Cohere Transcribe (03-2026) | Cohere Labs | dedicated-asr | open-source | cloud-hosted-open-weight, local-desktop… | 14 (ar, de, el, en, es, fr, i… | unknown | True | no | none | GA | official-verified | 3 | yes |
| coherelabs/cohere-transcribe-2.0 | Cohere Transcribe 2 | Cohere Labs | dedicated-asr | open-source | cloud-hosted-open-weight, local-desktop… | 14 (en, fr, de, it, es, pt, e… | simulated | True | no | word | GA | official-verified | 1 | yes |
| coherelabs/cohere-transcribe-2.0-nano | Cohere Transcribe 2 Nano | Cohere Labs | dedicated-asr | open-source | cloud-hosted-open-weight, local-mobile,… | 14 (ar, de, el, en, es, fr, i… | simulated | True | no | word | GA | official-verified | 1 | yes |
| dataoceanai/dolphin-small | Dolphin small | Dataocean AI / Tsinghua… | dedicated-asr | open-source | local-desktop, local-server, browser | 40 Eastern languages + 22 Chi… | none | True | no | unknown | GA | official-verified | 0 | yes |
| elevenlabs/scribe | ElevenLabs Scribe (family label; model… | ElevenLabs | dedicated-asr | proprietary | cloud-api | 90+ languages for both scribe… | none | True | yes | word | GA | official-verified | 1 | no |
| elevenlabs/scribe_v1 | Scribe v1 | ElevenLabs | dedicated-asr | proprietary | cloud-api | 99 languages at launch (launc… | none | True | yes | word | retired | official-verified | 1 | yes |
| elevenlabs/scribe_v2 | Scribe v2 | ElevenLabs | dedicated-asr | proprietary | cloud-api | 90+ languages | none | True | yes | word | GA | official-verified | 1 | yes |
| elevenlabs/scribe_v2_realtime | Scribe v2 Realtime | ElevenLabs | dedicated-asr | proprietary | cloud-api | 90+ languages | native | False | no | word | GA | official-verified | 1 | yes |
| elevenlabs/scribe_v3 | Scribe v3 | ElevenLabs | dedicated-asr | proprietary | cloud-api | 90+ languages | none | True | yes | word | GA | official-verified | 1 | yes |
| elevenlabs/scribe_v3_live | Scribe v3 Live | ElevenLabs | dedicated-asr | proprietary | cloud-api | 90+ languages | native | False | yes | word | GA | official-verified | 1 | yes |
| espnet/owsm_ctc_v3.1_1b | OWSM-CTC v3.1 1B (medium) | ESPnet / CMU WAVLab | dedicated-asr | open-weight | local-server, local-desktop | Multilingual: 151 language to… | none | True | no | none | research | official-verified | 0 | yes |
| espnet/owsm_ctc_v4_1b | OWSM-CTC v4 1B (medium) | ESPnet / CMU WAVLab | dedicated-asr | open-weight | local-server, local-desktop | Multilingual: 151 language to… | none | True | no | none | research | official-verified | 0 | yes |
| fermionresearch/phonon-2 | Phonon-2 (Fermion Research) | Fermion Research (re-tr… | dedicated-asr | open-weight | local-mobile, local-desktop, local-serv… | English only | none | True | no | word | GA | official-verified | 0 | yes |
| fireredteam/fireredasr2-aed | FireRedASR2-AED | FireRedTeam (Xiaohongsh… | dedicated-asr | open-source | local-desktop, local-server | Mandarin, Chinese dialects/ac… | none | True | no | unknown | GA | official-verified | 0 | yes |
| fluidinference/phonon-2-coreml | Phonon-2 (Core ML, FluidAudio build) | FluidInference (Core ML… | dedicated-asr | open-weight | local-mobile, local-desktop | English only | none | True | no | unknown | GA | official-verified | 0 | no |
| fluidinference/parakeet-realtime-eou-120m-coreml | Parakeet Realtime EOU 120M v1 (Core ML,… | FluidInference (Core ML… | dedicated-asr | open-weight | local-desktop | English only | native | False | no | unknown | GA | official-verified | 0 | no |
| fluidinference/paraformer-large-zh-coreml | Paraformer-large zh (CoreML, FluidAudio… | FluidInference (CoreML… | dedicated-asr | open-weight | local-desktop | Mandarin Chinese (zh) per card | none | True | no | unknown | GA | official-verified | 0 | no |
| funasr/paraformer-zh | Paraformer-large zh (FunASR; ModelScope… | FunASR team, Alibaba (T… | dedicated-asr | open-weight | local-server, local-desktop | Mandarin Chinese with English… | none | True | no | unknown | GA | official-verified | 0 | yes |
| gladia/solaria-1 | Gladia Solaria-1 | Gladia (France) | dedicated-asr | proprietary | cloud-api | 100+ languages | native | True | yes | word | GA | official-verified | 2 | yes |
| gladia/solaria-3 | Gladia Solaria-3 | Gladia (France) | dedicated-asr | proprietary | cloud-api | Docs: EN, FR, DE, ES, IT. Pri… | none | True | yes | word | GA | official-verified | 1 | yes |
| gnani/prisma-v2.5 | Gnani Prisma v2.5 | Gnani.ai (Bengaluru, In… | dedicated-asr | proprietary | cloud-api | Same 10 as v3.0 (one language… | native | True | yes | unknown | GA | official-verified | 1 | yes |
| gnani/prisma-v3.0 | Gnani Prisma v3.0 | Gnani.ai (Bengaluru, In… | dedicated-asr | proprietary | cloud-api | 9 Indian languages + Indian E… | native | True | yes | segment | GA | official-verified | 1 | yes |
| google/chirp | Chirp (Cloud Speech-to-Text V2, first g… | Google | dedicated-asr | proprietary | cloud-api | 103 BCP-47 locales in the V2… | none | True | no | word | GA | official-verified | 1 | yes |
| google/chirp_2 | Chirp 2 (Cloud Speech-to-Text V2) | Google | dedicated-asr | proprietary | cloud-api | Multilingual (count not verif… | native | True | no | word | GA | official-verified | 1 | yes |
| google/chirp_3 | Chirp 3: Transcription (Cloud Speech-to… | Google | dedicated-asr | proprietary | cloud-api | 85+ languages/locales (releas… | native | True | yes | word | GA | official-verified | 2 | yes |
| google/gemini-3.5-transcribe | Gemini 3.5 Transcribe (+ Live variant) | Google | dedicated-asr | proprietary | cloud-api | 85+ languages with auto-detec… | native | True | yes | word | GA | official-verified | 1 | yes |
| google/gemini-transcribe-1 | Gemini Transcribe 1 | Google | dedicated-asr | proprietary | cloud-api | Up to 93 languages | none | True | yes | word | GA | official-verified | 1 | yes |
| google/gemini-transcribe-live-1 | Gemini Transcribe Live 1 | Google | dedicated-asr | proprietary | cloud-api | 88 languages | native | False | no | none | GA | official-verified | 1 | yes |
| google/latest-long | Cloud Speech-to-Text latest_long (V2 ta… | Google | dedicated-asr | proprietary | cloud-api | 63 locales, in the V1 table (… | native | True | yes | word | GA | official-verified | 2 | yes |
| google/lstm-rnnt-400kh-(internal) | Google LSTM multidomain RNN-T (~400k h… | Google | dedicated-asr | proprietary | ? | 1 (English); ~400k h training… | native | ? | no | unknown | research | official-verified | 0 | yes |
| google/speech-to-text | Cloud Speech-to-Text V1, model field un… | Google | dedicated-asr | proprietary | cloud-api | Depends on the model the serv… | native | True | yes | word | GA | official-verified | 1 | yes |
| gradium/default | Gradium Speech-to-Text (model_name "def… | Gradium (Paris, France;… | dedicated-asr | proprietary | cloud-api | 15: en, fr, de, es, pt, ar, n… | native | True | no | word | GA | official-verified | 1 | yes |
| guava/daytona-stt | Guava Daytona STT | Guava (goguava.ai) | dedicated-asr | proprietary | cloud-api | Unknown (Coval tests English… | native | ? | unknown | unknown | unknown | leaderboard-only | 1 | yes |
| distil-whisper/distil-large-v3 | Distil-Whisper distil-large-v3 | Hugging Face (distil-wh… | dedicated-asr | open-weight | cloud-hosted-open-weight | English | none | True | no | unknown | unknown | official-verified | 1 | yes |
| distil-whisper/distil-large-v3.5 | Distil-Whisper distil-large-v3.5 | Hugging Face (distil-wh… | dedicated-asr | open-source | local-desktop, local-server | 1 (English only) | simulated | True | no | segment | GA | official-verified | 0 | yes |
| distil-whisper/distil-large-v2 | Distil-Whisper distil-large-v2 | Hugging Face (distil-wh… | dedicated-asr | open-source | local-desktop, local-server, cloud-host… | 1: English only (card). The t… | none | True | no | segment | GA | official-verified | 0 | yes |
| distil-whisper/distil-small.en | Distil-Whisper distil-small.en | Hugging Face (distil-wh… | dedicated-asr | open-source | local-mobile, local-desktop, local-serv… | 1: English only (card) | none | True | no | segment | GA | official-verified | 0 | yes |
| ibm-granite/granite-speech-5.0-470m-turboctc | Granite Speech 5.0 470M TurboCTC | IBM | dedicated-asr | open-source | local-mobile, local-desktop, local-serv… | 7 (en, fr, de, es, pt, it, ja… | none | True | no | word | GA | official-verified | 0 | yes |
| ibm/watson-speech-to-text | IBM Watson Speech to Text (service defa… | IBM | dedicated-asr | proprietary | cloud-api, local-server | Default model is US English o… | native | True | yes | word | GA | official-verified | 1 | yes |
| ibm/watson-stt-lsm | IBM Watson Speech to Text - Large Speec… | IBM | dedicated-asr | proprietary | cloud-api, local-server | 8 languages / 18 locales as L… | native | True | yes | word | GA | official-verified | 1 | yes |
| iflytek/rtasr | iFLYTEK Real-time ASR (global platform) | iFLYTEK (China) | dedicated-asr | proprietary | cloud-api | CONFLICTING official statemen… | native | False | no | word | GA | official-verified | 1 | yes |
| intron/sahara-v2.5 | Intron Sahara v2.5 | Intron (Intron Health) | dedicated-asr | proprietary | cloud-api | Vendor: 63 languages in total… | unknown | ? | unknown | unknown | GA | official-verified | 1 | yes |
| intron/sahara-v2 | Intron Sahara v2 | Intron Health | dedicated-asr | proprietary | cloud-api | Vendor Sahara-v2 benchmark ta… | unknown | ? | unknown | unknown | unknown | official-verified | 1 | yes |
| ishiki-labs/ishiki-asr-1.0 | Ishiki ASR 1.0 | Ishiki Labs Inc. | dedicated-asr | open-weight | local-server | 1 (English only, per card tit… | none | True | no | unknown | GA | official-verified | 0 | yes |
| kotoba-tech/kotoba-whisper-v2.2 | Kotoba-Whisper v2.2 | Kotoba Technologies | dedicated-asr | open-source | local-desktop, local-server | Japanese | none | True | no | segment | GA | official-verified | 0 | yes |
| krisp/krisp-realtime-stt-agents-v1 | Krisp Realtime STT for Agents v1 | Krisp | dedicated-asr | proprietary | cloud-api | 10: English, German, Spanish,… | native | False | no | word | beta | official-verified | 1 | yes |
| krisp/krisp-realtime-stt-humans-v1 | Krisp Realtime STT for Humans v1 | Krisp | dedicated-asr | proprietary | cloud-api | 10: English, German, Spanish,… | native | False | yes | word | beta | official-verified | 1 | yes |
| kyutai/stt-1b-en_fr | Kyutai STT 1B (en/fr) | Kyutai | dedicated-asr | open-weight | local-mobile, local-desktop, local-serv… | 2 (English, French) | native | True | no | word | GA | official-verified | 0 | yes |
| kyutai/stt-2.6b-en | Kyutai STT 2.6B (en) | Kyutai | dedicated-asr | open-weight | local-desktop, local-server | English | native | True | no | word | GA | official-verified | 0 | yes |
| lelapa/vulavula-transcribe | Vulavula Transcribe | Lelapa AI (South Africa) | dedicated-asr | proprietary | cloud-api | isiZulu, Sesotho, Afrikaans,… | native | True | unknown | unknown | GA | official-verified | 1 | yes |
| lokutor/conv-2.0 | Lokutor Conv 2.0 | Lokutor (Hashing Works… | dedicated-asr | proprietary | cloud-api | 9 with one model: English, Sp… | native | True | yes | word | GA | official-verified | 1 | yes |
| meta/muse-voice-transcribe-1.0 | Muse Voice Transcribe 1.0 | Meta | dedicated-asr | proprietary | cloud-api | 25 languages with code-switch… | native | True | yes | segment | GA | official-verified | 3 | yes |
| facebook/mms-1b-all | MMS-1B-all | Meta AI | dedicated-asr | open-weight | local-desktop, local-server | 158 language tags in Hub meta… | none | True | no | unknown | GA | official-verified | 0 | yes |
| facebook/data2vec-audio-base-960h | data2vec Audio Base, fine-tuned on Libr… | Meta AI (FAIR) | dedicated-asr | open-source | local-desktop, local-server | 1 (English only). Fine-tuned… | none | True | no | word | research | official-verified | 0 | yes |
| facebook/data2vec-audio-large-960h | data2vec Audio Large, fine-tuned on Lib… | Meta AI (FAIR) | dedicated-asr | open-source | local-desktop, local-server | 1 (English only). Fine-tuned… | none | True | no | word | research | official-verified | 0 | yes |
| facebook/hubert-large-ls960-ft | HuBERT Large, fine-tuned on LibriSpeech… | Meta AI (FAIR) | dedicated-asr | open-source | local-desktop, local-server | 1 (English only). Fine-tuned… | none | True | no | word | research | official-verified | 0 | yes |
| facebook/hubert-xlarge-ls960-ft | HuBERT X-Large, fine-tuned on LibriSpee… | Meta AI (FAIR) | dedicated-asr | open-source | local-desktop, local-server | 1 (English only). Fine-tuned… | none | True | no | word | research | official-verified | 0 | yes |
| facebook/mms-1b-fl102 | MMS-1B:FL102 (Massively Multilingual Sp… | Meta AI (FAIR) | dedicated-asr | open-weight | local-desktop, local-server | 102 (FLEURS languages, ISO 63… | none | True | no | word | research | official-verified | 0 | yes |
| facebook/wav2vec2-base-960h | wav2vec 2.0 Base, fine-tuned on LibriSp… | Meta AI (FAIR) | dedicated-asr | open-source | local-desktop, local-server | 1 (English only). Fine-tuned… | none | True | no | word | research | official-verified | 0 | yes |
| facebook/wav2vec2-conformer-rel-pos-large-960h-ft | wav2vec 2.0 Conformer Large (relative p… | Meta AI (FAIR) | dedicated-asr | open-source | local-desktop, local-server | 1 (English only). Fine-tuned… | none | True | no | word | research | official-verified | 0 | yes |
| facebook/wav2vec2-conformer-rope-large-960h-ft | wav2vec 2.0 Conformer Large (rotary pos… | Meta AI (FAIR) | dedicated-asr | open-source | local-desktop, local-server | 1 (English only). Fine-tuned… | none | True | no | word | research | official-verified | 0 | yes |
| facebook/wav2vec2-large | wav2vec 2.0 Large (LibriSpeech 960h aud… | Meta AI (FAIR) | dedicated-asr | open-source | local-desktop, local-server | English audio pre-training (L… | none | True | no | none | research | official-verified | 0 | yes |
| facebook/wav2vec2-large-960h | wav2vec 2.0 Large (LibriSpeech pre-trai… | Meta AI (FAIR) | dedicated-asr | open-source | local-desktop, local-server | 1 (English only). Fine-tuned… | none | True | no | word | research | official-verified | 0 | yes |
| facebook/wav2vec2-large-960h-lv60-self | wav2vec 2.0 Large (LV-60) + Self-Traini… | Meta AI (FAIR) | dedicated-asr | open-source | local-desktop, local-server | 1 (English only). Fine-tuned… | none | True | no | word | research | official-verified | 0 | yes |
| facebook/wav2vec2-large-robust-ft-libri-960h | wav2vec 2.0 Large Robust (LV-60 + Commo… | Meta AI (FAIR) | dedicated-asr | open-source | local-desktop, local-server | 1 (English only). Pre-trained… | none | True | no | word | research | official-verified | 0 | yes |
| hf-audio/omniasr-ctc-300m-v2 | Omnilingual ASR CTC 300M v2 (Transforme… | Meta AI (HF conversion… | dedicated-asr | open-source | local-desktop, local-server | 1,600+ | none | True | no | unknown | GA | official-verified | 0 | yes |
| hf-audio/omniasr-ctc-7b-v2 | Omnilingual ASR CTC 7B v2 (Transformers) | Meta AI (Omnilingual AS… | dedicated-asr | open-source | local-desktop, local-server | 1,600+ (card); 1,648 language… | none | True | no | unknown | GA | official-verified | 0 | yes |
| facebook/seamless-m4t-v2-large | SeamlessM4T v2 Large | Meta AI (Seamless Commu… | dedicated-asr | open-weight | local-desktop, local-server | 101 speech-input languages, 9… | none | True | no | unknown | research | official-verified | 0 | yes |
| microsoft/azure-transcribe | Azure Speech standard speech-to-text ('… | Microsoft | dedicated-asr | proprietary | cloud-api, local-server | 100+ locales (fetch-tool tall… | native | True | yes | word | GA | official-verified | 1 | yes |
| microsoft/mai-transcribe-1.5 | MAI-Transcribe-1.5 | Microsoft (Microsoft AI) | dedicated-asr | proprietary | cloud-api | 43 (Foundry catalog): 25 carr… | unknown | True | unknown | unknown | preview | official-verified | 1 | yes |
| microsoft/mai-transcribe-2 | MAI-Transcribe-2 | Microsoft (Microsoft AI) | dedicated-asr | proprietary | cloud-api | 60 languages (multilingual by… | none | True | yes | word | unknown | official-verified | 1 | yes |
| microsoft/mai-transcribe-2-streaming | MAI-Transcribe-2-Streaming | Microsoft (Microsoft AI) | dedicated-asr | proprietary | cloud-api | 60 languages, multilingual au… | native | False | no | none | preview | official-verified | 1 | yes |
| microsoft/mai-transcribe-2.5 | MAI-Transcribe-2.5 | Microsoft (Microsoft AI) | dedicated-asr | proprietary | cloud-api | 65 languages (adds cy, hr, jv… | none | True | yes | word | unknown | official-verified | 1 | yes |
| libricss/hybrid-asr-baseline-2020 | LibriCSS hybrid ASR evaluation system (… | Microsoft (Zhuo Chen, T… | dedicated-asr | open-weight | local-server | 1 (English; trained on LibriS… | none | True | no | word | research | official-verified | 0 | yes |
| minimax/asr-1.0 | MiniMax ASR | MiniMax (China-headquar… | dedicated-asr | proprietary | cloud-api | 20 language tags: zh, yue, ja… | simulated | True | yes | segment | GA | official-verified | 1 | yes |
| mistralai/voxtral-mini-2602 | Voxtral Mini Transcribe 2 | Mistral AI (France) | dedicated-asr | proprietary | cloud-api | 13 languages (blog) | none | True | yes | word | deprecated | official-verified | 1 | yes |
| mistralai/voxtral-mini-4b-realtime-2602 | Voxtral Mini 4B Realtime 2602 | Mistral AI (France) | dedicated-asr | open-weight | cloud-api, local-server, local-desktop,… | 13 (en, fr, es, de, ru, zh, j… | native | True | no | unknown | GA | official-verified | 4 | yes |
| mistralai/voxtral-mini-transcribe-3-0 | Voxtral Mini Transcribe 3 | Mistral AI (France) | dedicated-asr | proprietary | cloud-api | 53 languages for file transcr… | none | True | yes | segment | preview | official-verified | 1 | yes |
| mistralai/voxtral-mini-transcribe-realtime-3-0 | Voxtral Mini Transcribe Realtime 3 | Mistral AI (France) | dedicated-asr | proprietary | cloud-api | 45 languages and dialects (re… | native | False | yes | segment | preview | official-verified | 1 | yes |
| mistralai/voxtral-small-transcribe-3-0 | Voxtral Small Transcribe 3 | Mistral AI (France) | dedicated-asr | proprietary | cloud-api | 53 languages (same list as Mi… | none | True | yes | segment | preview | official-verified | 1 | yes |
| modulate/velma-2-stt-batch-english-vfast | Modulate Velma-2 STT Batch English VFas… | Modulate | dedicated-asr | proprietary | cloud-api | English only (no language par… | none | True | yes | word | deprecated | official-verified | 1 | yes |
| modulate/velma-2-stt-streaming-english-v2 | Modulate Velma-2 STT Streaming English… | Modulate | dedicated-asr | proprietary | cloud-api | English only (no language par… | native | False | yes | word | deprecated | official-verified | 1 | yes |
| moondream/parakeet-ultra | Moondream Parakeet Ultra | Moondream | dedicated-asr | open-weight | cloud-hosted-open-weight, local-server,… | 25 European languages (same s… | unknown | True | no | word | GA | official-verified | 1 | yes |
| moondream/parakeet-redux | Moondream Parakeet Redux (1.58-bit tern… | Moondream (M87 Labs), d… | dedicated-asr | open-weight | local-desktop, local-server | 25 European languages (same a… | simulated | True | no | word | GA | official-verified | 0 | yes |
| moonshine-ai/moonshine-base | Moonshine Base (v1, English) | Moonshine AI (formerly… | dedicated-asr | open-source | local-mobile, local-desktop, local-serv… | English only (this checkpoint) | simulated | True | no | word | GA | official-verified | 0 | yes |
| moonshine-ai/moonshine-tiny | Moonshine Tiny (v1, English) | Moonshine AI (formerly… | dedicated-asr | open-source | local-mobile, local-desktop, local-serv… | English only (this checkpoint) | simulated | True | no | word | GA | official-verified | 0 | yes |
| usefulsensors/moonshine-streaming | Moonshine Streaming (family repo; size… | Moonshine AI (formerly… | dedicated-asr | open-source | local-mobile, local-desktop, browser | Not stated in this repo (no c… | native | True | no | unknown | unknown | official-verified | 0 | no |
| moonshine-ai/moonshine-streaming-medium | Moonshine Streaming Medium | Moonshine AI (Useful Se… | dedicated-asr | open-source | local-mobile, local-desktop, browser | English | native | True | no | unknown | GA | official-verified | 0 | yes |
| moonshine-ai/moonshine-streaming-small | Moonshine Streaming Small | Moonshine AI (Useful Se… | dedicated-asr | open-source | local-mobile, local-desktop, browser | English (this checkpoint); sm… | native | True | no | unknown | GA | official-verified | 0 | yes |
| moonshine-ai/moonshine-streaming-tiny | Moonshine Streaming Tiny | Moonshine AI (Useful Se… | dedicated-asr | open-source | local-mobile, local-desktop, browser | English (this checkpoint); ti… | native | True | no | unknown | GA | official-verified | 0 | yes |
| nari/qwen3-asr-fast | Nari Labs Qwen3-ASR Fast (hosted, qwen3… | Nari Labs (serving); un… | dedicated-asr | open-weight | cloud-hosted-open-weight | 30 language codes accepted by… | native | False | no | word | GA | official-verified | 1 | yes |
| naver/clova-speech | NAVER CLOVA Speech | NAVER Cloud (South Kore… | dedicated-asr | proprietary | cloud-api | Long-form: Korean, English, J… | native | True | yes | word | GA | official-verified | 1 | yes |
| nvidia/canary-180m-flash | Canary 180M Flash | NVIDIA | dedicated-asr | open-weight | local-desktop, local-server | 4 (en, de, fr, es) + translat… | none | True | no | word | GA | official-verified | 0 | yes |
| nvidia/canary-1b | Canary 1B (multilingual) | NVIDIA | dedicated-asr | open-weight | cloud-hosted-open-weight, local-server | en, de, es, fr (Hub API; ASR… | none | True | no | unknown | retired | official-verified | 1 | yes |
| nvidia/canary-1b-v2 | Canary 1B v2 | NVIDIA | dedicated-asr | open-weight | local-desktop, local-server | 25 European languages ASR; sp… | none | True | no | word | GA | official-verified | 0 | yes |
| nvidia/multitalker-parakeet-streaming-0.6b-v1 | Multitalker Parakeet Streaming 0.6B v1 | NVIDIA | dedicated-asr | open-weight | local-server, local-desktop | 1 (English; not stated explic… | native | True | no | segment | GA | official-verified | 0 | yes |
| nvidia/nemotron-3.5-asr-streaming-0.6b | NVIDIA Nemotron 3.5 ASR Streaming 0.6B… | NVIDIA | dedicated-asr | open-weight | cloud-hosted-open-weight, local-desktop… | 40 language-locales: 19 trans… | native | True | no | unknown | GA | official-verified | 2 | yes |
| nvidia/nemotron-speech-streaming-en-0.6b | NVIDIA Nemotron Speech Streaming EN 0.6… | NVIDIA | dedicated-asr | open-weight | cloud-hosted-open-weight, local-desktop… | English (en-US) | native | True | no | unknown | GA | official-verified | 2 | yes |
| nvidia/parakeet-ctc-1.1b | Parakeet CTC 1.1B (English; HF checkpoi… | NVIDIA | dedicated-asr | open-weight | local-server | English (en-US) | none | True | no | unknown | GA | official-verified | 0 | yes |
| nvidia/parakeet-ctc-1.1b-asr | NVIDIA Parakeet CTC 1.1B ASR NIM (en-US… | NVIDIA | dedicated-asr | open-weight | cloud-hosted-open-weight, local-server | English (en-US) | native | True | no | word | GA | official-verified | 2 | yes |
| nvidia/parakeet-tdt-0.6b-v2 | Parakeet TDT 0.6B v2 (English) | NVIDIA | dedicated-asr | open-weight | cloud-hosted-open-weight, local-server,… | English | none | True | no | word | GA | official-verified | 2 | yes |
| nvidia/parakeet-tdt-0.6b-v3 | Parakeet TDT 0.6B v3 | NVIDIA | dedicated-asr | open-weight | cloud-hosted-open-weight, local-mobile,… | 25 European languages (bg, hr… | simulated | True | no | word | GA | official-verified | 3 | yes |
| nvidia/parakeet_realtime_eou_120m-v1 | Parakeet Realtime EOU 120M v1 | NVIDIA | dedicated-asr | open-weight | local-server | English only | native | True | no | unknown | GA | official-verified | 0 | yes |
| nvidia/stt_en_conformer_ctc_large | NVIDIA NeMo Conformer-CTC Large (en-US) | NVIDIA (NeMo team) | dedicated-asr | open-weight | local-desktop, local-server | 1 (English, en-US; lowercase… | none | True | no | unknown | GA | official-verified | 0 | yes |
| nvidia/stt_en_conformer_ctc_small | NVIDIA NeMo Conformer-CTC Small (en-US) | NVIDIA (NeMo team) | dedicated-asr | open-weight | local-desktop, local-server | 1 (English, en-US; lowercase… | none | True | no | unknown | GA | official-verified | 0 | yes |
| nvidia/stt_en_fastconformer_ctc_large | NVIDIA NeMo FastConformer-CTC Large (en) | NVIDIA (NeMo team) | dedicated-asr | open-weight | local-desktop, local-server | 1 (English; lowercase letters) | none | True | no | unknown | GA | official-verified | 0 | yes |
| nvidia/stt_en_fastconformer_transducer_large | NVIDIA NeMo FastConformer-Transducer La… | NVIDIA (NeMo team) | dedicated-asr | open-weight | local-desktop, local-server | 1 (English; lowercase letters) | none | True | no | unknown | GA | official-verified | 0 | yes |
| nvidia/parakeet-ctc-0.6b | Parakeet CTC 0.6B (English) | NVIDIA (NeMo team, join… | dedicated-asr | open-weight | local-desktop, local-server, cloud-host… | 1 (English); outputs lower-ca… | none | True | no | unknown | GA | official-verified | 1 | yes |
| nvidia/parakeet-rnnt-0.6b | Parakeet RNNT 0.6B (English) | NVIDIA (NeMo team, join… | dedicated-asr | open-weight | local-desktop, local-server, cloud-host… | 1 (English); outputs lower-ca… | none | True | no | unknown | GA | official-verified | 1 | yes |
| nvidia/parakeet-tdt-1.1b | Parakeet TDT 1.1B (English) | NVIDIA (NeMo team, join… | dedicated-asr | open-weight | local-desktop, local-server, cloud-host… | 1 (English); outputs lower-ca… | none | True | no | unknown | GA | official-verified | 1 | yes |
| nvidia/parakeet-tdt_ctc-110m | Parakeet TDT-CTC 110M PnC (English) | NVIDIA (NeMo team, join… | dedicated-asr | open-weight | local-desktop, local-server, cloud-host… | 1 (English) with punctuation… | none | True | no | unknown | GA | official-verified | 1 | yes |
| nvidia/canary-1b-flash | Canary 1B Flash | NVIDIA (NeMo) | dedicated-asr | open-weight | local-desktop, local-server | 4 for ASR (en, de, fr, es) +… | none | True | no | word | GA | official-verified | 0 | yes |
| nvidia/parakeet-unified-en-0.6b | Parakeet Unified EN 0.6B | NVIDIA (NeMo) | dedicated-asr | open-weight | local-desktop, local-server | 1 (English, en-US), with punc… | native | True | no | unknown | GA | official-verified | 0 | yes |
| nvidia/parakeet-rnnt-1.1b | Parakeet RNNT 1.1B | NVIDIA + Suno.ai | dedicated-asr | open-weight | cloud-hosted-open-weight | English | none | True | no | unknown | unknown | official-verified | 1 | yes |
| nyralabs/crisperwhisper | CrisperWhisper (v1) | Nyra Health | dedicated-asr | open-weight | local-desktop, local-server | 2 (English, German) for v1; 2… | none | True | no | word | deprecated | official-verified | 0 | yes |
| openai/gpt-4o-mini-transcribe | GPT-4o mini Transcribe | OpenAI | dedicated-asr | proprietary | cloud-api | Not published | native | True | no | none | deprecated | official-verified | 2 | yes |
| openai/gpt-4o-transcribe | GPT-4o Transcribe | OpenAI | dedicated-asr | proprietary | cloud-api | Count not published for this… | native | True | no | none | deprecated | official-verified | 2 | yes |
| openai/gpt-live-transcribe | GPT-Live-Transcribe | OpenAI | dedicated-asr | proprietary | cloud-api | Count not published; `transcr… | native | False | no | none | GA | official-verified | 2 | yes |
| openai/gpt-realtime-whisper | GPT-Realtime-Whisper | OpenAI | dedicated-asr | proprietary | cloud-api | Not specified | native | False | no | none | GA | official-verified | 2 | yes |
| openai/gpt-transcribe | GPT-Transcribe | OpenAI | dedicated-asr | proprietary | cloud-api | Count not published. Accepts… | native | True | no | none | GA | official-verified | 2 | yes |
| openai/whisper | Whisper (Cloudflare @cf/openai/whisper;… | OpenAI | dedicated-asr | open-weight | cloud-hosted-open-weight | Multilingual (host descriptio… | none | True | no | word | unknown | official-verified | 1 | yes |
| openai/whisper-base | Whisper base | OpenAI | dedicated-asr | open-source | cloud-hosted-open-weight, local-mobile,… | Multilingual: 99 language tag… | simulated | True | no | word | GA | official-verified | 2 | yes |
| openai/whisper-base.en | Whisper base.en | OpenAI | dedicated-asr | open-source | cloud-hosted-open-weight, local-mobile,… | English only (English-only mo… | simulated | True | no | word | GA | official-verified | 1 | yes |
| openai/whisper-large | Whisper large (v1) | OpenAI | dedicated-asr | open-source | cloud-hosted-open-weight, local-desktop… | Multilingual: 99 language tag… | simulated | True | no | word | GA | official-verified | 2 | yes |
| openai/whisper-large-v2 | Whisper large-v2 (OpenAI API whisper-1) | OpenAI | dedicated-asr | open-source | cloud-api, cloud-hosted-open-weight, lo… | 99 (HF card language metadata… | none | True | no | word | GA | official-verified | 6 | yes |
| openai/whisper-large-v3 | Whisper large-v3 | OpenAI | dedicated-asr | open-source | cloud-hosted-open-weight, local-desktop… | 99 (card language list); card… | simulated | True | no | word | GA | official-verified | 14 | yes |
| openai/whisper-large-v3-turbo | Whisper large-v3-turbo | OpenAI | dedicated-asr | open-source | cloud-hosted-open-weight, local-mobile,… | 99 (HF card language metadata… | simulated | True | no | word | GA | official-verified | 9 | yes |
| openai/whisper-medium | Whisper medium | OpenAI | dedicated-asr | open-source | cloud-hosted-open-weight, local-mobile,… | Multilingual: 99 language tag… | simulated | True | no | word | GA | official-verified | 3 | yes |
| openai/whisper-medium.en | Whisper medium.en | OpenAI | dedicated-asr | open-source | cloud-hosted-open-weight, local-mobile,… | English only (English-only mo… | simulated | True | no | word | GA | official-verified | 1 | yes |
| openai/whisper-small | Whisper small | OpenAI | dedicated-asr | open-source | local-mobile, local-desktop, browser | 99 | simulated | True | no | segment | GA | official-verified | 0 | yes |
| openai/whisper-small.en | Whisper small.en | OpenAI | dedicated-asr | open-source | cloud-hosted-open-weight, local-mobile,… | English only (English-only mo… | simulated | True | no | word | GA | official-verified | 1 | yes |
| openai/whisper-tiny | Whisper tiny | OpenAI | dedicated-asr | open-source | cloud-hosted-open-weight, local-mobile,… | Multilingual: 99 language tag… | simulated | True | no | word | GA | official-verified | 3 | yes |
| openai/whisper-tiny.en | Whisper tiny.en | OpenAI | dedicated-asr | open-weight | cloud-hosted-open-weight | English only | none | True | no | word | retired | official-verified | 1 | yes |
| pfluo/k2fsa-zipformer-chinese-english-mixed | k2-fsa Streaming Zipformer Chinese-Engl… | pfluo (community contri… | dedicated-asr | open-source | local-mobile, local-desktop, local-serv… | Mandarin Chinese + English (m… | native | True | no | unknown | unknown | official-verified | 0 | yes |
| picovoice/cheetah | Picovoice Cheetah Streaming Speech-to-T… | Picovoice | dedicated-asr | proprietary | local-mobile, local-desktop, browser | 9 per official docs (English,… | native | False | no | word | GA | official-verified | 0 | yes |
| picovoice/leopard | Picovoice Leopard (proprietary on-devic… | Picovoice | dedicated-asr | proprietary | local-mobile, local-desktop, browser | 8 (en, fr, de, it, ja, ko, pt… | none | True | yes | word | GA | official-verified | 0 | yes |
| polyai/dialog-owl-1.0 | PolyAI Dialog Owl 1.0 | PolyAI | dedicated-asr | proprietary | cloud-api | Unknown | native | ? | unknown | unknown | unknown | leaderboard-only | 1 | yes |
| k2-fsa/zipformer-streaming-(qualcomm/zipformer) | Streaming Zipformer zh-en (Qualcomm AI… | Qualcomm AI Hub (export… | dedicated-asr | open-weight | local-mobile, local-desktop | Chinese (Mandarin) + English… | native | False | no | unknown | GA | official-verified | 0 | no |
| reazon-research/reazonspeech-k2-v2 | ReazonSpeech k2 v2 | Reazon Holdings | dedicated-asr | open-source | local-mobile, local-desktop, browser | Japanese | none | True | no | unknown | GA | official-verified | 0 | yes |
| reson8/resonant-1 | Resonant-1 | Reson8 (Resonate Labs B… | dedicated-asr | proprietary | cloud-api | 10: Dutch, English, French, F… | native | True | yes | word | deprecated | official-verified | 3 | yes |
| reson8/rumble-2 | Rumble-2 | Reson8 (Resonate Labs B… | dedicated-asr | proprietary | cloud-api, local-server | 56 (Models/Languages docs; ho… | native | True | yes | word | GA | official-verified | 3 | yes |
| rtzr/whisper | RTZR Whisper (Korean fine-tuned, multil… | ReturnZero Inc. (Korea) | dedicated-asr | proprietary | cloud-api | Multilingual; language requir… | native | True | yes | word | GA | official-verified | 1 | yes |
| rtzr/sommers | RTZR Sommers STT | ReturnZero Inc. (Seoul,… | dedicated-asr | proprietary | cloud-api | Korean, Japanese | native | True | yes | word | GA | official-verified | 1 | yes |
| rev/reverb | Rev Reverb ASR (Rev.ai 'machine' transc… | Rev | dedicated-asr | proprietary | cloud-api | transcriber=machine (Reverb):… | native | True | yes | word | GA | official-verified | 1 | yes |
| rev/fusion | Rev AI 'fusion' transcriber (Whisper Fu… | Rev (Rev AI) | dedicated-asr | proprietary | cloud-api | Not stated officially for 'fu… | none | True | unknown | unknown | deprecated | official-verified | 1 | yes |
| reverie/stt | Reverie Speech-to-Text (File, Batch, St… | Reverie Language Techno… | dedicated-asr | proprietary | cloud-api | Indian English, hi, bn, gu, k… | native | True | unknown | unknown | GA | official-verified | 1 | yes |
| rime/stt | Rime STT (Rime speech-to-text) | Rime Labs | dedicated-asr | proprietary | cloud-api | 13 since 2026-11-26: ar, nl,… | native | True | no | none | GA | official-verified | 1 | yes |
| saidwire/saidwire-en-2026-10-30 | Saidwire Wire-1 (saidwire-en, build 202… | Saidwire LLC (Kansas Ci… | dedicated-asr | proprietary | cloud-api | English only (US, UK and othe… | native | True | no | unknown | GA | official-verified | 1 | yes |
| ai-sage/gigaam-multilingual-v2 | GigaAM Multilingual v2 | SberDevices (ai-sage) | dedicated-asr | open-source | local-desktop, local-server | 21 (ru, en, kk, ky, uz, be, f… | native | True | no | unknown | GA | official-verified | 0 | yes |
| ai-sage/gigaam-v4 | GigaAM-v4 | SberDevices (ai-sage) | dedicated-asr | open-source | local-desktop, local-server | 2 (Russian, English) | native | True | no | unknown | GA | official-verified | 0 | yes |
| smallest/pulse-pro | Pulse Pro | Smallest AI (Smallest,… | dedicated-asr | proprietary | cloud-api | English only | none | True | unknown | word | GA | official-verified | 1 | yes |
| smallest/pulse | Pulse STT | Smallest AI (Smallest,… | dedicated-asr | proprietary | cloud-api | Streaming: 21 codes (en, hi,… | native | True | yes | word | GA | official-verified | 1 | yes |
| soniox/stt-async-v5 | Soniox stt-async-v5 (v5 async generatio… | Soniox | dedicated-asr | proprietary | cloud-api | ? | none | True | yes | word | deprecated | official-verified | 1 | yes |
| soniox/stt-async-v6 | Soniox STT async v6 | Soniox | dedicated-asr | proprietary | cloud-api | 60+ languages | none | True | yes | word | GA | official-verified | 1 | yes |
| soniox/stt-rt-v4 | Soniox STT real-time v4 ('Soniox v4 Rea… | Soniox | dedicated-asr | proprietary | cloud-api | 60+ (v4 changelog: 'high accu… | native | False | yes | word | retired | official-verified | 2 | yes |
| soniox/stt-rt-v5 | Soniox STT real-time v5 | Soniox | dedicated-asr | proprietary | cloud-api | 60+ (Soniox STT overview; v5… | native | False | yes | word | deprecated | official-verified | 1 | yes |
| soniox/stt-rt-v6 | Soniox STT real-time v6 | Soniox | dedicated-asr | proprietary | cloud-api | 60+ languages | native | False | yes | word | GA | official-verified | 1 | yes |
| soundsgoodai/zipformer-cr-ctc-transducer-xl-290m | Zipformer CR-CTC Transducer XL 290M (So… | SoundsGood AI | dedicated-asr | open-weight | local-server | English only | none | True | no | unknown | GA | official-verified | 0 | yes |
| soundsgoodai/zipformer-transducer-xl-290m | Zipformer Transducer XL 290M (SoundsGoo… | SoundsGood AI | dedicated-asr | open-weight | local-server | English only | none | True | no | unknown | GA | official-verified | 0 | yes |
| speechbrain/asr-conformer-loquacious | SpeechBrain Conformer (Loquacious Set /… | SpeechBrain (contributi… | dedicated-asr | open-source | local-server, local-desktop | English only | none | True | no | unknown | research | official-verified | 0 | yes |
| speechbrain/asr-wav2vec2-librispeech | SpeechBrain wav2vec 2.0 + CTC (LibriSpe… | SpeechBrain project (Su… | dedicated-asr | open-source | local-desktop, local-server | 1 (English only; LibriSpeech… | none | True | no | unknown | research | official-verified | 0 | yes |
| speechmatics/enhanced | Speechmatics Enhanced | Speechmatics (UK) | dedicated-asr | proprietary | cloud-api, local-server | 55 individual languages + bil… | native | True | yes | word | GA | official-verified | 2 | yes |
| speechmatics/linden-1 | Speechmatics Linden 1 (Agent STT) | Speechmatics (UK) | dedicated-asr | proprietary | cloud-api | Same languages as Speechmatic… | native | False | yes | segment | unknown | official-verified | 1 | yes |
| speechmatics/melia-1 | Speechmatics Melia 1 | Speechmatics (UK) | dedicated-asr | proprietary | cloud-api | 55+ languages, automatic mult… | native | True | yes | word | unknown | official-verified | 1 | yes |
| speechmatics/oak-1 | Speechmatics Oak 1 (medical multilingua… | Speechmatics (UK) | dedicated-asr | proprietary | cloud-api | Same individual languages as… | native | True | yes | word | unknown | official-verified | 1 | yes |
| speechmatics/standard | Speechmatics Standard | Speechmatics (UK) | dedicated-asr | proprietary | cloud-api, local-server | Same as Enhanced: 55 individu… | native | True | yes | word | GA | official-verified | 2 | yes |
| sprag/rhythm | Sprag Rhythm | Sprag | dedicated-asr | proprietary | cloud-api | 30 languages plus 22 Chinese… | native | True | yes | word | GA | official-verified | 1 | yes |
| stepfun/stepaudio-2.5-asr | StepAudio 2.5 ASR | StepFun (Shanghai, Chin… | dedicated-asr | proprietary | cloud-api | Chinese and English | native | True | no | word | unknown | official-verified | 2 | yes |
| stepfun/stepaudio-3-asr-max | StepAudio 3 ASR Max | StepFun (Shanghai, Chin… | dedicated-asr | proprietary | cloud-api | zh, en (default en); ja, ko,… | simulated | True | no | unknown | unknown | official-verified | 1 | yes |
| tencent/16k_multi_lang | Tencent Cloud ASR large-model multiling… | Tencent (China) | dedicated-asr | proprietary | cloud-api | 15 languages: English, Japane… | native | True | no | word | GA | official-verified | 1 | yes |
| tencent/16k_zh_large | Tencent Cloud ASR large-model engine (1… | Tencent (China) | dedicated-asr | proprietary | cloud-api | Mandarin, Chinese dialects an… | native | True | yes | word | GA | official-verified | 1 | yes |
| thestageai/thewhisper-large-v3-turbo | TheWhisper Large V3 Turbo | TheStage AI | dedicated-asr | open-weight | local-mobile, local-desktop, local-serv… | 39 language tags; FLEURS 39-l… | simulated | True | no | word | GA | official-verified | 0 | yes |
| ustc-nercslip/chime9-mcorec-system | USTC-NERCSLIP CHiME-9 MCoRec system (AV… | University of Science a… | dedicated-asr | ? | ? | 1 (English, MCoRec) | none | True | no | segment | research | official-verified | 0 | yes |
| voicegain/kappa | Voicegain Kappa | Voicegain | dedicated-asr | proprietary | cloud-api | Not verified | native | False | yes | unknown | GA | official-verified | 1 | yes |
| voicegain/omega | Voicegain Omega | Voicegain | dedicated-asr | proprietary | cloud-api | 6 (vendor): English, Spanish,… | none | True | yes | unknown | GA | official-verified | 1 | yes |
| voxnexusai/voxnexus-asr-en-24m-v1 | VoxNexus-ASR-en-24M-v1 | VoxNexus (CYBERNEXUS TE… | dedicated-asr | open-weight | local-mobile, local-desktop, local-serv… | 1: English (en) | native | True | no | unknown | GA | official-verified | 0 | yes |
| voxnexusai/voxnexus-asr-zh-28m-v1 | VoxNexus-ASR-zh-28M-v1 | VoxNexus (CYBERNEXUS TE… | dedicated-asr | open-weight | local-mobile, local-desktop, local-serv… | 1: Mandarin Chinese (zh) | native | True | no | unknown | GA | official-verified | 0 | yes |
| yoob/yoob-asr-turbo-v1 | Yoob-ASR-Turbo v1 | Yoob | dedicated-asr | proprietary | cloud-api | 28: 25 for files and live aud… | native | True | no | word | GA | official-verified | 1 | yes |
| zai/glm-asr-2512 | GLM-ASR-2512 | Z.ai (Zhipu AI, China) | dedicated-asr | proprietary | cloud-api | Mandarin plus dialects (Sichu… | simulated | True | no | unknown | unknown | official-verified | 1 | yes |
| zoom/zoom-scribe-en | Zoom Scribe English (zoom-scribe-en) | Zoom | dedicated-asr | proprietary | cloud-api | English (en-US) | native | True | yes | word | GA | official-verified | 2 | yes |
| zoom/zoom-scribe-en-pro | Zoom Scribe API Pro High-Accuracy (zoom… | Zoom | dedicated-asr | proprietary | cloud-api | English only (en-US): the doc… | native | True | yes | word | GA | official-verified | 2 | yes |
| zoom/zoom-scribe-en-pro-v2.1 | Zoom Scribe Pro v2.1 (English; product… | Zoom | dedicated-asr | proprietary | cloud-api | English only (en-US). zoom-sc… | native | True | yes | word | GA | official-verified | 1 | yes |
| zoom/zoom-scribe-multilingual | Zoom Scribe Multilingual (zoom-scribe-m… | Zoom | dedicated-asr | proprietary | cloud-api | 10 languages / 12 locales: En… | native | True | yes | word | GA | official-verified | 2 | yes |
| zoom/scribe_v1 | Zoom Scribe v1 (HF Open ASR Leaderboard… | Zoom Communications, In… | dedicated-asr | proprietary | cloud-api | English (paper Table 3 '# Lan… | unknown | True | unknown | unknown | unknown | leaderboard-only | 1 | yes |
| but-jhu/notsofar1-system | BUT/JHU system for CHiME-8 NOTSOFAR-1 | Brno University of Tech… | asr+diarization-service | ? | ? | 1 (English; NOTSOFAR-1 office… | none | True | yes | word | research | official-verified | 0 | yes |
| chime8/nemo-dasr-baseline | CHiME-8 DASR NeMo baseline (multi-chann… | CHiME-8 DASR organisers… | asr+diarization-service | open-weight | local-server | 1 (English); trained/fine-tun… | none | True | yes | segment | research | official-verified | 0 | yes |
| m-bain/whisperx | WhisperX | Max Bain et al. | asr+diarization-service | open-weight | local-desktop, local-server | Whisper languages for ASR; wo… | none | True | yes | word | GA | official-verified | 0 | yes |
| microsoft/notsofar1-baseline | NOTSOFAR-1 official baseline system (CS… | Microsoft (NOTSOFAR-1 c… | asr+diarization-service | open-weight | local-server | 1 (English; NOTSOFAR-1 office… | none | True | yes | word | research | official-verified | 0 | yes |
| openmoss/moss-transcribe-diarize-pro | MOSS-Transcribe-Diarize-Pro (MOSS API) | MOSI.AI (上海模思智能科技有限公司;… | asr+diarization-service | proprietary | cloud-api | Not stated in the MOSS API do… | none | True | yes | segment | GA | official-verified | 1 | yes |
| ntt/notsofar1-system | NTT CHiME-8 DASR-task system, as evalua… | NTT (Kamo, Tawara, Ando… | asr+diarization-service | ? | ? | 1 (English; NOTSOFAR-1 office… | none | True | yes | word | research | official-verified | 0 | yes |
| mlc-slm2/hintt | MLC-SLM 2 Task 1 system 'HINTT' (NTT ca… | NTT Human Informatics L… | asr+diarization-service | ? | ? | 14 languages / 21 variants (M… | none | True | yes | segment | research | official-verified | 0 | yes |
| openai/gpt-4o-transcribe-diarize | GPT-4o Transcribe Diarize | OpenAI | asr+diarization-service | proprietary | cloud-api | Not published | none | True | yes | segment | deprecated | official-verified | 2 | yes |
| stcon/notsofar1-system | STCON CHiME-8 DASR-task system, as eval… | STCON team (Mitrofanov,… | asr+diarization-service | ? | ? | 1 (English; NOTSOFAR-1 office… | none | True | yes | word | research | official-verified | 0 | yes |
| mlc-slm2/trasr | MLC-SLM 2 Task 1 system 'trasr' (Transs… | Transsion Speech Team (… | asr+diarization-service | ? | ? | 14 languages / 21 variants (M… | none | True | yes | word | research | official-verified | 0 | yes |
| ustc-nercslip/notsofar1-system | USTC-NERCSLIP system for CHiME-8 NOTSOF… | USTC-NERCSLIP team (Niu… | asr+diarization-service | ? | ? | 1 (English; NOTSOFAR-1 office… | none | True | yes | word | research | official-verified | 0 | yes |
| alibaba/qwen3.5-omni-flash | Qwen3.5-Omni-Flash | Alibaba Cloud (Qwen) -… | audio-llm | proprietary | cloud-api | Input audio: 113 languages an… | none | True | no | none | GA | official-verified | 1 | yes |
| qwen/qwen2-audio-7b | Qwen2-Audio-7B (pretrained base) | Alibaba Cloud - Qwen te… | audio-llm | open-source | local-server, local-desktop | Vendor blog: more than 8 lang… | none | True | no | unknown | GA | official-verified | 0 | yes |
| qwen/qwen2.5-omni-7b | Qwen2.5-Omni-7B | Alibaba Cloud - Qwen te… | audio-llm | open-source | local-server, local-desktop | No supported-language list pu… | none | True | no | unknown | GA | official-verified | 0 | yes |
| qwen/qwen3-omni-30b-a3b | Qwen3-Omni-30B-A3B (variant not stated;… | Alibaba Cloud - Qwen te… | audio-llm | open-source | local-server | 119 text languages; speech in… | none | True | no | unknown | GA | official-verified | 0 | yes |
| qwen/qwen3-asr-0.6b | Qwen3-ASR-0.6B | Alibaba Qwen | audio-llm | open-source | cloud-hosted-open-weight, local-server,… | 30 languages + 22 Chinese dia… | native | True | no | word | GA | official-verified | 2 | yes |
| qwen/qwen3-asr-1.7b | Qwen3-ASR-1.7B | Alibaba Qwen | audio-llm | open-source | cloud-hosted-open-weight, local-server,… | 52: 30 languages + 22 Chinese… | native | True | no | word | GA | official-verified | 4 | yes |
| funaudiollm/fun-asr-nano-2512 | Fun-ASR-Nano-2512 | Alibaba Tongyi Lab (Fun… | audio-llm | open-source | local-desktop, local-server | zh (7 dialects, 26 regional a… | unknown | True | no | none | GA | official-verified | 0 | yes |
| amazon/nova-2-pro | Amazon Nova 2 Pro (Preview) | Amazon (AWS) | audio-llm | proprietary | cloud-api | Unknown (not stated for speec… | unknown | True | unknown | unknown | preview | leaderboard-only | 1 | yes |
| bosonai/higgs-audio-v3-8b-stt | Higgs Audio v3 8B STT (v1 repo) | Boson AI | audio-llm | open-source | local-server | English only (HF metadata 'en… | none | True | no | none | research | official-verified | 0 | yes |
| bosonai/higgs-audio-v3-8b-stt-v2 | Higgs Audio v3 8B STT v2 | Boson AI | audio-llm | open-source | local-server | English only (HF metadata 'en… | none | True | no | none | research | official-verified | 0 | yes |
| mlc-slm2/cake-vpbank | MLC-SLM 2 Task 1 system 'Cake by VPBank… | Cake by VPBank (team na… | audio-llm | ? | ? | 14 languages / 21 variants (M… | none | True | yes | segment | research | leaderboard-only | 0 | yes |
| edge0/audio8-asr-0.1b | Audio8-ASR 0.1B | Edge0 (Hugging Face org… | audio-llm | open-weight | local-mobile, local-desktop, local-serv… | 7 (en, zh, fr, ja, yue, de, k… | none | True | no | unknown | GA | official-verified | 0 | yes |
| edge0/ark-asr-0.6b | ARK-ASR 0.6B | Edge0 (Hugging Face org… | audio-llm | open-source | local-desktop, local-server | 19 (zh, en, de, ja, fr, ko, e… | none | True | no | unknown | GA | official-verified | 0 | yes |
| edge0/ark-asr-3b | ARK-ASR 3B | Edge0 (Hugging Face org… | audio-llm | open-weight | local-desktop, local-server | 19 (zh, en, de, ja, fr, ko, e… | none | True | no | unknown | GA | official-verified | 0 | yes |
| google/gemini-2.0-flash | Gemini 2.0 Flash | Google (Google DeepMind) | audio-llm | proprietary | cloud-api | No ASR language list was ever… | none | True | no | unknown | retired | official-verified | 2 | yes |
| google/gemini-2.5-flash | Gemini 2.5 Flash | Google (Google DeepMind) | audio-llm | proprietary | cloud-api | Google Cloud's 'Language supp… | none | True | no | segment | retired | official-verified | 2 | yes |
| google/gemini-2.5-flash-lite | Gemini 2.5 Flash-Lite | Google (Google DeepMind) | audio-llm | proprietary | cloud-api | Google Cloud's 'Language supp… | none | True | no | segment | GA | official-verified | 2 | yes |
| google/gemini-2.5-pro | Gemini 2.5 Pro | Google (Google DeepMind) | audio-llm | proprietary | cloud-api | Google Cloud's 'Language supp… | none | True | no | segment | retired | official-verified | 2 | yes |
| google/gemini-3-flash-preview | Gemini 3 Flash Preview | Google (Google DeepMind) | audio-llm | proprietary | cloud-api | Google Cloud's 'Language supp… | none | True | no | segment | preview | official-verified | 2 | yes |
| google/gemini-3-pro | Gemini 3 Pro (Preview) | Google (Google DeepMind) | audio-llm | proprietary | cloud-api | Google Cloud's 'Language supp… | none | True | no | segment | retired | official-verified | 1 | yes |
| google/gemini-3.1-flash-lite | Gemini 3.1 Flash-Lite | Google (Google DeepMind) | audio-llm | proprietary | cloud-api | Google Cloud's 'Language supp… | none | True | no | segment | GA | official-verified | 2 | yes |
| google/gemini-3.1-pro-preview | Gemini 3.1 Pro Preview | Google (Google DeepMind) | audio-llm | proprietary | cloud-api | Google Cloud's 'Language supp… | none | True | no | segment | preview | official-verified | 2 | yes |
| google/gemini-3.6 | Gemini 3.6 Flash (cited as 'Gemini 3.6'… | Google (Google DeepMind) | audio-llm | proprietary | cloud-api | No ASR language list or per-l… | none | True | no | segment | GA | official-verified | 2 | yes |
| google/gemma-3n | Gemma 3n E4B (HiKE 'Gemma-3n 8B'; pretr… | Google DeepMind | audio-llm | open-weight | local-mobile, local-desktop, local-serv… | Model card: trained with data… | none | True | no | none | GA | official-verified | 0 | yes |
| google/gemma-4-e4b-it | Gemma 4 E4B (instruction-tuned) | Google DeepMind | audio-llm | open-source | local-mobile, local-desktop, local-serv… | Multilingual (FLEURS reported… | none | True | no | none | GA | official-verified | 0 | yes |
| ibm-granite/granite-4.0-1b-speech | Granite 4.0 1B Speech | IBM | audio-llm | open-source | local-desktop, local-server | 6 per OAL paper | none | True | no | unknown | GA | official-verified | 0 | yes |
| ibm-granite/granite-speech-4.1-2b | IBM Granite Speech 4.1 2B | IBM | audio-llm | open-source | cloud-hosted-open-weight, local-server | 6 for ASR (en, fr, de, es, pt… | none | True | no | none | GA | official-verified | 1 | yes |
| ibm-granite/granite-speech-5.0-2b | Granite Speech 5.0 2B | IBM | audio-llm | open-source | local-desktop, local-server, browser, l… | ASR: en, fr, de, es, pt, ja;… | none | True | no | unknown | GA | official-verified | 0 | yes |
| ibm-granite/granite-speech-3.3-2b | Granite Speech 3.3 2B | IBM (IBM Research / ibm… | audio-llm | open-source | local-desktop, local-server | ASR: 5 (English, French, Germ… | none | True | no | none | GA | official-verified | 0 | yes |
| ibm-granite/granite-speech-3.3-8b | Granite Speech 3.3 8B | IBM (IBM Research / ibm… | audio-llm | open-source | cloud-hosted-open-weight, local-server | ASR: 5 (English, French, Germ… | none | True | no | none | GA | official-verified | 1 | yes |
| liquidai/lfm3-audio-2b | LFM3-Audio-2B | Liquid AI | audio-llm | open-weight | cloud-api, local-desktop, local-server,… | 18 speech languages / 19 loca… | native | True | no | none | GA | official-verified | 1 | yes |
| liquidai/lfm3-omni-2b | LFM3-Omni-2B | Liquid AI | audio-llm | open-weight | cloud-api, local-desktop, local-server,… | Speech (ASR/TTS/translation):… | unknown | True | no | none | GA | official-verified | 1 | yes |
| hf-audio/omniasr-llm-7b-v2 | Omnilingual ASR LLM 7B v2 (Transformers) | Meta AI (HF conversion… | audio-llm | open-source | local-server | 1,600+ (1,648 language tags) | none | True | no | unknown | GA | official-verified | 0 | yes |
| facebook/omniasr_llm_7b | Omnilingual ASR LLM 7B (checkpoint vers… | Meta AI (Omnilingual AS… | audio-llm | open-source | local-server | 1,600+ ({language_code}_{scri… | none | True | no | unknown | GA | official-verified | 0 | no |
| meta/omniasr_llm_7b | Omnilingual ASR LLM 7B (v1) | Meta AI (Omnilingual AS… | audio-llm | open-source | local-server | 1,600+ (supported_langs list… | none | True | no | unknown | GA | official-verified | 0 | yes |
| microsoft/azure-llm-speech | Azure LLM Speech | Microsoft | audio-llm | proprietary | cloud-api | More than 100 languages (docs) | none | True | yes | word | GA | official-verified | 1 | yes |
| microsoft/phi-4-multimodal-instruct | Phi-4-multimodal-instruct | Microsoft | audio-llm | open-source | cloud-hosted-open-weight, local-server,… | Audio: en, zh, de, fr, it, ja… | none | True | no | none | GA | official-verified | 1 | yes |
| microsoft/vibevoice-asr | VibeVoice-ASR | Microsoft Research | audio-llm | open-source | local-server, local-desktop | 50+ (card; 51 language tags i… | none | True | yes | segment | GA | official-verified | 0 | yes |
| microsoft/vibevoice-asr-bitnet | VibeVoice-ASR-BitNet | Microsoft Research | audio-llm | open-source | local-desktop, local-server | 7 listed in card metadata; re… | none | True | unknown | unknown | GA | official-verified | 0 | yes |
| microsoft/vibevoice-asr-streaming-7b | VibeVoice-ASR-Streaming-7B | Microsoft Research | audio-llm | open-source | local-server | 10 (zh, en, fr, de, it, ja, k… | native | True | yes | unknown | GA | official-verified | 0 | yes |
| mistralai/voxtral-mini-3b-2507 | Voxtral Mini 1.0 (3B) - 2507 | Mistral AI | audio-llm | open-source | cloud-hosted-open-weight, local-server,… | 8 highlighted on the card (en… | none | True | no | unknown | GA | official-verified | 1 | yes |
| mistralai/voxtral-small-24b-2507 | Voxtral Small (24B, 25.07) | Mistral AI (France) | audio-llm | open-source | cloud-api, local-server | 8 highlighted on the card: En… | none | True | no | unknown | GA | official-verified | 4 | yes |
| mlc-slm/baseline-2026 | MLC-SLM 2 (2026) Task 1 official baseli… | MLC-SLM challenge organ… | audio-llm | ? | local-server | 14 languages / 21 language-ac… | none | True | yes | segment | research | official-verified | 0 | yes |
| moonshotai/kimi-audio-7b | Kimi-Audio 7B (base) | Moonshot AI (Kimi Team) | audio-llm | open-weight | local-server | Chinese and English (HF langu… | none | True | no | none | research | official-verified | 0 | yes |
| moonshotai/kimi-audio-7b-instruct | Kimi-Audio 7B Instruct | Moonshot AI (Kimi Team) | audio-llm | open-weight | local-server | Chinese and English (HF langu… | none | True | no | none | GA | official-verified | 0 | yes |
| musci-research/musci-asr-qwen-1019-hf | Musci-ASR-qwen-1019 (Transformers-nativ… | Musci-research (Hugging… | audio-llm | open-source | local-server, local-desktop | Not stated on the card. Fine-… | unknown | True | no | unknown | unknown | official-verified | 0 | yes |
| nvidia/audio-flamingo-3 | Audio Flamingo 3 (AF3) | NVIDIA | audio-llm | open-weight | local-server | English per card metadata ('e… | none | True | no | unknown | research | official-verified | 0 | yes |
| nvidia/canary-qwen-2.5b | Canary-Qwen-2.5B | NVIDIA | audio-llm | open-weight | cloud-hosted-open-weight, local-server,… | 1 (English only; card: traine… | none | True | no | none | GA | official-verified | 1 | yes |
| nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | NVIDIA Nemotron 3.5 Transcribe 30B-A4B | NVIDIA | audio-llm | open-weight | cloud-hosted-open-weight, local-server,… | 40 (language support matrix o… | none | True | yes | word | GA | official-verified | 4 | yes |
| openmoss-team/moss-transcribe-diarize | MOSS-Transcribe-Diarize 0.9B | OpenMOSS / MOSI.AI | audio-llm | open-source | cloud-hosted-open-weight, local-desktop… | 50+ (model card and Baseten p… | none | True | yes | segment | GA | official-verified | 1 | yes |
| openmoss-team/moss-transcribe-preview-2b | MOSS-Transcribe-preview-2B | OpenMOSS Team | audio-llm | open-source | local-server | English only (card) | none | True | no | unknown | preview | official-verified | 0 | yes |
| reson8/rumble-2-flash | Rumble-2-Flash | Reson8 | audio-llm | open-source | local-desktop, local-server | 45 language tags | unknown | True | no | unknown | GA | official-verified | 0 | yes |
| mlc-slm2/moss-transcribe-diarize-system | MLC-SLM 2 Task 1 system 'MOSS Transcrib… | Team 'MOSS Transcribe D… | audio-llm | ? | ? | 14 languages / 21 variants (M… | none | True | yes | segment | research | leaderboard-only | 0 | yes |
| mlc-slm2/roysun2006 | MLC-SLM 2 Task 1 system 'roysun2006' (V… | Team roysun2006 (Shi, S… | audio-llm | ? | ? | 14 languages / 21 variants (M… | none | True | yes | segment | research | official-verified | 0 | yes |
| trelis/streaming-transcription-1 | Trelis Streaming Transcription 1 | Trelis | audio-llm | open-weight | cloud-api, local-server | 20 native (ar, de, el, en, es… | native | True | no | unknown | GA | official-verified | 1 | yes |
| zai-org/glm-asr-nano-2512 | GLM-ASR-Nano-2512 | Z.ai (Zhipu) | audio-llm | open-source | local-desktop, local-server | Mandarin, English, Cantonese… | none | True | no | unknown | GA | official-verified | 0 | yes |
| apple/dictationtranscriber | Apple DictationTranscriber / on-device… | Apple | os-engine | proprietary | local-mobile, local-desktop | supportedLocales; excludes ne… | native | True | unknown | unknown | GA | official-verified | 0 | yes |
| apple/speechtranscriber | Apple SpeechAnalyzer + SpeechTranscriber | Apple | os-engine | proprietary | local-mobile, local-desktop | supportedLocales (device-depe… | native | True | unknown | segment | GA | official-verified | 0 | yes |
| google/mlkit-genai-speech-recognition | ML Kit GenAI Speech Recognition | Google | os-engine | proprietary | local-mobile | Advanced 21 locales; Basic 15… | native | True | unknown | word | beta | official-verified | 0 | yes |
| google/android-speechrecognizer | Android SpeechRecognizer (on-device) | Google (Android) | os-engine | proprietary | local-mobile | Device/service dependent; che… | native | False | no | unknown | GA | official-verified | 0 | yes |
| microsoft/windows-media-speechrecognition | Windows.Media.SpeechRecognition | Microsoft | os-engine | proprietary | local-desktop | SupportedTopicLanguages / Sup… | native | False | no | unknown | GA | official-verified | 0 | yes |
| w3c/web-speech-api-processlocally | Web Speech API on-device recognition (p… | W3C Web Speech API (bro… | os-engine | proprietary | browser | Language packs via available(… | native | False | no | unknown | GA | official-verified | 0 | yes |
| modelscope/3d-speaker-diarization | 3D-Speaker diarization recipe | Alibaba Tongyi Lab (Mod… | diarization | open-weight | local-server, local-desktop | ? | none | True | yes | segment | GA | official-verified | 0 | yes |
| but-fit/diarizen-wavlm-large-s80-md-v2 | DiariZen Large-s80 v2 | Brno University of Tech… | diarization | open-weight | local-server, local-desktop | ? | none | True | yes | segment | research | official-verified | 0 | yes |
| but-fit/diarizen-wavlm-base-s80-md | DiariZen Base-s80 | BUT Speech@FIT | diarization | open-weight | local-desktop, local-server | ? | none | True | yes | segment | research | official-verified | 0 | yes |
| but-fit/diarizen-wavlm-large-s80-md | DiariZen Large-s80 (v1) | BUT Speech@FIT | diarization | open-weight | local-server, local-desktop | ? | none | True | yes | segment | research | official-verified | 0 | yes |
| diarizers-community/diarizationlm-gemma-4-e4b-v2 | DiarizationLM Gemma 4 E4B v2 | diarizers-community | diarization | open-source | local-server, local-desktop | ? | none | True | no | none | research | official-verified | 0 | yes |
| fano/eend-ta | EEND-TA (Fano Labs) | Fano Labs | diarization | proprietary | ? | ? | none | True | yes | segment | research | official-verified | 0 | yes |
| google/diarizationlm-8b-fisher-v2 | DiarizationLM 8B Fisher v2 | Google (not an official… | diarization | open-weight | local-server | ? | none | True | no | none | research | official-verified | 0 | yes |
| k2-fsa/sherpa-onnx-speaker-diarization | sherpa-onnx speaker diarization | k2-fsa (Next-gen Kaldi) | diarization | open-source | local-mobile, local-desktop, browser, l… | ? | none | True | yes | segment | GA | official-verified | 0 | yes |
| nvidia/diar_sortformer_4spk-v1 | Sortformer 4spk v1 (offline) | NVIDIA | diarization | open-weight | local-server | ? | none | True | yes | segment | research | official-verified | 0 | yes |
| nvidia/diar_streaming_sortformer_4spk-v2 | Streaming Sortformer 4spk v2 | NVIDIA | diarization | open-weight | local-server, local-desktop | ? | native | True | yes | segment | GA | official-verified | 0 | yes |
| nvidia/diar_streaming_sortformer_4spk-v2.1 | Streaming Sortformer 4spk v2.1 | NVIDIA | diarization | open-weight | local-server, local-desktop, local-mobi… | Mainly English | native | True | yes | segment | GA | official-verified | 0 | yes |
| nvidia/nemo-clustering-msdd | NeMo cascaded diarizer (clustering + MS… | NVIDIA | diarization | open-source | local-server | ? | none | True | yes | segment | GA | official-verified | 0 | yes |
| nvidia/nemotron-3-diarization | Nemotron 3 Diarization | NVIDIA | diarization | open-weight | local-server, local-desktop, local-mobi… | Trained on English, Mandarin,… | native | True | yes | segment | GA | official-verified | 0 | yes |
| picovoice/falcon | Picovoice Falcon Speaker Diarization | Picovoice | diarization | proprietary | local-mobile, local-desktop, browser | ? | none | True | yes | segment | GA | official-verified | 0 | yes |
| pyannote/speaker-diarization | pyannote speaker-diarization (original… | pyannote | diarization | open-source | local-desktop, local-server | ? | none | True | yes | segment | GA | official-verified | 0 | yes |
| pyannote/speaker-diarization-3.1 | pyannote speaker-diarization 3.1 (legac… | pyannote | diarization | open-weight | local-desktop, local-server | ? | none | True | yes | segment | GA | official-verified | 0 | yes |
| pyannoteai/live-1 | pyannoteAI live-1 (streaming diarizatio… | pyannoteAI | diarization | proprietary | cloud-api | ? | native | False | yes | segment | unknown | official-verified | 1 | yes |
| pyannoteai/precision-2 | pyannoteAI Precision-2 | pyannoteAI | diarization | proprietary | cloud-api, local-server | ? | none | True | yes | segment | GA | official-verified | 1 | yes |
| pyannoteai/precision-3 | pyannoteAI Precision-3 | pyannoteAI | diarization | proprietary | cloud-api, local-server | ? | none | True | yes | segment | GA | official-verified | 1 | yes |
| pyannote/speaker-diarization-community-1 | pyannote speaker-diarization community-1 | pyannoteAI (pyannote.au… | diarization | open-weight | local-desktop, local-server, local-mobi… | Language-agnostic acoustic pi… | none | True | yes | segment | GA | official-verified | 1 | yes |
| revai/reverb-diarization-v2 | Rev Reverb diarization v2 | Rev | diarization | open-weight | local-server, local-desktop | ? | none | True | yes | segment | GA | official-verified | 0 | yes |
| narcotic-sh/senko | Senko diarization pipeline | Senko maintainers (comm… | diarization | open-weight | local-desktop, local-server | ? | none | True | yes | segment | GA | official-verified | 0 | yes |
| speechbrain/ecapa-sc-ami | SpeechBrain ECAPA-TDNN + spectral clust… | SpeechBrain (Dawalataba… | diarization | open-source | local-desktop, local-server | Language-independent speaker… | none | True | yes | segment | research | official-verified | 0 | yes |
| juanmc2005/diart | Diart (streaming diarization framework) | Universite Paris-Saclay… | diarization | open-source | local-desktop, local-server | ? | native | False | yes | segment | unknown | official-verified | 0 | yes |
| espnet/speechlm-diarization | ESPnet-SpeechLM full-meeting speaker di… | University of Arizona +… | diarization | ? | ? | Evaluated on English (AMI) an… | none | True | yes | segment | research | official-verified | 0 | yes |
| fluidinference/ls-eend-coreml | LS-EEND (Long-form Streaming EEND) | Westlake University (Di… | diarization | open-source | local-desktop, local-mobile | ? | native | True | yes | segment | research | official-verified | 0 | yes |
| qwen/qwen3-forcedaligner-0.6b | Qwen3-ForcedAligner-0.6B | Alibaba Qwen | alignment | open-weight | local-desktop, local-server | 11 (zh, en, yue, fr, de, it,… | ? | ? | ? | word | GA | official-verified | 0 | yes |
| jianfch/stable-ts | stable-ts | jianfch | alignment | open-source | local-desktop, local-server | ? | ? | ? | ? | word | deprecated | official-verified | 0 | yes |
| linto-ai/whisper-timestamped | whisper-timestamped | LINAGORA (linto-ai) | alignment | open-source | local-desktop, local-server | ? | ? | ? | ? | word | GA | official-verified | 0 | yes |
| mahmoudashraf97/ctc-forced-aligner | ctc-forced-aligner | Mahmoud Ashraf | alignment | open-weight | local-desktop, local-server | README claims ~1130 languages… | ? | ? | ? | word | GA | official-verified | 0 | yes |
| montrealcorpustools/montreal-forced-aligner | Montreal Forced Aligner | MontrealCorpusTools | alignment | open-source | local-desktop, local-server | Per pretrained model (not ver… | ? | ? | ? | word | GA | official-verified | 0 | yes |
| nvidia/nemo-forced-aligner | NeMo Forced Aligner (NFA) | NVIDIA | alignment | open-source | local-desktop, local-server | 14+ languages via NeMo checkp… | ? | ? | ? | word | GA | official-verified | 0 | yes |
| torchaudio/mms_fa | torchaudio forced_align + MMS_FA bundle | PyTorch / Meta MMS | alignment | open-weight | local-desktop, local-server | Conflicting doc figures: the… | ? | ? | ? | word | GA | official-verified | 0 | yes |
| lowerquality/gentle | Gentle | strob (GitHub; repo for… | alignment | open-source | local-desktop, local-server | Not stated | ? | ? | ? | word | GA | official-verified | 0 | yes |
| funasr/fsmn-vad | FSMN-VAD | Alibaba FunASR (ModelSc… | vad | open-weight | local-desktop, local-server | Chinese and English (model ta… | native | True | ? | segment | GA | official-verified | 0 | yes |
| fireredteam/fireredvad | FireRedVAD (VAD, Stream-VAD, AED) | FireRedTeam | vad | open-weight | local-desktop, local-server | 100+ languages claimed (bench… | native | True | ? | segment | GA | official-verified | 0 | yes |
| nvidia/frame_vad_multilingual_marblenet_v2.0 | Frame-VAD Multilingual MarbleNet v2.0 | NVIDIA | vad | open-weight | local-desktop, local-server | 6 (Chinese, English, French,… | ? | True | ? | segment | GA | official-verified | 0 | yes |
| picovoice/cobra | Cobra VAD | Picovoice | vad | proprietary | local-mobile, local-desktop, local-serv… | Not stated | native | ? | ? | segment | GA | official-verified | 0 | yes |
| pyannote/segmentation-3.0 | pyannote segmentation 3.0 | pyannote (Herve Bredin) | vad | open-weight | local-desktop, local-server | Language-agnostic; trained on… | none | True | no | segment | deprecated | official-verified | 0 | yes |
| snakers4/silero-vad | Silero VAD | Silero Team | vad | open-weight | local-desktop, local-server | Trained on corpora covering 6… | native | True | ? | segment | GA | official-verified | 0 | yes |
| ten-framework/ten-vad | TEN VAD | TEN-framework (Agora) | vad | open-weight | local-mobile, local-desktop, local-serv… | Not stated (evaluated on Libr… | native | ? | ? | segment | GA | official-verified | 0 | yes |
| webrtc/webrtc-vad | WebRTC VAD (py-webrtcvad wrapper) | WebRTC project (Google)… | vad | open-source | local-mobile, local-desktop, local-serv… | Language-agnostic | native | ? | ? | segment | GA | official-verified | 0 | yes |
| alibabasglab/mossformer2_se_48k | MossFormer2 SE 48K (ClearerVoice-Studio) | Alibaba Tongyi Lab | preprocessing | open-weight | local-desktop, local-server | Language-agnostic | ? | ? | ? | ? | GA | official-verified | 0 | yes |
| asteroid-team/asteroid | Asteroid source separation toolkit | asteroid-team (communit… | preprocessing | open-source | local-desktop, local-server | ? | ? | ? | ? | ? | GA | official-verified | 0 | yes |
| desh2608/gss | GSS (GPU guided source separation) | Desh Raj | preprocessing | open-source | local-server | n/a | ? | ? | ? | ? | research | official-verified | 0 | yes |
| rikorose/deepfilternet | DeepFilterNet (DeepFilterNet3) | Hendrik Schroeter | preprocessing | open-source | local-desktop, local-server | Language-agnostic | native | ? | ? | ? | GA | official-verified | 0 | yes |
| krisp/voice-sdk | Krisp VIVA SDK and RTC SDK (Voice Isola… | Krisp | preprocessing | proprietary | local-mobile, local-desktop, local-serv… | n/a for noise/voice isolation | native | ? | ? | ? | GA | official-verified | 0 | yes |
| facebookresearch/demucs | Demucs v4 (htdemucs) | Meta AI | preprocessing | open-source | local-desktop, local-server | n/a | ? | ? | ? | ? | GA | official-verified | 0 | yes |
| facebookresearch/denoiser | Meta Denoiser (causal Demucs speech enh… | Meta AI | preprocessing | open-weight | local-desktop | Language-agnostic | native | ? | ? | ? | deprecated | official-verified | 0 | yes |
| nvidia/afx-sdk | NVIDIA Audio Effects SDK (Maxine AFX) | NVIDIA | preprocessing | proprietary | local-desktop, local-server | Language-agnostic | native | ? | ? | ? | GA | official-verified | 0 | yes |
| fgnt/nara_wpe | NARA-WPE | Paderborn University (f… | preprocessing | open-source | local-desktop, local-server | n/a | native | ? | ? | ? | GA | official-verified | 0 | yes |
| pyannote/speech-separation-ami-1.0 | pyannote PixIT speech separation (AMI) | pyannote (Joonas Kalda) | preprocessing | open-weight | local-desktop, local-server | Language-agnostic (trained on… | ? | ? | yes | ? | deprecated | official-verified | 0 | yes |
| resemble-ai/resemble-enhance | Resemble Enhance | Resemble AI | preprocessing | open-weight | local-desktop, local-server | Language-agnostic | ? | ? | ? | ? | research | official-verified | 0 | yes |
| speechbrain/sepformer-wham16k-enhancement | SepFormer speech enhancement (WHAM! 16k) | SpeechBrain | preprocessing | open-weight | local-desktop, local-server | English (WSJ0-based) | ? | ? | ? | ? | GA | official-verified | 0 | yes |
| speechbrain/sepformer-whamr | SepFormer (WHAMR!) | SpeechBrain | preprocessing | open-weight | local-desktop, local-server | English (WSJ0-based) | ? | ? | ? | ? | GA | official-verified | 0 | yes |
| webrtc/aec3 | WebRTC AEC3 (audio_processing) | WebRTC project (Google) | preprocessing | open-source | local-mobile, local-desktop, local-serv… | n/a | native | ? | ? | ? | GA | official-verified | 0 | yes |
| xiaobin-rong/gtcrn | GTCRN | Xiaobin Rong et al. | preprocessing | open-source | local-desktop | Language-agnostic | native | ? | ? | ? | research | official-verified | 0 | yes |
| xiph/speexdsp | SpeexDSP | Xiph.Org | preprocessing | open-source | local-desktop, local-server | n/a | ? | ? | ? | ? | GA | official-verified | 0 | yes |
| xiph/rnnoise | RNNoise | Xiph.Org (Jean-Marc Val… | preprocessing | open-source | local-desktop, local-server | Language-agnostic | native | ? | ? | ? | GA | official-verified | 0 | yes |
