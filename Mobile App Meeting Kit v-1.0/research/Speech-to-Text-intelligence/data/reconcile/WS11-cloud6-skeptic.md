# WS11-cloud6 skeptic pass (attempt 1)

Date: 2026-12-13. Files: `data/partials/WS11-cloud6-models.json` (5 records), `data/partials/WS11-cloud6-sources.csv` (31 sources).
Method: re-open the cited official pages with WebFetch and try to refute identity, model id strings, lifecycle, streaming, native diarization and price for each record; check vendor changelogs for deprecation. model_id values are never changed.

## Progress

- Started. Skeleton written before any web checks.
- lokutor/conv-2.0 re-checked (WebFetch + curl of docs.lokutor.com/llms-full.txt and api-reference/openapi.json into %TEMP%).
- Modulate records re-checked (WebFetch only; curl to docs.modulate.ai fails the schannel revocation check, not bypassed).
- Krisp records re-checked (WebFetch + curl of developers-docs.krisp.ai/llms.txt and docs/realtime-stt.md). Coval adapters krisp.py and modulate.py re-read via WebFetch of raw GitHub.
- Edits applied with two inline Python scripts; validation run. Done.

## Re-checked and confirmed (no change)

- **lokutor/conv-2.0 identity.** lokutor.com/speech-to-text: "Ours is our own model, Conv 2.0: one recogniser for nine languages, on our own GPUs", "in production since 20 October 2026", "before that we served NVIDIA's open Parakeet TDT 0.6B". lokutor.com/models: "About 466 million parameters", "about a fifth smaller than the NVIDIA Parakeet model it replaced". Docs OpenAPI (Lokutor API v1.3.0): `/stt/transcribe` request schema has no `model` field; one model for en, es, ca, gl, eu, pt, fr, it, de. The `conv-2.0` label appears in Lokutor's own Dify plugin table and in the merged OAL PR title "Add Lokutor Conv 2.0 API model (lokutor/conv-2.0)". official-verified is justified by vendor pages, not by AA.
- **Price.** Rate card `GET /v1/pricing` version `2026-12-10.1`: stt_per_minute 0.0014, stt_diarization_per_minute 0.0017, stt_diarization_high_per_minute 0.0036, stt_diarization_min_minutes 0. $0.084/h batch and stream holds.
- **Streaming.** `wss://api.lokutor.com/ws/stt`, 16-bit PCM 16 kHz mono; endpointing silence ~0.7 s or semantic ~0.3 s. `streaming: native` holds.
- **Diarization.** Docs: `POST /v1/speech-to-text` `diarize`, `num_speakers` 1-32, pyannote speaker-diarization-community-1 (CC-BY-4.0), "Speaker labels run on a CPU service, so they are not real time", ~10 min per audio hour, one diarization request at a time, 2 h / 256 MB limit (1 h at high accuracy). `POST /v1/stt/transcribe` also accepts `diarize` and returns `turns`. AMI 60-min DER 8.0%. `native_diarization: yes` (batch only) holds.
- **Lifecycle GA.** No beta/preview/deprecation label on the product page, models page, SDK STT page or REST reference.

- **Modulate English Fast batch and streaming: identity, lifecycle, endpoints.** docs.modulate.ai/get-started/stt: "Modulate has three transcription models"; English Fast and Multilingual Fast are deprecated, both "Batch and streaming". API overview and both endpoint pages: deprecated, "keep working unchanged until May 24, 2027", then `410 Gone`. OpenAPI `velma_2_stt_batch_english_vfast.yaml`: title "Velma 2 English STT Batch API", v0.1.0, path `/api/velma-2-stt-batch-english-vfast`, `deprecated: true`, fields `upload_file`, `time_stamps`, `speaker_diarization`, `medical_domain` only (no language, no vocabulary), 100 MB. AsyncAPI `velma_2_stt_streaming_english_v2.yaml`: title "Velma 2 STT Streaming English v2 API", server "Modulate STT Streaming Server v2", channel `/api/velma-2-stt-streaming-english-v2`, `diarize`, "Up to ten distinct speakers are labeled per connection", partials "roughly every 1.5 seconds" (the AsyncAPI itself has no deprecated flag; the docs page carries the notice). Migration guide maps both paths as recorded, says "a different model serves STT Batch", and its pricing/WER fields are unfilled `{{...}}` placeholders. The docs do not say whether batch and streaming English Fast share weights, so two records are kept (same-model question preserved). official-verified is justified by vendor docs, not AA.
- **Modulate price.** platform.modulate.ai/pricing lists only Multilingual Transcription ($0.03/h batch, $0.06/h streaming, diarization add-on $0.02/h) and no English Fast or vfast line. Null price fields with AA numbers only in price_notes are correct. FAQ ($0.01-$1.25/h by model, free credits, concurrency 3 per model, Model Improvement Program auto-enrolment, US processing) confirmed. Benchmarks page "Reviewed as of 19 August 2026", "English Fast Transcription is ranked 1st of 88 systems on the Open ASR Leaderboard" (vendor claim, not independently checked), contact-centre 7.80%, AMI 14.9% confirmed.
- **Krisp humans-v1 and agents-v1: identity, lifecycle, streaming, diarization.** STT overview (updatedAt 2026-11-05): "Speech-to-Text is in beta. Models, messages and limits may change before general availability"; endpoint `wss://streaming.krisp.ai/stt`; exactly two model ids `krisp-realtime-stt-humans-v1` and `krisp-realtime-stt-agents-v1`; changelog entries all 2026-10-01 (page created; public model list limited to these two). Feature table: speaker diarization and PII redaction listed for humans-v1 only; turn prediction, fast partials and force finalization for agents-v1. Humans page: `speaker_diarization`, provisional 2-4 s and committed segment end + 26-33 s, no max speakers stated, 10 languages, 16 kHz pcm_s16le/opus. Agents page: partials every 240 ms, finals trail ~2.4 s, `turn.sensitivity` default 0.9, `turn.max_silence` 400-4000 ms, `{"type":"finalize"}`. krisp.ai/pricing: Voice Isolation API and Voice Translation API priced; no STT price; $30 free credit valid 12 months. Null prices kept. Coval krisp.py: default model `krisp-realtime-stt-agents-v1`, `usage_type: "stt"`, `language_hints: ["en"]`. official-verified is justified by Krisp's own pages, not Coval.
- **Coval modulate.py**: `_ENGLISH_MODEL = "velma-2-stt-streaming-english-v2"`, commented as "fast English-only", partials on a fixed ~1.5 s cadence. Matches the record.
- Humans-v1 `punctuation_casing` stays `unknown`: the page says only "Punctuation and word pieces stay with their word" (punctuation appears in output, casing not stated).

## Changes made

All model_id and verification_status values unchanged (all 5 stay official-verified).

1. **lokutor/conv-2.0 `notes`**: "OAL PR #267 merge status not verified" replaced. The GitHub PR page shows "Add Lokutor Conv 2.0 API model (lokutor/conv-2.0)", opened 2026-11-03 and merged into main on 2026-12-01. Added that the merge does not make vendor-run figures independent (Tier C). Appended skeptic confirmation summary. Added S-WS11CLOUD6-032 to record source_ids.
2. **modulate/velma-2-stt-streaming-english-v2 `notes`**: refuted the aside that `/api/velma-2-stt-streaming-vfast` is "the deprecated Multilingual Fast streaming AsyncAPI". The documented Multilingual Fast streaming endpoint is `/api/velma-2-stt-streaming-multilingual-vfast` (spec `stt_streaming_multilingual_vfast.yaml`). `velma_2_stt_streaming_vfast.yaml` is a separate spec listed in the docs index ("Velma 2 STT Streaming vfast API", 25 languages, diarize up to four speakers, no deprecated flag, no docs page found). Appended that the english-v2 AsyncAPI (v0.0.0) itself has no deprecated flag (deprecation lives on the docs page). Added S-WS11CLOUD6-034.
3. **modulate/velma-2-stt-batch-english-vfast `notes`**: appended skeptic confirmation only (no field change).
4. **Krisp humans-v1 and agents-v1 `notes`**: corrected the attribution "Per Krisp's 'SDK or API' page, the STT models are served only by the Krisp API...". That page (updatedAt 2026-11-05) does not mention Speech-to-Text; the cloud-only conclusion now rests on the STT overview endpoint, and the US region is the general Krisp API statement. Added an availability caveat: STT pages are reachable but unlisted (docs index llms.txt links no STT page; API overview updatedAt 2026-12-07 lists only vt, voice-isolation, noise-cancellation; Authentication updatedAt 2026-12-04 lists usage_type viva/nc/vt; Security page names only Voice Isolation and Voice Translation). Lifecycle stays beta. Added S-WS11CLOUD6-033 to record and route source_ids.
5. **Krisp humans-v1 and agents-v1 `routes[0].regions_residency`**: appended that the US-only statement is the general Krisp API statement; STT pages state no region.
6. **Krisp humans-v1 `routes[0].data_retention`**: the Security page sentence names only Voice Isolation and Voice Translation, not STT; wording corrected.
7. **Krisp agents-v1 `diarization_notes`**: "No diarization on this model" reworded. `native_diarization: no` is kept, but the basis is now stated as absence from the official feature table and model page, not an explicit "not supported" sentence.
8. **sources.csv**: notes appended to S-009 (PR merged), S-026 (SDK-or-API page has no STT; API overview re-read), S-027 (Security names VI/VT only), S-029 (re-read, still viva/nc/vt). New rows S-WS11CLOUD6-032 (OAL PR #267, repo, C), -033 (Krisp docs index + API overview, official-docs, C), -034 (Modulate AsyncAPI velma_2_stt_streaming_vfast.yaml, official-docs, C).

## Not re-verified in this pass

- Third-party AA rows and prices cited from S-WS03-008 / S-WS03-009 and Coval rows from S-WS03-026 (other workstreams' sources; not re-opened).
- Modulate's "ranked 1st of 88 systems on the Open ASR Leaderboard" claim (vendor statement only; the OAL leaderboard itself was not checked).
- Krisp release month (`2026-10`) is the first-documented date (docs page created 2026-10-01), not a confirmed launch date; no Krisp STT announcement found (Bing result page irrelevant, DuckDuckGo served a bot challenge, not attempted).
- Lokutor S-WS11CLOUD6-011 (Dify plugin YAML) not re-opened; the `conv-2.0` label is corroborated by the docs Dify table and OAL PR #267.
- Whether Modulate English Fast batch and streaming share weights: still undocumented.

## Validation

JSON parses (5 records). CSV header is exact; 34 rows, all with 9 fields. Every S-WS11CLOUD6 id cited in the JSON is defined and every defined id is cited. Scratch directory %TEMP%\ws11-cloud6 deleted after use.
