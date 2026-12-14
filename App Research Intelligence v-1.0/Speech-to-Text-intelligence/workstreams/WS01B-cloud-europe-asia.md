# WS01B — Cloud ASR Discovery: European, Asian, Indian and other non-US providers

Status: COMPLETE for this pass (40 model records from 20 providers; see section 5 for what remains unverified).
Access dates: sources S-WS01B-001 to S-WS01B-025 were read on 2026-12-12; S-WS01B-026 to S-WS01B-157 on
2026-12-13 (the session ran past midnight). The WS10 audit added S-WS01B-158 to S-WS01B-192, read on
2026-12-13, and re-read cited pages on the same day. Each route's `verified_on` field carries its own date.

Companion files: `data/partials/WS01B-models.json` (40 records), `data/partials/WS01B-benchmarks.csv`
(89 rows after WS10 corrections; 87 originally), `data/partials/WS01B-sources.csv` (192 sources after WS10
corrections; 157 originally). Record count unchanged at 40. See "Audit corrections (WS10, 2026-12-13)" at the end.

## 1. Scope and method

**Segment.** Cloud speech-to-text APIs whose developer is headquartered outside the United States: Europe and
the UK, Russia, China, Korea, Japan, India, the Middle East, Africa, South-East Asia and Latin America.

**Boundaries.**

- US vendors (AssemblyAI, Deepgram, ElevenLabs, Soniox, Cartesia, etc.) belong to WS01A and were not
  re-researched. Third-party hosts of open-weight models (Groq, Fireworks, Together, etc.) belong to WS01C.
- Where a provider in this segment hosts its own open-weight model, it is a route on that model's record
  (for example Mistral serving `mistralai/voxtral-mini-4b-realtime-2602`). Open-weight models with no
  first-party API found (Kyutai STT, Kimi-Audio, GLM-ASR-Nano, Typhoon ASR, AI4Bharat) go to WS02.
- Diarization-only APIs (pyannoteAI) belong to WS05.
- **Smallest AI** is legally a US company (Smallest, Inc., Delaware; San Francisco address, S-WS01B-106). It
  was founded in India and runs a Mumbai inference region. WS01A explicitly deferred "Smallest.ai Pulse"
  and "Gradium STT" to this workstream, so both are recorded here. The coordinator may reassign Smallest.

**Method.**

- The WebSearch tool failed throughout the session (backend error), so no search engine was used.
  Candidates came from the assignment's seed list, vendor sites and documentation indexes (`llms.txt`,
  `.md` page versions), the Hugging Face model API, the GitHub API, cross-references inside vendor docs,
  and competitor tables in vendor benchmarks. Discovery is therefore weaker for providers I could not name
  in advance (see section 5).
- Some BytePlus and Volcengine pages embed their content as escaped JSON. I decoded it locally with small
  read-only scripts; nothing was installed.
- Language of documentation: Volcengine (ByteDance mainland), the AmiVoice price list and parts of the RTZR
  docs are only in Chinese, Japanese or Korean. SaluteSpeech docs are only in Russian. Everything else used
  English pages.
- Network constraints in this environment: a corporate web filter returned a block page (HTTP 503) for
  yandex.cloud, vocapia.com, docs.aiola.ai, platform.moonshot.ai, mistral.ai/news/voxtral-3 and one
  docs.sarvam.ai page. The Mistral legal terms page returned HTTP 503 itself. The NAVER guide site blocked
  curl, but a second fetch tool reached it.
- Nothing was run, installed or benchmarked. All performance numbers are published claims (Tier C unless
  stated otherwise).

**Currency conversion.** ECB euro reference rates of 2026-12-11 (S-WS01B-001), cross-converted to USD as
(rate per EUR of currency X) / 1.0820: EUR/USD 1.0820; CNY per USD 6.6806; INR per USD 92.4251; JPY per
USD 161.20; KRW per USD 1325.5. Converted values are list prices. Taxes are excluded unless the vendor quotes
tax-inclusive prices: AmiVoice JPY prices include Japanese consumption tax; Sarvam INR excludes GST (per
S-WS01B-066; not re-verified by WS10 because the page is blocked here, NUM-F17); RTZR
KRW excludes 10% VAT. Credit-based prices (Gradium, Munsit) are converted at the vendor's stated credit
value or plan price, shown in the route `price_notes`.

## 2. Discovery log

Verdict key: **Accepted** = identity and public cloud API verified on official pages, with records written.
**Rejected** = no usable public cloud API, or access legally blocked. **Boundary** = in another workstream's
scope. **Not verified** = could not reach or read official pages in this pass.

| # | Candidate | HQ | Verdict | Records (model_id) | Reason / evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Speechmatics | UK | Accepted | `speechmatics/enhanced`, `/standard`, `/melia-1`, `/oak-1`, `/linden-1` | Docs, pricing and changelog verified (S-WS01B-002 to S-WS01B-015) |
| 2 | Gladia | France | Accepted | `gladia/solaria-1`, `/solaria-3` | Docs and pricing verified; several doc vs pricing conflicts (section 4) |
| 3 | Mistral AI (Voxtral) | France | Accepted | `mistralai/voxtral-mini-transcribe-3-0`, `-small-transcribe-3-0`, `-mini-transcribe-realtime-3-0`, `voxtral-mini-2602`, `voxtral-mini-4b-realtime-2602`, `voxtral-small-24b-2507` | Model cards, limits, ZDR and regions verified; Voxtral 3 blog blocked by proxy |
| 4 | Gradium | France (US office since 2026-07) | Accepted | `gradium/default` | Kyutai founders' commercial spin-off; docs and pricing verified (S-WS01B-087 to S-WS01B-097) |
| 5 | Kyutai | France | Rejected (as API) | none | Open-science lab with demos and open weights only; no commercial hosted STT API found (S-WS01B-098); weights go to WS02 |
| 6 | pyannoteAI | France | Boundary (WS05) | none | Diarization-first API with "STT orchestration" (S-WS01B-155) |
| 7 | Phonexia | Czechia | Rejected | none | Speech Platform is for on-premises and private-cloud deployment; no public multi-tenant API or price (S-WS01B-154) |
| 8 | Vocapia (VoxSigma) | France | Not verified | none | vocapia.com blocked by the corporate proxy; no source recorded |
| 9 | Yandex SpeechKit | Russia | Not verified (blocked by network filter) | none | yandex.cloud blocked by the proxy, so pricing and models are unread; only a quotas file from the official docs repo was readable (S-WS01B-108). Russian jurisdiction; whether non-Russian customers can access it was not verified. **WS10 (ID-018):** relabelled from "Rejected / Not verified". Yandex is not OFAC-designated: no SDN entry name contains it in the file of 2026-12-10 (S-WS01B-192). Any exclusion is a jurisdiction and export-control judgement for WS09, not a sanctions finding |
| 10 | Sber SaluteSpeech | Russia | Rejected | none | Operated by PJSC Sberbank (S-WS01B-109), which has been under US OFAC full blocking sanctions since 2022-04-06 (S-WS01B-110). **WS10 (C-13):** Sberbank is still on the OFAC SDN list [RUSSIA-EO14024] (file of 2026-12-10, S-WS01B-192). Entities owned 50% or more by Sberbank are also blocked, so this covers SaluteSpeech even if a subsidiary operates it. The prohibitions apply to US persons and US-nexus transactions. EU and UK lists were not checked. This is a research note, not legal advice: confirm with counsel |
| 11 | Smallest AI (Pulse) | US entity, India origin | Accepted (jurisdiction caveat) | `smallest/pulse`, `smallest/pulse-pro` | Deferred here by WS01A; legal entity US (S-WS01B-106). **WS10 (ID-010):** Pulse 2.0 (`pulse-2`; English-only streaming with end-of-turn detection, Enterprise plans only) has its own model card (S-WS01B-189) but no separate record |
| 12 | Alibaba Cloud Model Studio | China | Accepted | `alibaba/qwen-audio-3.1-asr-flash`, `qwen-audio-3.0-asr-flash`, `qwen3-asr-flash`, `fun-asr`, `paraformer-v2` | International (Singapore), US (Virginia), Frankfurt and Tokyo (one model each), Beijing. **WS10:** `qwen3-asr-flash` (all three routes) is scheduled offline 2027-03-01 (UTC+8), with new purchases stopping 2026-12-30 (S-WS01B-158). It is Alibaba's only US (Virginia) ASR model, so the US option goes with it. **WS10 (ID-010):** `qwen-audio-3.1-understanding` (audio-language model with speech recognition and speaker-attributed transcription, released 2026-12-08 in Singapore and Beijing; S-WS01B-181) has no record here |
| 13 | ByteDance BytePlus / Volcengine | China | Accepted | `bytedance/seed-asr-2.0` (2 BytePlus + 2 Volcengine routes) | BytePlus English docs; Volcengine Chinese-only |
| 14 | Tencent Cloud ASR | China | Accepted | `tencent/16k_zh_large`, `tencent/16k_multi_lang` | International site; release notes stale (2024-12-11). **WS10 (ID-010):** the real-time WebSocket doc also lists `16k_zh_en` (Chinese-English large model, Mandarin + 31 dialects; S-WS01B-179), which has no record here |
| 15 | iFlytek (global platform) | China | Accepted (low confidence) | `iflytek/rtasr` | Global site offers real-time ASR only. **WS10 (ID-003): conflicting sources.** The product-page FAQ says English and Chinese only. The Real-time ASR WebAPI doc (`wss://ist-api-sg.xf-yun.com/v2/ist`) lists about 10 language/engine combinations (S-WS01B-171) |
| 16 | Zhipu / Z.ai | China | Accepted | `zai/glm-asr-2512` | Open-weight sibling `zai-org/GLM-ASR-Nano-2512` goes to WS02 |
| 17 | StepFun | China | Accepted | `stepfun/stepaudio-3-asr-max`, `stepfun/stepaudio-2.5-asr` | International platform with English docs and USD prices |
| 18 | MiniMax | China | Accepted | `minimax/asr-1.0` | International platform (platform.minimax.io) |
| 19 | Baidu AI Cloud | China | Rejected | none | The international site lists no speech product (S-WS01B-119); the mainland speech docs fetch timed out |
| 20 | Huawei Cloud SIS | China | Rejected (meeting use) | none | International SIS: real-time ASR is Mandarin-only, short-sentence ASR (<=30 s) English; no file ASR or diarization listed; billed per call (S-WS01B-117, S-WS01B-118) |
| 21 | Moonshot AI (Kimi-Audio) | China | Boundary (WS02) | none | Only open weights found (S-WS01B-124); platform docs blocked by the proxy |
| 22 | NAVER Cloud CLOVA Speech | Korea | Accepted | `naver/clova-speech` | ~~Prices only shown in the console/portal~~ **WS10 (C-11):** the public product page publishes 15-second billing, a free plan of 20 min/month and worked examples giving about USD 0.905/h for long-form recognition without diarization (S-WS01B-175) |
| 23 | ReturnZero (RTZR / VITO) | Korea | Accepted | `rtzr/sommers`, `rtzr/whisper` | English pricing and rate-limit pages verified |
| 24 | Advanced Media (AmiVoice) | Japan | Accepted | `advanced-media/amivoice-api` | Japanese-only docs |
| 25 | Kotoba Technologies | Japan | Boundary (WS01A) / Not verified | none | Site states "Kotoba Is Joining ElevenLabs" (2026-11-16, S-WS01B-153); API status not checked |
| 26 | Sarvam AI | India | Accepted | `sarvam/saaras-v4` | Saaras v3 is legacy; no Saarika model appears in current docs |
| 27 | Gnani.ai | India | Accepted | `gnani/prisma-v3.0`, `gnani/prisma-v2.5` | No public price list |
| 28 | Reverie | India | Accepted (low confidence) | `reverie/stt` | Pricing is a JS form; product names unversioned |
| 29 | Bhashini (Digital India Bhashini Division) | India (government) | Boundary / not recorded | none | Pipeline API over 12 academic and partner ASR services (AI4Bharat, IIT Madras, IISc, Bodhan.AI); keys only after the division approves the account; no commercial terms (S-WS01B-130 to S-WS01B-133) |
| 30 | Ola Krutrim | India | Not verified | none | Docs host connection failed |
| 31 | Shunya Labs (Horizon ASR API; Pingala open weights) | India | Candidate, follow-up queued (WS10, ID-004) | none | Originally: no docs index (404), not pursued. **WS10:** per the WS10 verifier, docs.shunyalabs.ai is now readable and documents a hosted "Horizon" ASR API: Universal/Indic/Code-Switch/Medical models, REST `/v1/audio/transcriptions` plus a streaming WebSocket, diarization, and a free API key. That reading is Not Independently Verified here, because the site is blocked by the corporate filter (S-WS01B-172). The open weights are confirmed on Hugging Face (`shunyalabs/pingala-v1-universal`, `pingala-v1-en-verbatim`, `zero-stt-hinglish`; S-WS01B-173) and go to WS02. Pricing, limits, diarization modes and model ids still need verifying. It fits the §3.10(5) Indic/code-mixed strength |
| 32 | AI4Bharat | India | Boundary (WS02) | none | Open-weight models, reachable through Bhashini service IDs (S-WS01B-132) |
| 33 | CNTXT AI (Munsit) | Gulf (HQ not verified) | Accepted | `cntxt/munsit`, `cntxt/munsit-en-ar` | Arabic dialect STT; docs and pricing verified |
| 34 | Lelapa AI (Vulavula) | South Africa | Accepted (low confidence) | `lelapa/vulavula-transcribe` | API key on request; prices, limits and diarization not captured |
| 35 | Spitch | Nigeria | Not verified | none | Docs are a single-page app; nothing readable beyond the product list (S-WS01B-157) |
| 36 | aiOla | Israel | Not verified | none | Docs blocked by the proxy |
| 37 | SCB 10X Typhoon | Thailand | Boundary (WS02 / WS01C) | none | Open-weight Thai/Isan ASR plus an API; API route not verified (S-WS01B-156) |
| 38 | FPT.AI | Vietnam | Not verified | none | Product URL returned 404; not pursued |
| 39 | Kakao, NTT, Toshiba RECAIUS, Fairy Devices, RevComm, Viettel AI, Zalo AI, Prosa.ai, A*STAR MERaLiON, Intron, Sestek, Tilde, Amberscript, Happy Scribe, Lingvanex, Spitch (CH), SenseTime | various | Not checked | none | Named in the seed list or known candidates; not reached in this pass's budget (section 5) |

Counts: 55 named candidates in 39 numbered entries. 20 accepted providers with 40 model records; 18 entries
rejected, boundary or not verified (rows 5-10, 19-21, 25, 29-32, 35-38); 17 named candidates not checked (row 39).

## 3. Findings

### 3.1 Identity, category and lifecycle

All 40 records were verified on official provider pages (model cards, API references or pricing pages). Two
records are open-weight models that their developer also serves over its own API: the two Mistral
checkpoints, Apache-2.0 per the Hugging Face cards. They carry `local` blocks; licences still need WS09
confirmation.

| Model record | Developer | Category | Openness | Lifecycle | Streaming | Timestamps | Native diarization | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `speechmatics/enhanced` | Speechmatics | dedicated-asr | proprietary | GA | native | word | yes | high |
| `speechmatics/standard` | Speechmatics | dedicated-asr | proprietary | GA | native | word | yes | high |
| `speechmatics/melia-1` | Speechmatics | dedicated-asr | proprietary | unknown | native | word | yes | medium |
| `speechmatics/oak-1` | Speechmatics | dedicated-asr | proprietary | unknown | native | word | yes | medium |
| `speechmatics/linden-1` | Speechmatics | dedicated-asr | proprietary | unknown | native | segment | yes | medium |
| `gladia/solaria-1` | Gladia | dedicated-asr | proprietary | GA | native | word | yes | high |
| `gladia/solaria-3` | Gladia | dedicated-asr | proprietary | GA | none (per docs; pricing page conflicts; WS10, ID-013) | word | yes | medium |
| `mistralai/voxtral-mini-transcribe-3-0` | Mistral AI | dedicated-asr | proprietary | preview | none | segment | yes | high |
| `mistralai/voxtral-small-transcribe-3-0` | Mistral AI | dedicated-asr | proprietary | preview | none | segment | yes | medium |
| `mistralai/voxtral-mini-transcribe-realtime-3-0` | Mistral AI | dedicated-asr | proprietary | preview | native | segment | yes | medium |
| `mistralai/voxtral-mini-2602` | Mistral AI | dedicated-asr | proprietary | deprecated | none | word | yes | high |
| `mistralai/voxtral-mini-4b-realtime-2602` | Mistral AI | dedicated-asr | open-weight | deprecated | native | unknown | no | high |
| `mistralai/voxtral-small-24b-2507` | Mistral AI | audio-llm | open-weight | GA | none | unknown | no | medium |
| `alibaba/qwen-audio-3.1-asr-flash` | Alibaba Cloud | dedicated-asr | proprietary | GA | native | word | yes | medium |
| `alibaba/qwen-audio-3.0-asr-flash` | Alibaba Cloud | dedicated-asr | proprietary | GA | native | word | yes | medium |
| `alibaba/qwen3-asr-flash` | Alibaba Cloud | dedicated-asr | proprietary | deprecated (offline 2027-03-01; WS10) | native | word | no | medium |
| `alibaba/fun-asr` | Alibaba Cloud | dedicated-asr | proprietary | GA | native | word | yes | medium |
| `alibaba/paraformer-v2` | Alibaba Cloud | dedicated-asr | proprietary | GA | native | word | yes | medium |
| `bytedance/seed-asr-2.0` | ByteDance Seed | dedicated-asr | proprietary | GA | native | word | yes | medium |
| `sarvam/saaras-v4` | Sarvam AI | dedicated-asr | proprietary | GA | native | word | yes | high |
| `tencent/16k_zh_large` | Tencent | dedicated-asr | proprietary | GA | native | word (file API only; WS10, ID-006) | yes | medium |
| `tencent/16k_multi_lang` | Tencent | dedicated-asr | proprietary | GA | native | word (file API only; WS10, ID-006) | no (WS10, ID-005) | medium (raised by WS10) |
| `iflytek/rtasr` | iFLYTEK | dedicated-asr | proprietary | GA | native | word | no (not in API doc; WS10) | low |
| `naver/clova-speech` | NAVER Cloud | dedicated-asr | proprietary | GA | native | word | yes | medium |
| `advanced-media/amivoice-api` | Advanced Media, Inc. | dedicated-asr | proprietary | GA | native | word | yes | medium |
| `zai/glm-asr-2512` | Z.ai | dedicated-asr | proprietary | unknown | simulated | unknown | no | medium |
| `gradium/default` | Gradium | dedicated-asr | proprietary | GA | native | word | no | medium |
| `smallest/pulse` | Smallest AI | dedicated-asr | proprietary | GA | native | word | yes | medium |
| `smallest/pulse-pro` | Smallest AI | dedicated-asr | proprietary | GA | none | word | unknown | medium |
| `stepfun/stepaudio-3-asr-max` | StepFun | dedicated-asr | proprietary | unknown | simulated | unknown | no | medium |
| `stepfun/stepaudio-2.5-asr` | StepFun | dedicated-asr | proprietary | unknown | native | word | no | medium |
| `minimax/asr-1.0` | MiniMax | dedicated-asr | proprietary | GA | simulated | segment | yes | medium |
| `rtzr/sommers` | ReturnZero Inc. | dedicated-asr | proprietary | GA | native | word | yes | medium |
| `rtzr/whisper` | ReturnZero Inc. | dedicated-asr | proprietary | GA | native | word | yes | low |
| `gnani/prisma-v3.0` | Gnani.ai | dedicated-asr | proprietary | GA | native | segment | yes | medium |
| `gnani/prisma-v2.5` | Gnani.ai | dedicated-asr | proprietary | GA | native | unknown | yes | low |
| `reverie/stt` | Reverie Language Technologies | dedicated-asr | proprietary | GA | native | unknown | unknown | low |
| `cntxt/munsit` | CNTXT AI | dedicated-asr | proprietary | GA | native | word | yes | medium |
| `cntxt/munsit-en-ar` | CNTXT AI | dedicated-asr | proprietary | GA | native (WS10, ID-007) | word | yes | medium |
| `lelapa/vulavula-transcribe` | Lelapa AI | dedicated-asr | proprietary | GA | native | unknown | unknown | low |

Notes:

- `speechmatics/melia-1`, `oak-1` and `linden-1` are recorded as lifecycle "unknown". A vendor video calls
  Melia a "Production Preview" (S-WS01B-015), and the docs give no GA or preview label. The changelog shows Melia
  and Oak updates dated 2026-12-09 and 2026-12-11. **WS10 (ID-011):** kept "unknown", but note that the Models
  page lists Melia 1 and Oak 1 for Batch and Realtime "in all regions" (S-WS01B-003) and the pricing page sells
  them at self-serve list rates (S-WS01B-002). In practice they are served as production models without a GA
  label.
- Proprietary identifiers follow the official API model name. For Gradium the official value is
  literally `default`, so the record is `gradium/default`.
- `alibaba/qwen3-asr-flash` is kept separate from the open-weight `qwen/qwen3-asr-1.7b` (WS02; S-WS01B-055,
  S-WS01B-056). Alibaba does not state that they are the same network.
- **WS10 correction (ID-001).** `alibaba/qwen3-asr-flash` was recorded as GA. Alibaba's Model decommissioning
  policy (updated 2026-12-07, S-WS01B-158) lists `qwen3-asr-flash`, `qwen3-asr-flash-filetrans` and
  `qwen3-asr-flash-realtime` as planned offline on 2027-03-01 (UTC+8). New purchases stop on 2026-12-30. The
  record is now `deprecated`. The readable pages name no replacement. Do not use it for new integrations.

### 3.2 API surface, streaming and authentication

| Provider | Batch / file | Live streaming | Auth and client-side security | SDKs |
| --- | --- | --- | --- | --- |
| Speechmatics | REST jobs API, 1 GB POST, 10 jobs/s | Native WebSocket (48 h session) | API key; temporary JWT keys for browsers | Python, JS, .NET, Rust |
| Gladia | REST async (135 min, 1000 MB) | Native WebSocket (solaria-1 only per docs; 3 h session) | `x-gladia-key` header; live session opened via POST /v2/live, then WebSocket | JS `@gladiaio/sdk`, Python `gladiaio_sdk`; LiveKit/Pipecat |
| Mistral | `/v1/audio/transcriptions` (Voxtral 3: segment timestamps only) | Native realtime WebSocket (`voxtral-mini-transcribe-realtime-3-0`; 80-1200 ms delay settings) | API key (Bearer). Short-lived model-scoped `rt_*` tokens via POST `/v1/client/sessions` are documented only on a page filed under "deprecated", for `voxtral-mini-transcribe-realtime-2602`. The Voxtral 3 realtime guide documents only a Bearer API key, so browsers need a server relay (WS10, ID-014; S-WS01B-044, S-WS01B-180) | mistralai Python/TypeScript; OpenAI-compatible endpoint |
| Gradium | REST POST, NDJSON response (3000 s/session) | Native WebSocket, semantic VAD every 80 ms, delay 6-56 frames of 80 ms | `x-api-key`; short-lived browser tokens | Python SDK |
| Smallest AI | REST (24 h, 250 MB) | Native WebSocket (`pulse`, `pulse-2` Enterprise) | Bearer key | Code examples (Python, Node.js, browser JS) |
| Alibaba Model Studio | Sync (<=5 min) and `-filetrans` async (<=12 h, 2 GB) | Native (`-realtime` / `-streaming`; `qwen3-asr-flash-realtime` has no timestamps) | DashScope API key (workspace/region-scoped); no ephemeral token documented | DashScope SDK (Python/Java); OpenAI-compatible for qwen3-asr-flash |
| ByteDance BytePlus | File API (standard / Fast Mode); API model string not published (WS10, ID-002) | Native WebSocket `wss://voice.ap-southeast-1.bytepluses.com/api/v3/speech-to-text/realtime`, session `model: dola-asr-realtime-2.0` (WS10, ID-002; S-WS01B-170) | `X-Api-Key` in WebSocket handshake | Java/Python demos |
| Tencent Cloud | CreateRecTask (5 h / URL 1 GB) | Native WebSocket real-time | SecretId/SecretKey (TC3-HMAC-SHA256 signing) | Tencent Cloud SDKs |
| iFlytek (global) | Not offered on global page | Native real-time WebAPI `wss://ist-api-sg.xf-yun.com/v2/ist` (16 kHz mono PCM, stream within 5 h; WS10, ID-003) | AppID/API key/secret | Not captured |
| Z.ai | REST `/paas/v4/audio/transcriptions` (<=30 s) | Simulated (SSE streams the output of a short clip) | Bearer | HTTP |
| StepFun | HTTP + SSE one-shot (base64) | Native WSS `/v1/realtime/asr/stream` (`stepaudio-2.5-asr-stream`) | Bearer | HTTP |
| MiniMax | REST multipart (<=500 s, 50 MB) | Simulated (SSE output only; no audio streaming) | Bearer | HTTP |
| NAVER CLOVA Speech | Long-form sync (2 h) / async (6 h), 2 GB | Native gRPC (ko/en/ja) | CLOVA Speech secret key per domain (header name not independently verified) | Not captured |
| RTZR | REST `openapi.vito.ai/v1/transcribe` (4 h, 2 GB) | Native gRPC and WebSocket | Client ID/secret -> JWT | GitHub samples |
| AmiVoice | Sync and async HTTP | Native WebSocket | AppKey | Samples |
| Sarvam | REST (<=30 s); Batch (<=2 h, <=20 files/job) | Native WebSocket `/speech-to-text-realtime/ws` (8/16 kHz, partials) | `api-subscription-key` header | Python/JS `sarvamai`; LiveKit/Pipecat/Vapi |
| Gnani | REST (<=30 s); Batch jobs (<=4 h/file) | Native WebSocket (<=15 min/session) | API key | Pipecat, LiveKit |
| Reverie | File and batch upload | WebSocket streaming | `REV-API-KEY` + `REV-APP-ID` | Samples |
| Munsit (CNTXT) | REST transcribe (file or URL) | Native WS `/api/v1/listen` (5 sessions/key; `model=munsit` or `munsit-en-ar`, both munsit-2 generation; WS10, ID-007) | `x-api-key` | Examples; LiveKit/Pipecat/VAPI |
| Lelapa | Managed API (OpenAPI spec), bulk upload | Live mode (transport not captured) | Key issued on request | Not captured |

"Simulated" streaming means a short request whose transcript text is streamed back. It is not suitable
for live captioning of a meeting without client-side chunking.

### 3.3 Languages, Asian/Indic coverage and code-switching

| Provider / model | Languages (headline) | Code-switching | Keyword / context biasing |
| --- | --- | --- | --- |
| Speechmatics (all) | 55 languages + bilingual packs (ar_en, cmn_en, en_ms, en_ta, cmn_en_ms_ta, Spanish-English, Tagalog-English); Melia-1 `language="multi"` with per-word language labels | Documented (bilingual packs; Melia multi) | Custom dictionary up to 20,000 items (not on Melia-1) |
| Gladia Solaria-1 | 100+ | Documented | Custom vocabulary |
| Gladia Solaria-3 | 5 per docs vs "29" on pricing page (conflict) | Not supported | Custom vocabulary |
| Mistral Voxtral 3 | 53 file / 45 realtime, incl. zh, ja, ko, Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu, Thai, Vietnamese | Not stated | `context_bias` (shares the 65,536-token context) |
| Gradium | 15 (en fr de es pt ar nl fi hi it ja ko no pl sv) | Not stated | Keywords with boost -6..6 |
| Smallest Pulse | 21 streaming / 34 file codes + regional auto-detect aggregators (north_indic, multi-asian, multi-south-indic, multi-eu) | Documented | Keyword boosting |
| Alibaba (Qwen-Audio / Qwen3-ASR / Fun-ASR) | Chinese varieties and dialects + about 25-30 other languages (Qwen-Audio 3.1: 29, or 58 on the sync `qwen-audio-3.1-asr-flash`; WS10, ID-009) | Not explicitly documented | Hotwords (Fun-ASR up to 2,000) and contextual biasing on some variants |
| ByteDance Seed-ASR 2.0 | 51 (ASR 2.0 page) vs 55 (realtime guide), incl. Hindi, Tamil, Telugu, Urdu, Thai | Claimed | Keyword list (~1,000-word budget) + context; replacement rules |
| Tencent | Mandarin, dialects, English (large model); 15 (multi_lang: en, ja, ko, ar, fil, fr, hi, id, ms, pt, es, th, tr, vi, de; WS10) | Claimed (zh-en) | HotwordList per request (HotwordId not available on international site) |
| Z.ai GLM-ASR-2512 | Mandarin + dialects (Cantonese, Sichuanese, Min Nan, Wu), English, "dozens" more | Claimed | Hotwords (<=100) + prompt |
| StepFun | zh, en GA; ja, ko, fr, es preview | Claimed (zh-en) | Hotwords |
| iFlytek (global) | **Conflicting sources (WS10, ID-003).** The FAQ says English and Chinese only. The API doc lists zh_cn, en_us, Arabic, French, Indonesian, Thai, Vietnamese, Korean, Cantonese and Chinese-English engines (S-WS01B-171) | Chinese-English `zh_en` engine listed in the API doc | Custom words / hotwords |
| MiniMax asr-1.0 | 20 language tags incl. th, vi, id, ms, fil, ar, tr (WS10, ID-008/NUM-F05: was "22") | Documented (zh-en) | Not documented |
| NAVER CLOVA | ko, en, ja, zh-cn, zh-tw, `enko` | Documented (`enko`) | Boostings (keyword list + weight), forbidden-word list |
| RTZR | ko, ja (Sommers); multilingual (Whisper fine-tune) | Unknown / claimed | Keywords |
| AmiVoice | Japanese + English, Chinese, Korean, Thai engines, multilingual E2E | Unknown | Word registration |
| Sarvam saaras:v4 | 22 scheduled Indian languages + English | Documented (`codemix` mode) | Keyterms (<=50) |
| Gnani Prisma v3.0 | 10 (9 Indian + Indian English) | Documented (`codemix` style; en-IN accepts Hindi-English) | Keyterms (<=200), topic, speaker names |
| Reverie | Indian English + 11 Indic + 6 code-mixed codes (hi_en, te_en, ta_en, ml_en, kn_en, mr_en) | Documented | Domain selection |
| Munsit | Arabic, 25+ dialects; `munsit-en-ar` Arabic-English | Documented (en-ar model) | Hotwords (<=20, en-ar) |
| Lelapa Vulavula | isiZulu, Sesotho, Afrikaans, SA English, African French + more | Claimed | Not captured |

### 3.4 Native diarization (who-said-what)

Every "yes" below cites an official doc. No diarization claim was inferred from marketing alone. Lelapa's
demo graphic is the only marketing-only signal, and that record is set to "unknown".

| Model / provider | Batch diarization | Streaming diarization | Max speakers | Surcharge |
| --- | --- | --- | --- | --- |
| Speechmatics (Enhanced, Standard, Melia-1, Oak-1) | Yes (speaker, channel) | Yes (speaker, channel+speaker); Melia/Oak need client ForceEndOfUtterance | Realtime `max_speakers` optional (default unlimited) | None listed |
| Speechmatics Linden-1 (agent) | n/a | Speaker-attributed segments over `/v2/agent` | Not stated | None listed |
| Gladia Solaria-1 | Yes, included | Yes, +EUR 0.11/h (=USD 0.119/h) | Hints only (`number_of_speakers`, min/max) | Live only |
| Gladia Solaria-3 | Yes | Docs say live = solaria-1 only (conflict with benchmark page) | Hints | — |
| Mistral Voxtral 3 (file + realtime) | Yes (segment-level labels) | Yes (realtime model) | 10 total, incl. <=8 enrolled reference clips; overlap unsupported | None listed (preview) |
| Mistral `voxtral-mini-2602` (deprecated) | Yes (`diarize`, added 2026-02-04) | No | Not stated | None |
| Smallest Pulse | Yes, all plans | Enterprise-only | Not stated | None listed |
| Alibaba Fun-ASR, Paraformer-v2, Qwen-Audio file models | Yes (`diarization_enabled`; mono audio required; <=2 h per file recommended with diarization, WS10, C-07). Qwen-Audio 3.0 filetrans: conflicting pages, since the overview names only the 3.1 models (WS10, ID-016) | No | Not stated | None listed |
| Alibaba Qwen3-ASR-Flash | No | No | — | — |
| ByteDance BytePlus (Seed ASR 2.0) | Yes, CN/EN only, audio-file mode | No | Not stated | None listed |
| ByteDance Volcengine (mainland) | Yes: standard version (`ssd_version=200`; best for 2 speakers, usable up to about 5) and meeting-optimised version (`ssd_version=300`); voiceprint matching (at most 50 voiceprints per request). **WS10 (NUM-F01):** 200 and 300 are version values, not speaker caps | Yes (streaming SSD, +40-80 ms tail latency) | 10 (streaming); file-mode cap not stated | Not captured |
| Tencent 16k_zh_large and other listed engines (not 16k_multi_lang; WS10, ID-005) | Yes (`SpeakerDiarization=1`) | No (the real-time API has no diarization parameter) | `SpeakerNumber` 0-10; 0 = automatic up to 20 | None listed |
| NAVER CLOVA Speech | Yes (speakerCountMin/Max) | Not verified | Configurable range | Not captured |
| RTZR Sommers / Whisper | Yes (`spk_count`, 0 = predict) | No | Not stated | None |
| AmiVoice | Yes (feature listed) | Not captured | Not captured | None listed |
| Sarvam saaras:v4 | Yes, Batch API only | No | `num_speakers` hint | INR 0.59/min vs 0.49/min (about +20%) |
| Gnani Prisma v3.0 / v2.5 | Yes, Batch only (`with_diarization`, `num_speakers`) | No | `num_speakers` (max to separate) | Not captured |
| MiniMax asr-1.0 | Yes (`verbose_json`, segment speakers) but <=500 s per request | No | Not stated | None listed |
| Munsit / Munsit EN-AR | Yes (`diarize=true`) | Not documented | 8 (`speaker_cap_reached`) | +10 credits/min (=USD 0.03/h) |
| Gradium, Z.ai, StepFun, iFlytek global, Reverie | No / not documented | No / not documented | — | — |
| Lelapa | Unknown (demo only) | Unknown | — | — |

Implication: batch and live diarization at list price is documented for Speechmatics, Gladia Solaria-1 (live
costs extra) and Mistral Voxtral 3, but Voxtral 3 is a public preview. Most Asian and Indian providers
offer diarization only on batch. Chunked short-request APIs (MiniMax, Z.ai) cannot keep speaker labels
consistent across a long meeting unless the client links them.

### 3.5 Duration, size and rate limits (meeting-length suitability)

| Provider / model | Max audio per request or session | Max size | Rate / concurrency (default plans) |
| --- | --- | --- | --- |
| Speechmatics | Batch: 1 GB POST (duration cap not stated); realtime 48 h | 1 GB | 10 jobs/s, 20,000 concurrent jobs; RT 50 (Pro) / 2 (Free) |
| Gladia | 135 min (4 h 15 enterprise); live 3 h | 1000 MB | Docs: Free 3/1, Paid 25/30; pricing: Free 5/5, Self-serve 25/50, Pro 50/200 (conflict) |
| Mistral | Known-limitations page 60 min / 500 MB vs Transcribe 2 blog "up to 3 hours" (conflict) | 500 MB | Workspace tier limits |
| Gradium | 3000 s/session (7200 s on L plan) | Not stated | STT sessions: Free 3, XS 20, S 30, M 40, L 60 |
| Smallest Pulse | 24 h | 250 MB upload / 100 MB URL | 100 streams; 25 file requests/min |
| Alibaba | Sync 5 min (`qwen3-asr-flash` <=10 MB; Qwen-Audio and Fun-ASR-Flash sync <=2 GB); filetrans 12 h / 2 GB, <=2 h recommended with diarization (WS10, NUM-F07, C-07) | 2 GB | Per-model RPM (not tabulated here) |
| ByteDance | Volcengine file <5 h; BytePlus not captured | — | 10 concurrency default (+USD 10/month each); Volcengine file 20 QPS |
| Tencent | 5 h (URL 1 GB); local POST-body audio <=5 MB (WS10, C-18) | 1 GB (URL) | CreateRecTask 20 req/s; real-time 20 concurrent connections per account by default, sent at a 1:1 real-time rate (WS10, C-18; S-WS01B-179) |
| Z.ai | 30 s | 25 MB | Not captured |
| StepFun | Not documented | Not documented | Not captured |
| MiniMax | 500 s | 50 MB | 2 concurrent connections; 30,000 audio seconds/min (TPM); paid accounts only, no free tier (WS10, C-16) |
| NAVER | 2 h sync / 6 h async | 2 GB | Not captured |
| RTZR | 4 h | 2 GB | Sommers files 20 (paid) / Whisper 5; 20 streaming channels |
| Sarvam | REST 30 s; batch 2 h | — | PAYG 150 req/min REST/streaming; batch 20 req/min (per S-WS01B-066; Not Independently Verified by WS10, page blocked; NUM-F17) |
| Gnani | REST 30 s; realtime 15 min; batch 4 h | — | Console-defined |
| Munsit | File: not documented; streaming session unlimited while the connection stays active (WS10, NUM-F16) | 600 MB per upload request (gateway limit; endpoint limits may be lower; WS10, NUM-F16) | 5 streaming sessions/key; 60 s pacing |
| Reverie | Not captured | — | 5 concurrent (free tier) |

### 3.6 List prices (USD per audio hour)

Values come from the route fields in `WS01B-models.json` (pay-as-you-go or entry list price unless the
note says otherwise). A dash means no USD/hour figure could be derived: the price is token-based, hidden or
not public. Speechmatics, Mistral, Gradium, Smallest, StepFun, MiniMax, Z.ai, Munsit, Tencent
(international), BytePlus and Alibaba (international) publish USD. Others were converted as in section 1.

| Model record | Route (provider: identifier) | Batch USD/h | Streaming USD/h |
| --- | --- | --- | --- |
| `speechmatics/enhanced` | Speechmatics: enhanced | 0.75 | 0.8 |
| `speechmatics/standard` | Speechmatics: standard | 0.45 | 0.45 |
| `speechmatics/melia-1` | Speechmatics: melia-1 | 0.24 | 0.4 |
| `speechmatics/oak-1` | Speechmatics: oak-1 | 0.3 | 0.46 |
| `speechmatics/linden-1` | Speechmatics: linden-1 | — | 0.3 |
| `gladia/solaria-1` | Gladia: solaria-1 | 0.303 | 0.465 |
| `gladia/solaria-3` | Gladia: solaria-3 | 0.184 | 0.379 |
| `mistralai/voxtral-mini-transcribe-3-0` | Mistral AI: voxtral-mini-transcribe-3-0 (aliases ... | 0.21 | — |
| `mistralai/voxtral-small-transcribe-3-0` | Mistral AI: voxtral-small-transcribe-3-0 (aliases ... | 0.24 | — |
| `mistralai/voxtral-mini-transcribe-realtime-3-0` | Mistral AI: voxtral-mini-transcribe-realtime-3-0 (aliases -3, -latest) | — | 0.48 |
| `mistralai/voxtral-mini-2602` | Mistral AI: voxtral-mini-2602 | 0.18 | — |
| `mistralai/voxtral-mini-4b-realtime-2602` | Mistral AI: voxtral-mini-transcribe-realtime-2602 (alias ... | — | 0.36 |
| `mistralai/voxtral-small-24b-2507` | Mistral AI: voxtral-small-2507 | 0.24 | — |
| `alibaba/qwen-audio-3.1-asr-flash` | Alibaba Cloud Model Studio: qwen-audio-3.1-asr-flash-filetrans (derived estimate, low confidence; WS10, NUM-F02) | ~0.0121 | — |
| `alibaba/qwen-audio-3.1-asr-flash` | Alibaba Cloud Model Studio: qwen-audio-3.1-asr-flash (derived estimate, low confidence; WS10, NUM-F02) | ~0.0121 | — |
| `alibaba/qwen-audio-3.1-asr-flash` | Alibaba Cloud Model Studio: qwen-audio-3.1-asr-flash-streaming (derived estimate, low confidence; WS10, NUM-F02) | — | ~0.0498 |
| `alibaba/qwen-audio-3.1-asr-flash` | Alibaba Cloud Model Studio: qwen-audio-3.1-asr-flash-message | — | — |
| `alibaba/qwen-audio-3.0-asr-flash` | Alibaba Cloud Model Studio: qwen-audio-3.0-asr-flash-filetrans | 0.126 | — |
| `alibaba/qwen-audio-3.0-asr-flash` | Alibaba Cloud Model Studio: qwen-audio-3.0-asr-flash-streaming | — | 0.324 |
| `alibaba/qwen3-asr-flash` | Alibaba Cloud Model Studio: qwen3-asr-flash | 0.126 | — |
| `alibaba/qwen3-asr-flash` | Alibaba Cloud Model Studio: qwen3-asr-flash-filetrans | 0.126 | — |
| `alibaba/qwen3-asr-flash` | Alibaba Cloud Model Studio: qwen3-asr-flash-realtime | — | 0.324 |
| `alibaba/fun-asr` | Alibaba Cloud Model Studio: fun-asr | 0.126 | — |
| `alibaba/fun-asr` | Alibaba Cloud Model Studio: fun-asr-flash-2026-06-15 | 0.126 | — |
| `alibaba/fun-asr` | Alibaba Cloud Model Studio: fun-asr-realtime | — | 0.324 |
| `alibaba/paraformer-v2` | Alibaba Cloud Model Studio: paraformer-v2 (China (Beijing) only; WS10, NUM-F06) | 0.0432 | — |
| `alibaba/paraformer-v2` | Alibaba Cloud Model Studio: paraformer-realtime-v2 (China (Beijing) only; WS10, NUM-F06) | — | 0.126 |
| `bytedance/seed-asr-2.0` | BytePlus Seed Speech: `dola-asr-realtime-2.0` (Seed ASR Realtime; WS10, ID-002) | — | 0.15 |
| `bytedance/seed-asr-2.0` | BytePlus Seed Speech: ASR 2.0 Audio File (API string not published; WS10, ID-002) | 0.12 | — |
| `bytedance/seed-asr-2.0` | Volcengine: volc.seedasr.sauc.duration (hourly) / ... | — | 0.1497 |
| `bytedance/seed-asr-2.0` | Volcengine: Doubao file recognition 2.0 (`volc.seedasr.auc` / `volc.bigasr.auc_turbo` / `volc.bigasr.auc_idle`; WS10, ID-002) | 0.1197 | — |
| `sarvam/saaras-v4` | Sarvam AI: saaras:v4 | 0.3181 | 0.3181 |
| `tencent/16k_zh_large` | Tencent Cloud ASR: 16k_zh_large | 1.8 | 2 |
| `tencent/16k_multi_lang` | Tencent Cloud ASR: 16k_multi_lang | 1.8 | 2 |
| `iflytek/rtasr` | iFLYTEK Open Platform: `ist` (Real-time ASR WebAPI; WS10, ID-003) | — | 0.8 |
| `naver/clova-speech` | NAVER Cloud Platform: CLOVA Speech long-sentence recognition (derived, low confidence; WS10, C-11) | 0.9053 | — |
| `advanced-media/amivoice-api` | Advanced Media: General engines e.g. 会話_汎用, no-log rates (WS10, C-09); tax-inclusive, ex-tax about 0.558 / 0.837 (WS10, NUM-F18) | 0.6141 | 0.9212 |
| `zai/glm-asr-2512` | Z.ai: glm-asr-2512 (low confidence: vendor per-token and per-minute figures conflict; WS10, C-25/NUM-F04) | 0.144 | — |
| `gradium/default` | Gradium API: default | 0.234 | 0.234 |
| `smallest/pulse` | Smallest AI: pulse | 0.18 | 0.24 |
| `smallest/pulse-pro` | Smallest AI: pulse-pro | — | — |
| `stepfun/stepaudio-3-asr-max` | StepFun Open Platform: stepaudio-3-asr-max | 0.6 | — |
| `stepfun/stepaudio-2.5-asr` | StepFun Open Platform: stepaudio-2.5-asr | 0.05 | — |
| `stepfun/stepaudio-2.5-asr` | StepFun Open Platform: stepaudio-2.5-asr-stream | — | 0.4 |
| `minimax/asr-1.0` | MiniMax Open Platform: asr-1.0 | 0.38 | — |
| `rtzr/sommers` | RTZR STT OpenAPI: sommers (batch) / sommers_ko, sommers_ja (streaming) | 0.7544 | 0.7544 |
| `rtzr/whisper` | RTZR STT OpenAPI: whisper | 0.7544 | 0.7544 |
| `gnani/prisma-v3.0` | Gnani AI Model APIs: prisma-v3.0 | — | — |
| `gnani/prisma-v2.5` | Gnani AI Model APIs: prisma-v2.5 | — | — |
| `reverie/stt` | Reverie: stt_file / stt_batch / stt_stream | — | — |
| `cntxt/munsit` | Munsit API: munsit | 0.3 | 0.3 |
| `cntxt/munsit-en-ar` | Munsit API: munsit-en-ar | 0.3 | 0.3 |
| `lelapa/vulavula-transcribe` | Lelapa AI Vulavula API: Not captured (see OpenAPI reference) | — | — |

Pricing notes that change the comparison:

- **Speechmatics.** Opting in to model training gives 33% off. USD 100 free credit. No diarization surcharge.
  **WS10 (C-14):** taking the discount removes the realtime no-storage and 7-day batch-deletion guarantees.
  Speechmatics may then "store and use some, all, or none" of the data (S-WS01B-002), so it does not suit
  customer meeting audio unless users consent. The pricing page headline shows the discounted rate ("from
  $0.16/hr (with model-training opt-in)"); the table above uses undiscounted list prices.
- **Gladia.** EUR, self-serve tiers fall with volume (async Solaria-1 EUR 0.28 to 0.22/h). Live diarization
  costs +EUR 0.11/h. Top-up bonuses up to +20%.
- **Mistral.** Per-minute USD. Voxtral Small 2507 adds token charges. **WS10 (C-03):** the api.eu / api.us regional
  endpoints add a stated 10% upcharge on token billing. Whether it applies to per-minute audio is not stated, and
  not every model is served regionally (S-WS01B-045).
- **Alibaba.** Singapore prices quoted, except Paraformer, which is priced for China (Beijing) only. Keep the
  Paraformer rows out of international comparisons (WS10, NUM-F06). Beijing is cheaper. Qwen-Audio 3.1 is billed per token and the
  audio-token rate is not published, so no USD/h is given. Free quotas apply in Singapore only, for 90 days.
  Qwen-Audio 3.0 and Paraformer have none (WS10, C-06).
  **WS10 (NUM-F02):** a derived, low-confidence estimate is now recorded. The guide's
  `qwen-audio-3.1-asr-flash-filetrans` example shows 47 input and 12 output tokens for a 3,782 ms clip (12.4
  tokens/s, consistent with the 12.5 tokens/s that Alibaba states for its Qwen-Audio-Realtime voice-chat
  model; S-WS01B-051, S-WS01B-050). At Singapore prices (USD 0.15/M in, 0.47/M out) that is 45,000 input
  tokens/h plus about 11,400 output tokens/h, about **USD 0.012/h** for file and sync. That is roughly 4x
  below Paraformer-v2 (Beijing only), on an international route. Streaming (0.93/0.70 per M) works out to
  about USD 0.05/h. Output cost varies with speech density. Confirm with a billing test (WS08) before relying
  on it. The `-message` route is left blank because its price line was not re-confirmed.
  **WS10:** the `qwen3-asr-flash` prices (USD 0.126/h batch, 0.324/h realtime) apply only until the model goes
  offline on 2027-03-01. New purchases stop on 2026-12-30 (S-WS01B-158).
- **ByteDance.** BytePlus Fast Mode file is USD 0.36/h. Volcengine CNY 1/h (streaming) and CNY 0.8/h (file)
  equal USD 0.150 and 0.120, matching BytePlus USD prices. 20 h free trial.
- **Tencent.** International list USD 1.8/h (file, large model) and USD 2.0/h (real-time, large model) fall
  to USD 0.8 and 1.1 with daily-volume tiers. Standard engines: file USD 1.0, real-time USD 1.4.
  **WS10 (C-19, NUM-F15):** the `16k_multi_lang` price is documented, not assumed. CreateRecTask says engines
  marked "large model version" use the large-model plan and marks `16k_multi_lang` that way (S-WS01B-073). The
  real-time doc calls it a large-model engine without restating the billing rule (S-WS01B-179), so the
  real-time mapping is medium confidence.
- **iFlytek global.** Prepaid packages from USD 160 per 200 h down to USD 6,000 per 10,000 h (USD 0.80
  to 0.60/h).
- **AmiVoice.** JPY, tax-inclusive. The cheaper price requires allowing log retention: JPY 79.2/h async vs
  99/h without logs; streaming JPY 99/h vs 148.5/h (=USD 0.921/h). **WS10 (C-09):** the table now shows the
  no-log prices (USD 0.614/h async, USD 0.921/h streaming), because logging lets AmiVoice keep the audio and
  transcripts and "may" use them "to improve the performance of our company's products". Async HTTP logs by
  default (S-WS01B-174). The logging-tier prices (USD 0.491/h and 0.614/h) are not comparable for meeting
  audio.
- **RTZR.** KRW graduated tiers 1,000 / 500 / 400 / 300 per hour (=USD 0.754 / 0.377 / 0.302 / 0.226).
  10 s minimum per file. **WS10 (C-24):** T3 and T4 rates must be enabled in advance by contacting RTZR, so they
  do not apply automatically (S-WS01B-127).
- **Sarvam.** INR 0.49/min PAYG (=USD 0.318/h), diarized batch INR 0.59/min (=USD 0.383/h), plans down to
  INR 0.38/min, excluding GST. **WS10 (NUM-F17):** the GST statement comes only from S-WS01B-066, which is
  blocked from this network, so it is Not Independently Verified. Per the WS10 verifier, the public
  api-pricing page confirms the INR rates but does not mention GST.
- **Gradium.** Credit plans only, 2 credits/s. The effective rate is USD 0.30/h (XS) to 0.218/h (L) at
  yearly billing. The S plan (USD 0.234/h) is the minimum for guaranteed EU or US residency. **WS10 (C-15):**
  on monthly billing the rates are XS USD 0.36/h, S 0.281/h, M 0.266/h and L 0.259/h. Plan credits expire at
  month end and overage costs +15%, so USD 0.234/h needs yearly prepayment and full use of each month's
  credits (S-WS01B-093).
- **Munsit.** 100 credits/min with 20,000 credits = USD 1, giving USD 0.30/h (USD 0.33/h with
  diarization). Subscription credits are cheaper.
- **Z.ai.** USD 0.03 per million tokens, which Z.ai itself equates to USD 0.0024/min. **WS10 (C-25, NUM-F04):**
  billing is per token, and the two figures do not reconcile. USD 0.0024/min at USD 0.03/MTok would mean 80,000
  tokens per audio minute. The mainland page prices the model at CNY 16/MTok, "about CNY 0.0002/second"
  (12.5 tokens/s, about USD 0.108/h; S-WS01B-186). At that token rate the international per-minute figure
  equals about USD 3.2/MTok, so the USD 0.03/MTok figure is probably misstated. USD 0.144/h comes from the
  per-minute statement and is low confidence until a usage response or invoice shows the billed tokens.
- **Smallest Pulse Pro.** The price is not itemised; the pricing page pairs Pulse Pro's WER with the Pulse
  batch price.
- **NAVER CLOVA Speech (WS10, C-11).** The public product page bills in 15-second units, rounded up, VAT
  excluded. Its worked examples (10 s = KRW 5; 32 s = KRW 15, long-form without speaker or event recognition)
  give KRW 1,200/h = about USD 0.905/h. This is derived, low confidence. Speaker recognition and streaming
  are separate line items whose rates load dynamically and were not readable. Free plan: 20 min/month, one
  domain per account (S-WS01B-175).
- **No public price:** Gnani, Reverie, Lelapa. (NAVER was removed from this list by WS10, C-11.)

### 3.7 Regions, residency, retention, training use and enterprise privacy

| Provider | Regions / residency | Default retention | Training on customer data | Enterprise controls |
| --- | --- | --- | --- | --- |
| Speechmatics | EU1, US1, AU1 (+ global realtime) | Batch 7 days then auto-delete; realtime not stored. These guarantees apply only while the account has not opted in to the training discount (WS10, C-14) | Opt-in only (33% discount); opted-in data may be stored and used at Speechmatics' discretion (WS10, C-14) | ISO 27001, SOC 2, GDPR, HIPAA claims; on-prem available |
| Gladia | "Global or regionalised"; sovereign/on-prem on Pro | Free 1 year; paid 3 weeks; Enterprise ZDR | ON by default on Free/Self-serve (opt-out); off on Pro | ZDR, HDS, air-gapped |
| Mistral | api.eu (EU/EFTA) and api.us regional endpoints. **WS10 (C-03):** +10% on token billing; Batch and the Files API are not offered regionally; control-plane data (keys, billing, usage analytics) may leave the region (S-WS01B-045) | Default period not verified (legal page blocked); ZDR on request, may be denied (S-WS01B-041) | **WS10:** Voxtral 3 (Public Preview) has **no data-collection opt-out and no ZDR** (Model lifecycle policy, S-WS01B-159). Per the WS10 verifier's reading of ToS s4.2(d)/s4.3, preview data may be used for training regardless of opt-out (clause Not Independently Verified, page blocked, S-WS01B-160). GA models: training opt-out is a control separate from ZDR (S-WS01B-041, S-WS01B-162). Per the verifier, Free mode trains and pay-as-you-go can opt out (S-WS01B-161, blocked) | ZDR for `/v1/audio/transcriptions` on GA models; **not** for public-preview Voxtral 3 |
| Gradium | EU and US clusters; pinned eu./us. endpoints (S plan+) | Payloads retained (period not stated) | Not verified | ZDR switch on paid plans; SOC 2 Type 2, ISO 27001, HDS claims |
| Smallest AI | Mumbai and Oregon pinned hosts; language availability split by region | Content kept by default. **WS10 (C-10):** on pay-as-you-go, content is kept with no stated expiry, and the `x-expire-content` header is ignored (S-WS01B-104) | Not verified | Enterprise only: ZDR, a 24 h-90 d window or a per-request `x-expire-content` header for 7-day expiry (WS10, C-10); HIPAA ZDR add-on USD 1,000/month |
| Alibaba | Singapore, Virginia (`qwen3-asr-flash` only; that model goes offline 2027-03-01, so the US option ends then; WS10), Frankfurt (qwen-audio-3.0 streaming), Tokyo (one model), Beijing. **WS10 (C-04):** the region sets data storage; the *deployment scope* sets where inference runs. Singapore ASR is priced at the "International" scope (global nodes excluding mainland China). The Singapore region also offers a "Global" scope that includes mainland China, so pin International / EU / US (S-WS01B-163, S-WS01B-050) | Call data stored in the access region, period not stated; result URLs 24 h (S-WS01B-164) | **WS10 (C-05):** "will never use your data for model training" (Model Studio privacy notice, 2026-10-11, S-WS01B-164) | Region-specific keys; pin the deployment scope |
| ByteDance | BytePlus Singapore only; Volcengine mainland China | BytePlus: retained "as necessary to provide and maintain the AI Services" and for fraud and security, no period stated (WS10, C-08; S-WS01B-182). Volcengine: not verified | BytePlus: no training on Customer Data except voluntary feedback or separate written consent (General Terms for AI Services s3.3, which apply to Seed Speech; WS10, C-08; S-WS01B-182, S-WS01B-183). Volcengine: not verified. Reading of vendor terms, not legal advice | Commitment statement (S-WS01B-060) not reviewed in detail |
| Tencent | International endpoint; region parameter (file API). **WS10 (C-20):** real-time streaming uses `wss://asr.cloud.tencent.com/asr/v2/<appid>`, with no region parameter and no stated processing location (S-WS01B-179). Do not assume non-mainland processing for streaming | Task results 24 h | Not verified | Data Privacy Agreement not reviewed |
| NAVER | Korea | Not captured | Not captured | VPC option |
| RTZR | Korea | Batch results 3 days | Not verified | On-prem offering |
| AmiVoice | Japan; AWS PrivateLink option | With-log vs no-log plans (no-log costs more). **WS10 (C-09):** async HTTP logs by default (`loggingOptOut=True` to disable); sync and WebSocket choose by endpoint (`/v1/nolog/`; on WebSocket a missing trailing slash means logging). Retention period not stated (S-WS01B-174) | **WS10 (C-09):** logging tier: audio and transcripts "may be used to improve the performance of our company's products"; no-log endpoints avoid this (S-WS01B-174) | PrivateLink |
| Sarvam | India (hosting region not stated). **WS10 (C-21), per the WS10 verifier, Not Independently Verified (sarvam.ai blocked here):** ToS s8.2 says data is processed and stored in India and may be transferred abroad; the privacy policy lists US (AWS, GCP, Azure) and EU recipients (S-WS01B-168, S-WS01B-169) | Indefinite until the Owner sets a period; 0-day option for Model APIs | **WS10 (C-21), same caveat:** the privacy policy (2026-07-29) says inputs, uploads and outputs train Sarvam models *unless the user opts out* in account settings or by email; the heading says "Opt-In". The 0-day retention setting is not by itself an opt-out. Opt out explicitly and confirm in a DPA. This is a reading of vendor terms, not legal advice | ZDR (0 days) |
| Gnani, Reverie, Lelapa, MiniMax, iFlytek | Mostly not stated | Not verified | Not verified | Gnani/Munsit/Lelapa market on-prem or sovereign deployment |
| Z.ai **WS10 (C-22)** | Services "generally provided from Singapore"; data "generally processed in Singapore" (Privacy Policy and DPA, 2026-12-05; S-WS01B-184) | API inputs and outputs kept "only to the extent necessary" for the service, abuse and security, law or feedback; no fixed period; ZDR possible by separate written agreement (DPA s4) | Not used for training, except for abuse prevention, safety and security, safety-mechanism improvement or feedback the customer submits (Privacy Policy s3.1.2, DPA s4(b)) | ToS clause 11: US users may not process HIPAA PHI, GLBA NPI, ITAR/EAR data or COPPA-covered children's data (S-WS01B-185). This rules it out for healthcare or financial meetings of US users. Reading of vendor terms, not legal advice |
| StepFun (international) **WS10 (C-23)** | "Our servers are located in the United States" (privacy policy s5, 2026-08-07), with onward transfers to affiliates and providers (S-WS01B-165) | Not stated for API content; IP addresses 3 years | ToS s4.1(ii): perpetual, irrevocable, sublicensable licence to use Prompts (incl. recordings), Output and API logs "for any purpose". Training is express in Startup and early-access programs (S-WS01B-166). The DPA (2025-11-28) limits Customer Data processing to providing the Services and "controls" on conflict (S-WS01B-167). The licence's reach over customer audio is unclear, so legal review is needed. This is a reading of vendor terms, not legal advice | DPA with EU SCCs / UK and Swiss addenda |
| Munsit | Cloud, sovereign, on-prem, on-device | Audio stored (period not captured) | Not verified | Sovereign / on-prem |

BYOK (customer supplies its own vendor API key) is ~~feasible for every accepted provider~~ **technically
possible wherever the end user holds their own account key (WS10, C-12).** All accepted providers use
per-account API keys or token exchange, but this was asserted from authentication mechanics only. Vendor
terms restrict disclosing or transferring keys:

- Speechmatics ToS s2.2: keys must stay confidential and must "not [be disclosed] to any person or party"
  (S-WS01B-176).
- Gladia's terms: credentials are "confidential, non assignable and non-transferable" (s5, s6.4), and s4.1
  bars sublicensing or transferring the API (S-WS01B-177).
- Mistral ToS s2.2(h)-(i): no transferring keys to or with third parties, and no third-party access without
  written authorization. This comes from the WS10 verifier's reading and is Not Independently Verified,
  because the page is blocked (S-WS01B-160).

A BYOK design should therefore keep the key under the user's control (stored on the device, with requests
made on the user's behalf). It should not pool or relay customer keys through a third-party server without
checking each vendor's terms. BYOK status is `unknown` for NAVER and the two Volcengine routes. Lelapa and
Bhashini issue keys only after the vendor approves the account. This is a reading of vendor terms, not legal
advice. Speechmatics and Gradium also document short-lived client tokens for browser or mobile streaming.
Mistral's `rt_*` client tokens are documented only for the deprecated Voxtral 2 realtime model. Voxtral 3
realtime documents only a Bearer API key (WS10, ID-014). Customer-managed encryption keys were not documented for any provider in this segment.

### 3.8 Deprecations and version churn (risk for integrations)

- **Mistral.** `voxtral-mini-2602` (Transcribe 2) and the API route of `voxtral-mini-4b-realtime-2602` were
  deprecated on 2026-10-31 and retire on 2027-04-30. Their successors (Voxtral 3, 2026-10-20) are public
  previews without ZDR, and they dropped word-level timestamps (segment-level only). Earlier
  `voxtral-mini-2507` and `voxtral-mini-25-07` were retired on 2026-05-31 (S-WS01B-033). The open-weight realtime
  checkpoint stays Apache-2.0, but its successor is proprietary.
  **WS10 (C-01):** Mistral's Model lifecycle policy (S-WS01B-159) also says that Public Preview models allow
  silent updates, need only 1 month of deprecation notice (6 months for GA) and have no guaranteed path to GA.
  They also have no data-collection opt-out. Moving from the deprecated GA models to Voxtral 3 therefore means
  giving up both training opt-out and ZDR.
- **Sarvam.** `saaras:v4` is the default and `saaras:v3` is legacy. Word timestamps were added on 2026-11-26
  (changelog).
- **Speechmatics.** `operating_point` is deprecated in SaaS in favour of named models. Melia/Oak changelog
  entries are dated 2026-12-09 and 2026-12-11.
- **Gradium.** STT went from 5 to 15 languages in December 2026. **WS10 (ID-017):** `default` is a rolling
  alias. The underlying STT model was replaced in February 2026 and again on 2026-07-28 (S-WS01B-188,
  S-WS01B-187), so results tied to `gradium/default` are dated, not versioned.
- **Alibaba.** Several dated snapshots (for example `fun-asr-flash-2026-06-15`). Model lists differ by region.
  **WS10 correction (ID-001):** `qwen3-asr-flash`, `-filetrans` and `-realtime` are scheduled offline on
  2027-03-01 (UTC+8), and new purchases stop on 2026-12-30. After end of service, pay-as-you-go calls fail. No
  replacement is named in readable sources (S-WS01B-158). This removes Alibaba's only US (Virginia) ASR model.
  The dated snapshots `fun-asr-2025-08-25`, `fun-asr-2025-11-07`, `fun-asr-realtime-2025-09-15`,
  `fun-asr-realtime-2025-11-07` and `fun-asr-mtl*` are already in the Retired table (2026-10-10). None of them
  is a recorded route. The recorded `fun-asr`, `fun-asr-realtime`, `fun-asr-flash-2026-06-15`, Paraformer-v2
  and Qwen-Audio 3.x ids are not on either list.
- **Tencent.** Release notes were last updated 2024-12-11, so lifecycle status cannot be read from them.

### 3.9 Published benchmark evidence (all Tier C)

89 rows in `WS01B-benchmarks.csv` (87 originally; WS10 added B-WS01B-088 and B-WS01B-089). None is Tier A or B: every figure was published by a vendor, either about
itself or about competitors (Gladia, Mistral, Qwen card, Smallest, StepFun, Z.ai, Munsit). Points to know:

- **Gladia.** The benchmark page compares Solaria-3/1 with unversioned "Speechmatics" and "Mistral Voxtral" /
  "Mistral STT" entries. **WS10 (NUM-F09):** the WER data is as of March 2026 and only the prices were checked
  in October 2026, so the Mistral rows predate Voxtral 3 (see section 4, #4).
- **Qwen3-ASR card.** Competitor rows use an unversioned "Doubao-ASR" (a later table says Doubao-ASR-1.0),
  ~~mapped to `bytedance/doubao-asr`~~ now mapped to `bytedance/doubao-asr-1.0` (WS10, ID-012; version inferred
  from that table and the tech report's citation of Bai et al., 2024) and **not** to `bytedance/seed-asr-2.0`.
  StepFun's "Doubao ASR 2.0" competitor row (B-WS01B-083) is now mapped to `bytedance/seed-asr-2.0`.
  **WS10 (NUM-F08):** the card labels every table "WER". The CER labels on Chinese rows follow the Qwen3-ASR
  Technical Report (arXiv 2601.21337, S-WS01B-191), and its multi-language averages (B-WS01B-041 to -043) are
  macro-averages mixing CER and WER. They are not comparable with pure-WER averages.
- **Benchmark ids with no WS01B record (WS10, ID-012), mapping for the coordinator:** `speechmatics/unspecified`
  (Gladia competitor rows; Speechmatics model not stated), `mistralai/unspecified-voxtral` (Gladia rows; a
  pre-Voxtral 3 Mistral model, version unknown), `sarvam/saaras` (Smallest rows; Sarvam version not stated),
  `sarvam/saaras-v3` (legacy `saaras:v3`; only `sarvam/saaras-v4` is recorded), `bytedance/doubao-asr-1.0`
  (earlier Doubao generation; no record) and `qwen/qwen3-asr-1.7b` (open weights, WS02).
- **Smallest AI.** Internal runs on FLEURS, ESB, WildASR, Vistaar, East Asian sets, contact-centre audio and
  DER on AMI/CallHome. **WS10 (NUM-F13):** in the vendor's own tables Sarvam beats Pulse on 7 of 9 FLEURS Indic
  languages and 5 of 6 Vistaar Hindi sets (for example Hindi FLEURS 4.18 vs 6.17 WER). Pulse leads Sarvam
  Saaras v4 only on the vendor's private contact-centre calls. **WS10 (NUM-F11):** in the vendor's main table
  Pulse leads ElevenLabs and Deepgram on AMI DER (15.28 IHM, 23.13 SDM, streaming). In the same card's
  pyannoteAI comparison, pyannoteAI leads on ami_ihm (12.8 vs 18.5). **WS10 (NUM-F10):** the vendor's
  aggregate rows (WildASR 7.60, East Asian 10.91, DER macro 23.70) do not equal the simple means of the listed
  rows (7.42, 10.98, 22.33), and the weighting is undisclosed (S-WS01B-100). **WS10 (NUM-F14):** Pulse Pro's
  "tied #2" Open ASR rank uses 8 ESB sets, including TED-LIUM and LibriSpeech, that the leaderboard has since
  dropped from its default average. It is not a current rank and was not verified (S-WS01B-190).
- **Unnamed datasets.** StepFun and Z.ai report error rates on internal or unnamed sets (for example Z.ai
  "CER 0.0717"). These are recorded with dataset "not stated" and are not comparable.
- **Munsit (WS10, NUM-F03).** The home page claims "18% average WER, #1 on six Arabic benchmarks". The
  leaderboard it cites (HF Space `msalhab96/open_universal_arabic_asr_leaderboard_all`, an "Extended
  Edition" fork; app.py last modified 2026-11-16; S-WS01B-178) gives the 18.60 average to `munsit-en-ar`.
  `munsit-ar` scores 19.59. The six sets are SADA, Common Voice 18.0, MASC clean and noisy, MGB-2 and
  Casablanca. Munsit leads only 3 of the 6: SADA, Common Voice and MGB-2. Cohere Transcribe leads both MASC
  sets and hamsa-s3 leads Casablanca, so "#1 on six" is refuted. The fork's owner matches the first author of
  the Munsit-family paper arXiv 2504.12254, so the leaderboard's independence is not established. The rows
  are B-WS01B-087 and -088, both Tier C.
- **Latency.** The only latency figures are vendor claims (Smallest 64 / <100 / 150 ms TTFT; Mistral "sub-500
  ms"). **WS10 (NUM-F12):** Smallest states the concurrency ("Sub-100 ms TTFT at 1 concurrency, ~300 ms at 100
  concurrent requests") and links a "Measuring latency" methodology page, but not the network location. The
  same pricing page also claims a realtime "4.2 % word error rate" with no dataset (B-WS01B-089, Tier C, not
  comparable).
- **Throughput.** StepFun's engine-side RTF 0.0053 (about 19 s per audio hour) is batch throughput, not live
  latency. The same page says a 5-minute clip is transcribed in about 1 second (RTF about 0.0033), which
  conflicts with it (WS10, NUM-F12; B-WS01B-086). Throughput (RTFx) is kept separate from live latency in the
  CSV.

WS03 should verify these against independent leaderboards before they are used for ranking.

### 3.10 Decision-relevant observations

1. **Meeting-grade diarization in both modes is rare.** Only Speechmatics documents batch and realtime
   diarization with no surcharge and long sessions. Gladia charges for live diarization. Mistral Voxtral 3
   has both but is a preview with segment-level timestamps, no ZDR, and no data-collection opt-out, so preview
   data may be used for training regardless of opt-out (WS10, C-01; S-WS01B-159; ToS clause per the WS10 verifier,
   Not Independently Verified, S-WS01B-160). This is a reading of vendor terms, not legal advice. Smallest restricts streaming
   diarization to Enterprise. Most Asian and Indian APIs diarize only in batch.
2. **Prices vary about 40x among per-hour list prices** (USD 2.0 / 0.0432 = 46x). StepFun 2.5 one-shot is
   USD 0.05/h, Alibaba Paraformer-v2 (Beijing) USD 0.043/h, BytePlus and Alibaba international about USD
   0.12-0.15/h. **WS10 (NUM-F02):** token-billed Qwen-Audio 3.1 may cost about USD 0.012/h (file, Singapore).
   That figure is derived from Alibaba's usage example, is low confidence and is not a list price. A billing
   test should confirm it. At the top are Speechmatics Enhanced
   (USD 0.75-0.80/h), RTZR tier 1 (USD 0.75/h) and Tencent large model (USD 1.8-2.0/h). The cheapest options
   often have short request caps, no diarization or China-only regions. **WS10 (C-23):** StepFun's low price
   comes with a ToS licence (s4.1(ii)) that is perpetual, irrevocable and sublicensable. It covers prompts
   (including recordings), outputs and API logs "for any purpose", and the servers are in the US. The DPA
   prevails on conflict, but the licence's reach over customer audio needs legal review (S-WS01B-165 to
   S-WS01B-167). For a meeting-notes product this weighs at least as much as the USD 0.05/h price.
3. **Many low-cost Asian APIs are short-request APIs.** Z.ai allows 30 s, MiniMax 500 s, Sarvam REST and
   Gnani REST 30 s, Alibaba sync 5 min. Meeting-length use needs their async or batch variants (Alibaba
   filetrans 12 h, or 2 h recommended when diarization is on (WS10, C-07), Sarvam batch 2 h, Gnani batch 4 h) or client chunking, which breaks speaker continuity.
4. **Privacy defaults differ sharply.** Speechmatics: training opt-in only, realtime not stored (the 33% opt-in
   discount lifts both guarantees; WS10, C-14). Gladia:
   training on by default on self-serve plans. Smallest and Sarvam: retention by default until configured.
   Smallest pay-as-you-go keys cannot limit retention at all: every retention control, including the
   per-request header, needs Enterprise or the USD 1,000/month HIPAA ZDR add-on (WS10, C-10; S-WS01B-104).
   Sarvam also trains on uploads by default unless the user opts out, per the WS10 verifier's reading of its
   privacy policy (C-21; not independently verified because the page is blocked from this network).
   Mistral: no ZDR on preview models, and preview data may be used for training regardless of opt-out (WS10,
   C-01). The data-collection opt-out exclusion is verified in Mistral docs (S-WS01B-159); the ToS s4.3 wording
   comes from the WS10 verifier and is not independently verified. Do not route production meeting audio to Voxtral 3
   while it is in Public Preview. For most Chinese providers, retention and training terms were not verified.
   The exceptions are Alibaba, which states it never uses customer data for model training (WS10, C-05;
   S-WS01B-164), BytePlus, whose AI terms exclude training on Customer Data without consent (WS10, C-08;
   S-WS01B-182), and Z.ai (WS10, C-22; see section 3.7).
5. **Indic and code-mixed speech is a strength of this segment.** Sarvam (22 languages, `codemix` mode),
   Smallest Pulse (Indic aggregators, India region), Gnani (code-mix output styles, rich context prompts)
   and Reverie (explicit code-mixed codes) all target it. Speechmatics and Mistral cover many Indic
   languages but publish no Indic results in the sources read.
6. **Access constraints.** Russian providers are excluded: Sber is sanctioned and Yandex is unreadable from
   this network, with jurisdictional risk. **WS10 (C-13, ID-018):** Sberbank remains on the OFAC SDN list,
   and its 50%-owned entities are blocked too; the prohibitions bind US persons and US-nexus transactions
   (S-WS01B-110, S-WS01B-192; EU/UK not checked; not legal advice). Yandex is *not* OFAC-designated. Its status
   is "Not verified" (blocked page), and any exclusion is a WS09 jurisdiction and export-control judgement. Baidu and Huawei offer no meeting-grade ASR internationally.
   ByteDance international is Singapore-only. Alibaba's EU option is limited to one streaming model in
   Frankfurt. Its only US (Virginia) ASR model, `qwen3-asr-flash`, goes offline on 2027-03-01 (WS10, S-WS01B-158).
   "Singapore" on Alibaba means storage and access only. Inference runs wherever the deployment scope allows:
   International excludes mainland China, while the Global scope offered in Singapore includes it. An integration
   must pin the scope (WS10, C-04; S-WS01B-163).

## 4. Contradictions and root-cause notes

Format: hypothesis -> evidence -> verdict.

1. **Gladia Solaria-3 live availability.** Hypothesis: Solaria-3 can be used for live transcription.
   Evidence: the pricing page lists real-time Solaria-3 at EUR 0.35/h (S-WS01B-022), and the benchmark page
   reports live DER for Solaria-3 (S-WS01B-023), but the models and live docs say live supports solaria-1 only
   (S-WS01B-016, S-WS01B-024). Verdict: **unresolved**. The likely cause is pricing and marketing pages running ahead of
   the docs. ~~Recorded as `streaming: unknown`~~ **WS10 (ID-013):** the record and route now both say `streaming:
   none`, following the docs ("Modes: Pre-recorded only"). The real-time price is kept but flagged, and the
   conflict is kept in the record notes.
2. **Gladia Solaria-3 language count.** Docs list 5 languages; the pricing page says 29. Verdict:
   **unresolved**, the same likely cause. The record lists both.
3. **Gladia concurrency.** Docs (Free 3/1, Paid 25/30) differ from pricing (Free 5/5, Self-serve 25/50, Pro
   50/200). Verdict: likely different plan generations; the pricing page is probably newer. Both recorded.
4. **Gladia benchmark date.** The page says both "Data as of March 2026" and "Checked October 2026".
   ~~Verdict: values probably measured in March and re-checked in October.~~ **WS10 (NUM-F09):** "Data as of
   March 2026" closes the WER summary and "Checked October 2026" closes the price sentence, so March 2026 is
   the measurement date and October 2026 is the price check. The page therefore pairs March accuracy with
   October prices. Its Mistral WER rows predate Voxtral 3 (released 2026-10-20) and come from an earlier,
   unnamed Mistral model; the Speechmatics model measured is not stated. The CSV now uses eval_date 2026-03
   on the WER rows (B-WS01B-001..020, 029..035). The DER and leaderboard rows keep 2026 because no date is
   attached to them.
5. **Mistral maximum audio length.** Known-limitations: 60 min / 500 MB (S-WS01B-036). Transcribe 2 blog: "up to
   3 hours" (S-WS01B-046). Verdict: **unresolved**. The limit may differ by model or endpoint (files vs direct
   upload). Treat 60 min as the safe documented limit.
6. **Mistral context length.** Model card 32K tokens vs limits page 65,536. Verdict: different measures
   (model context vs request token cap) or a stale card. Unresolved, low impact.
7. **Mistral timestamps regression.** Transcribe 2 offered word timestamps; Voxtral 3 offers segment-level
   only (migration guide S-WS01B-039). Verdict: **confirmed breaking change**, not a contradiction. It matters for
   word-level alignment.
8. **ByteDance language count.** The ASR 2.0 page says 51 languages; the realtime guide says 55. Verdict:
   probably different update dates or file vs streaming coverage. Unresolved; both recorded.
9. **ByteDance diarization by platform.** BytePlus offers diarization for CN/EN files only; Volcengine
   documents streaming diarization (max 10) and a meeting-optimised file version (`ssd_version=300`; WS10,
   NUM-F01: a version value, not a speaker count). Verdict: **confirmed platform
   divergence**. International customers get the smaller feature set.
10. **Alibaba Qwen3-ASR-Flash vs open Qwen3-ASR-1.7B.** Hypothesis: same model. Evidence: no Alibaba page
    states equivalence; the HF card benchmarks the open model. Verdict: **not established**; separate
    records. Benchmarks attach to `qwen/qwen3-asr-1.7b` only.
11. **Tencent billing tiers.** Tier labels read "hours/month" on one table and "hours/day" on another
    (S-WS01B-072). Verdict: unresolved. Treat as daily-volume tiers per the more recent billing page (updated
    2026-10-15), with low confidence.
12. **iFlytek free-tier concurrency.** The package says 1 concurrent; the Q&A says "up to five". Verdict:
    unresolved, low impact.
13. **Smallest AI latency.** Pricing page "64 ms TTFT"; model card text "sub-100 ms"; the model card's own
    throughput table "150 ms at concurrency 1". Verdict: different measurement points. ~~all undisclosed~~
    **WS10 (NUM-F12):** the card states concurrency (sub-100 ms at 1, about 300 ms at 100) and links a
    methodology page for the 150 ms figure; the network location is not stated. All three recorded; none
    should be relied on without an independent test.
14. **Smallest AI internal table inconsistency.** Deepgram Nova 3 FLEURS-en is 11.59% in one table and
    11.21% in another on the same page. Pulse AMI-IHM DER is 15.28 in the main table and 18.5 in the
    pyannoteAI comparison. Verdict: different runs or versions are presented together. This lowers
    confidence in the whole vendor table.
15. **Smallest AI Pulse Pro price.** The batch card shows Pulse Pro's 5.42% WER next to USD 0.003/min, but
    the rate table itemises only "Pulse". Verdict: unconfirmed; the USD figure is left null.
16. **Smallest AI jurisdiction.** India origin and Mumbai region vs a Delaware entity with a San Francisco
    address. Verdict: the legal entity is US; recorded here only because WS01A deferred it.
17. **Gradium plan prices.** The page shows "$33/mo" and "$390/year" for plan S. Verdict: the displayed
    monthly figure is the yearly price divided by 12. ~~the monthly-billing price was not captured~~ **WS10
    (C-15):** monthly billing is USD 39 per 1M credits on plan S (USD 0.281/h); see section 3.6.
18. **Kotoba Technologies.** It is a Japanese STT vendor, but its site announces it is joining ElevenLabs
    (2026-11-16). Verdict: treated as boundary; product continuity unknown.

## 5. Evidence gaps and open questions

- **Discovery coverage.** WebSearch was unavailable all session, so long-tail discovery depended on known
  names. These were not checked at all: Kakao, NTT, Toshiba RECAIUS, Fairy Devices, RevComm, SenseTime,
  Viettel AI, Zalo AI, FPT.AI (URL 404), Prosa.ai, A*STAR MERaLiON, Intron, Sestek, Arabic specialists other
  than Munsit (Lahajati, Maqsam, HUMAIN), Tilde, Amberscript, Happy Scribe, Lingvanex and Latin American
  providers. I found none in Latin America, but did not search. **WS10 (ID-004):** Shunya Labs (India) has
  apparently published a hosted ASR API, "Horizon", according to the WS10 verifier. This is not verified
  here because the site is blocked (S-WS01B-172). Its open weights are confirmed (S-WS01B-173). It is queued
  as a follow-up candidate. Pricing, limits, diarization modes and model ids are unverified, and there is no
  model record yet. **WS10 (ID-010):** three current models of accepted providers have no record:
  `pulse-2` (Smallest, Enterprise-only English streaming; S-WS01B-189), `qwen-audio-3.1-understanding`
  (Alibaba audio-language model with speaker-attributed transcription, 2026-12-08; S-WS01B-181) and the Tencent
  real-time engine `16k_zh_en` (S-WS01B-179). They are logged in section 2 and should be added in the next pass.
- **Blocked pages** (corporate proxy or server errors): Yandex SpeechKit pricing and models; Vocapia; aiOla;
  Moonshot platform; Mistral Voxtral 3 announcement; Mistral legal terms (training use and retention);
  one Sarvam STT overview page. Krutrim's docs host failed to connect. WS10: Mistral's preview-model terms are
  partly closed. The docs say there is no data-collection opt-out and no ZDR for Public Preview (S-WS01B-159). The
  ToS and help-center pages are still blocked from this network (S-WS01B-160, S-WS01B-161). Their wording is
  recorded as the WS10 verifier quoted it and is marked Not Independently Verified.
- **Retention and training-use terms** were not verified for ByteDance (Volcengine; BytePlus closed by WS10, C-08), Tencent, iFlytek, ~~Z.ai~~ (closed by WS10, C-22), MiniMax,
  NAVER, RTZR (audio), Gnani, Reverie, Lelapa and Munsit (retention period). WS09 should read their DPAs.
  **WS10 (C-01, C-02, C-05, C-21, C-23)** closed part of this gap. Alibaba states it never uses customer data
  for model training, but no retention period is stated (S-WS01B-164). StepFun's ToS grants a broad licence
  over prompts (including recordings), and its servers are in the US (S-WS01B-165 to S-WS01B-167). Mistral's
  Public Preview models have no data-collection opt-out and no ZDR (S-WS01B-159). Mistral's default retention
  period and the GA-model training default are still Not Independently Verified, because the legal and
  help-center pages are blocked from this network. Sarvam's opt-out training default comes only from the WS10
  verifier, because sarvam.ai is blocked (S-WS01B-168, S-WS01B-169).
- **Prices not public or not derivable:** NAVER CLOVA Speech diarization and streaming unit rates (the
  long-form base rate is derivable, about USD 0.905/h; WS10, C-11), Gnani, Reverie, Lelapa, Smallest Pulse
  Pro and Alibaba Qwen-Audio 3.1. (~~Tencent 16k_multi_lang price mapping~~: documented as large-model billing,
  WS10, C-19.) For Qwen-Audio 3.1 the audio-token rate for ASR is unpublished. WS10 (NUM-F02) records a
  derived, low-confidence estimate of about USD 0.012/h (file) and 0.05/h (streaming), pending a WS08
  billing test.
- **Max speakers** are undocumented for most batch diarization (Smallest, Alibaba, BytePlus, AmiVoice,
  MiniMax, Sarvam, Gnani beyond the hint). Streaming diarization on NAVER and AmiVoice was not verified.
- **Mainland-China access requirements.** Real-name verification and foreign-entity eligibility for
  Volcengine, Alibaba Beijing and iFlytek mainland were not verified.
- **Lifecycle labels.** Speechmatics Melia-1 / Oak-1 / Linden-1 (preview vs GA); Z.ai, StepFun and MiniMax
  release dates.
- **Independent benchmarks.** No Tier A/B evidence was found inside this workstream for any provider in
  this segment. The open question for WS03 is which of these appear on independent leaderboards
  (Artificial Analysis, Open ASR Leaderboard, Coval, MuBench were cited by vendors but not checked here).
- **Bhashini.** Commercial-use terms and SLA for the government pipeline were not found. The relationship
  between Bhashini service IDs and Hugging Face open-weight repositories is not mapped.

## 6. Self-verification checklist (spec section 11 and the section 18 gate)

| # | Criterion | Result | Why |
| --- | --- | --- | --- |
| 1 | A cloud model qualifies only if its identity and cloud availability are verified | PASS (with 3 low-confidence records) | All 40 records cite official model, API or pricing pages. `reverie/stt` (unversioned products), `lelapa/vulavula-transcribe` (identifier not captured, key on request) and `iflytek/rtasr` are marked low confidence (WS10 raised `tencent/16k_multi_lang` to medium: C-19, ID-005). Candidates whose pages could not be read were not given records |
| 2 | A local model qualifies only with downloadable weights and an offline path | N/A, PARTIAL for 2 records | Cloud workstream. Weights existence for the two Mistral open-weight records was verified via HF; offline inference path not tested (WS02) |
| 3 | Performance ranking only with sufficient comparable evidence | PASS | No rankings produced. All 89 benchmark rows (87 + 2 added by WS10) are Tier C and flagged where datasets or normalisation are undisclosed |
| 4 | Native diarization only if official docs or reproducible evidence confirm it | PASS | Every `native_diarization: yes` cites an API or docs page. Marketing-only signals (Lelapa) are set to unknown. Conflicting signals (Gladia Solaria-3 live) are left unresolved |
| 5 | Numerical claims traceable to the original source and conditions | PARTIAL | Every price and benchmark row has a source ID, date and conditions. Several vendor claims lack dataset or normalisation (Z.ai, StepFun internal sets, Munsit 18%; WS10 NUM-F03 traced the Munsit figure to `munsit-en-ar` 18.60 on a possibly vendor-affiliated leaderboard), and some competitor versions are unversioned. Recorded as such rather than dropped |
| 6 | No "commercially redistributable" claim without licence verification | PASS | No redistribution claims made. Open-weight licences (Apache-2.0 Mistral; MIT GLM-ASR-Nano) are quoted from model cards only and left to WS09 |
| 7 | Tier classification applied | PASS | Vendor docs and benchmarks are Tier C; the US Treasury sanctions release is Tier B (primary official document) |
| 8 | Recheck versions, prices and API docs on live pages | PARTIAL | All prices and versions were read live on 2026-12-12/13. JS-only pricing (Reverie), console-only pricing (Gnani) and blocked pages could not be checked. WS10 (C-11): NAVER's public product page does carry worked price examples (S-WS01B-175) |
| 9 | Calculations correct | PASS | Conversions recomputed: e.g. EUR 0.28 x 1.0820 = USD 0.303; CNY 1 / 6.6806 = USD 0.1497; INR 29.4 / 92.4251 = USD 0.318; JPY 99 / 161.20 = USD 0.614; KRW 1,000 / 1,325.5 = USD 0.754; Gradium USD 390 / (12 x 1M / 7,200 h) = USD 0.234/h; Munsit 6,000 credits/h / 20,000 = USD 0.30/h |
| 10 | No claim of running benchmarks, installs or device tests | PASS | None performed; none claimed |
| 11 | Unresolved blockers documented | PASS | Section 5 |

## Audit corrections (WS10, 2026-12-13)

The WS10 audit checked 324 claims and raised 61 findings (2 critical, 15 important, 44 minor). Each one was
evaluated on its own evidence and, wherever the corporate filter allowed, re-checked on the live page. The
full disposition log is `workstreams/WS10-audit/WS01B.md`. Corrections are marked "WS10" in the text above,
and in the data files as notes and new rows.

**Outcome.**
- 60 findings APPLIED, 1 UNRESOLVED (NUM-F17, Sarvam GST and rate limits: page blocked, caveat added), none
  rejected.
- Fixer pass A handled the 2 critical and 15 important findings; pass B handled the 44 minor ones.

**Counts.**
- Records: 40, unchanged; no record was added or removed.
- Benchmark rows: 87 -> 89 (new B-WS01B-088 and B-WS01B-089).
- Sources: 157 -> 192 (new S-WS01B-158 to S-WS01B-192, all read on 2026-12-13).
- No id was renumbered or reused.

**Material changes (pass A, critical and important).**
- `alibaba/qwen3-asr-flash` is now deprecated. It goes offline on 2027-03-01, with new purchases stopping
  2026-12-30, and it is Alibaba's only US (Virginia) ASR model (ID-001).
- Voxtral 3 is Public Preview, with no data-collection opt-out and no ZDR. Its `commercial_use` is now
  `restricted` (C-01; the ToS clause text is Not Independently Verified).
- Mistral GA training opt-out is separate from ZDR (C-02).
- Training and retention terms filled in:
  - Alibaba says it "will never use your data for model training" (C-05).
  - Alibaba Singapore is storage and access only; the deployment scope decides where inference runs (C-04).
  - StepFun has a perpetual licence over prompts, including recordings, and US servers (C-23).
  - Sarvam terms are the verifier's reading, blocked here (C-21).
- AmiVoice headline prices moved to the no-log rates, and the logging trade-off is documented (C-09).
- Smallest retention controls are Enterprise-only (C-10).
- NAVER CLOVA Speech has a derived, low-confidence price (C-11).
- The BYOK paragraph now reflects the key-confidentiality terms (C-12).
- BytePlus and Volcengine identifiers are now `dola-asr-realtime-2.0` and the `volc.*.auc` resource ids
  (ID-002).
- iFlytek RTASR engines and endpoint corrected, with a language conflict between two official pages kept
  (ID-003).
- Shunya Labs is moved to follow-up (ID-004).
- Volcengine "200/300" are `ssd_version` values, not speaker caps (NUM-F01).
- Qwen-Audio 3.1 has a derived price estimate (NUM-F02).
- The Munsit 18% figure is traced to the source (NUM-F03).

**Material changes (pass B, minor).**
- Tencent:
  - `16k_multi_lang` diarization is `no`; the language list and limits are filled in; word timestamps are
    file-API only; the real-time endpoint has no region parameter (ID-005, ID-006, C-18, C-20).
  - Large-model pricing is documented, and record confidence moves from low to medium (C-19, NUM-F15).
- MiniMax: 20 language tags, not 22; no free tier; TPM explained (ID-008, NUM-F05, C-16).
- Munsit:
  - `munsit-en-ar` streams natively over WebSocket (ID-007).
  - File limits are documented; a duration cap is not (NUM-F16).
- Gladia: Solaria-3 streaming set to `none`, with the pricing-page conflict kept (ID-013).
- Benchmark dates: the 27 WER rows from Gladia's benchmark page (S-WS01B-023) are dated 2026-03 (NUM-F09).
- Speechmatics:
  - The model-training discount is opt-in. With it, data may be stored and used; without it, real-time data
    is never stored and pre-recorded data is deleted after 7 days (C-14).
  - Melia-1 lifecycle stays `unknown`, with a note (ID-011).
- Mistral:
  - Regional endpoints add 10% on token billing and exclude Batch and the Files API; control-plane data may
    leave the region (C-03).
  - ZDR requests may be denied (C-17).
  - `rt_*` client tokens are documented only on a page filed under "deprecated" (Voxtral 2 realtime); the
    Voxtral 3 realtime guide documents only a Bearer API key (ID-014).
- Alibaba:
  - Release dates, language scope and sync limits are filled in (ID-009, ID-015, NUM-F07).
  - Free quota is "None" where the page says so (C-06).
  - Diarization is advised for audio of 2 h or less (C-07).
  - `qwen-audio-3.0` diarization conflict preserved (ID-016).
  - Paraformer prices are Beijing-only (NUM-F06).
- BytePlus training and retention: from the AI terms (C-08).
- Z.ai:
  - Privacy, DPA and US-data-class restrictions added (C-22).
  - The per-token and per-minute price figures cannot be reconciled, so the price is low confidence (C-25,
    NUM-F04).
- Gradium: plan, overage and roll-over terms; version id (C-15, ID-017).
- RTZR: tiered rates need prior enablement (C-24).
- AmiVoice: list prices are tax-inclusive; ex-tax equivalents added (NUM-F18).
- Smallest:
  - Vendor aggregates are labelled as vendor-stated (NUM-F10).
  - AMI DER lead qualified (NUM-F11).
  - Latency and throughput claims split, with new row B-WS01B-089 (NUM-F12).
  - Sarvam-vs-Pulse comparison corrected (NUM-F13).
  - Pulse Pro leaderboard normaliser and datasets stated; the current rank is unverifiable (NUM-F14).
- Missing current models logged in §2: `pulse-2`, `qwen-audio-3.1-understanding` and `16k_zh_en`. No records
  were created (ID-010).
- Benchmark mapping:
  - Doubao 1.0 rows remapped to `bytedance/doubao-asr-1.0`, and the "Doubao ASR 2.0" row to
    `bytedance/seed-asr-2.0` (ID-012).
  - Qwen3-ASR aggregates are CER/WER macro-averages per the tech report (NUM-F08, S-WS01B-191).
- Russian providers:
  - Sberbank is still on the OFAC SDN list, and the 50% rule applies; scope and hedge added (C-13).
  - Yandex is relabelled "Not verified"; it is not OFAC-designated (ID-018).

**Open items.**
- No critical item is open.
- Pages blocked by the corporate filter, still Not Independently Verified:
  - legal.mistral.ai and help.mistral.ai (C-01, C-02, C-12, C-17).
  - sarvam.ai (C-21, NUM-F17).
  - docs.shunyalabs.ai (ID-004).
  - yandex.cloud, vocapia.com, docs.aiola.ai and platform.moonshot.ai (ID-018).
  - The Open ASR Leaderboard UI (NUM-F14).
- Derived or low-confidence prices for a WS08 billing test: Qwen-Audio 3.1, NAVER, Z.ai.
- Conflicts kept: iFlytek languages, `qwen-audio-3.0` diarization, Solaria-3 streaming.
- Coordinator follow-ups:
  - Records for the three ID-010 models.
  - The six benchmark ids without a record (§3.9).
  - A WS09 jurisdiction review for Russian providers; EU and UK sanctions lists were not checked.
