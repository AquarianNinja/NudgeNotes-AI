# 09 — Pricing, BYOK, Total Cost and Licensing

> Assembled from section files by `scripts/assemble_docs.py`; each part was written by a separate synthesis agent and reviewed in the verification stages (see [12-verification-report.md](12-verification-report.md)).

**Parts:** Part A — Cloud API and BYOK feasibility, pricing and total cost (deliverables 12 and 13) · Part B — Open-source and commercial licensing assessment, with security and privacy (deliverable 14)


## Part A — Cloud API and BYOK feasibility, pricing and total cost (deliverables 12 and 13)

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

### Cloud API, BYOK and privacy feasibility matrix

*Generated by `scripts/build_matrices.py` from `data/scoring/tables/integration-cloud.d/` (official-source checklist; yes / no / unknown / n/a) (catalog generated 2026-12-14). Free text is shortened; full values are in the CSV and the catalog.* 156 cloud models.

| Model id | zero_retention_option | no_training_default | data_residency | byok_feasible | compliance_attestations | sla_or_status_page | version_pinning | lifecycle_stable | long_audio_support | rate_limits_documented |
|---|---|---|---|---|---|---|---|---|---|---|
| advanced-media/amivoice-api | yes | no | yes | unknown | yes | yes | no | yes | yes | yes |
| aircaps/aircaps-live-1 | yes | no | no | yes | unknown | yes | unknown | yes | no | yes |
| alebex/alebex-stt-realtime | unknown | unknown | unknown | yes | no | no | no | yes | unknown | no |
| alibaba/fun-asr | no | yes | yes | yes | yes | yes | no | yes | yes | yes |
| alibaba/fun-asr-realtime-2026-02-28 | no | yes | no | yes | yes | yes | yes | yes | yes | yes |
| alibaba/paraformer-v2 | no | yes | no | yes | yes | yes | unknown | yes | yes | yes |
| alibaba/qwen-audio-3.0-asr-flash | no | yes | yes | yes | yes | yes | unknown | yes | yes | yes |
| alibaba/qwen-audio-3.1-asr-flash | yes | yes | yes | yes | yes | yes | unknown | yes | yes | yes |
| alibaba/qwen3-asr-flash | no | yes | yes | yes | yes | yes | no | no | yes | yes |
| alibaba/qwen3-asr-flash-realtime | no | yes | yes | yes | yes | yes | no | no | yes | yes |
| alibaba/qwen3.5-omni-flash | no | yes | yes | yes | yes | yes | yes | yes | yes | yes |
| amazon/nova-2-pro | unknown | yes | unknown | yes | yes | unknown | unknown | no | unknown | unknown |
| amazon/transcribe | yes | no | yes | yes | yes | yes | no | yes | yes | yes |
| assemblyai/assemblyai-stt-3-7 | no | no | yes | yes | yes | yes | yes | yes | yes | yes |
| assemblyai/assemblyai-stt-3-7-realtime | yes | no | yes | yes | yes | yes | yes | yes | yes | yes |
| assemblyai/assemblyai-stt-3-7-realtime-agent | yes | no | yes | yes | yes | yes | yes | yes | yes | yes |
| assemblyai/universal-2 | no | no | yes | yes | yes | yes | yes | yes | yes | yes |
| assemblyai/universal-3-5-pro | no | no | yes | yes | yes | yes | yes | no | yes | yes |
| assemblyai/universal-3-6-pro | yes | no | yes | yes | yes | yes | yes | yes | yes | yes |
| assemblyai/universal-3-pro | no | no | yes | yes | yes | yes | yes | no | yes | yes |
| assemblyai/universal-streaming-english | yes | no | yes | yes | yes | yes | yes | no | yes | yes |
| bytedance/doubao | unknown | yes | no | unknown | unknown | yes | unknown | yes | yes | yes |
| bytedance/doubao-asr | unknown | yes | no | unknown | unknown | yes | unknown | yes | yes | yes |
| bytedance/seed-asr-2.0 | no | yes | no | yes | yes | unknown | unknown | yes | yes | yes |
| cartesia/ink-2 | yes | no | yes | yes | yes | yes | no | yes | unknown | yes |
| cartesia/ink-preview | yes | no | yes | yes | yes | yes | no | no | unknown | yes |
| cartesia/ink-whisper | yes | no | yes | yes | yes | yes | yes | yes | yes | yes |
| cntxt/munsit | yes | yes | yes | yes | unknown | yes | no | yes | yes | yes |
| cntxt/munsit-en-ar | yes | yes | yes | yes | unknown | yes | no | yes | yes | yes |
| coherelabs/cohere-transcribe-03-2026 | yes | unknown | unknown | unknown | yes | yes | unknown | yes | unknown | yes |
| coherelabs/cohere-transcribe-2.0 | yes | no | unknown | unknown | yes | yes | yes | yes | yes | yes |
| coherelabs/cohere-transcribe-2.0-nano | yes | no | unknown | unknown | yes | yes | yes | yes | yes | yes |
| distil-whisper/distil-large-v2 | yes | yes | yes | unknown | yes | yes | yes | yes | unknown | unknown |
| distil-whisper/distil-large-v3 | yes | yes | yes | unknown | yes | yes | yes | yes | unknown | unknown |
| elevenlabs/scribe_v2 | yes | no | yes | yes | yes | yes | unknown | yes | yes | yes |
| elevenlabs/scribe_v2_realtime | yes | no | yes | yes | yes | yes | unknown | yes | unknown | yes |
| elevenlabs/scribe_v3 | yes | no | yes | yes | yes | yes | unknown | yes | yes | yes |
| elevenlabs/scribe_v3_live | yes | no | yes | yes | yes | yes | unknown | yes | unknown | yes |
| gladia/solaria-1 | yes | no | yes | yes | yes | yes | unknown | yes | yes | yes |
| gladia/solaria-3 | yes | no | yes | yes | yes | yes | unknown | yes | yes | yes |
| gnani/prisma-v2.5 | unknown | unknown | unknown | yes | yes | unknown | unknown | yes | yes | yes |
| gnani/prisma-v3.0 | unknown | unknown | unknown | yes | yes | unknown | unknown | yes | yes | yes |
| google/chirp | yes | yes | yes | yes | yes | yes | unknown | no | yes | yes |
| google/chirp_2 | yes | yes | yes | yes | yes | yes | unknown | yes | yes | yes |
| google/chirp_3 | yes | yes | yes | yes | yes | yes | unknown | yes | no | yes |
| google/gemini-2.5-flash-lite | no | yes | no | yes | yes | unknown | yes | no | yes | yes |
| google/gemini-3-flash-preview | yes | yes | no | yes | yes | yes | unknown | no | yes | yes |
| google/gemini-3.1-flash-lite | yes | yes | yes | yes | yes | yes | yes | no | yes | yes |
| google/gemini-3.1-pro-preview | yes | yes | no | yes | yes | yes | unknown | no | yes | yes |
| google/gemini-3.5-transcribe | yes | yes | yes | yes | yes | yes | yes | yes | no | unknown |
| google/gemini-3.6 | no | yes | no | yes | yes | unknown | yes | no | yes | unknown |
| google/gemini-transcribe-1 | yes | yes | yes | yes | yes | yes | yes | yes | yes | yes |
| google/gemini-transcribe-live-1 | yes | yes | yes | yes | yes | yes | yes | yes | yes | yes |
| google/latest-long | yes | yes | yes | yes | yes | yes | no | yes | yes | yes |
| google/speech-to-text | yes | yes | yes | yes | yes | yes | no | yes | yes | yes |
| gradium/default | yes | yes | yes | yes | yes | yes | no | yes | yes | yes |
| guava/daytona-stt | unknown | unknown | unknown | no | yes | unknown | unknown | unknown | unknown | unknown |
| ibm-granite/granite-speech-3.3-8b | no | yes | no | unknown | unknown | yes | unknown | yes | unknown | yes |
| ibm-granite/granite-speech-4.1-2b | no | yes | no | unknown | unknown | yes | unknown | yes | unknown | yes |
| ibm/watson-speech-to-text | yes | no | yes | yes | yes | yes | unknown | unknown | yes | yes |
| ibm/watson-stt-lsm | yes | no | yes | yes | yes | yes | yes | yes | yes | yes |
| iflytek/rtasr | unknown | unknown | no | yes | unknown | no | no | yes | yes | yes |
| intron/sahara-v2 | unknown | unknown | unknown | yes | unknown | unknown | no | unknown | unknown | yes |
| intron/sahara-v2.5 | unknown | unknown | unknown | yes | unknown | unknown | no | yes | unknown | yes |
| krisp/krisp-realtime-stt-agents-v1 | yes | yes | no | yes | yes | yes | no | yes | unknown | no |
| krisp/krisp-realtime-stt-humans-v1 | yes | yes | no | yes | yes | yes | no | yes | unknown | no |
| lelapa/vulavula-transcribe | unknown | yes | unknown | yes | unknown | yes | no | yes | yes | yes |
| liquidai/lfm3-audio-2b | yes | yes | unknown | yes | unknown | unknown | unknown | yes | no | no |
| liquidai/lfm3-omni-2b | yes | yes | unknown | yes | unknown | unknown | unknown | yes | no | no |
| lokutor/conv-2.0 | yes | yes | yes | yes | yes | no | no | yes | yes | yes |
| meta/muse-voice-transcribe-1.0 | yes | yes | unknown | yes | unknown | yes | unknown | yes | yes | yes |
| microsoft/azure-llm-speech | yes | unknown | yes | yes | yes | yes | no | yes | yes | yes |
| microsoft/azure-transcribe | yes | unknown | yes | yes | yes | yes | yes | yes | yes | yes |
| microsoft/mai-transcribe-1.5 | yes | unknown | unknown | yes | unknown | unknown | unknown | unknown | unknown | unknown |
| microsoft/mai-transcribe-2 | yes | unknown | yes | yes | unknown | yes | unknown | yes | unknown | yes |
| microsoft/mai-transcribe-2-streaming | unknown | unknown | no | yes | unknown | yes | unknown | no | no | unknown |
| microsoft/mai-transcribe-2.5 | yes | unknown | yes | yes | unknown | yes | unknown | yes | unknown | yes |
| microsoft/phi-4-multimodal-instruct | yes | yes | yes | yes | yes | yes | no | no | no | yes |
| minimax/asr-1.0 | unknown | no | unknown | yes | unknown | no | unknown | yes | no | yes |
| mistralai/voxtral-mini-2602 | yes | unknown | unknown | yes | unknown | unknown | yes | no | unknown | no |
| mistralai/voxtral-mini-3b-2507 | unknown | unknown | unknown | unknown | unknown | unknown | unknown | no | unknown | unknown |
| mistralai/voxtral-mini-4b-realtime-2602 | unknown | unknown | unknown | yes | unknown | unknown | yes | no | unknown | no |
| mistralai/voxtral-mini-transcribe-3-0 | no | no | unknown | yes | unknown | unknown | no | no | no | no |
| mistralai/voxtral-mini-transcribe-realtime-3-0 | no | no | unknown | yes | unknown | unknown | no | no | unknown | no |
| mistralai/voxtral-small-24b-2507 | yes | unknown | unknown | yes | unknown | unknown | yes | yes | no | no |
| mistralai/voxtral-small-transcribe-3-0 | no | no | unknown | yes | unknown | unknown | no | no | no | no |
| modulate/velma-2-stt-batch-english-vfast | yes | no | unknown | yes | yes | unknown | unknown | no | unknown | yes |
| modulate/velma-2-stt-streaming-english-v2 | yes | no | unknown | yes | yes | unknown | unknown | no | unknown | yes |
| moondream/parakeet-ultra | unknown | unknown | unknown | yes | unknown | unknown | unknown | unknown | unknown | unknown |
| nari/qwen3-asr-fast | no | unknown | unknown | yes | unknown | no | no | yes | yes | yes |
| naver/clova-speech | unknown | unknown | no | yes | yes | yes | no | yes | yes | yes |
| nvidia/canary-qwen-2.5b | no | yes | no | unknown | unknown | yes | yes | yes | unknown | yes |
| nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | unknown | unknown | unknown | yes | unknown | unknown | no | yes | no | unknown |
| nvidia/parakeet-ctc-0.6b | unknown | unknown | yes | yes | yes | yes | yes | yes | unknown | unknown |
| nvidia/parakeet-ctc-1.1b-asr | unknown | unknown | yes | unknown | yes | yes | yes | yes | yes | yes |
| nvidia/parakeet-rnnt-0.6b | unknown | unknown | yes | yes | yes | yes | yes | yes | unknown | yes |
| nvidia/parakeet-rnnt-1.1b | no | yes | no | unknown | unknown | yes | yes | yes | no | yes |
| nvidia/parakeet-tdt-0.6b-v2 | unknown | unknown | yes | unknown | yes | yes | yes | yes | no | yes |
| nvidia/parakeet-tdt-1.1b | unknown | unknown | yes | yes | yes | yes | yes | yes | unknown | yes |
| nvidia/parakeet-tdt_ctc-110m | unknown | unknown | yes | yes | yes | yes | yes | yes | no | yes |
| openai/gpt-4o-mini-transcribe | yes | yes | yes | yes | yes | yes | yes | no | yes | yes |
| openai/gpt-4o-transcribe | yes | yes | yes | yes | yes | yes | no | no | yes | yes |
| openai/gpt-4o-transcribe-diarize | yes | yes | no | yes | yes | yes | no | no | yes | yes |
| openai/gpt-live-transcribe | yes | yes | yes | yes | yes | yes | no | yes | unknown | yes |
| openai/gpt-realtime-whisper | yes | yes | yes | yes | yes | yes | no | yes | unknown | yes |
| openai/gpt-transcribe | yes | yes | yes | yes | yes | yes | no | yes | yes | yes |
| openai/whisper | yes | yes | unknown | yes | yes | yes | no | yes | unknown | yes |
| openai/whisper-base | yes | yes | yes | unknown | yes | yes | yes | yes | unknown | unknown |
| openai/whisper-base.en | unknown | unknown | yes | unknown | yes | yes | yes | yes | unknown | yes |
| openai/whisper-large | yes | yes | yes | unknown | yes | yes | yes | yes | unknown | yes |
| openai/whisper-large-v2 | yes | yes | yes | yes | yes | yes | yes | no | yes | yes |
| openai/whisper-large-v3-turbo | yes | yes | unknown | yes | yes | yes | unknown | yes | unknown | yes |
| openai/whisper-medium | yes | yes | yes | unknown | yes | yes | yes | yes | unknown | yes |
| openai/whisper-medium.en | unknown | unknown | yes | unknown | yes | yes | yes | yes | unknown | yes |
| openai/whisper-small.en | unknown | unknown | yes | unknown | yes | yes | yes | yes | unknown | yes |
| openai/whisper-tiny | yes | yes | yes | unknown | yes | yes | yes | yes | unknown | unknown |
| openmoss-team/moss-transcribe-diarize | yes | yes | yes | unknown | yes | yes | yes | yes | yes | yes |
| openmoss/moss-transcribe-diarize-pro | no | no | no | yes | unknown | unknown | yes | yes | no | yes |
| polyai/dialog-owl-1.0 | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown |
| qwen/qwen3-asr-0.6b | unknown | unknown | unknown | yes | unknown | unknown | no | yes | unknown | unknown |
| qwen/qwen3-asr-1.7b | unknown | unknown | unknown | yes | unknown | unknown | no | yes | unknown | unknown |
| reson8/resonant-1 | yes | yes | yes | unknown | yes | yes | no | no | yes | yes |
| reson8/rumble-2 | yes | yes | yes | unknown | yes | yes | no | yes | yes | yes |
| rev/fusion | no | no | unknown | yes | yes | yes | no | no | yes | yes |
| rev/reverb | yes | no | yes | yes | yes | yes | no | yes | yes | yes |
| reverie/stt | yes | unknown | no | yes | unknown | unknown | no | yes | unknown | no |
| rime/stt | unknown | yes | unknown | yes | yes | yes | no | yes | yes | no |
| rtzr/sommers | no | yes | no | yes | unknown | no | no | yes | yes | yes |
| rtzr/whisper | no | yes | no | yes | unknown | no | no | yes | yes | yes |
| saidwire/saidwire-en-2026-10-30 | yes | yes | no | yes | no | yes | no | yes | yes | yes |
| smallest/pulse | yes | yes | yes | yes | yes | yes | no | yes | yes | yes |
| smallest/pulse-pro | yes | yes | yes | yes | yes | yes | no | yes | yes | yes |
| soniox/stt-async-v5 | no | yes | yes | yes | yes | yes | no | no | yes | yes |
| soniox/stt-async-v6 | no | yes | yes | yes | yes | yes | yes | yes | yes | yes |
| soniox/stt-rt-v5 | yes | yes | yes | yes | yes | yes | no | no | yes | yes |
| soniox/stt-rt-v6 | yes | yes | yes | yes | yes | yes | yes | yes | yes | yes |
| speechmatics/enhanced | yes | yes | yes | yes | yes | yes | no | yes | yes | yes |
| speechmatics/linden-1 | yes | yes | yes | yes | yes | yes | unknown | yes | unknown | yes |
| speechmatics/melia-1 | yes | yes | yes | yes | yes | yes | no | yes | yes | yes |
| speechmatics/oak-1 | yes | yes | yes | yes | yes | yes | no | yes | yes | yes |
| speechmatics/standard | yes | yes | yes | yes | yes | yes | no | yes | yes | yes |
| sprag/rhythm | no | no | no | yes | no | no | no | yes | unknown | yes |
| stepfun/stepaudio-2.5-asr | no | no | no | yes | yes | no | unknown | yes | unknown | yes |
| stepfun/stepaudio-3-asr-max | no | no | no | yes | yes | no | unknown | yes | unknown | yes |
| tencent/16k_multi_lang | no | yes | unknown | yes | yes | yes | no | yes | yes | yes |
| tencent/16k_zh_large | no | yes | unknown | yes | yes | yes | no | yes | yes | yes |
| trelis/streaming-transcription-1 | yes | yes | no | yes | unknown | yes | yes | yes | yes | unknown |
| voicegain/kappa | unknown | unknown | unknown | yes | yes | yes | no | yes | unknown | yes |
| voicegain/omega | unknown | unknown | unknown | yes | yes | yes | no | yes | yes | yes |
| yoob/yoob-asr-turbo-v1 | no | no | no | yes | unknown | no | yes | yes | no | yes |
| zai/glm-asr-2512 | yes | yes | no | yes | yes | unknown | unknown | yes | no | unknown |
| zoom/scribe_v1 | unknown | yes | unknown | unknown | yes | yes | no | unknown | yes | yes |
| zoom/zoom-scribe-en | unknown | yes | unknown | unknown | yes | yes | no | yes | yes | yes |
| zoom/zoom-scribe-en-pro | unknown | yes | unknown | unknown | yes | yes | no | yes | yes | yes |
| zoom/zoom-scribe-en-pro-v2.1 | unknown | yes | unknown | unknown | yes | yes | no | yes | yes | yes |
| zoom/zoom-scribe-multilingual | unknown | yes | unknown | unknown | yes | yes | no | yes | yes | yes |

#### A2.3 Route matrix: endpoints, modes, limits, residency, retention (generated)

The route matrix lists one row per model and host (271 routes), with the exact API model identifier, the transport (REST, WebSocket, SDK), whether the route streams natively, catalogue prices, maximum duration, residency, retention, training use, BYOK and the date the route was last verified. Free text is shortened in the table; the full values are in `data/matrices/` and `data/model-catalog.json`. Two cautions: the price columns are catalogue fields (compare [A4.8](#a48-scored-prices-against-catalogue-route-fields-generated)), and a `?` means the catalogue holds no value, which is unknown rather than "none".

### Cloud route matrix (model × provider)

*Generated by `scripts/build_matrices.py` from `data/model-catalog.json` (catalog generated 2026-12-14). Free text is shortened; full values are in the CSV and the catalog.* 271 routes. Prices are the catalogue route fields (list price per audio hour as recorded); the scored effective price per model is in `data/scoring/tables/price-cloud-*.d/` and is compared with these fields in the price reconciliation matrix (wiring decision W24).

| Model id | Provider | API model id | Modes | Streaming | Batch $/h | Stream $/h | Max duration | Residency | Retention | Training use | BYOK | Verified on |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| advanced-media/amivoice-api | Advanced Media (AmiVoice Clou… | General engines e.g. 会話_汎用 (c… | REST, WebSocket, SDK | native | 0.6141 | 0.9212 | ? | Japan (provider); AWS PrivateLink option | WS10 audit (C-09): Logging (cheaper tie… | WS10 audit (C-09): with logging, th… | yes | 2026-12-13 |
| aircaps/aircaps-live-1 | AirCaps AI | aircaps-live-1 | WebSocket, SDK | native | ? | 0.2 | 1 hour per streaming se… | Processed 'In the United States' | Streaming audio and transcripts are sto… | Yes by default on Free and Paid pla… | n/a | 2026-12-14 |
| alebex/alebex-stt-realtime | Alebex | none (single model at the end… | WebSocket | native | ? | 0.12 | No session cap stated;… | Vendor /pricing overview page: 'Recordi… | Customer Content retained 'according to… | 'ALEBEX does not use identifiable C… | yes | 2026-12-13 |
| alibaba/paraformer-v2 | Alibaba Cloud Model Studio (D… | paraformer-v2 | REST, WebSocket, SDK | none | 0.0432 | ? | 12 h | China (Beijing) only / WS10 audit (C-04… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/paraformer-v2 | Alibaba Cloud Model Studio (D… | paraformer-realtime-v2 | REST, WebSocket, SDK | native | ? | 0.126 | ? | China (Beijing) only / WS10 audit (C-04… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/qwen-audio-3.0-asr-flash | Alibaba Cloud Model Studio (D… | qwen-audio-3.0-asr-flash-file… | REST, WebSocket, SDK | none | 0.126 | ? | 12 h | Singapore, China (Beijing) / WS10 audit… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/qwen-audio-3.0-asr-flash | Alibaba Cloud Model Studio (D… | qwen-audio-3.0-asr-flash-stre… | REST, WebSocket, SDK | native | ? | 0.324 | ? | Singapore, China (Beijing), Germany (Fr… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/qwen-audio-3.1-asr-flash | Alibaba Cloud Model Studio (D… | qwen-audio-3.1-asr-flash-file… | REST, WebSocket, SDK | none | 0.0121 | ? | 12 h | Singapore (International), China (Beiji… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/qwen-audio-3.1-asr-flash | Alibaba Cloud Model Studio (D… | qwen-audio-3.1-asr-flash | REST, WebSocket, SDK | none | 0.0121 | ? | 5 min | Singapore, China (Beijing) / WS10 audit… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/qwen-audio-3.1-asr-flash | Alibaba Cloud Model Studio (D… | qwen-audio-3.1-asr-flash-stre… | REST, WebSocket, SDK | native | ? | 0.0498 | Unlimited per guide | Singapore, China (Beijing) / WS10 audit… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/qwen-audio-3.1-asr-flash | Alibaba Cloud Model Studio (D… | qwen-audio-3.1-asr-flash-mess… | REST, WebSocket, SDK | native | ? | ? | ? | Singapore, China (Beijing), Japan (Toky… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/qwen3-asr-flash | Alibaba Cloud Model Studio (D… | qwen3-asr-flash | REST, WebSocket, SDK | none | 0.126 | ? | 5 min | Singapore, US (Virginia), China (Beijin… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/qwen3-asr-flash | Alibaba Cloud Model Studio (D… | qwen3-asr-flash-filetrans | REST, WebSocket, SDK | none | 0.126 | ? | 12 h | Singapore, China (Beijing) / WS10 audit… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/qwen3-asr-flash-realtime | Alibaba Cloud Model Studio (D… | qwen3-asr-flash-realtime | WebSocket, SDK | native | ? | 0.324 | Unlimited stream per re… | Singapore (International deployment sco… | Model Studio 'stores data generated fro… | Not used: 'Alibaba Cloud strictly p… | yes | 2026-12-13 |
| alibaba/fun-asr | Alibaba Cloud Model Studio (D… | fun-asr | REST, WebSocket, SDK | none | 0.126 | ? | 12 h | Singapore, China (Beijing) / WS10 audit… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/fun-asr | Alibaba Cloud Model Studio (D… | fun-asr-flash-2026-06-15 | REST, WebSocket, SDK | none | 0.126 | ? | 5 min | Singapore, China (Beijing) / WS10 audit… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/fun-asr | Alibaba Cloud Model Studio (D… | fun-asr-realtime | REST, WebSocket, SDK | native | ? | 0.324 | ? | Singapore (stable), China (Beijing) / W… | Model Studio 'stores data generated fro… | Not used for model training: 'Aliba… | yes | 2026-12-13 |
| alibaba/fun-asr-realtime-2026-02-28 | Alibaba Cloud Model Studio (D… | fun-asr-realtime-2026-02-28 | WebSocket, SDK | native | ? | 0.1692 | Unlimited stream (realt… | China (Beijing) only - mainland China a… | Model Studio 'stores data generated fro… | Not used: 'will never use your data… | yes | 2026-12-13 |
| amazon/transcribe | AWS | StartTranscriptionJob / Start… | REST, HTTP/2, WebSo… | native | 0.36 | 0.6 | 8 h (28,800 s) | 25 regions incl. GovCloud; batch/stream… | Batch input/output in customer S3; job… | Default: AWS may use and store Tran… | yes | 2026-12-12 |
| assemblyai/assemblyai-stt-3-7 | AssemblyAI | speech_models: ["assemblyai-s… | REST, SDK | none | 0.21 | ? | 10 h | US default; EU servers available (base… | Uploads deleted within 24-48 h; transcr… | Model Improvement Program: implied… | yes | 2026-12-12 |
| assemblyai/assemblyai-stt-3-7 | AssemblyAI | assemblyai-stt-3-7 (pre-recor… | REST, SDK | none | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| assemblyai/assemblyai-stt-3-7-realtime | AssemblyAI | speech_model: "assemblyai-stt… | WebSocket, SDK | native | ? | 0.3 | Not verified | US; EU servers available (endpoint not… | Streaming: neither audio nor transcript… | Opt-out model (paid accounts); free… | yes | 2026-12-12 |
| assemblyai/assemblyai-stt-3-7-realtime | AssemblyAI | assemblyai-stt-3-7-realtime (… | WebSocket, SDK | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| assemblyai/assemblyai-stt-3-7-realtime-agent | AssemblyAI | speech_model=assemblyai-stt-3… | WebSocket, SDK | native | ? | 0.45 | 3 hours per streaming s… | Edge routing processes in US or EU AWS… | Streaming: zero retention of audio and… | Customer data may be used for model… | yes | 2026-12-13 |
| assemblyai/assemblyai-stt-3-7-realtime-agent | AWS Marketplace / Amazon Sage… | AssemblyAI realtime listing p… | SDK | native | ? | ? | 30 minutes per streamin… | Any AWS Region where the listing and th… | Runs with network isolation in the cust… | No data leaves the customer's accou… | n/a | 2026-12-13 |
| assemblyai/u3-rt-pro | AssemblyAI | speech_model=u3-rt-pro (alias… | WebSocket, SDK | native | ? | 0.45 | 3 hours per session (cu… | US and EU (edge routing or data zones) | Streaming: zero retention of audio and… | Opt-out for paid accounts; BAA opts… | yes | 2026-12-13 |
| assemblyai/universal-2 | AssemblyAI | universal-2 | REST, SDK | none | 0.15 | ? | 10 h | US; EU servers available | As AssemblyAI pre-recorded (30-day defa… | Opt-out (paid only) | yes | 2026-12-12 |
| assemblyai/universal-3-5-pro | AssemblyAI | universal-3-5-pro | REST | none | 0.21 | ? | 10 h | ? | ? | Opt-out (paid only) | yes | 2026-12-12 |
| assemblyai/universal-3-6-pro | AssemblyAI | universal-3-6-pro | WebSocket | native | ? | 0.45 | ? | ? | ? | Opt-out (paid only) | yes | 2026-12-12 |
| assemblyai/universal-3-pro | AssemblyAI | speech_models=["universal-3-p… | REST, SDK | none | 0.21 | ? | 10 hours | US (api.assemblyai.com) and EU (api.eu.… | Pre-recorded: uploaded audio deleted wi… | Opt-out for paid accounts (forward-… | yes | 2026-12-13 |
| assemblyai/universal-streaming-english | AssemblyAI | speech_model=universal-stream… | WebSocket, SDK | native | ? | 0.15 | 3 hours per session | US and EU (edge routing or data-zone en… | Streaming: zero retention of audio and… | Opt-out for paid accounts; BAA opts… | yes | 2026-12-13 |
| bytedance/doubao-asr | Volcengine (ByteDance, mainla… | X-Api-Resource-Id volc.bigasr… | WebSocket, SDK | native | ? | 0.6736 | ? | Mainland China (openspeech.bytedance.co… | Not stated on ASR pages reviewed; terms… | Generative model service terms 3.13… | yes | 2026-12-13 |
| bytedance/doubao-asr | Volcengine (ByteDance, mainla… | X-Api-Resource-Id volc.bigasr… | REST | none | 0.3443 | ? | <=5 h | Mainland China (openspeech.bytedance.co… | Not stated on ASR pages reviewed | Generative model service terms 3.13… | yes | 2026-12-13 |
| bytedance/doubao | Volcengine (ByteDance, mainla… | Not stated (candidates: volc.… | REST, WebSocket | ? | ? | ? | ? | Mainland China | Not stated on ASR pages reviewed | Generative model service terms 3.13… | yes | 2026-12-13 |
| bytedance/seed-asr-2.0 | BytePlus Seed Speech (interna… | dola-asr-realtime-2.0 (sessio… | WebSocket | native | ? | 0.15 | ? | Singapore only (ap-southeast-1) | Retained 'as necessary to provide and m… | No training on Customer Data: 'Exce… | yes | 2026-12-13 |
| bytedance/seed-asr-2.0 | BytePlus Seed Speech (interna… | Unknown (product name 'ASR 2.… | REST | none | 0.12 | ? | ? | Singapore only (ap-southeast-1) | Retained 'as necessary to provide and m… | No training on Customer Data: 'Exce… | yes | 2026-12-13 |
| bytedance/seed-asr-2.0 | Volcengine (ByteDance, mainla… | volc.seedasr.sauc.duration (h… | WebSocket, SDK | native | ? | 0.1497 | ? | Mainland China; account real-name verif… | Not verified | Not verified | unknown | 2026-12-13 |
| bytedance/seed-asr-2.0 | Volcengine (ByteDance, mainla… | Doubao file recognition model… | REST | none | 0.1197 | ? | <5 h | Mainland China; account real-name verif… | Not verified | Not verified | unknown | 2026-12-13 |
| cartesia/ink-2 | Cartesia | ink-2 | WebSocket, SDK | native | ? | 0.4 | ? | ? | Not verified | Not verified | yes | 2026-12-12 |
| cartesia/ink-preview | Cartesia | ink-preview | WebSocket, SDK | native | ? | 0.4 | ? | ? | Not verified | Not verified | yes | 2026-12-12 |
| cartesia/ink-whisper | Cartesia | ink-whisper | WebSocket, SDK | native | ? | 0.4 | ? | ? | Not verified | Not verified | yes | 2026-12-12 |
| cntxt/munsit-en-ar | Munsit API (CNTXT AI) | munsit-en-ar | REST, WebSocket | native | 0.3 | 0.3 | File: not documented. S… | Cloud, sovereign, on-prem or on-device… | Audio is stored (transcribe page: both… | Not Independently Verified | yes | 2026-12-13 |
| cntxt/munsit | Munsit API (CNTXT AI) | munsit | REST, WebSocket | native | 0.3 | 0.3 | File: not documented. S… | Cloud, sovereign, on-prem or on-device… | Audio is stored (transcribe page: both… | Not Independently Verified | yes | 2026-12-13 |
| coherelabs/cohere-transcribe-03-2026 | fal.ai | fal-ai/cohere-transcribe | REST, SDK | none | 0.25 | ? | ? | ? | fal docs: request inputs and outputs ar… | Not stated in fal Privacy Policy (l… | unknown | 2026-12-13 |
| coherelabs/cohere-transcribe-03-2026 | Cohere (developer's own API) | cohere-transcribe-03-2026 | ? | ? | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| coherelabs/cohere-transcribe-03-2026 | Microsoft Foundry (vendor-sta… | coherelabs-cohere-transcribe-… | ? | ? | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| coherelabs/cohere-transcribe-2.0 | Cohere (developer's own API) | cohere-transcribe-2.0 | ? | none | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| coherelabs/cohere-transcribe-2.0-nano | Cohere (developer's own API) | cohere-transcribe-2.0-nano | ? | none | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| elevenlabs/scribe | ElevenLabs | not stated by the evaluators… | REST, SDK | none | ? | ? | 15 h (current endpoint… | ? | Zero retention mode (enable_logging=fal… | Default self-serve terms allow use… | yes | 2026-12-13 |
| elevenlabs/scribe_v1 | ElevenLabs | scribe_v1 | REST, SDK | none | ? | ? | 15 h (current endpoint… | ElevenLabs offers data-residency enviro… | Zero retention mode (enable_logging=fal… | Default self-serve terms: ElevenLab… | yes | 2026-12-13 |
| elevenlabs/scribe_v2 | ElevenLabs | scribe_v2 | REST, SDK | none | 0.2 | ? | 15 h | Data residency environments exist (EU;… | History preserved by default; Zero Rete… | Default (self-serve): content (Inpu… | yes | 2026-12-12 |
| elevenlabs/scribe_v2_realtime | ElevenLabs | scribe_v2_realtime | WebSocket, SDK | native | ? | 0.22 | ? | Data residency environments exist (EU;… | History preserved by default; Zero Rete… | Default (self-serve): content (Inpu… | yes | 2026-12-12 |
| elevenlabs/scribe_v3 | ElevenLabs | scribe_v3 | REST, SDK | none | 0.2 | ? | 15 h | Data residency environments exist (EU;… | History preserved by default; Zero Rete… | Default (self-serve): content (Inpu… | yes | 2026-12-12 |
| elevenlabs/scribe_v3_live | ElevenLabs | scribe_v3_live | WebSocket, SDK | native | ? | 0.22 | ? | Data residency environments exist (EU;… | History preserved by default; Zero Rete… | Default (self-serve): content (Inpu… | yes | 2026-12-12 |
| gladia/solaria-1 | Gladia | solaria-1 | REST, WebSocket, SDK | native | 0.303 | 0.465 | Pre-recorded 135 min pe… | Self-serve: 'Global or regionalised' on… | Free: all data 1 year; Paid: audio and… | Free and Self-serve: model training… | yes | 2026-12-12 |
| gladia/solaria-1 | Gladia | solaria-1 (default when the m… | REST, WebSocket | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| gladia/solaria-3 | Gladia | solaria-3 | REST, WebSocket, SDK | none | 0.184 | 0.379 | Pre-recorded 135 min pe… | Self-serve: 'Global or regionalised' on… | Free: all data 1 year; Paid: audio and… | Free and Self-serve: model training… | yes | 2026-12-12 |
| gnani/prisma-v2.5 | Gnani AI Model APIs | prisma-v2.5 | REST, WebSocket, Ba… | native | ? | ? | REST 30 s per request;… | Not stated (vendor markets on-prem/air-… | Not Independently Verified | Not Independently Verified | yes | 2026-12-13 |
| gnani/prisma-v3.0 | Gnani AI Model APIs | prisma-v3.0 | REST, WebSocket, Ba… | native | ? | ? | REST 30 s per request;… | Not stated (vendor markets on-prem/air-… | Not Independently Verified | Not Independently Verified | yes | 2026-12-13 |
| google/chirp | Google Cloud Speech-to-Text V2 | chirp | REST, gRPC, SDK | none | 0.18 | ? | Recognize about 1 min.… | us-central1, europe-west4 and asia-sout… | Cloud STT data-logging page: by default… | No training on customer audio by de… | yes | 2026-12-13 |
| google/chirp_2 | Google Cloud Speech-to-Text V2 | chirp_2 | REST, gRPC, SDK | native | 0.18 | 0.96 | ? | Subset of regions | Cloud STT data-logging page (served fro… | No logging or training by default;… | unknown | 2026-12-12 |
| google/chirp_3 | Google Cloud Speech-to-Text V2 | chirp_3 | REST, gRPC, SDK | native | 0.18 | 0.96 | Batch ~1 h (20 min with… | Regional/multi-regional locations (us,… | Cloud STT data-logging page (served fro… | No logging or training by default;… | unknown | 2026-12-12 |
| google/chirp_3 | Google Cloud | chirp_3 | REST, gRPC | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| google/gemini-3.5-transcribe | Google Gemini API (AI Studio) | gemini-3.5-transcribe / gemin… | REST, WebSocket, SDK | native | 0.3 | 0.54 | 1 h file / 10 min live… | ? | Paid Services: prompts and responses lo… | Unpaid tier: used to improve produc… | yes | 2026-12-12 |
| google/gemini-transcribe-1 | Google Gemini API (AI Studio) | gemini-transcribe-1 | REST, SDK | none | 0.19 | ? | 8 h (15 min with diariz… | Not stated | Paid Services: prompts and responses lo… | Unpaid tier: used to improve produc… | yes | 2026-12-12 |
| google/gemini-transcribe-live-1 | Google Gemini API (Live API) | gemini-transcribe-live-1 | WebSocket, SDK | native | ? | 0.38 | 10 min per session | Not stated | Paid Services: prompts and responses lo… | Unpaid tier: used to improve produc… | yes | 2026-12-12 |
| google/latest-long | Google Cloud Speech-to-Text V2 | latest_long (accepted by V2 p… | REST, gRPC, SDK | native | 0.18 | 0.96 | Recognize 1 min; BatchR… | eu, global and us locations for 'long'… | By default Cloud STT does not log custo… | No training by default. Only under… | yes | 2026-12-13 |
| google/latest-long | Google Cloud Speech-to-Text V1 | latest_long | REST, gRPC, SDK | native | 1.44 | 1.44 | sync about 1 min; async… | Global endpoint plus eu and us multi-re… | No logging by default. The opt-in data-… | Only with opt-in data logging | yes | 2026-12-13 |
| google/speech-to-text | Google Cloud Speech-to-Text V1 | (none - model field omitted;… | REST, gRPC, SDK | native | 1.44 | 1.44 | sync about 1 min; async… | Global endpoint plus eu and us multi-re… | No logging of audio or transcripts by d… | Only with opt-in data logging. Goog… | yes | 2026-12-13 |
| gradium/default | Gradium API | default | REST, WebSocket, SDK | native | 0.234 | 0.234 | 3000 s per session (720… | Inference in EU and US; default endpoin… | Payloads retained by default (period no… | Not Independently Verified | yes | 2026-12-13 |
| guava/daytona-stt | Guava | daytona-stt | WebSocket | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-14 |
| distil-whisper/distil-large-v3 | Groq (retired) | distil-whisper-large-v3-en | REST | none | ? | ? | ? | ? | ? | ? | n/a | 2026-12-12 |
| ibm/watson-speech-to-text | IBM Cloud | (model parameter omitted) ->… | REST, WebSocket, SDK | native | ? | ? | ? | IBM Cloud regions (not enumerated this… | Requests/results logged by default for… | Logged data used 'only to improve t… | yes | 2026-12-13 |
| ibm/watson-stt-lsm | IBM Cloud | model=<locale> (e.g. en-US) | REST, WebSocket, SDK | native | 1.27 | 1.27 | ? | IBM Cloud regions (not enumerated) | Not verified | Not verified (historically X-Watson… | yes | 2026-12-12 |
| iflytek/rtasr | iFLYTEK Open Platform (global) | ist (Real-time ASR WebAPI; en… | WebSocket | native | ? | 0.8 | Audio stream within 5 h… | Not stated | Not stated | Not stated | yes | 2026-12-13 |
| intron/sahara-v2.5 | Intron | ? | ? | ? | ? | ? | ? | ? | ? | ? | yes | 2026-12-14 |
| intron/sahara-v2 | Intron Health (Intron Voice A… | none documented (no model or… | REST, WebSocket | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-14 |
| krisp/krisp-realtime-stt-agents-v1 | Krisp (Krisp API, cloud) | krisp-realtime-stt-agents-v1 | WebSocket | native | ? | ? | Not stated | Krisp cloud, currently US region only -… | Not stated for the STT API | Not stated for the STT API | yes | 2026-12-13 |
| krisp/krisp-realtime-stt-humans-v1 | Krisp (Krisp API, cloud) | krisp-realtime-stt-humans-v1 | WebSocket | native | ? | ? | Not stated | Krisp cloud, currently US region only (… | Not stated for the STT API (the Securit… | Not stated for the STT API | yes | 2026-12-13 |
| lelapa/vulavula-transcribe | Lelapa AI Vulavula API | Not captured (see OpenAPI ref… | REST, streaming (li… | native | ? | ? | ? | Managed API region not stated; self-hos… | Not Independently Verified | Not Independently Verified | yes (key issued on request) | 2026-12-13 |
| lokutor/conv-2.0 | Lokutor | none required (single STT mod… | REST, WebSocket, SDK | native | 0.084 | 0.084 | 1 h per file without di… | Vendor's own GPU servers in the EU; no… | Speech API audio (TTS/STT/denoise) proc… | No training on customer voice data… | yes | 2026-12-13 |
| meta/muse-voice-transcribe-1.0 | Meta Model API | muse-voice-transcribe-1.0 | WebSocket, REST | native | 0.18 | 0.18 | 10 min per transcribe r… | Not stated | Zero data retention (ZDR) offered at pr… | Not used for training: pricing page… | yes | 2026-12-13 |
| meta/muse-voice-transcribe-1.0 | Meta | muse-voice-transcribe-1.0 | REST, WebSocket | native | 0.18 | 0.18 | ? | ? | ? | ? | unknown | 2026-12-13 |
| meta/muse-voice-transcribe-1.0 | Meta (Meta Model API) | muse-voice-transcribe-1.0 | WebSocket | native | 0.18 | 0.18 | 60 min per realtime ses… | Model API is available in most countrie… | Standard-mode retention period not stat… | Standard mode: content is not used… | yes | 2026-12-13 |
| microsoft/azure-transcribe | Microsoft Azure AI Speech (Fo… | default base model per locale… | REST, WebSocket, SDK | native | 0.18 | 1.0 | Fast <5 h (REST referen… | Regional Azure resources; fast transcri… | Real-time and fast: 'no data trace' (no… | Not stated on the Speech data-priva… | yes | 2026-12-12 |
| microsoft/mai-transcribe-1.5 | Microsoft Azure AI Speech (Fo… | Not documented on public Micr… | REST | ? | 0.36 | ? | ? | Priced in 28 regions on the pricing pag… | If served through the Fast transcriptio… | Not stated; Not Independently Verif… | yes | 2026-12-13 |
| microsoft/mai-transcribe-2 | Microsoft Azure AI Speech (Fo… | enhancedMode.model = "MAI-Tra… | REST, SDK | none | 0.54 | ? | <5 h | centralindia, centralus, eastus, northe… | No data trace (fast transcription polic… | Not stated on page | yes | 2026-12-12 |
| microsoft/mai-transcribe-2-streaming | Microsoft Foundry / Azure Spe… | Realtime API: session.audio.i… | WebSocket, SDK | native | ? | ? | 1 hour per Realtime API… | Accessible globally; served from sweden… | Not stated on the MAI-Transcribe-2-Stre… | Not stated on the model pages; Not… | yes | 2026-12-13 |
| microsoft/mai-transcribe-2.5 | Microsoft Azure AI Speech (Fo… | enhancedMode.model = "MAI-Tra… | REST | none | ? | ? | <5 h | Same 9 regions as MAI-Transcribe-2 | No data trace | Not stated on page | yes | 2026-12-12 |
| minimax/asr-1.0 | MiniMax Open Platform (intern… | asr-1.0 | REST, SSE (stream=t… | simulated | 0.38 | ? | 500 s per request | Not stated | Not Independently Verified | Not Independently Verified | yes | 2026-12-13 |
| mistralai/voxtral-mini-2602 | Mistral AI (La Plateforme / S… | voxtral-mini-2602 | REST, WebSocket, SDK | none | 0.18 | ? | ? | Global endpoint api.mistral.ai (no loca… | ZDR available on pay-as-you-go for /v1/… | WS10 audit (finding WS01B-C-02): tr… | yes | 2026-12-13 |
| mistralai/voxtral-mini-4b-realtime-2602 | Mistral AI (La Plateforme / S… | voxtral-mini-transcribe-realt… | REST, WebSocket, SDK | native | ? | 0.36 | ? | Global endpoint api.mistral.ai (no loca… | ZDR available on pay-as-you-go for /v1/… | WS10 audit (finding WS01B-C-02): tr… | yes | 2026-12-13 |
| mistralai/voxtral-mini-4b-realtime-2602 | Baseten (dedicated deployment) | mistralai/Voxtral-Mini-4B-Rea… | WebSocket | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-12 |
| mistralai/voxtral-mini-4b-realtime-2602 | Amazon SageMaker JumpStart (s… | huggingface-asr-voxtral-mini-… | REST, SDK | ? | ? | ? | ? | Customer-selected AWS region | Customer-controlled | n/a | unknown | 2026-12-12 |
| mistralai/voxtral-mini-4b-realtime-2602 | Mistral (developer's own API) | voxtral-mini-transcribe-realt… | WebSocket | native | ? | 0.36 | ? | ? | ? | ? | unknown | 2026-12-13 |
| mistralai/voxtral-mini-transcribe-3-0 | Mistral AI (La Plateforme / S… | voxtral-mini-transcribe-3-0 (… | REST, WebSocket, SDK | none | 0.21 | ? | See long_form | Global endpoint api.mistral.ai (no loca… | No ZDR: ZDR excludes Labs and Public Pr… | WS10 audit (finding WS01B-C-01): Pu… | yes | 2026-12-13 |
| mistralai/voxtral-mini-transcribe-realtime-3-0 | Mistral AI (La Plateforme / S… | voxtral-mini-transcribe-realt… | REST, WebSocket, SDK | native | ? | 0.48 | ? | Global endpoint api.mistral.ai (no loca… | No ZDR: ZDR excludes Labs and Public Pr… | WS10 audit (finding WS01B-C-01): Pu… | yes | 2026-12-13 |
| mistralai/voxtral-small-transcribe-3-0 | Mistral AI (La Plateforme / S… | voxtral-small-transcribe-3-0… | REST, WebSocket, SDK | none | 0.24 | ? | ? | Global endpoint api.mistral.ai (no loca… | No ZDR: ZDR excludes Labs and Public Pr… | WS10 audit (finding WS01B-C-01): Pu… | yes | 2026-12-13 |
| modulate/velma-2-stt-batch-english-vfast | Modulate | velma-2-stt-batch-english-vfa… | REST | none | ? | ? | Not stated (word timing… | Audio and account data primarily proces… | No per-request audio retention period s… | Self-service (pay-as-you-go) accoun… | yes | 2026-12-13 |
| modulate/velma-2-stt-streaming-english-v2 | Modulate | velma-2-stt-streaming-english… | WebSocket | native | ? | ? | Not stated | Audio and account data primarily proces… | No per-request audio retention period s… | Self-service (pay-as-you-go) accoun… | yes | 2026-12-13 |
| moondream/parakeet-ultra | Prime Intellect | moondream/parakeet-ultra | REST | ? | ? | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| nari/qwen3-asr-fast | Nari Labs | qwen3-asr-fast | WebSocket | native | ? | 0.12 | 36 s per utterance (ses… | Rate limits are 'per organization in ea… | No specific retention period stated; Pr… | Privacy Policy/Terms (effective 202… | yes | 2026-12-13 |
| naver/clova-speech | NAVER Cloud Platform | CLOVA Speech long-sentence re… | REST, gRPC | native | 0.9053 | ? | 6 h async | Korea (VPC and Classic) | Not captured | Not captured | unknown | 2026-12-13 |
| nvidia/canary-1b | NVIDIA API Catalog (build.nvi… | nvidia/canary-1b-asr | gRPC | none | ? | ? | ? | ? | ? | ? | n/a | 2026-12-13 |
| nvidia/nemotron-3.5-asr-streaming-0.6b | DeepInfra | nvidia/Nemotron-3.5-ASR-Strea… | REST | ? | ? | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| nvidia/nemotron-3.5-asr-streaming-0.6b | fal.ai | nvidia/nemotron-asr-multiling… | REST | ? | ? | ? | ? | ? | fal docs: request inputs and outputs ar… | Not stated in fal Privacy Policy (l… | unknown | 2026-12-12 |
| nvidia/nemotron-speech-streaming-en-0.6b | NVIDIA API Catalog (build.nvi… | cache-aware-parakeet-rnnt-en-… | gRPC | native | ? | ? | ? | ? | NVIDIA API Trial ToS (v. 2025-09-19) s2… | NVIDIA API Trial ToS s3.3(iv): NVID… | unknown | 2026-12-13 |
| nvidia/nemotron-speech-streaming-en-0.6b | Self-hosted NVIDIA ASR NIM (c… | nemotron-asr-streaming (NIM_T… | gRPC, WebSocket | native | ? | ? | ? | Customer-controlled (self-hosted) | Customer-controlled (self-hosted) | n/a (self-hosted) | n/a | 2026-12-13 |
| nvidia/parakeet-ctc-1.1b-asr | NVIDIA API Catalog (build.nvi… | nvidia/parakeet-ctc-1.1b-asr | gRPC, REST | native | ? | ? | ? | ? | NVIDIA API Trial ToS (v. 2025-09-19) s2… | NVIDIA API Trial ToS s3.3(iv): NVID… | unknown | 2026-12-13 |
| nvidia/parakeet-ctc-1.1b-asr | Amazon SageMaker JumpStart (N… | nvidia-parakeet-1-1b-ctc-en-u… | REST, SDK | ? | ? | ? | ? | Customer-selected AWS region | Customer-controlled | n/a | unknown | 2026-12-12 |
| nvidia/parakeet-tdt-0.6b-v2 | Amazon SageMaker JumpStart (N… | nvidia-parakeetvtdt-0-6b-v2 | REST, SDK | ? | ? | ? | ? | Customer-selected AWS region | Customer-controlled | n/a | unknown | 2026-12-12 |
| nvidia/parakeet-tdt-0.6b-v2 | NVIDIA API Catalog (build.nvi… | nvidia/parakeet-tdt-0.6b-v2 (… | ? | none | ? | ? | Playground upload max 5… | ? | NVIDIA API Trial ToS (v. 2025-09-19) s2… | NVIDIA API Trial ToS s3.3(iv): NVID… | unknown | 2026-12-13 |
| nvidia/parakeet-tdt-0.6b-v3 | Prime Intellect | nvidia/parakeet-tdt-0.6b-v3 | REST | ? | ? | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| nvidia/parakeet-tdt-0.6b-v3 | NVIDIA API Catalog (build.nvi… | nvidia/parakeet-tdt-0.6b-v3 (… | ? | none | ? | ? | ? | ? | NVIDIA API Trial ToS (v. 2025-09-19) s2… | NVIDIA API Trial ToS s3.3(iv): NVID… | unknown | 2026-12-13 |
| nvidia/parakeet-tdt-0.6b-v3 | Telnyx | nvidia/parakeet-v3 | REST, WebSocket | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| nvidia/parakeet-ctc-0.6b | Microsoft Foundry model catal… | nvidia/parakeet-ctc-0.6b (req… | REST | none | ? | ? | ? | ? | ? | ? | yes | 2026-12-13 |
| nvidia/parakeet-rnnt-0.6b | Microsoft Foundry model catal… | nvidia/parakeet-rnnt-0.6b (re… | REST | none | ? | ? | ? | ? | ? | ? | yes | 2026-12-13 |
| nvidia/parakeet-tdt-1.1b | Microsoft Foundry model catal… | nvidia/parakeet-tdt-1.1b (req… | REST | none | ? | ? | ? | ? | ? | ? | yes | 2026-12-13 |
| nvidia/parakeet-tdt_ctc-110m | Microsoft Foundry model catal… | nvidia/parakeet-tdt_ctc-110m… | REST | none | ? | ? | ? | ? | ? | ? | yes | 2026-12-13 |
| nvidia/parakeet-rnnt-1.1b | Replicate (community Cog port) | nvidia/parakeet-rnnt-1.1b | REST, SDK | none | ? | ? | ? | ? | API predictions: inputs, outputs, outpu… | Replicate Terms s5.2 license Custom… | unknown | 2026-12-13 |
| openai/gpt-4o-mini-transcribe | OpenAI | gpt-4o-mini-transcribe / gpt-… | REST, SDK | native | 0.18 | ? | ? | US and EU processing (/v1/audio/transcr… | No abuse-monitoring retention; ZDR elig… | No (API default) | yes | 2026-12-12 |
| openai/gpt-4o-mini-transcribe | Microsoft Foundry (Azure Open… | gpt-4o-mini-transcribe (2025-… | REST | none | ? | ? | ? | ? | ? | ? | yes | 2026-12-12 |
| openai/gpt-4o-transcribe | OpenAI | gpt-4o-transcribe | REST, SDK | native | 0.36 | ? | ? | US and EU processing. Data residency ne… | No abuse-monitoring retention on /v1/au… | No (API default) | yes | 2026-12-12 |
| openai/gpt-4o-transcribe | Microsoft Foundry (Azure Open… | gpt-4o-transcribe (2025-03-20… | REST | none | ? | ? | ? | ? | ? | ? | yes | 2026-12-12 |
| openai/gpt-live-transcribe | OpenAI | gpt-live-transcribe | WebSocket, WebRTC,… | native | ? | 1.02 | Not documented | Transcription sessions: storage + proce… | /v1/realtime: 30-day abuse-monitoring r… | Not used for training by default (A… | yes | 2026-12-12 |
| openai/gpt-live-transcribe | Microsoft Foundry (Azure Open… | gpt-live-transcribe (2026-07-… | WebSocket, WebRTC | native | ? | ? | ? | Not extracted | ? | ? | yes | 2026-12-12 |
| openai/gpt-realtime-whisper | OpenAI | gpt-realtime-whisper | WebSocket, WebRTC | native | ? | 1.02 | ? | US and EU processing (transcription ses… | /v1/realtime 30-day abuse monitoring; Z… | No (API default) | yes | 2026-12-12 |
| openai/gpt-realtime-whisper | Microsoft Foundry (Azure Open… | gpt-realtime-whisper (2026-05… | WebSocket | native | ? | ? | ? | ? | ? | ? | yes | 2026-12-12 |
| openai/gpt-transcribe | OpenAI | gpt-transcribe | REST, WebSocket, SDK | native | 0.27 | ? | Not stated | Processing residency US and EU (us./eu.… | /v1/audio/transcriptions: no abuse-moni… | Not used for training by default (A… | yes | 2026-12-12 |
| openai/gpt-transcribe | Microsoft Foundry (Azure Open… | gpt-transcribe (deployment na… | REST, SDK | none | ? | ? | ? | Specialised audio models typically Glob… | ? | ? | yes | 2026-12-12 |
| openai/whisper | Cloudflare Workers AI | @cf/openai/whisper | REST, SDK | none | 0.0272 | ? | ? | ? | Zero data retention | Not used for training | yes | 2026-12-12 |
| openai/whisper-base | Amazon SageMaker JumpStart (s… | huggingface-asr-whisper-base | REST, SDK | none | ? | ? | ? | Customer-chosen AWS region (manifest re… | Runs inside the customer's account; spe… | n/a (customer-hosted; no provider d… | yes | 2026-12-13 |
| openai/whisper-base | Replicate (openai/whisper leg… | openai/whisper:30414ee7c4fffc… | REST | none | ? | ? | ? | ? | ? | ? | yes | 2026-12-13 |
| openai/whisper-base.en | Microsoft Foundry / Azure Mac… | openai-whisper-base.en (versi… | REST, SDK | none | ? | ? | ? | Customer-chosen Azure region (not check… | Customer-hosted deployment; not checked | Not checked | yes | 2026-12-13 |
| openai/whisper-large | Amazon SageMaker JumpStart (s… | huggingface-asr-whisper-large | REST, SDK | none | ? | ? | ? | Customer-chosen AWS region (manifest re… | Runs inside the customer's account; spe… | n/a (customer-hosted; no provider d… | yes | 2026-12-13 |
| openai/whisper-large | Microsoft Foundry / Azure Mac… | openai--whisper-large (versio… | REST, SDK | none | ? | ? | ? | Customer-chosen Azure region (not check… | Customer-hosted deployment; not checked | Not checked | yes | 2026-12-13 |
| openai/whisper-large-v2 | OpenAI | whisper-1 | REST, SDK | none | 0.36 | ? | ? | US and EU processing. Data residency ne… | No abuse-monitoring retention; ZDR elig… | No (API default) | yes | 2026-12-12 |
| openai/whisper-large-v2 | Microsoft Foundry (Azure Open… | whisper | REST | none | ? | ? | ? | ? | ? | ? | yes | 2026-12-12 |
| openai/whisper-large-v2 | Microsoft Azure AI Speech (ba… | base model displayName '20240… | REST | none | ? | ? | ? | Subset of batch regions | Customer storage / timeToLive | ? | yes | 2026-12-12 |
| openai/whisper-large-v2 | OpenAI (developer's own API) | whisper-1 | REST, SDK | none | 0.36 | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| openai/whisper-large-v2 | Replicate (openai/whisper, la… | openai/whisper:e39e354773466b… | REST, SDK | none | ? | ? | ? | ? | API predictions: inputs, outputs, outpu… | Replicate Terms s5.2 license Custom… | unknown | 2026-12-13 |
| openai/whisper-large-v2 | Amazon SageMaker JumpStart (s… | huggingface-asr-whisper-large… | REST, SDK | none | ? | ? | ? | Customer-selected AWS region (JumpStart… | Runs in customer account (no third-part… | n/a (customer-controlled) | unknown | 2026-12-13 |
| openai/whisper-large-v3 | Groq | whisper-large-v3 | REST, SDK | none | 0.111 | ? | ? | Retained customer data (logs, batch fil… | Not retained by default; inputs/outputs… | Not Independently Verified: Groq's… | unknown | 2026-12-12 |
| openai/whisper-large-v3 | fal.ai | fal-ai/whisper | REST, SDK | none | ? | ? | ? | ? | fal docs: request inputs and outputs ar… | Not stated in fal Privacy Policy (l… | unknown | 2026-12-12 |
| openai/whisper-large-v3 | fal.ai (Wizper - fal-optimize… | fal-ai/wizper | REST, SDK | none | ? | ? | ? | ? | fal docs: request inputs and outputs ar… | Not stated in fal Privacy Policy (l… | unknown | 2026-12-12 |
| openai/whisper-large-v3 | Replicate (openai/whisper, no… | openai/whisper (runs large-v3… | REST, SDK | none | ? | ? | ? | ? | API predictions: inputs, outputs, outpu… | Replicate Terms s5.2 license Custom… | unknown | 2026-12-13 |
| openai/whisper-large-v3 | Replicate (vaibhavs10/incredi… | vaibhavs10/incredibly-fast-wh… | REST, SDK | none | ? | ? | ? | ? | API predictions: inputs, outputs, outpu… | Replicate Terms s5.2 license Custom… | unknown | 2026-12-12 |
| openai/whisper-large-v3 | Replicate (victor-upmeet/whis… | victor-upmeet/whisperx | REST, SDK | none | ? | ? | 'a few hours' (README) | ? | API predictions: inputs, outputs, outpu… | Replicate Terms s5.2 license Custom… | unknown | 2026-12-13 |
| openai/whisper-large-v3 | DeepInfra | openai/whisper-large-v3 | REST | ? | 0.027 | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| openai/whisper-large-v3 | Hugging Face (hf-inference se… | openai/whisper-large-v3 | REST, SDK | none | ? | ? | ? | ? | HF Inference Providers: HF does not sto… | HF: 'does not store any user data f… | yes | 2026-12-12 |
| openai/whisper-large-v3 | Lemonfox.ai | (single model; no model param… | REST | none | 0.1667 | ? | ? | Global by default; EU-only processing v… | 'All data is deleted immediately after… | ? | unknown | 2026-12-12 |
| openai/whisper-large-v3 | NVIDIA API Catalog (build.nvi… | openai/whisper-large-v3 | gRPC, REST | none | ? | ? | ? | ? | NVIDIA API Trial ToS (v. 2025-09-19) s2… | NVIDIA API Trial ToS s3.3(iv): NVID… | unknown | 2026-12-13 |
| openai/whisper-large-v3 | OVHcloud AI Endpoints | whisper-large-v3 | REST | none | 0.1626 | ? | 3 h | Vendor statement: AI Endpoints are 'hos… | Vendor statement: zero data retention,… | Vendor statement: 'Your data is nev… | unknown | 2026-12-13 |
| openai/whisper-large-v3 | Baseten (dedicated deployment… | openai/whisper-large-v3 (libr… | REST, WebSocket | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-12 |
| openai/whisper-large-v3 | Amazon SageMaker JumpStart (s… | huggingface-asr-whisper-large… | REST, SDK | none | ? | ? | ? | Customer-selected AWS region (JumpStart… | Runs in customer account (no third-part… | n/a (customer-controlled) | unknown | 2026-12-12 |
| openai/whisper-large-v3 | Microsoft Foundry (managed co… | openai-whisper-large-v3 (vers… | REST | none | ? | ? | ? | Customer-selected Azure region | Customer-controlled deployment | n/a | unknown | 2026-12-12 |
| openai/whisper-large-v3-turbo | Groq | whisper-large-v3-turbo | REST, SDK | none | 0.04 | ? | ? | Retained customer data (logs, batch fil… | Not retained by default; up to 30-day r… | Not Independently Verified: Groq's… | unknown | 2026-12-12 |
| openai/whisper-large-v3-turbo | Cloudflare Workers AI | @cf/openai/whisper-large-v3-t… | REST, SDK | none | 0.0308 | ? | ? | ? | Zero data retention for standard infere… | Cloudflare does not use Customer Co… | yes | 2026-12-12 |
| openai/whisper-large-v3-turbo | DeepInfra | openai/whisper-large-v3-turbo | REST | ? | ? | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| openai/whisper-large-v3-turbo | Hugging Face (hf-inference se… | openai/whisper-large-v3-turbo | REST, SDK | none | ? | ? | ? | ? | HF Inference Providers: HF does not sto… | HF: 'does not store any user data f… | yes | 2026-12-12 |
| openai/whisper-large-v3-turbo | Prime Intellect | openai/whisper-large-v3-turbo | REST | ? | ? | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| openai/whisper-large-v3-turbo | OVHcloud AI Endpoints | whisper-large-v3-turbo | REST | none | 0.05087 | ? | 3 h | Vendor statement: AI Endpoints are 'hos… | Vendor statement: zero data retention,… | Vendor statement: 'Your data is nev… | unknown | 2026-12-13 |
| openai/whisper-large-v3-turbo | Amazon SageMaker JumpStart (s… | huggingface-asr-whisper-large… | REST, SDK | none | ? | ? | ? | Customer-selected AWS region | Customer-controlled | n/a | unknown | 2026-12-12 |
| openai/whisper-large-v3-turbo | Amazon Bedrock Marketplace | Whisper Large V3 Turbo (marke… | REST, SDK | none | ? | ? | ? | Customer-selected AWS region | ? | ? | unknown | 2026-12-12 |
| openai/whisper-large-v3-turbo | Telnyx | openai/whisper-large-v3-turbo | ? | ? | 0.9 | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| openai/whisper-medium | Amazon SageMaker JumpStart (s… | huggingface-asr-whisper-medium | REST, SDK | none | ? | ? | ? | Customer-chosen AWS region (manifest re… | Runs inside the customer's account; spe… | n/a (customer-hosted; no provider d… | yes | 2026-12-13 |
| openai/whisper-medium | Microsoft Foundry / Azure Mac… | openai-whisper-medium (versio… | REST, SDK | none | ? | ? | ? | Customer-chosen Azure region (not check… | Customer-hosted deployment; not checked | Not checked | yes | 2026-12-13 |
| openai/whisper-medium | Replicate (openai/whisper leg… | openai/whisper:30414ee7c4fffc… | REST | none | ? | ? | ? | ? | ? | ? | yes | 2026-12-13 |
| openai/whisper-medium.en | Microsoft Foundry / Azure Mac… | openai-whisper-medium.en (ver… | REST, SDK | none | ? | ? | ? | Customer-chosen Azure region (not check… | Customer-hosted deployment; not checked | Not checked | yes | 2026-12-13 |
| openai/whisper-small.en | Microsoft Foundry / Azure Mac… | openai-whisper-small.en (vers… | REST, SDK | none | ? | ? | ? | Customer-chosen Azure region (not check… | Customer-hosted deployment; not checked | Not checked | yes | 2026-12-13 |
| openai/whisper-tiny | Amazon SageMaker JumpStart (s… | huggingface-asr-whisper-tiny | REST, SDK | none | ? | ? | ? | Customer-chosen AWS region (manifest re… | Runs inside the customer's account; spe… | n/a (customer-hosted; no provider d… | yes | 2026-12-13 |
| openai/whisper-tiny | Microsoft Foundry / Azure Mac… | openai-whisper-tiny (version… | REST, SDK | none | ? | ? | ? | Customer-chosen Azure region (not check… | Customer-hosted deployment; not checked | Not checked | yes | 2026-12-13 |
| openai/whisper-tiny | Replicate (openai/whisper leg… | openai/whisper:30414ee7c4fffc… | REST | none | ? | ? | ? | ? | ? | ? | yes | 2026-12-13 |
| openai/whisper-tiny.en | Cloudflare Workers AI (retire… | @cf/openai/whisper-tiny-en | REST, SDK | none | ? | ? | ? | ? | Zero data retention | Not used for training | n/a | 2026-12-13 |
| polyai/dialog-owl-1.0 | PolyAI | dialog-owl-1.0 (as sent by Co… | WebSocket | native | ? | ? | ? | Coval lists Region US; PolyAI's own sta… | Unknown - poly.ai and docs.poly.ai retu… | Unknown - poly.ai and docs.poly.ai… | unknown | 2026-12-14 |
| reson8/resonant-1 | Reson8 | resonant-1 | REST | none | ? | ? | 12 h (413 audio_too_lon… | EU by default: api.reson8.dev is proces… | 'Zero audio retention' (audio processed… | Never used to train models ('your a… | yes | 2026-12-13 |
| reson8/resonant-1 | Reson8 | resonant-1 | WebSocket | native | ? | ? | No hard session limit;… | EU by default: api.reson8.dev is proces… | 'Zero audio retention' (audio processed… | Never used to train models ('your a… | yes | 2026-12-13 |
| reson8/resonant-1 | Reson8 | resonant-1 | WebSocket | native | ? | ? | No hard session limit;… | EU by default: api.reson8.dev is proces… | 'Zero audio retention' (audio processed… | Never used to train models ('your a… | yes | 2026-12-13 |
| reson8/rumble-2 | Reson8 | rumble-2 | REST | none | 0.173 | ? | 12 h (413 audio_too_lon… | EU by default: api.reson8.dev is proces… | 'Zero audio retention' (audio processed… | Never used to train models ('your a… | yes | 2026-12-13 |
| reson8/rumble-2 | Reson8 | rumble-2 | WebSocket | native | ? | 0.26 | No hard session limit;… | EU by default: api.reson8.dev is proces… | 'Zero audio retention' (audio processed… | Never used to train models ('your a… | yes | 2026-12-13 |
| reson8/rumble-2 | Reson8 | rumble-2 | WebSocket | native | ? | 0.26 | No hard session limit;… | EU by default: api.reson8.dev is proces… | 'Zero audio retention' (audio processed… | Never used to train models ('your a… | yes | 2026-12-13 |
| rtzr/whisper | RTZR STT OpenAPI (ReturnZero… | whisper | REST, WebSocket, gR… | native | 0.7544 | 0.7544 | 4 h per file (batch) | Korea (provider); processing region not… | Batch results kept 3 days for retrieval… | Not Independently Verified | yes | 2026-12-13 |
| rtzr/sommers | RTZR STT OpenAPI (ReturnZero… | sommers (batch) / sommers_ko,… | REST, WebSocket, gR… | native | 0.7544 | 0.7544 | 4 h per file (batch) | Korea (provider); processing region not… | Batch results kept 3 days for retrieval… | Not Independently Verified | yes | 2026-12-13 |
| rev/reverb | Rev.ai | transcriber=machine | REST, WebSocket, SDK | native | 0.2 | ? | 17 h | Not verified | delete_after_seconds job option (auto-d… | Not verified | yes | 2026-12-12 |
| rev/fusion | Rev AI | transcriber="fusion" (POST /s… | REST, SDK | none | ? | ? | 17 h (async API general… | Not stated for fusion. Default host api… | Rev AI async jobs retained up to a maxi… | rev.ai/security: 'We never use your… | yes | 2026-12-13 |
| reverie/stt | Reverie (RevUp) | stt_file / stt_batch / stt_st… | REST, WebSocket | native | ? | ? | ? | India (provider); not stated | Not Independently Verified | Not Independently Verified | yes | 2026-12-13 |
| rime/stt | Rime | none (service selects the rec… | WebSocket, gRPC, SDK | native | ? | 0.12 | 120 s per stream; 524 s… | ? | ? | ? | yes | 2026-12-14 |
| saidwire/saidwire-en-2026-10-30 | Saidwire | saidwire-en | WebSocket, REST, SDK | native | 0.25 | 0.25 | 60 min per file; 4 h pe… | United States (US East, two servers wit… | Audio processed in memory and never sto… | No training on customer data (vendo… | yes | 2026-12-14 |
| smallest/pulse-pro | Smallest AI (Waves API) | pulse-pro | REST | none | ? | ? | 24 h | Auto-routed by proximity; region-pinned… | WS10 audit (C-10): Pay-as-you-go and ot… | Not Independently Verified | yes | 2026-12-13 |
| smallest/pulse | Smallest AI (Waves API) | pulse | REST, WebSocket, SDK | native | 0.18 | 0.24 | 24 h per transcription | Auto-routed by proximity; region-pinned… | WS10 audit (C-10): Pay-as-you-go and ot… | Not Independently Verified | yes | 2026-12-13 |
| soniox/stt-async-v5 | Soniox | stt-async-v5 (deprecated; rem… | REST | none | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| soniox/stt-async-v6 | Soniox | stt-async-v6 | REST, SDK | none | 0.1 | ? | 5 h | US, EU, Japan, India (separate domains;… | Real-time: not stored unless requested;… | Never used to improve Soniox models… | yes | 2026-12-12 |
| soniox/stt-rt-v4 | Soniox | stt-rt-v4 | WebSocket, SDK | native | ? | 0.12 | Up to 300 minutes of au… | US, EU, Japan, India regional endpoints… | Soniox 'does not store your audio or tr… | Never used to train or improve Soni… | yes | 2026-12-13 |
| soniox/stt-rt-v4 | Inworld AI (STT API router) | soniox/stt-rt-v4 | WebSocket | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| soniox/stt-rt-v5 | Soniox | stt-rt-v5 | WebSocket, SDK | native | ? | 0.12 | Up to 300 minutes of au… | US, EU, Japan, India regional endpoints… | Soniox 'does not store your audio or tr… | Never used to train or improve Soni… | yes | 2026-12-13 |
| soniox/stt-rt-v6 | Soniox | stt-rt-v6 | WebSocket, SDK | native | ? | 0.12 | 5 h session | US, EU, Japan, India (separate domains;… | Real-time: not stored unless requested;… | Never used to improve Soniox models… | yes | 2026-12-12 |
| speechmatics/enhanced | Speechmatics (SaaS) | enhanced | REST, WebSocket, SDK | native | 0.75 | 0.8 | Realtime session max 48… | EU1 (Europe), US1 (USA), AU1 (Australia… | Batch: audio, transcripts, config store… | Opt-in only: opting in to model tra… | yes | 2026-12-12 |
| speechmatics/enhanced | Speechmatics | model: 'enhanced' (other mode… | REST, WebSocket, SDK | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| speechmatics/linden-1 | Speechmatics (SaaS) | linden-1 | REST, WebSocket, SDK | native | ? | 0.3 | Realtime session max 48… | EU1 (Europe), US1 (USA), AU1 (Australia… | Batch: audio, transcripts, config store… | Opt-in only: opting in to model tra… | yes | 2026-12-12 |
| speechmatics/melia-1 | Speechmatics (SaaS) | melia-1 | REST, WebSocket, SDK | native | 0.24 | 0.4 | Realtime session max 48… | EU1 (Europe), US1 (USA), AU1 (Australia… | Batch: audio, transcripts, config store… | Opt-in only: opting in to model tra… | yes | 2026-12-12 |
| speechmatics/oak-1 | Speechmatics (SaaS) | oak-1 | REST, WebSocket, SDK | native | 0.3 | 0.46 | Realtime session max 48… | EU1 (Europe), US1 (USA), AU1 (Australia… | Batch: audio, transcripts, config store… | Opt-in only: opting in to model tra… | yes | 2026-12-12 |
| speechmatics/standard | Speechmatics (SaaS) | standard | REST, WebSocket, SDK | native | 0.45 | 0.45 | Realtime session max 48… | EU1 (Europe), US1 (USA), AU1 (Australia… | Batch: audio, transcripts, config store… | Opt-in only: opting in to model tra… | yes | 2026-12-12 |
| speechmatics/standard | Speechmatics | model: 'standard' (default wh… | REST, WebSocket, SDK | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| sprag/rhythm | Sprag | rhythm | REST, WebSocket | native | 0.075 | 0.09375 | ? | ? | ? | ? | yes | 2026-12-14 |
| stepfun/stepaudio-2.5-asr | StepFun Open Platform (intern… | stepaudio-2.5-asr | REST, SSE | simulated | 0.05 | ? | ? | International platform api.stepfun.ai (… | Not stated for API content. The User Pr… | WS10 audit (C-23): the Terms of Ser… | yes | 2026-12-13 |
| stepfun/stepaudio-2.5-asr | StepFun Open Platform (intern… | stepaudio-2.5-asr-stream | WebSocket | native | ? | 0.4 | ? | International platform api.stepfun.ai (… | Not stated for API content. The User Pr… | WS10 audit (C-23): the Terms of Ser… | yes | 2026-12-13 |
| stepfun/stepaudio-3-asr-max | StepFun Open Platform (intern… | stepaudio-3-asr-max | REST, SSE | simulated | 0.6 | ? | ? | International platform api.stepfun.ai (… | Not stated for API content. The User Pr… | WS10 audit (C-23): the Terms of Ser… | yes | 2026-12-13 |
| tencent/16k_multi_lang | Tencent Cloud ASR (internatio… | 16k_multi_lang | REST, WebSocket, SDK | native | 1.8 | 2.0 | 5 h (URL) (WS10, C-18) | International endpoint asr.intl.tencent… | Recording tasks/results valid 24 h; see… | Not Independently Verified | yes | 2026-12-13 |
| tencent/16k_zh_large | Tencent Cloud ASR (internatio… | 16k_zh_large | REST, WebSocket, SDK | native | 1.8 | 2.0 | 5 h | International endpoint asr.intl.tencent… | Recording tasks/results valid 24 h; see… | Not Independently Verified | yes | 2026-12-13 |
| voicegain/kappa | Voicegain | kappa | WebSocket | native | ? | 0.72 | ? | ? | ? | ? | yes | 2026-12-12 |
| voicegain/omega | Voicegain | omega (lowercase inferred; se… | REST | none | 0.72 | ? | ? | ? | ? | ? | yes | 2026-12-12 |
| yoob/yoob-asr-turbo-v1 | Yoob | yoob-asr-turbo-v1 | REST, WebSocket, SDK | native | 0.15 | 0.4 | 60 min per file; 60 min… | ? | ? | ? | yes | 2026-12-14 |
| zai/glm-asr-2512 | Z.ai (international platform) | glm-asr-2512 | REST, SSE (stream=t… | simulated | 0.144 | ? | 30 s per request | Services 'generally provided from Singa… | API inputs and outputs retained 'only t… | API End User Content is not used to… | yes | 2026-12-13 |
| zoom/zoom-scribe-en | Zoom (Scribe API) | zoom-scribe-en | REST, WebSocket | native | ? | ? | 2 h per file (Fast and… | Not verified | Not verified | Not verified | unknown | 2026-12-13 |
| zoom/zoom-scribe-en | Zoom (Scribe API, Zoom AI Ser… | zoom-scribe-en | REST, WebSocket | native | 0.15 | 0.25 | 2 h per file (Fast, Bat… | Not stated for the cloud API; Zoom AI O… | Not stated for AI Services (Batch outpu… | Not stated for AI Services. The gen… | yes | 2026-12-13 |
| zoom/zoom-scribe-en-pro | Zoom (Scribe API) | zoom-scribe-en-pro | REST, WebSocket | native | ? | ? | 2 h per file (Fast and… | Not verified | Not verified | Not verified | unknown | 2026-12-13 |
| zoom/zoom-scribe-en-pro | Zoom (Scribe API, Zoom AI Ser… | zoom-scribe-en-pro | REST, WebSocket | native | 0.3 | 0.4 | 2 h per file (Fast, Bat… | Not stated for the cloud API. Zoom AI O… | Not stated for AI Services. Batch trans… | Not stated for AI Services. Zoom Pr… | yes | 2026-12-13 |
| zoom/zoom-scribe-en-pro-v2.1 | Zoom (Scribe API, Zoom Build… | zoom-scribe-en-pro | REST, WebSocket | native | 0.3 | 0.4 | 2 h per file (Fast, Bat… | Not stated for the cloud API. zoom.ai:… | Not stated. The Scribe docs and zoom.ai… | Not stated. No Scribe- or AI-Servic… | yes | 2026-12-13 |
| zoom/zoom-scribe-multilingual | Zoom (Scribe API) | zoom-scribe-multilingual | REST, WebSocket | native | ? | ? | 2 h per file (Fast and… | Not verified | Not verified | Not verified | unknown | 2026-12-13 |
| zoom/zoom-scribe-multilingual | Zoom (Scribe API, Zoom AI Ser… | zoom-scribe-multilingual | REST, WebSocket | native | 0.3 | 0.4 | 2 h per file; 120 min p… | Not stated | Not stated for AI Services | Not stated for AI Services. The gen… | yes | 2026-12-13 |
| zoom/scribe_v1 | Zoom (Scribe API, Fast mode),… | (none - config.model omitted;… | REST | none | ? | ? | 2 h per file (current F… | Not stated | Not stated | Not stated | yes | 2026-12-13 |
| openmoss/moss-transcribe-diarize-pro | MOSI.AI MOSS API (platform.mo… | moss-transcribe-diarize-pro (… | REST, SSE | none | 0.2994 | ? | 60 min | API host api.mosi.cn; operator MOSI.AI… | No specific retention period published… | Privacy policy (effective 2026-06-1… | yes | 2026-12-13 |
| openai/gpt-4o-transcribe-diarize | OpenAI | gpt-4o-transcribe-diarize | REST, SDK | none | 0.36 | ? | ? | Not listed in data-residency model table | No abuse-monitoring retention on /v1/au… | No (API default) | yes | 2026-12-12 |
| openai/gpt-4o-transcribe-diarize | Microsoft Foundry (Azure Open… | gpt-4o-transcribe-diarize (20… | REST | none | ? | ? | ? | ? | ? | ? | yes | 2026-12-12 |
| alibaba/qwen3.5-omni-flash | Alibaba Cloud Model Studio (D… | qwen3.5-omni-flash | REST, SDK | none | 0.0756 | ? | 3 h audio per request (… | Singapore (International scope) and Chi… | Model Studio 'stores data generated fro… | Not used: 'will never use your data… | yes | 2026-12-13 |
| qwen/qwen3-asr-0.6b | DeepInfra | Qwen/Qwen3-ASR-0.6B | REST | ? | ? | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| qwen/qwen3-asr-0.6b | Prime Intellect | qwen/qwen3-asr-0.6b | REST | ? | ? | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| qwen/qwen3-asr-1.7b | DeepInfra | Qwen/Qwen3-ASR-1.7B | REST | ? | ? | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| qwen/qwen3-asr-1.7b | Prime Intellect | qwen/qwen3-asr-1.7b | REST | ? | ? | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| qwen/qwen3-asr-1.7b | Baseten (dedicated deployment) | Qwen/Qwen3-ASR-1.7B (library… | WebSocket, REST | native | ? | ? | ? | ? | ? | ? | unknown | 2026-12-12 |
| qwen/qwen3-asr-1.7b | Amazon SageMaker JumpStart (s… | huggingface-asr-qwen3-asr-1-7b | REST, SDK | none | ? | ? | ? | Customer-selected AWS region | Customer-controlled | n/a | unknown | 2026-12-12 |
| amazon/nova-2-pro | Amazon Bedrock | us.amazon.nova-2-pro-preview-… | REST, SDK | none | ? | ? | ? | Global cross-region inference and Geo/i… | ? | ? | n/a | 2026-12-14 |
| google/gemini-2.0-flash | Google Gemini API (Google AI… | gemini-2.0-flash | REST, SDK | none | 0.085 | ? | 9.5 h of audio per prom… | ? | Current Gemini API terms (effective 202… | 2025 pricing page: 'Used to improve… | n/a | 2026-12-13 |
| google/gemini-2.0-flash | Google Cloud Gemini platform… | gemini-2.0-flash | REST, gRPC, SDK | none | ? | ? | ? | ? | ? | ? | n/a | 2026-12-13 |
| google/gemini-2.5-flash | Google Gemini API (Google AI… | gemini-2.5-flash | REST, SDK | none | ? | ? | 9.5 h per prompt (Gemin… | No residency control on the Gemini API | Paid: limited-period abuse-monitoring l… | Unpaid: used to improve products (h… | yes | 2026-12-13 |
| google/gemini-2.5-flash | Google Cloud Gemini platform… | gemini-2.5-flash | REST, gRPC, SDK | none | 0.141 | ? | Approximately 8.4 h or… | global plus US, Canada, South America,… | Abuse-monitoring prompt logging may app… | Google Cloud training restriction:… | yes | 2026-12-13 |
| google/gemini-2.5-flash-lite | Google Gemini API (Google AI… | gemini-2.5-flash-lite | REST, SDK | none | 0.039 | ? | 9.5 h per prompt (Gemin… | No residency control on the Gemini API | Paid: limited-period abuse-monitoring l… | Free tier: 'Used to improve our pro… | yes | 2026-12-13 |
| google/gemini-2.5-flash-lite | Google Cloud Gemini platform… | gemini-2.5-flash-lite | REST, gRPC, SDK | none | 0.039 | ? | Approximately 8.4 h or… | global; US (us-central1, us-east1, us-e… | Abuse-monitoring prompt logging may app… | Google Cloud training restriction:… | yes | 2026-12-13 |
| google/gemini-2.5-pro | Google Gemini API (Google AI… | gemini-2.5-pro | REST, SDK | none | ? | ? | 9.5 h per prompt (Gemin… | Gemini API available-regions rules appl… | Paid Services: prompts and responses ar… | Unpaid quota: used to improve Googl… | yes | 2026-12-13 |
| google/gemini-2.5-pro | Google Cloud Gemini platform… | gemini-2.5-pro | REST, gRPC, SDK | none | 0.249 | ? | Approximately 8.4 h or… | global; US (us-central1, us-east1, us-e… | Prompt logging for abuse monitoring may… | Google Cloud training restriction:… | yes | 2026-12-13 |
| google/gemini-3-flash-preview | Google Gemini API (Google AI… | gemini-3-flash-preview | REST, SDK | none | 0.147 | ? | 9.5 h per prompt (Gemin… | No residency control on the Gemini API | Paid: limited-period abuse-monitoring l… | Free tier: used to improve products… | yes | 2026-12-13 |
| google/gemini-3-flash-preview | Google Cloud Gemini platform… | gemini-3-flash-preview | REST, gRPC, SDK | none | 0.147 | ? | Approximately 8.4 h or… | global only, so no regional residency | Abuse-monitoring prompt logging may app… | Google Cloud training restriction a… | yes | 2026-12-13 |
| google/gemini-3-pro | Google Gemini API (Google AI… | gemini-3-pro-preview | REST, SDK | none | ? | ? | 9.5 h per prompt (Gemin… | No residency control on the Gemini API.… | Paid Services: limited-period logging f… | Unpaid: used to improve products (h… | yes | 2026-12-13 |
| google/gemini-3.1-flash-lite | Google Gemini API (Google AI… | gemini-3.1-flash-lite | REST, SDK | none | 0.073 | ? | 9.5 h per prompt (Gemin… | No residency control on the Gemini API.… | Paid: prompts and responses logged for… | Free tier: 'Used to improve our pro… | yes | 2026-12-13 |
| google/gemini-3.1-flash-lite | Google Cloud Gemini platform… | gemini-3.1-flash-lite | REST, gRPC, SDK | none | 0.073 | ? | Approximately 8.4 h or… | global, or multi-region us / eu with ML… | Abuse-monitoring prompt logging may app… | Google Cloud training restriction:… | yes | 2026-12-13 |
| google/gemini-3.1-pro-preview | Google Gemini API (Google AI… | gemini-3.1-pro-preview | REST, SDK | none | 0.356 | ? | 9.5 h per prompt (Gemin… | No residency control on the Gemini API.… | Paid Services: prompts and responses lo… | Paid: not used to improve products… | yes | 2026-12-13 |
| google/gemini-3.1-pro-preview | Google Cloud Gemini platform… | gemini-3.1-pro-preview | REST, gRPC, SDK | none | 0.356 | ? | Approximately 8.4 h or… | global only, so no regional data reside… | Prompt logging for abuse monitoring may… | Google Cloud training restriction a… | yes | 2026-12-13 |
| google/gemini-3.6 | Google Gemini API (Google AI… | gemini-3.6-flash | REST, SDK | none | 0.126 | ? | 9.5 h of audio per prom… | Paid-service data 'may be stored transi… | Paid Services: prompts and responses ar… | Free tier: content is used to impro… | yes | 2026-12-13 |
| google/gemini-3.6 | Google Cloud Gemini platform… | gemini-3.6-flash | REST, gRPC, SDK | none | ? | ? | About 8.4 h of audio, o… | global; us and eu multi-regions (ML pro… | ? | ? | yes | 2026-12-13 |
| ibm-granite/granite-speech-4.1-2b | Replicate (ibm-granite offici… | ibm-granite/granite-speech-4.… | REST, SDK | none | ? | ? | ? | ? | API predictions: inputs, outputs, outpu… | Replicate Terms s5.2 license Custom… | unknown | 2026-12-13 |
| ibm-granite/granite-speech-3.3-8b | Replicate (official model ibm… | ibm-granite/granite-speech-3.… | REST, SDK | none | 0.05 | ? | ? | ? | API predictions: inputs, outputs, outpu… | ? | yes | 2026-12-13 |
| liquidai/lfm3-audio-2b | Liquid AI (Liquid API / Liqui… | lfm3-audio-2b | REST, SDK | none | 0.1 | ? | 'a few minutes of audio… | ? | Paid model endpoints are zero-data-rete… | ZDR (paid) endpoints: not used to t… | yes | 2026-12-13 |
| liquidai/lfm3-omni-2b | Liquid AI (Liquid API / Liqui… | lfm3-omni-2b | REST, SDK | none | 0.1 | ? | 'a few minutes of audio… | ? | Paid model endpoints are zero-data-rete… | ZDR (paid) endpoints: not used to t… | yes | 2026-12-13 |
| microsoft/azure-llm-speech | Microsoft Azure AI Speech (Fo… | enhancedMode.enabled=true (ta… | REST, SDK | none | 0.36 | ? | <5 h | Subset of Speech regions (LLM speech re… | No data trace (fast transcription polic… | Not stated on page | yes | 2026-12-12 |
| microsoft/phi-4-multimodal-instruct | Microsoft Foundry (Serverless… | Phi-4-multimodal-instruct (ve… | REST, SDK | none | ? | ? | ? | Serverless: processed within the deploy… | Serverless: Microsoft is the data proce… | Serverless: Microsoft does not use… | unknown | 2026-12-13 |
| mistralai/voxtral-mini-3b-2507 | DeepInfra | mistralai/Voxtral-Mini-3B-2507 | ? | ? | 0.06 | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-13 |
| mistralai/voxtral-small-24b-2507 | Mistral AI (La Plateforme / S… | voxtral-small-2507 | REST, WebSocket, SDK | none | 0.24 | ? | ? | Global endpoint api.mistral.ai (no loca… | ZDR available on pay-as-you-go for /v1/… | WS10 audit (finding WS01B-C-02): tr… | yes | 2026-12-13 |
| mistralai/voxtral-small-24b-2507 | OpenRouter -> Mistral (develo… | mistralai/voxtral-small-24b-2… | REST, SDK | none | ? | ? | ? | ? | OpenRouter endpoint tag 'zdr' (zero dat… | ? | unknown | 2026-12-12 |
| mistralai/voxtral-small-24b-2507 | DeepInfra | mistralai/Voxtral-Small-24B-2… | ? | ? | 0.18 | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-13 |
| mistralai/voxtral-small-24b-2507 | Mistral (developer's own API) | voxtral-small-2507 | ? | none | 0.24 | ? | ? | ? | ? | ? | unknown | 2026-12-13 |
| nvidia/canary-qwen-2.5b | Replicate (nvidia/canary-qwen… | nvidia/canary-qwen-2.5b:afba7… | REST, SDK | none | ? | ? | ? | ? | API predictions: inputs, outputs, outpu… | Replicate Terms s5.2 license Custom… | unknown | 2026-12-13 |
| nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | DeepInfra | nvidia/NVIDIA-Nemotron-3.5-Tr… | REST | ? | 0.12 | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | Prime Intellect | nvidia/nemotron-3.5-transcribe | REST | ? | ? | ? | ? | ? | Not Independently Verified (host site b… | Not Independently Verified (host si… | unknown | 2026-12-12 |
| nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | Hugging Face Inference Provid… | nvidia/NVIDIA-Nemotron-3.5-Tr… | REST, SDK | none | ? | ? | ? | ? | HF Inference Providers: HF does not sto… | HF: 'does not store any user data f… | yes | 2026-12-13 |
| nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | NVIDIA API Catalog (build.nvi… | nvidia/nemotron-transcribe | REST | none | ? | ? | Up to 1 hour recordings… | ? | NVIDIA API Trial ToS (v. 2025-09-19) s2… | NVIDIA API Trial ToS s3.3(iv): NVID… | unknown | 2026-12-13 |
| openmoss-team/moss-transcribe-diarize | Baseten (dedicated deployment) | OpenMOSS-Team/MOSS-Transcribe… | REST | none | ? | ? | 90 min | ? | ? | ? | unknown | 2026-12-12 |
| trelis/streaming-transcription-1 | Trelis (api.trelis.com) | streaming-transcription-1 (pi… | WebSocket, REST | native | ? | 0.05 | HTTP: 28 s synchronous;… | ? | Zero data retention: 'streamed audio an… | no | yes | 2026-12-13 |
| pyannoteai/live-1 | pyannoteAI | live-1 | REST (stream creati… | native | ? | ? | 5 h per stream | Streaming always processed in the EEA (… | Stream audio never stored (data-retenti… | Not used for training (vendor state… | unknown | 2026-12-13 |
| pyannoteai/precision-2 | pyannoteAI | precision-2 | REST | none | ? | ? | ? | Batch jobs: 'Any region' by default (ma… | Job outputs kept 24 h after completion;… | Not used for training (vendor state… | unknown | 2026-12-13 |
| pyannoteai/precision-3 | pyannoteAI | precision-3 | REST | none | 0.121 | ? | ? | Batch jobs: 'Any region' by default (ma… | Job outputs kept 24 h after completion;… | Not used for training (vendor state… | unknown | 2026-12-13 |
| pyannote/speaker-diarization-community-1 | pyannoteAI | community-1 | REST | none | ? | ? | ? | Batch jobs: 'Any region' by default (ma… | Job outputs kept 24 h after completion;… | Not used for training (vendor state… | unknown | 2026-12-13 |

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

### Scored effective prices vs catalogue route fields

*Generated by `scripts/build_matrices.py` from `data/scoring/tables/price-cloud-{batch,stream}.d/` and the catalogue route fields (catalog generated 2026-12-14). Free text is shortened; full values are in the CSV and the catalog.* 109 priced models; 38 differ from the cheapest catalogue route field. The scored price (effective pay-as-you-go list price per audio hour, with word timestamps where the model offers them and any diarization surcharge; wiring decisions W17–W23) is authoritative; a catalogue route field can be stale or exclude a surcharge (W24).

| Model id | Scored batch $/h | Catalogue min batch $/h | Scored stream $/h | Catalogue min stream $/h | Differs | Word timestamps |
|---|---|---|---|---|---|---|
| advanced-media/amivoice-api | 0.6141 | 0.6141 | 0.9212 | 0.9212 | - | yes/see note |
| aircaps/aircaps-live-1 | ? | ? | 0.2 | 0.2 | - | yes/see note |
| alebex/alebex-stt-realtime | ? | ? | 0.12 | 0.12 | - | yes/see note |
| alibaba/fun-asr | 0.126 | 0.126 | 0.324 | 0.324 | - | yes/see note |
| alibaba/fun-asr-realtime-2026-02-28 | 0.1692 | ? | 0.1692 | 0.1692 | batch | yes/see note |
| alibaba/paraformer-v2 | 0.0432 | 0.0432 | 0.126 | 0.126 | - | yes/see note |
| alibaba/qwen-audio-3.0-asr-flash | 0.126 | 0.126 | 0.324 | 0.324 | - | yes/see note |
| alibaba/qwen3-asr-flash | 0.126 | 0.126 | ? | ? | - | yes/see note |
| alibaba/qwen3-asr-flash-realtime | ? | ? | 0.324 | 0.324 | - | yes/see note |
| amazon/transcribe | 0.36 | 0.36 | 0.6 | 0.6 | - | yes/see note |
| assemblyai/assemblyai-stt-3-7 | 0.23 | 0.21 | ? | ? | batch | yes/see note |
| assemblyai/assemblyai-stt-3-7-realtime | ? | ? | 0.42 | 0.3 | stream | yes/see note |
| assemblyai/assemblyai-stt-3-7-realtime-agent | ? | ? | 0.57 | 0.45 | stream | yes/see note |
| assemblyai/universal-2 | 0.17 | 0.15 | ? | ? | batch | yes/see note |
| assemblyai/universal-3-5-pro | 0.275 | 0.21 | ? | ? | batch | yes/see note |
| assemblyai/universal-3-6-pro | 0.3 | ? | 0.57 | 0.45 | batch, stream | yes/see note |
| assemblyai/universal-3-pro | 0.23 | 0.21 | ? | ? | batch | yes/see note |
| assemblyai/universal-streaming-english | ? | ? | 0.27 | 0.15 | stream | yes/see note |
| bytedance/doubao-asr | 0.3443 | 0.3443 | 0.6736 | 0.6736 | - | yes/see note |
| bytedance/seed-asr-2.0 | 0.12 | 0.1197 | 0.15 | 0.1497 | - | yes/see note |
| cartesia/ink-2 | ? | ? | 0.702 | 0.4 | stream | yes/see note |
| cartesia/ink-preview | ? | ? | 0.702 | 0.4 | stream | yes/see note |
| cartesia/ink-whisper | 0.117 | ? | 0.234 | 0.4 | batch, stream | yes/see note |
| coherelabs/cohere-transcribe-03-2026 | 0.25 | 0.25 | ? | ? | - | yes/see note |
| elevenlabs/scribe_v2 | 0.2 | 0.2 | ? | ? | - | yes/see note |
| elevenlabs/scribe_v2_realtime | ? | ? | 0.22 | 0.22 | - | yes/see note |
| elevenlabs/scribe_v3 | 0.2 | 0.2 | ? | ? | - | yes/see note |
| elevenlabs/scribe_v3_live | ? | ? | 0.22 | 0.22 | - | yes/see note |
| gladia/solaria-1 | 0.303 | 0.303 | 0.4653 | 0.465 | - | yes/see note |
| gladia/solaria-3 | 0.184 | 0.184 | ? | 0.379 | - | yes/see note |
| gnani/prisma-v2.5 | 0.2164 | ? | 0.2164 | ? | batch, stream | yes/see note |
| gnani/prisma-v3.0 | 0.2164 | ? | 0.2164 | ? | batch, stream | no |
| google/chirp | 0.96 | 0.18 | ? | ? | batch | yes/see note |
| google/chirp_2 | 0.96 | 0.18 | 0.96 | 0.96 | batch | yes/see note |
| google/chirp_3 | 0.96 | 0.18 | 0.96 | 0.96 | batch | yes/see note |
| google/gemini-2.5-flash-lite | 0.039 | 0.039 | ? | ? | - | yes/see note |
| google/gemini-3-flash-preview | 0.147 | 0.147 | ? | ? | - | yes/see note |
| google/gemini-3.1-flash-lite | 0.073 | 0.073 | ? | ? | - | yes/see note |
| google/gemini-3.1-pro-preview | 0.356 | 0.356 | ? | ? | - | yes/see note |
| google/gemini-3.5-transcribe | 0.3 | 0.3 | 0.54 | 0.54 | - | yes/see note |
| google/gemini-3.6 | 0.126 | 0.126 | ? | ? | - | yes/see note |
| google/gemini-transcribe-1 | 0.19 | 0.19 | ? | ? | - | yes/see note |
| google/gemini-transcribe-live-1 | ? | ? | 0.38 | 0.38 | - | yes/see note |
| google/latest-long | 0.96 | 0.18 | 0.96 | 0.96 | batch | yes/see note |
| google/speech-to-text | 1.44 | 1.44 | 1.44 | 1.44 | - | yes/see note |
| gradium/default | 0.36 | 0.234 | 0.36 | 0.234 | batch, stream | yes/see note |
| ibm/watson-speech-to-text | 1.272 | ? | 1.272 | ? | batch, stream | yes/see note |
| ibm/watson-stt-lsm | 1.272 | 1.27 | 1.272 | 1.27 | batch, stream | yes/see note |
| iflytek/rtasr | ? | ? | 0.8 | 0.8 | - | yes/see note |
| liquidai/lfm3-audio-2b | 0.1 | 0.1 | ? | ? | - | yes/see note |
| liquidai/lfm3-omni-2b | 0.1 | 0.1 | ? | ? | - | yes/see note |
| lokutor/conv-2.0 | 0.186 | 0.084 | 0.084 | 0.084 | batch | yes/see note |
| meta/muse-voice-transcribe-1.0 | 0.18 | 0.18 | 0.18 | 0.18 | - | yes/see note |
| microsoft/azure-llm-speech | 0.36 | 0.36 | ? | ? | - | yes/see note |
| microsoft/azure-transcribe | 0.18 | 0.18 | 1.3 | 1 | stream | yes/see note |
| microsoft/mai-transcribe-1.5 | 0.36 | 0.36 | ? | ? | - | yes/see note |
| microsoft/mai-transcribe-2 | 0.54 | 0.54 | ? | ? | - | yes/see note |
| microsoft/phi-4-multimodal-instruct | 0.184 | ? | ? | ? | batch | yes/see note |
| minimax/asr-1.0 | 0.38 | 0.38 | ? | ? | - | yes/see note |
| mistralai/voxtral-mini-2602 | 0.18 | 0.18 | ? | ? | - | yes/see note |
| mistralai/voxtral-mini-4b-realtime-2602 | ? | ? | 0.36 | 0.36 | - | yes/see note |
| mistralai/voxtral-mini-transcribe-3-0 | 0.21 | 0.21 | ? | ? | - | yes/see note |
| mistralai/voxtral-mini-transcribe-realtime-3-0 | ? | ? | 0.48 | 0.48 | - | yes/see note |
| mistralai/voxtral-small-24b-2507 | 0.243 | 0.18 | ? | ? | batch | yes/see note |
| mistralai/voxtral-small-transcribe-3-0 | 0.24 | 0.24 | ? | ? | - | yes/see note |
| nari/qwen3-asr-fast | ? | ? | 0.12 | 0.12 | - | yes/see note |
| naver/clova-speech | 1.268 | 0.9053 | 0.9053 | ? | batch, stream | yes/see note |
| nvidia/parakeet-tdt-0.6b-v3 | 0.09 | ? | ? | ? | batch | yes/see note |
| openai/gpt-4o-mini-transcribe | 0.18 | 0.18 | ? | ? | - | yes/see note |
| openai/gpt-4o-transcribe | 0.36 | 0.36 | ? | ? | - | yes/see note |
| openai/gpt-4o-transcribe-diarize | 0.36 | 0.36 | ? | ? | - | yes/see note |
| openai/gpt-live-transcribe | ? | ? | 1.02 | 1.02 | - | yes/see note |
| openai/gpt-realtime-whisper | ? | ? | 1.02 | 1.02 | - | yes/see note |
| openai/gpt-transcribe | 0.27 | 0.27 | 0.27 | ? | stream | yes/see note |
| openai/whisper | 0.0272 | 0.0272 | ? | ? | - | yes/see note |
| openai/whisper-large-v2 | 0.36 | 0.36 | ? | ? | - | yes/see note |
| openai/whisper-large-v3-turbo | 0.0308 | 0.0308 | ? | ? | - | yes/see note |
| openmoss/moss-transcribe-diarize-pro | 0.2994 | 0.2994 | ? | ? | - | yes/see note |
| reson8/rumble-2 | 0.199 | 0.173 | 0.286 | 0.26 | batch, stream | yes/see note |
| rev/reverb | 0.2 | 0.2 | ? | ? | - | yes/see note |
| reverie/stt | 0.2704 | ? | 0.2704 | ? | batch, stream | yes/see note |
| rime/stt | 0.12 | ? | 0.12 | 0.12 | batch | yes/see note |
| rtzr/sommers | 0.7544 | 0.7544 | 0.7544 | 0.7544 | - | yes/see note |
| rtzr/whisper | 0.7544 | 0.7544 | 0.7544 | 0.7544 | - | yes/see note |
| saidwire/saidwire-en-2026-10-30 | 0.25 | 0.25 | 0.25 | 0.25 | - | yes/see note |
| smallest/pulse | 0.18 | 0.18 | 0.24 | 0.24 | - | yes/see note |
| soniox/stt-async-v5 | 0.1 | ? | ? | ? | batch | yes/see note |
| soniox/stt-async-v6 | 0.1 | 0.1 | ? | ? | - | yes/see note |
| soniox/stt-rt-v5 | ? | ? | 0.12 | 0.12 | - | yes/see note |
| soniox/stt-rt-v6 | ? | ? | 0.12 | 0.12 | - | yes/see note |
| speechmatics/enhanced | 0.75 | 0.75 | 0.8 | 0.8 | - | yes/see note |
| speechmatics/linden-1 | ? | ? | 0.4 | 0.3 | stream | no |
| speechmatics/melia-1 | 0.24 | 0.24 | 0.4 | 0.4 | - | yes/see note |
| speechmatics/oak-1 | 0.3 | 0.3 | 0.46 | 0.46 | - | yes/see note |
| speechmatics/standard | 0.45 | 0.45 | 0.45 | 0.45 | - | yes/see note |
| sprag/rhythm | 0.075 | 0.075 | 0.09375 | 0.09375 | - | yes/see note |
| stepfun/stepaudio-2.5-asr | 0.05 | 0.05 | 0.4 | 0.4 | - | yes/see note |
| stepfun/stepaudio-3-asr-max | 0.6 | 0.6 | ? | ? | - | yes/see note |
| tencent/16k_multi_lang | 1.8 | 1.8 | 2 | 2 | - | yes/see note |
| tencent/16k_zh_large | 1.8 | 1.8 | 2 | 2 | - | yes/see note |
| trelis/streaming-transcription-1 | 0.05 | ? | 0.05 | 0.05 | batch | yes/see note |
| voicegain/kappa | ? | ? | 0.72 | 0.72 | - | yes/see note |
| voicegain/omega | 0.72 | 0.72 | ? | ? | - | yes/see note |
| yoob/yoob-asr-turbo-v1 | 0.15 | 0.15 | 0.4 | 0.4 | - | yes/see note |
| zai/glm-asr-2512 | 0.144 | 0.144 | ? | ? | - | yes/see note |
| zoom/zoom-scribe-en | 0.198 | 0.15 | 0.252 | 0.25 | batch, stream | yes/see note |
| zoom/zoom-scribe-en-pro | 0.348 | 0.3 | 0.402 | 0.4 | batch, stream | yes/see note |
| zoom/zoom-scribe-en-pro-v2.1 | 0.348 | 0.3 | 0.402 | 0.4 | batch, stream | yes/see note |
| zoom/zoom-scribe-multilingual | 0.348 | 0.3 | 0.402 | 0.4 | batch, stream | yes/see note |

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

### Total cost of cloud batch transcription at list price

*Generated by `scripts/build_tco.py` from `data/scoring/tables/price-cloud-batch` (effective USD per audio hour, diarization surcharge included where sold separately). Illustrative usage profiles; list prices only — no volume discounts, free tiers, committed-use contracts, taxes or engineering cost.*

| Model | Lifecycle | $/audio h | Solo 10 h/mo | Team 200 h/mo | Org 2,000 h/mo | Org per year | Tier | Evidence |
|---|---|---|---|---|---|---|---|---|
| Whisper (Cloudflare @cf/openai/whisper; undisclosed checkpoint - route alias, not a distinct model) (`openai/whisper`) | unknown | 0.027 | $0.27 | $5.44 | $54.40 | $653 | C | S-WS01C-008;S-WS01C-006 |
| Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | GA | 0.031 | $0.31 | $6.16 | $61.60 | $739 | C | S-WS01C-007;S-WS01C-006;S-WS13TABT06-019;S-WS13TABT06-020 |
| Gemini 2.5 Flash-Lite (`google/gemini-2.5-flash-lite`) | GA | 0.039 | $0.39 | $7.80 | $78.00 | $936 | C | S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-WS01A-040 |
| Paraformer v2 (file and realtime) (`alibaba/paraformer-v2`) | GA | 0.043 | $0.43 | $8.64 | $86.40 | $1,037 | C | S-WS01B-050;S-WS13TABT01-005 |
| StepAudio 2.5 ASR (`stepfun/stepaudio-2.5-asr`) | unknown | 0.050 | $0.50 | $10.00 | $100 | $1,200 | C | S-WS01B-114;S-WS01B-112;S-WS01B-115 |
| Trelis Streaming Transcription 1 (`trelis/streaming-transcription-1`) | GA | 0.050 | $0.50 | $10.00 | $100 | $1,200 | C | S-WS13TABT36-002;S-WS13TABT36-001;S-WS13TABT36-003;S-WS11OPE |
| Gemini 3.1 Flash-Lite (`google/gemini-3.1-flash-lite`) | GA | 0.073 | $0.73 | $14.60 | $146 | $1,752 | C | S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-WS01A-040 |
| Sprag Rhythm (`sprag/rhythm`) | GA | 0.075 | $0.75 | $15.00 | $150 | $1,800 | C | S-WS12ORPHA-004;S-WS13TABT35-001;S-WS13TABT35-007 |
| Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | GA | 0.090 | $0.90 | $18.00 | $180 | $2,160 | C | S-WS13TABT08-001;S-WS13TABT08-002;S-WS13TABT08-003;S-WS01C-0 |
| LFM3-Audio-2B (`liquidai/lfm3-audio-2b`) | GA | 0.100 | $1.00 | $20.00 | $200 | $2,400 | C | S-WS11OPEN5B-017;S-WS11OPEN5B-016 |
| LFM3-Omni-2B (`liquidai/lfm3-omni-2b`) | GA | 0.100 | $1.00 | $20.00 | $200 | $2,400 | C | S-WS11OPEN5B-017;S-WS11OPEN5B-016 |
| Soniox stt-async-v5 (v5 async generation; deprecated) (`soniox/stt-async-v5`) | deprecated | 0.100 | $1.00 | $20.00 | $200 | $2,400 | C | S-WS01A-062;S-WS01A-061;S-WS05-049;S-WS13TABT17-008 |
| Soniox STT async v6 (`soniox/stt-async-v6`) | GA | 0.100 | $1.00 | $20.00 | $200 | $2,400 | C | S-WS01A-062;S-WS05-049;S-WS13TABT17-008 |
| Ink Whisper (`cartesia/ink-whisper`) | GA | 0.117 | $1.17 | $23.40 | $234 | $2,808 | C | S-WS13TABT18-001;S-WS01A-067;S-WS13TABT18-005;S-WS13TABT18-0 |
| Seed ASR 2.0 / Doubao ASR 2.0 (streaming and file) (`bytedance/seed-asr-2.0`) | GA | 0.120 | $1.20 | $24.00 | $240 | $2,880 | C | S-WS01B-059;S-WS01B-057;S-WS01B-063;S-WS01B-001 |
| Rime STT (Rime speech-to-text) (`rime/stt`) | GA | 0.120 | $1.20 | $24.00 | $240 | $2,880 | C | S-WS12ORPHA-026;S-WS12ORPHA-023;S-WS13TABT38-009 |
| Fun-ASR (file, flash and realtime API) (`alibaba/fun-asr`) | GA | 0.126 | $1.26 | $25.20 | $252 | $3,024 | C | S-WS01B-050;S-WS01B-051;S-WS13TABT01-004 |
| Qwen-Audio 3.0 ASR Flash (sync / filetrans / streaming) (`alibaba/qwen-audio-3.0-asr-flash`) | GA | 0.126 | $1.26 | $25.20 | $252 | $3,024 | C | S-WS01B-050;S-WS13TABT01-006 |
| Qwen3-ASR-Flash (API) (`alibaba/qwen3-asr-flash`) | deprecated | 0.126 | $1.26 | $25.20 | $252 | $3,024 | C | S-WS01B-050;S-WS01B-051;S-WS01B-158 |
| Gemini 3.6 Flash (cited as 'Gemini 3.6' in AfriSwitch) (`google/gemini-3.6`) | GA | 0.126 | $1.26 | $25.20 | $252 | $3,024 | C | S-WS11CLOUD2B-004;S-WS01A-042;S-WS11CLOUD2A-013;S-WS11CLOUD2 |
| GLM-ASR-2512 (`zai/glm-asr-2512`) | unknown | 0.144 | $1.44 | $28.80 | $288 | $3,456 | C | S-WS01B-085;S-WS01B-186;S-WS01B-084;S-WS01B-001 |
| Gemini 3 Flash Preview (`google/gemini-3-flash-preview`) | preview | 0.147 | $1.47 | $29.40 | $294 | $3,528 | C | S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-WS01A-040 |
| Yoob-ASR-Turbo v1 (`yoob/yoob-asr-turbo-v1`) | GA | 0.150 | $1.50 | $30.00 | $300 | $3,600 | C | S-WS13TABT38-010;S-WS12ORPHA-007;S-WS12ORPHA-009 |
| Fun-ASR-Realtime (snapshot 2026-02-28) (`alibaba/fun-asr-realtime-2026-02-28`) | GA | 0.169 | $1.69 | $33.84 | $338 | $4,061 | C | S-WS01B-050;S-WS13TABT01-011 |
| Universal-2 (`assemblyai/universal-2`) | GA | 0.170 | $1.70 | $34.00 | $340 | $4,080 | C | S-WS01A-032;S-WS11CLOUD5A-003 |
| Muse Voice Transcribe 1.0 (`meta/muse-voice-transcribe-1.0`) | GA | 0.180 | $1.80 | $36.00 | $360 | $4,320 | C | S-WS01A-084;S-WS01A-082 |
| Azure Speech standard speech-to-text ('Azure Transcribe' base models) (`microsoft/azure-transcribe`) | GA | 0.180 | $1.80 | $36.00 | $360 | $4,320 | C | S-WS01A-025;S-WS01A-020;S-WS01A-026 |
| Voxtral Mini Transcribe 2 (`mistralai/voxtral-mini-2602`) | deprecated | 0.180 | $1.80 | $36.00 | $360 | $4,320 | C | S-WS01B-046;S-WS01B-030;S-WS01B-042 |
| GPT-4o mini Transcribe (`openai/gpt-4o-mini-transcribe`) | deprecated | 0.180 | $1.80 | $36.00 | $360 | $4,320 | C | S-WS01A-006;S-WS13TABT03-014 |
| Pulse STT (`smallest/pulse`) | GA | 0.180 | $1.80 | $36.00 | $360 | $4,320 | C | S-WS01B-102;S-WS01B-105 |
| Gladia Solaria-3 (`gladia/solaria-3`) | GA | 0.184 | $1.84 | $36.80 | $368 | $4,416 | C | S-WS01B-022;S-WS01B-001;S-WS01B-016 |
| Phi-4-multimodal-instruct (`microsoft/phi-4-multimodal-instruct`) | GA | 0.184 | $1.84 | $36.80 | $368 | $4,416 | C | S-WS13TABT25-027;S-WS13TABT25-028;S-WS13TABT25-026;S-WS13TAB |
| Lokutor Conv 2.0 (`lokutor/conv-2.0`) | GA | 0.186 | $1.86 | $37.20 | $372 | $4,464 | C | S-WS11CLOUD6-006;S-WS11CLOUD6-012;S-WS11CLOUD6-004;S-WS11CLO |
| Gemini Transcribe 1 (`google/gemini-transcribe-1`) | GA | 0.190 | $1.90 | $38.00 | $380 | $4,560 | C | S-WS01A-040;S-WS01A-042;S-WS13TABT12-004 |
| Zoom Scribe English (zoom-scribe-en) (`zoom/zoom-scribe-en`) | GA | 0.198 | $1.98 | $39.60 | $396 | $4,752 | C | S-WS11CLOUD3A-006;S-WS01A-090;S-WS01A-088 |
| Rumble-2 (`reson8/rumble-2`) | GA | 0.199 | $1.99 | $39.80 | $398 | $4,776 | C | S-WS11CLOUD4-024;S-WS01B-001 |
| Scribe v2 (`elevenlabs/scribe_v2`) | GA | 0.200 | $2.00 | $40.00 | $400 | $4,800 | C | S-WS01A-058;S-WS11CLOUD3A-048;S-WS05-080;S-WS01A-056;S-WS13T |
| Scribe v3 (`elevenlabs/scribe_v3`) | GA | 0.200 | $2.00 | $40.00 | $400 | $4,800 | C | S-WS01A-058;S-WS11CLOUD3A-048;S-WS05-080;S-WS01A-056;S-WS13T |
| Rev Reverb ASR (Rev.ai 'machine' transcriber) (`rev/reverb`) | GA | 0.200 | $2.00 | $40.00 | $400 | $4,800 | C | S-WS13TABT19-022;S-WS11CLOUD8-014 |
| Voxtral Mini Transcribe 3 (`mistralai/voxtral-mini-transcribe-3-0`) | preview | 0.210 | $2.10 | $42.00 | $420 | $5,040 | C | S-WS01B-042;S-WS01B-027 |
| Gnani Prisma v2.5 (`gnani/prisma-v2.5`) | GA | 0.216 | $2.16 | $43.28 | $433 | $5,194 | C | S-WS13TABT24-001;S-WS13TABT24-002;S-WS01B-001;S-WS01B-139 |
| Gnani Prisma v3.0 (`gnani/prisma-v3.0`) | GA | 0.216 | $2.16 | $43.28 | $433 | $5,194 | C | S-WS13TABT24-001;S-WS13TABT24-002;S-WS01B-001;S-WS01B-139 |
| AssemblyAI-STT-3.7 (pre-recorded) (`assemblyai/assemblyai-stt-3-7`) | GA | 0.230 | $2.30 | $46.00 | $460 | $5,520 | C | S-WS01A-032;S-WS11CLOUD5A-003 |
| Universal-3 Pro (pre-recorded) (`assemblyai/universal-3-pro`) | deprecated | 0.230 | $2.30 | $46.00 | $460 | $5,520 | C | S-WS11CLOUD5A-021;S-WS11CLOUD5A-023;S-WS03-045;S-WS11CLOUD5A |
| Voxtral Small Transcribe 3 (`mistralai/voxtral-small-transcribe-3-0`) | preview | 0.240 | $2.40 | $48.00 | $480 | $5,760 | C | S-WS01B-042;S-WS01B-028;S-WS01B-159;S-WS01B-045 |
| Speechmatics Melia 1 (`speechmatics/melia-1`) | unknown | 0.240 | $2.40 | $48.00 | $480 | $5,760 | C | S-WS01B-002 |
| Voxtral Small (24B, 25.07) (`mistralai/voxtral-small-24b-2507`) | GA | 0.243 | $2.43 | $48.60 | $486 | $5,832 | C | S-WS01B-042;S-WS01B-032;S-WS13TABT30-006;S-WS01B-045 |
| Cohere Transcribe (03-2026) (`coherelabs/cohere-transcribe-03-2026`) | GA | 0.250 | $2.50 | $50.00 | $500 | $6,000 | C | S-WS13TABT23-018;S-WS01C-042;S-WS13TABT23-019;S-WS13TABT23-0 |
| Saidwire Wire-1 (saidwire-en, build 2026-10-30) (`saidwire/saidwire-en-2026-10-30`) | GA | 0.250 | $2.50 | $50.00 | $500 | $6,000 | C | S-WS12ORPHA-021;S-WS12ORPHA-019;S-WS13TABT38-001 |
| GPT-Transcribe (`openai/gpt-transcribe`) | GA | 0.270 | $2.70 | $54.00 | $540 | $6,480 | C | S-WS01A-006;S-WS01A-002;S-WS01A-010 |
| Reverie Speech-to-Text (File, Batch, Streaming) (`reverie/stt`) | GA | 0.270 | $2.70 | $54.08 | $541 | $6,490 | C | S-WS13TABT38-016;S-WS01B-138;S-WS13TABT38-018;S-WS01B-001 |
| Universal-3.5 Pro (`assemblyai/universal-3-5-pro`) | deprecated | 0.275 | $2.75 | $55.00 | $550 | $6,600 | C | S-WS11CLOUD5A-003;S-WS03-045 |
| MOSS-Transcribe-Diarize-Pro (MOSS API) (`openmoss/moss-transcribe-diarize-pro`) | GA | 0.299 | $2.99 | $59.88 | $599 | $7,186 | C | S-WS11CLOUD8-022;S-WS11CLOUD8-020;S-WS01B-001 |
| Universal-3.6 Pro Realtime (`assemblyai/universal-3-6-pro`) | GA | 0.300 | $3.00 | $60.00 | $600 | $7,200 | C | S-WS13TABT21-006;S-WS13TABT21-007;S-WS11CLOUD5A-003;S-WS03-0 |
| Gemini 3.5 Transcribe (+ Live variant) (`google/gemini-3.5-transcribe`) | GA | 0.300 | $3.00 | $60.00 | $600 | $7,200 | C | S-WS01A-045;S-WS01A-042 |
| Speechmatics Oak 1 (medical multilingual) (`speechmatics/oak-1`) | unknown | 0.300 | $3.00 | $60.00 | $600 | $7,200 | C | S-WS01B-002 |
| Gladia Solaria-1 (`gladia/solaria-1`) | GA | 0.303 | $3.03 | $60.60 | $606 | $7,272 | C | S-WS01B-022;S-WS01B-001;S-WS01B-020 |
| Doubao ASR 1.0 (Volcengine big-model ASR 1.0; 'Doubao-ASR' in Qwen3-ASR report) (`bytedance/doubao-asr`) | GA | 0.344 | $3.44 | $68.86 | $689 | $8,263 | C | S-WS01B-063;S-WS11CLOUD7-010;S-WS01B-001 |
| Zoom Scribe API Pro High-Accuracy (zoom-scribe-en-pro) (`zoom/zoom-scribe-en-pro`) | GA | 0.348 | $3.48 | $69.60 | $696 | $8,352 | C | S-WS11CLOUD3A-006;S-WS01A-090;S-WS01A-088 |
| Zoom Scribe Pro v2.1 (English; product name 'Scribe API Pro High-Accuracy') (`zoom/zoom-scribe-en-pro-v2.1`) | GA | 0.348 | $3.48 | $69.60 | $696 | $8,352 | C | S-WS11CLOUD3A-006;S-WS11CLOUD3B-015;S-WS01A-088;S-WS01A-090 |
| Zoom Scribe Multilingual (zoom-scribe-multilingual) (`zoom/zoom-scribe-multilingual`) | GA | 0.348 | $3.48 | $69.60 | $696 | $8,352 | C | S-WS11CLOUD3A-006;S-WS01A-088;S-WS01A-090;S-WS03-068 |
| Gemini 3.1 Pro Preview (`google/gemini-3.1-pro-preview`) | preview | 0.356 | $3.56 | $71.20 | $712 | $8,544 | C | S-WS11CLOUD2A-012;S-WS11CLOUD2A-013;S-WS01A-040 |
| Amazon Transcribe (standard; batch, streaming, sync; Call Analytics variant) (`amazon/transcribe`) | GA | 0.360 | $3.60 | $72.00 | $720 | $8,640 | C | S-WS13TABT32-037;S-WS01A-052;S-WS01A-051 |
| Gradium Speech-to-Text (model_name "default") (`gradium/default`) | GA | 0.360 | $3.60 | $72.00 | $720 | $8,640 | C | S-WS01B-093;S-WS01B-092;S-WS01B-089 |
| Azure LLM Speech (`microsoft/azure-llm-speech`) | GA | 0.360 | $3.60 | $72.00 | $720 | $8,640 | C | S-WS01A-025;S-WS01A-020;S-WS01A-029 |
| MAI-Transcribe-1.5 (`microsoft/mai-transcribe-1.5`) | preview | 0.360 | $3.60 | $72.00 | $720 | $8,640 | C | S-WS01A-025;S-WS11CLOUD5B-046 |
| GPT-4o Transcribe (`openai/gpt-4o-transcribe`) | deprecated | 0.360 | $3.60 | $72.00 | $720 | $8,640 | C | S-WS01A-006;S-WS01A-004 |
| GPT-4o Transcribe Diarize (`openai/gpt-4o-transcribe-diarize`) | deprecated | 0.360 | $3.60 | $72.00 | $720 | $8,640 | C | S-WS01A-006;S-WS01A-015 |
| Whisper large-v2 (OpenAI API whisper-1) (`openai/whisper-large-v2`) | GA | 0.360 | $3.60 | $72.00 | $720 | $8,640 | C | S-WS01A-006;S-WS01A-014;S-WS01A-001;S-WS01A-004 |
| MiniMax ASR (`minimax/asr-1.0`) | GA | 0.380 | $3.80 | $76.00 | $760 | $9,120 | C | S-WS13TABT36-028;S-WS13TABT36-029;S-WS01B-122;S-WS01B-123 |
| Speechmatics Standard (`speechmatics/standard`) | GA | 0.450 | $4.50 | $90.00 | $900 | $10,800 | C | S-WS01B-002 |
| MAI-Transcribe-2 (`microsoft/mai-transcribe-2`) | unknown | 0.540 | $5.40 | $108 | $1,080 | $12,960 | C | S-WS11CLOUD5B-027;S-WS01A-025;S-WS01A-020 |
| StepAudio 3 ASR Max (`stepfun/stepaudio-3-asr-max`) | unknown | 0.600 | $6.00 | $120 | $1,200 | $14,400 | C | S-WS01B-114;S-WS01B-111;S-WS01B-112 |
| AmiVoice API (AmiVoice Cloud Platform) (`advanced-media/amivoice-api`) | GA | 0.614 | $6.14 | $123 | $1,228 | $14,738 | C | S-WS01B-082;S-WS01B-001;S-WS13TABT16-005;S-WS13TABT16-007 |
| Voicegain Omega (`voicegain/omega`) | GA | 0.720 | $7.20 | $144 | $1,440 | $17,280 | C | S-WS01A-113;S-WS13TABT28-028 |
| Speechmatics Enhanced (`speechmatics/enhanced`) | GA | 0.750 | $7.50 | $150 | $1,500 | $18,000 | C | S-WS01B-002 |
| RTZR Sommers STT (`rtzr/sommers`) | GA | 0.754 | $7.54 | $151 | $1,509 | $18,106 | C | S-WS01B-127;S-WS13TABT25-002;S-WS13TABT25-005;S-WS13TABT25-0 |
| RTZR Whisper (Korean fine-tuned, multilingual) (`rtzr/whisper`) | GA | 0.754 | $7.54 | $151 | $1,509 | $18,106 | C | S-WS01B-127;S-WS13TABT25-002;S-WS13TABT25-005;S-WS13TABT25-0 |
| Chirp (Cloud Speech-to-Text V2, first generation) (`google/chirp`) | GA | 0.960 | $9.60 | $192 | $1,920 | $23,040 | C | S-WS01A-049;S-WS11CLOUD2B-023 |
| Chirp 2 (Cloud Speech-to-Text V2) (`google/chirp_2`) | GA | 0.960 | $9.60 | $192 | $1,920 | $23,040 | C | S-WS01A-049 |
| Chirp 3: Transcription (Cloud Speech-to-Text V2) (`google/chirp_3`) | GA | 0.960 | $9.60 | $192 | $1,920 | $23,040 | C | S-WS01A-049;S-WS13TABT10-001 |
| Cloud Speech-to-Text latest_long (V2 table name: long) (`google/latest-long`) | GA | 0.960 | $9.60 | $192 | $1,920 | $23,040 | C | S-WS01A-049 |
| NAVER CLOVA Speech (`naver/clova-speech`) | GA | 1.268 | $12.68 | $254 | $2,535 | $30,420 | C | S-WS13TABT34-004;S-WS01B-175;S-WS01B-001;S-WS13TABT34-010 |
| IBM Watson Speech to Text (service default model, no model parameter) (`ibm/watson-speech-to-text`) | GA | 1.272 | $12.72 | $254 | $2,544 | $30,528 | C | S-WS13TABT15-017;S-WS01A-111;S-WS01A-112 |
| IBM Watson Speech to Text - Large Speech Models (LSM) (`ibm/watson-stt-lsm`) | GA | 1.272 | $12.72 | $254 | $2,544 | $30,528 | C | S-WS01A-111;S-WS01A-112;S-WS13TABT33-009 |
| Cloud Speech-to-Text V1, model field unset (service auto-selected model; legacy 'default' family) (`google/speech-to-text`) | GA | 1.440 | $14.40 | $288 | $2,880 | $34,560 | C | S-WS01A-049 |
| Tencent Cloud ASR large-model multilingual engine (16k_multi_lang) (`tencent/16k_multi_lang`) | GA | 1.800 | $18.00 | $360 | $3,600 | $43,200 | C | S-WS01B-072;S-WS01B-073 |
| Tencent Cloud ASR large-model engine (16k_zh_large) (`tencent/16k_zh_large`) | GA | 1.800 | $18.00 | $360 | $3,600 | $43,200 | C | S-WS01B-072;S-WS01B-073 |

#### A5.3 Streaming transcription cost (generated)

The table has 68 rows: 58 GA, 3 deprecated (Soniox real-time v5, AssemblyAI Universal-Streaming English, Qwen3-ASR-Flash-Realtime), 2 preview and 4 unknown. The notes of the AssemblyAI rows label the price as per session hour; Soniox and a few others bill the whole session too ([A4.5](#a45-billing-granularity-and-what-is-billed)). The table multiplies the hours of the profile by the price, so it assumes that the stream is open only while audio is flowing. Idle time on session-billed routes ([A4.5](#a45-billing-granularity-and-what-is-billed)) and the session-length caps in [A2.4](#a24-limits-that-decide-meeting-use) (for example 5 minutes on Google Cloud STT streaming and 10 minutes on the Gemini live models) are not in the numbers. Lokutor and Naver show a lower streaming price because their live APIs carry no speaker labels ([A4.4](#a44-streaming-versus-batch-prices)).

### Total cost of cloud streaming transcription at list price

*Generated by `scripts/build_tco.py` from `data/scoring/tables/price-cloud-stream` (effective USD per audio hour, diarization surcharge included where sold separately). Illustrative usage profiles; list prices only — no volume discounts, free tiers, committed-use contracts, taxes or engineering cost.*

| Model | Lifecycle | $/audio h | Solo 10 h/mo | Team 200 h/mo | Org 2,000 h/mo | Org per year | Tier | Evidence |
|---|---|---|---|---|---|---|---|---|
| Trelis Streaming Transcription 1 (`trelis/streaming-transcription-1`) | GA | 0.050 | $0.50 | $10.00 | $100 | $1,200 | C | S-WS13TABT36-001;S-WS13TABT36-002;S-WS11OPEN2-030 |
| Lokutor Conv 2.0 (`lokutor/conv-2.0`) | GA | 0.084 | $0.84 | $16.80 | $168 | $2,016 | C | S-WS11CLOUD6-006;S-WS11CLOUD6-012;S-WS11CLOUD6-001 |
| Sprag Rhythm (`sprag/rhythm`) | GA | 0.094 | $0.94 | $18.75 | $188 | $2,250 | C | S-WS12ORPHA-004;S-WS13TABT35-002 |
| Alebex STT (streaming speech-to-text) (`alebex/alebex-stt-realtime`) | GA | 0.120 | $1.20 | $24.00 | $240 | $2,880 | C | S-WS11CLOUD5B-036;S-WS11CLOUD5B-035 |
| Nari Labs Qwen3-ASR Fast (hosted, qwen3-asr-fast) (`nari/qwen3-asr-fast`) | GA | 0.120 | $1.20 | $24.00 | $240 | $2,880 | C | S-WS11CLOUD7-001;S-WS13TABT37-021 |
| Rime STT (Rime speech-to-text) (`rime/stt`) | GA | 0.120 | $1.20 | $24.00 | $240 | $2,880 | C | S-WS12ORPHA-026;S-WS12ORPHA-023 |
| Soniox STT real-time v5 (`soniox/stt-rt-v5`) | deprecated | 0.120 | $1.20 | $24.00 | $240 | $2,880 | C | S-WS01A-062;S-WS01A-061;S-WS05-049;S-WS13TABT17-008 |
| Soniox STT real-time v6 (`soniox/stt-rt-v6`) | GA | 0.120 | $1.20 | $24.00 | $240 | $2,880 | C | S-WS01A-062;S-WS05-049;S-WS13TABT17-008 |
| Paraformer v2 (file and realtime) (`alibaba/paraformer-v2`) | GA | 0.126 | $1.26 | $25.20 | $252 | $3,024 | C | S-WS01B-050;S-WS01B-052 |
| Seed ASR 2.0 / Doubao ASR 2.0 (streaming and file) (`bytedance/seed-asr-2.0`) | GA | 0.150 | $1.50 | $30.00 | $300 | $3,600 | C | S-WS01B-059;S-WS01B-058;S-WS01B-063;S-WS01B-001 |
| Fun-ASR-Realtime (snapshot 2026-02-28) (`alibaba/fun-asr-realtime-2026-02-28`) | GA | 0.169 | $1.69 | $33.84 | $338 | $4,061 | C | S-WS01B-050;S-WS01B-052 |
| Muse Voice Transcribe 1.0 (`meta/muse-voice-transcribe-1.0`) | GA | 0.180 | $1.80 | $36.00 | $360 | $4,320 | C | S-WS01A-084;S-WS01A-082 |
| AirCaps AI Live-1 (`aircaps/aircaps-live-1`) | GA | 0.200 | $2.00 | $40.00 | $400 | $4,800 | C | S-WS12ORPHB-002;S-WS12ORPHB-005;S-WS13TABT12-013 |
| Gnani Prisma v2.5 (`gnani/prisma-v2.5`) | GA | 0.216 | $2.16 | $43.28 | $433 | $5,194 | C | S-WS13TABT24-001;S-WS13TABT24-002;S-WS01B-001 |
| Gnani Prisma v3.0 (`gnani/prisma-v3.0`) | GA | 0.216 | $2.16 | $43.28 | $433 | $5,194 | C | S-WS13TABT24-001;S-WS13TABT24-002;S-WS01B-001 |
| Scribe v2 Realtime (`elevenlabs/scribe_v2_realtime`) | GA | 0.220 | $2.20 | $44.00 | $440 | $5,280 | C | S-WS01A-058;S-WS11CLOUD3A-048;S-WS13TABT18-017;S-WS01A-056 |
| Scribe v3 Live (`elevenlabs/scribe_v3_live`) | GA | 0.220 | $2.20 | $44.00 | $440 | $5,280 | C | S-WS01A-058;S-WS11CLOUD3A-048;S-WS13TABT18-017;S-WS01A-056;S |
| Ink Whisper (`cartesia/ink-whisper`) | GA | 0.234 | $2.34 | $46.80 | $468 | $5,616 | C | S-WS13TABT18-001;S-WS01A-067;S-WS13TABT18-004;S-WS13TABT18-0 |
| Pulse STT (`smallest/pulse`) | GA | 0.240 | $2.40 | $48.00 | $480 | $5,760 | C | S-WS01B-102;S-WS13TABT31-022 |
| Saidwire Wire-1 (saidwire-en, build 2026-10-30) (`saidwire/saidwire-en-2026-10-30`) | GA | 0.250 | $2.50 | $50.00 | $500 | $6,000 | C | S-WS12ORPHA-021;S-WS12ORPHA-019;S-WS13TABT38-001 |
| Zoom Scribe English (zoom-scribe-en) (`zoom/zoom-scribe-en`) | GA | 0.252 | $2.52 | $50.40 | $504 | $6,048 | C | S-WS11CLOUD3A-006;S-WS01A-089;S-WS01A-088 |
| Universal-Streaming English (`assemblyai/universal-streaming-english`) | deprecated | 0.270 | $2.70 | $54.00 | $540 | $6,480 | C | S-WS11CLOUD5A-003;S-WS11CLOUD5A-020;S-WS11CLOUD5A-021;S-WS11 |
| GPT-Transcribe (`openai/gpt-transcribe`) | GA | 0.270 | $2.70 | $54.00 | $540 | $6,480 | C | S-WS01A-002;S-WS01A-006;S-WS01A-008 |
| Reverie Speech-to-Text (File, Batch, Streaming) (`reverie/stt`) | GA | 0.270 | $2.70 | $54.08 | $541 | $6,490 | C | S-WS13TABT38-016;S-WS01B-138;S-WS01B-001 |
| Rumble-2 (`reson8/rumble-2`) | GA | 0.286 | $2.86 | $57.20 | $572 | $6,864 | C | S-WS11CLOUD4-024;S-WS01B-001 |
| Fun-ASR (file, flash and realtime API) (`alibaba/fun-asr`) | GA | 0.324 | $3.24 | $64.80 | $648 | $7,776 | C | S-WS01B-050;S-WS01B-052 |
| Qwen-Audio 3.0 ASR Flash (sync / filetrans / streaming) (`alibaba/qwen-audio-3.0-asr-flash`) | GA | 0.324 | $3.24 | $64.80 | $648 | $7,776 | C | S-WS01B-050;S-WS01B-052 |
| Qwen3-ASR-Flash-Realtime (`alibaba/qwen3-asr-flash-realtime`) | deprecated | 0.324 | $3.24 | $64.80 | $648 | $7,776 | C | S-WS01B-050;S-WS01B-052 |
| Gradium Speech-to-Text (model_name "default") (`gradium/default`) | GA | 0.360 | $3.60 | $72.00 | $720 | $8,640 | C | S-WS01B-093;S-WS01B-092;S-WS01B-088 |
| Voxtral Mini 4B Realtime 2602 (`mistralai/voxtral-mini-4b-realtime-2602`) | GA | 0.360 | $3.60 | $72.00 | $720 | $8,640 | C | S-WS01B-046;S-WS01B-031 |
| Gemini Transcribe Live 1 (`google/gemini-transcribe-live-1`) | GA | 0.380 | $3.80 | $76.00 | $760 | $9,120 | C | S-WS01A-044;S-WS01A-042 |
| Speechmatics Linden 1 (Agent STT) (`speechmatics/linden-1`) | unknown | 0.400 | $4.00 | $80.00 | $800 | $9,600 | C | S-WS01B-002 |
| Speechmatics Melia 1 (`speechmatics/melia-1`) | unknown | 0.400 | $4.00 | $80.00 | $800 | $9,600 | C | S-WS01B-002 |
| StepAudio 2.5 ASR (`stepfun/stepaudio-2.5-asr`) | unknown | 0.400 | $4.00 | $80.00 | $800 | $9,600 | C | S-WS01B-114;S-WS13TABT35-009 |
| Yoob-ASR-Turbo v1 (`yoob/yoob-asr-turbo-v1`) | GA | 0.400 | $4.00 | $80.00 | $800 | $9,600 | C | S-WS13TABT38-010;S-WS12ORPHA-007 |
| Zoom Scribe API Pro High-Accuracy (zoom-scribe-en-pro) (`zoom/zoom-scribe-en-pro`) | GA | 0.402 | $4.02 | $80.40 | $804 | $9,648 | C | S-WS11CLOUD3A-006;S-WS01A-089;S-WS11CLOUD3A-007 |
| Zoom Scribe Pro v2.1 (English; product name 'Scribe API Pro High-Accuracy') (`zoom/zoom-scribe-en-pro-v2.1`) | GA | 0.402 | $4.02 | $80.40 | $804 | $9,648 | C | S-WS11CLOUD3A-006;S-WS11CLOUD3B-015;S-WS01A-089 |
| Zoom Scribe Multilingual (zoom-scribe-multilingual) (`zoom/zoom-scribe-multilingual`) | GA | 0.402 | $4.02 | $80.40 | $804 | $9,648 | C | S-WS11CLOUD3A-006;S-WS01A-089;S-WS01A-088;S-WS03-068 |
| AssemblyAI-STT-3.7-Realtime (`assemblyai/assemblyai-stt-3-7-realtime`) | GA | 0.420 | $4.20 | $84.00 | $840 | $10,080 | C | S-WS01A-032;S-WS11CLOUD5A-003 |
| Speechmatics Standard (`speechmatics/standard`) | GA | 0.450 | $4.50 | $90.00 | $900 | $10,800 | C | S-WS01B-002 |
| Speechmatics Oak 1 (medical multilingual) (`speechmatics/oak-1`) | unknown | 0.460 | $4.60 | $92.00 | $920 | $11,040 | C | S-WS01B-002 |
| Gladia Solaria-1 (`gladia/solaria-1`) | GA | 0.465 | $4.65 | $93.06 | $931 | $11,167 | C | S-WS01B-022;S-WS01B-001 |
| Voxtral Mini Transcribe Realtime 3 (`mistralai/voxtral-mini-transcribe-realtime-3-0`) | preview | 0.480 | $4.80 | $96.00 | $960 | $11,520 | C | S-WS01B-042;S-WS01B-029 |
| Gemini 3.5 Transcribe (+ Live variant) (`google/gemini-3.5-transcribe`) | GA | 0.540 | $5.40 | $108 | $1,080 | $12,960 | C | S-WS01A-045;S-WS01A-042 |
| AssemblyAI-STT-3.7-Realtime-Agent (`assemblyai/assemblyai-stt-3-7-realtime-agent`) | GA | 0.570 | $5.70 | $114 | $1,140 | $13,680 | C | S-WS01A-032;S-WS11CLOUD5A-003 |
| Universal-3.6 Pro Realtime (`assemblyai/universal-3-6-pro`) | GA | 0.570 | $5.70 | $114 | $1,140 | $13,680 | C | S-WS12CONFA-017;S-WS11CLOUD5A-003;S-WS11CLOUD5A-020;S-WS11CL |
| Amazon Transcribe (standard; batch, streaming, sync; Call Analytics variant) (`amazon/transcribe`) | GA | 0.600 | $6.00 | $120 | $1,200 | $14,400 | C | S-WS13TABT32-037;S-WS01A-052;S-WS01A-051 |
| Doubao ASR 1.0 (Volcengine big-model ASR 1.0; 'Doubao-ASR' in Qwen3-ASR report) (`bytedance/doubao-asr`) | GA | 0.674 | $6.74 | $135 | $1,347 | $16,166 | C | S-WS01B-063;S-WS11CLOUD7-009;S-WS01B-001 |
| Ink 2 (`cartesia/ink-2`) | GA | 0.702 | $7.02 | $140 | $1,404 | $16,848 | C | S-WS13TABT18-001;S-WS01A-067;S-WS13TABT18-004;S-WS13TABT18-0 |
| Ink Preview (`cartesia/ink-preview`) | preview | 0.702 | $7.02 | $140 | $1,404 | $16,848 | C | S-WS13TABT18-001;S-WS01A-067;S-WS13TABT18-004;S-WS01A-065 |
| Voicegain Kappa (`voicegain/kappa`) | GA | 0.720 | $7.20 | $144 | $1,440 | $17,280 | C | S-WS01A-113;S-WS13TABT28-028 |
| RTZR Sommers STT (`rtzr/sommers`) | GA | 0.754 | $7.54 | $151 | $1,509 | $18,106 | C | S-WS01B-127;S-WS01B-129;S-WS13TABT25-006;S-WS13TABT25-042;S- |
| RTZR Whisper (Korean fine-tuned, multilingual) (`rtzr/whisper`) | GA | 0.754 | $7.54 | $151 | $1,509 | $18,106 | C | S-WS01B-127;S-WS01B-129;S-WS13TABT25-006;S-WS13TABT25-042;S- |
| iFLYTEK Real-time ASR (global platform) (`iflytek/rtasr`) | GA | 0.800 | $8.00 | $160 | $1,600 | $19,200 | C | S-WS01B-077 |
| Speechmatics Enhanced (`speechmatics/enhanced`) | GA | 0.800 | $8.00 | $160 | $1,600 | $19,200 | C | S-WS01B-002 |
| NAVER CLOVA Speech (`naver/clova-speech`) | GA | 0.905 | $9.05 | $181 | $1,811 | $21,727 | C | S-WS13TABT34-004;S-WS01B-175;S-WS01B-001;S-WS13TABT34-007 |
| AmiVoice API (AmiVoice Cloud Platform) (`advanced-media/amivoice-api`) | GA | 0.921 | $9.21 | $184 | $1,842 | $22,109 | C | S-WS01B-082;S-WS01B-001;S-WS13TABT16-005;S-WS13TABT16-007 |
| Chirp 2 (Cloud Speech-to-Text V2) (`google/chirp_2`) | GA | 0.960 | $9.60 | $192 | $1,920 | $23,040 | C | S-WS01A-049;S-WS01A-101 |
| Chirp 3: Transcription (Cloud Speech-to-Text V2) (`google/chirp_3`) | GA | 0.960 | $9.60 | $192 | $1,920 | $23,040 | C | S-WS01A-049;S-WS05-047 |
| Cloud Speech-to-Text latest_long (V2 table name: long) (`google/latest-long`) | GA | 0.960 | $9.60 | $192 | $1,920 | $23,040 | C | S-WS01A-049 |
| GPT-Live-Transcribe (`openai/gpt-live-transcribe`) | GA | 1.020 | $10.20 | $204 | $2,040 | $24,480 | C | S-WS01A-006;S-WS01A-003 |
| GPT-Realtime-Whisper (`openai/gpt-realtime-whisper`) | GA | 1.020 | $10.20 | $204 | $2,040 | $24,480 | C | S-WS01A-006;S-WS01A-007 |
| IBM Watson Speech to Text (service default model, no model parameter) (`ibm/watson-speech-to-text`) | GA | 1.272 | $12.72 | $254 | $2,544 | $30,528 | C | S-WS13TABT15-017;S-WS01A-111;S-WS01A-112;S-WS13TABT15-019 |
| IBM Watson Speech to Text - Large Speech Models (LSM) (`ibm/watson-stt-lsm`) | GA | 1.272 | $12.72 | $254 | $2,544 | $30,528 | C | S-WS01A-111;S-WS01A-112;S-WS01A-109 |
| Azure Speech standard speech-to-text ('Azure Transcribe' base models) (`microsoft/azure-transcribe`) | GA | 1.300 | $13.00 | $260 | $2,600 | $31,200 | C | S-WS01A-025;S-WS01A-020 |
| Cloud Speech-to-Text V1, model field unset (service auto-selected model; legacy 'default' family) (`google/speech-to-text`) | GA | 1.440 | $14.40 | $288 | $2,880 | $34,560 | C | S-WS01A-049 |
| Tencent Cloud ASR large-model multilingual engine (16k_multi_lang) (`tencent/16k_multi_lang`) | GA | 2.000 | $20.00 | $400 | $4,000 | $48,000 | C | S-WS01B-072;S-WS01B-179 |
| Tencent Cloud ASR large-model engine (16k_zh_large) (`tencent/16k_zh_large`) | GA | 2.000 | $20.00 | $400 | $4,000 | $48,000 | C | S-WS01B-072;S-WS01B-179 |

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


## Part B — Open-source and commercial licensing assessment, with security and privacy (deliverable 14)

### Key findings

- **Open-weight is not open-source, and the difference changes what you may ship.** Under the programme's single rule (decision W16: a model is open-source only when its weights licence and its code licence are both OSI-approved with no added conditions), the catalogue holds **98 open-source, 97 open-weight and 143 proprietary** records (350 distinct models; 12 leaderboard-only or system entries carry no label). CC BY 4.0, OpenMDW-1.1, the NVIDIA Open Model License and every custom "community" licence fall in open-weight. No model was checked against the OSI Open Source AI Definition, because training data is almost never released [S-WS09-445, S-WS09-002; Tier C].
- **163 licence records give 71 Cleared, 58 Cleared-with-conditions, 14 Restricted, 13 Not permitted and 7 Unknown.** Most "conditions" are CC BY attribution and its bar on added technological restrictions (s.2(a)(5)(B)), pickle-only checkpoints, or a click-through gate. Records are in `data/partials/WS09-licenses.csv`; the verdict scale is in §1.
- **A high rank is not a licence clearance.** Among the top 12 of the diarization board the commercial-use-clear item reads 6 yes, 6 no: non-commercial weights (DiariZen, Sortformer v1), service terms that bar powering a customer's product (pyannoteAI Precision) and an AccessKey SDK (Picovoice Falcon) sit inside that top 12. The local board (B) top 10 reads 9 yes, 1 no; the one "no" is a model whose vendor runtime declares no licence (§7).
- **Code licence and weights licence are separate, and licences move.** DiariZen, CrisperWhisper, FunASR, Rev Reverb, Argmax Pro and the WhisperX pipeline all pair a permissive code licence with restrictive weights or defaults (§3). NVIDIA alone ships weights under CC BY-NC, CC BY, the NVIDIA Open Model License, OpenMDW-1.1 and a non-commercial OneWay licence (§4.2). Two publishers changed a published licence in 2026: soundsgoodai's Zipformer repositories went from Apache-2.0 to CC BY-NC on 2026-07-10, and Edge0's Audio8-ASR repository replaced its licence text with CC BY-NC 4.0 on 2026-07-15 (§4.3). Pin every artefact to a commit SHA and re-read its licence before each release.
- **Cloud data terms diverge widely.** Across the 156 cloud models with a checklist row: no-training-by-default 82 yes / 37 no / 37 unknown; zero-retention option 84 yes / 34 no / 38 unknown; region choice 81 yes / 31 no / 44 unknown; vendor-stated attestations 113 yes / 3 no / 40 unknown. Training on customer audio is on by default for AssemblyAI (US endpoint), ElevenLabs, Cartesia, Gladia (Free and Self-serve), Rev and AirCaps; AWS Transcribe may store voice inputs for service improvement unless an organisation-level opt-out is set; Mistral's Voxtral 3 Public Preview has no opt-out and no ZDR (§8.1).
- **Competing-use and "internal business purposes" clauses are the largest open commercial question for cloud APIs.** The scoring tables mark Alibaba, ByteDance, OpenMoss, Tencent, Smallest, Soniox, Zoom, ElevenLabs (OEM Terms), Modulate and pyannoteAI "not clear" and OpenAI, Speechmatics, AssemblyAI, AWS, Voicegain, Krisp, MiniMax, Rev and Cntxt "clear", on a convention that was never applied uniformly (W26, open). Azure, Mistral, Meta, Naver, Gladia, Reson8 and RTZR terms were not read or not conclusive. Every cloud row is a counsel item (§8.2).
- **"Local" is not "offline".** Telemetry is on by default in pyannote.audio 4.x, Hugging Face Hub libraries, ONNX Runtime official builds from v1.29.0, vLLM, Cactus, OpenVINO tooling and ML Kit; WhisperX alignment downloads ignore `HF_HUB_OFFLINE`; Picovoice validates an AccessKey online; pyannoteAI on-premises requires usage telemetry. Offline operation is documented for most models and tested for none (§9).
- **Artificial Analysis (AA) rows are internal-use only.** 1,527 of 6,580 benchmark rows (23.2%) come from AA. AA's terms bar customer-facing ranking or model-selection use without written consent, and its website terms bar scripted collection, which is how the rows were gathered (flagged for counsel). Presets and in-app guidance must rest on the no-AA variant or on our own benchmark protocol (§12).

### Scope and evidence base

- Built from the WS09 licensing report and its WS10 audit corrections, the `licence-openness` side tables (**158** verified rows) and the three integration checklists (cloud 156 models, local 145, diarization 117; all read 2026-12-14), the model catalogue, and the consent, dataset and runtime findings of WS06, WS07 and WS08. Research dates 2026-12-12 to 2026-12-14.
- Every licence reading is of a published text (licence file, model card, terms page, Hugging Face API field) and is **Tier C**; code read to establish behaviour (telemetry defaults, download calls, `weights_only` flags) is **Tier B**. This programme ran no benchmark, installation, device test or security audit, and gives no legal advice: every verdict is input for counsel.
- Sources were not re-opened for this section except where an audit pass had already re-read them. Where a vendor site could not be read from the research network, the row says "not re-verified" and rests on the recorded evidence.

### 1. How to read the licence evidence

**Verdict scale** (WS09 §1.4, for a commercial, closed-source meeting-notes app that bundles or downloads the component):

| Verdict | Meaning | Records |
|---|---|---|
| Cleared | Weights under MIT, Apache-2.0, BSD or OpenMDW-1.1, confirmed on the card or a LICENSE file. The code licence is permissive **or was not verified**: 13 rows rest on the weights licence alone (WS10, WS09-N-07) | 71 |
| Cleared-with-conditions | Commercial use and redistribution allowed, with an obligation or risk needing product or legal action: CC BY attribution and the technological-measures clause, NVIDIA licence notice and termination terms, a gate on automated download, pickle-only formats, inconsistent metadata, base-LLM licence dependency | 58 |
| Restricted | Commercial use only within limits: revenue or user threshold, registration, a paid or proprietary licence, or use-policy restrictions that must be passed on | 14 |
| Not permitted | Non-commercial, research-only or academic-only | 13 |
| Unknown | Licence text unread, or metadata conflicts and cannot be resolved | 7 |

Verdicts by component group (computed from `data/partials/WS09-licenses.csv`, the 163 records in scope):

| Component group | Cleared | Cleared-with-conditions | Restricted | Not permitted | Unknown | Total |
|---|---|---|---|---|---|---|
| ASR weights | 34 | 38 | 5 | 6 | 1 | 84 |
| Audio-LLM weights | 9 | 4 | 3 | 2 | 0 | 18 |
| Diarization weights, pipelines and clients | 1 | 7 | 3 | 4 | 3 | 18 |
| Speaker-embedding weights | 0 | 7 | 0 | 0 | 0 | 7 |
| VAD, denoise and alignment | 6 | 2 | 2 | 0 | 1 | 11 |
| SSL encoders | 0 | 0 | 0 | 1 | 2 | 3 |
| Runtimes, libraries and SDKs | 21 | 0 | 1 | 0 | 0 | 22 |
| **All records** | **71** | **58** | **14** | **13** | **7** | **163** |

Source: WS09 licence matrix [S-WS09-001, S-WS09-002, S-WS09-003; Tier C]. Records are keyed by `model_or_component_id`, not by line number, because the audit merged and added rows.

### 2. Licence classes: open-source, open-weight and proprietary

#### 2.1 The rule and the counts

- **Rule (W16, brief §2 item 4).** `open-source` only when the weights **and** the code are under OSI-approved licences (MIT, Apache-2.0, BSD-2/3, MPL-2.0, GPL/LGPL/AGPL, ISC) with no added field-of-use or attribution-of-use condition. Everything else with downloadable weights is `open-weight`: CC BY, CC BY-NC, custom and community licences, "Apache-2.0 with additional conditions", and any model whose code licence cannot be established. A click-through gate does not change the class. `proprietary` means no downloadable weights.
- **OpenMDW-1.1 is open-weight under this rule.** It is not on the OSI approved-licence list and `opensource.org/license/openmdw-1-1` returns 404 (checked 2026-12-13) [S-WS09-445, S-WS09-002]. CC BY 4.0 is not a software licence and is not OSI-approved [S-WS09-020].
- **The label was inconsistent before W16.** Permissive licences were split 70 open-source / 46 open-weight across the catalogue. `scripts/apply_openness.py` now writes a verified override for each of the **158** rows of the `licence-openness` tables (82 open-source, 76 open-weight) and applied **15 label changes**. **8** records stay ambiguous (for example `openai/whisper`, whose checkpoint licence is undisclosed on the base record) and **77** licence-text mismatches between the verified rows and the catalogue text are queued for hand review (`data/reconcile/openness-normalisation.md`).
- **Changes that matter.** `m-bain/whisperx`, `pyannote/speaker-diarization-3.1`, `narcotic-sh/senko`, `modelscope/3d-speaker-diarization` and `microsoft/notsofar1-baseline` moved to open-weight because a required component is CC BY, NC or unestablished. `moonshotai/kimi-audio-7b(-instruct)` moved to open-weight because the official inference path needs the GLM-4-Voice tokenizer under a custom licence. `mistralai/voxtral-mini-4b-realtime-2602` moved to open-weight because its card's licence section adds a use condition to Apache-2.0. `coherelabs/cohere-transcribe-03-2026`, `ibm-granite/granite-speech-4.1-2b` and `qwen/qwen2-audio-7b` moved to open-source (both licences OSI, no added condition).

Catalogue records by type and openness class (`data/model-catalog.json`, distinct models only; the 8 records flagged `count_as_distinct_model: false` are left out, W14):

| Category | open-source | open-weight | proprietary | no label |
|---|---|---|---|---|
| dedicated-asr | 48 | 55 | 115 | 1 |
| audio-llm | 28 | 11 | 12 | 4 |
| diarization | 7 | 13 | 5 | 1 |
| asr+diarization-service | 0 | 3 | 2 | 6 |
| vad | 1 | 6 | 1 | 0 |
| preprocessing | 9 | 6 | 2 | 0 |
| alignment | 5 | 3 | 0 | 0 |
| os-engine | 0 | 0 | 6 | 0 |
| **All distinct records** | **98** | **97** | **143** | **12** |

The catalogue's own `commercial_use` field reads yes 269, restricted 29, no 16, unknown 36 (distinct records). It is an upstream assertion; §4 lists the 45 records that are not "yes", and §7 shows the stricter checklist reading for ranked models.

#### 2.2 Licence classes and what they require

| Licence | OSI? | Commercial use | Bundle in app or own CDN | Required notices | Gotchas | Source (Tier C) |
|---|---|---|---|---|---|---|
| MIT | Yes | Yes | Yes | Copyright and permission notice | none | S-WS09-030 |
| Apache-2.0 | Yes | Yes | Yes | LICENSE, NOTICE if present, mark changes | patent-suit termination | HF cards |
| BSD-2 / BSD-3 | Yes | Yes | Yes | Reproduce notice in docs of binary distributions | none | S-WS09-058, S-WS09-059 |
| OpenMDW-1.1 | **No** | Yes | Yes ("deal in the Model Materials without restriction") | Retain licence copy and notices of origin | patent and copyright suit termination; no output restrictions | S-WS09-002, S-WS09-445 |
| CC BY 4.0 | No | Yes | Yes | Credit, licence link, change indication (s.3(a)) | s.2(a)(5)(B): no added terms or Effective Technological Measures that restrict recipients' rights; ask counsel about encrypted or DRM-wrapped weights and EULA wording that covers bundled weights | S-WS09-020 |
| NVIDIA Open Model License (2025-10-24) | No | Yes | Yes ("any medium") | Copy of the Agreement and the notice "Licensed by NVIDIA Corporation under the NVIDIA Open Model License" | rights end automatically if guardrails are circumvented; patent and copyright suit termination; Trustworthy AI terms; revocable; Delaware law | S-WS09-001 |
| NVIDIA OneWay Noncommercial License | No | **No** | Non-commercial only | per licence | `nvidia/audio-flamingo-3`: weights limited to non-commercial research (s3.3); checkpoints also under the Qwen Research License | S-WS11OPEN2-017, S-WS13TABT07-009 |
| FunASR Model License v1.1 | No | In text yes; disclaimer says "reference and learning purposes only" | Yes, with attribution | Source, author, model name | non-disparagement clause forfeits the licence; revisions take effect automatically; governing law left as a placeholder | S-WS09-004 |
| Llama 3 Community License | No | Yes (up to 700M MAU at release date) | Yes, with Agreement copy | "Built with Meta Llama 3"; derivative names start "Llama 3" | Acceptable Use Policy incorporated; California law | S-WS09-081 |
| Moonshine AI Community License | No | Only under US$1M annual revenue **and** after registration | Yes, with Agreement and Notice | "Powered by Moonshine AI" | ends when the threshold is crossed; the header says "non-commercial" (C-04) | S-WS09-003 |
| LFM Open License v1.0 | No | Only under US$10M annual revenue | Yes | Licence copy, change notices, NOTICE | separate licence above the threshold; the two LFM3 LICENSE files are byte-identical | S-WS09-028 |
| ABR Open License v1.1 (`abr-ai/niagara-*`) | No | Non-commercial research, or licensees under US$1M annual gross revenue | no sublicensing | per licence | custom code files in the repo are licensed elements | S-WS11OPEN3-028, S-WS13TABT29-018 |
| VoxNexus ASR Community License 1.0 | No | After registration for commercial use | Yes | "Powered by VoxNexus", derivative-naming rules | acceptable-use clause; HF repo is a click-through gate | S-WS13TABT35-010, S-WS08-094 |
| Rev Model Non-Production License (`revai/reverb-*`) | No | **No**: testing, research, personal or evaluation use in non-production environments only | no supply in a commercial activity including SaaS; outputs carry the same limit | per licence | commercial licence from licensing@rev.com | S-WS05-086 |
| TEN VAD Open Source License (Agora) | No | Only to deploy your own Application for your direct End Users | Yes, under the same licence | Apache-2.0 notices | no deployment that competes with Agora; ships inside `moonshine-ai/moonshine-streaming` under an MIT tag (C-14) | S-WS09-418, S-WS09-419 |
| Gemma Terms of Use (Gemma 3n) | No | Yes, with use-based restrictions | Restrictions flow down | Notice | Prohibited Use Policy is an enforceable field-of-use limit. **Gemma 4 is plain Apache-2.0** (page read 2026-12-13; C-08 resolved) | S-WS09-144, S-WS09-423 |
| HAI-DEF Terms; OpenRAIL (brouhaha) | No | Yes, with use restrictions | Only if restrictions pass on as enforceable terms | Notice | health-regulatory authorisation may be needed; texts not re-read | S-WS09-026, S-WS09-203 |
| CC BY-NC(-SA) 4.0; Qwen Research License; Covo-Audio Terms | No | **No** | Non-commercial only | none | Covo-Audio copies the MIT wording and adds "only for academic purposes"; it has no HF licence tag, so tag filters miss it | S-WS09-029, S-WS09-082 |
| Proprietary SDK or service (Argmax Pro, Picovoice, pyannoteAI) | No | Under a paid agreement | Only as the contract allows | per contract | Argmax: "Under NDA". Picovoice: AccessKey, usage reporting, no competing products, no ML training. pyannoteAI: personal, limited, non-exclusive licence; no resale, sub-licensing or "commercial exploitation of its personal account … with third parties"; no training of similar software on results | S-WS09-021, S-WS09-025, S-WS09-426 |

### 3. Code licences versus weights licences

Never infer a weights licence from a repository licence (contradiction C-05). The table lists the pairs where the two differ in a way that changes what you may ship.

| Component | Code licence | Weights licence and conditions | Consequence | Sources (Tier C unless marked) |
|---|---|---|---|---|
| DiariZen (`but-fit/diarizen-*`) | MIT | CC BY-NC 4.0, "research and academic purposes only"; chosen to comply with the most restrictive training sets (RAMC, MSDWild, DIHARD-3). `diarizen-meeting-base` carries an MIT tag but is not among the README checkpoints: Unknown | Cannot ship in a commercial app. Appears on the diarization board | S-WS09-023, S-WS09-052, S-WS09-448, S-WS05-009 |
| CrisperWhisper (`nyralabs/crisperwhisper`) | MIT | CC BY-NC 4.0; v1 deprecated; 2.0 uses a "nyra-health-non-commercial-research" licence | Not permitted | S-WS09-047, S-WS09-234, S-WS09-431 |
| FunASR family (SenseVoice, Paraformer, FSMN-VAD, CAM++) | MIT | FunASR Model License v1.1. Some Hub tags and conversions say Apache-2.0 (C-02) | Treat as the FunASR licence (stricter reading) | S-WS09-004, S-WS09-039, S-WS13TABT31-025 |
| Rev Reverb (`revai/reverb-asr`, `-diarization-v1/-v2`) | Apache-2.0 (README: "applies only to the code not the models") | Gated. WS09 left the weights Unknown; the LICENSE file was read 2026-12-14 and is the **Rev Model Non-Production License** (testing, research, personal or evaluation only; commercial licence on request) | Not for production | S-WS09-079, S-WS09-080, S-WS05-086 |
| Argmax WhisperKit and SpeakerKit | MIT (open SDK, renamed `argmax-oss-swift`) | Pro models proprietary, "Under NDA". Pro SDK priced USD 1.00 to 1.33 per active device per month with online licence renewal every 30 days | Commercial agreement needed; not fully offline | S-WS09-025, S-WS09-063, S-WS08-086 |
| WhisperX | BSD-2-Clause | No weights of its own. Whisper MIT; diarizer pyannote community-1 CC BY 4.0 (gated); **default aligners for fr, de, es, it and vi are CC BY-NC 4.0** (torchaudio VoxPopuli); hi, hr, he, gl and others declare no licence | As shipped it is not commercially clear. Use a licensed `--align_model` or `--no_align` outside English | S-WS09-420, S-WS09-421 (Tier B) |
| Kimi-Audio | MIT and Apache-2.0 (README only, no LICENSE file) | MIT, but the official inference path loads the GLM-4-Voice tokenizer: custom licence, academic use free, commercial use after registration, "Built with glm-4" display, revocable | Open-weight, not open-source; commercial use needs registration | S-WS09-432, S-WS13TABT36-034 |
| Moonshine (`moonshine-ai/moonshine`, `-streaming`) | MIT | English Tiny and Base and all streaming models MIT. Legacy non-English models (Tiny and Base for ar, ja, ko, uk, vi and zh; Base for es) under the Community License. The streaming repo bundles `ten-vad.onnx` under the TEN VAD licence | A full `snapshot_download` pulls restricted files under an MIT tag (C-14). Mirror by explicit file list and exclude `ten-vad.onnx` | S-WS09-003, S-WS09-418, S-WS09-419 |
| WeSpeaker ResNet checkpoints | Apache-2.0 | HF tags say Apache-2.0 on two and CC BY 4.0 on one, but WeSpeaker's policy makes VoxCeleb-trained models CC BY 4.0 | Apply the stricter reading: attribution (C-10) | S-WS09-422, S-WS09-209 |
| `moondream/parakeet-ultra` | none declared for the vendor runtime (Photon/Kestrel); its `kestrel-kernels` dependency grants "no license" without a separate agreement | CC BY 4.0 | The one top-10 local model marked not clear. Kestrel also sends telemetry by default (§9) | S-WS13TABT26-014, S-WS13TABT26-016, S-WS13TABT26-017, S-WS01C-031 |
| TheWhisper (`thestageai/thewhisper-large-v3-turbo`) | MIT | CC BY 4.0 checkpoint; optimised engines and the Apple and Android SDKs under TheStage terms ("Do not redistribute" in the Android SDK) | Use the plain checkpoint path, or sign TheStage terms | S-WS02-062, S-WS13TABT39-014, S-WS13TABT39-015, S-WS13TABT39-016 |
| Phonon-2 (`fermionresearch/phonon-2`) | Apache-2.0 | CC BY 4.0; training audio includes CC BY-SA 4.0 CHiME-6 (NOTICE); the CLI wheel carries "Phonon Nano" engine libraries under the Fermion Community License | Leave the engine libraries out of a bundle, or license them separately | S-WS13TABT40-012, S-WS13TABT40-013, S-WS13TABT40-014 |
| NVIDIA models (NeMo) | Apache-2.0 | CC BY, NVIDIA OML, OpenMDW-1.1 or CC BY-NC by checkpoint (§4.2) | Pin each checkpoint | S-WS09-001, S-WS09-002 |
| MMS (`facebook/mms-*`) | repo MIT, but MMS code CC BY-NC per the fairseq MMS README | CC BY-NC 4.0 | Not permitted | S-WS09-046, S-WS09-122 |
| Vosk models | Apache-2.0 (vosk-api) | Per model: most Apache-2.0; some AGPL, GPL or LGPL; some CC BY-NC-SA | Check each model before bundling | S-WS08-063 |

### 4. Commercial-use and redistribution limits

#### 4.1 Catalogue records that are not commercially clear

The catalogue marks 45 distinct records `commercial_use` = `no` or `restricted` (list below, from `data/model-catalog.json`). The field is an upstream assertion; the rows are grouped by cause underneath.

| Model id | Type, lifecycle | Weights licence as recorded in the catalogue | `commercial_use` | Primary URL |
|---|---|---|---|---|
| `but-fit/diarizen-wavlm-base-s80-md` | diarization, research | CC-BY-NC-4.0 (per DiariZen README for all released weights) | no | https://huggingface.co/BUT-FIT/diarizen-wavlm-base-s80-md |
| `but-fit/diarizen-wavlm-large-s80-md` | diarization, research | CC-BY-NC-4.0 | no | https://huggingface.co/BUT-FIT/diarizen-wavlm-large-s80-md |
| `but-fit/diarizen-wavlm-large-s80-md-v2` | diarization, research | CC-BY-NC-4.0 | no | https://huggingface.co/BUT-FIT/diarizen-wavlm-large-s80-md-v2 |
| `edge0/audio8-asr-0.1b` | audio-llm, GA | CC-BY-NC-4.0 | no | https://huggingface.co/Edge0/Audio8-ASR-0.1B |
| `facebook/mms-1b-all` | dedicated-asr, GA | CC-BY-NC-4.0 | no | https://huggingface.co/facebook/mms-1b-all |
| `facebook/mms-1b-fl102` | dedicated-asr, research | CC-BY-NC-4.0 (HF card and fairseq MMS README) | no | https://huggingface.co/facebook/mms-1b-fl102 |
| `facebook/seamless-m4t-v2-large` | dedicated-asr, research | CC-BY-NC-4.0 | no | https://huggingface.co/facebook/seamless-m4t-v2-large |
| `facebookresearch/denoiser` | preprocessing, deprecated | CC-BY-NC-4.0 | no | https://github.com/facebookresearch/denoiser |
| `google/lstm-rnnt-400kh-(internal)` | dedicated-asr, research | n/a (never released) | no | https://arxiv.org/abs/2204.12092 |
| `nvidia/audio-flamingo-3` | audio-llm, research | NVIDIA OneWay Noncommercial License (portions of dataset generation also subject to the Qwen Research License and OpenAI Terms of Use) | no | https://huggingface.co/nvidia/audio-flamingo-3 |
| `nvidia/canary-1b` | dedicated-asr, retired | CC-BY-NC-4.0 (HF card and Hub API; non-commercial) (S-WS01C-099). The retired NVIDIA-hosted artefact was instead governed by the NVIDIA AI Foundation Models Community Lic... | no | https://huggingface.co/nvidia/canary-1b |
| `nvidia/diar_sortformer_4spk-v1` | diarization, research | CC-BY-NC-4.0 | no | https://huggingface.co/nvidia/diar_sortformer_4spk-v1 |
| `nyralabs/crisperwhisper` | dedicated-asr, deprecated | CC-BY-NC-4.0 | no | https://huggingface.co/nyralabs/CrisperWhisper |
| `revai/reverb-diarization-v2` | diarization, GA | Rev Model Non-Production License (gated; testing/research/personal/evaluation use in non-production environments only; outputs restricted; commercial licence via licensin... | no | https://huggingface.co/Revai/reverb-diarization-v2 |
| `soundsgoodai/zipformer-cr-ctc-transducer-xl-290m` | dedicated-asr, GA | CC-BY-NC-4.0 (since 2026-07-10; the card declared Apache-2.0 on 2026-07-09) | no | https://huggingface.co/soundsgoodai/Zipformer-cr-ctc-transducer-XL-290M |
| `soundsgoodai/zipformer-transducer-xl-290m` | dedicated-asr, GA | CC-BY-NC-4.0 (since 2026-07-10; the card declared Apache-2.0 from 2026-05-12 to 2026-07-10) | no | https://huggingface.co/soundsgoodai/Zipformer-transducer-XL-290M |
| `abr-ai/niagara-19m-batch.en` | dedicated-asr, research | ABR Open License v1.1 (custom; HF tag 'other', license_name applied-brain-research-open-license) | restricted | https://huggingface.co/abr-ai/niagara-19m-batch.en |
| `abr-ai/niagara-38m-batch.en` | dedicated-asr, research | ABR Open License v1.1 (custom; HF tag 'other', license_name applied-brain-research-open-license) | restricted | https://huggingface.co/abr-ai/niagara-38m-batch.en |
| `abr-ai/niagara-84m-batch.en` | dedicated-asr, research | ABR Open License v1.1 (custom; HF tag 'other', license_name applied-brain-research-open-license) | restricted | https://huggingface.co/abr-ai/niagara-84m-batch.en |
| `abr-ai/niagara-9m-batch.en` | dedicated-asr, research | ABR Open License v1.1 (custom; HF tag 'other', license_name applied-brain-research-open-license) | restricted | https://huggingface.co/abr-ai/niagara-9m-batch.en |
| `banafo/kroko-asr` | dedicated-asr, GA | CC-BY-SA, version unstated (community models, per card); repo LICENSE file is empty (0 bytes); Hub metadata license_name 'test' | restricted | https://huggingface.co/Banafo/Kroko-ASR |
| `funasr/paraformer-zh` | dedicated-asr, GA | Contradictory: HF card tag Apache-2.0; FunASR Model Open Source License Agreement v1.1 (MODEL_LICENSE) covers FunASR model weights and derivatives. The FunASR README says... | restricted | https://huggingface.co/funasr/paraformer-zh |
| `google/diarizationlm-8b-fisher-v2` | diarization, research | Llama 3 Community License | restricted | https://huggingface.co/google/DiarizationLM-8b-Fisher-v2 |
| `google/gemma-3n` | audio-llm, GA | Gemma Terms of Use (page last modified 2026-04-01; Gemma 3n listed in its Appendix) + Gemma Prohibited Use Policy; HF licence tag 'gemma' | restricted | https://huggingface.co/google/gemma-3n-E4B-it |
| `google/mlkit-genai-speech-recognition` | os-engine, beta | ML Kit GenAI API Additional Terms of Service (last modified 2025-05-14) | restricted | https://developers.google.com/ml-kit/genai/speech-recognition/android |
| `k2-fsa/sherpa-onnx-speaker-diarization` | diarization, GA | Depends on chosen models: pyannote segmentation-3.0 (MIT; commercial-safe path) or Revai reverb-diarization-v1 (Rev Model Non-Production License - not for production/comm... | restricted | https://k2-fsa.github.io/sherpa/onnx/speaker-diarization/index.html |
| `krisp/voice-sdk` | preprocessing, GA | Proprietary (contact sales) | restricted | https://krisp.ai/developers/ |
| `linto-ai/whisper-timestamped` | alignment, GA | AGPL-3.0 on GitHub, GPLv3 on PyPI (stricter reading applies; WS10 WS06-ID-16) | restricted | https://github.com/linto-ai/whisper-timestamped |
| `liquidai/lfm3-audio-2b` | audio-llm, GA | LFM Open License v1.0 (LicenseRef; Apache-2.0-derived with a USD 10M annual-revenue commercial-use threshold) | restricted | https://huggingface.co/LiquidAI/LFM3-Audio-2B |
| `liquidai/lfm3-omni-2b` | audio-llm, GA | LFM Open License v1.0 (LicenseRef; Apache-2.0-derived with a USD 10M annual-revenue commercial-use threshold) | restricted | https://huggingface.co/LiquidAI/LFM3-Omni-2B |
| `m-bain/whisperx` | asr+diarization-service, GA | Mixed; WhisperX ships no weights of its own (code BSD-2-Clause). ASR: OpenAI Whisper weights via faster-whisper conversions (MIT). Diarization: pyannote speaker-diarizati... | restricted | https://github.com/m-bain/whisperX |
| `mahmoudashraf97/ctc-forced-aligner` | alignment, GA | CC-BY-NC-4.0 | restricted | https://huggingface.co/MahmoudAshraf/mms-300m-1130-forced-aligner |
| `microsoft/mai-transcribe-2-streaming` | dedicated-asr, preview | Cloud preview terms (no weights; see §8.1) | restricted | https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule |
| `mistralai/voxtral-mini-transcribe-3-0` | dedicated-asr, preview | Cloud preview terms (no weights; see §8.1) | restricted | https://docs.mistral.ai/llms.txt |
| `mistralai/voxtral-mini-transcribe-realtime-3-0` | dedicated-asr, preview | Cloud preview terms (no weights; see §8.1) | restricted | https://docs.mistral.ai/llms.txt |
| `mistralai/voxtral-small-transcribe-3-0` | dedicated-asr, preview | Cloud preview terms (no weights; see §8.1) | restricted | https://docs.mistral.ai/llms.txt |
| `picovoice/cheetah` | dedicated-asr, GA | Proprietary (Picovoice account / AccessKey terms; usage metered per second of audio processed) | restricted | https://github.com/Picovoice/speech-to-text-benchmark/blob/master/engine.py |
| `picovoice/cobra` | vad, GA | Proprietary (AccessKey required) | restricted | https://picovoice.ai/docs/cobra/ |
| `picovoice/falcon` | diarization, GA | Proprietary (Picovoice AccessKey; Enterprise agreement after the trial; the repository licence covers wrapper code only) | restricted | https://picovoice.ai/docs/benchmark/speaker-diarization/ |
| `picovoice/leopard` | dedicated-asr, GA | Proprietary (Picovoice account / AccessKey terms) | restricted | https://github.com/Picovoice/leopard |
| `ten-framework/ten-vad` | vad, GA | Apache-2.0 with additional conditions (TEN VAD licence) | restricted | https://huggingface.co/TEN-framework/ten-vad |
| `thestageai/thewhisper-large-v3-turbo` | dedicated-asr, GA | CC-BY-4.0 (repo); engine/SDK terms via TheStage account (not verified) | restricted | https://huggingface.co/TheStageAI/thewhisper-large-v3-turbo |
| `torchaudio/mms_fa` | alignment, GA | CC-BY-NC-4.0 | restricted | https://docs.pytorch.org/audio/main/generated/torchaudio.pipelines.MMS_FA.html |
| `voxnexusai/voxnexus-asr-en-24m-v1` | dedicated-asr, GA | VoxNexus ASR Community License 1.0 (HF tag license:other) | restricted | https://huggingface.co/voxnexusai/VoxNexus-ASR-en-24M-v1 |
| `voxnexusai/voxnexus-asr-zh-28m-v1` | dedicated-asr, GA | VoxNexus ASR Community License 1.0 (HF tag license:other) | restricted | https://huggingface.co/voxnexusai/VoxNexus-ASR-zh-28M-v1 |

Groups, with the evidence for each group in §2.2 and §3:

- **Non-commercial licence.** DiariZen (three checkpoints), Edge0 Audio8, MMS and Seamless, `facebookresearch/denoiser`, `canary-1b`, Sortformer v1, CrisperWhisper, the two soundsgoodai Zipformers, `ctc-forced-aligner`, torchaudio `mms_fa` (all CC BY-NC 4.0), and `audio-flamingo-3` (NVIDIA OneWay Noncommercial). Reverb diarization is "non-production" rather than non-commercial (§3).
- **Revenue or registration threshold.** ABR Niagara (under US$1M annual gross revenue), LFM3 (under US$10M), VoxNexus (registration). Moonshine's legacy non-English models follow the same pattern but the English record is MIT and so is not in this list (§3).
- **Mixed or dependent licences.** WhisperX (aligners, §3), sherpa-onnx diarization (depends on the pyannote segmentation or Reverb model chosen), FunASR Paraformer-zh (card tag Apache-2.0 against the FunASR Model License), Kroko (card says CC BY-SA for community models; the repo `LICENSE` file is empty, 0 bytes), TheWhisper (§3), TEN VAD (Apache-2.0 plus Agora conditions) and `linto-ai/whisper-timestamped` (GitHub says AGPL-3.0, PyPI says GPLv3; the stricter reading applies, which matters for any app that links it).
- **Custom community terms.** Gemma 3n (Gemma Terms of Use), `diarizationlm-8b-fisher-v2` (Llama 3 Community License).
- **Proprietary SDKs and Beta terms.** Picovoice (Leopard, Cheetah, Cobra, Falcon), Krisp Voice SDK, ML Kit GenAI Speech Recognition (additional terms, Beta, no SLA).
- **Preview cloud terms, not a licence.** Mistral Voxtral 3 (three preview records) and MAI-Transcribe-2-Streaming (Foundry preview, retirement listed as 2026-12-04). The "restricted" flag reflects preview status and data terms (§8.1, §13).
- **Never released.** `google/lstm-rnnt-400kh` is a paper system with no public artefact. It is a catalogue entry, not a candidate.

#### 4.2 NVIDIA: one vendor, six licence regimes

The licence changes by checkpoint, not by repository family or by the NeMo code licence (Apache-2.0). Read each model's card and Hub API field before adoption, and pin the commit SHA.

| Checkpoint(s) | Weights licence | Class under W16 | What it means | Source (Tier C) |
|---|---|---|---|---|
| `canary-1b` (v1) | CC BY-NC 4.0 | open-weight, not commercial | Not usable in a commercial app. The NVIDIA-hosted endpoint was retired on 2026-11-23 and the hosted page had presented the service as commercially usable, which conflicts with the HF licence. Conflict preserved | S-WS01C-099, S-WS01C-053 |
| `diar_sortformer_4spk-v1` | CC BY-NC 4.0 | open-weight, not commercial | Not usable in a commercial app | S-WS05-007 |
| `parakeet-tdt-0.6b-v3` (and v2), `canary-1b-v2`, `canary-qwen-2.5b`, `diar_streaming_sortformer_4spk-v2` | CC BY 4.0 (canary-qwen also ships a `LICENSES` file for third-party parts) | open-weight | Commercial use and redistribution allowed with attribution and the s.2(a)(5)(B) restriction (§2.2) | S-WS01C-022, S-WS02-016, S-WS02-017, S-WS09-446, S-WS08-103 |
| `nemotron-speech-streaming-en-0.6b`, `parakeet-unified-en-0.6b`, `parakeet_realtime_eou_120m-v1`, `multitalker-parakeet-streaming-0.6b-v1`, `diar_streaming_sortformer_4spk-v2.1`, `Frame_VAD_Multilingual_MarbleNet_v2.0` | NVIDIA Open Model License (2025-10-24) | open-weight | Commercial use with the licence copy and the "Licensed by NVIDIA Corporation" notice; rights end if guardrails are circumvented | S-WS13TABT09-018, S-WS09-194, S-WS08-097, S-WS02-020, S-WS05-006, S-WS06-319, S-WS09-001 |
| `nemotron-3.5-asr-streaming-0.6b`, `NVIDIA-Nemotron-3.5-Transcribe-30B-A4B`, `Nemotron-3-Diarization` | OpenMDW-1.1 | open-weight (not OSI) | Commercial use and redistribution; the 30B model also carries third-party notices and an unread base-LLM licence | S-WS13TABT09-017, S-WS13TABT09-019, S-WS13TABT09-016, S-WS09-002, S-WS09-445 |
| `audio-flamingo-3` | NVIDIA OneWay Noncommercial License | open-weight, not commercial | Research only; dataset generation also touches the Qwen Research License and OpenAI terms | S-WS11OPEN2-017, S-WS13TABT07-009 |
| `parakeet-ctc-1.1b-asr` as a NIM container or hosted model | NVIDIA Community Model License and the Speech NIM EULA | proprietary service terms | Not commercially clear through NIM. The HF weights of the open Parakeet CTC models are a different artefact (§3 and the table above) | S-WS13TABT08-009, S-WS13TABT08-010 |

Three unresolved points belong to the NVIDIA family:

1. **NIM page against NIM footer.** The NIM page for `nemotron-speech-streaming-en-0.6b` names the NVIDIA Open Model License while the page footer names OpenMDW-1.1. Both are preserved; the Hub card governs the downloaded artefact [S-WS13TABT09-018, S-WS13TABT09-021; Tier C].
2. **Sortformer Core ML conversion (WS08 COM-F07, open).** `FluidInference/diar-streaming-sortformer-coreml` is tagged CC BY 4.0 while citing base model v2.1, whose own licence is the NVIDIA Open Model License. A converted artefact inherits the base licence; the tag may be wrong. Not resolved here [S-WS08-099, S-WS05-006; Tier C].
3. **Licence drift between versions.** v1 is CC BY-NC, v2 is CC BY and v2.1 is the NVIDIA Open Model License; Nemotron 3 moved to OpenMDW-1.1. A model upgrade is a licence review, not a version bump.

#### 4.3 Licences that moved or are inconsistent inside one repository

| Repository | What was seen | Consequence | Source (Tier C) |
|---|---|---|---|
| `soundsgoodai/Zipformer-*-XL-290M` (two repos) | Card declared Apache-2.0 from 2026-05-12; changed to CC BY-NC 4.0 on 2026-07-10 | A copy taken before 2026-07-10 was licensed Apache-2.0 at the time; whether that grant survives is a counsel question. Do not rely on the earlier tag | S-WS11OPEN4-019, S-WS11OPEN4-020, S-WS13TABT37-003 |
| `edge0/Audio8-ASR-0.1B` | Commit 2026-07-15 "Replace license text with CC BY-NC 4.0" | The prior licence text is not recorded here. Treat as non-commercial | S-WS11OPEN2-035, S-WS13TABT17-011 |
| `moonshine-ai/moonshine`, `-streaming` | MIT tag on a repo that also holds Community-licensed non-English files and `ten-vad.onnx` (C-14) | A single licence tag describes only part of the repo. Mirror by explicit file list | S-WS08-091, S-WS09-003, S-WS09-418 |
| Gemma 4 | Plain Apache-2.0 on the licence page read 2026-12-13, while Gemma 3n stays under the Gemma Terms (C-08 resolved) | Do not carry the Gemma 3n restriction over to Gemma 4 | S-WS09-423, S-WS09-144 |
| `banafo/kroko-asr` | The card says CC BY-SA for community models; `LICENSE` file is empty | Treat as unestablished until Banafo confirms | S-WS02-065 |
| Whisper family | Some checkpoint repos record no licence on the base record | The openness label stays ambiguous for `openai/whisper` (§2.1) | S-WS09-030 |

The two licence changes dated 2026 were seen in repository history, not announced by the vendor. The research was a single reading on 2026-12-12 to 2026-12-14, so the number of repositories that changed after that date, or changed before without a trace, is unknown.

#### 4.4 Practicalities of the common permissive and attribution licences

- **CC BY 4.0 (most NVIDIA Parakeet and Canary weights, WeSpeaker checkpoints, Phonon-2, TheWhisper).** Credit the creator, link the licence and indicate changes (s.3(a)). Section 2(a)(5)(B) bars adding terms or "effective technological measures" that restrict what recipients may do with the licensed material. Whether an encrypted or DRM-wrapped model file, or an end-user agreement that restricts extraction of bundled weights, breaches this is a **counsel question**, not an answer this programme can give [S-WS09-020, S-WS02-110; Tier C].
- **Apache-2.0 and MIT.** Ship the licence and NOTICE files; patent-termination applies to Apache-2.0 [S-WS09-030; Tier C].
- **NVIDIA Open Model License.** Ship the agreement and the notice string; do not circumvent guardrails; the licence is revocable and governed by Delaware law [S-WS09-001; Tier C].
- **FlexML runtime and AMD `.rai` caches (WS08 COM-F17, open).** whisper.cpp's optional VitisAI path needs AMD XRT, a FlexML runtime binary of unstated licence and AMD `.rai` caches; the fork is MIT but states no licence for those binaries and the dependency release shows no licence text. Their redistribution terms are unverified: treat them as user-installed, not bundled [S-WS08-088, S-WS09-060; Tier C]. Qualcomm QAIRT runtime terms are also unread, and FluidAudio's model list mixes weight licences (its Bark 3.0 entry is recorded as CC BY-NC 4.0) [S-WS08-070, S-WS08-079; Tier C].

### 5. Gated repositories

A gate means that an automated download (first-run fetch, CI, a user's device) needs a Hugging Face token from an account that accepted the terms. Gating does not change the licence class (§2.1).

| Repository | Gate | Weights licence | WS09 verdict | Source (Tier C) |
|---|---|---|---|---|
| `ai4bharat/indic-conformer-600m-multilingual` | auto click-through | MIT (HF tag) | Cleared-with-conditions | S-WS09-101 |
| `ai4bharat/indicconformer` | auto | CC BY 4.0 | Cleared-with-conditions | S-WS09-102 |
| `ai4bharat/indic-seamless` | auto | CC BY-NC 4.0 | Not permitted | S-WS09-228 |
| `google/gemma-3n-e4b-it` | manual or click-through | Gemma Terms of Use | Restricted | S-WS09-144 |
| `google/medasr` | auto | HAI-DEF Terms (2024-11-15) | Restricted | S-WS09-147 |
| `coherelabs/cohere-transcribe-03-2026` | auto | Apache-2.0 | Cleared-with-conditions | S-WS09-112 |
| `pyannote/segmentation-3.0` | auto; HF contact-info click-through | MIT | Cleared-with-conditions | S-WS09-204 |
| `pyannote/speaker-diarization-3.1` | auto | MIT (pipeline config) | Cleared-with-conditions | S-WS09-205 |
| `pyannote/speaker-diarization-community-1` | auto; shares HF account information and consents to pyannote marketing email | CC BY 4.0 | Cleared-with-conditions | S-WS09-206, S-WS09-024 |
| `pyannote/brouhaha` | auto | OpenRAIL | Restricted | S-WS09-203 |
| `revai/reverb-asr`, `reverb-diarization-v1`, `reverb-diarization-v2` | auto; shares HF account information; the `LICENSE` file sits behind the gate | Rev Model Non-Production License (read 2026-12-14; WS09 had left these Unknown) | Not for production | S-WS09-235, S-WS09-236, S-WS09-237, S-WS05-086 |

For contrast, the three Nemotron 3 / 3.5 repositories under OpenMDW-1.1 report `gated=false` in the Hub API (read 2026-12-14), so they download without a token [S-WS13TABT09-017, S-WS13TABT09-016, S-WS13TABT09-019; Tier C].

What gating means in practice:

- `huggingface_hub` sends the logged-in token implicitly unless `HF_HUB_DISABLE_IMPLICIT_TOKEN=1` is set, so a build machine can leak its token to hosts it did not intend [S-WS09-013; Tier B].
- Under MIT or CC BY a model obtained once may be mirrored to your own CDN with its notices. An ungated third-party mirror of pyannote segmentation-3.0 exists (`csukuangfj/sherpa-onnx-pyannote-segmentation-3-0`); its provenance is the mirror owner's, not pyannote's [S-WS09-115; Tier C]. Mirroring cannot cure a non-commercial licence.
- Marketing-email consent is part of the pyannote community-1 gate. The consent belongs to whoever owns the HF account, so use a company account and a documented process.
- The Reverb repositories keep even the licence behind the gate, so the licence cannot be checked before accepting the terms.

### 6. Dataset licences that affect evaluation and fine-tuning

Dataset terms matter in two ways: for the evaluation suite a product team would run (spec §11), and for any fine-tuning. The licence readings below are research notes from WS07, not legal advice. The "training reading" column is the programme's inference from the licence text and is not tested in any court or by counsel.

| Dataset | Licence | Internal commercial evaluation (WS07) | Training or fine-tuning reading (inference) | Source (Tier C) |
|---|---|---|---|---|
| AMI (SDM, MDM, IHM) | CC BY (version not stated on the overview; HF card says cc-by-4.0) | Yes, with attribution | Not restricted by the licence; attribution if redistributed | S-WS07-101 |
| NOTSOFAR-1 | Data CC BY 4.0, code MIT | Yes | Not restricted; attribution | S-WS07-114 |
| CHiME-6 | CC BY-SA 4.0 on OpenSLR SLR150 **and** a legacy page that describes a free non-commercial licence plus a GBP 2,000 commercial licence (C13, unresolved) | Yes under CC BY-SA, but ask the organisers | Share-alike may reach adapted material; whether trained weights count is unsettled. Confirm with the organisers | S-WS07-191, S-WS07-192, S-WS07-106 |
| DiPCo | CDLA-Permissive-1.0 | Yes | Permissive | S-WS07-193, S-WS07-111 |
| Earnings-21, Earnings-22 | CC BY-SA 4.0 | Yes | Share-alike question as above | S-WS07-131, S-WS07-133 |
| AliMeeting, AISHELL-4 | CC BY-SA 4.0 | Yes | Share-alike question | S-WS07-116, S-WS07-118 |
| EdAcc | CC BY-SA | Yes | Share-alike question | S-WS07-171 |
| LibriSpeech, Multilingual LibriSpeech, FLEURS | CC BY 4.0 | Yes | Not restricted; attribution | S-WS07-140, S-WS07-148, S-WS07-147 |
| Svarah, IndicVoices, Kathbath | CC BY 4.0, gated (Kathbath packaging CC0) | Yes | Not restricted; gate terms apply | S-WS07-179, S-WS07-182, S-WS07-183 |
| Common Voice | CC0 via the Mozilla Data Collective click-through | Yes | The click-through terms govern access | S-WS07-143, S-WS07-145 |
| VoxPopuli | Data CC0; code and models CC BY-NC 4.0 | Data yes | Models trained with it by Meta are non-commercial (and torchaudio's fr/de/es/it aligners, §3) | S-WS07-150 |
| GigaSpeech, GigaSpeech 2 | Non-commercial under the gated terms, **despite an `apache-2.0` metadata tag** (C3) | No | No | S-WS07-136, S-WS07-137, S-WS07-138 |
| TED-LIUM 3 | CC BY-NC-ND 3.0 | No | No | S-WS07-152 |
| SPGISpeech | Kensho terms: academic research and internal use only | Ask Kensho | No | S-WS07-134 |
| CORAAL | CC BY-NC-SA 4.0 (other licensing options offered) | No (ask ORAAL) | No | S-WS07-173 |
| AfriSpeech-200 | CC BY-NC-SA 4.0, gated | No | No | S-WS07-176 |
| TalkBank (CALLHOME multilingual, Bangor Miami) | TalkBank Ground Rules: CC BY-NC-SA 4.0 unless stated; companies may get access for algorithm development, the data may not be included in models | Ask TalkBank; upload to a cloud API only with zero retention | No | S-WS07-214 |
| AppTek Call-Center Dialogues | CC BY-SA 4.0; "intended exclusively for evaluation and analysis" | Yes | No: evaluation only | S-WS07-213 |
| CS-Dialogue, CS-FLEURS, AfriSwitch | CC BY-NC-SA 4.0, CC BY-NC 4.0, CC BY-NC-SA 4.0 | No | No | S-WS07-002, S-WS07-056, S-WS07-209 |
| MISP-Meeting | Signed non-commercial data licence agreement (PDF not read) | No | No | S-WS07-215 |
| MSDWild | Research-only licence agreement | No | No | S-WS07-169 |
| LDC corpora (Switchboard/Fisher, CALLHOME English, DIHARD, SEAME, Mixer 6) | Paid LDC agreements; terms not verified | Per LDC licence | Per LDC licence | S-WS07-123 |

Consequences, marked as inference:

- **Models trained on restricted data may carry restrictions on the weights.** DiariZen states this directly: its weights are CC BY-NC "to ensure compliance with the most restrictive training datasets" (RAMC, MSDWild, DIHARD-3) [S-WS09-023; Tier C]. Whether the same logic applies to OWSM v4 (CC BY 4.0 weights, public-corpus training data that includes licences of its own) is an **open legal question**; the data list was not audited [S-WS09-120, S-WS09-121, S-WS11OPEN3-005; Tier C].
- **Phonon-2 declares CC BY 4.0 weights and a NOTICE that lists CHiME-6 (CC BY-SA 4.0) among its training audio.** The vendor made its own judgement; this programme did not test it [S-WS13TABT40-012; Tier C].
- **Evaluation does not need the training right.** An internal accuracy measurement on a CC BY-SA or CC BY dataset is routine; sending a TalkBank or other restricted recording to a cloud API is not (zero retention only).
- **Fine-tuning on a customer's meetings is a different question.** The corpora above say nothing about customer data; that needs the customer's consent and the cloud or local terms in §8 and §9.

### 7. Licence and privacy status of the ranked models

The tables in this section **reproduce** the ranks from `data/scoring/results.json` (the same boards the leaderboards section prints) and add the licence and privacy checklist items for each ranked model. Ranks are not recomputed here. None of the licence or privacy columns comes from Artificial Analysis. The checklist values are the readings in the `integration-local`, `integration-cloud` and `integration-diarization` side tables (read 2026-12-14). A "yes" means a published page or file said so on that date; no behaviour was tested. Counts of each checklist item are in §8 and §9.

#### 7.1 Local board B, top 10 (overall-production-local)

| Rank | Model | Weights licence (as read) | Class | Commercial use clear | Redistribution | Ungated download | Offline (documented) | No default telemetry | Primary URL |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `moonshine-ai/moonshine-base` | MIT (English Base); the repo also holds Community-licensed non-English files | open-source | yes | yes | yes | yes | yes | https://huggingface.co/moonshine-ai/moonshine-base |
| 2 | `fermionresearch/phonon-2` | CC BY 4.0 weights; Apache-2.0 code; wheel also carries Fermion Community Licence engine libraries | open-weight | yes | yes | yes | yes | yes | https://huggingface.co/FermionResearch/Phonon-2 |
| 3 | `thestageai/thewhisper-large-v3-turbo` | CC BY 4.0 checkpoint; TheStage SDK and engines under separate terms | open-weight | yes | yes | yes | yes | yes | https://huggingface.co/TheStageAI/thewhisper-large-v3-turbo |
| 4 | `ibm-granite/granite-speech-5.0-470m-turboctc` | Apache-2.0 | open-source | yes | yes | yes | yes | yes | https://huggingface.co/ibm-granite/granite-speech-5.0-470m-turboctc |
| 5 | `moonshine-ai/moonshine-tiny` | MIT (English Tiny) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/moonshine-ai/moonshine-tiny |
| 6 | `openai/whisper-small` | MIT (README) or Apache-2.0 (HF tag) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/openai/whisper-small |
| 7 | `openai/whisper-medium` | MIT (README) or Apache-2.0 (HF tag) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/openai/whisper-medium |
| 8 | `moondream/parakeet-ultra` | CC BY 4.0 weights; vendor runtime (Photon/Kestrel) declares no licence | open-weight | no | yes | yes | yes | no | https://huggingface.co/moondream/parakeet-ultra |
| 9 | `openai/whisper-tiny` | MIT (README) or Apache-2.0 (HF tag) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/openai/whisper-tiny |
| 10 | `nvidia/parakeet-tdt-0.6b-v3` | CC BY 4.0 | open-weight | yes | yes | yes | yes | yes | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |

- **Moonshine Base** is "open-source" for the English file only; the same repository holds Community-licensed non-English files (§3). Whether the ONNX Runtime build that Moonshine bundles carries the Microsoft telemetry described in §9.1 depends on the version it vendors; no traffic was captured, so the "no default telemetry" cell is a documentation reading.
- **Phonon-2 and TheWhisper** are "clear" for the checkpoint path. Their vendor engine libraries and SDKs sit under separate terms (§3).
- **`moondream/parakeet-ultra`** is the one local top-10 model marked "no" on commercial clarity and on default telemetry: its Photon/Kestrel runtime declares no licence for the `kestrel-kernels` dependency and sends telemetry about every 60 seconds to `api.moondream.ai` with no opt-out documented [S-WS13TABT26-014, S-WS13TABT26-017; Tier C].
- **Whisper tiny, small and medium** carry MIT in the README and Apache-2.0 in the Hub tag; both are permissive, so the verdict is the same.
- **Parakeet-tdt-0.6b-v3** is CC BY 4.0: commercial use with attribution, class open-weight (§4.2).

#### 7.2 Local real-time board, 7 ranked

| Rank | Model | Weights licence (as read) | Class | Commercial use clear | Redistribution | Ungated download | Offline (documented) | No default telemetry | Primary URL |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `nvidia/nemotron-3.5-asr-streaming-0.6b` | OpenMDW-1.1 | open-weight | yes | yes | yes | yes | yes | https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b |
| 2 | `moonshine-ai/moonshine-streaming-medium` | MIT | open-source | yes | yes | yes | yes | yes | https://huggingface.co/moonshine-ai/moonshine-streaming-medium |
| 3 | `moonshine-ai/moonshine-streaming-small` | MIT | open-source | yes | yes | yes | yes | yes | https://huggingface.co/moonshine-ai/moonshine-streaming-small |
| 4 | `moonshine-ai/moonshine-streaming-tiny` | MIT | open-source | yes | yes | yes | yes | yes | https://huggingface.co/moonshine-ai/moonshine-streaming-tiny |
| 5 | `openai/whisper-tiny` | MIT (README) or Apache-2.0 (HF tag) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/openai/whisper-tiny |
| 6 | `openai/whisper-base` | MIT (README) or Apache-2.0 (HF tag) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/openai/whisper-base |
| 7 | `alphacephei/vosk-model-en-us` | Apache-2.0 (this model; other Vosk models are AGPL, LGPL or NC) | open-source | yes | yes | yes | yes | yes | https://alphacephei.com/vosk/models/vosk-model-en-us-0.22.zip |

The seven ranked models are the only local streaming models with enough scored evidence. The Nemotron 3.5 ASR streaming model is OpenMDW-1.1 (not OSI), the Moonshine streaming models bundle `ten-vad.onnx` under the TEN VAD licence (exclude it when mirroring, §3), and the Whisper and Vosk entries are permissive.

#### 7.3 Diarization board, top 12

| Rank | Model | Weights licence (as read) | Class | Commercial use clear | Ungated download | Offline (documented) | No default telemetry | Primary URL |
|---|---|---|---|---|---|---|---|---|
| 1 | `nvidia/nemotron-3-diarization` | OpenMDW-1.1 | open-weight | yes | yes | yes | yes | https://huggingface.co/nvidia/Nemotron-3-Diarization |
| 2 | `nvidia/diar_streaming_sortformer_4spk-v2` | CC BY 4.0 | open-weight | yes | yes | yes | yes | https://huggingface.co/nvidia/diar_streaming_sortformer_4spk-v2 |
| 3 | `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` | OpenMDW-1.1 (third-party notices; base-model licence unread) | open-weight | yes | yes | yes | yes | https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B |
| 4 | `pyannoteai/precision-2` | Proprietary service (pyannoteAI Terms) | proprietary | no | no | no | no | https://www.pyannote.ai/terms-of-use |
| 5 | `pyannoteai/precision-3` | Proprietary service (pyannoteAI Terms) | proprietary | no | no | no | no | https://www.pyannote.ai/terms-of-use |
| 6 | `nvidia/diar_streaming_sortformer_4spk-v2.1` | NVIDIA Open Model License | open-weight | yes | yes | yes | yes | https://huggingface.co/nvidia/diar_streaming_sortformer_4spk-v2.1 |
| 7 | `but-fit/diarizen-wavlm-large-s80-md` | CC BY-NC 4.0 weights; MIT code | open-weight | no | yes | yes | yes | https://huggingface.co/BUT-FIT/diarizen-wavlm-large-s80-md |
| 8 | `pyannote/speaker-diarization-community-1` | CC BY 4.0 (gated); MIT code | open-weight | yes | no | yes | yes | https://huggingface.co/pyannote/speaker-diarization-community-1 |
| 9 | `assemblyai/assemblyai-stt-3-7` | Proprietary service (AssemblyAI ToS) | proprietary | yes | n/a | no | n/a | https://www.assemblyai.com/legal/terms-of-service |
| 10 | `nvidia/diar_sortformer_4spk-v1` | CC BY-NC 4.0 | open-weight | no | yes | yes | yes | https://huggingface.co/nvidia/diar_sortformer_4spk-v1 |
| 11 | `picovoice/falcon` | Proprietary SDK (Picovoice Terms, AccessKey) | proprietary | no | no | no | no | https://picovoice.ai/docs/terms-of-use/ |
| 12 | `but-fit/diarizen-wavlm-large-s80-md-v2` | CC BY-NC 4.0 weights; MIT code | open-weight | no | yes | yes | yes | https://huggingface.co/BUT-FIT/diarizen-wavlm-large-s80-md-v2 |

- The board mixes **cloud services, research checkpoints and local models**. Cloud rows are scored on the service terms, not on a weights licence.
- **W26 is not applied.** AssemblyAI's "commercial use clear" is "yes" while pyannoteAI Precision is "no", yet both are services whose terms restrict competing use. The column is therefore not comparable across the cloud rows (§8.2).
- Sortformer v2 (CC BY 4.0) and v2.1 (NVIDIA OML) are both on this board; Sortformer v1, DiariZen and Picovoice Falcon sit in the top 12 with "no" (§4.1). A high rank on this board is a measurement result, not a licence clearance.
- **Untested combinations.** The board ranks single systems. Any pairing of an ASR model with a diarization model (for example Parakeet with Sortformer) is a **proposed architecture**: no pairing was run, and the licence of each part must hold on its own.

#### 7.4 Cloud boards: top 10 of cloud-batch, cloud-realtime and overall-production

The table is the union of the three top-10 lists (20 models). "Boards" gives each rank. **Artificial Analysis rows underlie some cloud-board inputs and are internal-use only (§12); the privacy columns here do not come from AA.** The no-AA variant (`results-noaa.json`) is the basis for any shareable preset.

| Boards (rank) | Model | Zero-retention option | No training by default | Region choice | Attestations stated | BYOK feasible | Primary URL (training row) |
|---|---|---|---|---|---|---|---|
| A #1 | `microsoft/mai-transcribe-2.5` | yes | unknown | yes | unknown | yes | https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/speech-to-text/data-privacy-security |
| A #2, OP #1 | `assemblyai/assemblyai-stt-3-7` | no | no | yes | yes | yes | https://www.assemblyai.com/docs/data-retention-and-model-training |
| A #3, OP #2 | `elevenlabs/scribe_v2` | yes | no | yes | yes | yes | https://elevenlabs.io/terms-of-use |
| A #4, OP #3 | `elevenlabs/scribe_v3` | yes | no | yes | yes | yes | https://elevenlabs.io/terms-of-use |
| A #5, OP #4 | `microsoft/mai-transcribe-2` | yes | unknown | yes | unknown | yes | https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/speech-to-text/data-privacy-security |
| A #6, OP #10 | `zoom/zoom-scribe-en-pro-v2.1` | unknown | yes | unknown | yes | unknown | https://zoom.us/terms |
| A #7, OP #7 | `google/gemini-transcribe-1` | yes | yes | yes | yes | yes | https://aistudio.google.com/docs/models/gemini-transcribe-1 |
| A #8 | `assemblyai/universal-3-5-pro` | no | no | yes | yes | yes | https://www.assemblyai.com/docs/data-retention-and-model-training |
| A #9 | `ibm-granite/granite-speech-3.3-8b` | no | yes | no | unknown | unknown | https://replicate.com/terms |
| A #10 | `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` | unknown | unknown | unknown | unknown | yes | https://huggingface.co/docs/inference-providers/security |
| C1 #1 | `aircaps/aircaps-live-1` | yes | no | no | unknown | yes | https://aircaps.ai/docs/data-privacy |
| C1 #2, OP #6 | `zoom/zoom-scribe-en-pro` | unknown | yes | unknown | yes | unknown | https://zoom.us/terms |
| C1 #3, OP #8 | `meta/muse-voice-transcribe-1.0` | yes | yes | unknown | unknown | yes | https://dev.meta.ai/docs/pricing-rate-limits |
| C1 #4 | `reson8/rumble-2` | yes | yes | yes | yes | unknown | https://docs.reson8.dev/security-compliance/ |
| C1 #5 | `soniox/stt-rt-v5` | yes | yes | yes | yes | yes | https://docs.soniox.com/security-and-privacy |
| C1 #6, OP #5 | `assemblyai/assemblyai-stt-3-7-realtime-agent` | yes | no | yes | yes | yes | https://www.assemblyai.com/docs/data-retention-and-model-training |
| C1 #7 | `zoom/zoom-scribe-en` | unknown | yes | unknown | yes | unknown | https://zoom.us/terms |
| C1 #8 | `assemblyai/universal-3-6-pro` | yes | no | yes | yes | yes | https://www.assemblyai.com/docs/data-retention-and-model-training |
| C1 #9, OP #9 | `google/gemini-transcribe-live-1` | yes | yes | yes | yes | yes | https://aistudio.google.com/docs/models/gemini-transcribe-live-1 |
| C1 #10 | `zoom/zoom-scribe-multilingual` | unknown | yes | unknown | yes | unknown | https://zoom.us/terms |

- **A "yes" for zero retention is route- or plan-specific.** Gemini: only through the Google Cloud Gemini platform route. ElevenLabs: Enterprise only. OpenAI: after approval. Mistral: on request, pay-as-you-go, not for batch or files. Meta: qualified teams. Read §8.1 before relying on a "yes".
- **"No training by default" is "no" for AssemblyAI (US endpoint) and ElevenLabs** at the top of these boards. Both offer opt-outs; neither default protects meeting content.
- **Soniox `stt-rt-v5`** ranks on the real-time board but is deprecated, with removal on 2026-12-15 and automatic routing to v6. Any later measurement under that id is a v6 measurement (§13).
- **Microsoft's two MAI-Transcribe rows** have "unknown" for training and attestations because the Azure pages cited do not state them; the DPA page returned 403 and was not re-verified.

### 8. Cloud terms of service

#### 8.1 Data policies by vendor and route

Checklist totals across the 156 cloud models with a row: no-training-by-default 82 yes / 37 no / 37 unknown; zero-retention option 84 yes / 34 no / 38 unknown; region choice 81 yes / 31 no / 44 unknown; vendor-stated attestations 113 yes / 3 no / 40 unknown; BYOK feasible 124 yes / 1 no / 31 unknown. "Unknown" is recorded where no page stated the point. The rows below summarise the vendors that appear in the ranked tables or that a meeting-notes app is most likely to route to. Sub-processor lists, BAA terms and SOC/ISO reports were mostly not collected.

| Vendor and route | Training on your content, by default | Retention and no-retention route | Residency | Attestations (as stated) | Sources (Tier C) |
|---|---|---|---|---|---|
| OpenAI API | Not used unless you opt in (since 2023-03-01) | `/v1/audio/transcriptions`: no abuse-monitoring retention. `/v1/realtime`: 30 days. ZDR by prior approval | Audio endpoints can store and process in the US or Europe (EEA and Switzerland) for eligible organisations; 10% uplift for models released from 2026-03-05 | SOC 2 Type 2; ISO 27001:2022 and 27017, 27018, 27701; DPA; BAA on request | S-WS09-300, S-WS09-301, S-WS09-439, S-WS01A-009 |
| Gemini API (AI Studio) | **Unpaid tier: used to improve products, human reviewers may read it.** Paid tier: not used | Paid: logged for a limited period; Files API persists until deleted. Guaranteed ZDR only on the Google Cloud Gemini platform route | Not stated for the API | Not read | S-WS09-303, S-WS09-307 |
| Google Cloud Speech-to-Text | No logging by default; logging is opt-in for a discount | Default is no logging | Regional locations (for example us-central1, europe-west4, asia-southeast1) | ISO 27001, 27017, 27018; SOC 1, 2, 3; HIPAA BAA | S-WS09-326, S-WS09-327, S-WS01A-104 |
| Azure Speech and MAI-Transcribe | No statement on the cited page (unknown) | Real-time and fast transcription: no data at rest. Batch: output in customer or Microsoft storage; delete API or `timeToLive` | Processing stays in the resource's region or data zone | SOC and ISO lists not read; DPA page returned 403 | S-WS09-322, S-WS01A-024 |
| AWS Transcribe | **May store and use voice inputs to improve AWS services unless an AWS Organizations AI-services opt-out policy is set** (the opt-out deletes stored copies) | Delete APIs for job data | Improvement copies may be stored in another Region | Not read | S-WS09-324, S-WS09-325 |
| AssemblyAI | **US endpoint trains by default.** Opt out on a paid plan (Data Controls), with a signed BAA, or by using the EU endpoint | ZDR only for streaming, sync and dictation. Async: uploads kept until the TTL (24 to 48 h, minimum 1 h), transcripts 30 days | US and EU endpoints | SOC 2; BAA self-serve on a paid plan | S-WS09-308, S-WS09-310, S-WS11CLOUD5A-011, S-WS11CLOUD5A-012 |
| ElevenLabs (Scribe) | **On by default** (Terms of Use 4(d)); the opt-out is not retroactive | History kept by default. Zero Retention Mode is Enterprise only (`enable_logging=false`) | Enterprise only (EU, India, Singapore) | Stated on the Terms and security pages | S-WS01A-106, S-WS01A-107, S-WS09-313, S-WS13TABT18-020 |
| Zoom (Scribe) | Terms of Service s10.2: no training unless authorised | Retention and residency not documented | Not documented | SOC 2 Type II | S-WS13TABT41-033, S-WS13TABT41-036 |
| Meta (Muse) | Standard mode not used for training | ZDR for qualified teams | Supported-countries list only | Not found | S-WS01A-084, S-WS11CLOUD4-008 (legal pages returned HTTP 503 from the research network: not re-verified) |
| Soniox | Never used to improve models | Real-time: nothing stored. Async: deleted after 30 days | Per-project region (US, EU, Japan, India) | SOC 2 Type 2, ISO 27001:2022, GDPR, HIPAA | S-WS09-316, S-WS09-442, S-WS13TABT17-001 |
| Speechmatics | Opt-in, off by default (pricing page; supersedes the WS09 "unknown") | Real-time: not stored. Batch SaaS: 7 days, deletable earlier | EU1, US1, AU1 | ISO 27001:2022, SOC 2 Type II, HIPAA | S-WS01B-002, S-WS09-311, S-WS09-440, S-WS09-441 |
| Reson8 | Not used (zero retention by default) | Zero retention by default | Hosted in the Netherlands | ISO 27001; no SOC 2 or BAA stated | S-WS11CLOUD4-023, S-WS11CLOUD4-013 |
| AirCaps | **On by default** (Free and Paid); paid accounts can opt out, which also makes streaming zero-retention | Zero retention only after opting out | US only | None found | S-WS12ORPHB-004 |
| Rime | No training unless opt-in | STT retention not stated | Not stated | SOC 2 Type II and HIPAA (company level) | S-WS13TABT38-006, S-WS12ORPHA-026 |
| Cartesia | **On by default**; opting out affects future use only | ZDR is Enterprise only | Not stated | Not stated | S-WS13TABT18-008, S-WS13TABT18-013, S-WS13TABT18-014 |
| Gladia | **Training on by default for Free and Self-serve plans** (opt-out in Settings > Data retention); Pro is opted out by default. The security notice (2026-11-04) says only Free is used, which conflicts; the stricter pricing statement is used | Audio 30 days, transcripts 90 days; ZDR by agreement | Sub-processors at the vendor trust page | ISO 27001 status differs between pages | S-WS09-317, S-WS01B-022, S-WS01B-177 |
| Rev.ai | **Rev Terms (2026-10-14): speech-to-text Customer Content may be used for continuous training of Rev's ASR models** (generative-AI training excluded); no opt-out found. The security page's "never train external AI models" says nothing about Rev's own models | Streaming ZDR with `delete_after_seconds=0` | Not stated | SOC 2 Type II; HIPAA (enterprise) | S-WS09-318, S-WS11CLOUD8-007, S-WS13TABT19-030 |
| Alibaba Model Studio | "Will never use your data for model training" | Data stored for up to 30 days; ZDR only for `qwen-audio-asr-flash` 3.1 and later | Per region | SOC 2 stated | S-WS09-329, S-WS01B-164, S-WS13TABT01-001 |
| Mistral (Voxtral API) | Default **unknown** (C-11). **Voxtral 3 Public Preview has no opt-out and no ZDR, and preview data may be used for training** | ZDR on request, pay-as-you-go only, stateless calls (not `/v1/files` or batch) | Not read | Not read; legal pages returned HTTP 503 | S-WS09-320, S-WS09-443, S-WS09-444, S-WS01B-159, S-WS01B-160, S-WS01B-161 |
| Groq (hosted Whisper) | Not retained by default | May log up to 30 days; self-serve ZDR | GCP, United States | Not read | S-WS01C-003 |
| Replicate (route for open models such as Granite) | Not stated | Predictions auto-removed after 1 hour | US-only subprocessors | No compliance page found | S-WS01C-082, S-WS01C-124 |
| pyannoteAI (Precision, community-1-cloud) | **Never used** (Terms s16; policy statement) | Audio URLs: no copy. Media API uploads: deleted within 48 h. Job outputs: 24 h. Policy keeps job input data for 18 months after contract end (audio coverage unclear) | Core services in the EEA; choose the "EU" region to keep processing in the EEA | Trust Center referenced, not checked | S-WS09-426, S-WS09-427, S-WS09-428 |
| AmiVoice (Advanced Media) | **Default is data provision** (Terms Art. 7); no-log endpoints are billed higher | Sync and WebSocket no-log: memory only. Async: result kept 7 days | Japan only | ISO 27001, PrivacyMark | S-WS13TABT16-007, S-WS01B-174 |

Reading the table:

- **Consumer-looking defaults appear in business-grade services.** AssemblyAI (US endpoint), ElevenLabs, Cartesia, Gladia, AirCaps and AmiVoice default to a training or improvement licence on customer content; AWS Transcribe may store inputs unless an organisation-level policy is set. For meeting audio, the product default should be the vendor's no-training or zero-retention route, with a check at connection time.
- **"No training" is not "no retention".** Soniox, OpenAI and pyannoteAI differ in how long inputs and outputs survive. A "delete meeting" feature must call each provider's delete API where one exists (§9.4).
- **Lifecycle risk sits in the same table.** Mistral's Voxtral 3 is a public preview with no ZDR; Alibaba's `qwen3-asr-flash` goes offline on 2027-03-01 (§13).

#### 8.2 Competing-use and "internal business purposes" clauses

Several cloud terms limit who may use the service and for what. A meeting-notes product that returns transcripts to paying users can be inside or outside these clauses depending on the wording. **Decision W26** set a convention (a narrow clause on building a competing model or product: "yes"; a field-of-use clause that could reach a meeting-notes app: "no") but it was **not applied uniformly** and is queued for counsel. The table shows what the scoring tables recorded and the clause as read on 2026-12-14. It is not legal advice.

| Service (model id) | Scored | Clause and reading (2026-12-14, not legal advice) | Evidence ids | Primary URL |
|---|---|---|---|---|
| `alibaba/fun-asr` | no | Model Studio product terms 4.48.1(d)(v) forbid reselling the service and using it or its Output 'to train or develop products or services that compete with Alibaba Cloud and/or its affiliates' products and services'. This is a field-of-use clause; counsel should review it for a meeting-notes product. Unlike narrower competitor clauses scored yes elsewhere (no use of Output to build competing AI models, or no competing transcription product), this one covers products and services of any Alibaba Cloud affiliate, so a meeting-notes app may fall under it. | S-WS13TABT01-003 | https://www.alibabacloud.com/help/en/legal/latest/alibaba-cloud-international-website-product-terms-of-service-v-3-8-0 |
| `tencent/16k_zh_large` | no | Tencent Cloud ToS 7(c) (updated 2025-12-04, read live 2026-12-14) forbids using the Services '(iii) ... as benchmarking or in any manner that is competitive with the Services' and '(iv)' reselling or distributing them separate from an integrated Application. The benchmarking and competitive-use ban is a field-of-use clause, so not clear; counsel should review it for a meeting-notes product. Not legal advice. | S-WS13TABT30-024 | https://www.tencentcloud.com/document/product/301/9248 |
| `smallest/pulse` | no | ToS (re-read 2026-12-14), 'Your Content, Input and Output' (b): 'You may not sell or share the Output with any third parties for commercial benefit or purposes.' A meeting-notes app that returns transcripts to paying users would share Output for commercial benefit, so commercial use for this product is not clear without counsel review or an Enterprise agreement that overrides it. Not legal advice. | S-WS13TABT31-004 | https://smallest.ai/terms-of-service |
| `soniox/stt-async-v6` | no | ToS (last updated 2026-06-29, read 2026-12-14) s3 grants use 'for your internal business or development purposes' and allows outputs 'in your own applications, products, and workflows', but s3, s6 and s7 forbid using the Services or outputs to 'develop any model, AI system, speech system ... or competing product or service'; the s7 carve-out for outputs used inside your own end-user applications applies only 'provided such use does not otherwise violate the competitive ... restrictions'. | S-WS13TABT17-001, S-WS13TABT17-002 | https://soniox.com/policies/terms-of-service |
| `zoom/zoom-scribe-en` | no | The Zoom API License and Terms of Use (linked as 'API Terms of Use' from zoom.ai; last updated 2021-04-27; 'Zoom APIs' means any API Zoom makes available) license use 'to develop, test, and support your Application, and allow customers of Zoom's services or software to use your integration', and forbid using the APIs to '(i) create ... any material, software, or content that is intended for any use other than use with Zoom's services or software; (ii) recreate the features or functionality of Zoom's services or software', and for benchmarking 'or competi... | S-WS11CLOUD3A-009, S-WS13TABT16-003 | https://explore.zoom.us/docs/en-us/zoom_api_license_and_tou.html |
| `elevenlabs/scribe_v3` | no | Terms of Use (Last Updated 2026-10-09) 1(c): Free users are non-commercial only, and paid-plan users 'may use the Services for commercial purposes'. Embedding the service in a product for end users falls under the OEM Terms (Last Updated 2025-02-28, read live 2026-12-14). They expressly prohibit Free, Starter, Creator and Pro plans from making the Services available. | S-WS01A-106, S-WS13TABT18-021 | https://elevenlabs.io/terms-of-use |
| `modulate/velma-2-stt-batch-english-vfast` | no | Velma Terms (2026-10-16, read 2026-12-14): the licence is 'solely for your internal business purposes' and 'does not permit you to resell, redistribute, or sublicense the Platform or its outputs to third parties without Modulate's prior written consent'; Modulate owns the outputs. Passing transcripts to an app's end users needs written consent. Not legal advice. | S-WS13TABT27-012 | https://www.modulate.ai/velma-terms |
| `pyannoteai/live-1` | no | Not clear: pyannoteAI General Terms (re-read live 2026-12-14, last updated 2026-10-22) s9.1 grant a 'personal, limited and non-exclusive License' and bar 'any form of commercial exploitation of its personal account on the Solution with third parties', transfer or sub-licensing, resale of the Services and communicating the Solution to third parties. The docs market meeting assistants and contact-centre products, but the Terms do not expressly allow powering a customer's product for its end users; WS09 verdict Restricted. Not legal advice. | S-WS09-426 | https://www.pyannote.ai/terms-of-use |
| `bytedance/doubao-asr` | no | Generative-model service terms (re-read 2026-12-14). 3.3: a non-exclusive, non-transferable, revocable licence 'only in mainland China'. 3.7: the service and tools may not be used in products, apps or websites without Volcengine's written (including email) authorisation. 3.14: serving users requires an ICP-filed domain. Commercial use outside mainland China, or without written authorisation, is not clear. Not legal advice. | S-WS11CLOUD7-014 | https://www.volcengine.com/docs/6561/1533787 |
| `openmoss/moss-transcribe-diarize-pro` | no | The public user agreement (effective 2026-06-18, read live 2026-12-14) covers the API platform and s2.7 grants only a personal, revocable, non-transferable, non-exclusive and non-commercial right of use; commercial use, including paid services to third parties, needs a separately signed agreement (s1.5, s2.7) whose terms are not public. Not legal advice. | S-WS13TABT37-001 | https://moss.cn/page/user-agreement |
| `openai/gpt-4o-transcribe-diarize` | yes | Cloud service under the OpenAI Services Agreement (re-read live 2026-12-14; updated 2025-12-01, effective 2026-01-01): business use by the Customer and its End Users; s4.1 Customer owns all Output and OpenAI assigns its rights in Output. Restrictions in s3.3 (e.g. (e) no use of Output to develop competing AI models, (g) no API-key transfer) do not bar commercial meeting transcription. No weights or code licence applies. | S-WS01A-011 | https://openai.com/policies/services-agreement/ |
| `speechmatics/enhanced` | yes | SaaS Terms of Service (re-read 2026-12-14) s3.1.1 license the API for 'Integration of the Software with other software and services in order to produce Integrated Products' (commercial integration allowed). Restrictions: no standalone resale outside Integrated Products (s4.4); no use 'to create, train, or improve ... a similar or competing product' (s4.3). Under these ToS the Containerised Software is for internal non-commercial evaluation only (s4.5); production on-prem needs an Enterprise agreement whose terms are not public. Not legal advice. | S-WS01B-176 | https://www.speechmatics.com/legal/terms-of-service |
| `assemblyai/assemblyai-stt-3-7` | yes | Proprietary paid API sold pay-as-you-go for production use (AI notetakers are a marketed use case); no weights or code licence applies. ToS (effective 2026-12-08) licenses use 'for the internal business purposes of Customer' and forbids building a competing product, competitive benchmarking and EU AI Act high-risk uses; flagged for counsel, not a non-commercial clause. | S-WS13TABT11-009, S-WS01A-032 | https://www.assemblyai.com/legal/terms-of-service |
| `amazon/transcribe` | yes | Commercial use under the AWS Customer Agreement and Service Terms. 50.5 bars using the service to build a substantially similar competing AI service; this narrow clause does not limit a meeting-notes product. | S-WS01A-105 | https://aws.amazon.com/service-terms/ |
| `voicegain/kappa` | yes | Commercial SaaS agreement: the customer may let third parties use the services through its own Customer Solution (s3.g); restrictions are no resale or hosting for third parties beyond that, no use to build a competing product, and a benchmark-disclosure condition (s3.c, s3.d). Not legal advice. | S-WS13TABT28-021 | https://github.com/voicegain/platform/blob/043da5903d3f7b9e9b664bae99c556a5a0d5a3fb/TERMS-OF-SERVICE.md |
| `krisp/krisp-realtime-stt-humans-v1` | yes | Cloud API with no weights or code licence. Krisp Developer Terms (last updated 2026-10-16, read 2026-12-14): s4.1(b) allows using Krisp APIs 'to power the Customer Products that Customer makes available to End Users', worldwide; self-serve use is Production Use; s8.2 lets beta APIs be used in Production Use 'at Customer's sole risk'. Restrictions: no building competing speech-to-text models with the Services or Output (s5(c)), no resale or white-labelling (s5(d)). | S-WS13TABT29-016 | https://krisp.ai/api-terms-of-service/ |
| `minimax/asr-1.0` | yes | The terms allow use in your own products and projects and forbid only standalone resale or sublicensing of the service outside integrated applications, which fits a meeting-notes app. No competing-product clause was found. For counsel: in the US service region, ITAR content and HIPAA-regulated Client Data are prohibited, and MiniMax may use input and output to improve its services (see data_controls). | S-WS13TABT36-030 | https://platform.minimax.io/protocol/terms-of-service |
| `rev/reverb` | yes | Proprietary paid API sold pay-as-you-go for production use under the Rev Terms of Service; no weights or code licence applies. The Terms allow Rev to use speech-to-text Customer Content for continuous training of its ASR models (see integration-cloud no_training_default). Not legal advice. | S-WS13TABT19-030, S-WS13TABT19-022 | https://www.rev.com/legal/terms |
| `cntxt/munsit` | yes | Proprietary paid API; no weights or code licence applies. Terms Product Schedule s7.1 (re-read live 2026-12-14) permits integrating the Service into the customer's own products and providing it to end clients; limits: no resale, sublicensing or white-labelling as a standalone product without consent, and no use to develop or train competing speech-recognition products (s4.2(g)). Not legal advice. | S-WS13TABT20-011 | https://munsit.com/terms-and-conditions-munsit |
| `reson8/rumble-2` | unknown | Proprietary paid API (no weights or code licence). General Terms (read 2026-12-14): API access 'for integration into the Customer's applications and workflows' (8.1), but use 'solely for its own internal business purposes' and no third-party access or use without prior written consent (8.2), and no resale of API access without consent (11.3c). Whether a meeting app serving its own users needs consent is not clear. Not legal advice. | S-WS13TABT23-028 | https://reson8.dev/terms |
| `gladia/solaria-1` | unknown | General Terms (Gladia SAS, updated 06/12/2026, re-read 2026-12-14) license professional use of the API (non-exclusive, non-transferable, no sublicensing) and say 'The User may use the Output for its own benefit'. But s11.2 lists Output among Gladia's protected content and grants no right of 'commercial exploitation ... except as provided for in Article 11.3'. Whether output may be passed to an app's end users is not stated plainly, and the Gladia Inc. terms were not read. Not legal advice. | S-WS01B-177 | https://www.gladia.io/general-terms-of-use-gladia-sas |
| `rtzr/sommers` | unknown | The paid service is sold to businesses, but the service terms (v3) give no explicit permission for integration into products used by end users and no output-ownership clause. Art. 8(2)(9) forbids distributing or selling the service or 'permitting others to use it', and Art. 8(2)(14) forbids public mention of the relationship without approval. Counsel should review. Not legal advice. | S-WS13TABT25-011 | https://developers.rtzr.ai/terms |
| `microsoft/azure-transcribe` | unknown | Product terms not read: the catalog and pricing pages point to microsoft.com/licensing/terms, and microsoft.com/licensing returned HTTP 403 (blocked), not re-verified. |  |  |
| `mistralai/voxtral-mini-2602` | unknown | Use is governed by the Commercial Terms of Service (model licence 'Premier'); legal.mistral.ai returned HTTP 503 on 2026-12-14, so the commercial-integration clauses were not read (not re-verified (blocked)). Catalogue commercial_use 'yes' cites no clause text. | S-WS01B-160 | https://legal.mistral.ai/terms/commercial-terms-of-service |
| `meta/muse-voice-transcribe-1.0` | unknown | The Model API terms were not read: Meta's legal and help-center pages returned HTTP 503 on 2026-12-14 (not re-verified (blocked)). |  |  |
| `naver/clova-speech` | unknown | Cloud service with no weights or code licence; the NCP service terms were not read. |  |  |

- **"Scored" is the checklist value of `licence_commercial_clear`**, not a legal conclusion. "no" means "clause that could reach this product; counsel review needed", "yes" means "no such clause found in the text read", "unknown" means the terms were not read.
- Google is not scored (n/a): the Google Cloud and Gemini terms were not assessed on this item.
- **AssemblyAI's Terms (s.2.4(f)) also bar "competitive analysis or benchmarking"**, which touches the benchmarking protocol in the research spec; run no head-to-head benchmark on AssemblyAI without counsel or written permission [S-WS09-308; Tier C].

#### 8.3 Bring-your-own-key (BYOK) clauses and credentials

BYOK lowers the vendor's contractual exposure because the user is the vendor's customer, but several terms restrict how a key may be handled.

| Provider | Clause | Reading for a BYOK app (not legal advice) | Source (Tier C) |
|---|---|---|---|
| OpenAI | s.3.3(g): no "buy, sell, or transfer API keys from, to, or with a third party"; s.3.1 no sharing between users; s.2.2 Customer Applications for End Users allowed | A device-only key (never leaves the device) avoids the question. Whether storing the user's key in the app vendor's **server vault** is a transfer is a **counsel item**. Never pool keys | S-WS09-301 |
| Gemini API | Paid Services only for API clients offered in the EEA, Switzerland or the UK | Require or warn about paid-tier keys; free-tier content is visible to human reviewers | S-WS09-303 |
| AssemblyAI | s.2.1 internal business purposes; s.2.4(d) no making the Services available to third parties; s.2.4(f) no competing product or benchmarking; s.2.4(i) no training STT/TTS on outputs | BYOK fits better than one vendor key serving many users | S-WS09-308 |
| ElevenLabs | s.1(c) free plan non-commercial; s.3 no sharing credentials; s.5(b) non-transferable; OEM Terms govern bundling | Free keys cannot be used commercially. A vendor key embedded in an app falls under the OEM Terms (partly read) | S-WS09-315 |
| pyannoteAI | s.9.1 personal, limited, non-exclusive licence; no resale, sub-licensing or "commercial exploitation of its personal account … with third parties" | BYOK fits. One vendor key serving many users may conflict; **counsel item** | S-WS09-426 |
| Picovoice | AccessKey tied to a Console account, fees, no competing products or ML training | Not a BYOK service: one vendor key per app | S-WS09-021 |
| Zoom | API License and Terms of Use: do not share keys | Treat as non-BYOK until the terms are read in full | S-WS11CLOUD3A-009 |
| AmiVoice | Terms Art. 4: account information including the API key may not be given to a third party | Whether a user may hand the key to a third-party app needs legal review | S-WS13TABT16-010 |
| Reson8 | s.8.2 and 9.2 | Not read in detail | S-WS13TABT23-028 |
| Speechmatics | s.2.2 | Not read in detail; containers are evaluation-only under the SaaS terms (s.4.5) | S-WS13TABT04-004 |
| Gladia | Non-transferable credentials | User-held key only | S-WS01B-177 |
| Mistral, Replicate | Mistral commercial terms s.2.2(h)-(i) (not re-verified: legal pages returned HTTP 503); Replicate terms | Read before shipping a vendor key | S-WS01B-160, S-WS01C-124 |

**Short-lived client credentials** replace long-lived keys on clients:

| Provider | Mechanism | Lifetime | Note | Source (Tier C) |
|---|---|---|---|---|
| OpenAI Realtime | `POST /v1/realtime/client_secrets` | Default 600 s; 10 to 7,200 s | Not single-use; a session may continue after the secret expires | S-WS09-302, S-WS09-438 |
| Gemini Live | Ephemeral tokens (v1beta) | 1 min to start, 30 min expiry, 1 use | Locked to a model and config | S-WS09-306 |
| AssemblyAI | `POST token.assemblyai.com/v1/token`, `product=streaming` | 1 to 600 s | Not single-use within the window | S-WS09-309 |
| Azure Speech | STS `issueToken` | 10 min | Or Microsoft Entra ID | S-WS09-323 |
| Speechmatics | `POST mp.speechmatics.com/v1/jwts` | 60 to 86,400 s | Batch keys need a region and `client_ref` | S-WS09-311 |
| ElevenLabs | `POST /v1/single-use-token/...` | 15 min, consumed on use | | S-WS09-314 |
| Soniox | `POST api.soniox.com/v1/auth/temporary-api-key` | Short (example 60 s) | Optional `client_reference_id` | S-WS09-330 |

Providers without a documented short-lived credential in this research need a server relay so raw keys never reach browsers.

**Where a user's key should live** (design guidance, not a test result):

| Platform | Store and settings | Pitfall | Source (Tier C) |
|---|---|---|---|
| iOS, iPadOS | Keychain with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` (or `AfterFirstUnlockThisDeviceOnly` for background upload); leave `kSecAttrSynchronizable` unset unless the user opts in | Synchronizable items leave the device | S-WS09-407, S-WS09-408, S-WS09-409 |
| macOS | Data-protection keychain (`kSecUseDataProtectionKeychain = true`) | The legacy file keychain behaves differently | S-WS09-410 |
| Android | Encrypt with a non-exportable Android Keystore key; store only ciphertext | `androidx.security:security-crypto` is deprecated; do not start new code on it | S-WS09-406 |
| Windows | DPAPI `CryptProtectData`, user scope | `CRYPTPROTECT_LOCAL_MACHINE` lets any local user decrypt; the prompt-struct flow is deprecated, removal April 2027 | S-WS09-411 |
| Electron | `safeStorage` | Linux may fall back to `basic_text` (hard-coded password): detect and warn or refuse | S-WS09-413 |
| Web, PWA | Do not persist provider keys in `localStorage`, `sessionStorage` or IndexedDB; use short-lived tokens or memory only | One cross-site-scripting bug can read all stored data | S-WS09-412 |
| Server vault | KMS-encrypted per-user keys; never return the raw key; mint short-lived provider tokens; audit-log use; revoke on account deletion | Raises the OpenAI key-transfer and pyannoteAI account-exploitation questions above | design guidance; no vault product researched |

### 9. On-device privacy: what "local" still sends

"Local" means the inference runs on the device. It does not mean the stack never touches a network. The table lists every default behaviour found in the documentation or the code read. **Network traffic was never captured for any component**, and "offline works" below always means "documented", not "tested".

#### 9.1 Telemetry defaults

| Component | Default | What is sent and where | How to disable | Evidence (tier) |
|---|---|---|---|---|
| **pyannote.audio 4.x** | **ON** (`metrics_enabled: true` in the shipped config) | Pipeline or model origin, pipeline class, per-file duration, number of speakers, a random session UUID; sent by OTLP to `otel.pyannote.ai` | `PYANNOTE_METRICS_ENABLED=0`; `set_telemetry_metrics(False)` for a session | S-WS09-009, S-WS09-010, S-WS09-011 (B) |
| Hugging Face Hub libraries (transformers, datasets, `hf` CLI) | ON; plus hf_xet transfer reports and a daily CLI update check | Library-specific usage data to Hugging Face | `HF_HUB_DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1`; `HF_HUB_DISABLE_UPDATE_CHECK=1` | S-WS09-013, S-WS02-096 (C) |
| **ONNX Runtime**, official builds from v1.29.0 | **ON** on Linux, macOS, Android and iOS (1DS over HTTPS, with device IDs on mobile); Windows uses ETW. WASM, tvOS, visionOS, Mac Catalyst and RISC-V builds have none | Microsoft telemetry endpoint | `ORT_DISABLE_TELEMETRY=1` before initialisation, or build with `--no_telemetry`. sherpa-onnx pins ORT 1.28.2, which predates the 1DS path: re-check when it upgrades | S-WS08-072, S-WS08-073, S-WS08-083 (C) |
| vLLM | ON, anonymous usage statistics | Usage stats to the vLLM project | `VLLM_NO_USAGE_STATS=1` or `DO_NOT_TRACK=1` | S-WS02-094, S-WS08-076 (C) |
| Cactus (Python) | ON, anonymous usage counts | Counts | `CACTUS_TELEMETRY=0` | S-WS02-097 (C) |
| OpenVINO conversion and optimisation tooling | ON for the tooling; not documented for runtime inference | Anonymous telemetry | `opt_in_out --opt_out` | S-WS08-077 (C) |
| ML Kit GenAI Speech Recognition | Performance and usage metrics sent to Google; model updates may be fetched | Metrics | Disclose to users; not documented as disableable | S-WS08-085 (C) |
| Moondream Kestrel (runtime for `moondream/parakeet-ultra`) | ON, about every 60 s | Telemetry to `api.moondream.ai`; no opt-out documented | None documented | S-WS13TABT26-014 (C) |
| Picovoice SDKs (Falcon, Cobra, Leopard, Cheetah) | AccessKey validated online; usage stored on device and pushed when online | Licensing and billing usage | Not documented as user-disableable | S-WS09-021, S-WS09-022 (C) |
| pyannoteAI on-premises deployment | The Terms require the customer to allow the Appendix 2 telemetry requests | API key, software version, operating system, job identifiers and audio durations; the privacy policy excludes audio content, transcripts, voiceprints and outputs | Not fully offline by contract | S-WS09-426, S-WS09-428 (C) |
| whisper.cpp, CTranslate2, MLX, NeMo, SpeechBrain, WhisperKit, FluidAudio | **Not inspected** | n/a | n/a | gap |

#### 9.2 Internet dependencies of "offline" stacks

| Stack | Network behaviour found | Control for an offline build | Evidence (tier) |
|---|---|---|---|
| WhisperX | `nltk.download('punkt_tab')` at run time if missing. Alignment (on by default) downloads a wav2vec2 model: for en, fr, de, es, it through `torchaudio` from `download.pytorch.org`, which **ignores `HF_HUB_OFFLINE`** and is not covered by `--model_cache_only`. Other languages use `from_pretrained(..., local_files_only=model_cache_only)`. `--diarize` loads gated pyannote community-1 from HF. `--vad_method silero` calls `torch.hub.load(..., trust_repo=True)`, which fetches and runs repository code | Pre-install `punkt_tab`; pre-populate aligner files in `model_dir`; run with `--model_cache_only True`; do not use `--vad_method silero` | S-WS09-014, S-WS09-015, S-WS09-420, S-WS09-421 (B) |
| faster-whisper | `download_model()` uses `snapshot_download`; size names map to `Systran/*`, `distil-whisper/*` and `mobiuslabsgmbh/faster-whisper-large-v3-turbo`, which now redirects (HTTP 307) to `dropbox-dash/faster-whisper-large-v3-turbo` | Pass a local directory or `local_files_only=True`; pin repository and `revision` | S-WS09-019, S-WS09-429 (B) |
| openai-whisper | Downloads `.pt` files from `openaipublic.azureedge.net`, SHA256-checked | Pre-download and set `download_root` | S-WS09-017, S-WS09-018 (B) |
| Anything using `from_pretrained` or `hf_hub_download` | Even cached files trigger a version check | `HF_HUB_OFFLINE=1` | S-WS09-013 (C) |
| pyannote.audio 4.x | HF downloads (gated) and telemetry | Local paths and `PYANNOTE_METRICS_ENABLED=0` | S-WS09-009 (B) |
| FluidAudio | HF download by default | `ModelHub.offlineMode = true` | S-WS08-070 (C) |
| Transformers.js | Models and WASM from a CDN by default | Self-host; on Node, ORT telemetry is on by default (browser path has none) | S-WS08-083 (C) |
| Apple SpeechAnalyzer | Assets from Apple servers through `AssetInventory`; system-updated, revision not pinned | Works offline after assets are installed | S-WS08-046, S-WS08-047 (C) |
| Android on-device SpeechRecognizer | Language pack download; the default (non-on-device) recognizer is documented as likely to stream audio to servers | Use the on-device factory methods (shown as deprecated in a future API level) | S-WS02-070 (C) |
| Picovoice, pyannoteAI on-premises | Online validation or telemetry required | Not fully offline by contract | S-WS09-021, S-WS09-426 (C) |

**Offline build checklist (recommended; never executed in this programme):**

1. Set `HF_HUB_OFFLINE=1`, `HF_HUB_DISABLE_TELEMETRY=1`, `DO_NOT_TRACK=1`, `HF_HUB_DISABLE_IMPLICIT_TOKEN=1`, `PYANNOTE_METRICS_ENABLED=0`, `ORT_DISABLE_TELEMETRY=1`, `VLLM_NO_USAGE_STATS=1` and `CACTUS_TELEMETRY=0` where the component is present.
2. Ship every model file pinned to a commit SHA, plus NLTK `punkt_tab` and any WhisperX aligner files.
3. Avoid code paths that fetch code at run time (`torch.hub.load`, `trust_remote_code`).
4. Enforce the mode at the platform level (a sandbox or entitlement with no network permission) rather than trusting library flags.
5. Validate with a network-disabled test run and a traffic capture. **This programme did neither.**

#### 9.3 What the on-device picture means for product claims

- A claim such as "audio never leaves your device" can be made only for a stack where every component is local **and** the network is blocked at the platform level. None of the ranked local models was run that way here.
- A local pipeline built on pyannote.audio 4.x or an official ONNX Runtime build needs the opt-out variables above in the first release, or its disclosure must name the telemetry.
- The Moondream, Picovoice and pyannoteAI on-premises routes call home by design.

#### 9.4 Deletion design

One "delete meeting" action should remove the audio, transcripts, embeddings and diarization labels, summaries and any derived index, provider-side copies where a delete API exists (AssemblyAI, AWS, Azure batch, Gemini Files, Soniox async, pyannoteAI delete-media), and any crash or telemetry log that may contain content. With BYOK the provider copies sit in the user's own account, so show the user how to delete them there [S-WS09-427, S-WS09-308; Tier C; design guidance].

### 10. Speaker embeddings, consent and recording law

None of this is legal advice; each row is a research reading for counsel.

#### 10.1 Biometric rules that voiceprints and enrolment can trigger

| Regime | Trigger | Core obligations | Enforcement | Source (Tier C) |
|---|---|---|---|---|
| GDPR Art. 9 | Biometric data for the purpose of uniquely identifying a person | Prohibited unless an Art. 9(2) exception applies, typically explicit consent | GDPR fines | S-WS09-400 |
| EU AI Act Art. 5(1)(f) | AI that infers emotions of people in the workplace or education | Prohibited from 2025-02-02, with medical and safety exceptions | AI Act penalties | S-WS09-401 |
| Illinois BIPA | A voiceprint is a biometric identifier | Public retention and destruction policy (destroy when the purpose ends or within 3 years of last interaction); written notice and a written release before collection; no sale or profit | Private right of action: US$1,000 negligent, US$5,000 intentional or reckless | S-WS09-402, S-WS09-403, S-WS09-404 |
| Texas CUBI (Bus. & Com. Code 503.001) as amended by HB 149 (TRAIGA), effective 2026-01-01 | Voiceprint captured for a commercial purpose | Inform and consent before capture; destroy within a reasonable time, at most one year after the purpose ends. HB 149 (e)(2): the section does not apply to AI development or operation **unless a system is used to uniquely identify a specific individual** | Attorney General, up to US$25,000 per violation | S-WS09-405, S-WS09-424, S-WS09-425 |

- **Diarization against identification.** Anonymous per-recording labels ("Speaker 1") are not identification; storing an embedding to recognise "Alice" across meetings is. Azure documents its diarization as discarding voice characteristics after the job and not supporting enrolment, and leaves biometric notice and consent to the customer [S-WS09-322; Tier C].
- **pyannoteAI Voiceprint Add-on.** The Terms say it processes biometric data and enables identification; the customer alone must obtain consent and a legal basis [S-WS09-426; Tier C].
- **Open question.** Whether transient embeddings used only for clustering inside one recording count as BIPA or CUBI voiceprints is untested; no case law was researched. Under HB 149 a diarization-only product may fall inside the AI exemption, but enrolment does not.

#### 10.2 Recording-consent notes

| Source | Rule as read | Source (Tier) |
|---|---|---|
| US federal | One-party consent (18 U.S.C. 2511(2)(d)), unless the purpose is criminal or tortious | S-WS06-266 (C) |
| US states | About 11 states are mainly all-party (CA, DE, FL, IL, MD, MA, MI, MT, NH, PA, WA) with splits for MO, OR, CT, NV, HI and ME; assume the stricter law on interstate calls | S-WS06-267 (B) |
| Washington | RCW 9.73.030 needs all-party consent; an announcement to all parties, itself recorded, counts | S-WS06-268 (C) |
| California | PC 632 was **not retrieved** (403, then a bot challenge, 2026-12-13); California is treated as all-party only on the RCFP guide. Open item COM-F12 | S-WS06-267 (B) |
| Telephone carriers | 47 CFR 64.501 applies to carriers recording their own interstate calls; not a general rule, but a pattern for audible notice | S-WS06-392 (C) |
| India | DPDP Rules 2025 notified 2025-11-14 with an 18-month phased rollout; summary from a government backgrounder, not the Rules text | S-WS06-393 (C) |
| EU GDPR and ePrivacy | Art. 6 lawful basis and Art. 13 notice; Art. 9 for identification; DPIA likely for systematic recording; ePrivacy Art. 5 is applied nationally | S-WS06-269, S-WS06-270 (C) |
| UK | ICO biometric guidance "under review"; the page body was not retrievable | S-WS06-271 (C) |

#### 10.3 Design implications (proposed, not measured)

1. Default to an **all-party consent step** everywhere, with a short recorded announcement and a user attestation that participants were informed.
2. Show a **persistent in-app recording indicator** (Apple App Review 2.5.14) in addition to OS indicators.
3. **Store consent evidence** (time, method, jurisdiction assumption) with each recording; support participant deletion.
4. **Diarization only by default.** Keep embeddings in memory or per-job scratch, delete them when the job ends, never sync them. Voiceprint enrolment is a separate opt-in for each enrolled person, with a written release and a DPIA in the EU, a published retention schedule, and no sale or sharing.
5. **No emotion or sentiment inference on people in an EU workplace deployment.**
6. Speaker-embedding models (WeSpeaker, SpeechBrain ECAPA, CAM++) are commercially usable with conditions (§3). The licence says nothing about biometric compliance.

### 11. Supply-chain security of model files and loaders

- **Pickle formats can execute code on load.** NVIDIA `.nemo`, pyannote and Reverb `pytorch_model.bin`, SpeechBrain `.ckpt`, FunASR, Dolphin, Omnilingual and Reverb `.pt` files, and ESPnet OWSM `.pth`. Safer formats: safetensors (Whisper HF, Voxtral, Granite, Qwen3-ASR, Kyutai, Cohere, Nemotron 3.5), ONNX, ggml/gguf, CTranslate2 and Core ML [S-WS09-414; Tier C].
- **Loader flags.** `torch.load` defaults to `weights_only=True`, and `TORCH_FORCE_NO_WEIGHTS_ONLY_LOAD` can override it where the call site did not set it. openai-whisper loads with `weights_only=True` after a SHA256 check. **pyannote.audio loads checkpoints with `weights_only=False`** (full unpickling), so pyannote checkpoints must be trusted and hash-pinned. NeMo restores `.nemo` weights with torch's default [S-WS09-415, S-WS09-416, S-WS09-417, S-WS09-017; Tier B].
- **Hub protections are limited.** HF scans pickles for imports and runs ClamAV, which "doesn't cover pickle exploits"; signed commits show who committed, not that the file is safe [S-WS09-414; Tier C].
- **`trust_remote_code` repositories** (executes Python from the repository): `BUT-FIT/DiCoW_v3_3`, `CohereLabs/cohere-transcribe-03-2026`, `LiquidAI/LFM3-Audio-2B`, `ai4bharat/indic-conformer-600m-multilingual`, `microsoft/Phi-4-multimodal-instruct`, `moonshotai/Kimi-Audio-7B-Instruct`, `openbmb/MiniCPM-o-4_5`, `stepfun-ai/Step-Audio-2-mini` and `tencent/Covo-Audio-Chat`; `ibm-granite/granite-speech-5.0-470m-turboctc-nc` and `kotoba-tech/kotoba-whisper-v2.2` ship custom pipeline code. A licence verdict does not cover the risk of running that code. The list comes from the live Hugging Face file lists read on 2026-12-13 (WS09 §3.14, audit item WS09-N-09); no repository was loaded or run [Tier C].
- **Controls (recommended):** pin each model to an HF commit SHA and verify file hashes; mirror only where the licence allows (MIT, Apache, BSD, OpenMDW, CC BY, NVIDIA OML; not NC or proprietary); ship notices with the files; prefer safetensors, ONNX, ggml or Core ML and convert pickle checkpoints offline in a sandbox; never use `trust_remote_code` in production (vendor the reviewed code); resolve each model to one canonical organisation.
- **Renames and redirects on live download paths:** `nyrahealth` to `nyralabs`; `mobiuslabsgmbh/faster-whisper-large-v3-turbo` to `dropbox-dash/...` on faster-whisper's default `turbo` path; `argmaxinc/WhisperKit` to `argmax-oss-swift`; Dolphin under both `DataoceanAI` and `DataoceanAI1`; ungated third-party mirrors of gated models [S-WS09-429, S-WS09-115; Tier C].

### 12. Artificial Analysis data terms and what they allow

**What AA rows are.** 1,527 of 6,580 benchmark rows (23.2%) carry the "COM-05" internal-use tag. They come from the AA speech-to-text leaderboards [S-WS01C-132, S-WS01C-079; Tier B]. The earlier WS03 estimate of about 34% predates the removal of blocked-vendor rows.

| Clause | Reading (AA Data Platform Terms v1.1, revised 2026-08-19, and Terms of Use revised 2026-09-15) | Consequence | Source (Tier C) |
|---|---|---|---|
| Data Platform Terms s1.7 | Data is for the customer's **internal use only** | AA rows may inform internal research only | S-WS03-040 |
| s2.3 | A brief, attributed public citation is allowed | Quote single figures with attribution; do not republish tables | S-WS03-040 |
| s2.4(c) | No raw data in customer-facing products | No AA numbers inside the app | S-WS03-040 |
| s2.4(d) | No combining into third-party datasets | Do not merge AA rows into a dataset that is shared | S-WS03-040 |
| s2.5 | **No ranking or model-selection product without AA's consent** | **No preset, recommendation or default in the app may rest on AA data** | S-WS03-040 |
| s2.6(d) | No machine-learning training | AA data must not train a selector or classifier | S-WS03-040 |
| s5.1 | Attribution | Every AA-based table carries "Source: Artificial Analysis (artificialanalysis.ai)" and an internal-use note | S-WS03-040 |
| s7.1 | AA owns the data | No claim of ownership over derived tables | S-WS03-040 |
| Terms of Use s2.1 | Non-commercial website use | The programme's use is research, not product | S-WS03-041 |
| Terms of Use s3.3 | **No automated scraping** | The AA rows were gathered by scripted reading of the website; this conflicts and is **flagged for counsel** | S-WS03-041 |

Consequences for the programme:

1. Every table or chart that uses AA rows is labelled "internal use only" with the attribution line.
2. A **no-AA variant** is reported for every ranking that uses AA rows (`data/scoring/results-noaa.json` and the `charts/p-cloud-*-noaa.svg` charts). **Any shareable preset or product default must rest on the no-AA variant or on the programme's own benchmark protocol, not on AA.**
3. Licence and privacy columns in §7 come from vendor documents, not from AA.
4. If the app needs a public AA citation or a ranking feature, ask AA for written consent first.

### 13. Lifecycle and shutdown dates that affect licensing and privacy

A deprecated model is a licence and privacy event: its terms, its data handling and its price can change on a date the vendor sets. The dates below are from vendor pages read on 2026-12-12 to 2026-12-14.

| Service or model | Date and event | Replacement or note | Source (Tier C) |
|---|---|---|---|
| OpenAI `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe`, `gpt-4o-transcribe-diarize` | Shutdown **2027-02-26** (notice 2026-08-26); the 2025-03-20 mini snapshot shuts down 2027-01-20 | `gpt-live-transcribe` or `gpt-transcribe`; **neither returns speaker labels**. Azure Foundry lists its own, different retirement dates | S-WS01A-004, S-WS01A-096 |
| Mistral Voxtral Mini Transcribe 2 (`voxtral-mini-2602`) | Deprecated 2026-10-31; **retires 2027-04-30** | `voxtral-mini-transcribe-3-0`, a **Public Preview with no ZDR and a possible training use of preview data** | S-WS01B-159, S-WS01B-160 |
| Gemini 2.5 Pro and 2.5 Flash (Gemini API) | Shut down 2026-12-01; requests auto-route to a different model at that model's price, with breaking API changes | Gemini 2.0 Flash shut down on 2026-06-01 | S-WS11CLOUD2B-001, S-WS11CLOUD2A-001 |
| Gemini 3.6 Flash | Google Cloud Gemini platform: new and inactive projects blocked since 2026-11-19; permanent shutdown **2027-01-28**. Gemini API: paid prices double on 2027-01-01 | Gemini 4 Hydrogen recommended on the platform | S-WS11CLOUD2B-003, S-WS11CLOUD2A-024 |
| Soniox `stt-rt-v5`, `stt-async-v5` | **Removal 2026-12-15**; requests then route to v6. The v4 models were removed 2026-06-30 | Any measurement taken after 2026-12-15 under the v5 id is a v6 measurement | S-WS01A-061 |
| AssemblyAI `universal-3-pro` and `universal-3-5-pro` (pre-recorded); `universal-streaming-english` and `-multilingual` | Deprecated 2026-11-17; retirement TBA (pre-recorded) and tentative **2027-02-01** (streaming) | `assemblyai-stt-3-7`, `assemblyai-stt-3-7-realtime`. Since 2026-12-08, accounts that relied on a `universal-3-pro` default (no `speech_models` set) are moved to `assemblyai-stt-3-7`; accounts that set it explicitly keep it until retirement | S-WS03-045, S-WS01A-033 |
| Rev `fusion` transcriber | Deprecated 2026-08-20; no removal date | Default transcriber (Reverb) | S-WS11CLOUD8-003 |
| Alibaba `qwen3-asr-flash`, `-filetrans`, `-realtime` | Offline **2027-03-01** (UTC+8); new purchases stop 2026-12-30 | `qwen-audio-asr-flash` family | S-WS01B-158 |
| Modulate Velma English batch and streaming | Work until **2027-05-24**, then HTTP 410 Gone | Multilingual endpoints, which are different models | S-WS11CLOUD6-013, S-WS11CLOUD6-014 |
| ElevenLabs `scribe_v1` family | Since 2026-11-30 requests naming `scribe_v1*` are served by `scribe_v3` at v3 pricing; no removal date | Output can differ | S-WS11CLOUD3A-015 |
| Microsoft MAI-Transcribe-1, MAI-Transcribe-2-Streaming | MAI-Transcribe-1 retired 2026-09-15; MAI-Transcribe-2-Streaming (Preview) is listed for retirement on **2026-12-04** while Microsoft's lifecycle policy says preview dates are "sometimes extended" | Confirm before adoption | S-WS11CLOUD5B-024, S-WS11CLOUD5B-025 |
| NVIDIA `canary-1b` hosted endpoint | Retired 2026-11-23 | Self-hosted NIM still listed; HF weights are CC BY-NC | S-WS01C-053 |
| `pyannote/segmentation-3.0` | Moved to a "Legacy" collection (compatible with 3.4.x); `pyannote.audio` 4.0.0 removed the overlapped-speech task | Use the 4.x diarization pipeline outputs | S-WS06-374, S-WS06-316 |

The ranked tables in §7 include a number of these ids. A rank on a board is not an assurance of availability.

### Limitations and open questions

**Counsel items (not resolved by assumption):**

1. **Server-vault BYOK.** Whether keeping a user's OpenAI key in the app vendor's vault is a "transfer to a third party" under OpenAI s.3.3(g); the same pattern under pyannoteAI s.9.1 (§8.3).
2. **CC BY and encryption.** Whether encrypted or DRM-wrapped weights, or end-user terms that restrict extraction, breach s.2(a)(5)(B) (§4.4).
3. **FunASR forfeiture.** The non-disparagement clause that ends the licence, and the unilateral revision right (§2.2).
4. **Non-commercial training data carried into weights.** OWSM, Sortformer and DiariZen: what the weights inherit is a legal question; this section says only what the cards state (§6).
5. **CC BY-SA share-alike on fine-tuned weights** (CHiME-6, Earnings, AliMeeting, AISHELL-4, EdAcc) (§6).
6. **pyannoteAI single vendor key** serving many end users (§8.3).
7. **W26 is not applied.** The cloud `licence_commercial_clear` column treats competing-use clauses differently across vendors; the diarization board shows the inconsistency (§7.3, §8.2).
8. **AA scraping.** The AA row collection conflicts with Terms of Use s3.3 (§12).

**Open evidence items carried from the audits (unresolved):**

- **Sortformer licence conflict (WS08 COM-F07):** the Core ML conversion tags CC BY 4.0 while citing a base under the NVIDIA Open Model License (§4.2).
- **FlexML runtime and `.rai` cache licences (WS08 COM-F17)** for whisper.cpp's VitisAI path (§4.4).
- **CHiME-6 licence conflict (WS07 C13):** CC BY-SA 4.0 on OpenSLR against the legacy GBP 2,000 commercial licence (§6).
- **WS05 NUM-09:** the ETH "overall" DER of 11.2% has no stated aggregation method. It must not be called pooled and stays Not Independently Verified; it enters none of this section's tables.
- **WS06 COM-F12:** California PC 632 was not retrieved; **COM-F16:** Picovoice Cobra v3 engine terms were not read (§10.2).
- **NVIDIA licence drift:** four regimes plus a non-commercial one in a single vendor family; the NIM page and its footer name different licences (§4.2).
- **pyannote.audio 4.x telemetry is on by default** and there is no evidence either way on traffic content beyond the code read (§9.1).
- **Mistral Voxtral 3 Public Preview:** no ZDR and no opt-out; preview data may be used for training (§8.1).
- **Alibaba `qwen3-asr-flash` offline 2027-03-01** (purchases stop 2026-12-30) (§13).

**Evidence gaps:**

- **Licence texts not read in full:** Gemma Terms and OpenRAIL (provisional), WavLM (no licence declared), the base-LLM licences behind Nemotron-3.5-Transcribe, FireRedASR and Step-Audio, Qualcomm QAIRT runtime terms, ElevenLabs OEM Terms (partly read), and the Azure, Mistral, Meta and Naver cloud terms.
- **Sub-processor lists, BAAs and SOC or ISO reports** were mostly not collected. "Attestations stated" means the vendor page says so, not that a report was seen.
- **Telemetry was not inspected** for whisper.cpp, CTranslate2, MLX, NeMo, SpeechBrain, WhisperKit or FluidAudio, and **no network traffic was captured for any component**. Offline operation is documented, never tested.
- **Not researched:** model-artefact signing, app-store policies on downloading ML models after install, and export controls.
- **W16 residue:** 8 records remain ambiguous and 77 licence-text mismatches are queued for hand review. The class of any such record may change.
- **WS09's reverb verdict ("Unknown") is superseded** by the Rev Model Non-Production License reading (S-WS05-086); WS09 §3.7 is superseded by the newer checklist rows where they differ (for example Speechmatics training).
- **Point-in-time reading.** Everything here was read on 2026-12-12 to 2026-12-14. Licences, prices and terms change; re-read before each release.
- **Scope note.** The analysis covers 163 licence records. Providers whose sites could not be read from the research network are not covered by this section.

### Sources used

Source ids are canonical or alias ids in `data/source-registry.csv` (each id resolves; aliases map through `also_ids`). Titles, URLs, dates and tiers are in `13-bibliography.md`. Licence files, terms pages and model cards are Tier C; code read for behaviour is Tier B; Artificial Analysis leaderboard pages are Tier B.

- **WS01: Cloud vendor documentation, terms and lifecycle pages** (32): S-WS01A-004, S-WS01A-009, S-WS01A-011, S-WS01A-024, S-WS01A-032, S-WS01A-033, S-WS01A-061, S-WS01A-084, S-WS01A-096, S-WS01A-104, S-WS01A-105, S-WS01A-106, S-WS01A-107, S-WS01B-002, S-WS01B-022, S-WS01B-158, S-WS01B-159, S-WS01B-160, S-WS01B-161, S-WS01B-164, S-WS01B-174, S-WS01B-176, S-WS01B-177, S-WS01C-003, S-WS01C-022, S-WS01C-031, S-WS01C-053, S-WS01C-079, S-WS01C-082, S-WS01C-099, S-WS01C-124, S-WS01C-132
- **WS02: Open-weight model cards and repositories** (10): S-WS02-016, S-WS02-017, S-WS02-020, S-WS02-062, S-WS02-065, S-WS02-070, S-WS02-094, S-WS02-096, S-WS02-097, S-WS02-110
- **WS03: Benchmarks and Artificial Analysis terms** (3): S-WS03-040, S-WS03-041, S-WS03-045
- **WS05: Diarization models and licences** (4): S-WS05-006, S-WS05-007, S-WS05-009, S-WS05-086
- **WS06: Capture, preprocessing, consent and recording law** (11): S-WS06-266, S-WS06-267, S-WS06-268, S-WS06-269, S-WS06-270, S-WS06-271, S-WS06-316, S-WS06-319, S-WS06-374, S-WS06-392, S-WS06-393
- **WS07: Datasets and licences** (36): S-WS07-002, S-WS07-056, S-WS07-101, S-WS07-106, S-WS07-111, S-WS07-114, S-WS07-116, S-WS07-118, S-WS07-123, S-WS07-131, S-WS07-133, S-WS07-134, S-WS07-136, S-WS07-137, S-WS07-138, S-WS07-140, S-WS07-143, S-WS07-145, S-WS07-147, S-WS07-148, S-WS07-150, S-WS07-152, S-WS07-169, S-WS07-171, S-WS07-173, S-WS07-176, S-WS07-179, S-WS07-182, S-WS07-183, S-WS07-191, S-WS07-192, S-WS07-193, S-WS07-209, S-WS07-213, S-WS07-214, S-WS07-215
- **WS08: Edge runtimes and telemetry** (18): S-WS08-046, S-WS08-047, S-WS08-063, S-WS08-070, S-WS08-072, S-WS08-073, S-WS08-076, S-WS08-077, S-WS08-079, S-WS08-083, S-WS08-085, S-WS08-086, S-WS08-088, S-WS08-091, S-WS08-094, S-WS08-097, S-WS08-099, S-WS08-103
- **WS09: Licensing, security and privacy sources** (122): S-WS09-001, S-WS09-002, S-WS09-003, S-WS09-004, S-WS09-009, S-WS09-010, S-WS09-011, S-WS09-013, S-WS09-014, S-WS09-015, S-WS09-017, S-WS09-018, S-WS09-019, S-WS09-020, S-WS09-021, S-WS09-022, S-WS09-023, S-WS09-024, S-WS09-025, S-WS09-026, S-WS09-028, S-WS09-029, S-WS09-030, S-WS09-039, S-WS09-046, S-WS09-047, S-WS09-052, S-WS09-058, S-WS09-059, S-WS09-060, S-WS09-063, S-WS09-079, S-WS09-080, S-WS09-081, S-WS09-082, S-WS09-101, S-WS09-102, S-WS09-112, S-WS09-115, S-WS09-120, S-WS09-121, S-WS09-122, S-WS09-144, S-WS09-147, S-WS09-194, S-WS09-203, S-WS09-204, S-WS09-205, S-WS09-206, S-WS09-209, S-WS09-228, S-WS09-234, S-WS09-235, S-WS09-236, S-WS09-237, S-WS09-300, S-WS09-301, S-WS09-302, S-WS09-303, S-WS09-306, S-WS09-307, S-WS09-308, S-WS09-309, S-WS09-310, S-WS09-311, S-WS09-313, S-WS09-314, S-WS09-315, S-WS09-316, S-WS09-317, S-WS09-318, S-WS09-320, S-WS09-322, S-WS09-323, S-WS09-324, S-WS09-325, S-WS09-326, S-WS09-327, S-WS09-329, S-WS09-330, S-WS09-400, S-WS09-401, S-WS09-402, S-WS09-403, S-WS09-404, S-WS09-405, S-WS09-406, S-WS09-407, S-WS09-408, S-WS09-409, S-WS09-410, S-WS09-411, S-WS09-412, S-WS09-413, S-WS09-414, S-WS09-415, S-WS09-416, S-WS09-417, S-WS09-418, S-WS09-419, S-WS09-420, S-WS09-421, S-WS09-422, S-WS09-423, S-WS09-424, S-WS09-425, S-WS09-426, S-WS09-427, S-WS09-428, S-WS09-429, S-WS09-431, S-WS09-432, S-WS09-438, S-WS09-439, S-WS09-440, S-WS09-441, S-WS09-442, S-WS09-443, S-WS09-444, S-WS09-445, S-WS09-446, S-WS09-448
- **WS11: Model and vendor discovery passes** (24): S-WS11CLOUD2A-001, S-WS11CLOUD2A-024, S-WS11CLOUD2B-001, S-WS11CLOUD2B-003, S-WS11CLOUD3A-009, S-WS11CLOUD3A-015, S-WS11CLOUD4-008, S-WS11CLOUD4-013, S-WS11CLOUD4-023, S-WS11CLOUD5A-011, S-WS11CLOUD5A-012, S-WS11CLOUD5B-024, S-WS11CLOUD5B-025, S-WS11CLOUD6-013, S-WS11CLOUD6-014, S-WS11CLOUD7-014, S-WS11CLOUD8-003, S-WS11CLOUD8-007, S-WS11OPEN2-017, S-WS11OPEN2-035, S-WS11OPEN3-005, S-WS11OPEN3-028, S-WS11OPEN4-019, S-WS11OPEN4-020
- **WS12: Orphan and conflict-resolution passes** (2): S-WS12ORPHA-026, S-WS12ORPHB-004
- **WS13: Scoring side-table evidence (licence-openness and integration checklists)** (52): S-WS13TABT01-001, S-WS13TABT01-003, S-WS13TABT04-004, S-WS13TABT07-009, S-WS13TABT08-009, S-WS13TABT08-010, S-WS13TABT09-016, S-WS13TABT09-017, S-WS13TABT09-018, S-WS13TABT09-019, S-WS13TABT09-021, S-WS13TABT11-009, S-WS13TABT16-003, S-WS13TABT16-007, S-WS13TABT16-010, S-WS13TABT17-001, S-WS13TABT17-002, S-WS13TABT17-011, S-WS13TABT18-008, S-WS13TABT18-013, S-WS13TABT18-014, S-WS13TABT18-020, S-WS13TABT18-021, S-WS13TABT19-022, S-WS13TABT19-030, S-WS13TABT20-011, S-WS13TABT23-028, S-WS13TABT25-011, S-WS13TABT26-014, S-WS13TABT26-016, S-WS13TABT26-017, S-WS13TABT27-012, S-WS13TABT28-021, S-WS13TABT29-016, S-WS13TABT29-018, S-WS13TABT30-024, S-WS13TABT31-004, S-WS13TABT31-025, S-WS13TABT35-010, S-WS13TABT36-030, S-WS13TABT36-034, S-WS13TABT37-001, S-WS13TABT37-003, S-WS13TABT38-006, S-WS13TABT39-014, S-WS13TABT39-015, S-WS13TABT39-016, S-WS13TABT40-012, S-WS13TABT40-013, S-WS13TABT40-014, S-WS13TABT41-033, S-WS13TABT41-036

Programme files used: `data/partials/WS09-licenses.csv`, `data/model-catalog.json`, `data/scoring/results.json`, `data/scoring/wiring-decisions.md`, `data/scoring/tables/licence-openness.d/`, `data/scoring/tables/integration-cloud.d/`, `integration-local.d/`, `integration-diarization.d/`, `data/reconcile/openness-normalisation.md`, `data/source-registry.csv`, `workstreams/WS06`, `WS07`, `WS08`, `WS09` and the WS10 audits.
