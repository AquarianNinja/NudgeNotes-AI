# Part A — Cloud API and BYOK feasibility, pricing and total cost (deliverables 12 and 13)

### Key findings

1. **109 cloud models have a scored price** (88 with a batch price, 68 with a streaming price, 47 with both). Each price is the vendor-published list price per audio hour (Tier C): the cheapest generally available pay-as-you-go tier that is not deferred by 24 h or more, with a documented diarization surcharge added. 38 of the 109 differ from the catalogue route field; the scored value is the authoritative one ([A4.8](#a48-scored-prices-against-catalogue-route-fields-generated)).
2. **The cheapest rows carry the heaviest conditions.** The low end of the batch table is an open-weight model on a compute-metered host (Whisper large-v3-turbo), a token-derived estimate on a route that new projects cannot buy (Gemini 2.5 Flash-Lite), a mainland-China-only region (Paraformer v2), or a model with no word timestamps (StepAudio 2.5). Read every price next to [A4.3](#a43-what-the-cheap-end-of-the-table-rests-on).
3. **Streaming is usually dearer than batch, but not always, and the billed quantity differs.** Examples from the scored tables: Amazon Transcribe 0.36 batch against 0.60 streaming, Azure 0.18 against 1.30 (mandatory real-time diarization feature), Google Cloud STT equal in both modes. AssemblyAI and Soniox bill streaming on connection time, so idle minutes cost money ([A4.4](#a44-streaming-versus-batch-prices), [A4.5](#a45-billing-granularity-and-what-is-billed)).
4. **At list price, cost is linear in hours.** At the organisation profile (2,000 audio hours a month) the batch table runs from $54.40 a month (the Cloudflare `@cf/openai/whisper` alias, undisclosed checkpoint) and $61.60 (Whisper large-v3-turbo) to $3,600 (Tencent 16k engines) and the streaming table from $100 (Trelis) to $4,000 (Tencent). The tables leave out plan fees, residency uplifts, idle-time billing and per-channel billing ([A5](#a5-total-cost-analysis-deliverable-13-part-2)).
5. **BYOK is technically possible for 124 of 156 cloud models, but "yes" is not "cleared".** One is a no (guava/daytona-stt has no self-serve STT key) and 31 are unknown. Speechmatics, Mistral, Gladia and others require that a user's key stays under that user's control, which rules out relaying it through a publisher server. Zoom, AmiVoice, Reson8, Cohere and fal terms bar sharing credentials or need consent, and the wiring decision that would settle the split (W25) is not applied ([A3](#a3-byok-feasibility)).
6. **Under BYOK the retention and training controls belong to the user's account, not to the app.** 37 of 156 models do not pass the "no training by default" check, including accounts where free users cannot opt out (AssemblyAI), self-serve defaults that allow training (Gladia, ElevenLabs, AWS Transcribe) and Mistral's Voxtral 3 Public Preview (no zero-retention, no opt-out). The Gemini API free tier is used to improve Google products ([A2.7](#a27-retention-zero-retention-options-and-training-use), [A3.4](#a34-byok-moves-privacy-controls-into-the-users-account)).
7. **Dated shutdowns hit several priced rows.** OpenAI whisper-1 and the gpt-4o transcribe family end 2027-02-26; Mistral Transcribe 2 retires 2027-04-30; Alibaba qwen3-asr goes offline 2027-03-01 (purchases stop 2026-12-30); Soniox v5 is removed 2026-12-15; Gemini 3.6 Flash retires on Google Cloud 2027-01-28 and its Standard price doubles 2027-01-01. These rows are priced for completeness and are never recommended for new integration ([A6](#a6-lifecycle-and-price-change-risks-dated)).
8. **Seven table decisions are still open** (W19 to W22, W25 to W27), and the price rows for Gemini 2.5 Flash-Lite, Gemini 3.6 and Universal-Streaming English keep conditions that those decisions would change. The "Word timestamps" column of the generated price matrix reads "yes/see note" for 107 of 109 rows and must not be used as evidence ([Limitations](#limitations-and-open-questions)).

### Scope and evidence base

- **Evidence base.** Official vendor pricing pages, documentation, terms and status pages read between 2026-12-12 and 2026-12-14 (Tier C), as recorded in `data/model-catalog.json` (271 routes), `data/scoring/tables/price-cloud-batch.d/` and `price-cloud-stream.d/` (88 and 68 rows, each with a note that shows the arithmetic) and `data/scoring/tables/integration-cloud.d/` (156 models, 12 checklist items). An adversarial review re-opened 88 price rows live on 2026-12-14 and found no arithmetic error ([review-prices.md](data/scoring/tables/review-prices.md)).
- **What was not done.** This programme made no measurement, no test call, no invoice check and no legal review. It did not test any key, endpoint or platform key store. Clause readings are summaries of vendor terms, not legal advice, and every cloud row is also a counsel item (see Part B of this document).
- **Wiring decisions.** Price rules follow `data/scoring/wiring-decisions.md` (W17 to W24 for prices, W25 to W27 for the checklist). Which of them were applied to the rows and which are still open is listed in [A4.1](#a41-the-effective-price-definition) and in `data/scoring/tables/decisions-applied.md`.
- **Artificial Analysis (AA).** No AA row sets a price, a limit or a checklist answer in this part. One AA figure appears in [A7](#a7-price-and-limit-conflicts) as a conflict note, with attribution and as internal-use data.

### A1. How the generated tables fit together

| Deliverable | Generated file (included below) | Built from | Rows | How to use it |
|---|---|---|---|---|
| 12 Cloud API and BYOK feasibility | `matrix-byok.md` | official-source checklist `integration-cloud` | 156 cloud models | Yes / no / unknown per model for retention, training, residency, BYOK, attestations, status page, version pinning, lifecycle, long audio, rate limits. Unknown is "not established", never "no". |
| 12 Cloud API and BYOK feasibility | `matrix-routes.md` | catalogue `routes` | 271 routes (model × provider) | One row per host, so hosts of the same model are compared separately and counted once as a model. Prices here are catalogue route fields and can be stale (W24). |
| 13 Pricing | `matrix-prices.md` | price tables against catalogue route fields | 109 priced models | Scored (authoritative) price next to the catalogue field, with the rows that differ marked. |
| 13 Total cost | `tco-batch.md`, `tco-stream.md` | price tables | 88 batch and 68 streaming rows | Cost at three illustrative usage profiles, list price only. |

Reading rules used throughout this part:

- The scored price, not the route field, is the number to quote. The route matrix shows the field as recorded so a reader can see where it is stale.
- Models are counted once however many hosts sell them; hosts are compared in [A4.9](#a49-the-same-model-on-several-hosts).
- Retired models are not ranked. Deprecated models appear in the tables with their dates and are never recommended for new integration.
- Prices are in USD per audio hour unless a row says "session hour"; non-USD prices were converted at the ECB reference rate of 2026-12-11.

### A2. Cloud API feasibility matrix (deliverable 12)

#### A2.1 What the checklist asks and how often the answer is yes

The checklist has 12 items per cloud model (`workstreams/_SCORING-BRIEF.md` §5). A `yes` needs an official source (terms, documentation, changelog, status page); `unknown` is the honest default and is not a `no`. Tallies of the status column over the 156 models:

| Item | What `yes` means | yes | no | unknown |
|---|---|---:|---:|---:|
| `ga_status` | the vendor labels the model generally available | 120 | 19 | 17 |
| `lifecycle_stable` | no announced retirement or deprecation | 118 | 31 | 7 |
| `sdk_and_docs` | official SDK and documentation | 135 | 19 | 2 |
| `version_pinning` | a dated snapshot or version can be pinned | 49 | 63 | 44 |
| `zero_retention_option` | a no-retention mode exists (it may need vendor approval) | 84 | 34 | 38 |
| `no_training_default` | customer audio is not used for training by default | 82 | 37 | 37 |
| `data_residency` | a region or residency choice is documented | 81 | 31 | 44 |
| `byok_feasible` | self-serve key issuance and no term barring third-party client use (W25) | 124 | 1 | 31 |
| `sla_or_status_page` | an SLA or a public status page | 116 | 11 | 29 |
| `compliance_attestations` | SOC 2, ISO 27001, HIPAA BAA or GDPR DPA documented | 113 | 3 | 40 |
| `long_audio_support` | 2 h or more per request, or documented chunking | 88 | 18 | 50 |
| `rate_limits_documented` | numeric limits published | 124 | 13 | 19 |

These are tallies of checklist statuses by item, counted from `data/scoring/tables/integration-cloud.d/*.csv`; they are not scores. The generated matrix below shows 10 of the 12 items (`ga_status` and `sdk_and_docs` feed the integration score but are not shown). Where the checklist and the catalogue route field disagree, the checklist note says which route it assessed (W27: a model's checklist and its price come from the same route).

Three patterns matter for a meeting product:

- **Version pinning is the weakest item** (49 yes, 63 no). Most vendors change a model behind a stable name; Azure LLM Speech rolls model versions out automatically, and OpenAI's gpt-transcribe lists a single default snapshot with no dated snapshot. A regression cannot be pinned away on those routes.
- **The 31 BYOK unknowns have two causes.** Open-weight models offered only as self-deployed or third-party host endpoints (SageMaker, Azure ML, Hugging Face endpoints, Replicate) need each user's own cloud account and instance, and the host's key-sharing terms were not reviewed. First-party vendors whose terms limit sharing credentials (Zoom, AmiVoice, Reson8, Cohere, Volcengine) are `unknown` because W25 is not applied (A3.2).
- **Numeric rate limits are published for 124 models**, but concurrency for several first-party speech vendors is per plan or per account and not published (A2.4).

#### A2.2 BYOK and privacy feasibility matrix (generated)

<!-- include: generated/matrix-byok.md -->

#### A2.3 Route matrix: endpoints, modes, limits, residency, retention (generated)

The route matrix lists one row per model and host (271 routes), with the exact API model identifier, the transport (REST, WebSocket, SDK), whether the route streams natively, catalogue prices, maximum duration, residency, retention, training use, BYOK and the date the route was last verified. Free text is shortened in the table; the full values are in `data/matrices/` and `data/model-catalog.json`. Two cautions: the price columns are catalogue fields (compare [A4.8](#a48-scored-prices-against-catalogue-route-fields-generated)), and a `?` means the catalogue holds no value, which is unknown rather than "none".

<!-- include: generated/matrix-routes.md -->

#### A2.4 Limits that decide meeting use

Limits as recorded in the catalogue route fields (`max_file_size`, `max_duration`, `rate_limits`) from vendor documentation read 2026-12-12 to 2026-12-14. Blank means the vendor page read did not state a value, which is unknown rather than unlimited. Contradictions between a vendor's own pages are kept and listed in [A7](#a7-price-and-limit-conflicts).

| Route | File / batch limits | Streaming session limits | Concurrency and rate limits |
|---|---|---|---|
| OpenAI (`gpt-transcribe`, `gpt-live-transcribe`, `gpt-realtime-whisper`) | 25 MB per request; no duration limit stated; larger files must be compressed or split | Realtime session duration not documented | gpt-transcribe: Build 5,000 RPM / 2M TPM, Launch 10,000 RPM / 10M TPM, Grow 30,000 RPM / 150M TPM; gpt-realtime-whisper: minutes of audio per minute Build 350, Launch 1,000, Grow 1,300 |
| Google Cloud Speech-to-Text V2 | `Recognize` about 1 min and 10 MB inline; `BatchRecognize` up to 8 h per file from Cloud Storage | `StreamingRecognize` 5 min per stream | Per region: 201 sync and 106 batch requests per 60 s (50 each in europe-west4); 211 concurrent `StreamingRecognize` sessions (as recorded) |
| Gemini API (`gemini-transcribe-1`, `gemini-3.5-transcribe`) | Inline under 20 MB; Files API 2 GB per file kept 48 h; 8 h per file for gemini-transcribe-1 but 15 min with diarization; 1 h for gemini-3.5-transcribe | Live: 10 min per session (gemini-transcribe-live-1, gemini-3.5-transcribe live) | Per project and usage tier; numeric values not read |
| Amazon Transcribe | 2 GB; 8 h | Streaming over HTTP/2 and WebSocket | 25 concurrent streams per region (adjustable), 250 concurrent batch jobs, 25 `StartStreamTranscription` calls per second; job records kept 90 days |
| Azure AI Speech | Fast transcription 500 MB and under 5 h (REST reference says under 2 h); batch 1 GB; batch diarization 240 min per file | Real-time diarization 240 min per session | 100 concurrent real-time requests per resource (adjustable); fast and batch share 600 requests per minute |
| AssemblyAI | 5 GB by URL or 2.2 GB upload; 10 h; the Sync API behind `universal-3-6-pro` is capped at 20 min and has no diarization | 3 h per streaming session | New streams per minute: free 5, paid 100 or 200 (two AssemblyAI pages disagree), auto-scaling; no cap on open sessions |
| ElevenLabs Scribe | 5 GB; 15 h | Not stated on the pages read | Concurrency per plan not stated on the pricing page |
| Speechmatics | 1 GB in the POST body (larger by URL); batch duration limit not stated | Real-time session up to 48 h | Real-time: 50 concurrent sessions (Pro), 2 (Free), Enterprise custom; batch 10 new jobs per second |
| Soniox | Async 5 h | v6: 5 h per session; v5: 300 min per stream | Organisation concurrency exposed through the API; values not stated |
| Gladia | 1,000 MB; 135 min per request (4 h 15 min on Enterprise) | Live session 3 h | Docs: Free 3 async / 1 live, paid 25 async / 30 live; pricing page: 25 / 50 (Self-serve), 50 / 200 (Pro). The two pages conflict |
| Mistral (Voxtral 2 and 3) | File and duration limits differ between pages (kept as conflicting) | Not stated on the pages read | Per-organisation audio-seconds per minute and per month; values are per account and not published |
| Alibaba Model Studio | File routes 2 GB and 12 h; sync `qwen3-asr-flash` 5 min and 10 MB | Realtime stream unlimited in the guide; manual mode about 60 s cumulative audio per session | 20 RPS for realtime in Singapore and Beijing; other models not stated |
| Zoom Scribe | Sync limit stated as 100 MB on one page and 300 MB on another | Live session capped at 120 min | Not read |

What this means for a meeting product:

- **Long recordings need chunking on several routes.** OpenAI's 25 MB request cap, the 20-minute Sync API at AssemblyAI, the 15-minute diarization cap on Gemini Transcribe 1 and Gladia's 135-minute request cap all force a split. A split loses speaker continuity unless the product re-aligns speakers across chunks (a diarization question, Part 06).
- **Live sessions cap at minutes on some routes.** Google Cloud STT streaming (5 min) and the Gemini live models (10 min) require session rotation for a two-hour meeting; AssemblyAI (3 h), Gladia (3 h) and Soniox v6 (5 h) cover most meetings in one session; Speechmatics allows 48 h.
- **Concurrency is the hidden limit for a managed tier.** Amazon's 25 concurrent streams per region is a hard planning number. Several vendors publish no concurrency figure, so the limit must be requested before a managed (non-BYOK) launch. Under BYOK each user's own account limit applies, which shifts the problem to onboarding: Speechmatics Free allows 2 concurrent real-time sessions, Gladia Free allows 1 live session on its docs page and 5 on its pricing page, and AssemblyAI free accounts get 5 new streams per minute.

#### A2.5 Authentication and client-side tokens

A native client that streams audio must not ship a long-lived vendor key to an untrusted environment. The table lists what each vendor documents; the checklist and route fields are the evidence (Tier C). "Not documented" means the page read did not mention a mechanism, not that none exists.

| Route | Long-lived credential | Short-lived or client-side option documented | Note |
|---|---|---|---|
| OpenAI | API key (Bearer) | Ephemeral client secrets for Realtime sessions (`expires_at`) | ZDR and abuse-monitoring changes belong to the organisation that owns the key |
| AssemblyAI | API key in the `Authorization` header | Temporary tokens for browser and mobile streaming (`token` query parameter, optional `max_session_duration_seconds`) | Free accounts cannot opt out of model training |
| ElevenLabs | `xi-api-key` | Single-use tokens (`realtime_scribe`, `batch_scribe`, 15 min) per the checklist note; the route field says the client-side mechanism was not verified | Free plan is non-commercial |
| Speechmatics | Per-account API key (Bearer) | Temporary JWT keys for client-side real-time (browser `jwt` query parameter) | Terms: key must not be disclosed to any person or party |
| Soniox | Per-project API key | Temporary API keys (`usage_type` `transcribe_websocket`) for direct client streaming | A user's key works only in regions their own organisation has been approved for |
| Cartesia | `sk_car_...` API key | Short-lived access tokens for client-side WebSocket and HTTP calls | Commercial use needs a paid plan |
| Reson8 | `ApiKey` or Bearer | Short-lived access token (`POST auth/token`); browsers may pass it in `Sec-WebSocket-Protocol` | Terms need consent for third-party access |
| Mistral | Bearer API key | `rt_*` client tokens (`POST /v1/client/sessions`) are documented only on a page filed under deprecated; the Voxtral 3 realtime guide documents the Bearer key only | Browsers cannot set the header, so web clients need a relay; native clients can call directly |
| RTZR | `client_id` and `client_secret` exchanged for a 6-hour JWT | The JWT | RTZR recommends server-side integration over direct app calls |
| Amazon Transcribe | AWS access keys (SigV4) | Temporary STS or Cognito credentials; presigned WebSocket URLs | IAM scoping applies |
| Azure AI Speech | Resource key | Microsoft Entra ID bearer token | Region and endpoint travel with the key |
| Google Cloud STT | IAM or service-account credentials (Application Default Credentials) | OAuth or service-account tokens; API-key support for V2 not verified | |
| Gemini API | API key | Ephemeral tokens not mentioned on the `gemini-transcribe-live-1` page | Paid Services needed for users in the EEA, Switzerland and the UK |
| Alibaba Model Studio | DashScope API key, workspace-scoped | No ephemeral client token documented on the realtime guide | |
| Modulate Velma | Organisation API key | Streaming key is sent as the `api_key` query parameter | The docs warn that keys in URLs can appear in proxy logs |
| Cloudflare Workers AI | API token | Scoped API tokens | Cloudflare's agreement treats third-party access by token as "at your sole risk" |

Where a vendor documents a short-lived token, the long-lived key still has to exist somewhere to mint it. Under BYOK that place is the user's device (A3.3).

#### A2.6 Data residency

81 of 156 models document a residency or region choice, 31 document none, and 44 are unknown. The residency sentence for a price row matters, because the cheapest rows are often tied to one region.

| Route | Regions or residency options recorded | Condition or cost to note |
|---|---|---|
| OpenAI | US and EU processing residency (`us.` and `eu.api.openai.com`) | Needs an eligible (sales-enabled) organisation; fixed per project at creation; +10% on residency endpoints for models released on or after 2026-03-05 (gpt-transcribe: $0.297 per hour instead of $0.27); `gpt-4o-transcribe-diarize` is not in the residency table |
| Google Cloud STT V2 | `chirp`: us-central1, europe-west4, asia-southeast1 only (not global, us or eu); `chirp_3`: regional and multi-regional locations; `long`: eu, global and us | Per-model regional availability varies |
| Gemini API | No residency control; paid data may be cached in any country | The Google Cloud Gemini platform offers US or EU multi-region for some models (3.1 Flash-Lite) and global only for others (3 Flash Preview, 3.1 Pro Preview) |
| Azure AI Speech | Regional resources; fast transcription processing stays in the resource region or data zone; MAI-Transcribe-2 listed in nine regions | The scored Azure prices are the us-east meters; other regions were not compared (the MAI-Transcribe-1.5 price list covers 28 regions, but its deployment regions are not documented) |
| Amazon Transcribe | 25 regions including GovCloud; batch and streaming availability differs by region | AWS may store AI content for improvement in another region unless the AI-services opt-out policy is set (Service Terms s50.3), so in-region residency holds only with the opt-out |
| AssemblyAI | US and EU, same price | Data sent to the EU servers is never used for training (AssemblyAI security page); account and usage data are stored in the US |
| Speechmatics | EU1, US1, AU1 for batch and real-time | Region is chosen by endpoint |
| Soniox | US, EU, Japan, India | Region access must be requested and approved in the Console; system and billing metadata may be processed elsewhere |
| Mistral | Global `api.mistral.ai`; regional `api.eu.mistral.ai` and `api.us.mistral.ai` | Batch and the Files API are not available on regional endpoints; regional endpoints add 1.1x on token billing, and whether that applies to per-minute audio is not stated |
| ElevenLabs | EU data-residency environment | Speaker names EU-only there |
| Gladia | Global or regionalised (Self-serve); sovereign, on-premises, HDS and air-gapped on Pro | Exact region list not verified |
| Alibaba Model Studio | Singapore (International scope), Frankfurt (EU), Tokyo (Japan), US (Virginia, `qwen3-asr-flash` only), China (Beijing, mainland) | `paraformer-v2` and the `fun-asr-realtime` snapshot are priced for Beijing only; the Singapore region also offers a "Global" scope that includes mainland nodes, so the International, EU or US scope must be pinned; the US option ends with `qwen3-asr-flash` on 2027-03-01 |

The residency rule for a product that records meetings: a price is only comparable between two routes if both can be pinned to the region the customer needs. The cheapest Paraformer v2 row cannot be pinned outside mainland China.

#### A2.7 Retention, zero-retention options and training use

84 of 156 models document a zero-retention option, 82 pass "no training by default", and 37 fail it. The patterns below are read from the route fields and checklist notes (Tier C, vendor terms; not legal advice).

| Pattern | Routes and what the record says | Consequence for meeting audio |
|---|---|---|
| **No logging or retention by default, no training by default** | Google Cloud STT (no logging of audio or transcripts by default; the opt-in data-logging programme gives a discount and keeps data after project deletion); Azure fast and real-time transcription ("no data trace"; batch uses customer or Microsoft storage with `timeToLive`); Cloudflare Workers AI (zero retention for standard inference, no training); Soniox (real-time not stored, async deleted after 30 days, never used for training); Reson8 (zero retention at no extra cost, never used to train) | Strongest defaults. Do not opt in to a logging or training discount. |
| **Zero retention on request or approval** | OpenAI (ZDR and modified abuse monitoring need prior approval, not self-serve; `/v1/realtime` keeps 30 days of abuse-monitoring logs); Mistral (ZDR granted on request and may be denied, only for `/v1/audio/transcriptions`, not Files or batch); ElevenLabs (Zero Retention Mode for select enterprise customers); Gladia (custom or zero retention on Enterprise) | A self-serve user cannot rely on ZDR. Under BYOK the approval would have to be obtained by each user. |
| **Training opt-out model** | AssemblyAI (paid accounts can opt out, forward-looking only; free accounts cannot; a BAA or EU servers means never used for training; pre-recorded audio is deleted within 24 to 48 h and transcripts after 30 days by default, with no zero-retention option for pre-recorded); Gladia (training on by default for Free and Self-serve, off for Pro; free data kept 1 year, paid audio and transcripts 3 weeks); ElevenLabs (self-serve content may be used to improve the services under a perpetual licence per Terms s4(d)); Amazon Transcribe (content may be used to improve AWS services by default; opt-out through an AWS Organizations AI-services policy) | Default may be training. The opt-out is an account action taken before the first meeting is sent. |
| **Preview models** | Mistral Voxtral Mini Transcribe 3, Small Transcribe 3 and Realtime 3 (Public Preview): the lifecycle policy says they do not support ZDR or data-collection opt-out; the Commercial ToS reading (s4.2(d), s4.3) lets Mistral use customer data and outputs from preview models to train. The clause text was not re-verified because `legal.mistral.ai` is blocked | Treat meeting audio sent to a Voxtral 3 preview model as usable for training with no opt-out. |
| **Free tiers** | Gemini API free tier: content "used to improve our products", human reviewers may read it; only Paid Services may be used when making API clients available to users in the EEA, Switzerland or the UK | A free-tier key must not be accepted for meeting audio. |
| **Retention not stated** | Cartesia (retention and training "not verified"); Microsoft MAI-Transcribe (training use not stated on the model pages); Alibaba Model Studio (stores generated data, no period stated; "will never use your data for model training") | Unknown is not "none"; ask the vendor before relying on it. |

Rev, Speechmatics and AssemblyAI also give per-job or per-account deletion controls (Rev `delete_after_seconds` from 0 s to 30 days; Speechmatics batch data deleted after 7 days or earlier by API; AssemblyAI TTL as low as 1 h).

### A3. BYOK feasibility

#### A3.1 Three ways to hold the vendor relationship

"BYOK" is used in three different ways in vendor documents and in the catalogue. They have different cost, privacy and contract consequences, so the matrix answer (`byok_feasible`) only covers the first.

| Operating model | Who holds the vendor contract and the key | Who pays the vendor | Who controls retention, training and residency | Main exposure | Evidence in the matrix |
|---|---|---|---|---|---|
| **B1. User's own key, called from the user's device** | Each end user, with a key issued to the user's own vendor account | The user, at the user's own plan and price | The user's account settings (ZDR approvals, training opt-outs, regions) | Each user accepts the vendor's terms. A key-confidentiality clause is met only if the key never leaves the user's control | `byok_feasible` is `yes` for 124 of 156 models; the caveats are in A3.2 |
| **B2. App-owned vendor account** | The publisher, with keys on a server and short-lived tokens issued to clients | The publisher (recovered through the subscription) | The publisher, once, for all users | The publisher accepts commercial-use clauses: internal-business-purpose limits, competing-use clauses, DPAs, sub-processor lists (Part B) | Every cloud row is a counsel item; `licence_commercial_clear` is scored in the diarization checklist (W26) |
| **B3. Customer-owned cloud tenancy** | The customer's own AWS, Azure or Google Cloud account (IAM, Entra ID, service accounts), or an endpoint the customer deploys | The customer, as cloud consumption | The customer's tenancy | Operational burden; instance-hour billing; per-user cloud account | AssemblyAI's SageMaker listing runs in the customer's account with network isolation and no data sent to AssemblyAI (`byok` recorded as n/a); self-deployed open-weight endpoints are `unknown` |

Cost allocation differs by model. The TCO tables in A5 give the same numbers whoever pays; under B1 they are the user's cost, under B2 they are the publisher's cost of goods, and under B3 they do not apply because the price is instance-hours.

#### A3.2 What vendor terms and plans say about a user's own key

Wiring decision **W25** sets the rule for `byok_feasible`: `yes` when the vendor issues self-serve keys to individual customers and no term bars a customer from using their own key in a third-party client acting on their behalf (a generic "keep your key confidential" clause is a caveat, not a bar); `no` when terms bar third-party clients or keys come only through an enterprise contract; `unknown` when self-serve key issuance cannot be established. **W25 is not applied to the rows** (`tables/decisions-applied.md`): the shards used both conventions, so the generated matrix mixes them. The table groups the evidence by what actually decides the answer. Clause quotations are from the checklist notes; every one is a counsel item, not legal advice.

| Group | Routes | What the terms or plan say | Primary source |
|---|---|---|---|
| **Feasible; key must stay under the user's control, no relay** | Speechmatics | Terms s2.2 (re-read 2026-12-14): keys must be kept confidential and not disclosed "to any person or party" | [Authentication](https://docs.speechmatics.com/get-started/authentication.md), [Terms](https://www.speechmatics.com/legal/terms-of-service) |
| | Mistral | Reading of Commercial ToS s2.2(h)-(i): keys may not be shared with or transferred to third parties without written authorisation. Not re-verified: `legal.mistral.ai` blocked | [Commercial ToS](https://legal.mistral.ai/terms/commercial-terms-of-service) |
| | Gladia | General Terms make credentials "confidential, non assignable and non-transferable" and bar sublicensing | [General Terms](https://www.gladia.io/general-terms-of-use-gladia-sas) |
| | Modulate, Alebex, RTZR | Terms bar sharing credentials or an account with unauthorised persons; each user's token or key stays with that user | `data/scoring/tables/integration-cloud.d/` (checklist notes) |
| **Feasible; plan or commercial-use condition** | ElevenLabs | Free plan is non-commercial; embedding ElevenLabs in your own product falls under separate OEM terms; the training opt-out sits in each user's account | [API reference](https://elevenlabs.io/docs/api-reference/speech-to-text/convert) |
| | Cartesia | Commercial use needs a paid plan (Pro from $5 a month) | [API conventions](https://docs.cartesia.ai/use-the-api/api-conventions.md) |
| | Gemini API | Free-tier content is used to improve Google products; only Paid Services may serve users in the EEA, Switzerland or the UK | [Additional Terms](https://aistudio.google.com/docs/terms.md) |
| | AssemblyAI | ToS s2.1 limits use to the customer's internal business purposes (flagged under `licence_commercial_clear`, not a BYOK bar); free accounts cannot opt out of training | [API overview](https://www.assemblyai.com/docs/api-reference/overview) |
| | Soniox | Each user accepts the ToS including its competing-use clause; a key works only in regions the user's own organisation has been approved for | [Direct-stream guide](https://docs.soniox.com/stt/guides/direct-stream) |
| | OpenAI | Self-serve keys; ZDR and abuse-monitoring changes depend on each user's own organisation | [Services Agreement](https://openai.com/policies/services-agreement/) |
| | Cloudflare (Whisper hosts) | Agreement s2.3 contemplates third-party API-token access "at your sole risk"; use scoped tokens | [Self-Serve Subscription Agreement](https://www.cloudflare.com/terms/) |
| **Unknown: terms bar sharing or need consent** | Zoom Scribe | API terms: "You shall (i) not share your keys or credentials" (terms last updated 2021-04-27) | [Zoom API License and ToU](https://explore.zoom.us/docs/en-us/zoom_api_license_and_tou.html) |
| | AmiVoice | ToS Art. 4: the user "shall not disclose, provide, lend, or share" account information, which includes the API key, with a third party | [AmiVoice ToS](https://docs.amivoice.com/en/amivoice-api/legal/terms-2026-08-25) |
| | Reson8 | General Terms 8.2: internal business purposes only and no third-party access without prior written consent; 9.2 credentials not shared | [Reson8 General Terms](https://reson8.dev/terms) |
| | Cohere, fal (Cohere Transcribe host) | Cohere SaaS Agreement s3 treats API keys as confidential and not to be shared with a third party; fal Terms s5 bar sharing credentials, and end users may not get direct API access | [Cohere SaaS Agreement](https://cohere.com/saas-agreement), [fal Terms](https://fal.ai/legal/terms-of-service) |
| | Replicate (hosts Canary-Qwen and Granite Speech) | Terms bar sharing login credentials, tokens included, with anyone but the authorised user | `data/scoring/tables/integration-cloud.d/` |
| | Volcengine (Doubao) | Terms 3.7 need written authorisation for products using the service; 3.3 limits the licence to mainland China | `data/scoring/tables/integration-cloud.d/` |
| | Self-deployed endpoints (SageMaker, Azure ML, Hugging Face) | Each user needs their own cloud account, endpoint and instance-hour billing; key-sharing terms of the host not reviewed | `data/scoring/tables/integration-cloud.d/` |
| **No** | guava/daytona-stt | No self-serve STT key; the keys drive an agent platform whose STT cannot be called alone | [Guava OpenAPI](https://app.goguava.ai/openapi.json) |

Under the W25 rule the Zoom, AmiVoice, Cohere, fal, Replicate and Reson8 rows would move to `yes` with a caveat where the clause only says "do not share your key", and to `no` or "needs consent" where it bars third-party use. The decisions log puts the effect on scores below 0.15 points per model; the effect on the BYOK conclusion is larger, because those routes are the ones whose terms were not settled.

#### A3.3 Key storage and handling requirements

These are requirements derived from the vendor evidence above. This programme did not test any platform key store or any client; how each operating system stores secrets is for the architecture part (Part 10) and for testing.

| # | Requirement | Why (evidence) |
|---|---|---|
| K1 | Keep each user's key in the operating system's credential store on that user's device, hardware-backed where the platform offers it. Do not put it in settings files, synced or backed-up documents, exported meeting files, logs, crash reports or analytics. | Vendors treat the key as a credential: Speechmatics (do not disclose to any person or party), Gladia (non-transferable), Reson8 (not shared with an unauthorised third party), Cohere (confidential information). A key in a synced file is a disclosure. |
| K2 | Call the vendor directly from the device with the user's key. Do not relay a user's key through the publisher's servers or pool keys. | The Speechmatics, Mistral, Gladia, Reson8 and Zoom clauses in A3.2. Consequence: server-side processing of uploaded meetings cannot use a BYOK key unless the vendor consents in writing, so BYOK is a device-side capability. |
| K3 | Never put a key in a URL or a log line. | Modulate takes the key as an `api_key` query parameter and warns that proxy logs can capture it; Reson8 lets a browser pass its short-lived token in `Sec-WebSocket-Protocol` instead (A2.5). |
| K4 | For browser or web-view clients, use a vendor short-lived token, not the long-lived key. Where the pages read document none (Alibaba, the Gemini live page, the Voxtral 3 realtime guide), use a native client or a relay the vendor permits. | Token support by vendor is in A2.5. Mistral's realtime guide documents only a Bearer key, which a browser cannot set on a WebSocket. |
| K5 | Scope the credential: scoped API tokens at Cloudflare, least-privilege IAM and temporary STS credentials at AWS, Entra tokens at Azure, per-project keys at Soniox and the Gemini API. | The Cloudflare agreement puts third-party token access "at your sole risk"; AWS and Azure document temporary credentials (A2.5). |
| K6 | Validate a key on entry with one cheap call and show the vendor, plan and error class. Handle plan-state failures explicitly. | Mistral's Free mode allows key creation but API calls fail with HTTP 402 until credit or a paid plan exists; ElevenLabs and Cartesia free plans are non-commercial; the Gemini free tier trains on content. |
| K7 | Provide replace and delete-local-key actions in the app, and log only a short fingerprint of a key, never the key. | Revocation happens in the user's vendor console; this programme did not check each vendor's revocation features. |
| K8 | Tell the user what the vendor does with their audio under their own plan (A3.4), because the app cannot change it. | Retention and training are account settings under B1. |

#### A3.4 BYOK moves privacy controls into the user's account

With a user's own key the vendor sees the user as the customer, so every privacy control that A2.7 lists is the user's to set. The publisher cannot promise zero retention or no training on a BYOK route. The table lists what depends on the user's account.

| Route | What depends on the user's own account | Evidence |
|---|---|---|
| OpenAI | ZDR and modified abuse monitoring need prior OpenAI approval for the user's organisation; residency is fixed per project and needs an eligible organisation | Route field (data retention), data-residency guide |
| ElevenLabs | Free plans are non-commercial; self-serve content may be used to improve the services (Terms s4(d)); Zero Retention Mode is for select enterprise customers | Checklist note, route fields |
| AssemblyAI | Free users cannot opt out of training; paid accounts can opt out (forward-looking only); EU servers or a signed BAA mean never used for training | Route fields |
| Gladia | Free and Self-serve accounts have training on by default; Pro is opted out by default | Route field (training use) |
| Gemini API | An unpaid key means content is used to improve products and may be read by reviewers; users in the EEA, Switzerland or the UK need a paid key | Additional Terms |
| Amazon Transcribe | Whether AWS may use content to improve services depends on the AWS Organizations opt-out policy of the user's organisation | Service Terms s50.3 |
| Soniox | A user's key works only in regions their organisation has been approved for | Soniox data-residency page |
| Mistral | ZDR is granted on request and can be denied, and covers only `/v1/audio/transcriptions`; the Voxtral 3 preview models have no ZDR and no opt-out under any account (A2.7) | Route fields |

For managed-tier (B2) use the publisher sets these once. The two can be offered together only if the product states plainly which promise applies to which key.

### A4. Pricing (deliverable 13, part 1)

#### A4.1 The effective-price definition

**Definition.** The effective price of a model is the vendor's published list price, in US dollars per audio hour, for the cheapest generally available pay-as-you-go tier that a meeting product could use, with any separately sold diarization surcharge added in the modes where current vendor documentation says diarization works. It is a Tier C figure (vendor documentation, no invoice). It is not a quote: it leaves out tax, free tiers, trial credit, volume and commitment discounts, and fixed plan fees. Batch and streaming are priced separately, because the same model is often sold at different rates in the two modes. Each row's note in `data/scoring/tables/price-cloud-batch.d/` and `price-cloud-stream.d/` shows the arithmetic and the page it came from.

The rules below are the scoring brief (section 5) and wiring decisions W17 to W24. The last column says whether the decision has been applied to the rows. The table-decisions run was stopped on 2026-12-14 after it had applied only the values the price reviewers had already established live, so several rows still follow the earlier convention (`data/scoring/tables/decisions-applied.md`).

| # | Rule | Decision | State on 2026-12-14 |
|---|---|---|---|
| 1 | Unit | USD per audio hour. A few streaming rows are billed per session hour (connection time) and are labelled so in the price note. Non-USD prices are converted at the ECB reference rate of 2026-12-11 (USD 1.0820 per EUR; per USD: CNY 6.6806, INR 92.4251, JPY 161.20, KRW 1,325.50) | Applied |
| 2 | Tier | The cheapest pay-as-you-go tier that allows commercial use. Free tiers, trial credit, volume tiers and committed-use discounts are excluded | Applied |
| 3 | Word timestamps (W17) | Where a model is sold in several tiers, pick the tier that returns word-level timestamps. A model with no such tier is still priced, and the note says "no word-level timestamps". The gap is a capability fact, not a reason to omit a price | Applied to the Speechmatics Linden-1 streaming row (added at 0.40). The note flag is **not** applied to about 49 other rows, so the "Word timestamps" column of the price matrix cannot be used. The Alibaba Qwen3.5-Omni-Flash batch row named in W17 is not in the table |
| 4 | Diarization surcharge (W22) | Add a diarization surcharge in a mode where current official documentation documents diarization in that mode and sells it separately. Current documentation outranks archived pages. No surcharge where the vendor offers no diarization in that mode | Applied to Gladia Solaria-1 streaming (0.584 reduced to 0.4653, because current docs show no live diarization switch). **Open** for AssemblyAI Universal-Streaming English (+0.12 from archived pages) and Naver streaming (its documented speaker meter is not added) |
| 5 | Deferred tiers (W18) | A tier with 24 h or more turnaround (Google V2 dynamic batch, Gemini Batch and Flex, similar tiers) is excluded from the price and named in the note as an archive option | Applied to Google chirp, chirp_2, chirp_3 and latest-long batch (0.18 raised to 0.96, the V2 standard rate). The deferred rate is an option for back-catalogue work, not for notes after a meeting |
| 6 | Subscriptions and credit plans (W19) | Price the marginal rate on the cheapest plan that allows commercial use: the plan's overage rate where it sells overage, otherwise fee divided by included audio hours. The fixed fee is a separate cost line | Cartesia is at its overage rate. **Open:** Gradium (0.36 at the entry-plan rate; about 0.414 at overage) and iFLYTEK (0.80 at package rate) |
| 7 | Tiers new customers cannot buy (W20) | No generally available pay-as-you-go price exists for a tier restricted to existing projects, allow-lists or waitlists; the price row should be dropped and the checklist should show the restriction | **Open.** Gemini 2.5 Flash-Lite stays in the table at 0.039 and is flagged here |
| 8 | Promotions and introductory prices (W21) | Excluded when they carry an end date. The regular or post-promotion rate is used | Applied to Linden-1 (0.40 used, not the introductory 0.30), the MOSS 40 % promotion (list 0.2994) and the MAI-Transcribe-2 promotion. **Open:** Gemini 3.6 is priced at its offer rate through 2026-12-31 (about 0.25 per hour afterwards) |
| 9 | Speechmatics discount (W23) | The rendered Speechmatics page shows rates discounted by about 33 % for allowing training use; the scored rates are the undiscounted base rates, which fit a meeting product's privacy default | Applied |
| 10 | Stale route fields (W24) | The price tables are authoritative. The catalogue route field is shown next to the scored price and any difference is flagged | Applied in `matrix-prices.md` (38 of 109 differ) |
| 11 | Blocked vendor sites (W23) | Rows whose vendor page could not be re-read on 2026-12-14 keep their catalogue evidence at Tier C and are listed as "not re-verified 2026-12-14" | Applied; the list is in [A8](#a8-rows-not-re-verified-on-2026-12-14) |
| 12 | AA figures | Artificial Analysis prices never set a price. A conflict with an AA figure is reported in [A7](#a7-price-and-limit-conflicts) | Applied |

Three consequences follow for a reader. First, 49 or so rows describe models that return no word-level timestamps, but the generated "Word timestamps" column hides this, so a timestamp requirement has to be checked in the row's price note and in Part 06 (diarization and timestamps), not in the matrix. Second, the open rows above would change the cost score of the models they touch; the board position of Gemini 2.5 Flash-Lite and Gemini 3.6 is optimistic until W20 and W21 are applied. Third, the rule that fixed fees are separate means the per-hour price understates the cost for a user who buys little: Cartesia, Gradium and Reson8 need a subscription whatever the usage ([A5.4](#a54-fixed-fees-and-commitments-that-the-tables-leave-out)).

#### A4.2 Price basis: published rate versus derived rate

Most rows are a published per-hour, per-minute or per-second price multiplied out. Six kinds of row are not, and a price of 0.10 on a token-metered row does not mean the same as 0.10 on a per-minute row. The kinds are listed so a reader can discount accordingly. The price note of each row shows the exact arithmetic.

| Basis | How the number was obtained | Examples (price per audio hour) | What to watch |
|---|---|---|---|
| **Published rate, multiplied out** | Per-hour, per-minute or per-second list price from the vendor page | Alibaba Fun-ASR 0.126 (USD 0.000035 per second); OpenAI whisper-1 0.36 (USD 0.006 per minute); Amazon, Azure, ElevenLabs, Speechmatics | The note names the region, tier and diarization rule used. Billing granularity is in [A4.5](#a45-billing-granularity-and-what-is-billed) |
| **Vendor's own blended estimate** | Google publishes a per-minute estimate for its Transcribe models and the row uses it | Gemini Transcribe 1 0.19; Gemini 3.5 Transcribe 0.30; Gemini Transcribe Live 1 0.38 (streaming); Gemini 3.5 Transcribe live 0.54 (streaming) | Estimates assume 25 audio tokens per second and 175 output tokens per minute. At the 32 tokens per second of the Gemini audio guide the same rates give about 0.22 for Gemini Transcribe 1. Billing is on actual tokens |
| **Token price, derived by this programme** | Audio seconds converted to tokens, plus an assumed transcript length, multiplied by the vendor's token prices | Gemini 2.5 Flash-Lite 0.039, 3.1 Flash-Lite 0.073, 3 Flash Preview 0.147, 3.1 Pro Preview 0.356 and 3.6 Flash 0.126; Phi-4-multimodal 0.184; LFM3-Audio-2B and LFM3-Omni-2B about 0.10; Voxtral Small 24B 0.243 | The assumptions are 32 audio tokens per second (Gemini), 750 per minute (Phi-4), 12.5 per second (LFM3) and about 10,500 transcript tokens per hour (Google's 175 per minute, applied to other vendors' models without measurement). Thinking tokens are excluded on the Gemini 3 Flash Preview, 3.1 Pro Preview and 3.6 rows, which makes those three lower bounds. The programme measured none of these token counts |
| **Vendor's token price with its own hourly reference** | The vendor states an approximate hourly price next to its token rates | Soniox async v6 0.10 and real-time v6 0.12, from about 30,000 audio tokens per hour | Streaming audio tokens count the whole session, so idle time is billed ([A4.5](#a45-billing-granularity-and-what-is-billed)) |
| **Credit or plan-derived** | Credits per audio second multiplied by the cheapest commercial plan's credit price, or package price divided by package hours | Cartesia ink-whisper 0.117 batch and 0.234 streaming, ink-2 0.702 (USD 65 per million overage credits on Pro); Gradium 0.36 (entry plan, 7,200 credits per hour); iFLYTEK 0.80 (200 h for USD 160); Yoob 0.15 batch and 0.40 streaming (credits at USD 0.01) | A plan fee comes on top ([A5.4](#a54-fixed-fees-and-commitments-that-the-tables-leave-out)). Credit expiry and the overage premium differ by vendor. Rule 6 in A4.1 is partly open |
| **Compute-metered** | The host charges in compute units rather than audio time; the programme converted using the vendor's own units | Cloudflare Workers AI: Whisper large-v3-turbo 46.63 neurons per audio minute at USD 0.011 per 1,000 neurons gives 0.0308; the `@cf/openai/whisper` alias 0.0272 | Neuron counts are the vendor's published figures. A Workers Paid plan is needed beyond the free daily allocation |
| **Currency-converted** | A price listed in another currency, converted at the ECB rate of 2026-12-11 | EUR: Reson8, Gladia; JPY: AmiVoice; KRW: RTZR, Naver; INR: Gnani, Reverie; CNY: ByteDance Doubao and Seed ASR, MOSS, GLM-ASR | The rate moves; a price paid in a local currency will drift from the figure. VAT and consumption tax are not included, and AmiVoice does not say whether its price includes tax |

Token-derived rows are the least comparable. A model sold per audio minute has a price fixed by the vendor; a model sold per token has a cost that depends on the transcript length, on the thinking budget and on the prompt, none of which the table measures. Prices at the cheap end of the batch table come disproportionately from token-derived and compute-metered rows ([A4.3](#a43-what-the-cheap-end-of-the-table-rests-on)).

#### A4.3 What the cheap end of the table rests on

The batch table is sorted by price in [A5.2](#a52-batch-transcription-cost-generated). Its first twelve rows rest on conditions that a reader must weigh before treating the number as a buy price. All figures are USD per audio hour at list price.

| Batch price | Model | What the number rests on | Condition that matters for a meeting product |
|---|---|---|---|
| 0.0272 | `openai/whisper` (Cloudflare `@cf/openai/whisper`) | Compute-metered: 41.14 neurons per audio minute at USD 0.011 per 1,000 neurons | An undisclosed Whisper checkpoint on one host; a route alias, not a distinct model. Lifecycle unknown. Word timestamps returned; no diarization |
| 0.0308 | Whisper large-v3-turbo | Cloudflare Workers AI, 46.63 neurons per audio minute | The price belongs to the host, not to the open-weight model. Other priced routes of this model: OVHcloud 0.05087 (read live 2026-12-14); Groq 0.04 is the catalogue figure and the page could not be re-read. Free allocation 10,000 neurons per day; beyond it the Workers Paid plan (USD 5 a month) is needed. No diarization |
| 0.039 | Gemini 2.5 Flash-Lite | Token-derived from the Gemini API price page | The Gemini API restricts access to projects with prior 2.5 usage and tells new projects to use newer models; Google Cloud retirement was dated 2026-10-20. No diarization or word timestamps. **A generally available price does not exist** (W20 open) |
| 0.0432 | Paraformer v2 | Published per-second price, China (Beijing) region only | Mainland-China processing only, no free quota; residency is scored separately. Streaming equivalent 0.126 |
| 0.050 | StepAudio 2.5 ASR | Published USD 0.05 per hour | The one-shot HTTP and SSE endpoint returns text only. Word timing exists only on the WebSocket model, priced at 0.40. Lifecycle unknown |
| 0.050 | Trelis Streaming Transcription 1 | Pricing JSON bills the POST route under the streaming service | The POST route takes clips of 28 s or less synchronously and files up to 4 h asynchronously. Text only: no timestamps and no speaker labels |
| 0.073 | Gemini 3.1 Flash-Lite | Token-derived | No diarization or word timestamps (prompted labels only). Earliest shutdown 2027-05-07, replacement Gemini 3.5 Flash-Lite. The Google Cloud us and eu multi-region endpoints cost 10 % more |
| 0.075 | Sprag Rhythm | Published rate, batch | Streaming costs 25 % more (0.09375). Diarization and word timestamps are request parameters with no surcharge listed |
| 0.090 | Parakeet TDT 0.6B v3 | Telnyx rate card USD 0.0015 per minute | The host does not name the checkpoint, so the mapping to the open-weight model is by name. Enabling diarization does not change the bill. Billing granularity not stated |
| 0.100 | Soniox async v6 (and v5, deprecated) | Vendor's own hourly figure from token rates | v5 is removed on 2026-12-15 and auto-routes to v6 at the same rate. Diarization, language identification and formatting bundled |
| 0.100 | LFM3-Audio-2B and LFM3-Omni-2B | Token-derived at 12.5 audio tokens per second | Requests capped at 16 MB, so an hour of audio needs many requests. No timestamps or diarization |
| 0.126 | Gemini 3.6 Flash | Token-derived at the offer rate through 2026-12-31 | About 0.25 afterwards and Standard doubles on 2027-01-01 (W21 open). Excludes thinking tokens, so a lower bound. Cloud new projects blocked since 2026-11-19, shutdown 2027-01-28. No word timestamps or native diarization |

At the streaming end the cheap rows are Trelis 0.05 (billed per streamed second, no diarization, no word timestamps documented), Lokutor 0.084 (no live speaker labels), Sprag 0.09375 (realtime returns no word timings), Alebex 0.12 (prepaid, no diarization or timestamps at any price, and its pricing overview still says model pricing is "published once go-to-market pricing is established"), Nari Qwen3-ASR Fast 0.12 (billed on accepted audio including silence), Rime STT 0.12 (text only, no word timestamps at any price) and Soniox real-time v6 0.12. A product that needs word timestamps and live speaker labels cannot use most of these; the capability and diarization scores in the other parts of this report carry those facts, and the price table does not.

Two rules for reading the low end. A very low price on a token-derived row is a model of an invoice, not an invoice. A very low price on a host-priced row is available only on that host, so a product built on it takes that host's terms, limits and region ([A4.9](#a49-the-same-model-on-several-hosts)).

#### A4.4 Streaming versus batch prices

Of the 109 priced models, 47 have a price in both modes. Counted from the two price tables, streaming is dearer than batch for 26 of the 47, equal for 19 and cheaper for 2. Another 41 models have only a batch price and 21 only a streaming price. A streaming price is therefore not a batch price plus a fixed premium; the two come from different meters, and some of the gap is a diarization surcharge that is sold in one mode and not the other.

| Model | Batch | Streaming | What makes the two differ |
|---|---|---|---|
| Amazon Transcribe | 0.36 | 0.60 | Separate per-second meters (0.0001 and 0.0001667 per second); both include diarization |
| Azure standard speech-to-text | 0.18 | 1.30 | Batch is a separate meter with diarization included. Real-time costs 1.00 plus a 0.30 diarization feature that the scored price adds. Synchronous fast transcription is 0.36 |
| Google Cloud STT V2 (chirp_2, chirp_3, latest-long) and V1 | 0.96 and 1.44 | 0.96 and 1.44 | Equal in both modes. For V2 the 24-hour dynamic-batch tier (0.18) is excluded (W18); V1 has a single meter |
| AssemblyAI Universal-3.6 Pro | 0.30 | 0.57 | The batch price is the Sync API (no diarization on sync, requests capped at 20 minutes). The streaming price adds a 0.12 diarization surcharge that rests on an archived pricing reference |
| Speechmatics | melia-1 0.24, oak-1 0.30, enhanced 0.75, standard 0.45 | 0.40, 0.46, 0.80, 0.45 | Separate list rates; diarization and word timings included in both modes |
| Cartesia ink-whisper | 0.117 | 0.234 | One credit per 2 seconds in batch, one per second in streaming; silence billed |
| Alibaba paraformer-v2, fun-asr, qwen-audio-3.0 | 0.0432, 0.126, 0.126 | 0.126, 0.324, 0.324 | Separate per-second rates; the paraformer pair is China (Beijing) only |
| Gladia Solaria-1 | 0.303 | 0.4653 | Separate list rates (EUR). The live diarization surcharge was removed under W22 because the API has no live switch |
| Zoom Scribe (en; pro) | 0.198; 0.348 | 0.252; 0.402 | Batch includes the diarization add-on. Live events carry segment times only, so no streaming tier returns word timestamps |
| Reson8 Rumble-2 | 0.199 | 0.286 | Launch-plan rates converted from EUR, with the diarization meter added in both modes |
| Smallest Pulse | 0.18 | 0.24 | Streaming diarization is Enterprise-only (custom price), so the 0.24 is transcription only |
| StepFun StepAudio 2.5 ASR | 0.05 | 0.40 | The batch endpoint returns text only; the streaming model gives per-word timing |
| Yoob ASR Turbo | 0.15 | 0.40 | Separate credit rates |
| Sprag Rhythm | 0.075 | 0.09375 | The vendor rule: realtime sessions bill 25 % over batch |
| Gemini 3.5 Transcribe | 0.30 | 0.54 | Google's blended estimates for the unary and live endpoints |
| Lokutor Conv 2.0 | 0.186 | 0.084 | The batch price includes a diarization surcharge; live has no speaker labels |
| Naver CLOVA Speech | 1.2675 | 0.9053 | The batch price includes the mandatory speaker-recognition meter. The streaming API documents no speaker output, so the speaker meter is not added (W22 open) |
| Equal in both modes | | | Gradium 0.36, Muse Voice Transcribe 1.0 0.18, OpenAI gpt-transcribe 0.27, IBM Watson STT 1.272, Rime 0.12, Reverie 0.2704, Gnani 0.2164, RTZR 0.7544, Saidwire 0.25, Trelis 0.05 and Alibaba Fun-ASR-Realtime 0.1692 |

Three cautions apply to every comparison in this table. First, a streaming price that is higher because it includes a diarization surcharge is not a pure streaming premium, and a streaming price that is lower because the surcharge is absent (Lokutor, Naver) means the live stream cannot label speakers at all. Second, AssemblyAI and Soniox bill streaming on session time, so an idle connection costs money, while batch bills audio length ([A4.5](#a45-billing-granularity-and-what-is-billed)). Third, a model that is sold only for streaming (21 models) has no batch price to compare, and the cloud value board, which reads the batch table, lists such models as provisional with no evidence for cost.

#### A4.5 Billing granularity and what is billed

The price table says what an hour costs. What counts as an hour differs by vendor, and the difference changes the bill for short clips, idle streams and multichannel files. The table lists what the price notes record from vendor pages (Tier C).

| Rule | Vendors and what the note says |
|---|---|
| **Billed per second, no minimum** | Amazon Transcribe (batch and streaming; up to two channels billed once); Azure Speech; ElevenLabs; Speechmatics; Alibaba Model Studio (per second of input audio, output not billed); Lokutor (from a prepaid balance); Yoob; Trelis (exact microdollars per streamed second) |
| **Rounded or floored** | Google Cloud STT V1 rounds each request up to 1 second and bills each audio channel separately; Naver CLOVA Speech rounds use up to 15-second units; Meta Muse bills whole seconds rounded down |
| **Minimum per request, file or session** | RTZR 10 seconds; Voicegain 6 seconds per request; Rev per second with a 15-second minimum |
| **Silence and idle time are billed** | AssemblyAI streaming is billed on WebSocket connection time, and add-ons apply to the whole session; Soniox streaming audio tokens count the whole session; Cartesia bills credits per second including silence; IBM Watson bills all audio sent, including silence, and a stream must carry at least 15 seconds of audio in each 30 seconds; Saidwire and Nari bill accepted audio including silence |
| **Only detected speech is billed** | AmiVoice bills per second of detected speech, so silence-heavy recordings cost less than the table's audio-hour price |
| **Multichannel** | AssemblyAI bills multichannel files per channel; Google STT V1 bills each channel separately; Amazon bills two channels once |
| **Per minute of audio duration** | OpenAI transcription (gpt-transcribe at USD 0.0045 per minute) |

Consequences for a meeting product:

- **Idle microphone time is a real cost on session-billed routes.** A product that holds a streaming socket open for a full meeting pays for the whole session, including silence and breaks. On AssemblyAI, Soniox, Cartesia, IBM, Saidwire and Nari the audio-hour price in the table is a lower bound for a session that is mostly silent, and a product must close or pause sockets. Voice-activity gating on the device before upload would reduce the bill, but this programme did not measure by how much.
- **Short clips favour per-second billing.** A product that uploads many short clips pays the minimum on RTZR, Voicegain and Rev and the 15-second unit on Naver.
- **Two-channel recordings can double the bill.** A product that records the device microphone and system audio as separate channels pays twice on AssemblyAI and Google STT V1 and once on Amazon. Mixing to mono before upload removes the doubling but also removes the channel-based speaker separation.
- **AmiVoice's speech-only billing helps quiet recordings**, but the programme did not verify how it defines detected speech.

#### A4.6 Free tiers (excluded from scoring)

No free tier or trial credit is in any scored price or TCO cell. They matter for evaluation and for a BYOK user's first week, and several carry terms that make them unfit for meeting audio. The list is read from the price and checklist notes (Tier C).

| Vendor | Free allowance recorded | Condition that matters |
|---|---|---|
| OpenAI | whisper-1 free limits of 3 requests per minute and 200 per day | A rate allowance on a model that shuts down 2027-02-26, not a credit |
| Google Cloud STT | V1: 60 minutes per month; V2: none | |
| Gemini API | Free tier | Content is used to improve Google products and may be read by reviewers; EEA, Switzerland and UK users need Paid Services ([A2.7](#a27-retention-zero-retention-options-and-training-use)) |
| Amazon Transcribe | 60 minutes per month for 12 months | |
| Azure Speech | F0 tier: 5 hours per month real-time | No free batch |
| AssemblyAI | USD 50 credit | Free accounts cannot opt out of training |
| Speechmatics | USD 100 sign-up credit | |
| Gladia | EUR 50 one-time credit | Free and Self-serve plans train on data by default |
| ElevenLabs | Free plan | Non-commercial. The hours conflict: the pricing table says about 5 h batch and 4.5 h realtime, the FAQ says 4.5 and 2.5 ([A7](#a7-price-and-limit-conflicts)) |
| Cartesia | 20,000 credits per month | Non-commercial; the cheapest commercial plan is Pro at USD 5 a month |
| Mistral | No API free tier | Free mode allows key creation but calls fail with HTTP 402 |
| Cloudflare Workers AI | 10,000 neurons per day | Beyond it the Workers Paid plan (USD 5 a month minimum) is needed |
| Alibaba Model Studio | Singapore only: 36,000 s (10 h) for 90 days | None in the China (Beijing) region used for Paraformer v2 |
| AmiVoice | 60 minutes per month per engine | |
| Naver CLOVA Speech | 20 minutes per month | Not available for streaming |
| RTZR | 600 free minutes | |
| iFLYTEK | 20-hour new-user package | |
| Gradium, Reson8 | Free plans | Gradium Free is non-commercial; Reson8's Build plan is free |
| Alebex | First hour free, USD 25 trial credit for 30 days | |

Free plans are labelled non-commercial or train on data often enough that a BYOK flow should check the user's plan before it sends meeting audio (K6 in [A3.3](#a33-key-storage-and-handling-requirements)).

#### A4.7 Costs outside the scored price

The scored price is the cheapest list tier. These items change a real bill and are in neither the price tables nor the TCO tables.

| Item | What the vendor pages record | Effect |
|---|---|---|
| **Residency uplifts** | OpenAI: regional processing endpoints cost 10 % more (gpt-transcribe 0.297 against 0.27). Mistral: regional endpoints carry a 1.1 times upcharge on token billing; whether it applies to per-minute audio is not stated. Google Cloud Gemini: us and eu multi-region endpoints cost 10 % more (Gemini 3.1 Flash-Lite about 0.081 against 0.073) | A product that needs in-region processing ([A2.6](#a26-data-residency)) pays more than the table says |
| **Add-ons the scored price does not include** | AssemblyAI: keyterms +0.05 per hour, Medical Mode +0.15, streaming prompting +0.05, Voice Focus +0.10, experimental batch diarization +0.065. ElevenLabs: keyterm prompting +0.05. Zoom: language detection +0.0008 per minute, Text Polishing +0.0017 per minute. Lokutor: high-accuracy diarization (0.30 in total against 0.186). Yoob: Emotion +0.72 | A product that uses vocabulary boosting or medical modes pays above the scored price |
| **Deferred tiers (archive option)** | Google V2 dynamic batch USD 0.003 per minute (0.18 per hour, up to 24 hours turnaround). Gemini Batch and Flex halve the token prices (Gemini 3.6 about 0.063, best effort) | Fit back-catalogue re-transcription, not notes shortly after a meeting (W18) |
| **Opt-in data-use discounts** | Google STT V1 logging rate USD 0.016 per minute (0.96 per hour) requires letting Google log and use audio and transcripts. Speechmatics offers about 33 % off for allowing training use | Excluded: they conflict with a meeting product's privacy default |
| **Commitment and subscription discounts** | Azure commitment tiers, Speechmatics subscription and credit-pack discounts (up to 25 % and 20 %), Google STT savings plans, ByteDance prepaid packages, Cartesia Startup and Scale plans | Excluded as volume or commitment pricing |
| **Concurrency charges** | ByteDance: USD 10 per extra concurrency per month above 10 free | Matters for a managed tier, not for one user's key |
| **Tax** | List prices exclude VAT and consumption tax. EUR and KRW vendors state prices without VAT; AmiVoice does not say whether its yen price includes tax | A European or Korean invoice will be higher than the converted figure |
| **Other regions** | Scored Amazon and Azure prices are US East meters; other regions may differ | Unquantified |

None of these has been added to the TCO tables. Where a needed figure is missing from the tables (for example the cost of a residency uplift on a given model), this part says so rather than computing it.

#### A4.8 Scored prices against catalogue route fields (generated)

The table places each model's scored price beside the lowest price in the catalogue route fields. A "?" means no price is recorded in that source. "Differs" names the mode in which the two disagree, so the scored column is the one to quote.

The differences below fall into five groups:

- **A diarization surcharge was added or removed in the scored price.** AssemblyAI (0.15 to 0.17, 0.21 to 0.23, 0.30 to 0.42 and 0.45 to 0.57), Zoom (batch add-on), Reson8, Lokutor, Azure streaming (1.00 to 1.30), Naver batch.
- **A deferred tier was replaced with the standard tier.** Google chirp, chirp_2, chirp_3 and latest-long (0.18 to 0.96).
- **A credit plan was priced at a different point.** Cartesia (catalogue 0.40, scored 0.234 and 0.702) and Gradium (catalogue 0.234 on an annual plan, scored 0.36 on monthly billing).
- **The catalogue route field was empty or stale and the scored price came from a vendor page.** Gnani, Reverie, IBM, Rime, Trelis, Phi-4-multimodal, Parakeet TDT, Soniox async v5, Alibaba Fun-ASR-Realtime and others.
- **A promotional price was replaced with the regular price.** Speechmatics Linden-1 (catalogue 0.30, scored 0.40).

The last column of the generated table reads "yes/see note" for 107 of the 109 rows and "no" for two (Gnani Prisma v3.0 and Speechmatics Linden-1). It reflects a catalogue field, not the price notes, and the price notes of at least eleven rows say outright that no word timestamps are returned (OpenAI gpt-transcribe, Gemini 3.6, Gnani Prisma v3.0, StepFun 2.5 batch and 3 Max, Rime, Speechmatics Linden-1 streaming, Cartesia ink-2, Muse streaming and Trelis streaming). The Gemini token-derived rows state that no word-timestamp feature exists, and the Voxtral 3 notes say segment times only. Do not use the column as evidence of word timestamps; W17 note marking would fix it.

<!-- include: generated/matrix-prices.md -->

#### A4.9 The same model on several hosts

A model is scored once whatever the number of hosts, and its scored price is one host's price, chosen as the route that the checklist and the price table both describe (W27). A host's terms, limits, region and lifecycle come with that choice. The route matrix in [A2.3](#a23-route-matrix-endpoints-modes-limits-residency-retention-generated) lists every host separately; the examples below show where the choice matters.

| Model | Hosts with a price in the records | What follows |
|---|---|---|
| Whisper large-v3-turbo | Cloudflare Workers AI 0.0308 (scored); OVHcloud 0.05087 (read live 2026-12-14); Groq 0.04 (catalogue figure, page not re-verified) | The cheapest scored batch model is a compute-metered open-weight model on a single host. Switching host changes the price (the two recorded alternatives are higher) and also the terms, limits and residency |
| Whisper large-v3 | Catalogue route fields only: Groq 0.111, OVHcloud 0.1626, Lemonfox 0.1667 and DeepInfra 0.027 (the DeepInfra figure is an Artificial Analysis listing with no vendor page, internal use only) | **No scored price row.** The cloud value board lists the model as provisional with no evidence for cost. A price must be established from one of these hosts before any cost comparison |
| Whisper large-v2 | OpenAI whisper-1 0.36 (deprecated, shutdown 2027-02-26). The other hosts bill per GPU-second or per instance-hour | The open weights stay available; the hosted per-hour price is a dying route |
| Parakeet TDT 0.6B v3 | Telnyx 0.09 (USD 0.0015 per minute; diarization does not change the bill) | The host does not name the checkpoint, so the price maps to the open-weight model by name only. Treat as unverified identity |
| Cohere Transcribe 03-2026 | fal 0.25 (per second of input audio, inferred from fal's billing unit label). Cohere's own API is a free, rate-limited trial; its Model Vault is billed per GPU-hour | Text only. BYOK on fal depends on fal's terms ([A3.2](#a32-what-vendor-terms-and-plans-say-about-a-users-own-key)) |
| Voxtral Mini 4B Realtime | Mistral hosted realtime 0.36 (deprecated 2026-10-31, retires 2027-04-30; launch-blog price not re-verified). The Apache-2.0 weights can run on a dedicated GPU, with no list price per audio hour | The hosted route ends in 2027; a self-hosted route is a separate cost model, not a list price |
| Gemini models | Gemini API and Google Cloud, with different shutdown and access rules (Gemini 2.5 Flash-Lite, Gemini 3.6) and a 10 % multi-region uplift on Cloud | The scored token-derived price is the Standard tier of the Gemini API |
| OpenAI transcription models | OpenAI API and Azure Foundry | Dates differ by host: OpenAI shuts the gpt-4o-transcribe family down on 2027-02-26, while the Foundry retirement schedule lists later dates for some versions (for example 2027-04-15 for gpt-4o-transcribe-diarize and 2027-06-15 for gpt-4o-mini-transcribe 2025-12-15). The Foundry price was not verified |
| AssemblyAI models | AssemblyAI API; AWS Marketplace and SageMaker | The SageMaker route runs on customer-provisioned GPU and has no per-hour list price in the records |

A product that wants the cheapest listed price must also accept the host's single point of failure. Where two hosts exist, the cost difference between them is shown above only as recorded figures; the programme did not compute a cross-host comparison.

### A5. Total cost analysis (deliverable 13, part 2)

#### A5.1 How the cost tables are built

`scripts/build_tco.py` multiplies each model's effective price by a number of audio hours. Nothing else is modelled. The two tables below are generated from the price tables and carry the evidence ids of each price row.

| Item | Rule |
|---|---|
| Monthly cost | Effective price per audio hour times the audio hours of the profile |
| Annual cost | Organisation monthly cost times 12 |
| Profiles | **Solo** 10 audio hours a month; **team** 200 hours (for example 10 people at 20 hours each); **organisation** 2,000 hours. These are illustrative usage profiles chosen to span three orders of magnitude. They are not market data, not measurements and not a forecast for any product or user |
| Order | Ascending by price, so the cheapest model is first and the order is the same in every profile |
| Columns | Lifecycle (from the catalogue: GA, preview, deprecated or unknown), price per audio hour to three decimals, the three monthly costs, the annual organisation cost, evidence tier and source ids |
| Included | List price at the cheapest generally available tier, plus any documented diarization surcharge (A4.1) |
| Not included | Plan and subscription fees, free tiers, volume or commitment discounts, tax, residency uplifts, add-ons, idle-stream billing, per-channel billing, egress and storage, engineering cost, and the cost of running a local model |

Because cost is linear in hours, the profile choice does not change the ranking. It matters in two places: where a fixed monthly fee dominates a small profile ([A5.4](#a54-fixed-fees-and-commitments-that-the-tables-leave-out)), and where a vendor's volume tier would apply at 2,000 hours, which the table deliberately ignores.

How to use the tables:

- **For a user's own key (B1),** the "solo" and "team" columns are the user's monthly bill from that vendor, before any plan fee.
- **For a publisher-run tier (B2),** the "organisation" columns are a cost floor to which retention, support, margin, free-tier abuse and failed-request costs must be added. The tables do not model them.
- **For a decision between a cloud route and a local model,** a local model has no per-hour list price, so it does not appear here. Its cost is hardware, energy and engineering, which this programme did not measure.
- **Deprecated and preview rows are shown** with their lifecycle so that no one mistakes the price for an offer that will last. Rows marked deprecated are not recommended for a new integration whatever their price.

#### A5.2 Batch transcription cost (generated)

The table has 88 rows. Identical prices on adjacent rows are separate catalogue models that one price card covers: Tencent's two 16k engines, the Zoom Scribe Pro and multilingual variants, the Google Chirp family, RTZR's two models, Gnani's two Prisma versions and IBM's two Watson models. Eight rows are marked deprecated in the Lifecycle column and are listed for completeness: Soniox async v5, Qwen3-ASR-Flash, Mistral Voxtral Mini Transcribe 2, three OpenAI gpt-4o transcribe rows, and AssemblyAI Universal-3 Pro and Universal-3.5 Pro. Five rows are preview and six are unknown. The OpenAI whisper-1 price sits under the `openai/whisper-large-v2` row, whose catalogue lifecycle is GA although the hosted route shuts down on 2027-02-26.

<!-- include: generated/tco-batch.md -->

#### A5.3 Streaming transcription cost (generated)

The table has 68 rows: 58 GA, 3 deprecated (Soniox real-time v5, AssemblyAI Universal-Streaming English, Qwen3-ASR-Flash-Realtime), 2 preview and 4 unknown. The notes of the AssemblyAI rows label the price as per session hour; Soniox and a few others bill the whole session too ([A4.5](#a45-billing-granularity-and-what-is-billed)). The table multiplies the hours of the profile by the price, so it assumes that the stream is open only while audio is flowing. Idle time on session-billed routes ([A4.5](#a45-billing-granularity-and-what-is-billed)) and the session-length caps in [A2.4](#a24-limits-that-decide-meeting-use) (for example 5 minutes on Google Cloud STT streaming and 10 minutes on the Gemini live models) are not in the numbers. Lokutor and Naver show a lower streaming price because their live APIs carry no speaker labels ([A4.4](#a44-streaming-versus-batch-prices)).

<!-- include: generated/tco-stream.md -->

#### A5.4 Fixed fees and commitments that the tables leave out

Under rule 6 of [A4.1](#a41-the-effective-price-definition), a fixed fee is a TCO line and not part of the per-hour price. The generated tables do not carry it. This table lists the fees recorded in the price notes, so a reader can add them. Where this part gives no total, the programme did not compute one.

| Vendor | Fixed fee or commitment recorded | What the fee buys | Effect on the TCO tables |
|---|---|---|---|
| Cartesia | Pro plan USD 5 a month (cheapest plan that allows commercial use) | 100,000 credits (about 55 hours of batch ink-whisper, or about 9 h 16 min of Ink-2); overage USD 65 per million credits | Scored at the overage rate. On the plan's included credits the same usage costs less per hour (batch ink-whisper 0.09, streaming ink-whisper 0.18, Ink-2 0.54), and larger plans lower the rate again. The Free plan is non-commercial |
| Reson8 | Launch plan EUR 20 a month | Credits for about 125 hours of prerecorded or about 83 hours of realtime; extra usage at the same rates. The Scale plan (EUR 100 a month) is excluded as a volume tier | A user below the included hours pays the fee, not the per-hour price |
| Gradium | Monthly credit plans, entry plan priced at USD 50 per million credits | Credits expire at month end; overage costs the plan rate plus 15 % | Scored at the plan rate; the overage basis is open (W19). Fee amount is not recorded in the table notes |
| iFLYTEK | Prepaid one-year packages, entry package 200 hours for USD 160 | Unused hours expire after one year; purchase through "Contact us" | The scored 0.80 is the package rate; a package must be bought whole |
| Cloudflare Workers AI | Workers Paid plan, USD 5 a month account minimum | Usage beyond 10,000 neurons per day | The two cheapest batch rows need the plan above the free allocation |
| Prepaid balances | Lokutor, Alebex, Nari (credits do not expire), Trelis (USD 10 minimum top-up), Sprag (credit plans) | Draw-down from a balance | No fee per hour, but a deposit is needed before use |
| Automatic volume tiers | Gladia (first tier 0 to 100 hours a month; the scored price is the first tier) and Speechmatics, Azure and others with commitment tiers | Lower rates at higher volume or commitment | Excluded by rule: at 2,000 hours a month the organisation profile would qualify for lower rates on some vendors, so the organisation column is conservative there |
| Enterprise-only features | Smallest streaming diarization (Enterprise, custom price); Zoom and Speechmatics enterprise rates | | Not priced; a product that needs the feature has no list price |

A small user on a fixed-fee plan can pay far more per hour than the table shows, and a large user on a volume tier can pay less. For a bring-your-own-key product this is the user's choice of plan, not the publisher's, so the product should say which plan it expects (K6 in [A3.3](#a33-key-storage-and-handling-requirements)).

#### A5.5 Where price meets score (Pareto view, no-AA variant)

The price tables feed one more view: the board score of a model (this programme's own weighted score, not a word error rate) against its effective price on a log axis. A model is on the frontier when no other plotted model is both cheaper and higher scoring. The cloud leaderboards part shows the batch chart; the real-time chart is shown here because its frontier depends heavily on the streaming prices of [A4.4](#a44-streaming-versus-batch-prices). The shareable no-AA variants are used. The variants that include Artificial Analysis rows are internal only (see [charts/CHARTS.md](charts/CHARTS.md)) and are not shown.

![Cloud real-time suitability against effective price, no-AA variant](charts/p-cloud-realtime-score-vs-price-noaa.svg)

The chart data are in `charts/data/p-cloud-batch-score-vs-price-noaa.csv` (21 points, 3 on the frontier) and `charts/data/p-cloud-realtime-score-vs-price-noaa.csv` (30 points, 4 on the frontier). Models without a verified price or without a score are absent from the charts. They are not dominated.

| Mode | Frontier model | Price (USD per hour) | Board score | What the price rests on, and what the frontier does not show |
|---|---|---:|---:|---|
| Batch | Whisper large-v3-turbo | 0.0308 | 7.41 | Cloudflare Workers AI compute-metered price; no diarization offered; one host. A product using another host pays another price ([A4.9](#a49-the-same-model-on-several-hosts)) |
| Batch | Scribe v2 (ElevenLabs) | 0.20 | 8.21 | Diarization and word timestamps carry no surcharge. Free plans are non-commercial and self-serve content may be used to improve the services (A2.7) |
| Batch | AssemblyAI-STT-3.7 | 0.23 | 8.42 | Includes the +0.02 standard diarization surcharge. Free accounts cannot opt out of training (A2.7) |
| Real-time | Soniox STT real-time v5 | 0.12 | 6.80 | **Deprecated; removed on 2026-12-15 and routed to v6** at the same published rate. The frontier position belongs to the v5 record, and the v6 record has its own score and price. Streaming billed on session time |
| Real-time | Muse Voice Transcribe 1.0 | 0.18 | 7.00 | GA is inferred from vendor wording; the Meta Model API platform launched as a public preview on 2026-07-09. Zero retention is for qualified teams after a sales review. File endpoint rejects audio over 10 minutes; sessions end at 60 minutes. Model page not re-verified (blocked) |
| Real-time | AirCaps AI Live-1 | 0.20 | 7.59 | Model training is on by default on every plan; paid accounts can opt out. Processing in the United States only. One concurrent session and 1-hour sessions by default |
| Real-time | Gemini Transcribe Live 1 | 0.38 | 7.72 | Vendor blended estimate (25 audio tokens per second). 10-minute session cap; no diarization or word timestamps. Free tier trains on content |

Reading the frontier: the cheapest point of the batch frontier rests on one host's compute-metered price, and the cheapest point of the real-time frontier is a route that was removed on 2026-12-15. The frontier says which models are efficient on this programme's weighting of criteria and price, not which model a product should use. Residency, retention, BYOK terms, session caps and lifecycle ([A2](#a2-cloud-api-feasibility-matrix-deliverable-12), [A3](#a3-byok-feasibility) and [A6](#a6-lifecycle-and-price-change-risks-dated)) can remove a frontier model for a given product, and the chart does not show them. The programme did not test whether applying the open decisions W19 to W22 would move either frontier.

### A6. Lifecycle and price-change risks (dated)

A price is only useful while the model can be bought. The table lists dated shutdowns, access closures and price changes recorded in vendor lifecycle pages on 2026-12-12 to 2026-12-14, in date order, with the priced rows each touches. Dates in the past (before 2026-12-14) are events that have already happened. Rows whose model is deprecated are priced for completeness and are never recommended for a new integration.

| Date | Event | Priced rows affected | Source |
|---|---|---|---|
| 2026-06-01 | Gemini 2.0 Flash shut down | None priced | S-WS11CLOUD2B-001 |
| 2026-10-10 | Alibaba retired older dated realtime snapshots (Fun-ASR-Realtime 2025-09-15 and 2025-11-07) | None of the retired snapshots is priced. The priced snapshot Fun-ASR-Realtime 2026-02-28 (0.1692) could be retired on a similar timescale, since the earlier snapshots were retired within roughly a year | S-WS01B-158 |
| 2026-10-20 | Gemini 2.5 Flash-Lite retired on Google Cloud; on the Gemini API it is open only to projects with prior 2.5 usage | Gemini 2.5 Flash-Lite 0.039 (no generally available price, W20 open) | S-WS11CLOUD2A-001 |
| 2026-10-31 | Mistral Voxtral Mini Transcribe 2 and the hosted realtime-2602 model deprecated; retirement 2027-04-30. Replacement Voxtral 3 in Public Preview (batch 0.21, realtime 0.48; no zero retention, no training opt-out) | Voxtral Mini Transcribe 2 (batch 0.18) and Voxtral Mini 4B Realtime hosted (0.36) | S-WS01B-031, S-WS01B-159 |
| 2026-11-17 | AssemblyAI deprecated pre-recorded universal-3-pro and universal-3-5-pro (retirement date to be announced; replacement AssemblyAI-STT-3.7) and streaming universal-streaming-english and universal-3-5-pro (tentative retirement 2027-02-01; replacement AssemblyAI-STT-3.7-Realtime). Since 2026-12-08, accounts that relied on the default model are moved to AssemblyAI-STT-3.7 automatically | Universal-3 Pro 0.23 and Universal-3.5 Pro 0.275 (batch); Universal-Streaming English 0.27. Universal-3.6 Pro is "previous generation", still supported, no retirement date | S-WS11CLOUD5A-001, S-WS12CONFA-016 |
| 2026-11-19 | Google Cloud blocks new and inactive projects from Gemini 3.6 Flash; Cloud shutdown 2027-01-28 | Gemini 3.6 Flash 0.126 | S-WS11CLOUD2B-004, S-WS11CLOUD2B-007 |
| 2026-11-30 | MOSS retired moss-transcribe-1.0; ElevenLabs began serving scribe_v1 requests with scribe_v3 | MOSS Transcribe Diarize Pro (list 0.2994; a 40 % platform promotion ending about 14 December is excluded); Scribe v2 stays available | S-WS11CLOUD8-022, S-WS12CONFA-023 |
| 2026-12-01 | Gemini 2.5 Pro shut down; requests route to gemini-3.8-flash at its rates | None priced | S-WS11CLOUD2A-001 |
| 2026-12-04 | Microsoft Foundry schedule lists MAI-Transcribe-2-Streaming retirement; later pages still list the model (contradiction preserved). MAI-Transcribe-1 retired 2026-09-15 with MAI-Transcribe-1.5 (preview) as replacement and no retirement row of its own | MAI-Transcribe rows (preview or unknown lifecycle) | S-WS11CLOUD5B-017 |
| 2026-12-15 | Soniox removes stt-async-v5 and stt-rt-v5; requests route automatically to v6 at the same rate | Soniox async v5 and real-time v5 (0.10 and 0.12). v6 has its own rows | S-WS11CLOUD4-035 |
| 2026-12-30 | Alibaba stops new purchases of qwen3-asr-flash, -filetrans and -realtime | Qwen3-ASR-Flash 0.126 and Qwen3-ASR-Flash-Realtime 0.324 | S-WS01B-158 |
| 2026-12-31 and 2027-01-01 | Gemini 3.6 offer rate ends; Standard price doubles on 2027-01-01 (about 0.25 afterwards) | Gemini 3.6 Flash 0.126 is the offer rate (W21 open) | S-WS11CLOUD2B-004 |
| 2027-01-20 | OpenAI shuts down the gpt-4o-mini-transcribe-2025-03-20 snapshot | OpenAI gpt-4o-mini-transcribe snapshot | S-WS01A-004 |
| 2027-02-01 | AssemblyAI tentative retirement of the deprecated streaming models | Universal-Streaming English | S-WS11CLOUD5A-001 |
| 2027-02-26 | OpenAI shuts down whisper-1, gpt-4o-transcribe, gpt-4o-mini-transcribe (and the 2025-12-15 version) and gpt-4o-transcribe-diarize; replacements gpt-live-transcribe or gpt-transcribe, **neither of which returns speaker labels**. Until then gpt-4o-mini-transcribe (0.18) is cheaper than gpt-transcribe (0.27) | whisper-1 and gpt-4o transcribe rows (0.36 each; mini 0.18) | S-WS01A-004 |
| 2027-03-01 | Alibaba takes qwen3-asr-flash, -filetrans and -realtime offline (UTC+8). This removes Alibaba's only ASR model in the US (Virginia) region | Same two Qwen3-ASR rows | S-WS01B-158 |
| 2027-04-15 and 2027-06-15 | Azure Foundry retirement dates for OpenAI transcription versions: gpt-4o-transcribe-diarize 2027-04-15; gpt-4o-mini-transcribe 2025-12-15 2027-06-15 | Foundry hosting of the OpenAI rows (Foundry price not verified) | S-WS11CLOUD5B-017, S-WS01A-096 |
| 2027-04-30 | Mistral retires Voxtral Mini Transcribe 2 and the hosted realtime-2602 | The two Mistral rows above | S-WS01B-159 |
| 2027-05-07 | Gemini 3.1 Flash-Lite earliest shutdown (an "earliest possible" date); replacement Gemini 3.5 Flash-Lite | Gemini 3.1 Flash-Lite 0.073 | S-WS11CLOUD2A-001 |

Rows with no recorded shutdown but a legacy or preview status:

- **Legacy, no shutdown announced.** Google chirp, chirp_2, chirp_3 and latest-long are on earlier architectures and described as kept for backwards compatibility; the Cloud STT V1 "default" model is labelled legacy. ByteDance Doubao ASR 1.0 is a superseded generation whose prices sit under "historical model prices"; Seed ASR 2.0 is the current one. Rev's Fusion was deprecated on 2026-08-20 with no removal date.
- **Preview, no commitment.** Gemini 3 Flash Preview and 3.1 Pro Preview (deprecated with at least two weeks' notice; a newer family is now the Pro-class line), Cartesia ink-preview, MAI-Transcribe-1.5 and Mistral's Voxtral 3 Public Preview. A preview price is not a stable price.
- **Fast version cadence.** Soniox moved from v3 to v6 between October 2025 and November 2026, and AssemblyAI's versions page lists several deprecated model ids. A vendor that replaces models this often means a product must pin a model identifier where the vendor allows it, and the checklist found pinning documented for only 49 of 156 models.

The price rows follow the vendor, not the model: when a deprecated id auto-routes to its successor (Soniox v5 to v6, AssemblyAI after retirement), the old price stays on the old row, and the successor row has its own price and score.

### A7. Price and limit conflicts

Where two sources disagree, the programme keeps both statements, uses the more authoritative one (the vendor's current official page over an archived page, a help article or a third-party figure) and says so. The conflicts below touch a price, a limit or a lifecycle date used in this part.

| Item | What the sources say | Treatment |
|---|---|---|
| **Reson8 Rumble-2 price** | The vendor pricing page (Launch plan, EUR excluding VAT): prerecorded EUR 0.16 per hour plus a diarization add-on of EUR 0.024, realtime EUR 0.24 plus 0.024, which gives 0.199 batch and 0.286 streaming at the ECB rate of 1.0820. Artificial Analysis lists USD 22.25 per 1,000 minutes (about USD 1.34 per hour). Source: Artificial Analysis (artificialanalysis.ai), internal-use data under its own terms (S-WS03-040, S-WS03-041); the AA figure is shown only as a conflict note and its own footnote refers to an older credit plan | The official page is used. The AA figure never sets a price |
| **AssemblyAI streaming diarization surcharge** | The current price card lists the +0.12 per hour streaming diarization row for the AssemblyAI-STT-3.7 realtime models only. For Universal-3.6 Pro (0.57) and Universal-Streaming English (0.27) the surcharge comes from archived pages (S-WS11CLOUD5A-020, S-WS11CLOUD5A-021). The batch Universal-3 Pro price (0.23) also rests on a 2026-03-10 capture | Kept at the archived basis, flagged. W22 would apply the rule "current docs win" and is open for Universal-Streaming English; Universal-3.6 Pro's streaming row is in the same position |
| **AssemblyAI new streams per minute** | Paid accounts: 100 on one page, 200 on another | Not resolved; ask the vendor before sizing a managed tier |
| **Gladia live diarization and concurrency** | The pricing page sells a live diarization add-on (EUR 0.11 per hour) but the current live API documents no switch to enable it. Concurrency for the Free plan reads 1 live session on the docs page and 5 on the pricing page | The surcharge was removed from the streaming price (0.584 to 0.4653, W22). Concurrency unresolved |
| **Cartesia price per hour** | The catalogue route field says 0.40 for Ink Whisper, which assumed the Ink-2 rate of 3 credits per second. The docs pricing table gives 1 credit per second for ink-whisper streaming and 3 for ink-2 and ink-preview | Scored 0.234 (ink-whisper streaming), 0.117 (batch) and 0.702 (ink-2, ink-preview) |
| **ElevenLabs free-tier hours** | The pricing table gives about 5 hours batch and 4.5 hours realtime; the FAQ gives 4.5 and 2.5 | Free tiers are not scored; unresolved |
| **Zoom synchronous file limit** | 100 MB on one page and 300 MB on another | Both preserved in the route matrix |
| **cntxt Munsit and Munsit EN-AR** | The catalogue price 0.30 is stale: the live pricing page says 1,000 credits per minute against 100 in the docs, and no price is stated for purchased credits | No scored price; the models are absent from the price tables |
| **Azure MAI-Transcribe quota** | The MAI-Transcribe page lists 600 requests per minute and 100 audio hours per day as defaults for MAI-Transcribe generally; the quotas page says only MAI-Transcribe-2.5 counts toward the 100-hour cap | Both preserved |
| **Azure Foundry lifecycle labels** | For gpt-4o-transcribe versions the retirement schedule says GA with a retirement date, while the Foundry models page says Preview | Both preserved ([A6](#a6-lifecycle-and-price-change-risks-dated)) |
| **MAI-Transcribe-2-Streaming** | The retirement schedule gives 2026-12-04; later pages still list the model | Both preserved |
| **Gemini 2.5 Flash-Lite lifecycle** | The Gemini API says it is not deprecated and is served until further notice but restricted to projects with prior usage; Google Cloud dates retirement on 2026-10-20 | Price row kept; W20 open |
| **Alebex price overview** | The models page says USD 0.12 per hour; the pricing overview says model pricing is published once go-to-market pricing is established | The model page price is used |
| **Rev price** | A help article quotes USD 0.035 per minute (2.10 per hour); the live pricing page says USD 0.20 per hour | The live page is used; the article is treated as outdated |
| **Speechmatics displayed rates** | The rendered pricing page shows rates with the 33 % training-use discount; the embedded JSON holds the undiscounted base rates | Base rates used |
| **Stale catalogue route fields** | Cartesia ink-whisper 0.40 against 0.234, Cartesia ink-2 0.40 against 0.702, Gradium 0.234 against 0.36, Naver batch 0.9053 against 1.2675, Lokutor batch 0.084 against 0.186, Azure streaming 1.0 against 1.30, Gladia Solaria-1 streaming 0.465 against 0.4653 | The price tables win (W24); see [A4.8](#a48-scored-prices-against-catalogue-route-fields-generated) |

AA figures for several other small vendors also disagree with the vendors' own pages. None of them was used and none is quoted here.

### A8. Rows not re-verified on 2026-12-14

On 2026-12-14 the research network's web filter blocked or could not render some vendor sites (HTTP 503 or 403, or script-rendered pages). Rows that depend on those pages keep their earlier catalogue evidence at Tier C and are marked "not re-verified 2026-12-14". An "unknown" answer in the checklist for these rows means the page could not be read, not that the vendor lacks the feature. The table lists what stays unverified in this part.

| Site not re-verified | Rows and items affected | Effect on this part |
|---|---|---|
| `mistral.ai/news` (Voxtral Transcribe 2 launch blog) | Price rows Voxtral Mini Transcribe 2 (batch 0.18) and Voxtral Mini 4B Realtime hosted (0.36). The live pricing page no longer lists either model because both are deprecated | Both prices rest on catalogue evidence; both routes retire on 2027-04-30 |
| `legal.mistral.ai`, `trust.mistral.ai`, `status.mistral.ai` | Mistral key-sharing clause reading; the Voxtral 3 Public Preview training clause reading (Commercial ToS s4.2(d), s4.3); attestations and status page for the Voxtral models | The clause readings in A2.7 and A3.2 are summaries from earlier reads. Mistral attestations are unknown |
| `dev.meta.ai` model page for Muse Voice Transcribe; Meta help-centre and legal pages | Muse Voice Transcribe 1.0: the model page; the zero-retention help article (contradiction with the pricing page left open); compliance attestations. The pricing and limits page was re-read live | GA is inferred from vendor wording; attestations unknown |
| Groq pricing and deprecation pages; `deepinfra.com` | Whisper large-v3-turbo on Groq (0.04, catalogue figure); the retired Groq distil-whisper route; DeepInfra as a host for Voxtral Small 24B and for Whisper large-v3 (an AA listing only) | The scored Whisper turbo price is the Cloudflare one, which was re-read live. No Groq or DeepInfra price is scored |
| DeepInfra and Prime Intellect (hosts reached through Hugging Face Inference Providers) | Nemotron 3.5 Transcribe 30B-A4B, Moondream Parakeet Ultra, Qwen3-ASR 0.6B and 1.7B: retention, training, residency, status page, attestations, limits | These rows have `unknown` for most checklist items, and no scored price |
| `build.nvidia.com` | NVIDIA trial routes for Parakeet CTC 1.1B and Nemotron 3.5 (the trial terms limit use to internal testing and evaluation) | Production status unverified |
| `poly.ai`, `docs.poly.ai` | PolyAI Dialog Owl 1.0: every checklist item is unknown | Leaderboard-only row, no price or terms |
| `microsoft.com/licensing` (Microsoft DPA, HTTP 403) | Azure transcribe: whether training use is stated | `no_training_default` unknown |
| Volcengine trust and compliance pages (script-rendered) | Doubao ASR rows: zero retention and attestations | Unknown; the speech docs and terms read list no SOC 2, ISO 27001 or DPA |
| `modelscope.cn` | Model pages on this site could not be re-read | Rows that cite them keep their earlier evidence; the verification report lists the rows |

Outside the rows above, the price notes record which vendor pages were re-read live on 2026-12-14, and the adversarial price review re-opened 88 price rows and found no arithmetic error. A re-run on an unfiltered network should start with the rows in this table.

### Limitations and open questions

**Limitations**

1. **Nothing was measured or tested.** The programme made no test call, did not check an invoice, did not try any user key, did not test an operating system's key store, did not run a security audit and did not seek legal advice. Prices, limits and clause readings are vendor statements (Tier C) as read on 2026-12-12 to 2026-12-14. Clause readings are summaries, not legal advice, and every cloud row is also a counsel item.
2. **Seven table decisions are open.** W19 (credit-plan pricing for Gradium and iFLYTEK), W20 (Gemini 2.5 Flash-Lite access), W21 (Gemini 3.6 offer rate), W22 (AssemblyAI Universal-Streaming English and Naver streaming surcharges), W25 (BYOK convention split), W26 (cloud licence convention) and W27 (route and compliance consistency) were not applied before the programme was stopped. The price rows concerned are flagged in [A4.1](#a41-the-effective-price-definition). W17 is applied for one row only.
3. **The price matrix does not state timestamp capability.** Its "Word timestamps" column reads "yes/see note" for 107 of 109 rows, although at least eleven price notes say that no word timestamps are returned. The note flag for about 49 rows is not applied.
4. **Token-derived and compute-metered prices are estimates.** They assume token counts per audio second and a transcript length that the programme did not measure, and they exclude thinking tokens on three Gemini rows ([A4.2](#a42-price-basis-published-rate-versus-derived-rate)).
5. **The total-cost tables are illustrative.** They multiply list price by three usage profiles. They omit fixed fees, idle and per-channel billing, residency uplifts, add-ons, tax and engineering cost. This part does not give a per-model figure for any of those items, because the tables do not contain it.
6. **The value board is sensitive to the open price decisions.** Cost carries 50 % of the cloud value board. Gemini 2.5 Flash-Lite ranks third there (cost score 9.0, and provisional in the no-AA variant) although new projects cannot buy it; Soniox async v5, removed on 2026-12-15, ranks eighth; Fun-ASR-Realtime ranks second on a price that applies to the mainland-China (Beijing) region only. These ranks are not buy recommendations.
7. **BYOK "yes" is a feasibility answer.** 124 of 156 models answer yes, 31 are unknown and 1 is no. Several "yes" rows carry credential-confidentiality clauses that bar relaying a user's key. The Zoom, AmiVoice, Replicate, Cohere, fal and Reson8 rows are unknown under a convention that W25 would change; the decisions log puts the effect on scores below 0.15 points per model.
8. **The route matrix is a catalogue view.** It lists every route in the catalogue, including routes of retired model records, and its price fields can be stale (W24). A route row is not evidence that a model can be bought today; use the lifecycle table in [A6](#a6-lifecycle-and-price-change-risks-dated).
9. **Currency, tax and region.** Non-USD prices use the ECB rate of 2026-12-11 and will drift. VAT and consumption tax are excluded. Scored Amazon and Azure prices are US East meters.
10. **Dates move.** Shutdown dates were read on 2026-12-12 to 2026-12-14. Several are "earliest possible" or tentative, and vendors have extended or shortened dates before.
11. **Artificial Analysis rows are internal.** No AA row sets a price, a limit or a checklist answer in this part. The AA-inclusive Pareto charts are not shown, and the shareable real-time frontier includes a deprecated route.
12. **Sites that could not be re-read** are listed in [A8](#a8-rows-not-re-verified-on-2026-12-14).

**Open questions**

1. Will W20 and W21 be applied (drop the Gemini 2.5 Flash-Lite price row; price Gemini 3.6 at its regular rate), and will W19 and W22 be settled for Gradium, iFLYTEK, Universal-Streaming English and Naver? Until then these rows keep the conditions in A4.1.
2. Is W25 applied to settle the 31 unknown BYOK answers, including the vendors whose terms bar sharing credentials?
3. Does the product have a managed tier (B2) or only a user-key tier (B1)? A managed tier makes every vendor's commercial-use, competing-product and training-on-output clauses a counsel item, and W26 is open for the scoring of that item.
4. Is BYOK device-only? Speechmatics, Gladia, Mistral, Reson8 and Zoom terms point to yes. Server-side processing with a user's key would need the vendor's consent, which the programme did not seek.
5. Which plan does the product expect a BYOK user to hold on each vendor? Free plans are non-commercial, train on content by default or cap throughput ([A4.6](#a46-free-tiers-excluded-from-scoring)).
6. What is a typical share of idle time and of two-channel recordings in real meetings? These determine the gap between the list price and a bill on session-billed and per-channel routes. No part of this programme measured them.
7. Can the blocked sites in A8 be re-read on an unfiltered network, and do Mistral, Meta, NVIDIA and PolyAI rows change when they are?

### Sources used

All external sources are vendor pages at Tier C, read between 2026-12-12 and 2026-12-14; full records are in `data/source-registry.csv`, `data/partials/*-sources.csv` and the bibliography (Part 13). Vendor-terms pages cited by URL in [A3.2](#a32-what-vendor-terms-and-plans-say-about-a-users-own-key) are not repeated.

**Pricing pages behind the scored prices**

- OpenAI: [S-WS01A-006](https://developers.openai.com/api/docs/pricing)
- Google: Gemini API pricing [S-WS01A-042](https://aistudio.google.com/docs/pricing); Gemini Transcribe 1 [S-WS01A-040](https://aistudio.google.com/docs/models/gemini-transcribe-1); Gemini Transcribe Live 1 [S-WS01A-044](https://aistudio.google.com/docs/models/gemini-transcribe-live-1); Gemini 3.5 Transcribe [S-WS01A-045](https://aistudio.google.com/docs/models/gemini-3.5-transcribe); Cloud Speech-to-Text [S-WS01A-049](https://cloud.google.com/speech-to-text/pricing)
- Amazon: [S-WS01A-051](https://aws.amazon.com/transcribe/pricing/), price list [S-WS01A-052](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/transcribe/current/us-east-1/index.json); Azure: [S-WS01A-025](https://azure.microsoft.com/en-us/pricing/details/speech/)
- AssemblyAI: [S-WS01A-032](https://www.assemblyai.com/pricing); archived price cards [S-WS11CLOUD5A-020](http://web.archive.org/web/20261015034634/https://www.assemblyai.com/llms/pricing.md) and [S-WS11CLOUD5A-021](http://web.archive.org/web/20260310115824/https://www.assemblyai.com/pricing)
- Speechmatics [S-WS01B-002](https://www.speechmatics.com/pricing); Soniox [S-WS01A-062](https://soniox.com/pricing); Gladia [S-WS01B-022](https://www.gladia.io/pricing); Reson8 [S-WS11CLOUD4-024](https://reson8.dev/pricing); Mistral [S-WS01B-042](https://docs.mistral.ai/llms/inference/pricing/llms.txt)
- Cartesia [S-WS13TABT18-001](https://docs.cartesia.ai/pricing.md), [S-WS01A-067](https://cartesia.ai/pricing); Gradium [S-WS01B-093](https://gradium.ai/pricing), [S-WS01B-092](https://docs.gradium.ai/guides/credits); iFLYTEK [S-WS01B-077](https://global.xfyun.cn/products/real-time-asr); Yoob [S-WS13TABT38-010](https://yoob.com/pricing/)
- Cloudflare Workers AI: [S-WS01C-006](https://developers.cloudflare.com/workers-ai/platform/pricing/), [S-WS01C-007](https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/), [S-WS01C-008](https://developers.cloudflare.com/workers-ai/models/whisper/); OVHcloud [S-WS01C-069](https://www.ovhcloud.com/en/public-cloud/ai-endpoints/catalog/whisper-large-v3-turbo/)
- Alibaba Model Studio [S-WS01B-050](https://www.alibabacloud.com/help/en/model-studio/model-pricing); BytePlus [S-WS01B-059](https://docs.byteplus.com/en/docs/byteplusvoice/asrbilling); StepFun [S-WS01B-114](https://platform.stepfun.ai/docs/en/guides/pricing/details); MOSS [S-WS11CLOUD8-022](https://platform.moss.cn/pricing); NAVER Cloud [S-WS13TABT34-004](https://www.ncloud.com/api-cache/product-bill-list)
- Zoom [S-WS11CLOUD3A-006](https://www.zoom.ai/pricing); Meta [S-WS01A-084](https://dev.meta.ai/docs/pricing-rate-limits); Sprag [S-WS12ORPHA-004](https://sprag.ai/pricing.md); Trelis [S-WS13TABT36-001](https://trelis.com/api/); Lokutor [S-WS11CLOUD6-006](https://api.lokutor.com/v1/pricing); Alebex [S-WS11CLOUD5B-036](https://www.alebex.ai/pricing-models); Nari [S-WS11CLOUD7-001](https://docs.narilabs.com/models-and-pricing); Rime [S-WS12ORPHA-026](https://rime.ai/pricing); fal (Cohere Transcribe) [S-WS13TABT23-018](https://fal.ai/models/fal-ai/cohere-transcribe)

**Lifecycle and deprecation pages**

- OpenAI deprecations [S-WS01A-004](https://developers.openai.com/api/docs/deprecations); Azure Foundry retirement schedule [S-WS01A-096](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule) and [S-WS11CLOUD5B-017](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule)
- Gemini API deprecations [S-WS11CLOUD2B-001](https://ai.google.dev/gemini-api/docs/deprecations) and [S-WS01A-103](https://aistudio.google.com/docs/deprecations.md) (also S-WS11CLOUD2A-001); Gemini 3.6 Flash [S-WS11CLOUD2B-004](https://ai.google.dev/gemini-api/docs/models/gemini-3.6-flash) and [S-WS11CLOUD2B-007](https://docs.cloud.google.com/gemini/platform/models/gemini/3-6-flash)
- Mistral model lifecycle policy [S-WS01B-159](https://docs.mistral.ai/llms/inference/model-lifecycle/llms.txt) and Voxtral Mini Transcribe Realtime card [S-WS01B-031](https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-realtime-26-02/llms.txt)
- AssemblyAI model versions and deprecations [S-WS11CLOUD5A-001](https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations) and [S-WS12CONFA-016](https://www.assemblyai.com/llms/models.md); Soniox models [S-WS11CLOUD4-035](https://docs.soniox.com/stt/models); ElevenLabs models [S-WS12CONFA-023](https://elevenlabs.io/docs/models); Alibaba decommissioning policy [S-WS01B-158](https://www.alibabacloud.com/help/en/model-studio/model-depreciation); Rev Fusion deprecation [S-WS11CLOUD8-003](https://docs.rev.ai/api/asynchronous/changelogs/2026-08-20-fusion-deprecation.md)

**Privacy, retention and BYOK evidence**

- AirCaps data and privacy [S-WS12ORPHB-004](https://aircaps.ai/docs/data-privacy). The remaining retention, training, residency, key and attestation answers come from the checklist notes in `data/scoring/tables/integration-cloud.d/`, each of which carries its own source ids.

**Artificial Analysis terms (internal-use limits)**

- [S-WS03-040](https://artificialanalysiscdn.com/legal/ProDataPlatformTerms.pdf) and [S-WS03-041](https://artificialanalysis.ai/terms-of-use). Source: Artificial Analysis (artificialanalysis.ai). AA figures are internal-use and are not used as prices.

**Programme files**

- `data/scoring/tables/price-cloud-batch.d/` and `price-cloud-stream.d/` (price rows with notes); `data/scoring/tables/integration-cloud.d/` (checklist); `data/scoring/tables/review-prices.md` (price review P1 to P12); `data/scoring/tables/decisions-applied.md`; `data/scoring/wiring-decisions.md` (W17 to W30); `data/reconcile/identity-and-conflicts-summary.md`; `data/matrices/`; `scripts/build_tco.py`; `charts/CHARTS.md` and `charts/data/p-cloud-*-noaa.csv`.
- Generated tables included above: `generated/matrix-byok.md`, `generated/matrix-routes.md`, `generated/matrix-prices.md`, `generated/tco-batch.md`, `generated/tco-stream.md`.
