# WS01A — Cloud ASR Discovery: North American hyperscalers and specialist speech-API vendors

**Status:** AUDITED (WS10 2026-12-13; fixer passes A and B applied, all 56 findings dispositioned, see §7) · **Research window:** 2026-12-12 to 2026-12-13 · **Evidence:** official vendor pages (Tier C) unless stated; the Pipecat and Cekura third-party benchmark rows added by the audit are Tier B
**Data files:** `data/partials/WS01A-models.json` (43 records) · `data/partials/WS01A-benchmarks.csv` (63 rows) · `data/partials/WS01A-sources.csv` (121 sources)

> **WS10 audit (2026-12-13).** §7 lists every audit correction and has the highest precedence. The original pass
> excluded xAI, Meta and Zoom as "Not Independently Verified", and that was wrong: all three are now recorded models.
> Fixer pass B updated the wording for the remaining minor findings. Where this report and the data partials still
> disagree, the data partials are correct. Please report any such disagreement as an audit defect.

---

## 1. Scope and method

**Scope.** Cloud speech-to-text APIs from North American hyperscalers (OpenAI, Microsoft, Google, AWS, IBM) and specialist speech-API vendors (AssemblyAI, Deepgram, Rev, ElevenLabs, Soniox, Cartesia, Voicegain), plus a check of xAI, Meta, Zoom and other leads. European and Asian vendors belong to WS01B. Third-party hosts of open-weight models belong to WS01C. A host is recorded here only as a `route` on an existing model record.

**Method.**
- Every fact comes from a live official page: docs, model pages, API reference, pricing, changelog, deprecation pages, legal and privacy pages. Each is listed in the sources CSV with its access date.
- Where a pricing page showed placeholder prices, I used the vendor's own official public price API instead:
  - Azure Retail Prices API (`prices.azure.com`), eastus region, USD.
  - AWS Price List bulk API (`pricing.us-east-1.amazonaws.com`), us-east-1, published 2026-11-21.
- **Tooling limits:**
  - The `WebSearch` tool failed in this environment with a proxy error. Discovery relied on known official URLs, links followed from them, the competitor lists on AssemblyAI's benchmark page, and Bing results fetched as pages (Tier D, used only to look for official pages).
  - Subagent delegation was unavailable. The concurrent-subagent limit was reached, and one delegation attempt was stopped by a safeguards filter. All research was therefore done directly.
  - **HTTP 503 responses were a local network content filter, not vendor outages** (WS10 ID-020). In this environment, deepgram.com/pricing, docs.grok.com pages and, at times, developers.deepgram.com returned a filter "Access Denied" page (AI category). The original pass treated these as unavailability. Before declaring an item unverifiable, alternative official URLs should be tried: HTML vs .md variants, vendor GitHub repositories, and machine-readable API specs. WS10 pass B used `deepgram/deepgram-api-specs` and xAI's `xai-org` SDK and cookbook repositories this way. [WS10]
- **Price conversion:** per-minute × 60; per-second × 3,600.
  - For token-billed models I used the vendor's own per-minute or per-hour estimate where one is published, and I state whether it agrees with the documented audio-token rate. Arithmetic is in each route's `price_notes`.
  - Prices are list, pay-as-you-go, US region, as of 2026-12-12.
- **Not done:** no benchmarks were run. No APIs were called except the two public price-list endpoints above, which are read-only.

## 2. Discovery log

Count: **119 candidates considered** → **43 model records written** (41 dedicated ASR, 1 ASR+diarization, 1 audio-LLM). The other 76 are listed below, grouped by row, with the reason they were not recorded.

- The original pass counted 114 candidates and 37 records.
- The WS10 audit added 6 records [WS10 2026-12-13]. Four of them came from §2.2: xAI, Meta, Zoom Scribe and Deepgram Flux multilingual.
- Zoom Scribe was one candidate row but is three model ids, so the candidate total rose by 2.
- WS10 pass B added 3 MAI-Transcribe lineage candidates to §2.2 (MAI-Transcribe-1, MAI-Transcribe-2-Streaming, MAI-Transcribe-1.5; finding ID-011), so the total rose from 116 to 119. None was recorded.

### 2.1 Recorded (43)

| Vendor | Records (model_id) | Lifecycle |
|---|---|---|
| OpenAI | `openai/gpt-transcribe`, `openai/gpt-live-transcribe`, `openai/gpt-realtime-whisper` | GA |
| OpenAI | `openai/gpt-4o-transcribe`, `openai/gpt-4o-mini-transcribe`, `openai/gpt-4o-transcribe-diarize`, `openai/whisper-large-v2` (API `whisper-1`) | **Deprecated, shutdown 2027-02-26** (mini 2025-03-20 snapshot: 2027-01-20) |
| Microsoft | `microsoft/azure-transcribe` (default Speech models: real-time / fast / batch), `microsoft/azure-llm-speech` | GA / GA (LLM Speech: public preview 2025-11, GA in the 2026-05 Speech release) [WS10] |
| Microsoft | `microsoft/mai-transcribe-2`, `microsoft/mai-transcribe-2.5` | unknown (preview status not stated). MAI-Transcribe-2 released 2026-09 (Speech release notes); 2.5 release date unknown [WS10] |
| Google | `google/gemini-transcribe-1`, `google/gemini-transcribe-live-1`, `google/gemini-3.5-transcribe` (file + live) | GA ("Stable"). Released 2026-12-10 (Transcribe 1 and Live 1) and 2026-08 (3.5 Transcribe), per the Gemini deprecations page; no shutdown dates [WS10] |
| Google | `google/chirp_3`, `google/chirp_2` | GA (chirp_2 was GA by 2024-10-07; 2025-01-27 was a regional expansion, not its release) [WS10] |
| AWS | `amazon/transcribe` (batch / streaming / sync; Call Analytics and Medical are variants) | GA |
| AssemblyAI | `assemblyai/assemblyai-stt-3-7`, `assemblyai/assemblyai-stt-3-7-realtime` (+ `-agent` variant), `assemblyai/universal-2`, `assemblyai/universal-3-6-pro` | GA |
| AssemblyAI | `assemblyai/universal-3-5-pro` | Deprecated 2026-11-17. Pre-recorded retirement TBA (routes to `assemblyai-stt-3-7`). The same id used for streaming retires 2027-02-01 (replacement `-realtime-agent`). [WS10] |
| ElevenLabs | `elevenlabs/scribe_v3`, `elevenlabs/scribe_v3_live`, `elevenlabs/scribe_v2`, `elevenlabs/scribe_v2_realtime` | GA |
| Soniox | `soniox/stt-async-v6`, `soniox/stt-rt-v6` | GA (released 2026-11-03) |
| Cartesia | `cartesia/ink-2`, `cartesia/ink-whisper` | GA |
| Cartesia | `cartesia/ink-preview` | Preview |
| IBM | `ibm/watson-stt-lsm` (Large Speech Models; `model=<locale>`, 18 LSM locales) | GA (medium confidence after WS10: LSM doc source, speakers doc and Global Catalog prices read) [WS10] |
| Rev | `rev/reverb` (`transcriber=machine`) | GA (low confidence) |
| Deepgram | `deepgram/nova-3`, `deepgram/flux-general-en` | GA: no preview or deprecation markers on the models overview, as read by WS10 on 2026-12-13. Pricing is Not Independently Verified. [WS10] |
| Deepgram | `deepgram/flux-general-multi` (10 languages, streaming only) | unknown (listed with no markers) [WS10] |
| Voicegain | `voicegain/omega`, `voicegain/kappa` | GA (low confidence). The ids are lowercase: the docs example shows `"model": "kappa"`, and `omega` is inferred. Omega supports 6 languages (vendor) [WS10] |
| xAI | `xai/grok-voice-transcribe-2.0` | GA (STT API GA 2026-04-15; v2.0 the default since 2026-09-17) [WS10] |
| Meta | `meta/muse-voice-transcribe-1.0` | unknown: no preview label, but the Meta Model API launched as a public preview on 2026-07-09 [WS10] |
| Zoom | `zoom/zoom-scribe-en`, `zoom/zoom-scribe-en-pro`, `zoom/zoom-scribe-multilingual` | unknown (no lifecycle label at API level) [WS10] |

### 2.2 Considered and not recorded (76, grouped)

The WS10 audit moved these four candidate rows to §2.1 [WS10 2026-12-13]:

- xAI `grok-voice-transcribe-2.0` (finding ID-001)
- Meta `muse-voice-transcribe-1.0` (ID-002)
- Zoom Scribe, as three ids (ID-003)
- Deepgram Flux Multi, as `flux-general-multi` (ID-008)

The original exclusions came from HTTP 503 responses produced by a local network content filter, an HTTP 403 from x.ai, and a search that missed Meta's developer docs. They do not reflect the vendors' actual status.

| Candidate | Reason |
|---|---|
| OpenAI `gpt-realtime-2.1`, `-2.1-mini`, `gpt-realtime-2`, `gpt-realtime-1.5`, `gpt-audio-1.5`, `gpt-live-1` / `gpt-live-1.1` | Speech-to-speech or voice-agent models, not positioned as transcription models. OpenAI routes transcription to the transcribe models. `gpt-realtime` / `gpt-audio` shut down 2027-01-20. |
| OpenAI `gpt-realtime-translate` | Translation only (out of scope). |
| OpenAI `gpt-4o-audio-preview`, `gpt-4o-realtime-preview*`, `gpt-audio-mini-2025-10-06` | Retired (2025-10-10 / 2026-05-07 / 2026-07-23). |
| Azure Conversation Transcription (legacy $1.20/h meter) | Legacy product. Diarization is now in real-time STT / fast / batch. |
| Azure Custom Speech | Customisation of `azure-transcribe`, not a separate model (prices in that record). |
| Azure Embedded Speech ($1.00/h meter) | On-device. Belongs to WS02. |
| Azure Voice Live API | Voice-agent API. MAI-Transcribe can serve as its input transcriber. |
| Microsoft MAI-Transcribe-1, MAI-Transcribe-2-Streaming, MAI-Transcribe-1.5 [WS10 pass B] | Added from the Foundry retirement schedule (finding ID-011). MAI-Transcribe-1 (2026-01-23, Preview) **retired** 2026-09-15. MAI-Transcribe-2-Streaming (2026-08-06, Preview) **retired** 2026-12-04, so no MAI streaming model is current. MAI-Transcribe-1.5 is the named replacement for MAI-Transcribe-1 and still has a pricing-page row; its current status is not verified, so it was not recorded (gap). |
| Azure Speech batch "20240228 Whisper Large V2" | Recorded as a route on `openai/whisper-large-v2`, flagged **likely retired for transcription since 2026-04-15**: the docs example shows `deprecationDates.transcriptionDateTime` 2026-04-15, and no current listing was found. It is excluded from availability counts until a current Models - List Base Models response confirms it (WS10 ID-017). [WS10] |
| Phi-4-multimodal (Foundry) | Open-weight. WS01C / WS02. |
| Google `gemini-4-carbon`, `-neon`, `-hydrogen` | General audio-capable LLMs. Google points transcription to the Gemini Transcribe models. Audio pricing and ASR behaviour not documented separately, so not recorded (gap). |
| Google `gemini-4-live`, `gemini-3.8-live*`, `gemini-3.1-flash-live-preview`, `gemini-2.5-flash-native-audio-preview-12-2025` | Voice-agent Live models. |
| Google `gemini-3.5-live-translate-preview`, `gemini-4-live-translate` | Translation. |
| Google `chirp` (v1), `long`, `short`, `telephony`, `telephony_short`, `medical_*`, v1 `latest_*` | Legacy or specialised. Lifecycle not verified this pass. The current V2 model page lists only `chirp_3`, `chirp_2`, `telephony`. |
| Vertex AI routes for Gemini Transcribe / Chirp | Not checked (gap). |
| AWS Call Analytics, Transcribe Medical, HealthScribe | Variants of `amazon/transcribe` (prices noted in that record). |
| Amazon Nova Sonic / Nova speech models on Bedrock | Not checked this pass (gap). |
| AssemblyAI `universal-streaming-english` / `universal-streaming-multilingual` | Deprecated 2026-11-17 and retiring 2027-02-01. Replaced by `assemblyai-stt-3-7-realtime`. Source: models.md Legacy Identifiers table, updated 2026-11-25. Recorded in that record's `deprecation_notes`. [WS10] |
| AssemblyAI `slam-1`, `best`, `nano`, `u3-rt-pro`, `u3-pro` | `best`, `slam-1` and `nano` are deprecated. `best` and `slam-1` are replaced by `assemblyai-stt-3-7` and `nano` by `universal-2`. `u3-rt-pro` and `u3-pro` are retired and route to `universal-3-6-pro`. Source: models.md Legacy Identifiers table. [WS10] |
| AssemblyAI Sync API, Dictation API | Product modes, not separate models. |
| Deepgram Nova-2 family, Nova-3 multilingual, `nova-3-medical`, hosted Whisper (`whisper-tiny`..`large`) | All four are listed on the models overview, as read by WS10 on 2026-12-13. None became a separate record. Nova-3 multilingual (55 languages) is a mode of the `nova-3` record. Nova-2 is the previous generation and was not recorded this pass. Medical is out of scope. Hosted Whisper's revision is not stated (WS01C). Flux Multi is now recorded as `deepgram/flux-general-multi`. [WS10] |
| ElevenLabs `scribe_v1` | Deprecated. Since 2026-11-30, requests are served by `scribe_v3`. |
| ElevenLabs `scribe_v2_medical`, Scribe v3 Live Medical | Medical-only. Scribe v3 Live Medical is available only in ElevenAgents. |
| Soniox `stt-*-v5`, `stt-*-v4` | v5 deprecated, removal 2026-12-15, after which it auto-routes to v6. The v4 **models** were removed on 2026-06-30, but the `stt-rt-v4` / `stt-async-v4` **ids remain as aliases** to v5 (then v6). v3 and preview ids are removed. [WS10] |
| Rev human transcription | Human service, not ASR. |
| Rev "Whisper Large" ($0.30/h) | Hosted Whisper (English only). The revision is not stated, so it can't be attached to a Whisper record. |
| Voicegain-Whisper [WS10] | "Hosted Whisper-Large-V3 plus Voicegain fine-tunes" (Voicegain developers/pricing page; 15+ languages). It is a **fine-tuned derivative** of Whisper large-v3, not a stock-Whisper route, so it is a candidate for WS01C/WS02 and was not recorded here (WS10 NUM-F18/ID-019). |
| Rev "Reverb Foreign Language Transcription" ($0.30/h, 57 languages) | Named on the Rev pricing page (WS10 ID-013). It is not stated whether this is the same model as `transcriber=machine`, so it was not recorded separately; it is noted in the `rev/reverb` record. [WS10] |
| IBM previous-generation models, IBM Granite Speech on watsonx.ai | Not checked (gap). |
| Reson8 "Rumble-2", Alebex STT | Named on AssemblyAI's benchmark. Origin and jurisdiction unknown. Not checked. |
| Smallest.ai Pulse, Gradium STT, Gladia Solaria, Speechmatics, Mistral Voxtral | Not North American, or jurisdiction unverified. Belongs to WS01B / WS01C. |
| Symbl.ai | Site returned HTTP 500. Status unknown. |
| Picovoice (Canada) | On-device engines. WS02. |
| Aggregators / hosts (Twilio, Telnyx, Eden AI, Groq, Fireworks …) | Hosts or aggregators, not models (WS01C). |

## 3. Findings

### 3.1 Identity, lifecycle and category (selected; full detail in JSON)

| model_id | API identifier | Released | Lifecycle | Category note |
|---|---|---|---|---|
| openai/gpt-transcribe | `gpt-transcribe` | 2026-07-28 | GA, recommended | File STT; also committed-turn mode in Realtime |
| openai/gpt-live-transcribe | `gpt-live-transcribe` | 2026-07-28 | GA, recommended | Streaming STT |
| openai/gpt-realtime-whisper | `gpt-realtime-whisper` | 2026-05-07 | GA, "not recommended for new integrations" | Streaming STT |
| openai/gpt-4o-transcribe-diarize | `gpt-4o-transcribe-diarize` | 2025-10-15 (Azure version) | Deprecated. OpenAI API shutdown 2027-02-26. The Azure Foundry route retires **2027-04-15** (GA per the retirement schedule, Preview per the models page; C13) | Only OpenAI model with diarization, and batch only. Named replacements are `gpt-live-transcribe` or `gpt-transcribe`, and **neither diarizes**. On Azure, Microsoft names Azure Transcribe, Azure LLM Speech and MAI-Transcribe-2.5 (diarization enabled) as replacements. [WS10] |
| openai/whisper-large-v2 | `whisper-1` | — | Deprecated → 2027-02-26 (API route; open weights unaffected) | API reference: "powered by our open source Whisper V2 model". Openness **open-source**: code and weights are under OSI licences. The weights licence label conflicts: MIT per the openai/whisper README, Apache-2.0 per the HF card. Commercial use is allowed either way; the label conflict goes to WS09 [WS10] |
| microsoft/mai-transcribe-2.5 | `enhancedMode.model="MAI-Transcribe-2.5"` | not stated | not stated | Microsoft AI-built ASR, 65 languages |
| microsoft/azure-llm-speech | `enhancedMode.enabled=true` | public preview 2025-11; GA 2026-05; current version "Azure LLM Speech 11-2026" [WS10] | GA, auto-updating (no version pinning) [WS10] | LLM-based (audio-LLM) |
| google/gemini-transcribe-1 | `gemini-transcribe-1` | 2026-12-10 (Gemini deprecations page) [WS10] | Stable / New | Gemini-based dedicated STT |
| google/chirp_3 | `chirp_3` | GA 2025-10-13 | GA | Cloud STT V2 only |
| assemblyai/assemblyai-stt-3-7 | `speech_models:["assemblyai-stt-3-7"]` | 2026-11-17 | GA | |
| assemblyai/assemblyai-stt-3-7-realtime | `speech_model:"assemblyai-stt-3-7-realtime"` / `-agent` | 2026-11-17 | GA | |
| soniox/stt-async-v6, stt-rt-v6 | `stt-async-v6`, `stt-rt-v6` | 2026-11-03 | GA | v3→v6 in 13 months |
| elevenlabs/scribe_v3, scribe_v3_live | `scribe_v3`, `scribe_v3_live` | 2026-11-09 (ElevenLabs changelog) [WS10] | GA | |
| cartesia/ink-2 | `ink-2` | 2026-10-13 | GA | Voice-agent oriented (turn events) |
| amazon/transcribe | API operations (no model ids) | 2017 | GA | No model upgrade visible in doc history since 2024 |
| xai/grok-voice-transcribe-2.0 | `grok-voice-transcribe-2.0` (REST `/v1/stt`, WebSocket `wss://api.x.ai/v1/stt`) | 2026-09-17 | GA (v1.0 end-of-life 2026-10-02) | Dedicated STT [WS10] |
| meta/muse-voice-transcribe-1.0 | `muse-voice-transcribe-1.0` (`wss://api.meta.ai/v1/asr/realtime`, `POST /v1/asr/transcribe`) | not stated | unknown (no label; API launched as public preview 2026-07-09) | Dedicated STT [WS10] |
| zoom/zoom-scribe-en, -en-pro, -multilingual | `zoom-scribe-en`, `zoom-scribe-en-pro` (premium access), `zoom-scribe-multilingual` (10 languages) | not stated | unknown | Scribe API: Fast, Batch and Live modes. A hosted `whisper` option is also offered (revision not stated) [WS10] |
| deepgram/nova-3, flux-general-en, flux-general-multi | `nova-3` (alias `nova-3-general`), `flux-general-en`, `flux-general-multi` | not stated | GA / GA / unknown | Flux is streaming-only (`/v2/listen`) with model-integrated end-of-turn detection [WS10] |

### 3.2 Meeting-relevant capabilities

| model_id | Languages | Lang-ID / code-switching | Biasing | Word timestamps | Native diarization (batch / stream; max speakers) | Max input |
|---|---|---|---|---|---|---|
| openai/gpt-transcribe | n/s (hint list) | detects; multi-language hints | prompt + `keywords` | **no** | **no** | 25 MB/request |
| openai/gpt-live-transcribe | n/s | hints only, no detection output | prompt + keywords | no | no | session limit n/s |
| openai/gpt-4o-transcribe-diarize | n/s | n/s | none | segment | **yes / no**; 4 known-speaker refs | 25 MB; chunking >30 s |
| openai/whisper-large-v2 (`whisper-1`) | 98 | yes / n/s | prompt 224 tokens | word + segment | no | 25 MB |
| microsoft/azure-transcribe | 100+ locales | yes (one main locale per file in fast mode; continuous LID in batch) | phrase list (weight 0–2), Custom Speech | word | **yes / yes**; fast 2–35, batch <36; mono only. With diarization: batch 240 min per file, real-time 240 min per session; **no diarization cap documented for fast** [WS10] | fast 500 MB / 5 h (REST reference still says <2 h / <250 MB; C7); batch 1 GB |
| microsoft/azure-llm-speech | >100 | auto / claimed | phrase list; prompt 20,000 chars (formatting only) | word | yes / n/a | 500 MB / 5 h |
| microsoft/mai-transcribe-2.5 | 65 | auto; documented code-switching (Hinglish, Spanglish) | **10,000 words** | word | yes / n/a; max n/s | 500 MB / 5 h; 100 h/day cap (conflicting sources: the quotas page applies it to 2.5 only, the MAI-Transcribe page to MAI-Transcribe generally) [WS10] |
| microsoft/mai-transcribe-2 | 60 | same | 200 keywords | word | yes / n/a | 500 MB / 5 h; 100 h/day cap may also apply (conflicting sources, see 2.5) [WS10] |
| google/gemini-transcribe-1 | 93 | auto + code-switching | 1,000 terms | word | yes / n/a; **≤8 speakers, ≤15 min** | 8 h (15 min with diarization) |
| google/gemini-transcribe-live-1 | 88 | auto + code-switching | 1,000 terms | no | no | 10 min/session |
| google/gemini-3.5-transcribe | 85+ | auto + code-switching | 1,000 (not with diarization/timestamps) | word (degrades accuracy) | yes (file); 8, 3+ experimental | 1 h file; 30 min with diarization |
| google/chirp_3 | 85+ | `auto` / n/s | PhraseSet 1,000 phrases | word (batch/sync) | yes / **no**; locale subset; max n/s | batch ~1 h (20 min with word timestamps) |
| amazon/transcribe | n/v | yes (batch multi-language; streaming LID) | custom vocab 51,200 B; CLM | word | **yes / yes; 30** | 2 GB / 8 h |
| assemblyai/assemblyai-stt-3-7 | 32 | auto / native code-switching | 1,000 keyterms | word | yes; 10 (2–10 min) / 30 (10+ min) | 5 GB / 10 h |
| assemblyai/assemblyai-stt-3-7-realtime | 32 | auto / native code-switching | 100 keyterms + 400-char prompt | word | **yes (streaming, final at turn end)** | session-billed |
| assemblyai/universal-2 | 99 | yes / claimed | 200 keyterms | word | yes / n/a | 5 GB / 10 h |
| elevenlabs/scribe_v3 | 90+ | yes / n/s | 1,000 keyterms | word | yes; **32** | **5 GB / 15 h** |
| elevenlabs/scribe_v3_live | 90+ | yes | 100 (+10,000-term library) | word | **yes (streaming)**; max n/s | — |
| soniox/stt-async-v6 / stt-rt-v6 | 60+ | yes / "language switching within a sentence" | context (limits n/s) | word | **yes / yes**; max n/s | 5 h |
| cartesia/ink-preview | 44 | yes | 500 keyterms / 5,000 chars | word | n/s | — |
| rev/reverb | English (non-English: separate Reverb Foreign Language Transcription, 57 languages) [WS10] | n/s | custom vocabulary | word | **yes (async, on by default via `skip_diarization=false`)** / no (streaming offers only speaker-switch events); `speakers_count` hint for EN/ES/FR; max n/s [WS10] | 17 h |
| ibm/watson-stt-lsm | 8 languages / 18 locales as LSMs [WS10] | n/v | custom language models appear supported; `keywords` and grammars not supported on LSMs [WS10] | word | **yes / yes** (`speaker_labels`; WebSocket supports interim results with speaker labels); **max 6**, optimised for 2. Per-locale LSM coverage is unconfirmed: the speakers doc says both "all languages" and "a subset" [WS10] | n/v |
| elevenlabs/scribe_v2_realtime | 90+ | yes | 100 keyterms | word | **no** (realtime diarization is only on v3 Live) [WS10] | — |
| xai/grok-voice-transcribe-2.0 | 38+ | auto-detect; documented language switching | 100 keyterms | word | **yes / yes** (`diarize=true` on REST and WebSocket); max n/s | 500 MB; duration n/s [WS10] |
| meta/muse-voice-transcribe-1.0 | 25 | yes; code-switching documented | keywords list (limit n/s) | **turn-level only** | **yes / yes** (`DIARIZATION` mode); "20+ speakers" vendor claim | file 10 min / 32 MB (WAV only); realtime session 60 min [WS10] |
| zoom/zoom-scribe-en / -en-pro / -multilingual | English / English / 10 | multilingual: yes | vocabulary / vocabulary_id | word (Fast and Batch only, not Live) | **yes / yes** (Fast, Batch, Live); under 20 speakers advised | 2 h / 300 MB per file; Live 120 min [WS10] |
| deepgram/nova-3 | 104 monolingual; 55 in multilingual mode | multilingual code-switching mode | keyterms (limits not read) | word | **yes / yes** (`diarize_model`; boolean `diarize` deprecated); max n/s | n/v [WS10] |
| deepgram/flux-general-en / -multi | English / 10 | `language_hint` (multi) | `keyterm` (limits n/v) | word | streaming only: **unknown, conflicting sources**. The diarization page lists Flux; the `/v2/listen` API reference and the Python SDK have no diarize parameter [WS10 pass B] | streaming only [WS10] |

n/s = not stated on official page · n/v = not verified this pass · n/a = mode not offered

### 3.3 List prices (USD/hour, US region, pay-as-you-go)

| model_id | Batch $/h | Streaming $/h | Diarization surcharge | Free tier | Conversion basis |
|---|---:|---:|---|---|---|
| soniox/stt-async-v6 / stt-rt-v6 | **0.10** | **0.12** | bundled | n/s | vendor per-hour estimate of token pricing (~30,000 audio tokens/h) |
| xai/grok-voice-transcribe-2.0 | **0.10** | **0.20** | none (diarize included) | n/s | vendor per-hour list price; redaction +$0.05/h [WS10] |
| meta/muse-voice-transcribe-1.0 | 0.18 | 0.18 | none (same price streaming and file) | n/s | $3.00 per 1,000 min; ZDR priced at parity [WS10] |
| microsoft/azure-transcribe | **0.18** (batch) / 0.36 (fast) | 1.00 (**~1.30 with diarization**) | batch included. Real-time add-on is **$0.30/h per feature** (meter "S1 Speech to Text Enhanced Feature Audio", eastus; feature mapping inferred from meter name) [WS10] | F0 5 h/month real-time | Retail Prices API per-hour meters |
| google/chirp_3 (and chirp_2) | 0.18 (dynamic batch) / 0.96 (standard) | 0.96 | none listed | none for V2 | $0.003 and $0.016 per min × 60; volume tiers to $0.004/min |
| google/gemini-transcribe-1 | **0.19** | — | none | free tier: trains on data and **cannot serve EEA/CH/UK users** [WS10] | vendor blended estimate $0.0032/min × 60 (assumes 25 audio tokens/s; ~$0.22/h at the documented 32 tokens/s; C5) [WS10] |
| elevenlabs/scribe_v3 / v2 | 0.20 | 0.22 (v3 Live / v2 RT) | n/s | plan hours; the Free plan is **non-commercial only**, and embedding ElevenLabs in a product falls under separate OEM Terms [WS10] | vendor per-hour |
| rev/reverb | 0.20 (EN), 0.30 (other languages) | n/s | n/s | 5 h credit | vendor per-hour |
| assemblyai/assemblyai-stt-3-7 | 0.21 (+0.02 diarization = 0.23) | — | +$0.02/h | $50 credit | vendor per-hour |
| assemblyai/assemblyai-stt-3-7-realtime | — | 0.30 (+0.12 diarization = 0.42); agent 0.45 | +$0.12/h | $50 credit | per session-hour (connection time) |
| assemblyai/universal-2 | 0.15 | — | +$0.02 / +$0.065 | $50 credit | |
| openai/gpt-transcribe | 0.27 (0.297 on US/EU residency endpoints) [WS10] | — | n/a | none | $0.0045/min × 60; +10% residency uplift (released after 2026-03-05) [WS10] |
| openai/gpt-4o-mini-transcribe | 0.18 | — | n/a | none | vendor estimate $0.003/min |
| openai/gpt-4o-transcribe, -diarize, whisper-1 | 0.36 | — | none | whisper-1 free tier 3 RPM | $0.006/min × 60 |
| openai/gpt-live-transcribe, gpt-realtime-whisper | — | 1.02 (1.122 on US/EU residency endpoints) [WS10] | n/a | none | $0.017/min × 60; +10% residency uplift (both released after 2026-03-05) [WS10] |
| google/gemini-3.5-transcribe | 0.30 | 0.54 | none | free tier (not for EEA/CH/UK users) [WS10] | ($0.003+$0.002)/min, ($0.005+$0.004)/min; vendor estimates (25 tokens/s assumption, output includes thinking tokens; C5) [WS10] |
| google/gemini-transcribe-live-1 | — | 0.38 | n/a | free tier (not for EEA/CH/UK users) [WS10] | $0.0064/min × 60; vendor estimate (25 tokens/s assumption; C5) [WS10] |
| amazon/transcribe | 0.36 (sync 0.42) | 0.60 | none | 60 min/month for 12 months | $0.0001/s and $0.0001667/s × 3,600 (Price List API, 2026-11-21) |
| microsoft/azure-llm-speech | 0.36 | — | none listed | — | shares fast-transcription SKU |
| cartesia/ink-* | — | ~0.40 (Scale) to ~0.70 (Pro) | n/a | 20K credits/month, **non-commercial** ("Commercial use needs a paid plan, from $5 a month") [WS10] | 3 credits/s × 3,600 × overage $/credit. The plan table names only Ink-2. For ink-preview and ink-whisper, the FAQ's family-level "Ink speech-to-text: 3 credits per second" rate is **assumed** (per-model rate Not Independently Verified) [WS10] |
| microsoft/mai-transcribe-2 | 0.54 (**may be a promotional rate ending 2026-12-31**) | — | none listed | — | The only Retail meter ("MAI-Transcribe-2 AzSp Audio", effective 2026-10-01). The pricing page attaches its "Limited-time promotional offer till 12/31/2026" footnote to the MAI Transcribe-2 row itself. The post-promotion price is unknown; re-check after 2027-01-01 [WS10] |
| voicegain/omega / kappa | 0.72 | 0.72 | n/s | $50 credit | $0.0002/s × 3,600 |
| ibm/watson-stt-lsm | **~1.27** first tier, falling to ~0.64 | same | none listed | Lite 500 min/month | IBM Global Catalog pricing API, plan Plus, us-east, effective 2026-12-01: USD 2.12 per 100 min at quantity_tier 1, USD 1.06 per 100 min at quantity_tier 10000. The tier boundaries and LSM applicability are inferred, because the catalog does not separate model generations [WS10] |
| deepgram/*, microsoft/mai-transcribe-2.5 | n/v | n/v | n/v | — | — |
| zoom/zoom-scribe-* | n/v | n/v | n/v | n/v | billed in Zoom Build Platform credits; credit rate n/v [WS10] |

### 3.4 Data handling, residency and BYOK

| Vendor | Training on customer audio | Retention default | Zero-retention / enterprise | Residency | BYOK feasibility |
|---|---|---|---|---|---|
| OpenAI | No (API) | `/v1/audio/transcriptions`: no abuse-monitoring log. `/v1/realtime`: 30 days | ZDR eligible (both). ZDR and Modified Abuse Monitoring need prior OpenAI approval and extra requirements; they are not self-serve [WS10] | US and EU processing (others storage-only). Residency needs an eligible (sales-enabled) organisation and is fixed per project at creation [WS10]. +10% uplift for models released on/after 2026-03-05: by that date rule it applies to gpt-transcribe ($0.297/h), gpt-live-transcribe and gpt-realtime-whisper ($1.122/h), but not to whisper-1 or the gpt-4o-* transcribe models [WS10] | **Yes** (plain API key; ephemeral client secrets for WebRTC). Services Agreement: no sharing credentials between users (§3.1), no buying/selling/transferring API keys (§3.3(g)), no resale of account access (§3.1). A user supplying their *own* key for their own use is not expressly addressed. |
| Microsoft Azure Speech | Not stated on Speech privacy page | Real-time and fast: "no data trace". Batch: customer storage / TTL 6 h–31 d | Containers (connected / disconnected) | Per-region resources; fast transcription stays in region or data zone. MAI-Transcribe in 9 regions incl. EU and India | Yes (resource key + region, or Entra ID). Higher setup friction for end users |
| Google Gemini API | Free tier: **used to improve products** (human review possible). Paid: not used per pricing table | Paid Services: prompts and responses are logged for a limited, unstated period, only for abuse detection (Additional Terms, effective 2026-03-23) | n/v | n/s | Yes (AI Studio API key). **The free tier must not serve EEA, Swiss or UK users** (paid tier only). Users must be 18+, and API Clients must not be aimed at or likely used by under-18s. Professional or business use only. This is a summary of the terms, not legal advice (WS09). [WS10] |
| Google Cloud STT | **No logging or training by default.** "By default, Cloud Speech-to-Text does not log customer audio data or transcripts". An opt-in data-logging programme gives discounted pricing. The page sits under the V1 docs path, so **V2 (Chirp 3) applicability is not stated** [WS10] | Data used only as needed to provide the service. Opted-in logged data is not deleted with the project [WS10] | CMEK n/v | `us`, `eu`, regional endpoints | Unknown: IAM / service accounts. API-key support for V2 n/v |
| AWS Transcribe | **Opt-out model.** By default AWS may use and store Transcribe content to improve the service. The opt-out is an AWS Organizations AI-services opt-out policy. Medical and HealthScribe are excluded. Source: Service Terms §50.3, updated 2026-12-04. [WS10] | Customer S3; job records 90 days; plus AI Content kept for improvement unless the customer opts out [WS10] | HIPAA BAA, FIPS endpoints | 25 regions. In-region residency holds **only with the opt-out set**, because AWS may store improvement content in another region [WS10] | Feasible but high friction (SigV4 IAM / STS credentials). Under BYOK, each user's own AWS account or organisation must set the opt-out; the app cannot set it per request [WS10] |
| AssemblyAI | **Opt-out model.** Free users cannot opt out. BAA or EU servers: never used | Uploads deleted 24–48 h; transcripts 30 days; TTL down to 1 h | Streaming: nothing stored once opted out. No ZDR for pre-recorded | US; EU servers | Yes (API key; temporary streaming tokens) |
| ElevenLabs | **Opt-out model.** For self-serve accounts, content may be used to improve and train models (Terms §4(d), 2026-10-09; Privacy Policy 2026-12-04). The opt-out is an account-level "Data use" setting (§4(i)) and applies only going forward. Enterprise contracts may differ [WS10] | History kept by default | Zero Retention Mode (select enterprise) covers `/v1/speech-to-text/*` | EU residency environment. Contracting entity Eleven Labs Inc., New York; the EEA controller is ElevenLabs Poland sp. z o.o. [WS10] | Yes (`xi-api-key`). Under BYOK the opt-out sits in each user's own account and the app cannot set it per request [WS10] |
| Soniox | **Never used** | Real-time not stored; async auto-deleted after 30 days | SOC 2 Type 2, ISO 27001, HIPAA | **US, EU, Japan, India**, set per project. Region access is requested in the Console and stays pending until Soniox approves it. System data may be processed outside the region [WS10] | Yes (API key). Under BYOK a user's key works only in regions their own organisation is approved for [WS10] |
| Deepgram | **Opt-out model.** Requests are in the Model Improvement Partnership Program by default. To opt out, send `mip_opt_out=true` on each request [WS10] | Opted-out requests are kept only while being processed; otherwise n/v [WS10] | n/v | n/v | Yes (API key). Under BYOK the app **can** set `mip_opt_out=true` on every request. Opting out has some price effect: the API reference says "Refer to our Docs for pricing impacts before setting this to true". The amount is n/v [WS10 pass B]. Docs were read on 2026-12-13 by the WS10 verifier and fixer; they returned HTTP 503 on later re-checks, and pass B used the official API specs on GitHub instead [WS10] |
| Meta (Muse Voice Transcribe) | **Not used in Standard mode.** Contributor mode, which trades training use for a discount, is not offered for this model [WS10] | n/v | ZDR offered at price parity (eligibility n/v) | n/s | Yes (API key) [WS10] |
| xAI / Zoom | n/v | n/v | n/v | xAI clusters us-east-1 and eu-west-1 (residency terms n/v); Zoom n/v | xAI: API key; the docs say proxy WebSocket traffic through a backend. Zoom: Build Platform bearer token (BYOK feasibility unknown) [WS10] |
| Rev / IBM / Cartesia / Voicegain | n/v | n/v | n/v | n/v | API-key or token auth (likely feasible) |

### 3.5 Vendor-published performance evidence (all Tier C unless noted)

- **OpenAI.** No numeric WER in the prose.
  - The 2025-03-20 launch page embeds Vega-Lite chart data with per-language FLEURS WER: a 33-language chart against Whisper large-v2/v3, and a 15-language chart against gemini-2.0-flash, scribe-v1 and a pooled "nova-2 & nova-3" (older competitor versions).
  - English WER: gpt-4o-transcribe 2.46%, gpt-4o-mini-transcribe 2.86%, whisper-large-v2 3.96%. Unweighted 15-language means, computed by WS10: 4.43% and 5.48% (B-059..B-063; 2025-03-20 snapshots, Tier C). [WS10]
  - The 2025-12-15 mini snapshot claims ~90% fewer hallucinations than Whisper v2 and ~70% fewer than earlier gpt-4o-transcribe models, on an undisclosed internal noisy-audio eval (B-001, B-002).
- **AssemblyAI.** It is the only vendor in this segment that publishes meeting-style multi-speaker figures.
  - **Realtime:** STT-3.7-Realtime cpWER 24.25% / DER 11.67% on five meeting and call sets whose names are not disclosed (466 recordings, 83 h; B-008, B-009).
  - **Batch, internal sets:** STT-3.7 cpWER 24.0% / DER 10.4%, against **Universal-3.5 Pro** on "AssemblyAI internal evaluation sets" that are not described (B-003, B-004).
    - The gain comes from a new diarizer. Since 2026-11-03 it has served **all** AssemblyAI pre-recorded models, so the gain is not specific to STT-3.7.
  - **Batch, public corpora** (AMI, CallHome, DiPCo, NOTSOFAR, VoxConverse, MSDWild; B-024..B-031):
    - STT-3.7: cpWER 24.2%, DER 12.1%. That DER is a **statistical tie** with Universal-3.5 Pro (12.2%) (C10).
    - Competitors, run by AssemblyAI: ElevenLabs Scribe v2 26.4 / 14.6; AWS Transcribe 32.0 / 16.9; Deepgram Nova-3 34.8 / 17.4.
  - **Realtime diarization table** (CALLHOME, AMI, DiPCo, NOTSOFAR; runs 2026-08-20 to 2026-10-15): Meta Muse Voice Transcribe ranks first (DER 14.51%). Universal-3.6 Pro 16.68%, Azure 20.43%, AWS 27.48%, Deepgram Nova-3 34.01% (B-034..B-038). The STT-3.7 models were not run in this table.
  - **Benchmarks page (31 realtime systems).**
    - The voice-agent tables (entity error, noise, background speech, partials, end-of-turn) give AssemblyAI per-call keyterms of up to 50 words **taken from the reference transcript**. The Realtime variant also gets agent context and a topic prompt. Competitors run at defaults.
    - At defaults, the Agent model scores WER 4.53% / NEER 13.16%; with those keyterms it scores 4.15% / 11.14% (B-010, B-017, B-020, B-033; C12). The like-for-like comparison with Soniox Realtime v6 is therefore 4.53 vs 6.02 (WER) and 13.16 vs 15.21 (NEER).
    - The English, FLEURS, code-switching and diarization tables are default against default. They are still vendor-run (Tier C). [WS10]
  - On that page the long-form English winner is Meta "Muse Voice Transcribe" (7.37%), not AssemblyAI (8.31%).
  - The 86 ms end-of-speech-to-final latency (B-011) comes from **AssemblyAI's own** 12,460-call benchmark. It is not a Cekura result. [WS10]
- **ElevenLabs.** Relative claims only: Scribe v3 has 27% fewer word errors than v2 on FLEURS; v3 Live has 44% lower "semantic WER" than v2 Realtime (B-021, B-022). The API pricing page instead says "43% fewer errors" and names no metric (C15). [WS10]
- **Microsoft, Google, AWS, Soniox, Cartesia, IBM, Rev.** No numeric WER/latency figures found on the pages read. Voicegain gives undefined "89% accuracy" figures, which were not recorded as benchmarks.
- **Third-party evidence (added by the WS10 audit; Tier B).** Independent leaderboards are WS03's scope, but the audit recorded two primary third-party sources for WS01A models.
  - **Pipecat/Daily STT benchmark.** Primary README, snapshot 2026-11, measured 23–26 Nov 2026 from AWS us-west-2. Rows B-019 and B-042..B-058; open code and data.
    - The metric is **pooled semantic WER judged by an LLM** (Claude Sonnet 5.5). It is not standard WER. Inputs are 1,000 English single-turn voice-agent samples, so this is **not a meeting benchmark**.
    - Pooled values: Gemini Transcribe Live 1 0.35%; Zoom en-pro 0.43%; Zoom en 0.48%; xAI 0.58%; AssemblyAI STT-3.7-Realtime-Agent 0.60% (TTFS median 289 ms); Universal-3.6 Pro 0.62%; Universal-3.5 Pro 0.66%; Zoom multilingual 0.71%; Cartesia Ink-2 0.72%; Soniox stt-rt-v6 0.73%; Meta 0.74%; Azure 1.03%; Deepgram nova-3-general 1.23% (re-measured 2026-12-10); Gemini 3.5 Transcribe 1.28%; ElevenLabs Scribe v2 Realtime 1.31%; AWS 1.32%; OpenAI gpt-realtime-whisper 1.51%; gpt-4o-transcribe 2.05%.
    - The README says differences under about 0.25 pp are inside the 95% CI. The top group cannot be ranked against each other.
    - The earlier B-019 value (0.52%, Tier D) was AssemblyAI's copy of a pre-publication row (C14).
  - **Cekura Converse-STT** (B-032): STT-3.7-Realtime-Agent time to final text P50 47 ms (Universal-3.6 Pro 91 ms).
    - Tier B is an upper bound. The data is partly licensed (Ocular real calls, not open), and the publisher sells voice-agent testing. [WS10]

### 3.6 Answers to the assignment's key questions (decision-relevant)

1. **On the direct OpenAI API, the whole 2023–2025 STT line shuts down on 2027-02-26.** [WS10]
   - That covers `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe` and `gpt-4o-transcribe-diarize`. The 2025-03-20 mini snapshot shuts down earlier, on 2027-01-20.
   - OpenAI names `gpt-live-transcribe` ($1.02/h) or `gpt-transcribe` ($0.27/h) as the replacement for diarize. Both return **no speaker labels and no word timestamps**, so there is no diarization-capable OpenAI replacement.
   - **Azure Foundry retires later**, per the retirement schedule updated 2026-11-24:
     - `gpt-4o-transcribe-diarize` 2025-10-15: **2027-04-15**. Microsoft names Azure Transcribe, Azure LLM Speech and MAI-Transcribe-2.5 (diarization enabled) as replacements.
     - `gpt-4o-mini-transcribe` 2025-12-15: 2027-06-15.
     - `gpt-4o-transcribe` and `whisper`: 2027-02-26.
     - `gpt-realtime-whisper`: 2027-11-09.
     - `gpt-transcribe` and `gpt-live-transcribe`: 2028-02-01.
   - The schedule calls these versions GA, but the Foundry models page labels them Preview (C13).
   - So OpenAI models can provide speaker attribution after February 2027 only through Azure, and only until April 2027. The app's model catalogue needs per-route lifecycle metadata and a migration plan now.
2. **Native streaming diarization** (live speaker labels) is officially documented for the routes below. WS10 re-derived the list and its ordering from the models JSON (pass A, revised in pass B). They are ordered by list streaming price with diarization (US, pay-as-you-go). [WS10]
   1. Soniox `stt-rt-v6`: **$0.12/h**, diarization bundled.
   2. Meta `muse-voice-transcribe-1.0`: **$0.18/h**, same price as file transcription.
      - Lifecycle unknown: no label, and the API launched as a public preview.
      - Turn-level timestamps only.
   3. xAI `grok-voice-transcribe-2.0`: **$0.20/h**, diarize included.
      - Streaming `diarize=true` is confirmed by xAI's official GitHub SDK and cookbook, checked in pass B (S-WS01A-116..118). Interim results carry no speaker labels; labels arrive with finals.
      - The price comes from two 2026-12-13 reads of docs.grok.com, which returned HTTP 503 to later re-checks. Re-confirm it before relying on it.
   4. ElevenLabs `scribe_v3_live`: **$0.22/h** (diarization surcharge not stated). Scribe v2 Realtime does **not** diarize.
   5. AssemblyAI `assemblyai-stt-3-7-realtime`: **$0.42/h** ($0.30 + $0.12 diarization). The Agent variant costs $0.45/h before diarization.
   6. AWS Transcribe streaming: **$0.60/h** (no surcharge listed).
   7. IBM Watson STT LSM: **about $1.27/h** at the first Plus tier, falling to about $0.64/h at volume. [WS10 pass B]
      - `speaker_labels` works over WebSocket with interim results, max 6 speakers.
      - Caveats: LSM applicability of the catalog price is inferred, and per-locale LSM speaker-label coverage is unconfirmed.
   8. Azure real-time ConversationTranscriber: **about $1.30/h** ($1.00 plus the $0.30/h per-feature add-on). Adding continuous LID brings it to about $1.60/h.

   **Price not verified:**
   - Deepgram `nova-3` streaming. `diarize_model` streaming values (latest = v1) are confirmed by the official API spec (S-WS01A-120), but deepgram.com/pricing is blocked locally. [WS10 pass B]
   - Zoom Scribe Live (`zoom-scribe-en`, `-en-pro`, `-multilingual`), which is billed in Build credits.

   **Not counted:**
   - **Deepgram Flux** (`flux-general-en`, `flux-general-multi`): **conflicting sources**, flag now `unknown`. [WS10 pass B]
     - For: the diarization page lists "Streaming: Flux STT" (read on 2026-12-13 by the verifier and an earlier fixer run).
     - Against: the official `/v2/listen` API reference (AsyncAPI, synced hourly from developers.deepgram.com) and the official Python SDK expose no `diarize` / `diarize_model` parameter, and Flux words carry no speaker field.
   - AssemblyAI Universal-3.6 Pro Realtime: streaming DER is published, but its flag is `unknown` pending a feature-doc check.
   - Voicegain: diarization details were not verified.
   - Rev streaming: offers only speaker-switch events.

   It is **not** available on Google Chirp 3, Google Chirp 2 (no diarization at all) [WS10], Gemini Transcribe Live 1, Gemini 3.5 Transcribe Live, ElevenLabs Scribe v2 Realtime or any OpenAI live model.

   For files, Soniox `stt-async-v6` and xAI batch ($0.10/h each, diarization included) are the cheapest diarizing routes. Gemini Transcribe 1 ($0.19/h) is low-cost, but it diarizes only up to 15 min and 8 speakers per request.
3. **Long meetings plus diarization** varies widely:
   - ElevenLabs Scribe v3: 15 h / 32 speakers.
   - AssemblyAI: 10 h / 30 speakers.
   - AWS: 8 h / 30 speakers.
   - Azure: batch 240 min per file with diarization; real-time 240 min per session. Fast transcription allows <5 h / <500 MB per file and documents no separate diarization cap (the REST reference still says <2 h / <250 MB). [WS10]
   - Gemini Transcribe 1: 15 min / 8 speakers.
   - Chirp 3: about 1 h per batch file.
   - Zoom Scribe: 2 h per file (Fast and Batch), 120-min Live sessions; fewer than 20 speakers advised. [WS10]
   - Meta Muse Voice Transcribe: 10 min / 32 MB per file request; 60-min realtime sessions. [WS10]
   - xAI: 500 MB per file; maximum duration and speaker count not stated. [WS10]

   Chunking and speaker re-linking will be needed on several routes.
4. **Most new releases are about two months old or less** (as of 2026-12-13). [WS10]
   - In the window: AssemblyAI STT-3.7 (2026-11-17), Soniox v6 (2026-11-03), Gemini Transcribe 1 / Live 1 (2026-12-10), ElevenLabs Scribe v3 / v3 Live (2026-11-09) and Cartesia Ink Preview (2026-11-17).
   - At the boundary: Cartesia Ink 2 (2026-10-13), about two months old.
   - Slightly older: xAI Grok Voice Transcribe 2.0 (2026-09-17) and MAI-Transcribe-2 (2026-09).
   - MAI-Transcribe-2.5 was dropped from this list: no release date is published (Unknown).

   Independent leaderboards will lag them, so rankings need a "provisional" tier.
5. **Privacy posture splits** (WS10 corrected this list). It summarises vendor terms and is not legal advice (WS09).
   - **No training by default:**
     - Soniox never trains on data and offers US/EU/JP/IN residency.
     - OpenAI's file endpoint keeps no logs and is ZDR-eligible (ZDR needs OpenAI approval).
     - Azure real-time and fast transcription leave no data trace.
     - Google Cloud STT does not log or train on audio by default (an opt-in logging programme gives a discount). The data-logging page does not say whether it covers V2, where Chirp 3 lives. [WS10]
     - Meta does not train on Muse Voice Transcribe content in Standard mode, and ZDR is priced at parity.
   - **Opt-out model** (customer content may be used to improve the service unless the customer opts out):
     - **AWS Transcribe.** Service Terms §50.3 allow improvement use and out-of-region storage unless an AWS Organizations opt-out policy is set.
     - **ElevenLabs.** Terms §4(d) and §4(i): an account-level "Data use" opt-out that applies only going forward.
     - **Deepgram.** Requests are in the Model Improvement Program unless `mip_opt_out=true` is sent per request.
     - **AssemblyAI.** Free users cannot opt out.
   - **Free tiers that train on data:** AssemblyAI and Gemini. Gemini's free tier also **cannot serve EEA, Swiss or UK users**, and the Gemini API requires users aged 18+.
   - **Free plans that are non-commercial only:** ElevenLabs (Terms of Use; OEM Terms for embedding) and Cartesia (commercial use needs a paid plan from $5/month). A shipped app cannot rely on either free plan. [WS10]
   - **Not verified:** xAI, Zoom, Rev, IBM, Cartesia and Voicegain terms.

   **BYOK** is straightforward for the API-key vendors: OpenAI, Gemini API, AssemblyAI, ElevenLabs, Soniox, Deepgram, Rev, Cartesia, Voicegain, xAI and Meta. It is high-friction for AWS (IAM/SigV4), Google Cloud STT (IAM) and, to a lesser degree, Azure (key + region).
   - **Who controls the training opt-out under BYOK:**
     - Deepgram's opt-out is per request, so the app can set it.
     - The AWS and ElevenLabs opt-outs sit in each user's own account, and the app cannot set them.
     - OpenAI ZDR, Soniox region access and Gemini paid-tier status likewise depend on each user's own organisation.
   - **OpenAI key terms.** The OpenAI terms forbid sharing credentials (§3.1) and transferring API keys to or with a third party (§3.3(g)).
     - A user entering their own key for their own use is **not expressly addressed**.
     - §3.3(g) could be read to cover server-side custody of a user's key, so on-device key storage with direct client-to-OpenAI calls is the safer pattern.
     - This is not legal advice; WS09 to confirm. [WS10]

## 4. Contradictions and root-cause notes

| # | Conflict | Hypothesis | Evidence | Verdict |
|---|---|---|---|---|
| C1 | AssemblyAI STT-3.7-Realtime long-form English WER is 8.56% on models.md but 8.31% on the benchmarks page; short-form 3.22% vs 3.23% | Different eval runs or dates, or rounding; benchmarks page data "as of 2026-11-20" | Both pages vendor-run; models.md undated | **Partly explained.** Both retained (B-005/B-013, B-006/B-012) |
| C2 | AssemblyAI benchmarks page: DER position table says "no published result" but overview lists 16.7% | The overview shows each vendor's best model run in Table 19 | Table 19 (realtime diarization; runs 2026-08-20 to 2026-10-15) lists Universal-3.6 Pro Realtime at DER 16.68%. The STT-3.7 models were not run in that table | **Explained** [WS10]. The 16.7% belongs to Universal-3.6 Pro Realtime. Recorded as B-035 together with the other Table 19 rows (B-034..B-038) |
| C3 | Azure LLM Speech feature table says "Custom prompting ❌" while the same doc documents `prompt` (≤20,000 chars) | "Custom prompting" means general prompting; formatting prompts are supported | Doc: prompts supported "for output formatting only" | **Explained** |
| C4 | Azure pricing page lists "MAI Transcribe-1.5"; docs list MAI-Transcribe-2 and 2.5; Retail API has only a MAI-Transcribe-2 meter | The original hypothesis (naming lag or typo) is withdrawn. The pricing page carries a row for an older model in the lineage, and the 2.5 meter is not yet published [WS10] | Three official Microsoft sources. **WS10:** the Foundry retirement schedule shows that MAI-Transcribe-1 (2026-01-23, Preview; public preview March 2026 per the Speech release notes) retired on 2026-09-15 with **MAI-Transcribe-1.5** as its named replacement. MAI-Transcribe-2-Streaming (2026-08-06, Preview) retired on 2026-12-04. MAI-Transcribe-2 shipped in the September 2026 Speech release | **Partly explained** [WS10]. MAI-Transcribe-1.5 is a real model, not a typo, and its current status is not verified. MAI-Transcribe-2.5 price and release date are still unknown. The $0.54/h MAI-Transcribe-2 meter may be a promotional rate (§3.3) |
| C5 | Gemini docs give 32 audio tokens/s, which at $1.25/1M implies $0.0024/min, yet Google lists $0.0019/min for gemini-transcribe-1 | Google's per-minute figures are estimates that assume a lower token rate [WS10] | The model-page footnote says the estimates are "based on 25 audio tokens per second for input and 175 text tokens per minute for output". The Live 1 and 3.5 Transcribe pages carry the same footnote. The audio docs still give 32 tokens/s for Gemini audio generally [WS10] | **Explained** (an estimation assumption, not a different documented tokenisation) [WS10]. Billing is on actual tokens. At 32 tokens/s, Transcribe 1 costs about $0.0037/min (~$0.22/h) against Google's $0.19/h, and real cost varies with speech density. Output pricing for 3.5 Transcribe includes thinking tokens. All Gemini $/h figures in §3.3 are vendor estimates |
| C6 | ElevenLabs free hours: pricing table ~5 h batch / 4.5 h realtime; FAQ says 4.5 h / 2.5 h | Tier-label mapping by the fetch tool, or stale FAQ | Same page | **Unexplained.** Both noted |
| C7 | Azure batch page says fast transcription suits files "<2 hours and <300 MB"; quotas page says <5 h / <500 MB. The fast-transcription REST reference (Transcriptions - Transcribe, 2025-10-15) also still says <2 h / <250 MB [WS10] | Stale tip on batch page and stale REST reference | Quotas page updated 2026-12-11. The 240-min diarization cap on that page applies to batch (per file) and real-time (per session). None of the three sources gives a fast-transcription diarization cap [WS10] | **Explained.** Quotas page used |
| C8 | AWS pricing page shows example rates only; prior knowledge suggested tiered standard pricing | AWS simplified to flat rates | Price List API shows a single flat tier | **Explained.** Price list used |
| C9 | `whisper-1` model page does not name the underlying model; API reference says "Whisper V2" | Page brevity | API reference | **Explained.** Mapped to `openai/whisper-large-v2` |
| C10 [WS10] | AssemblyAI STT-3.7 batch DER is 10.4% on models.md (B-004) but 12.1% on the benchmarks page (B-025). cpWER is 24.0% vs 24.2% | Different datasets | models.md: "AssemblyAI internal evaluation sets", not described, against Universal-3.5 Pro. Benchmarks page: public AMI, CallHome, DiPCo, NOTSOFAR, VoxConverse and MSDWild, where 12.1% is a statistical tie with Universal-3.5 Pro (12.2%). Changelog 2026-11-03: the new diarizer serves all pre-recorded models | **Explained** (dataset). The diarization gain is not specific to STT-3.7. Use the public-corpora rows (B-024..B-031) for comparisons |
| C11 [WS10] | STT-3.7-Realtime code-switching (5 language pairs) is 6.67% on the benchmarks page (Table 18; B-015) but "7.35% (from 7.85%)" on models.md | A different run, or a mislabel on models.md: 7.35% equals the Agent's FLEURS value on the benchmarks page (B-016) | Both are vendor pages. The 5-pair set is synthetic (two read sentences joined per file) | **Unexplained.** Both values kept. For conversational code-switching use the Miami 10-hour set (B-039..B-041): Soniox stt-rt-v6 22.04%, STT-3.7-Realtime 24.50% (statistical tie), ElevenLabs Scribe v3 Live 25.72% |
| C12 [WS10] | STT-3.7-Realtime-Agent WER is 4.53% (models.md, B-010) but 4.15% (benchmarks page, B-017) on the same 12,460-clip English caller corpus. NEER is 13.16% (B-033) vs 11.14% (Agent with keyterms, given in the B-020 notes; the B-020 row value 11.33% is the non-Agent Realtime variant) [WS10 final re-review] | Different settings | Benchmarks page §2: AssemblyAI passes per-call keyterms (up to 50 words taken **from the reference transcript**), and competitors run at defaults. The Fig. 4 ablation gives word boost OFF 4.53% / 13.16% and ON 4.15% / 11.14% | **Explained** (keyterm leakage from the reference). The like-for-like comparison with Soniox Realtime v6 is 4.53 vs 6.02 (WER) and 13.16 vs 15.21 (NEER) |
| C13 [WS10] | Azure Foundry lifecycle labels conflict. The retirement schedule (updated 2026-11-24) lists `gpt-4o-transcribe` 2025-03-20, `gpt-4o-mini-transcribe` 2025-03-20 / 2025-12-15 and `gpt-4o-transcribe-diarize` 2025-10-15 as **GA**; the Foundry models page labels them **Preview**. The schedule dates `gpt-live-transcribe` 2026-07-28, the models page 2026-07-29 | One page lags the other | Two official Microsoft pages | **Unexplained.** Both preserved in each record's `deprecation_notes`. Retirement dates come from the schedule |
| C14 [WS10] | Pipecat pooled WER for the same services differs between AssemblyAI's copy (read 2026-11-20: Agent 0.52%, Soniox 0.71%, Meta 0.73%, xAI 0.79%) and the primary README (Agent 0.60%, Soniox 0.73%, Meta 0.74%, xAI 0.58%) | The table was re-baselined | Per the WS10 verifier: the AssemblyAI row was "supplied ahead of publication" and the older table mixed judges and locations. The README snapshot 2026-11 re-measured every row on 23–26 Nov 2026 from AWS us-west-2 with one judge (Claude Sonnet 5.5) | **Explained.** The primary README is used (B-019, B-042..B-058; Tier B). Differences under ~0.25 pp are inside the 95% CI, so the top group cannot be ranked |
| C15 [WS10] | ElevenLabs Scribe v3 Live vs v2 Realtime: docs say "44% lower semantic WER" (FLEURS, 73 languages); the API pricing page says "43% fewer errors" and names no metric | Rounding, or a different metric | Two ElevenLabs pages | **Unexplained** vendor inconsistency. Both kept in B-022 (relative claim, Tier C) |

## 5. Evidence gaps and open questions

1. **Deepgram prices are still a gap.** The other Deepgram items were narrowed by the WS10 audit.
   - The HTTP 503 responses came from a local network content filter, not a Deepgram outage.
   - On 2026-12-13 the WS10 verifier and an earlier fixer run read the developer docs (S-WS01A-092..095). These pages establish identity, languages, diarization (batch and streaming, `diarize_model`), the Model Improvement Program opt-out and `flux-general-multi`.
   - The same docs returned HTTP 503 again to the re-reviewer, fixer pass A and fixer pass B.
   - Pass B read the official API specs on GitHub instead (`deepgram/deepgram-api-specs`, synced hourly from developers.deepgram.com; S-WS01A-119/120), which confirm the Nova `diarize_model` values and `mip_opt_out`. They also produced a new conflict: the Flux `/v2/listen` reference has no diarization parameter, so Flux diarization is now `unknown` (§3.6 #2). [WS10 pass B]
   - Still open:
     - Prices, because deepgram.com/pricing is blocked locally.
     - Flux streaming diarization (conflicting sources).
     - How much opting out changes the price. The API reference says to check "pricing impacts" before setting `mip_opt_out=true`, so there is some price effect. [WS10 pass B]
     - The EU endpoint.
     - Max speakers.
     - Default retention for requests that do not opt out.
     - Lifecycle of the Nova-2 family and hosted Whisper. [WS10]
2. **xAI, Meta and Zoom are now recorded** (WS10). The original exclusion rested on filter-blocked pages and a missed Meta docs page. Remaining gaps:
   - **xAI:** data-use, retention and residency terms; max duration and max speakers. The model id and diarize on REST and streaming are now also confirmed by xAI's official GitHub SDK and cookbook (pass B). Prices and 38+ languages rest only on two 2026-12-13 reads of docs.grok.com (the verifier and the earlier fixer run). The release date (2026-09-17) and GA status rest on **one** read: the earlier fixer run's read of the release notes (S-WS01A-081). The verifier read only the STT and models pages and reported "GA unverified, release date not found". docs.grok.com returned HTTP 503 to every later re-check, so re-confirm all four. [WS10; precision corrected by the final re-review]
   - **Meta:** lifecycle (GA vs preview) and release date; regions; ZDR eligibility.
   - **Zoom:** price (Build credit rate), retention, training use, BYOK model and lifecycle. [WS10]
3. **Azure OpenAI / Foundry prices** for the transcribe models were not verified. Also unknown: the MAI-Transcribe-2.5 release date, the GA or preview status of MAI-Transcribe-2 and 2.5, the MAI-Transcribe-2.5 price, the MAI-Transcribe-2 price after the promotion ends on 2026-12-31, and the current status of MAI-Transcribe-1.5. MAI-Transcribe-2 shipped in 2026-09 (Speech release notes). [WS10]
   - The real-time diarization add-on rate is now known: $0.30/h per feature from the Retail Prices API, with the meter-to-feature mapping inferred from the meter name. [WS10]
4. **Google Cloud STT:** whether the data-logging policy (no logging by default) covers V2 is not stated [WS10]. API-key support for V2, quotas, streaming limits and Chirp 3 max speakers are not verified. Release notes have no 2026 entries. Vertex AI routes were not checked.
5. **AWS:** the language count, the new synchronous API (seen only as a price meter) and Bedrock speech models were not checked. The AI-services content opt-out policy is now verified: Service Terms §50.3, opt-out model. [WS10]
6. **Training and retention policies not verified:** Cartesia, Rev, IBM, Voicegain, xAI and Zoom.
   - ElevenLabs and Deepgram are now verified as opt-out models (WS10).
   - ElevenLabs contracts as Eleven Labs Inc., New York, US, with ElevenLabs Poland sp. z o.o. as the EEA controller (WS10).
   - Soniox HQ jurisdiction is still not verified; it was kept per the seed list. [WS10]
7. **IBM** (narrowed by WS10): the LSM ids (`model=<locale>`, 18 locales), diarization (max 6 speakers, WebSocket included) and Plus list prices (~$1.27/h first tier, from the Global Catalog API) are now recorded. [WS10]
   - Still open: which LSM locales support speaker labels; whether the catalog price applies to LSMs; training-use and retention terms; max file size and duration.
   - The rendered LSM doc page returned HTTP 500, so the docs source on GitHub was used instead.
8. **Little independent accuracy evidence** (WS03's scope). Nearly all figures are vendor-run, often relative-only or chart-only. OpenAI's FLEURS numbers are 2025-03-20 chart data against older competitor versions (B-059..B-063). [WS10]
   - The WS10 audit added two third-party Tier B sources, Pipecat (B-019, B-042..B-058) and Cekura (B-032).
   - Both measure English voice-agent turns, not multi-speaker meetings. No independent meeting or diarization benchmark covers these cloud models. [WS10]
9. **Max speaker counts** are not stated for MAI-Transcribe, Soniox, OpenAI diarize, ElevenLabs realtime, Chirp 3, Deepgram, xAI or Zoom.
   - Zoom advises fewer than 20 speakers.
   - Meta claims "20+ speakers" (a vendor claim with no documented maximum). [WS10]

## 6. Self-verification checklist (spec §11, §18; plan §7)

| Criterion | Result | Why |
|---|---|---|
| VT-01: cloud model qualifies only if identity and availability verified | **PARTIAL** (revised by WS10) | All 43 identities come from official sources.<br>• Deepgram ×3 now rest on the developer docs read on 2026-12-13 and on the official API specs on GitHub (pass B).<br>• Voicegain ×2 rest on a pricing/developers page only.<br>• xAI's docs were read twice on 2026-12-13 but returned HTTP 503 to later re-checks. Its existence is independently confirmed by the Pipecat README and by xAI's official GitHub SDK and cookbook (pass B).<br>• 8 records are `confidence: low` (chirp_2, Cartesia ×3, Rev, Voicegain ×2, Deepgram flux-general-multi).<br>• The original exclusion of xAI, Meta and Zoom was **wrong** (WS10 ID-001/002/003). All three are now recorded. [WS10] |
| VT-04: native diarization only if officially documented | **PASS** (revised by WS10) | `yes` only where docs state it.<br>• Changed after the audit: `deepgram/nova-3`, Rev and IBM are `yes`; `elevenlabs/scribe_v2_realtime` and `google/chirp_2` are `no`.<br>• Deepgram Flux ×2 were set to `yes` by the audit and then to `unknown` in pass B, because the diarization page and the `/v2/listen` API reference conflict.<br>• Cartesia ×3 and universal-3-6-pro remain `unknown`.<br>• Gemini Transcribe 1 is `yes` because diarization is a documented model feature, not prompt-based (noted). [WS10] |
| VT-05: every number traceable with conditions | **PASS** (revised by WS10) | All 63 benchmark rows carry dataset, conditions, evaluator, date, tier and source (Tier C 44, Tier B 19).<br>• Relative-only claims are labelled.<br>• Keyterm and internal-set conditions are now explicit (C10, C12).<br>• Price arithmetic is in `price_notes`. [WS10] |
| VT-06: no "commercially redistributable" claim without licence check | **PASS** | No redistribution claims. The Whisper large-v2 weights licence is recorded as MIT (README) vs Apache-2.0 (Hugging Face card). Both are permissive OSI licences, and the label conflict is handed to WS09. Openness was corrected to `open-source` (WS10 ID-016/COM-013). [WS10] |
| VT-07: one record per underlying model | **PASS** | Whisper hosting (OpenAI, Azure OpenAI, Azure Speech) is merged as routes. Snapshots and variants are merged (OpenAI mini snapshots, AssemblyAI realtime/agent, Gemini 3.5 file/live, AWS variants). Cartesia Ink Whisper is kept separate because its base checkpoint is unstated. |
| VT-08: lifecycle checked on official changelog or deprecation page | **PARTIAL** (revised by WS10) | Done for OpenAI, AssemblyAI (Legacy Identifiers table), Soniox, ElevenLabs, Google, Azure Foundry (retirement schedule), IBM and xAI (release notes).<br>• Deepgram: the models overview shows no markers, but no deprecation page was read.<br>• Meta and Zoom: no lifecycle label found, so `unknown`.<br>• Not done for Rev, Cartesia or Voicegain. [WS10] |
| §18: evidence tiers assigned | **PASS** | All official sources are Tier C. The Pipecat primary README (with its commit history) and Cekura are Tier B; Pipecat could arguably be A, and B is an upper bound for Cekura. The former second-hand Pipecat value (Tier D) was replaced. Bing is Tier D (discovery only). [WS10] |
| §18: maths correct | **PASS** | Conversions recomputed in this report (e.g. 0.0001667 × 3,600 = 0.60; 0.0045 × 60 = 0.27). The C5 token-rate discrepancy is documented. |
| §18: no claims of running, testing or installing | **PASS** | Only public price-list endpoints were queried. No ASR calls. |
| §18: unresolved blockers documented | **PASS** | Section 5, plus tooling limits in section 1. |
| Target "aim 20+ candidates" | **PASS** | 119 considered, 43 recorded. 38 are non-deprecated, and 30 of those are medium/high confidence. [WS10] |

## Audit corrections (WS10, 2026-12-13)

This section is referred to as §7 elsewhere in this report. It has the highest precedence for synthesis. Corrections are tagged `[WS10]` (or `[WS10 pass B]`) in the text above, and `[WS10 2026-12-13]` (or `[WS10 pass B 2026-12-13]`) in the data files.

- **Inputs:** `data/audit/WS01A-findings.json` (56 findings: 2 critical, 17 important, 37 minor).
- **Disposition log:** `workstreams/WS10-audit/WS01A.md`.
- **Data edits (before pass B):** an earlier, interrupted fixer run made them. They comprise 6 new records, benchmark rows B-024..B-063 and sources S-078..S-115; B-011 and B-019 were rewritten in place.
- **Report edits:** fixer pass A handled the critical and important findings plus eight minor findings that overlap them (§7.1). Fixer pass B handled the other 29 minor findings (§7.2) and amended three pass A points on new evidence (§7.3).
- **Pass B data edits:** sources S-WS01A-116..121 (xAI and Deepgram official GitHub repositories and API specs). Fields amended: Flux ×2 `native_diarization` set to unknown with conflict notes; `flux-general-en.keyword_prompting`; the Deepgram ×3 `training_use` price-impact sentence; notes on xAI and nova-3; IBM `diarization_notes`; the S-WS01A-110 note.
- **Current counts:** 43 records, 63 benchmark rows, 121 sources. 119 candidates were considered.

### 7.1 Applied in the report and the data (pass A)

| Finding(s) | Correction | Where |
|---|---|---|
| ID-001 (critical) | xAI `grok-voice-transcribe-2.0` is a recorded GA model, not an unverifiable lead. Batch $0.10/h and streaming $0.20/h, native diarization in both. **Caveat:** the prices and diarization come from two 2026-12-13 reads of docs.grok.com (verifier and earlier fixer). GA status and the release date come from one, the earlier fixer's read of the release notes (S-WS01A-081) [final re-review]. The re-reviewer and pass A got HTTP 503 (local filter). The model's existence and live API are confirmed by the Pipecat primary README (Tier B). | §2.1, §2.2, §3.1–§3.4, §3.6 #2, §5 #2, §6; record notes |
| ID-002 (critical) | Meta `muse-voice-transcribe-1.0` is a recorded model. Lifecycle unknown; $0.18/h for streaming and file; native diarization including realtime; turn-level timestamps only; 10-min / 32 MB file cap. Re-checked live by pass A on `dev.meta.ai`. | §2.1, §2.2, §3.1–§3.4, §3.6 #2/#3/#5, §5 #2 |
| ID-003 | Zoom Scribe is three recorded models (`zoom-scribe-en`, `-en-pro`, `-multilingual`). Diarization in Fast, Batch and Live; price Not Independently Verified (Build credits). | §2.1, §2.2, §3.1–§3.4, §3.6 #2/#3 |
| ID-004, COM-002, NUM-F09 | The streaming-diarization list is re-derived (§3.6 #2). Pass B revised it: IBM was added and Deepgram Flux removed (§7.3). Azure real-time with diarization is about $1.30/h ($0.30/h per enhanced add-on feature; meter mapping inferred). | §3.3, §3.6 #2, §5 #3 |
| ID-005 | `elevenlabs/scribe_v2_realtime` has **no** native diarization. Realtime diarization exists only on Scribe v3 Live. | §3.2, §3.6 #2 |
| ID-006 (+ minor NUM-F17) | AssemblyAI legacy ids: `universal-3-5-pro` was deprecated on 2026-11-17, and its streaming use retires on 2027-02-01. `universal-streaming-*` retire on 2027-02-01. `best`, `slam-1` and `nano` are deprecated, and `u3-*` are retired. | §2.1, §2.2 |
| ID-007, COM-008 | The 2027-02-26 OpenAI cutoff applies to the direct API. The Azure Foundry diarize route runs to 2027-04-15, with Microsoft-named replacements. OpenAI's named replacements for diarize do not diarize. | §3.1, §3.6 #1, C13 |
| ID-008, COM-010 | Deepgram: `nova-3` diarizes in batch and streaming, and `flux-general-multi` is recorded. Flux diarization was set to `yes` here but is **`unknown` after pass B**, because the sources conflict (§7.3). Requests join the Model Improvement Program by default, with a per-request `mip_opt_out=true`. Prices are still Not Independently Verified. The docs were read on 2026-12-13 but returned 503 to later re-checks. | §2.1, §2.2, §3.2, §3.4, §5 #1, §6 |
| COM-001 | AWS is an opt-out model under Service Terms §50.3 (improvement use and out-of-region storage unless an Organizations opt-out is set). | §3.4, §3.6 #5, §5 #5 |
| COM-003 | The Gemini free tier must not serve EEA, Swiss or UK users. Users must be 18+. Paid-tier abuse logging lasts a limited period that is not stated. | §3.3, §3.4, §3.6 #5 |
| COM-009 | ElevenLabs is an opt-out model (Terms §4(d)/(i)). The contracting entity is Eleven Labs Inc., New York. | §3.4, §3.6 #5, §5 #6 |
| COM-004 | OpenAI BYOK: the case is "not expressly addressed". §3.3(g) could cover server-side custody of a user's key. Not legal advice (WS09). | §3.6 #5 |
| NUM-F01 | The 86 ms final-transcript latency is AssemblyAI's own benchmark, not Cekura's. Cekura's figure is 47 ms P50 (Tier B, B-032). | §3.5 |
| NUM-F02 | Pipecat values come from the primary README: snapshot 2026-11, pooled semantic WER with an LLM judge, Tier B, CI about 0.25 pp. They are not meeting audio. | §3.5, C14, §5 #8 |
| NUM-F03 (+ minor NUM-F04) | AssemblyAI's voice-agent tables use keyterms taken from the reference transcript. Use the default-settings values (WER 4.53%, NEER 13.16%) for comparisons. The other tables are default against default. | §3.5, C12 |
| NUM-F05 | The STT-3.7 batch DER of 10.4% is on undescribed internal sets. On public corpora it is 12.1%, a tie with Universal-3.5 Pro. The diarizer is shared by all AssemblyAI pre-recorded models. | §3.5, C10 |
| NUM-F10 | Gemini Transcribe 1 is "low-cost", not "cheapest". The cheapest diarizing file routes are Soniox stt-async-v6 and xAI batch, both $0.10/h. | §3.6 #2 |
| Minor NUM-F06, NUM-F07, NUM-F12, NUM-F15 | C2 explained (16.7% = Universal-3.6 Pro Realtime). C11 code-switching conflict and the Miami set. OpenAI FLEURS chart data (B-059..B-063). C15 (ElevenLabs 44% vs 43%). | §3.5, §4, §5 #8 |

### 7.2 Applied in the report and the data (pass B: the remaining 29 minor findings)

The data corrections for these findings were already present from the earlier run. Pass B checked them and made the report wording match.

| Finding(s) | Correction | Where |
|---|---|---|
| COM-007, NUM-F14 | Azure: batch 240 min per file with diarization; real-time 240 min per session; fast transcription <5 h / <500 MB with **no documented diarization cap**. The REST reference still says <2 h / <250 MB. | §3.2, §3.6 #3, C7 |
| COM-017, NUM-F16 | C5 is **Explained**: Google's per-minute Gemini figures assume 25 audio tokens/s and 175 output tokens/min. At the documented 32 tokens/s, Transcribe 1 costs ~$0.22/h, against the ~$0.19/h estimate. All Gemini $/h figures are vendor estimates. | §3.3, C5 |
| ID-011, NUM-F19 | MAI-Transcribe-1.5 is a real model (the replacement for retired MAI-Transcribe-1). MAI-Transcribe-2-Streaming retired on 2026-12-04. MAI-Transcribe-2 was released 2026-09, and its $0.54/h may be a promotional rate ending 2026-12-31. The 100 h/day cap has conflicting sources. Three lineage candidates were added to §2.2, so 119 candidates were considered. | §2, §2.1, §2.2, §3.2, §3.3, C4, §5 #3, §6 |
| ID-009, ID-010, ID-012, NUM-F13 | chirp_2 was GA by 2024-10-07 and has no diarization or language detection. Azure LLM Speech has been GA since 2026-05. Gemini Transcribe 1 / Live 1 were released 2026-12-10 and 3.5 Transcribe in 2026-08. Scribe v3 / v3 Live were released 2026-11-09. The "recent releases" list was reworded, and MAI-Transcribe-2.5 (no date) was dropped from it. | §2.1, §3.1, §3.6 #2, §3.6 #4 |
| COM-005, COM-006 | OpenAI ZDR and data residency need OpenAI approval or an eligible organisation; they are not self-serve. The +10% residency uplift applies to gpt-transcribe ($0.297/h), gpt-live-transcribe and gpt-realtime-whisper ($1.122/h), and not to whisper-1 or the gpt-4o-* models. | §3.3, §3.4 |
| COM-011, COM-012 | The ElevenLabs and Cartesia free plans are **non-commercial only**. Cartesia's per-model credit rate for ink-preview and ink-whisper is not stated, so the family-level FAQ rate is assumed. | §3.3, §3.6 #5 |
| COM-013, ID-016, ID-017 | `openai/whisper-large-v2` is `open-source`; its weights licence label is MIT (README) vs Apache-2.0 (HF card), handed to WS09. The Azure Speech batch Whisper route is likely retired for transcription since 2026-04-15. | §2.2, §3.1, §6 VT-06 |
| COM-014, ID-014 | IBM LSM: `model=<locale>` (18 locales); diarization yes, max 6 speakers, including WebSocket; Plus list price ~$1.27/h at the first tier, falling to ~$0.64/h (inferred tier semantics). | §2.1, §3.2, §3.3, §3.6 #2, §5 #7 |
| ID-013 | Rev async diarization is on by default. Non-English audio uses "Reverb Foreign Language Transcription" (57 languages, $0.30/h). | §2.2, §3.2 |
| COM-015, ID-018 | Soniox region access must be requested and approved, and residency is set per project. The v4 ids still alias to v5 (then v6). | §2.2, §3.4 |
| COM-016 | Google Cloud STT does not log or train on audio by default; V2 applicability is not stated. | §3.4, §3.6 #5, §5 #4 |
| NUM-F18, ID-019 | Voicegain ids are lowercase (`omega` inferred); Omega supports 6 languages. Voicegain-Whisper is a **fine-tuned** Whisper large-v3 derivative (WS01C/WS02), not a stock route. | §2.1, §2.2 |
| ID-020 | The HTTP 503 responses were a local content filter. Alternative official URLs (GitHub repos, API specs) should be tried before declaring an item unverifiable. | §1 |
| NUM-F08, NUM-F11, ID-015 | Data only: benchmark subset and normaliser fields (B-008/009 normaliser stays undisclosed); OpenAI and Azure "lowest price" strengths reworded; gpt-4o-transcribe-diarize streaming `none`. The report was already consistent. | data only |

### 7.3 Pass B amendments to pass A corrections (new evidence, 2026-12-13)

- **Deepgram Flux diarization was changed from `yes` to `unknown` (conflicting sources).**
  - For: the diarization page lists "Streaming: Flux STT" (verifier read).
  - Against: the official `/v2/listen` API reference (S-WS01A-119, synced hourly from developers.deepgram.com) and the Python SDK V2 client (S-WS01A-121) have no `diarize` / `diarize_model` parameter and no speaker field.
  - Flux was therefore removed from the §3.6 #2 streaming-diarization list. `deepgram/nova-3` streaming diarization is confirmed by the spec.
- **IBM LSM was added to the §3.6 #2 list** at ~$1.27/h, between AWS ($0.60/h) and Azure (~$1.30/h). The speakers doc documents WebSocket speaker labels with interim results, so pass A's reason for excluding it ("streaming applicability not confirmed") no longer holds.
- **xAI corroboration.** docs.grok.com still returns HTTP 503. xAI's official GitHub SDK and cookbook (S-WS01A-116..118) confirm the model id, `diarize` on REST and on `wss://api.x.ai/v1/stt`, keyterms and redaction. Prices and languages still rest on two earlier docs reads. Release date and GA status rest on one, the earlier fixer run's read of the release notes (S-WS01A-081) [final re-review].
- **Deepgram opt-out pricing.** The API reference says to check "pricing impacts" before setting `mip_opt_out=true` (S-WS01A-120). The amount is still Not Independently Verified.
- **Re-derived streaming-diarization order** (US list price with diarization):
  1. Soniox $0.12
  2. Meta $0.18
  3. xAI $0.20 (re-confirm the price)
  4. ElevenLabs v3 Live $0.22
  5. AssemblyAI STT-3.7-Realtime $0.42
  6. AWS $0.60
  7. IBM LSM ~$1.27
  8. Azure ~$1.30

  Price not verified: Deepgram Nova-3, Zoom Scribe Live.

### 7.4 Open items after pass B

- **ID-001 (critical, xAI):** prices ($0.10/h batch, $0.20/h streaming), 38+ languages, release date and GA status need a re-read of docs.grok.com once the local filter allows it.
- **ID-008 / ID-004 (Deepgram):** re-read developers.deepgram.com/docs/diarization to settle Flux diarization. Deepgram prices and the price effect of opting out remain Not Independently Verified.
- **Out-of-finding note (identity lens):** absolute ElevenLabs FLEURS WER figures (v3 12.38% vs v2 16.94%) were reported by the verifier, but pass B did not find them on the STT capabilities page. They were not recorded; the B-021/022 "relative only" wording stands.
- **Merge-step hygiene:** some `model_identifier` fields carry lifecycle annotations (Azure Foundry diarize route; Azure Speech Whisper route). These should be moved to `deprecation_notes` at merge.
