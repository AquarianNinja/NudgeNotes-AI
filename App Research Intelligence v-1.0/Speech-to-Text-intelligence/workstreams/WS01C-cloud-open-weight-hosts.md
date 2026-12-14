# WS01C — Cloud-hosted open-weight ASR models and their inference providers

Status: COMPLETE (2026-12-13). Sources were accessed 2026-12-12 and 2026-12-13. WS10 audit corrections were applied on 2026-12-13: pass A (critical and important findings; see the section before §1) and pass B (minor findings; see "Audit corrections (WS10, 2026-12-13)" at the end).
Nothing was run and no accounts were used. Every number is published evidence, not a new measurement.

Data files:

- `data/partials/WS01C-models.json`: 30 model records (29 underlying models plus the `openai/whisper` Cloudflare alias, WS10 ID-019), 77 routes including 3 retired (after the WS10 audit; originally 27 and 71)
- `data/partials/WS01C-benchmarks.csv`: B-WS01C-001…216 (B-215/216 added by WS10)
- `data/partials/WS01C-sources.csv`: S-WS01C-001…135 (S-090…135 added by WS10)

Source and benchmark IDs below are shortened (S-077 = S-WS01C-077, B-046 = B-WS01C-046).

## WS10 audit corrections (2026-12-13)

An independent audit (WS10) checked this report against live pages. Fixer pass A applied or caveated every
critical and important finding; fixer pass B dispositioned the 43 minor findings (summary at the end). Each finding's disposition and
evidence URL is in `workstreams/WS10-audit/WS01C.md`. Corrected passages below carry a "WS10" tag.

Critical corrections:

- **Mistral `voxtral-mini-transcribe-realtime-2602` is deprecated** (2026-10-31) and retires 2027-04-30. Mistral
  names Voxtral Mini Transcribe Realtime 3 as the successor; that is a Public Preview with a "Premier" licence and
  no open weights listed. The AA streaming numbers for it are historical. The durable route for these open
  weights is the HF checkpoint (self-host, Baseten, SageMaker JumpStart). Mistral's model page does link the API id
  to the HF checkpoint (S-090), so identity is no longer "by name only".
- **Together's `nvidia/nemotron-3-asr-streaming-0.6b` is an alias of the public English model
  `nvidia/nemotron-speech-streaming-en-0.6b`** (NVIDIA Open Model License). It is not an unknown private model,
  and the record was re-keyed.
- **The NVIDIA-catalogue streaming endpoints that AA measured (8.38% → 5.36%) are that English model**, not the
  multilingual Nemotron 3.5 streaming model. The 3.5 model therefore has no independent streaming numbers.
- **Cloudflare `@cf/openai/whisper-tiny-en` is retired.** It has returned HTTP 410 since 2026-11-20.
- **NVIDIA's hosted `canary-1b-asr` is retired.** It has been unsupported since 2026-11-23. The `nvidia/canary-1b`
  weights are CC-BY-NC-4.0, which is non-commercial.

Important corrections:

- **Together Nemotron streaming price conflict.** Together's own pages disagree: $0.09/h on the pricing and model
  pages, $0.27/h in the docs catalogue. AA shows $0. The price is unresolved (C5).
- **Whisper weights licence.** OpenAI's README says code and weights are MIT, so Baseten's "MIT" is not an error.
  The HF metadata says Apache-2.0. Both are permissive (C3).
- **Hosted use is governed by both layers**: the host's terms and the model licence the host attaches. The old
  claim that the route's terms alone apply is withdrawn (C3).
- **Deepgram's Model Improvement Program.** Both Cloudflare Deepgram routes (nova-3 and Flux) expose
  `mip_opt_out`. Opting out may change the price (C4).
- **fal retention.** fal stores request inputs and outputs for 90 days by default. Send `X-Fal-Store-IO: 0` (§3.4).
- **NVIDIA trial terms.** Under the NVIDIA API Trial ToS, content may be used to improve NVIDIA models and personal
  data is barred, so do not send real meeting audio (§3.4).
- **BYOK.** BYOK is technically possible everywhere, but OpenAI's and Replicate's terms restrict sharing
  credentials. A per-host table replaces the old blanket claim (§3.4).
- **OpenAI `whisper-1` shuts down 2027-02-26** (§3.1, §3.4).
- **Three NIM compute latencies were relabelled** so they are not mistaken for live time-to-final (C2).
- **Cohere.** Transcribe 03-2026 is superseded by Transcribe 2 and 2 Nano, which are now recorded. 03-2026 has no
  timestamps, diarization or language detection (§3.1).
- **Parakeet CTC 1.1B.** The NIM model (Riva asr-set-6.0, NVIDIA Community Model License) is now a separate record
  from the HF checkpoint (CC-BY-4.0), which has no verified hosted route (§3.1).

Counts after the audit: 30 model records and 77 routes (was 27 and 71). The changes were the re-key above, two new
Cohere Transcribe 2.0 records, and the split of the Parakeet CTC 1.1B NIM from its HF checkpoint. There are 216
benchmark rows and 135 sources.

---

## 1. Scope and method

**Question.** Which open-weight ASR and audio-LLM models can be called as a cloud API today? For the same weights, how do the hosting routes compare? The comparison covers:

- price and billing minimums
- size, duration and format limits
- streaming
- timestamps and diarization on that host
- rate limits, regions, retention and training use
- BYOK feasibility
- maturity
- whether the host serves a quantised or modified variant
- independent evidence of host-to-host differences

### Unit of record

- One record per underlying model; `model_id` is the lowercase HF repo id. Each host is a `route`.
- Proprietary partner models served by the same platforms are kept as routes of the vendor model, for price comparison only:
  - Deepgram Nova-3 on Cloudflare, Together and Telnyx
  - Deepgram Flux on Cloudflare and Together
- A route where the developer serves its own open weights is marked "developer's own API". Examples: Mistral for Voxtral, Cohere for Cohere Transcribe, OpenAI for whisper-1.

### Discovery sources

1. **Hugging Face Hub API.**
   - The list of every ASR model with a live Inference Provider mapping (S-026).
   - Per-model metadata: licence, parameter count, dates and provider ids (S-019…032, S-057, S-058, S-074…076, S-087).
2. **Host catalogues, docs and pricing pages**, fetched with `curl` and converted to text locally. Hosts covered: Groq, Cloudflare, Together, fal, Replicate, NVIDIA (build.nvidia.com and NIM docs), Baseten, OVHcloud, Lemonfox, AWS, Microsoft Foundry, Modal, SambaNova, Alibaba Model Studio, the OpenRouter API and OpenAI.
3. **Artificial Analysis (AA) STT leaderboards and methodology** (S-077 batch, S-079 streaming, S-078 methodology).
   - This was the only independent cross-host measurement found.
   - I parsed the page's embedded data: 73 batch and 55 streaming host-model entries.
   - It is used for three things: quantifying same-model differences between hosts, filling price gaps for hosts I could not reach, and adding hosts I could not otherwise see (Telnyx, DeepInfra's Voxtral routes, Canary-Qwen on Replicate).

### Price conversions

- Per audio-minute × 60, per audio-second × 3600.
- Cloudflare: neurons × $0.011 per 1,000 neurons.
- AA: "price per 1,000 min" × 0.06 = $/hour.
- Hosts that bill GPU or compute time cannot be converted to $/audio-hour without a measured real-time factor. That covers Replicate, Baseten, Modal, SageMaker, Foundry managed compute and fal compute-seconds. Where AA publishes a normalised figure for these, it is labelled "AA est.".

### Evidence tiers

- **Tier C:** host docs, model cards and vendor benchmarks.
- **Tier B:** AA. It is an independent third party with a documented method, but 50% of its index is the proprietary, held-out AA-AgentTalk set. That makes it not reproducible, so it is B rather than A.
- **Tier D:** community Replicate wrappers and the undocumented legacy AA field.

**AA-WER Index v2.2** (S-078):

- Weighting: 50% AA-AgentTalk (469 clips, ~250 min) + 25% VoxPopuli-Cleaned-AA (English, 628 clips) + 25% Earnings22-Cleaned-AA (calls of 14–22 min; WS10: only **6 calls, ~115 min in total**, S-133).
- Normalisation: the OpenAI Whisper normalizer plus AA's extra equivalence rules.
- Earnings22 is chunked (about 9 minutes, then about 30 seconds) only when an API needs it.

### Three kinds of speed number, never mixed

- **(a) Vendor RTFx claims** (Tier C). These are usually throughput on one GPU running many concurrent streams.
- **(b) AA batch "speed factor".** Audio duration ÷ API response time, including network and queueing; the median of the last 7 days.
- **(c) Streaming latency.** AA measures time to the final transcript and to the first partial, counted from the end of speech as detected by SileroVAD.

### Environment limits (I chose not to work around them)

- A corporate web filter returns "Access Denied" for:
  - `fireworks.ai` and `docs.fireworks.ai`
  - `deepinfra.com` and `api.deepinfra.com`
  - `novita.ai`
  - the `groq.com` marketing and pricing pages
  - `primeintellect.ai` and `docs.primeintellect.ai`
  - archived copies of all of these
- These hosts are described only from legitimately reachable third-party data (HF provider mappings, AA, the OpenRouter API). `console.groq.com` docs were reachable, so Groq is covered first-hand.
- The WebSearch tool was unavailable, and WebFetch mostly returned 503, so `curl` was used. Discovery therefore relied on catalogues and APIs rather than open web search (see §5).

---

## 2. Discovery log

### 2.1 Hosts considered (25)

| Host | Checked | Outcome | Sources |
| --- | --- | --- | --- |
| Groq | STT docs, models, rate limits, data policy, deprecations | Whisper large-v3 and v3-turbo live. distil-whisper-large-v3-en retired 2025-08-23 | S-001…005 |
| Cloudflare Workers AI | Model pages, pricing, limits, data usage, catalogue, changelog | `@cf/openai/whisper`, `whisper-large-v3-turbo`. `whisper-tiny-en` **retired 2026-11-20** (HTTP 410, error 5028; WS10). Partner models `@cf/deepgram/nova-3` and `flux` | S-006…014, S-101 |
| Together AI | STT overview, features, streaming, pricing, privacy | Whisper large-v3 and Parakeet TDT v3 (batch and realtime). Nemotron 3 and 3.5 streaming (realtime only). Deepgram on dedicated endpoints only | S-015…018, S-080, S-081 |
| DeepInfra | **Blocked** | 6 models via HF mappings. AA adds Voxtral Small, Voxtral Mini 3B and price/WER data | S-026, S-077 |
| fal.ai | Per-model llms.txt, explore page, privacy policy | whisper, wizper, cohere-transcribe; Nemotron 3.5 streaming (HF mapping; fal page 404). `fal-ai/speech-to-text` (Canary, variant not named) rejected. Kotoba and ElevenLabs are vendor models | S-040…042, S-083…086 |
| Replicate | Collection, model pages, hardware pricing, retention | openai/whisper (v3 and v2 versions), incredibly-fast-whisper, whisperx, parakeet-rnnt-1.1b, granite-speech-4.1-2b. AA adds canary-qwen-2.5b | S-033…039, S-082 |
| NVIDIA (build.nvidia.com, NIM) | Model pages, NIM support matrix, NIM performance, API Trial ToS | Trial APIs: whisper-large-v3, parakeet-ctc-1.1b-asr (NIM model, WS10 split), parakeet-tdt-0.6b-v2. canary-1b-asr **retired**: deprecated 2026-11-22, unsupported since 2026-11-23 (WS10). Nemotron 3.5 Transcribe listed. Streaming endpoints (en-US Nemotron 3 ASR profile, WS10) seen via AA | S-051…056, S-089, S-096, S-097, S-123 |
| HF Inference Providers / hf-inference | Routing, STT guide, pricing, task API | OpenAI-compatible router; hf-inference live for Whisper v3 and turbo | S-043…046 |
| HF Inference Endpoints (dedicated) | Not separately checked | Gap: any HF model can be deployed, billed per instance | — |
| Baseten | Library pages, pricing | Whisper v3 (optimised), Voxtral Mini 4B Realtime, Qwen3-ASR 1.7B (+ Nemotron-3-Diarization add-on), MOSS-Transcribe-Diarize. Rumble 2 Flash is proprietary and not recorded | S-063…067 |
| Modal | Pricing | GPU self-deploy only; no managed ASR endpoint, so no route | S-071 |
| SambaNova | Supported models; WS10: audio feature page | ~~No ASR model~~ WS10 (ID-024): no ASR on SambaCloud; Whisper-Large-v3 is offered on SambaStack (dedicated or on-prem) only, so there is no public cloud route; rejected | S-072, S-130 |
| Novita | **Blocked**; no HF ASR mapping; not in AA | Unverified; no route | — |
| Fireworks | **Blocked**; no HF ASR mapping; not in AA STT host list | Unverified; no route | — |
| Lemonfox | Homepage, API docs | Whisper large-v3 | S-049, S-050 |
| OpenRouter | Models and endpoints APIs | Voxtral Small 24B (Mistral endpoint only). Audio-input omni LLMs logged in §2.3 | S-047, S-048 |
| AWS SageMaker JumpStart / Bedrock Marketplace | Model lists | JumpStart: Whisper tiny…v3-turbo, Voxtral Mini 4B Realtime, Qwen3-ASR 1.7B, Parakeet TDT v2, Parakeet CTC 1.1B. Bedrock Marketplace: Whisper v3 turbo | S-061, S-062 |
| Microsoft Foundry | Catalogue pages | whisper-large-v3 v8 (managed compute); Phi-4-multimodal (serverless or managed) | S-059, S-060 |
| Google Vertex Model Garden | Console redirect loop; docs 404 | Not Independently Verified; no route | — |
| Alibaba Cloud Model Studio | Recording-file recognition doc | Vendor APIs (qwen3-asr-flash, fun-asr, paraformer-v2, qwen-audio-3.x). No documented equivalence to open weights; logged for the proprietary-API workstream | S-073 |
| Mistral (own API) | Via AA and OpenRouter; WS10: docs.mistral.ai per-model `llms.txt` pages are reachable | voxtral-small-2507; voxtral-mini-transcribe-realtime-2602 (**deprecated 2026-10-31, retires 2027-04-30**, WS10) | S-047, S-077, S-079, S-090…094 |
| OVHcloud AI Endpoints | Catalogue and model pages | whisper-large-v3, whisper-large-v3-turbo | S-068…070 |
| Prime Intellect | **Blocked** | 6 models via HF mappings | S-020, S-022, S-026 |
| Telnyx | AA; WS10 (ID-012): Telnyx STT docs (REST models, WebSocket engines) | Whisper v3 turbo (text only, no timestamps); Deepgram Nova-3 and Nova-2. WS10: also `nvidia/parakeet-v3` ("self-hosted NVIDIA Parakeet", mapped by name to Parakeet TDT v3), `openai/whisper-tiny`, Deepgram Flux on WebSocket. Telnyx prices not re-checked | S-077, S-116…118 |
| Cohere / OpenAI (own APIs) | AA; OpenAI whisper-1 page; WS10: Cohere transcribe, models and deprecations docs, OpenAI deprecations page | cohere-transcribe-03-2026 (superseded). WS10 additions: cohere-transcribe-2.0 and -2.0-nano (Apache-2.0 weights, 2026-12-04). whisper-1 deprecated, shutdown 2027-02-26 | S-077, S-088, S-107, S-111…115 |

### 2.2 Models recorded (30 records, 77 routes after the WS10 audit; originally 27 and 71)

WS10 changes: one re-key (Nemotron English), two added records (Cohere Transcribe 2.0 and 2.0 Nano), and one
split (Parakeet CTC 1.1B NIM vs HF checkpoint). Per-record route counts below follow the current data file.

- **Whisper family (6 records):**
  - `openai/whisper-large-v3` (15 routes)
  - `openai/whisper-large-v3-turbo` (9)
  - `openai/whisper-large-v2` (3)
  - `openai/whisper` (Cloudflare; checkpoint size not disclosed). WS10 (ID-019): a route alias for an undisclosed Whisper checkpoint, not a distinct underlying model; do not count it as one
  - `openai/whisper-tiny.en` (WS10: its only route, Cloudflare, retired 2026-11-20; kept as a retired entry and excluded from hosted counts)
  - `distil-whisper/distil-large-v3` (retired route)
- **NVIDIA (11 records):**
  - `nvidia/parakeet-tdt-0.6b-v3`
  - `nvidia/parakeet-tdt-0.6b-v2`
  - `nvidia/parakeet-ctc-1.1b` (HF checkpoint, CC-BY-4.0; WS10: no verified hosted route)
  - `nvidia/parakeet-ctc-1.1b-asr` (WS10 split: the NIM model "Parakeet-1.1b-ctc-en-us-asr-set-6.0", NVIDIA Community Model License, which carries the build.nvidia.com and JumpStart routes)
  - `nvidia/parakeet-rnnt-1.1b`
  - `nvidia/canary-1b` (WS10: hosted endpoint retired, unsupported since 2026-11-23; HF weights CC-BY-NC-4.0, non-commercial; no callable cloud route left)
  - `nvidia/canary-qwen-2.5b`
  - `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b`
  - `nvidia/nemotron-3.5-asr-streaming-0.6b` (multilingual; WS10: no independent streaming numbers, see C6)
  - `nvidia/nemotron-speech-streaming-en-0.6b` (Nemotron 3 ASR, English; NVIDIA Open Model License). **WS10 re-key:** this record was `nvidia/nemotron-3-asr-streaming-0.6b`, which is only Together's API alias (no public repo). It now also carries the NVIDIA-catalogue streaming route and its AA rows (C6)
  - `moondream/parakeet-ultra` (third-party fine-tune of Parakeet v3)
- **Others (11 records):**
  - `qwen/qwen3-asr-1.7b` and `qwen/qwen3-asr-0.6b`
  - `coherelabs/cohere-transcribe-03-2026` (WS10: superseded; Cohere recommends Transcribe 2 for new projects)
  - `coherelabs/cohere-transcribe-2.0` and `coherelabs/cohere-transcribe-2.0-nano` (WS10 additions: Apache-2.0, word timestamps, language detection, Cohere own-API route)
  - `ibm-granite/granite-speech-4.1-2b`
  - Mistral: `mistralai/voxtral-mini-4b-realtime-2602`, `mistralai/voxtral-small-24b-2507`, `mistralai/voxtral-mini-3b-2507`
  - `openmoss-team/moss-transcribe-diarize`
  - `microsoft/phi-4-multimodal-instruct`
- **Proprietary partner models (2 records, comparison only):** `deepgram/nova-3` and `deepgram/flux-general-en` (WS10, ID-016: re-keyed from `deepgram/flux` to Deepgram's API model name, matching WS01A; `flux-general-multi` is a separate sibling model).

### 2.3 Candidates considered but not recorded (27)

| Candidate | Licence (HF metadata) | Why not recorded |
| --- | --- | --- |
| Kyutai STT | CC-BY-4.0 | No hosted route: no HF mapping, not in AA, not in any catalogue checked |
| Gemma 3n | gemma | General multimodal LLM; no ASR route found |
| Moonshine | MIT | No hosted route found |
| SenseVoice | model-license | No hosted route; Alibaba's hosted APIs are different (vendor) models |
| Fun-ASR-Nano-2512 | Apache-2.0 | No open-weight hosted route. Alibaba's `fun-asr` API is not documented as the same weights |
| Granite Speech 3.3 | Apache-2.0 | No route (4.1 2B is recorded) |
| granite-speech-4.1-2b-plus | Apache-2.0 | Adds speaker-attributed ASR, but not verified as hosted. WS10 (ID-021): `granite-speech-5.0-2b` (Apache-2.0, 2026-10-20) also exists, likewise with no hosted route found (S-131) |
| Canary-1b-v2 | CC-BY-4.0 | No route found |
| Canary-1b-flash | CC-BY-4.0 | No route found |
| Qwen Omni models | see S-058 | No ASR-specific hosted route found |
| distil-large-v3.5 | MIT | No route |
| Omnilingual ASR (Meta) | not captured | No hosted route in the catalogues checked |
| nemotron-speech-streaming-en-0.6b | NVIDIA Open Model License | **WS10: now recorded.** NVIDIA's NIM page and Together's model page identify it as the model behind Together's `nvidia/nemotron-3-asr-streaming-0.6b` and NIM's default en-US streaming profile (S-096, S-103). It has no HF provider mapping |
| nemotron-labs-unified-asr-0.6b | OpenMDW-1.1 | No route found |
| multitalker-parakeet-streaming-0.6b-v1 | — | No route found |
| Nemotron-3-Diarization | OpenMDW-1.1 | Diarization model, not ASR; noted as a Baseten add-on under Qwen3-ASR |
| Voxtral Realtime Arabic | — | No HF mapping; no route |
| parakeet-ctc-0.6b (NIM "Parakeet-0.6B-CTC", en-US) | — | Only NIM self-host performance data (B-036…038); no managed route verified. WS10 (ID-017): the NIM "Nemotron ASR Streaming" en-US row (B-039) now maps to the recorded `nvidia/nemotron-speech-streaming-en-0.6b` |
| `fal-ai/speech-to-text` (+ /turbo, /stream) | — | Schema says "Canary" but does not name the variant, so identity cannot be verified (§11). Price "$0.0008 per seconds" (= $2.88/h if per audio second). WS10 (N-10): `fal-ai/cohere-transcribe` states its price in the same form, so the unstated basis is not a reason to reject; the rejection rests on the unnamed Canary variant alone (S-085) |
| Kotoba STT v1 (on fal) | — | Vendor model; weights not identified as open (S-086) |
| nvidia/nemotron-3-nano-omni-30b-a3b-reasoning | nvidia-open-model-agreement | General omni LLM on OpenRouter (free); no transcription API or ASR evaluation |
| xiaomi/mimo-v2.6-flash | — | Omni LLM on OpenRouter; same reason |
| thinkingmachines/inkling(-small) | — | Omni LLM on OpenRouter (DeepInfra, fp4); same reason |
| meta/muse-spark-open | — | Omni LLM on OpenRouter (Modal, Together, Nebius fp4, Fireworks, Baseten fp4); same reason |
| Alibaba qwen3-asr-flash / fun-asr / paraformer-v2 / qwen-audio-3.x | — | Vendor APIs; equivalence to open weights undocumented (S-073) |
| Muse Voice Transcribe (Meta, AA streaming) | — | AA's openness flag is null; not verifiable as open weights |
| ElevenLabs Scribe (fal), Rumble 2 Flash (Baseten), Deepgram Nova-2 (Telnyx) | proprietary | Out of scope for WS01C |

Total candidates considered: **54 model or endpoint families** (27 recorded + 27 rejected or logged), as originally logged. The WS10 audit then made these changes, giving 30 records:

- added Cohere Transcribe 2.0 and 2.0 Nano;
- split the Parakeet CTC 1.1B NIM from its HF checkpoint;
- moved `nemotron-speech-streaming-en-0.6b` from this table into a record, which replaced the Together-alias record.

The Nemotron 3.5 Transcribe FP8, NVFP4 and GGUF repos are treated as variants of the recorded model.

---

## 3. Findings

### 3.1 Model × host comparison (every route found)

Column meanings:

- **$/h batch** and **$/h stream** are USD per audio-hour.
- **AA** = AA-WER Index ÷ AA end-to-end median speed factor (B-rows in §3.2).
- n/v = not verifiable from this environment; — = not offered or not applicable.

#### Whisper large-v3

Licence (WS10 correction): MIT per OpenAI's GitHub README, which covers code and weights (S-110). The HF card metadata says Apache-2.0. Baseten's MIT label agrees with OpenAI's README. Both licences are permissive (see C3).

| Host | API model id | $/h batch | $/h stream | Host-side features | Limits | AA | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Groq | `whisper-large-v3` | **0.111** | — | Word/segment timestamps; no diarization | WS10 (COM-003): direct upload 25 MB on every tier; maximum file 25 MB (free) / 100 MB (dev), so files over 25 MB go only via the `url` parameter; 10 s minimum billed; prompt ≤224 tokens | 4.49% / 310× | Production. Free tier 20 RPM, 7.2K audio-s/h. Dev tier 300 RPM, 200K audio-s/h |
| Together | `openai/whisper-large-v3` | **0.09** | **0.21** (WebSocket, server-VAD segmented) | `diarize=true` (host pipeline), word timestamps | 80 MB upload / 1 GB URL / 4 h | 4.53% / 297× | ~~Per-second billing.~~ WS10 (N-11): priced per audio minute; billing granularity not stated. States full precision (vendor claim, §3.5) |
| fal | `fal-ai/whisper` | Compute-second billing; page shows $0. AA est. ≈0.41 | — | diarize, num_speakers, word/segment chunks, batch_size ≤64 | n/v | 4.07% / 86× (p05 19×) | WS10 (COM-006): `diarize=true` "will add costs proportional to diarization inference time", so the AA estimate covers plain transcription only (S-040) |
| fal (modified) | `fal-ai/wizper` | Compute-second billing. AA est. ≈0.070 | — | Segment length 10–29 s | n/v | 4.69% / 37× | "Experimental", fal-optimised |
| DeepInfra | `openai/whisper-large-v3` | 0.027 (AA-listed; not first-party verified) | n/v | n/v | n/v | 6.41% / 165× | Host docs blocked |
| Replicate (`openai` namespace; WS10, ID-014: not an official Replicate model, is_official false) | `openai/whisper` (v3 version `8099…`) | T4 GPU-seconds. AA est. ≈0.18 | — | — | n/v | **10.06%** / 2.9× | API data deleted after 1 h |
| Replicate (community) | `vaibhavs10/incredibly-fast-whisper` | L40S GPU-seconds. AA est. ≈0.17 | — | — | — | 5.65% / 83× | fp16, batch 24, Flash-Attention 2 |
| Replicate (community) | `victor-upmeet/whisperx` | A100 GPU-seconds. AA est. ≈0.64 | — | WhisperX diarization and word alignment | "a few hours" | 4.11% / 70× | WS10 (ID-015): AA measured version `f36b64c16208` (2024-03-04); the current default `655845d6190e` (2026-05-13) is not benchmarked, so pin the version (S-125) |
| HF hf-inference | `openai/whisper-large-v3` | Billed by compute time | — | return_timestamps | n/v | — | Mostly CPU since July 2025 |
| Lemonfox | single model | 0.1667 (EU endpoint 0.20) | — | speaker_labels (≤4 speakers), word timestamps | 100 MB / 1 GB URL | — | "Deleted immediately after processing" |
| OVHcloud | `whisper-large-v3` | 0.1626 | — | — | 2 GB / 3 h | — | WS10 (COM-011): vendor states EU hosting, zero data retention except billing data, no training on customer data, 400 requests/min per project (marketing page, S-134) |
| NVIDIA build (trial) | `openai/whisper-large-v3` | Free development API | — | Transcribe and translate | Rate-limited | — | Not a production route. WS10: the Trial ToS allow content use to improve NVIDIA models and bar personal data (§3.4) |
| Baseten (dedicated) | Per deployment | GPU-hour (RTX PRO 6000 $4.00/h) | WebSocket | — | — | Vendor claims 1800× | |
| SageMaker JumpStart | `huggingface-asr-whisper-large-v3` | Instance-hour | — | — | — | — | Runs in the customer's account |
| Microsoft Foundry | `openai-whisper-large-v3` (v8, GA) | VM-hour | — | — | — | — | Batch "coming soon" |

#### Whisper large-v3-turbo

Licence: MIT per the HF card and OpenAI's README (S-110). OVH's page says Apache 2.0 (see C3).

| Host | API model id | $/h batch | AA | Notes |
| --- | --- | --- | --- | --- |
| Cloudflare | `@cf/openai/whisper-large-v3-turbo` | **0.0308** (46.63 neurons/min) | — | 720 RPM for the ASR task; ZDR; no training on customer content; 10K free neurons/day |
| Groq | `whisper-large-v3-turbo` | **0.04** | 4.62% / **432×** | Dev tier 400 RPM, 400K audio-s/h |
| OVHcloud | `whisper-large-v3-turbo` | 0.0509 | — | WS10: 2 GB / 3 h limits; EU hosting, zero retention and no training per vendor (S-134) |
| Telnyx | `openai/whisper-large-v3-turbo` | 0.90 (AA-listed; Telnyx price not re-checked) | 5.53% / 32× | ~~Known only from AA~~ WS10 (ID-012): listed in Telnyx's docs as the default model; "Returns text only - no timestamps regardless of response_format" (S-116, re-checked) |
| DeepInfra, Prime Intellect | `openai/whisper-large-v3-turbo` | n/v | — | HF mapping only |
| hf-inference | same | Compute-time | — | |
| JumpStart / Bedrock Marketplace | `huggingface-asr-whisper-large-v3-turbo` / listing | Instance-hour | — | Bedrock: no Converse API |

#### Other Whisper routes

- **Whisper large-v2** (MIT per OpenAI's README; HF metadata Apache-2.0; WS10, C3):
  - OpenAI `whisper-1`: $0.36/h, marked Deprecated, 4.06% / 32×. ~~That whisper-1 is large-v2 comes from AA metadata only.~~ WS10 (ID-008): OpenAI's 2023 API launch post says "We've now made the large-v2 model available through our API" as `whisper-1` (S-108, re-checked); AA's label agrees. **WS10:** the route shuts down on 2027-02-26 (notice 2026-08-26; replacements `gpt-live-transcribe` or `gpt-transcribe`, S-107). Every whisper-1 comparison (B-152…157) is for an endpoint with a fixed end date. The open weights and the other large-v2 routes are unaffected.
  - Replicate v2 version: AA est. ≈$0.16/h, 4.16% / 2.2×.
  - SageMaker JumpStart `huggingface-asr-whisper-large-v2` (self-managed endpoint; WS10, ID-023, re-checked). It is unaffected by the whisper-1 shutdown.
- **Cloudflare `@cf/openai/whisper`:** $0.0272/h, but the checkpoint size is not disclosed (low confidence).
- **Cloudflare `@cf/openai/whisper-tiny-en`:** ~~Beta, deprecated 2026-11-20.~~ **Retired (WS10).** Since 2026-11-20 requests fail with HTTP 410 Gone, error code 5028. Cloudflare's suggested replacement is `@cf/deepgram/nova-3`, which is proprietary (S-101).
- **Groq `distil-whisper-large-v3-en`:** retired 2025-08-23.

#### NVIDIA models

| Model (licence) | Host | API model id | $/h batch / stream | Native features | AA | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Parakeet TDT 0.6B v3 (CC-BY-4.0; WS10, ID-013: 25 European languages) | Together | `nvidia/parakeet-tdt-0.6b-v3` | **0.09 / 0.21** | Word timestamps; automatic language detection (card) | 4.55% / **595×** | Fastest open-weight entry in AA |
| | Prime Intellect | same | n/v | | — | HF mapping only |
| | NVIDIA build (trial; WS10, ID-013) | v3 profile of the `parakeet-tdt-0_6b-v2` NIM page | Free development API | | — | The page says the NIM has two profiles, v2 (English only) and v3 (25 European languages) (S-089; build.nvidia.com returned 503 to the fixer) |
| | Telnyx (WS10, ID-012/013) | `nvidia/parakeet-v3` | Not captured | Diarization (≤8 speakers) and word timestamps via `model_config`; WebSocket gives final results only | — | Telnyx calls it "self-hosted NVIDIA Parakeet" and does not name the checkpoint, so the mapping is by name (S-116, S-117) |
| Parakeet TDT 0.6B v2 (CC-BY-4.0 on HF; catalogue names NVIDIA AI Foundation Models Community License) | NVIDIA build | Function `d3fe9151…` | Free development API | Punctuation, word timestamps | 6.43% / 153× | Playground limit 5 min |
| | JumpStart (NIM) | `nvidia-parakeetvtdt-0-6b-v2` | Instance-hour | | — | |
| Parakeet CTC 1.1B ASR **NIM** (model version Parakeet-1.1b-ctc-en-us-asr-set-6.0, Riva ≥2.15; NVIDIA Community Model License). Record `nvidia/parakeet-ctc-1.1b-asr` (WS10 split) | NVIDIA build | `nvidia/parakeet-ctc-1.1b-asr` | Trial; streaming and batch | NIM can add a Sortformer diarizer | — | WS10: NVIDIA does not link this NIM to the HF checkpoint `nvidia/parakeet-ctc-1.1b` (CC-BY-4.0, NeMo + Suno.ai, "isn't supported yet by Riva"). That checkpoint has no verified hosted route |
| | JumpStart (NIM) | `nvidia-parakeet-1-1b-ctc-en-us-asr` | Instance-hour | | — | |
| Parakeet RNNT 1.1B (CC-BY-4.0 per Hub API; WS10) | Replicate (community Cog) | `nvidia/parakeet-rnnt-1.1b` | L40S GPU-seconds | | — | Tier D |
| Canary 1B (HF: **CC-BY-NC-4.0, non-commercial**; en, de, es, fr; WS10) | NVIDIA build | `nvidia/canary-1b-asr` | — | | — | **Retired (WS10).** Deprecated 2026-11-22 and unsupported since 2026-11-23 09:00 UTC (S-053). The self-hosted NIM is still listed (S-054) |
| Canary-Qwen 2.5B (CC-BY-4.0, English) | Replicate | `nvidia/canary-qwen-2.5b:afba…` | GPU-seconds. AA est. ≈0.32 | | 4.27% / 5.8× | AA needed 30-second chunking |
| **Nemotron 3.5 Transcribe 30B-A4B** (OpenMDW-1.1) | DeepInfra | `nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B` | **0.12** (AA-listed) / — | **Native speaker tags `<spk:N>`** and word timestamps (model card); up to 1 h; 40 languages | **3.42%** / 117× | ~~Best open-weight batch entry in AA.~~ WS10 (N-01): best open-weight batch entry **on a third-party host** in AA; Voxtral Small on Mistral's own API scores 2.77% (S-132). Precision served not disclosed |
| | Prime Intellect | `nvidia/nemotron-3.5-transcribe` | n/v | | — | |
| | HF router | `…:deepinfra` or `…:primeintellect` | Provider price passed through | | | HF's STT guide example model |
| | NVIDIA build | `nvidia/nemotron-transcribe` (WS10, ID-020) | Trial | | — | Not deprecated; trial terms (S-097; verifier quote, build.nvidia.com returned 503 to the fixer) |
| Nemotron 3.5 ASR Streaming 0.6B (OpenMDW-1.1; 40 language-locales, 32 usable out of the box; cache-aware FastConformer-RNNT, 600M; optional language detection; WS10, ID-010) | Together | `nvidia/nemotron-3.5-asr-streaming-0.6b` | — / **0.09 or 0.27, conflicting Together pages** (realtime only; WS10, C5) | | — | |
| | DeepInfra | `nvidia/Nemotron-3.5-ASR-Streaming-Multilingual-0.6b` | n/v | | — | |
| | fal | `nvidia/nemotron-asr-multilingual/asr` | n/v | | — | fal page 404 |
| **Nemotron Speech Streaming EN 0.6B** = Nemotron 3 ASR, English (NVIDIA Open Model License); `nvidia/nemotron-speech-streaming-en-0.6b` (WS10 re-key) | NVIDIA catalogue (en-US profile; C6) | `cache-aware-parakeet-rnnt-en-US-asr-streaming-{80,160,560,1120}ms` | Trial | | Streaming 8.38% → 5.36% | WS10: these AA rows moved here from the 3.5 record. See §3.3 |
| | Together | `nvidia/nemotron-3-asr-streaming-0.6b` (Together alias) | — / **0.09 or 0.27, conflicting Together pages** (WS10, C5) | | Streaming 7.03% at 80 ms | Identity now medium confidence; the served checkpoint revision is not disclosed |
| Parakeet-ultra (Moondream fine-tune, CC-BY-4.0) | Prime Intellect | `moondream/parakeet-ultra` | n/v | | — | Vendor: Open ASR mean 5.80 vs 6.26 for Parakeet v3 (B-026/027) |

#### Qwen, Cohere, IBM, Mistral, MOSS and Microsoft models

| Model (licence) | Host | API model id | $/h batch / stream | Native features | AA | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Qwen3-ASR 1.7B (Apache-2.0) | DeepInfra, Prime Intellect | `Qwen/Qwen3-ASR-1.7B` / `qwen/qwen3-asr-1.7b` | n/v | Streaming via vLLM backend only (card). WS10 (ID-018): word timestamps need the separate Qwen3-ForcedAligner-0.6B (11 languages, ≤5 min) and are not returned when streaming (card, re-checked) | — | HF mappings |
| | Baseten (dedicated) | Library `qwen3-asr-1-7b` | GPU-hour; WebSocket | Optional Nemotron-3-Diarization add-on | — | Vendor: ≤64 streams per RTX PRO 6000 at P90 <1 s. WS10: the only hosted Qwen3-ASR route that documents streaming |
| | JumpStart | `huggingface-asr-qwen3-asr-1-7b` | Instance-hour | | — | |
| Qwen3-ASR 0.6B (Apache-2.0) | DeepInfra, Prime Intellect | `Qwen/Qwen3-ASR-0.6B` | n/v | | — | HF mappings |
| Cohere Transcribe 03-2026 (Apache-2.0; repo gated). WS10: Cohere's "first-generation" model; Cohere recommends Transcribe 2 for new projects | fal | `fal-ai/cohere-transcribe` | **0.25** (WS10: assumes billing per second of audio; fal says only "per seconds") | 14 languages. WS10: **no timestamps, no diarization, no language detection** (Cohere docs) | — | Only verified third-party host. WS10 (COM-020): Cohere says it is also on Microsoft Foundry as `coherelabs-cohere-transcribe-03-2026` (vendor-stated, not checked on Foundry; S-112) |
| | Cohere (own API) | `cohere-transcribe-03-2026` | AA price field 0. WS10 (COM-020): free, rate-limited API for experimentation (explains AA's 0); production via Model Vault, billed per GPU-hour (S-111) | 25 MB per request; Conformer encoder + Transformer decoder | 4.57% / 265× | ~~Known from AA only~~ WS10: documented in Cohere's docs (S-111). It is Live, not deprecated (S-112, S-113) |
| **Cohere Transcribe 2** (Apache-2.0, ungated; WS10 addition) | Cohere (own API) | `cohere-transcribe-2.0` | Not captured | 2B; 14 languages; **word timestamps, automatic language detection**; no speaker identification; 25 MB | — | Hub repo created 2026-12-04; no HF provider mapping; not in the AA snapshot |
| **Cohere Transcribe 2 Nano** (Apache-2.0, ungated; WS10 addition) | Cohere (own API) | `cohere-transcribe-2.0-nano` | Not captured | 450M; same features as Transcribe 2 | — | Same as above |
| Granite Speech 4.1 2B (Apache-2.0) | Replicate (official listing) | `ibm-granite/granite-speech-4.1-2b` | WS10 (ID-014): $0.03 per million input tokens, $0.25 per million output tokens (Replicate billing metadata, L40S); no $/audio-hour without the audio-token rate | No diarization in base model | — | WS10 (ID-021): superseded by `ibm-granite/granite-speech-5.0-2b` (Apache-2.0, card release 2026-10-20), for which no hosted route was found (S-131) |
| Voxtral Mini 4B Realtime 2602 (Apache-2.0) | Baseten | `mistralai/Voxtral-Mini-4B-Realtime-2602` | GPU-hour; WebSocket, 16 kHz PCM | | — | |
| | JumpStart | `huggingface-asr-voxtral-mini-4b-realtime-2602` | Instance-hour | | — | |
| | Mistral (own API) | `voxtral-mini-transcribe-realtime-2602` | — / 0.36 (AA only; historical, Mistral's pricing page no longer lists it) | | Streaming 4.48%, time-to-final 671 ms (measured on the deprecated API version) | **WS10: deprecated 2026-10-31, retires 2027-04-30; not for new builds.** Successor `voxtral-mini-transcribe-realtime-3-0` ($0.48/h, Public Preview, no open weights listed). Mistral's model page links this id to the HF checkpoint (S-090) |
| Voxtral Small 24B 2507 (Apache-2.0) | Mistral (own API) | `voxtral-small-2507` | 0.24 (AA) | | **2.77%** / 60× | |
| | DeepInfra | `mistralai/Voxtral-Small-24B-2507` | 0.18 (AA) | | 3.45% / 15× | Known from AA only; low confidence (WS10, ID-025) |
| | OpenRouter → Mistral | `mistralai/voxtral-small-24b-2507` | Audio price unit not stated | | — | Endpoint tagged ZDR |
| Voxtral Mini 3B 2507 (Apache-2.0) | DeepInfra | `mistralai/Voxtral-Mini-3B-2507` | 0.06 (AA) | | 3.84% / 50× | AA needed 9-minute chunking. WS10 (ID-022): Mistral's own API version was deprecated 2026-02-27 and retired 2026-05-31 (re-checked), and Together removed it from serverless on 2026-06-11. This AA-only DeepInfra route is low confidence (S-095, S-105) |
| MOSS-Transcribe-Diarize (Apache-2.0) | Baseten (dedicated) | `OpenMOSS-Team/MOSS-Transcribe-Diarize` | GPU-hour | **Native diarization**: the model card says it assigns anonymous speaker labels such as [S01] "without a separate diarization pipeline"; on by default on Baseten. 50+ languages; ≤90 min; OpenAI-compatible | — | ~~Card not read directly~~ WS10 (ID-011): card read and re-checked (S-074); released 2026-07-09 |
| Phi-4-multimodal-instruct (MIT) | Microsoft Foundry | `Phi-4-multimodal-instruct` v2 | Serverless or managed; price not captured | | — | Vendor WER 6.14% as of 2025-02-18 (B-045) |

#### Proprietary partner models (comparison only)

- **Deepgram Nova-3:**
  - Cloudflare `@cf/deepgram/nova-3`: $0.312/h over HTTP and $0.552/h over WebSocket, with a `diarize` parameter and (WS10) a `mip_opt_out` parameter (C4).
  - Telnyx: $0.30/h (AA).
  - Deepgram direct (AA): $0.258/h batch and $0.462/h streaming (WS10: AA figures, not first-party verified; C5).
  - Together: dedicated endpoints only.
- **Deepgram Flux** (WS10, ID-016: API model `flux-general-en`, English; word timestamps; no diarization; `flux-general-multi` covers 10 languages; S-119, S-120):
  - Cloudflare: WebSocket only, $0.462/h, the same as Deepgram direct per AA.
  - Together: dedicated endpoints only.

### 3.2 Same weights, different host: independent evidence (AA batch snapshot, B-046…163)

**Whisper large-v3**, all figures from the same AA run conditions:

| Host route | $/h | AA-WER Index | AgentTalk | Earnings22 | VoxPopuli | Speed: median (p05–p95) | Rows |
| --- | --- | --- | --- | --- | --- | --- | --- |
| fal `fal-ai/whisper` | ≈0.41 (AA est.) | **4.07%** | 3.44% | 7.00% | **2.41%** | 86.2× (19.3–138.6) | B-058…063 |
| Replicate `whisperx` | ≈0.64 (AA est.) | 4.11% | 3.27% | **6.93%** | 2.95% | 69.7× (18.0–76.2) | B-088…093 |
| Groq | 0.111 | 4.49% | 3.33% | 8.02% | 3.27% | **309.9×** (247.5–327.3) | B-046…051 |
| Together | 0.09 | 4.53% | 3.34% | 7.85% | 3.58% | 296.8× (237.0–342.6) | B-052…057 |
| fal `wizper` (modified) | ≈0.070 (AA est.) | 4.69% | **3.05%** | 7.38% | 5.27% | 36.7× (16.3–183.1) | B-064…069 |
| Replicate `incredibly-fast-whisper` | ≈0.17 (AA est.) | 5.65% | 4.44% | 10.20% | 3.50% | 82.9× (42.5–92.6) | B-082…087 |
| DeepInfra | 0.027 (AA-listed) | 6.41% | 6.30% | 9.71% | 3.34% | 164.6× (84.0–190.6) | B-070…075 |
| Replicate `openai/whisper` | ≈0.18 (AA est.) | **10.06%** | 3.79% | **29.18%** | 3.48% | **2.9×** (2.1–5.3) | B-076…081 |

How far apart the hosts are:

- AA-WER Index: 4.07–10.06%, a factor of 2.5.
- Earnings22: 6.93–29.18%, a factor of 4.2. WS10 (N-08): Earnings22-Cleaned-AA is only 6 calls (~115 min), so one or two failed files can drive a host's value; treat this factor as indicative.
- Speed: 2.9–310×.
- Price: $0.027–0.64/h.
- Host pipeline matters as much as the choice of model. Root-cause analysis is in C1.

#### Other same-model pairs

- **Whisper v3 turbo:** Groq 4.62%, 432×, $0.04/h vs Telnyx 5.53%, 32×, $0.90/h (B-094…105).
- **Voxtral Small 24B:** Mistral's own API 2.77%, 60×, $0.24/h vs DeepInfra 3.45%, 15×, $0.18/h (B-123…134).
- **Whisper large-v2:** OpenAI whisper-1 4.06%, 32× vs Replicate 4.16%, 2.2× (B-152…163).
- **Deepgram Nova-3** (proprietary control): Deepgram direct 5.18%, 642× vs Telnyx 4.82%, 356× (B-201…206).
  - Even a closed model differs by host, which points to request handling such as chunking, endpointing and network as part of the cause.

**Best open-weight batch accuracy reachable as a cloud API** (AA snapshot):

1. Voxtral Small on Mistral: 2.77% (the developer's own API).
2. Nemotron 3.5 Transcribe on DeepInfra: 3.42%, about $0.12/h.
3. Voxtral Small on DeepInfra: 3.45%.
4. Voxtral Mini 3B on DeepInfra: 3.84%.

Nemotron 3.5 Transcribe is also the only one of these with documented native speaker attribution.

### 3.3 Streaming routes for open weights (AA streaming snapshot, B-164…212)

| Model | Host | Protocol | $/h stream | AA streaming WER Index | Time to final (ms) | First partial (ms) |
| --- | --- | --- | --- | --- | --- | --- |
| Voxtral Mini Transcribe Realtime 2602 (**API deprecated 2026-10-31, retires 2027-04-30**, WS10) | Mistral (own) | WebSocket | 0.36 (AA, historical) | **4.48%** | 671 | 300 |
| Nemotron 3 ASR (English) streaming, NVIDIA catalogue (WS10 re-map from 3.5; AA's model label still says 3.5), 80 ms chunks | NVIDIA catalogue | gRPC | Trial | 8.38% | 73 | 41 |
| same, 160 ms | NVIDIA catalogue | gRPC | Trial | 7.61% | 98 | 73 |
| same, 560 ms | NVIDIA catalogue | gRPC | Trial | 5.96% | 252 | 215 |
| same, 1120 ms | NVIDIA catalogue | gRPC | Trial | 5.36% | 418 | 362 |
| Nemotron 3 ASR (English) streaming, 80 ms | Together | WebSocket | 0.09 or 0.27 (Together's pages conflict; AA shows 0; WS10, C5) | 7.03% | **70** | 62 |
| Nemotron 3.5 ASR Streaming (multilingual) | Together | WebSocket | 0.09 or 0.27 (conflicting; WS10, C5) | not in AA | — | — |
| Whisper v3 / Parakeet v3 realtime | Together | WebSocket (server VAD, 16 kHz PCM) | 0.21 | not in AA | — | — |
| Voxtral Mini 4B Realtime | Baseten | WebSocket | GPU-hour | not in AA | — | — |
| Qwen3-ASR 1.7B | Baseten | WebSocket harness | GPU-hour; vendor P90 <1 s at 64 streams (B-044) | not in AA | — | — |
| *(proprietary)* Deepgram Nova-3 / Flux | Cloudflare WebSocket ($0.552 / $0.462); Deepgram direct in AA | WebSocket | 0.462 direct | 6.59% / 5.91% | 66 / 42 | — |

What the streaming data shows:

- **Chunk size sets the trade-off.** For Nemotron 3 ASR (English) streaming on the NVIDIA catalogue, WER falls from 8.38% to 5.36% as the chunk grows from 80 to 1120 ms, while time to final rises from 73 to 418 ms. Any "Nemotron streaming WER" quoted without the chunk size is meaningless.
- **Accuracy versus latency across models.** Voxtral Mini Realtime is the most accurate open-weight streamer in the AA snapshot but has about 10× the time to final of Nemotron at 80 ms.
- **WS10: the Voxtral result was measured on a deprecated API.** Mistral deprecated `voxtral-mini-transcribe-realtime-2602` on 2026-10-31 and retires it on 2027-04-30. Treat 4.48% / 671 ms as historical evidence for the open checkpoint. For a durable route, use the HF weights (self-host, Baseten, SageMaker JumpStart); none of those routes has independent numbers.

### 3.4 Host policies: retention, training use, residency, maturity, BYOK

| Host | Retention | Training use | Regions / residency | Maturity |
| --- | --- | --- | --- | --- |
| Groq | Not retained by default; up to 30-day reliability/abuse logs unless ZDR is enabled; batch files kept up to 30 days (S-003) | WS10 (COM-004): Not Independently Verified. The data page has no training statement and Groq's legal pages were unreachable | WS10: retained customer data (logs, batch files) is stored in GCP buckets in the US; SCCs cover transfers; processing region not stated (S-003) | Production models table |
| Cloudflare | Zero data retention for standard inference (S-013) | No training on Customer Content by Cloudflare. Exception (WS10): **both** Deepgram partner routes, nova-3 and Flux, expose Deepgram's `mip_opt_out`. It defaults to false on Flux; no default is shown for nova-3. Requests therefore appear to enter Deepgram's Model Improvement Program unless opted out, and opting out may change the price (C4) | Not captured | whisper-tiny-en retired 2026-11-20 (HTTP 410; WS10) |
| Together | New organisations start with ZDR, prompt storage off by default; batch files kept 7 days (S-080, S-081) | Opt-in only; off by default | US-only processing via `us-api.together.ai` for select models (WS10: covers where requests are processed, not where data is stored, logged or routed); EU via dedicated endpoints or VPC | Serverless and dedicated |
| fal | ~~Retention period for inference payloads not stated.~~ **WS10:** "Request inputs and outputs are stored in the platform for 90 days by default" (S-122). Storage can be disabled per request with the header `X-Fal-Store-IO: 0`, and CDN file expiry is configurable. Zero Data Retention is not on by default and is arranged through fal sales. App logs are controlled by the deployment owner. For meeting audio, always send `X-Fal-Store-IO: 0` and a short expiry | Not stated | Not captured | Wizper is "Experimental" |
| Replicate | API predictions deleted after 1 h; web-UI predictions kept indefinitely (S-082) | ~~Not stated~~ WS10 (COM-017): Terms s5.2 license inputs and outputs only to provide the service, train customer-requested derivative (fine-tuned) models and build aggregated, anonymised Resultant Data; no grant to train Replicate's general models found (S-124; not legal advice) | Not captured | Community wrappers vary (Tier D) |
| DeepInfra, Prime Intellect, Novita, Fireworks | n/v (blocked) | n/v | n/v | n/v |
| HF router | ~~Passes through to the provider's policy.~~ WS10 (COM-022): HF does not store request bodies or responses; debug logs are kept up to 30 days without user data or tokens (S-128). The serving provider's policy then applies. Speech provider selection is delegated to OpenRouter, whose handling of that hop is not documented, and OpenRouter may route to providers not listed in the user's settings (all ZDR) unless "Other OpenRouter providers" is turned off. Pin the provider with a `:provider` suffix for meeting audio (S-043) | HF stores no user data for training (S-128); then the provider's policy | Provider's | No HF markup (S-045) |
| Lemonfox | "Deleted immediately after processing" (marketing claim) | Not captured | EU-only processing via `eu-api` (+20% price) | — |
| OVHcloud | WS10 (COM-011): vendor states "zero data retention", keeping only billing data (marketing page, no DPA checked; S-134) | WS10: "Your data is never used to train our models" (S-134) | WS10: "hosted and run in the European Union"; data centre not named | Catalogue GA; 400 requests/min per project |
| NVIDIA build | Playground: "audio not stored" (Whisper page). **WS10:** that sentence covers only the playground. The governing API Trial ToS (v. 2025-09-19) say content is not stored or used after each session (s2.3), but use is logged for security and abuse monitoring (s3.3) (S-123) | **WS10:** Trial ToS s3.3(iv): NVIDIA collects User Content and Generated Content, without identifying users, "to improve NVIDIA products and services, including AI models". s2.6(a) and s4.3 bar uploading personal data unless the service expressly permits it, so **do not send real meeting audio** (S-123) | Not captured | Trial only; rate-limited and throttled. ~~Production means self-hosting NIM.~~ WS10 (COM-015): Trial ToS s1.4 allow internal testing and evaluation only; production needs a paid Subscription from NVIDIA or a Service Provider, or a self-hosted NIM (its licence terms not verified) (S-123) |
| Baseten | Dedicated deployment run by the vendor | Not captured | Not captured | — |
| SageMaker, Bedrock Marketplace, Microsoft Foundry managed compute | Customer-controlled (runs in the customer's account) | n/a | Customer-chosen region | Foundry v8 GA |
| Microsoft Foundry serverless API (Phi-4-multimodal; WS10, COM-021) | Microsoft is the data processor; models are stateless; prompts and outputs are not shared with the model provider (S-129) | Not used to train Microsoft's, the provider's or third parties' models (S-129) | Processed within the deployment's geography, possibly across regions in it | — |
| OpenRouter → Mistral | Endpoint tagged ZDR | Not captured | Not captured | — |
| OpenAI whisper-1 | Not captured | Not captured | Not captured | Deprecated. **WS10:** notice 2026-08-26, **shutdown 2027-02-26**; replacements `gpt-live-transcribe` or `gpt-transcribe`, both proprietary (S-107) |

**BYOK.** Every route authenticates with a per-account API key, cloud IAM, or an HF token, so BYOK is **technically** possible on every host. ~~An app can therefore let users bring their own key on every host.~~ **WS10 correction:** technical feasibility is not permission. Some hosts' terms restrict sharing credentials. Per host (S-106, S-109, S-124, S-126, S-127; OpenAI and Cloudflare terms re-checked 2026-12-13):

| Host | What the terms say about credentials | BYOK reading |
| --- | --- | --- |
| OpenAI (whisper-1) | Services Agreement s3.3(g): customer will not "buy, sell, or transfer API keys from, to, or with a third party"; s3.1 bars sharing credentials between users | Restricted. Have users call OpenAI directly from their side, or get legal review |
| Replicate | Terms bar disclosing Login Credentials, including security keys and tokens, to anyone but the Authorized User | Restricted; legal review needed |
| Cloudflare | Self-Serve Subscription Agreement s2.3: third-party access "by providing your API token or using OAuth" is "at your sole risk" | Permitted at the user's risk; use scoped tokens |
| Hugging Face, Together | No explicit token-sharing clause found (HF bars sharing passwords; Together bars transferring or reselling the Services) | Likely permissible; confirm |
| Groq | Legal pages unreachable here | Not Independently Verified |
| DeepInfra, Prime Intellect, Fireworks, Novita | Blocked by the corporate filter | Not Independently Verified |
| Other hosts | Terms not reviewed for credential sharing | Not Independently Verified |

This is not legal advice; confirm with counsel. The route `byok` fields are `yes` only on live Together, HF and Cloudflare routes, `n/a` on the three retired routes, and `unknown` elsewhere. Each route's `auth` field now carries the per-host note.

- The practical friction is on Cloudflare (needs account id plus token) and on AWS and Azure (an endpoint must be deployed first).
- Through the HF router, a single HF token reaches DeepInfra, fal, Together, Prime Intellect and hf-inference. The downstream host's terms still apply.

**SLAs.** No host's SLA document was captured (see §5).

### 3.5 Quantised or modified serving variants

| Host | Model | Variant served | Evidence |
| --- | --- | --- | --- |
| fal Wizper | Whisper large-v3 | fal-optimised and "Experimental"; claims "same WER, double the performance" | S-041. AA shows WER Index +0.62 points vs `fal-ai/whisper` and a *lower* median speed (C2) |
| Replicate incredibly-fast-whisper | Whisper large-v3 | Transformers fp16, batch 24, Flash-Attention 2, chunked pipeline | S-035 (Tier D) |
| Replicate whisperx | Whisper large-v3 | WhisperX pipeline: VAD cutting, batching, alignment, diarization | S-036 (Tier D) |
| Baseten | Whisper large-v3 | "Optimised pipeline"; claims 1800× | S-063 (B-043) |
| NVIDIA NIM | Nemotron ASR Streaming | INT8 for every profile | S-054 |
| NVIDIA NIM | Nemotron 3.5 Transcribe | Decoder in BF16, FP8 or NVFP4 depending on GPU (L40S is FP8 only). NIM-optimised serving is not upstreamed; open vLLM is about 2× slower | S-054, S-027 |
| HF | Nemotron 3.5 Transcribe | Separate `-FP8`, `-NVFP4` and `-GGUF` repos | S-057 |
| Together | All models | "Hosted at full precision", not distilled. WS10 (COM-016): Together's own serverless table lists FP8 and NVFP4 for several chat models and no precision for ASR models, so treat this as a vendor claim | S-080, S-018 |
| DeepInfra | All models | Not disclosed (docs blocked). OpenRouter tags some DeepInfra *LLM* endpoints fp4, which says nothing about ASR | S-048 |
| Groq, Cloudflare, Lemonfox, OVH, Prime Intellect, Telnyx | — | Not disclosed | — |

### 3.6 Decision-relevant summary

1. **The host changes accuracy about as much as the model does.**
   - The same Whisper large-v3 weights score 4.07–10.06% on the AA-WER Index and 6.93–29.18% on long-form Earnings22 (WS10: Earnings22 is only 6 calls, ~115 min, so that spread is indicative).
   - Never assume a model's leaderboard WER carries over to a host. Use route-level evidence.
2. **Cheapest credible per-hour routes:**
   - Whisper turbo on Cloudflare ($0.031/h) or Groq ($0.04/h; ~~fastest in AA~~ WS10, N-02: the fastest **Whisper** route in AA at 432.5×; Together's Parakeet v3 and Deepgram Nova-3 are faster; S-132).
   - Whisper v3 or Parakeet v3 on Together ($0.09/h batch, $0.21/h realtime). On Together, Parakeet v3 reaches 595× at 4.55%.
   - DeepInfra's AA-listed $0.027/h for Whisper v3 comes with the second-worst large-v3 accuracy.
3. **Best accuracy with native speaker attribution:** Nemotron 3.5 Transcribe. DeepInfra serves it at about $0.12/h, scoring 3.42% in AA; it is also reachable through the HF router and Prime Intellect. Caveats:
   - ~~The OpenMDW-1.1 licence needs legal review.~~ WS10 (COM-009; licence text re-checked): OpenMDW-1.1 grants permission "to deal in the Model Materials without restriction", free of charge. Distributors must keep the agreement and notices. Rights end if the user sues claiming the materials infringe a patent or copyright. It puts no restrictions on outputs, and the user is "solely responsible" for clearing other people's rights. It reads as permissive; this is not legal advice.
   - The precision DeepInfra serves is not disclosed.
   - WS10 (COM-024): DeepInfra's price ($0.12/h is an AA listing), data retention, training use and terms (including BYOK) are unverified because the host is blocked here. Check them before adoption.
4. **Open-weight streaming exists but is thin:**
   - Together realtime: Whisper and Parakeet at $0.21/h. Nemotron (3 English and 3.5 multilingual) at **$0.09/h or $0.27/h**: Together's pricing and model pages say $0.0015/min, its docs catalogue says $0.0045/min (WS10, C5). At $0.09/h Nemotron would be Together's cheapest realtime route rather than its dearest; do not rank it on price until Together confirms.
   - NVIDIA trial endpoints.
   - Baseten dedicated WebSocket deployments.
   - Mistral's own Voxtral Realtime API. **WS10: deprecated 2026-10-31, retires 2027-04-30, so not an option for new builds.** Its successor (Realtime 3) lists no open weights.
   - Independent streaming numbers exist only for the English Nemotron 3 ASR model (NVIDIA catalogue, Together) and Voxtral Realtime (Mistral's now-deprecated API). The multilingual Nemotron 3.5 streaming model has none (WS10 re-map, C6).
5. **Native diarization among hosted open weights is rare.** Only Nemotron 3.5 Transcribe (model card) and MOSS-Transcribe-Diarize (model card and Baseten documentation; WS10) have it. Every other offering is a host-side add-on:
   - Together `diarize`
   - fal `diarize`
   - WhisperX
   - Lemonfox `speaker_labels` (≤4 speakers)
   - NIM Sortformer: drops **Parakeet CTC 0.6B** NIM throughput from 3707× to 170× (self-hosted NIM on H100, B-036/037). WS10 (ID-017): this is NVIDIA's Parakeet-0.6B-CTC en-US NIM, not the recorded Parakeet CTC 1.1B
   - Baseten Nemotron-3-Diarization

### 3.7 Proposed cross-host verification protocol (not executed)

To turn the AA evidence (Tier B) into reproducible Tier A evidence for shortlisted routes:

1. Use public audio only, with fixed revisions. Cover 5, 15, 30, 60 and 120 minutes; 2-, 4- and 8-speaker meetings; and phone audio. For example: AMI SDM, Earnings22 full calls, VoxPopuli English, plus a multilingual set.
2. Send byte-identical files to every route. Record the model identifier, version hash (Replicate), endpoint, request parameters (language, prompt, chunking, diarize) and the date.
3. Score with the Whisper normalizer on full parent files. Report WER, cpWER/WDER where the route diarizes, end-to-end speed factor (median, p05, p95 over ≥3 runs at different times) and billed cost from invoices.
4. For streaming, replay audio in real time and measure time to first partial and time to final from VAD end of speech, at each chunk setting.
5. Store raw transcripts so any host-to-host difference can be traced to segmentation, decoding or truncation.

---

## 4. Contradictions and root-cause notes

Format: hypothesis → evidence → verdict. Both sides of every contradiction are kept in the data files.

### C1. Same Whisper large-v3 weights, very different WER across hosts (B-046…093)

- **H1, long-form failure on Replicate `openai/whisper`.**
  - Evidence: Earnings22 is 29.18% while AgentTalk (3.79%) and VoxPopuli (3.48%) are normal. Speed is 2.9× on a T4. AA ran this route on full files, with no chunking recorded.
  - Verdict: **likely.** The error is confined to 14–22-minute files, consistent with sequential long-form decoding failures (repetition, drops or truncation). The exact mechanism is not published.
- **H2, a chunked, batched pipeline without long-form merging (incredibly-fast-whisper).**
  - Evidence: Earnings22 10.20% and AgentTalk 4.44%. The README says Transformers chunking with batch 24.
  - Verdict: **plausible.**
- **H3, DeepInfra decoding, precision or preprocessing.**
  - Evidence: AgentTalk is 6.30% against 3.27–3.79% on every other full-pipeline host, while VoxPopuli (3.34%) is normal. The damage targets the conversational, number-dense set and long-form Earnings22 (9.71%). Precision and decoding parameters are undisclosed and the host docs are blocked.
  - Verdict: **unresolved.** Keep both figures.
- **H4, segmentation in Wizper.**
  - Evidence: VoxPopuli (5–38-second clips) is 5.27% vs 2.41% on `fal-ai/whisper`, while AgentTalk is better (3.05% vs 3.44%). Wizper exposes `max_segment_len` 10–29.
  - Verdict: **plausible.** fal's "same WER" claim fails on VoxPopuli and the overall index, and holds on AgentTalk.
- **H5, text normalisation differences.**
  - Verdict: **ruled out within AA.** One normaliser was applied to all routes. Vendor numbers such as Groq's 10.3% are not comparable to AA (see C7).

### C2. Vendor speed claims vs independent measurement

- **Groq.**
  - Groq documents 189× for v3 and 216× for turbo (B-002, B-005). AA measured 310× and 432× end-to-end (B-050, B-098).
  - Hypothesis: Groq's figure is older or measured on shorter audio, where fixed overhead dominates; AA uses many long files.
  - Verdict: **not comparable.** Both are preserved, and AA's figures are higher.
- **fal Wizper.**
  - fal claims "double the performance". AA's median is 36.7× for Wizper vs 86.2× for `fal-ai/whisper`, although Wizper's p95 is higher (183× vs 139×).
  - Verdict: **not supported at the median** under AA's conditions, possibly true for warm or short jobs.
- **Throughput figures vs API speed.** These measure different quantities and must never be ranked together:
  - Baseten: 1800× (B-043).
  - NIM on H100: Whisper 90× at 1 stream and 370× at 32 streams (B-031/032).
  - NIM: Nemotron 3.5 Transcribe 2238× on an RTX PRO 6000 in NVFP4 (B-023), against 117× end-to-end on DeepInfra (B-121).
  - Verdict: **not contradictions.** Single-GPU throughput under concurrency is a different quantity from single-request API speed.
- **WS10: NIM compute latencies are not live latency.** Three figures were filed under `latency_final_ms` and are now relabelled:
  - Nemotron 3.5 Transcribe returns a 30-second file in 130 ms. This is offline request latency (B-024, now `latency_offline_request_ms`).
  - The NIM per-chunk server processing latencies of 12.4 ms and 6.6 ms exclude network and chunk accumulation (B-038/039, now `latency_chunk_processing_ms`).
  - None of these is time-to-final after end of speech, which AA measures at 42–671 ms including network. Never rank them together.

### C3. Licence metadata conflicts

- **Whisper large-v3.** HF metadata says Apache-2.0 (S-019); Baseten's page says MIT (S-063).
  - ~~Hypothesis: Baseten conflated the Whisper code licence with the weights licence. Verdict: use the HF card; treat the Baseten page as erroneous metadata.~~
  - **WS10 correction (refuted).** OpenAI's own repository README says "Whisper's code and model weights are released under the MIT License", and its LICENSE file is MIT (S-110; re-checked 2026-12-13). Baseten's MIT label therefore matches OpenAI's primary statement. The real conflict is between two OpenAI-published sources: the GitHub README (MIT) and the HF card metadata (Apache-2.0 for large-v3, large-v2 and tiny.en).
  - Verdict: **MIT per OpenAI's README; HF metadata says Apache-2.0.** Both are permissive and both allow commercial use and redistribution. Keep both in the data.
  - WS10 (COM-015): NVIDIA's hosted Whisper page adds that use of the model there is governed by the NVIDIA AI Foundation Models Community License (S-052). That is a host-attached licence on top of MIT/Apache-2.0, as for Parakeet below.
- **Whisper v3 turbo.** HF says MIT (S-020), and OpenAI's README also says MIT (S-110). OVH says Apache 2.0 (S-069).
  - Verdict: **MIT.** OVH's label conflicts with both OpenAI sources.
- **Parakeet TDT v2 and the Parakeet CTC 1.1B NIM.** HF says CC-BY-4.0. NVIDIA's catalogue says the hosted model is governed by the "NVIDIA AI Foundation Models Community License" or "NVIDIA Community Model License" (S-089, S-051).
  - Root cause: different artefacts. One is the hosted API or NIM container, the other the HF checkpoint. WS10: for CTC 1.1B the NIM is a different Riva model version (asr-set-6.0) that NVIDIA does not link to the HF checkpoint, so the two are separate records (`nvidia/parakeet-ctc-1.1b-asr` and `nvidia/parakeet-ctc-1.1b`).
  - Verdict: **both stand** for their own artefacts. Passed to the licensing workstream.
  - ~~Using the cloud route is governed by the route's terms, not the checkpoint licence.~~ **WS10 correction (refuted).** Primary sources say **both layers apply**:
    - NVIDIA build pages: "Your use of this API is governed by the NVIDIA API Trial Service Terms of Use; and the use of this model is governed by the NVIDIA Community Model License" (S-051). The Trial ToS make users responsible for complying with third-party model licences (S-123).
    - Cloudflare: third-party models may be subject to licence terms between the user and the model provider (S-013).
    - Replicate: rights in output are subject to third-party terms of the models used (S-124).
    - Microsoft Foundry: model use is subject to the model's licence terms (S-129).
    - So hosted use is governed by the host's service terms **and** the model licence the host attaches. That licence may differ from the HF checkpoint licence. Review both. This is not legal advice.

### C4. Cloudflare data use vs the Deepgram parameter

- Cloudflare says it does not use Customer Content for training (S-013). The Flux partner model exposes `mip_opt_out`, defaulting to false (S-011).
- **WS10 correction:** this is not a Flux-only exception.
  - The nova-3 partner page has the same boolean. Its text: "Opts out requests from the Deepgram Model Improvement Program. Refer to our Docs for pricing impacts before setting this to true". No default is shown (S-010; re-checked 2026-12-13).
  - Deepgram's MIP doc says opted-out requests are "retained only for the duration necessary to process the request" (S-121).
  - Cloudflare's data-usage page says third-party models may carry the provider's own terms (S-013).
- Hypothesis: the parameter is passed through to Deepgram's Model Improvement Program.
- Verdict: **unresolved.** On both Deepgram partner routes, requests appear to enter Deepgram's programme unless opted out. The conservative choice is to send `mip_opt_out=true`. **It is not cost-neutral:** Cloudflare warns of "pricing impacts", which were not quantified here.

### C5. Price discrepancies

- **Together Nemotron streaming (WS10: a three-way conflict).**
  - AA shows $0 (B-195…200 notes).
  - Together's docs serverless catalogue lists $0.0045/min = $0.27/h, realtime only (S-018; B-016/017).
  - Together's pricing page and both model pages list $0.0015/min = $0.09/h (S-102…104; B-215/216). These were quoted by the WS10 verifiers; the fixer's re-fetch got HTTP 503.
  - ~~Verdict: AA data gap; use Together's page.~~ **Verdict (WS10): unresolved.** Two first-party Together sources differ by 3×. Confirm by quote or invoice before ranking Nemotron streaming on price.
- **fal Whisper.** fal's page shows "$0 per compute second"; AA estimates about $0.41/h.
  - Verdict: the fal field is unpopulated, so **there is no first-party price**; only the AA estimate exists.
- **Cloudflare vs Deepgram direct for Nova-3.** Cloudflare HTTP $0.312/h vs Deepgram direct batch $0.258/h; Cloudflare WebSocket $0.552/h vs direct $0.462/h. Flux is the same price on both ($0.462/h).
  - ~~Verdict: **real**, about 20% markup on Nova-3.~~ **Verdict (WS10, COM-023): about 20% markup on Nova-3 if AA's Deepgram direct prices are current; unresolved.** Cloudflare's prices are first-party (Tier C, confirmed). Deepgram's own pricing page was unreachable, so the direct prices are AA figures (Tier B), not first-party verified. Deepgram plan tiers and any `mip_opt_out` pricing impact (C4) could change the markup.
- **Turbo on Telnyx vs Groq.** $0.90/h vs $0.04/h for the same weights, a factor of 22.5.

### C6. Model identity ambiguities

- **AA's NVIDIA streaming entries.** Three labels disagree:
  - model label: "NVIDIA-Nemotron-3.5-ASR-Streaming-Multilingual-0.6b"
  - host label: "Nemotron 3 ASR"
  - API id: `cache-aware-parakeet-rnnt-en-US-asr-streaming-*ms`, an en-US profile name
  - ~~Verdict: unresolved. Recorded under the 3.5 streaming record with an explicit caveat.~~
  - **Verdict (WS10): English model `nvidia/nemotron-speech-streaming-en-0.6b`.** Evidence:
    - NVIDIA's nemotron-asr-streaming NIM page has two profiles. The default en-US profile is `nemotron-speech-streaming-en-0.6b` ("Nemotron 3 ASR - English"); 3.5 needs the `type=multi` selector (S-096).
    - The English card documents exactly the four chunk settings AA measured (0.08/0.16/0.56/1.12 s). The 3.5 card lists five, adding 320 ms (S-024, S-023; re-checked 2026-12-13).
    - Only AA's model label points to 3.5, and that conflict is kept in B-171…194.
    - The route and its 24 rows now sit on the English record. The 3.5 multilingual model has no independent streaming numbers.
- **Together's `nvidia/nemotron-3-asr-streaming-0.6b`.**
  - No public HF repo exists under this id; the HF API returns 401 (re-checked 2026-12-13).
  - ~~It may be a renamed or private checkpoint, possibly `nemotron-speech-streaming-en-0.6b` (unverified). Verdict: low confidence.~~
  - **Verdict (WS10): a Together alias of `nvidia/nemotron-speech-streaming-en-0.6b`.** NVIDIA's page names the English "Nemotron 3 ASR" model with that HF repo (S-096). Together describes the endpoint as "NVIDIA's 600-million-parameter English speech recognition model" (S-103). The HF repo is public, ungated and NVIDIA Open Model License (re-checked). The record is re-keyed and confidence is now medium. The checkpoint revision Together serves is not disclosed.
  - Caveat: build.nvidia.com and together.ai returned HTTP 503 to the fixer, so S-096 and S-103 rest on the WS10 verifier's quotes. The HF evidence was re-checked first-hand.
- **Other identity gaps:**
  - `@cf/openai/whisper` does not disclose its checkpoint size.
  - ~~That whisper-1 is large-v2 rests only on AA metadata (S-088 does not name the checkpoint).~~ **Resolved (WS10, ID-008):** OpenAI's 2023 launch post names large-v2 as the API model (S-108).
  - ~~Mistral's `voxtral-mini-transcribe-realtime-2602` is matched to `Voxtral-Mini-4B-Realtime-2602` by name only.~~ **Resolved (WS10):** Mistral's model page links the API id to that HF checkpoint (Apache 2.0, 4B) (S-090). The API version is deprecated (2026-10-31; retires 2027-04-30).
  - `fal-ai/speech-to-text` says "Canary" without naming the variant, so it was rejected.

### C7. Groq's WER figures look like a generic model figure

- Hypothesis: Groq's 10.3% (v3) and 12% (turbo) (B-003, B-006) were not measured on Groq.
- Evidence: they exactly equal AA's legacy `wordErrorRate` field on the Groq entries. ~~That field is identical on every large-v3 host entry~~ **WS10 correction (N-03):** the field is per host-model entry, not model-level. It shows 10.3% on 7 of 8 large-v3 host entries (Replicate WhisperX 10.9%), and the two large-v2 entries differ (10.6% and 11.2%), per the WS10 verifier's parse of AA's data (the fixer could not re-read the field). Its dataset is undocumented (B-213/214, Tier D).
- Verdict: **plausible, unconfirmed.** Groq cites no dataset. Do not use 10.3% as a Groq-specific accuracy number.

### C8. Nemotron 3.5 Transcribe results may vary by host GPU

- Decoder precision depends on the GPU: BF16, FP8 or NVFP4, and L40S is FP8 only (S-054). DeepInfra does not disclose its GPU or precision.
- Verdict: **open.** AA's 3.42% applies only to DeepInfra as of the snapshot.

---

## 5. Evidence gaps and open questions

1. **Blocked hosts.** WS10 (ID-025): 12 of the 14 blocked-host route identifiers are live HF provider mappings; the two DeepInfra Voxtral routes rest on AA only and are low confidence. Host deprecation pages, prices and limits need a reviewer with normal access.
   - Not first-party verified for DeepInfra, Prime Intellect, Fireworks or Novita: price, limits, retention, training use, regions, precision.
   - DeepInfra prices exist only as AA listings.
   - Fireworks and Novita STT offerings are entirely unknown. Neither appears in the HF ASR mappings or AA's STT host list.
   - Groq's marketing pricing page was blocked, but Groq's console docs covered the same fields.
2. **AA is a snapshot.**
   - Speed is a rolling 7-day median.
   - Per-entry evaluation dates are not exposed.
   - 50% of the index uses the proprietary AgentTalk set.
   - The AA diarization page was not retrievable (an error-sized response), so there is **no independent per-host diarization (WDER/cpWER) evidence**.
3. **No independent numbers** for:
   - Together's realtime Whisper and Parakeet
   - Baseten (any model)
   - Lemonfox, OVH, Cloudflare (its own Whisper routes)
   - Prime Intellect
   - Qwen3-ASR on any host
   - Cohere on fal
   - Nemotron 3.5 streaming (multilingual) on any host. WS10: the NVIDIA-catalogue AA rows belong to the English model
4. **Quantisation is mostly undisclosed.** Only Together (claims full precision; contradicted for some chat models, WS10), NIM (INT8 streaming; GPU-dependent precision for Transcribe) and fal Wizper (modified) say anything.
5. **SLA and maturity documents** were not collected for any host.
6. **Prices not captured:**
   - Microsoft Foundry: Phi-4-MM serverless and the managed-compute SKUs
   - SageMaker instance-hours
   - Bedrock Marketplace
   - ~~Granite on Replicate~~ (WS10: token prices now recorded, but not convertible to $/audio-hour)
   - Cohere's own API (WS10: free, rate-limited experimentation tier; production Model Vault per GPU-hour, rate not captured) and Mistral's own APIs (only AA figures)
7. **Hosts not verified at all:**
   - Vertex Model Garden (console redirect loop, docs 404)
   - HF Inference Endpoints (dedicated)
   - ~~Telnyx docs~~ (WS10: now checked, S-116…118; Telnyx prices still not checked)
8. **Discovery coverage.** Without open web search, hosts outside the HF mappings, AA's host list and the seed list may have been missed. Examples not checked: Nebius, Scaleway, SiliconFlow and other regional clouds.
9. **Identity questions** listed in C6. WS10 resolved three: Together's nemotron-3 alias, the NVIDIA streaming endpoints, and the Mistral realtime id. Still open: the `@cf/openai/whisper` checkpoint, `fal-ai/speech-to-text`, and which checkpoint revision Together serves for the English Nemotron model.

---

## 6. Self-verification checklist (spec §11, plus brief rules)

| Criterion | Result | Why |
| --- | --- | --- |
| A cloud model qualifies only if identity and cloud availability are verified | **PARTIAL** | Most routes are verified from host docs or live HF mappings. Some rest on AA alone and are marked low-confidence: ~~Telnyx~~ (WS10: now documented in Telnyx's docs, S-116), DeepInfra Voxtral, the Cohere and Mistral own APIs, Canary-Qwen on Replicate. WS10: the Cohere and Mistral own-API routes are now documented in the developers' docs (S-090, S-111). Identity is ambiguous for `@cf/openai/whisper`. WS10 resolved Together's nemotron-3 alias and the NVIDIA streaming endpoints (C6). WS10 also found three routes retired or deprecated: Cloudflare whisper-tiny-en, NVIDIA canary-1b-asr, and Mistral realtime-2602 (deprecated). Unverifiable candidates were rejected (§2.3) |
| Local-model criterion (weights plus offline path) | N/A | Cloud workstream; `local` objects were added only where NIM or NeMo documentation exists |
| A model is eligible for a performance ranking only with comparable evidence | **PARTIAL** | Comparable AA evidence exists for 20 batch and 6 streaming open-weight routes. No ranking is produced here, and vendor figures are kept separate |
| Native diarization only with official docs or reproducible evidence | **PARTIAL** | `native_diarization=yes` only for Nemotron 3.5 Transcribe (model card) and MOSS (WS10: model card, S-074, plus host documentation). All host-side add-ons are labelled as such |
| Numerical claims traceable to source and conditions | **PASS (with caveats)** | ~~All 214 rows carry source, dataset, condition, evaluator, tier and date.~~ WS10 (N-09), re-counted on the current file: all 216 rows carry source, condition, evaluator and tier. The 19 list-price rows (B-001, 004, 007…018, 040…042, 215, 216) have no dataset, which is expected for prices, and B-025 has no date because the README it cites is undated. Vendor rows with undisclosed datasets are marked "Not disclosed". AA rows use the access date because per-entry dates are hidden |
| Commercial redistributability needs licence verification | **PARTIAL** (WS10, COM-009) | ~~PASS: `commercial_use` is "unknown" throughout.~~ Licences are recorded per checkpoint (HF metadata, OpenAI's README, licence texts), with conflicts in C3. WS10: `commercial_use` is `yes` for 25 records with permissive checkpoint licences (MIT, Apache-2.0, CC-BY-4.0 with attribution, OpenMDW-1.1, NVIDIA Open Model License), `no` for `nvidia/canary-1b` (CC-BY-NC-4.0) and `unknown` for 4 (the two proprietary partner records, the undisclosed Cloudflare Whisper alias, the NIM-licensed Parakeet CTC 1.1B ASR). These values reflect the checkpoint licence only; hosted use also follows the route's terms (C3). Redistribution sign-off is deferred to the licensing workstream; not legal advice |
| Never fabricate; mark Unknown / Not Independently Verified | **PASS** | Blocked hosts and AA-only routes are labelled explicitly |
| One model = one record; no double counting | **PASS** | 30 unique `model_id`s (WS10, ID-019: one is the `openai/whisper` Cloudflare alias for an undisclosed checkpoint, so 29 underlying models), 77 routes after the WS10 audit (originally 27 and 71). Variants are kept as routes or notes. WS10 split the Parakeet CTC 1.1B NIM from its HF checkpoint because they are different artefacts |
| Vendor benchmarks are Tier C; batch RTFx kept apart from live latency | **PASS** | Speed figures are separated as described in §1 |
| Contradictions preserved with root cause | **PASS** | C1–C8 |
| No claim of having run anything | **PASS** | All evidence is published; §3.7 is a protocol only |

---

## Audit corrections (WS10, 2026-12-13)

The WS10 audit raised 62 findings against this workstream: 6 critical, 13 important and 43 minor. Every finding
has a disposition row, with its evidence URL, in `workstreams/WS10-audit/WS01C.md`. Corrected passages in the
body carry a "WS10" tag; replaced text is struck through rather than deleted.

**Pass A (critical and important, 19 findings)** is summarised in the section before §1. All 19 were applied.
The Together Nemotron streaming price stays an explicit, unresolved conflict ($0.09/h vs $0.27/h).

**Pass B (minor, 43 findings): 39 applied, 3 unresolved with caveats, 1 applied in part and rejected in part.**

- **Benchmark CSV**
  - B-213/214: AA's legacy `wordErrorRate` is a per-entry field, not model-level (N-03; C7).
  - B-044: now `latency_p90_ms`, read as a vendor upper bound "<1000" (N-07).
  - B-039 re-pointed to `nvidia/nemotron-speech-streaming-en-0.6b`. B-036…038 stay on `nvidia/parakeet-ctc-0.6b`, a
    self-hosted NIM with no WS01C record; a record exists in WS11-open2 (ID-017; §3.6 item 5).
  - B-012: the "billed per second" claim is withdrawn (N-11).
  - B-018: the $0.25/h figure is labelled an audio-second assumption (N-10).
  - B-203/209/212: Deepgram direct prices labelled AA-only (COM-023).
  - The 26 Earnings22 rows now state the 6-call, ~115-minute set size (N-08).
  - B-088…093 carry the WhisperX version caveat (ID-015).
- **models.json**
  - Most minor corrections were already in the data from an earlier, interrupted fixer pass. They were checked, not
    re-applied.
  - Pass B added three things:
    - The commercial-use basis note on the 25 `yes` records (COM-009).
    - The HF-router note that OpenRouter can route to unlisted providers (COM-022).
    - A Qwen3-ASR 1.7B fix: Baseten's dedicated deployment does document streaming (ID-018, rejected in part).
- **Report, hosts and policies**
  - Groq: upload limit and data residency (COM-003, COM-004).
  - fal: diarization adds cost (COM-006).
  - OVHcloud: EU hosting, zero retention and no training, all vendor-stated (COM-011).
  - NVIDIA trial: production can be a paid Subscription, not only self-hosting (COM-015).
  - Together: the full-precision claim is a vendor claim (COM-016).
  - Replicate: training use, per Terms s5.2 (COM-017).
  - Microsoft Foundry: serverless is split from managed compute (COM-021).
  - HF router: what HF stores, and the OpenRouter hop (COM-022).
  - OpenMDW-1.1: the actual licence terms, plus the §6 licence row, which is now PARTIAL (COM-009).
  - Cohere: free tier, Model Vault, and the vendor-stated Foundry listing (COM-020).
- **Report, models and identity**
  - Nemotron 3.5 Transcribe is the best open-weight entry on a third-party host only (N-01).
  - Groq turbo is the fastest Whisper route, not the fastest overall (N-02).
  - The whisper-1 = large-v2 identity is now sourced (ID-008).
  - Nemotron 3.5 streaming has its languages and architecture (ID-010).
  - MOSS diarization comes from the model card (ID-011).
  - The Telnyx routes are documented in Telnyx's docs, including Parakeet v3 (ID-012, ID-013).
  - The NVIDIA Parakeet v3 trial profile is recorded (ID-013).
  - Replicate `openai/whisper` is not an official model, and the Granite token prices are recorded (ID-014).
  - Flux is re-keyed to `flux-general-en` (ID-016).
  - Qwen3-ASR timestamps need the separate aligner (ID-018).
  - The Cloudflare `openai/whisper` record is an alias, giving 29 underlying models (ID-019).
  - The NVIDIA `nemotron-transcribe` id is recorded (ID-020).
  - Granite 5.0 2B supersedes 4.1 2B (ID-021).
  - Voxtral Mini 3B 2507: the API was retired 2026-05-31 (ID-022).
  - Whisper large-v2 has a JumpStart route (ID-023).
  - SambaNova offers Whisper on SambaStack only (ID-024).
- **Caveats kept (UNRESOLVED)**
  - Deepgram's direct prices are not first-party verified (COM-023).
  - DeepInfra and Prime Intellect prices, terms and identifiers rest on HF mappings and AA, because the hosts are
    blocked (COM-024, ID-025).
- **Counts** after both passes: 30 model records (29 underlying models plus one alias) and 77 routes, including 3
  retired. The CSVs have 216 benchmark rows and 135 sources. Pass B added no new rows or sources; ids were neither
  renumbered nor reused.
- **Still open**
  - The Together Nemotron price conflict.
  - Pages that returned HTTP 503 to the fixer, whose items rest on verifier quotes:
    - build.nvidia.com: the canary-1b-asr retirement date, the nemotron-asr-streaming and nemotron-transcribe pages, and the Parakeet v3 profile.
    - together.ai.
    - console.groq.com.
    - Deepgram docs.
  - Blocked hosts: DeepInfra, Prime Intellect, Fireworks, Novita.
  - AA now also lists a Mistral "Voxtral Small Transcribe 3" (2.09%); its openness was not checked.
  - The merged outputs predate these fixes and must be regenerated.
