# Adversarial review: `integration-cloud` checklist (all shards)

Reviewed 2026-12-14. Scope: all 38 shard files in `data/scoring/tables/integration-cloud.d/` (2,040 rows, 170 models).
Rules applied: `workstreams/_SCORING-BRIEF.md` §5, `workstreams/_AGENT-BRIEF.md` §2–3 and `data/scoring/wiring-decisions.md`.
Verdict: **PASS-WITH-FIXES**. 25 rows were edited: 24 status changes (21 unknown → yes, 2 yes → no, 1 yes → unknown) and 1 edit that changed only a note and its evidence. One new sources file was added: `data/partials/WS13-tablesREVCC-sources.csv` (2 sources).
After the edits, `python -I scripts/derive_scores.py --check` reports **0 problems**.

## 1. Method

1. **Structural check.** A script read every shard and checked:
   * the header (`model_id,item,status,tier,evidence,note`);
   * the 12 item names and the statuses `yes|no|unknown|n/a`;
   * that every model id is in `data/model-catalog.json`;
   * duplicate `(model_id, item)` pairs across shards;
   * that every model has all 12 items;
   * that every evidence id resolves (`data/source-registry.csv` including `also_ids`, `data/partials/WS13-tables*-sources.csv`, `data/model-benchmarks.csv`);
   * coverage against `data/scoring/tables/_plan.json`.
2. **Top-20 projection.** `scripts/` and `data/` were copied to a scratch folder outside the repo. `derive_scores.py` and `score.py` were run there, so the repo's results files were not touched. The union of ranks 1–20 on `cloud-batch`, `cloud-realtime`, `overall-production` and `value-cloud` gives 47 models. Those models have 131 `yes` rows on `zero_retention_option`, `no_training_default`, `byok_feasible` and `compliance_attestations`. Every one of these rows was re-checked against an official page fetched live on 2026-12-14 (`curl --ssl-no-revoke`, text extracted and the quoted statement searched), or marked as blocked.
3. **20% sample of the rest.** The other 113 models have 296 `yes` rows on the same four items. A seeded random sample (`random.seed(20261214)`) of 59 rows was drawn and checked the same way.
4. **Consistency.** A per-vendor status matrix was built for all 170 models. Rows for the same hosting route were then compared across shards: Cloudflare Workers AI, SageMaker JumpStart, Azure ML managed compute, Replicate, Together, the Hugging Face router, the OpenAI API, and async-only routes with TTL or delete controls.
5. **Edits.** A script applied every edit. It asserted the expected old status before writing and checked that the CSV round trip was byte-exact (CRLF for T03/T06/T08/T09/T17/T20, LF for T07). The shards were backed up outside the repo during the review and the backup was then deleted. Edited rows carry a note that starts `Reviewed 2026-12-14 (integration-cloud checklist review), was <old>.`, and their tier is set to C (official documentation).

## 2. Structural results

| Check | Result |
|---|---|
| Header exact in all 38 shards | PASS |
| Only the 12 brief item names; every model has all 12 | PASS (170 × 12 = 2,040 rows) |
| Statuses in `yes/no/unknown/n/a` | PASS |
| Duplicate `(model_id, item)` across shards | none |
| Model ids in catalogue | all 170 |
| Evidence ids resolve | all resolve after the edits, including the two new `S-WS13TABREVCC-*` ids |
| `_plan.json` coverage | all 170 models planned for `integration-cloud` have rows in their planned shard; no unplanned models |
| Skipped models | none needed. T01–T09 report empty skipped lists. The task text was cut off from T10 onwards, but no planned model lacks rows, so nothing is left unexplained |
| `yes` rows without an A/B/C source | 1 found and fixed (E7) |
| Tier | 34 rows have tier `U` and 25 have an empty tier, all with status `unknown`. This is harmless because unknown items are not scored. No `yes` or `no` row has tier U |

Final status counts: 1,329 yes, 294 no, 417 unknown (no `n/a`).

Six models have fewer than 5 assessed items, so they get no integration score: `guava/daytona-stt`, `inworld/inworld-stt-1.5`, `microsoft/mai-transcribe-1.5`, `mistralai/voxtral-mini-3b-2507`, `moondream/parakeet-ultra`, `polyai/dialog-owl-1.0`.

## 3. Top-20 "yes" re-verification (131 rows, 47 models)

| Vendor / route (models) | Items checked | Live result 2026-12-14 |
|---|---|---|
| AssemblyAI (`assemblyai-stt-3-7`, `-realtime-agent`, `universal-3-5-pro`, `universal-3-6-pro`, `universal-streaming-english`) | ZDR, compliance, BYOK | Confirmed. The data-retention page offers ZDR for Streaming and Sync STT once the account opts out of training. Sync serves only `universal-3-6-pro`, which confirms T11's async `no`. The compliance page lists SOC 2 Type I and II, a self-serve HIPAA BAA and a DPA |
| ElevenLabs (`scribe_v2`, `_v2_realtime`, `_v3`, `_v3_live`) | ZDR, compliance, BYOK | Confirmed. ZRM page: 'All endpoints beginning with /v1/speech-to-text/ are covered by ZRM', select enterprise customers only. Data-residency page: SOC2 and HIPAA BAAs |
| Google Cloud STT (`chirp_2`) | ZDR, no-training, compliance, BYOK | Confirmed. 'By default, Cloud Speech-to-Text does not log customer audio data or transcripts' (the URL now redirects to `/v1/data-logging`). Speech-to-Text is on the services-in-scope list and the HIPAA BAA list |
| Gemini (`gemini-transcribe-1`, `-live-1`, `3.5-transcribe`, `2.5-flash-lite`, `3-flash-preview`, `3.1-flash-lite`) | ZDR, no-training, compliance, BYOK | Confirmed. Gemini API terms: paid services do not use prompts or responses to improve products, under the processor DPA. The Gemini-platform ZDR guide is live. 'Generative AI on Agent Platform' is on the BAA list. The route-specific `no` values (2.5-flash-lite ZDR, residency) are justified by the Cloud retirement |
| Microsoft Azure Speech (`azure-transcribe`, `mai-transcribe-2`, `-2.5`) | ZDR, compliance, BYOK | Confirmed. Real time: 'no data is stored at rest'. Fast transcription follows the no-data-trace policy, which names 'MAI-Transcribe models'. The FedRAMP scope page lists 'Foundry: Azure Speech in Foundry Tools' |
| Microsoft Foundry serverless (`phi-4-multimodal-instruct`) | ZDR, no-training, compliance, BYOK | Confirmed: stateless, no training on prompts or outputs, Products and Services DPA |
| Mistral (`voxtral-mini-2602`) | ZDR, BYOK | Confirmed. ZDR on pay-as-you-go covers `/v1/audio/transcriptions`, except Labs and Public Preview models; requests are reviewed. The T13 shard records trust.mistral.ai and legal.mistral.ai as HTTP 503; not retried here |
| Cloudflare Workers AI (`whisper-large-v3-turbo`) | ZDR, no-training, compliance, BYOK | Confirmed. Data-usage page: zero retention and no training. Trust Hub: ISO 27001 and SOC 2 Type II. The customer DPA applies to the Services |
| Together (`whisper-large-v3`, `parakeet-tdt-0.6b-v3`) | ZDR, no-training, BYOK | together.ai returns HTTP 503. Not re-verified (blocked); catalogue evidence S-WS01C-080 and S-WS01C-106 kept |
| Reson8 (`rumble-2`) | ZDR, no-training, compliance | Confirmed. 'Zero audio retention', 'never used to train models', ISO 27001, GDPR, DPA |
| Rime (`stt`) | no-training, compliance, BYOK | Confirmed: SOC 2 Type II and HIPAA; no training unless the customer opts in |
| Soniox (`stt-rt-v5`, `stt-rt-v6`, `stt-async-v5`) | ZDR, no-training, compliance, BYOK | rt confirmed (no storage except via the Async API). **`stt-async-v5` ZDR `yes` does not hold** (fixed, E1) |
| SpaceXAI (`grok-voice-transcribe-2.0`) | ZDR, no-training, compliance, BYOK | Confirmed in the Enterprise ToS: ZDR-Enabled API, no training of foundation models, DPA incorporated, BAA |
| Speechmatics (`enhanced`, `linden-1`) | ZDR, no-training, compliance, BYOK | Confirmed. Realtime 'never recorded or stored'. 'No data logging for model training by default'. SOC 2 Type II, ISO 27001, HIPAA; DPA and Sub-BAA |
| StepFun (`stepaudio-2.5-asr`) | compliance, BYOK | Confirmed: published GDPR DPA with SCCs |
| Zoom (`zoom-scribe-en`, `-en-pro`, `-en-pro-v2.1`, `-multilingual`) | no-training, compliance | Confirmed. ToS no-training clause for communications-like content. zoom.ai: 'SOC 2 Type II audited', HIPAA with a BAA |
| Alibaba Model Studio (`fun-asr-realtime-2026-02-28`) | no-training, compliance, BYOK | Confirmed: 'will never use your data for model training'; Model Studio SOC 2. Whether that covers the Beijing region is still not stated, as the shard noted |
| AirCaps (`aircaps-live-1`) | ZDR, BYOK | Confirmed: live streaming 'Not stored at all when your account has opted out of model training' |
| Meta (`muse-voice-transcribe-1.0`) | ZDR, no-training, BYOK | Confirmed: 'ZDR is priced at parity with Standard mode'; Standard mode not used for training; Contributor mode not available for Muse Voice Transcribe |
| Replicate (`granite-speech-3.3-8b`) | no-training | Confirmed. ToS licence is limited to providing Output, the customer's own fine-tunes and anonymised 'Resultant Data' |
| fal (`cohere-transcribe-03-2026`) | ZDR, compliance | Confirmed: ZDR configurations via sales; 'SOC 2' on the enterprise page |
| Hugging Face router (`qwen3-asr-0.6b`, `-1.7b`, `nemotron-3.5-transcribe`) | BYOK | Confirmed: personal `hf_` token with the Inference Providers permission |
| Inworld (`inworld-stt-1`), Nari (`qwen3-asr-fast`) | BYOK | Technical key auth is recorded in the shard evidence. The T28 shard records inworld.ai, docs.inworld.ai and platform.inworld.ai as HTTP 503 (corporate filter); not re-verified (blocked) |

## 4. 20% sample of the rest (59 rows)

57 of the 59 rows hold. They were either confirmed on live pages or rest on sources already confirmed above (Alibaba, Speechmatics, Google, Cloudflare, AssemblyAI, Reson8, Microsoft). The other 2 could not be re-verified (see below). No sampled row was found wrong. Additional pages confirmed:

* OpenAI: your-data page (API not used for training); security page (SOC 2 Type 2, ISO 27001/27701, DPA, BAA).
* Azure LLM Speech and MAI-2-streaming: key or Entra authentication.
* Rev: SOC 2 Type II, CJIS, HIPAA, GDPR.
* Gladia: Enterprise ZDR.
* AmiVoice: `/v1/nolog/` endpoints.
* Munsit: terms, no training without consent.
* Hugging Face Endpoints: payloads not stored.
* Volcengine: terms 3.13, no training except listed cases.
* Krisp: s7.2(b), transient in-memory processing.
* IBM: logging opt-out.
* Lokutor, Lelapa: no training.
* Modulate, Smallest, z.ai, Gnani, MOSS, Intron, NAVER, Reverie (`apikey` and `appid` passed per request): key authentication.
* Trelis: self-serve 'Get API key' with prepaid credits.

Not re-verified:

* `deepgram/nova-2` BYOK: the Deepgram sites return HTTP 503 (blocked). It rests on recorded evidence that WS10 audited.
* `rtzr/sommers` no-training: the privacy page is rendered by script, so its s2.6 text could not be extracted. It rests on the shard's recorded reading.

`soniox/stt-async-v6` was not in the sample. Its ZDR error (E1) was found by the same-vendor consistency check against `stt-async-v5`, which is in the top 20.

## 5. Findings and edits

| # | Group | Shard:line | Model | Item | Status | Evidence before | Evidence after |
|---|---|---|---|---|---|---|---|
| 1 | E1 | T17:6 | `soniox/stt-async-v6` | `zero_retention_option` | yes → no | S-WS09-316; S-WS13TABT17-009; S-WS13TABT17-004 | S-WS09-316; S-WS13TABT17-004; S-WS13TABT17-009 |
| 2 | E1 | T17:18 | `soniox/stt-async-v5` | `zero_retention_option` | yes → no | S-WS09-316; S-WS13TABT17-009 | S-WS09-316; S-WS13TABT17-004; S-WS13TABT17-009 |
| 3 | E2 | T03:82 | `openai/whisper` | `sla_or_status_page` | yes → yes (note and evidence only) | S-WS13TABT03-008 | S-WS13TABT03-008; S-WS13TABT06-017 |
| 4 | E2 | T03:83 | `openai/whisper` | `compliance_attestations` | unknown → yes | S-WS01C-013 | S-WS13TABT06-018; S-WS13TABREVCC-002 |
| 5 | E3 | T06:21 | `openai/whisper-large-v2` | `byok_feasible` | unknown → yes | S-WS01A-011 | S-WS01A-011; S-WS09-301 |
| 6 | E4 | T03:90 | `openai/whisper-base` | `zero_retention_option` | unknown → yes | S-WS11OPEN1-025 | S-WS11OPEN1-025; S-WS13TABT06-013; S-WS13TABT06-008 |
| 7 | E4 | T03:91 | `openai/whisper-base` | `no_training_default` | unknown → yes | S-WS11OPEN1-025 | S-WS13TABT06-008; S-WS11OPEN1-025 |
| 8 | E4 | T03:92 | `openai/whisper-base` | `data_residency` | unknown → yes | S-WS11OPEN1-023 | S-WS13TABT06-008; S-WS13TABT06-010; S-WS11OPEN1-023 |
| 9 | E4 | T03:95 | `openai/whisper-base` | `compliance_attestations` | unknown → yes | S-WS13TABT03-007 | S-WS13TABT06-009 |
| 10 | E4 | T20:54 | `openai/whisper-tiny` | `zero_retention_option` | unknown → yes | S-WS13TABT20-024 | S-WS13TABT20-024; S-WS13TABT06-013; S-WS13TABT06-008 |
| 11 | E4 | T20:55 | `openai/whisper-tiny` | `no_training_default` | unknown → yes | (none) | S-WS13TABT06-008; S-WS13TABT20-024 |
| 12 | E4 | T20:56 | `openai/whisper-tiny` | `data_residency` | unknown → yes | S-WS13TABT20-024 | S-WS13TABT06-008; S-WS13TABT06-010; S-WS13TABT20-024 |
| 13 | E4 | T20:59 | `openai/whisper-tiny` | `compliance_attestations` | unknown → yes | (none) | S-WS13TABT06-009 |
| 14 | E5 | T08:11 | `nvidia/parakeet-ctc-1.1b-asr` | `compliance_attestations` | unknown → yes | (none) | S-WS13TABT06-009 |
| 15 | E5 | T08:59 | `nvidia/parakeet-tdt-0.6b-v2` | `compliance_attestations` | unknown → yes | (none) | S-WS13TABT06-009 |
| 16 | E6 | T06:8 | `openai/whisper-base.en` | `data_residency` | unknown → yes | S-WS13TABT06-015 | S-WS13TABT06-015; S-WS13TABT08-016; S-WS13TABREVCC-001 |
| 17 | E6 | T06:11 | `openai/whisper-base.en` | `compliance_attestations` | unknown → yes | (none) | S-WS13TABT08-015 |
| 18 | E6 | T09:44 | `nvidia/parakeet-ctc-0.6b` | `data_residency` | unknown → yes | S-WS11OPEN2-046 | S-WS11OPEN2-046; S-WS13TABT08-016; S-WS13TABREVCC-001 |
| 19 | E6 | T09:46 | `nvidia/parakeet-ctc-0.6b` | `sla_or_status_page` | unknown → yes | (none) | S-WS13TABT08-017; S-WS13TABT06-015 |
| 20 | E6 | T09:47 | `nvidia/parakeet-ctc-0.6b` | `compliance_attestations` | unknown → yes | (none) | S-WS13TABT08-015 |
| 21 | E6 | T20:32 | `openai/whisper-medium.en` | `data_residency` | unknown → yes | S-WS13TABT20-021 | S-WS13TABT20-021; S-WS13TABT08-016; S-WS13TABREVCC-001 |
| 22 | E6 | T20:35 | `openai/whisper-medium.en` | `compliance_attestations` | unknown → yes | (none) | S-WS13TABT08-015 |
| 23 | E6 | T20:44 | `openai/whisper-small.en` | `data_residency` | unknown → yes | S-WS13TABT20-021 | S-WS13TABT20-021; S-WS13TABT08-016; S-WS13TABREVCC-001 |
| 24 | E6 | T20:47 | `openai/whisper-small.en` | `compliance_attestations` | unknown → yes | (none) | S-WS13TABT08-015 |
| 25 | E7 | T07:12 | `nvidia/canary-qwen-2.5b` | `long_audio_support` | yes → unknown | S-WS13TABT07-001; S-WS02-017 | unchanged |

Reasons:

* **E1. Soniox async-only models: ZDR was `yes` on deletion alone.**
  * The vendor says it 'does not store your audio or transcript data unless explicitly requested through a service that supports storage, i.e. Async API'. The async limits page adds: 'You must manually delete files after obtaining transcription results' (auto-deletion after 30 days).
  * T17's own note said 'no named ZDR mode for async'. Other shards score the same pattern `no`: AssemblyAI async (T11/T21: TTL or deletion), `rev/fusion` (T19, explicitly 'same reading as other async-only routes with TTL/delete controls'), Replicate (T07/T15/T41) and `openmoss` (T37).
  * The realtime models (`stt-rt-v5`/`v6`) stay `yes`.
* **E2. Cloudflare Workers AI is one route but had two compliance verdicts.** T06 `whisper-large-v3-turbo` was `yes` and T03 `openai/whisper` was `unknown`. The Trust Hub was re-read (ISO 27001, SOC 2 Type II), and the customer DPA, which applies wherever Cloudflare processes personal data 'to provide the Services', was read (new source S-WS13TABREVCC-002). The T03 SLA note now cites the components API, which lists a 'Workers AI' component.
* **E3. OpenAI API BYOK: same vendor, same terms, different verdicts.** T03's six OpenAI API rows were `yes` and T06 `whisper-1` was `unknown`, both reading Services Agreement s3.1 and s3.3(g).
  * Aligned to `yes` with the caveat in the note. WS09 §3.8 (the licensing workstream) reads a device-only design as avoiding the s3.3(g) question, and leaves only a server-side key vault to counsel. The catalogue's OpenAI route also records `byok: yes`.
  * The contradiction is kept in the note: the duplicate 'developer's own API' route is `unknown` under WS10 COM-012.
* **E4. SageMaker JumpStart community route.** T06 (`whisper-large`, `whisper-medium`) found AWS evidence. T03 (`whisper-base`) and T20 (`whisper-tiny`) use the same route, and their own notes confirm the spec sets `inference_enable_network_isolation=true`, yet they left it `unknown` ('not read'). Re-checked live:
  * AWS Data Privacy FAQ: 'We do not access or use your content for any purpose without your agreement' and 'You choose the AWS Region(s) in which your content is stored'.
  * The HIPAA Eligible Services Reference lists Amazon SageMaker AI.
  * Data Capture is configured by the customer.
* **E5. SageMaker AWS Marketplace listings (T08).** Only the service-level compliance item was aligned (SageMaker AI is HIPAA-eligible). Retention and training stay `unknown`, because network isolation of the seller's container on AWS Marketplace was not established on the pages read.
* **E6. Azure ML managed online endpoints.** T08 (`parakeet-rnnt-0.6b`, `tdt-1.1b`, `tdt_ctc-110m`) scored compliance and residency `yes`. T06, T20 and T09 left the same route `unknown`.
  * Foundry data-privacy page (re-read): for managed compute 'Azure data, privacy, and security commitments apply', and the Products and Services DPA 'governs data processing by Azure services'.
  * 'Data residency in Azure' (new source S-WS13TABREVCC-001) lists Azure Machine Learning among the services that can keep customer data in a single region. Its exception for asset names and experiment metadata is in the notes.
  * The T09 SLA row is aligned with the Azure status page ('Machine Learning Service') and the online-endpoints SLA feature line.
* **E7. A `yes` resting on Tier D only.** T07 `long_audio_support` rested on the community listing owner's README, which the shard itself tiered D. It was also contradicted by an independent run that chunked audio into ~30 s pieces. The brief requires an official source for a `yes`.

## 6. Problems found and not edited (for the coordinator)

1. **BYOK convention differs across shards.** Clauses that only make API keys confidential or non-shareable are scored two ways:
   * `yes` with a caveat: OpenAI (T03/T06), Speechmatics (T04), Mistral (T13/T30), Gladia and Modulate (T27), Krisp (T29), Gradium (T31), Alebex (T13). This matches WS10 WS01B C-12 and WS09 §3.8.
   * `unknown`: Zoom (T16/T41), AmiVoice (T16), Replicate (T07/T15/T41), Cohere and fal (T23). This matches WS10 WS01C COM-012.
   * Reson8 (T23) is `unknown` on an 'internal business purposes / no third-party access without consent' clause. AssemblyAI's similar s2.1/s2.4(d) is scored `yes`.
   * Not edited, because this needs one programme-wide legal reading. The score effect is under 0.15 points per model (for example Zoom 8.89 → 9.0 if `yes`). Recommend that counsel or WS09 settles the rule and one pass applies it.
2. **Microsoft MAI-Transcribe `compliance_attestations` = `unknown`** (T05), while `azure-transcribe` is `yes` on the same Speech resource. The Products and Services DPA covers Azure services. T05 deliberately held back because MAI is metered as a separate product. There is no score effect: MAI-2 and MAI-2.5 are 10.0 with or without this item.
3. **Microsoft Speech `no_training_default` = `unknown`** (T05). The Speech data-privacy page re-read today has no training statement, so `unknown` is right. Foundry serverless (`phi-4`) has an explicit statement.
4. **Blocked, not re-verified:**
   * Returned HTTP 503 during this review: together.ai and docs.together.ai (`whisper-large-v3`, `parakeet-tdt-0.6b-v3`), status.deepgram.com and developers.deepgram.com, docs.x.ai.
   * Recorded as HTTP 503 by the shard agents and not retried here: inworld.ai and its docs and platform sites (T28), trust.mistral.ai and legal.mistral.ai (T13).
   * Recorded catalogue evidence is kept for all of these.
5. **Alibaba `fun-asr-realtime-2026-02-28`** (overall #11, value #6): the compliance `yes` rests on Model Studio's SOC 2 statement, whose coverage of the Beijing region is not stated. Kept, with the caveat already in the note.
6. **Route mismatch on `nvidia/parakeet-tdt-0.6b-v3`:** the price row is Telnyx (verified live), but the integration items are assessed on Together (blocked). This is allowed by the brief, but it is low-confidence for a model ranked #3 on value-cloud.
7. **Provisional entries:** E4 gives `openai/whisper-base` an integration score (8 items assessed). It then appears as a *provisional* `value-cloud` entry scoring 10.0 on integration alone. Provisional rows are flagged by `score.py`; no action is needed in this table.
8. **Task text cut off:** the shard notes in the task stop part-way through T10, so skipped lists from T10 onwards were not seen. Coverage is complete, so no model needs an explanation.

## 7. Effect on scores (scratch simulation, repo results untouched)

* The ranked top 20 on all four cloud boards contains the same models after the edits.
* The only change in order inside a top 20 is on `value-cloud`: `soniox/stt-async-v5` (deprecated, removal 2026-12-15) moves from #9 to #11 (integration 7.5 → 6.67). It also moves from #27 to #29 on `cloud-batch` and from #27 to #34 on `overall-production`.
* `nvidia/parakeet-tdt-0.6b-v2` moves from #24 to #23 on `overall-production` (integration 8.75 → 8.89).
* `openai/whisper-large-v2` moves from #35 to #32 on `overall-production` (9.09 → 9.17).
* `nvidia/canary-qwen-2.5b` moves from #56 to #57 on `cloud-batch` (7.78 → 7.5).

## 8. Check

`python -I scripts/derive_scores.py --check`, run in the repo after all edits (2026-12-14), ends with `problems: 0` and exit code 0. No problem concerns `integration-cloud`. It reports integration scores for:

* 136 models on `cloud-batch`;
* 94 on `cloud-realtime`;
* 164 on `overall-production`;
* 164 on `value-cloud`.

Six models have fewer than 5 assessed items, so they get no integration score. `scripts/merge_data.py` was not run. The catalogue, benchmarks, source registry and other partials were not edited. The new sources file `data/partials/WS13-tablesREVCC-sources.csv` holds S-WS13TABREVCC-001 (Azure data residency) and S-WS13TABREVCC-002 (Cloudflare customer DPA). The Soniox limits page was already registered as S-WS13TABT17-004, so it was reused.
