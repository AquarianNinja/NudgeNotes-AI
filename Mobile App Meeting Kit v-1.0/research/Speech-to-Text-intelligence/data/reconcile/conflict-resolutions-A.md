# Conflict resolutions, shard A (WS12)

Date: 2026-12-14. Scope: 162 field conflicts in `data/reconcile/conflicts.json` for 14 models (Voxtral Mini 4B Realtime 2602, Deepgram Nova-3, Canary-Qwen-2.5B, AssemblyAI Universal-3.6 Pro and STT-3.7-Realtime, Gladia Solaria-1, ElevenLabs Scribe v2, WhisperX, Zoom Scribe multilingual, Parakeet TDT 0.6B v3, Qwen3-ASR-0.6B, Chirp 3, Phi-4-multimodal-instruct, Cohere Transcribe 2 Nano).
Outputs: `data/overrides/conflicts-A.json` (79 field overrides on 14 models: only fields whose final value differs from the kept value) and `data/partials/WS12-conflictsA-sources.csv` (S-WS12CONFA-001 to -026, pages re-read today).
Method: each conflict was decided on evidence. Official pages were re-read on 2026-12-14 where reachable: Hugging Face cards and Hub API, Mistral docs, AssemblyAI, Gladia, ElevenLabs, Zoom and Google docs, PyPI, and arXiv. Not re-verified (blocked): developers.deepgram.com (HTTP 503) and mistral.ai/news (HTTP 503). Nothing was run or benchmarked.
Decision labels: kept = catalog value retained; other = the other workstream's value; merged = combined text keeping each distinct sourced fact; new = a value neither workstream had.

## WhisperX (m-bain/whisperx): decision for reconciling the WS05 and WS06 texts

- **category = `asr+diarization-service` (pipeline)**, replacing `alignment`. WhisperX takes audio and returns a full transcript with word timestamps and, with `--diarize`, speaker labels. Its README says "fast automatic speech recognition ... with word-level timestamps and speaker diarization" (S-WS12CONFA-014). `alignment` describes only one stage (wav2vec2 forced alignment). `os-engine` is reserved for OS-provided engines (brief section 3). The catalog already files other cascades this way (microsoft/notsofar1-baseline, chime8/nemo-dasr-baseline), and most benchmark rows for this id are WER/DER of the whole cascade.
- **weights_available = `true`** (revised by the WS12 conflict review on 2026-12-14; this shard first kept `false`). The repo and the PyPI package publish no weights of their own. At run time WhisperX downloads third-party weights, all publicly downloadable: faster-whisper conversions of OpenAI Whisper (MIT), torchaudio/HF wav2vec2 aligners (mixed licences, some CC-BY-NC-4.0 or unlicensed), and pyannote speaker-diarization-community-1 (CC-BY-4.0, gated). Those weights belong to their own records (one model = one record). Once they are cached, the pipeline runs offline. Review reason: every weight the pipeline needs is publicly downloadable, the other open cascades in this category (microsoft/notsofar1-baseline, chime8/nemo-dasr-baseline) carry `true`, and `false` would make the local boards' `requires_local_artifact` gate drop a runnable local pipeline. weights_url now names the repo and the third-party downloads.
- **openness = `open-source`** (BSD-2-Clause code, S-WS09-016). **native_diarization = `yes`** (revised by the review; this shard first kept `no`): diarization is a built-in, optional pipeline stage (`--diarize`, `whisperx.diarize.DiarizationPipeline` + `assign_word_speakers`) that runs third-party pyannote weights; optional diarization is `yes` for every other ASR record and every other `asr+diarization-service` record is `yes`. **commercial_use = `restricted`** (default aligners). **version = 3.8.6** (latest stable on PyPI, S-WS12CONFA-013).
- WS05 (via WS10 WS05-ID-012) had set `alignment` + `false`, and WS06 (WS10 WS06-ID-03) had set `asr+diarization-service` + `true`. This decision replaces both. The WS05 and WS06 report texts should be updated to match.

## High-impact changes

- mistralai/voxtral-mini-4b-realtime-2602: lifecycle deprecated -> **GA**. The Apache-2.0 weights are not deprecated. Only Mistral's hosted API model is deprecated (2026-10-31, retires 2027-04-30); this now appears in deprecation_notes and in both Mistral routes' price_notes (`routes` overridden: route[0] price_notes prefixed, every other route field copied unchanged). openness open-weight -> **open-source**. batch false -> true.
- qwen/qwen3-asr-0.6b and microsoft/phi-4-multimodal-instruct: openness -> **open-source**. Both weights and code carry OSI licences, per the brief's definition and WS09. coherelabs/cohere-transcribe-2.0-nano: first kept **open-weight** (card self-describes as open-weight, repo ships no Cohere code); **revised by the WS12 conflict review to open-source**, aligned with its sibling coherelabs/cohere-transcribe-2.0 (shard C): the Nano config declares model_type `cohere_asr_v2` (S-WS12CONFA-027), whose Transformers code is 'Copyright 2026 Cohere and the HuggingFace Inc. team' under Apache-2.0 (S-WS12CONFC-004).
- m-bain/whisperx: category alignment -> **asr+diarization-service**; weights_available false -> **true** and native_diarization no -> **yes** (both revised by the WS12 conflict review); license_weights expanded to the per-aligner list (same licences, more detail).
- zoom/zoom-scribe-multilingual: lifecycle unknown -> **GA** (vendor status).
- assemblyai/universal-3-6-pro: native_diarization unknown -> **yes**. The streaming diarization page lists it as supported (beta).
- Licence formatting only (no licence change): "X (model card metadata)" -> plain SPDX id for Canary-Qwen, Parakeet v3, Qwen3-ASR-0.6B, Phi-4-multimodal and Cohere Nano.
- No language-count changes. No commercial_use changes. Every category conflict except WhisperX was kept (an ASR product with diarization stays dedicated-asr with native_diarization "yes").

## Notes for downstream merge

- The `routes` override for Voxtral freezes that record's route list as it stood in the 2026-12-14 catalog. If a partial later changes one of its routes, refresh this override.
- Partly unresolved contradictions, preserved in the text: Gladia live diarization is priced (EUR 0.11/h) but not documented in the API docs. For AssemblyAI STT-3.7-Realtime, models.md reports DER 11.67% while the benchmarks page has no published result. Zoom's sync endpoint limit is 100 MB in the API reference but 300 MB in the guides.

## Per-conflict log

| model | field | decision | final value (short) | evidence |
|---|---|---|---|---|
| mistralai/voxtral-mini-4b-realtime-2602 | name | other | Voxtral Mini 4B Realtime 2602 | HF card title and repo name (S-WS12CONFA-001, S-WS01C-075); Mistral's API display name 'Voxtral Mini Transcribe Realtime' v26.02 stays in the route entries (S-WS12CONFA-007) |
| mistralai/voxtral-mini-4b-realtime-2602 | developer | kept | Mistral AI (France) | same fact; WS01B's country tag kept for EU-residency context |
| mistralai/voxtral-mini-4b-realtime-2602 | version | merged | 2602 (Hugging Face revision 2769294da956, last modified 2026-03-11; Mistral API version... | Hub API sha/lastModified re-checked 2026-12-14 (S-WS12CONFA-001); API version v26.02 (S-WS12CONFA-007) |
| mistralai/voxtral-mini-4b-realtime-2602 | parameters | merged | 4B (card: ~3.4B language model + ~970M audio encoder; 4.43B in Hub safetensors) | card architecture section + Hub safetensors 4,429,679,360 (S-WS12CONFA-001); Mistral card '4' B (S-WS12CONFA-007) |
| mistralai/voxtral-mini-4b-realtime-2602 | license_weights | kept | Apache-2.0 | Apache-2.0 confirmed in Hub metadata and Mistral model card 2026-12-14 (S-WS12CONFA-001, S-WS12CONFA-007); plain SPDX id is clearer |
| mistralai/voxtral-mini-4b-realtime-2602 | lifecycle | other | GA | rule 3: open weights still downloadable, no deprecation on the HF card (S-WS12CONFA-001); only Mistral's hosted API model is Deprecated 2026-10-31 / retires 2027-04-30 (S-WS12CONFA-007), now stated in deprecation_notes and both Mistral routes' price_notes |
| mistralai/voxtral-mini-4b-realtime-2602 | deprecation_notes | merged | Open weights not deprecated: the Hugging Face card and Hub metadata (Apache-2.0, last m... | all three texts state the same dates; merged and made route-specific per rule 3 (S-WS12CONFA-007, S-WS12CONFA-008) |
| mistralai/voxtral-mini-4b-realtime-2602 | languages | kept | 13 (en, fr, es, de, ru, zh, ja, it, pt, nl, ar, hi, ko) | 13; list identical to Hub language tags re-checked 2026-12-14 (S-WS12CONFA-001); other texts are the same list |
| mistralai/voxtral-mini-4b-realtime-2602 | confidence | kept | high | identity, licence, lifecycle, languages and parameters re-verified on official pages 2026-12-14 (S-WS12CONFA-001, S-WS12CONFA-007) |
| mistralai/voxtral-mini-4b-realtime-2602 | notes | merged | Identity: HF repo mistralai/Voxtral-Mini-4B-Realtime-2602 = Mistral API model voxtral-m... | WS01B, WS01C and WS02 notes merged; every distinct sourced fact kept |
| mistralai/voxtral-mini-4b-realtime-2602 | name | other | Voxtral Mini 4B Realtime 2602 | HF card title and repo name (S-WS12CONFA-001, S-WS01C-075); Mistral's API display name 'Voxtral Mini Transcribe Realtime' v26.02 stays in the route entries (S-WS12CONFA-007) |
| mistralai/voxtral-mini-4b-realtime-2602 | developer | kept | Mistral AI (France) | same fact; WS01B's country tag kept for EU-residency context |
| mistralai/voxtral-mini-4b-realtime-2602 | category | kept | dedicated-asr | card: 'multilingual, realtime speech-transcription model'; Mistral card features = Transcriptions only (S-WS12CONFA-001, S-WS12CONFA-007); no audio-understanding/chat mode, so not audio-llm |
| mistralai/voxtral-mini-4b-realtime-2602 | openness | other | open-source | brief s2.4 definition: OSI licence on weights (Apache-2.0, S-WS12CONFA-001) and code (mistral-common Apache-2.0, S-WS09-073); WS09 'licence-OSI'; card calls it 'open-source' |
| mistralai/voxtral-mini-4b-realtime-2602 | version | merged | 2602 (Hugging Face revision 2769294da956, last modified 2026-03-11; Mistral API version... | Hub API sha/lastModified re-checked 2026-12-14 (S-WS12CONFA-001); API version v26.02 (S-WS12CONFA-007) |
| mistralai/voxtral-mini-4b-realtime-2602 | architecture | merged | Natively streaming transformer (Delayed Streams Modeling framework): causal audio encod... | card architecture section (S-WS12CONFA-001) + paper abstract (S-WS12CONFA-010) |
| mistralai/voxtral-mini-4b-realtime-2602 | parameters | merged | 4B (card: ~3.4B language model + ~970M audio encoder; 4.43B in Hub safetensors) | card architecture section + Hub safetensors 4,429,679,360 (S-WS12CONFA-001); Mistral card '4' B (S-WS12CONFA-007) |
| mistralai/voxtral-mini-4b-realtime-2602 | lifecycle | other | GA | rule 3: open weights still downloadable, no deprecation on the HF card (S-WS12CONFA-001); only Mistral's hosted API model is Deprecated 2026-10-31 / retires 2027-04-30 (S-WS12CONFA-007), now stated in deprecation_notes and both Mistral routes' price_notes |
| mistralai/voxtral-mini-4b-realtime-2602 | deprecation_notes | merged | Open weights not deprecated: the Hugging Face card and Hub metadata (Apache-2.0, last m... | all three texts state the same dates; merged and made route-specific per rule 3 (S-WS12CONFA-007, S-WS12CONFA-008) |
| mistralai/voxtral-mini-4b-realtime-2602 | languages | kept | 13 (en, fr, es, de, ru, zh, ja, it, pt, nl, ar, hi, ko) | 13; list identical to Hub language tags re-checked 2026-12-14 (S-WS12CONFA-001); other texts are the same list |
| mistralai/voxtral-mini-4b-realtime-2602 | punctuation_casing | kept | unknown | no official statement found in card, Mistral model card or arXiv paper (S-WS12CONFA-001, S-WS12CONFA-007, S-WS12CONFA-010); WS02 'yes' unsourced; mistral.ai blog blocked (503) |
| mistralai/voxtral-mini-4b-realtime-2602 | keyword_prompting | new | none documented (HF card and Mistral model card list transcription only; the 2026-02-04... | S-WS12CONFA-001, S-WS12CONFA-007, S-WS12CONFA-009 |
| mistralai/voxtral-mini-4b-realtime-2602 | batch | other | true | card documents offline whole-file transcription with Transformers >= 5.2.0 and audio-file streaming via vLLM (S-WS12CONFA-001); WS01B's false reflected the realtime-only Mistral API route |
| mistralai/voxtral-mini-4b-realtime-2602 | confidence | kept | high | identity, licence, lifecycle, languages and parameters re-verified on official pages 2026-12-14 (S-WS12CONFA-001, S-WS12CONFA-007) |
| mistralai/voxtral-mini-4b-realtime-2602 | notes | merged | Identity: HF repo mistralai/Voxtral-Mini-4B-Realtime-2602 = Mistral API model voxtral-m... | WS01B, WS01C and WS02 notes merged; every distinct sourced fact kept |
| mistralai/voxtral-mini-4b-realtime-2602 | routes (no conflict; consequence of lifecycle decision) | new | route[0] price_notes prefixed 'DEPRECATED route: ...' | route[0] (Mistral AI La Plateforme) price_notes prefixed with the API deprecation (S-WS12CONFA-007); every other route field copied unchanged from the current catalog |
| deepgram/nova-3 | name | kept | Nova-3 | official model name Nova-3 (S-WS01A-092); other texts were workstream labels |
| deepgram/nova-3 | commercial_use | kept | yes | commercial proprietary API (S-WS01A-074, S-WS01A-092); WS01C/WS05 'unknown' were routes-only placeholders |
| deepgram/nova-3 | code_switching | kept | documented | multilingual code-switching mode, 55 languages (S-WS01A-092) |
| deepgram/nova-3 | keyword_prompting | kept | Keyterm prompting and keywords documented (docs navigation; an example passes keyterms ... | WS01A re-verified keyterm prompting (S-WS01A-092); others 'unknown' |
| deepgram/nova-3 | diarization_notes | merged | Pre-recorded and streaming (S-WS01A-093). diarize_model=latest/v2/v1: batch latest reso... | WS01A + WS01C + WS05 texts merged (S-WS01A-093, S-WS01A-119, S-WS01A-120, S-WS05-040, S-WS01C-010); vendor docs blocked today (503) |
| deepgram/nova-3 | notes | merged | Re-verified by WS10 on developers.deepgram.com (models overview, diarization, Model Imp... | WS01A + WS05 notes merged; WS01C's merge instruction applied |
| deepgram/nova-3 | name | kept | Nova-3 | official model name Nova-3 (S-WS01A-092); other texts were workstream labels |
| deepgram/nova-3 | category | kept | dedicated-asr | rule 2: ASR API with optional diarization -> dedicated-asr + native_diarization 'yes' (S-WS01A-092, S-WS01A-093) |
| deepgram/nova-3 | commercial_use | kept | yes | commercial proprietary API (S-WS01A-074, S-WS01A-092); WS01C/WS05 'unknown' were routes-only placeholders |
| deepgram/nova-3 | code_switching | kept | documented | multilingual code-switching mode, 55 languages (S-WS01A-092) |
| deepgram/nova-3 | punctuation_casing | kept | yes | WS01A documented 'yes' (S-WS01A-092); WS05 'unknown' |
| deepgram/nova-3 | keyword_prompting | kept | Keyterm prompting and keywords documented (docs navigation; an example passes keyterms ... | WS01A re-verified keyterm prompting (S-WS01A-092); others 'unknown' |
| deepgram/nova-3 | diarization_notes | merged | Pre-recorded and streaming (S-WS01A-093). diarize_model=latest/v2/v1: batch latest reso... | WS01A + WS01C + WS05 texts merged (S-WS01A-093, S-WS01A-119, S-WS01A-120, S-WS05-040, S-WS01C-010); vendor docs blocked today (503) |
| deepgram/nova-3 | notes | merged | Re-verified by WS10 on developers.deepgram.com (models overview, diarization, Model Imp... | WS01A + WS05 notes merged; WS01C's merge instruction applied |
| nvidia/canary-qwen-2.5b | name | other | Canary-Qwen-2.5B | model card spelling (S-WS12CONFA-002, S-WS02-017) |
| nvidia/canary-qwen-2.5b | version | merged | Hugging Face revision b1469e1bba1c (last modified 2026-04-21) | Hub API re-checked 2026-12-14 (S-WS12CONFA-002) |
| nvidia/canary-qwen-2.5b | release_date | other | 2025-07-17 | card 'Release Date: Huggingface 07/17/2025' (S-WS12CONFA-002) |
| nvidia/canary-qwen-2.5b | architecture | merged | SALM: FastConformer encoder (from nvidia/canary-1b-flash) + linear projection + Qwen3-1... | card Model Architecture + training sections (S-WS12CONFA-002) |
| nvidia/canary-qwen-2.5b | parameters | merged | 2.5B (card; 2.56B in Hub safetensors) | card '2.5 billion parameters'; Hub 2,559,447,568 (S-WS12CONFA-002) |
| nvidia/canary-qwen-2.5b | license_weights | other | CC-BY-4.0 | card License section + Hub tag (S-WS12CONFA-002); format only |
| nvidia/canary-qwen-2.5b | languages | merged | 1 (English only; card: trained on English data only and may spuriously transcribe other... | card limitations section (S-WS12CONFA-002); count unchanged |
| nvidia/canary-qwen-2.5b | punctuation_casing | other | yes | card: 'ASR in English with punctuation and capitalization (PnC)' (S-WS12CONFA-002) |
| nvidia/canary-qwen-2.5b | keyword_prompting | new | none documented (ASR mode uses the fixed prompt 'Transcribe the following:'; LLM mode o... | card input/LLM-mode sections (S-WS12CONFA-002); WS02's 'LLM prompt' describes transcript post-processing, not vocabulary biasing |
| nvidia/canary-qwen-2.5b | timestamps | other | none | card output type is text only; no timestamp option documented (S-WS12CONFA-002) |
| nvidia/canary-qwen-2.5b | long_form | merged | Card: maximum audio duration in training 40 s and maximum sequence 1,024 tokens (prompt... | S-WS12CONFA-002, S-WS01C-077, S-WS02-001 |
| nvidia/canary-qwen-2.5b | native_diarization | other | no | card describes ASR and transcript post-processing only (S-WS12CONFA-002) |
| nvidia/canary-qwen-2.5b | confidence | new | medium | card re-verified 2026-12-14 (S-WS12CONFA-002); Replicate route page still not fetched |
| nvidia/canary-qwen-2.5b | notes | merged | Route known from AA host list; Replicate listing page itself not fetched (S-WS01C-077).... | WS01C + WS02 notes merged |
| assemblyai/universal-3-6-pro | name | kept | Universal-3.6 Pro Realtime | official display name (S-WS12CONFA-017); WS05 text was a workstream label |
| assemblyai/universal-3-6-pro | category | kept | dedicated-asr | rule 2: streaming ASR with optional diarization -> dedicated-asr + native_diarization 'yes' |
| assemblyai/universal-3-6-pro | commercial_use | kept | yes | commercial API (S-WS01A-031, S-WS01A-032) |
| assemblyai/universal-3-6-pro | deprecation_notes | merged | Previous-generation streaming model: it 'remains fully supported' (models overview) and... | both texts merged; successor named per vendor (Agent variant), lifecycle stays GA (S-WS12CONFA-016, S-WS12CONFA-017) |
| assemblyai/universal-3-6-pro | language_detection | kept | yes | WS01A (S-WS01A-031); WS05 'unknown' |
| assemblyai/universal-3-6-pro | code_switching | kept | documented | '32 languages with native code switching' (S-WS12CONFA-017) |
| assemblyai/universal-3-6-pro | punctuation_casing | kept | yes | WS01A (S-WS01A-031); WS05 'unknown' |
| assemblyai/universal-3-6-pro | keyword_prompting | kept | keyterms up to 100 + native prompting | keyterms + native prompting (S-WS12CONFA-017) |
| assemblyai/universal-3-6-pro | timestamps | kept | word | WS01A (S-WS01A-031); WS05 'unknown' |
| assemblyai/universal-3-6-pro | native_diarization | other | yes | streaming diarization page lists universal-3-6-pro as supported (beta), re-checked 2026-12-14 (S-WS12CONFA-015); models.md reports its live/revised DER (S-WS12CONFA-016) |
| assemblyai/universal-3-6-pro | diarization_notes | merged | Supported (beta) on the streaming diarization page together with assemblyai-stt-3-7-rea... | WS05 feature-doc check done (S-WS12CONFA-015); WS01A pending flag resolved |
| assemblyai/universal-3-6-pro | confidence | kept | medium | re-verified 2026-12-14 but evidence is vendor-only (Tier C) |
| gladia/solaria-1 | name | kept | Gladia Solaria-1 | product name; WS05 text was a workstream label |
| gladia/solaria-1 | developer | kept | Gladia (France) | same fact; country tag kept for EU-residency context |
| gladia/solaria-1 | category | kept | dedicated-asr | rule 2: ASR API with diarization add-on -> dedicated-asr + native_diarization 'yes' (S-WS12CONFA-019) |
| gladia/solaria-1 | commercial_use | kept | yes | commercial API (S-WS01B-022) |
| gladia/solaria-1 | language_detection | kept | yes | WS01B (S-WS01B-021); WS05 'unknown' |
| gladia/solaria-1 | code_switching | kept | documented | code-switching docs (S-WS01B-021); models page 'code switching' (S-WS12CONFA-019) |
| gladia/solaria-1 | punctuation_casing | kept | yes | pricing page lists 'Punctuation and casing' (S-WS12CONFA-022) |
| gladia/solaria-1 | keyword_prompting | kept | custom vocabulary with pronunciation variants and intensity (live and pre-recorded) | custom vocabulary docs, live and pre-recorded (S-WS12CONFA-020) |
| gladia/solaria-1 | timestamps | kept | word | docs index lists a 'Word-level timestamps' feature page (S-WS12CONFA-020) |
| gladia/solaria-1 | diarization_notes | merged | Pre-recorded diarization is documented and included in the price; number_of_speakers / ... | WS01B + WS05 texts merged; contradiction (priced but undocumented live diarization) preserved |
| gladia/solaria-1 | confidence | new | medium | re-verified 2026-12-14 (S-WS12CONFA-018..022) but live-diarization status remains contradictory between pricing and docs |
| gladia/solaria-1 | notes | merged | WS10 audit (C-12): byok 'yes' means technically possible only. Gladia's General Terms (... | WS01B + WS05 notes merged |
| elevenlabs/scribe_v2 | name | kept | Scribe v2 | official model name (S-WS12CONFA-023) |
| elevenlabs/scribe_v2 | category | kept | dedicated-asr | rule 2: ASR API with diarization option -> dedicated-asr + native_diarization 'yes' |
| elevenlabs/scribe_v2 | commercial_use | kept | yes | commercial API (paid tiers; S-WS01A-058, S-WS01A-106) |
| elevenlabs/scribe_v2 | lifecycle | kept | GA | 'Scribe v2 remains available'; not in the deprecated-models list (re-checked 2026-12-14, S-WS12CONFA-023) |
| elevenlabs/scribe_v2 | deprecation_notes | merged | Succeeded by scribe_v3 but remains available: the models page calls scribe_v2 'Our prev... | both texts merged (S-WS12CONFA-023, S-WS05-080) |
| elevenlabs/scribe_v2 | language_detection | kept | yes | WS01A (S-WS01A-056); WS05 'unknown' |
| elevenlabs/scribe_v2 | punctuation_casing | kept | yes | WS01A (S-WS01A-056); WS05 'unknown' |
| elevenlabs/scribe_v2 | keyword_prompting | kept | Keyterms up to 1,000 x 50 chars (+$0.05/h) | WS01A (S-WS01A-056, S-WS01A-058); WS05 'unknown' |
| elevenlabs/scribe_v2 | timestamps | kept | word | WS01A (S-WS01A-056); WS05 'unknown' |
| elevenlabs/scribe_v2 | diarization_notes | merged | Batch diarization via the speech-to-text convert endpoint (diarize=true; num_speakers u... | WS01A + WS05 texts merged |
| elevenlabs/scribe_v2 | confidence | kept | medium | lifecycle re-verified 2026-12-14; benchmark evidence competitor-run only |
| m-bain/whisperx | name | new | WhisperX | official project name (S-WS12CONFA-014, S-WS12CONFA-013); components go in architecture |
| m-bain/whisperx | developer | kept | Max Bain et al. | PyPI author Max Bain (S-WS12CONFA-013); paper has co-authors (S-WS06-324), so 'et al.' kept |
| m-bain/whisperx | category | other | asr+diarization-service | DECISION: pipeline whose output is a word-timestamped, optionally speaker-attributed transcript (README, S-WS12CONFA-014); 'alignment' covers one stage only; 'os-engine' = OS-provided engines (brief s3) |
| m-bain/whisperx | version | merged | 3.8.6 (latest stable on PyPI, uploaded 2026-05-25; 3.8.7rc1 pre-release 2026-06-26) | PyPI JSON re-checked 2026-12-14 (S-WS12CONFA-013, S-WS06-323) |
| m-bain/whisperx | architecture | merged | Pipeline (no model of its own): faster-whisper (CTranslate2) batched Whisper ASR on VAD... | README (S-WS12CONFA-014), vads/diarize code (S-WS09-015, S-WS09-420) |
| m-bain/whisperx | weights_available | other | true | REVISED by WS12 conflict review 2026-12-14, see conflict-review.md: shard A kept false (WhisperX publishes no weights of its own); true because all required third-party weights are downloadable and the pipeline runs locally, as for microsoft/notsofar1-baseline and chime8/nemo-dasr-baseline (README, S-WS12CONFA-014; S-WS09-014, S-WS09-015) |
| m-bain/whisperx | license_weights | merged | Mixed; WhisperX ships no weights of its own (code BSD-2-Clause). ASR: OpenAI Whisper we... | WS06 per-language read (S-WS06-401, S-WS06-399, S-WS06-400, S-WS06-402) + WS05 summary; same licences, more detail |
| m-bain/whisperx | languages | merged | Whisper languages for ASR; word-level alignment only where an aligner exists: defaults ... | README 'Other languages' section (S-WS12CONFA-014), S-WS06-401 |
| m-bain/whisperx | diarization_notes | merged | No diarization model of its own: integrates third-party pyannote speaker-diarization-co... | WS05 + WS06 texts merged |
| m-bain/whisperx | confidence | kept | medium | README and PyPI re-checked 2026-12-14; per-aligner licences not re-read today |
| m-bain/whisperx | notes | merged | WS12 DECISION (2026-12-14; reconciles the WS05 and WS06 texts): category = asr+diarizat... | WS05 + WS06 notes merged with the WS12 decision |
| zoom/zoom-scribe-multilingual | developer | kept | Zoom | same organisation; short form kept (legal name Zoom Communications, Inc. per WS11) |
| zoom/zoom-scribe-multilingual | version | other | zoom-scribe-multilingual. Unversioned API id, the same in Fast, Batch and Live ('You do... | speech-configuration page re-checked 2026-12-14 (S-WS12CONFA-025) |
| zoom/zoom-scribe-multilingual | architecture | kept | Not disclosed | vendor does not disclose it; WS11's tier-label inference moved to notes (S-WS11CLOUD3B-011) |
| zoom/zoom-scribe-multilingual | lifecycle | other | GA | vendor status: AI Services GA 2026-03-18, model listed without a preview label in docs and price list, no deprecation through 2026-12-10 (S-WS11CLOUD3B-013, S-WS01A-088, S-WS11CLOUD3B-011); survived WS11 skeptic |
| zoom/zoom-scribe-multilingual | deprecation_notes | merged | No preview label on the model at API level: it is listed in the speech-configuration do... | WS01A + WS11 texts merged |
| zoom/zoom-scribe-multilingual | languages | merged | 10 languages / 12 locales: English (en-US), Arabic (ar-SA, ar-AE), Chinese (Simplified)... | speech-configuration page re-checked 2026-12-14 (S-WS12CONFA-025); count unchanged; 'whisper' model and Text Polishing facts moved to notes |
| zoom/zoom-scribe-multilingual | keyword_prompting | merged | Custom vocabulary: inline config.vocabulary (phrases; per request, job or Live session)... | S-WS11CLOUD3B-006 |
| zoom/zoom-scribe-multilingual | long_form | merged | Fast: max 2 h per file, URL input <=300 MB (the API reference says 100 MB for the synch... | S-WS01A-089, S-WS01A-090, S-WS01A-091, S-WS11CLOUD3B-010 (contradiction 100 vs 300 MB preserved) |
| zoom/zoom-scribe-multilingual | diarization_notes | merged | config.diarization in Fast, Batch and Live ('Speaker N' labels; inline [Speaker N] tags... | WS01A + WS11 texts merged |
| zoom/zoom-scribe-multilingual | confidence | kept | medium | model ids and languages re-verified 2026-12-14; price-tier mapping still inferred |
| zoom/zoom-scribe-multilingual | notes | merged | Added by WS10 fixer 2026-12-13 (finding WS01A-ID-003); WS11 (cloud3b) contributed verif... | WS01A + WS11 notes merged |
| assemblyai/assemblyai-stt-3-7-realtime | name | kept | AssemblyAI-STT-3.7-Realtime (and -Realtime-Agent variant) | official names (S-WS12CONFA-016); WS05 text was a workstream label |
| assemblyai/assemblyai-stt-3-7-realtime | category | kept | dedicated-asr | rule 2: streaming ASR with optional diarization add-on -> dedicated-asr + native_diarization 'yes' |
| assemblyai/assemblyai-stt-3-7-realtime | commercial_use | kept | yes | commercial API (S-WS01A-032) |
| assemblyai/assemblyai-stt-3-7-realtime | language_detection | kept | yes | WS01A (S-WS01A-033); WS05 'unknown' |
| assemblyai/assemblyai-stt-3-7-realtime | code_switching | kept | documented | WS01A (S-WS01A-033); WS05 'unknown' |
| assemblyai/assemblyai-stt-3-7-realtime | punctuation_casing | kept | yes | WS01A (S-WS01A-033); WS05 'unknown' |
| assemblyai/assemblyai-stt-3-7-realtime | keyword_prompting | kept | keyterms up to 100 terms (included in price; Agent: 50 chars each) + prompt up to 400 c... | keyterms up to 100 x 50 chars + prompt (S-WS12CONFA-016) |
| assemblyai/assemblyai-stt-3-7-realtime | diarization_notes | merged | Beta streaming diarization: speaker_labels: true; labels inline and final at turn end (... | WS01A + WS05 texts merged; the two vendor pages differ (models.md has a DER, benchmarks page none) - both kept |
| assemblyai/assemblyai-stt-3-7-realtime | confidence | kept | medium | re-verified 2026-12-14; vendor-only evidence |
| assemblyai/assemblyai-stt-3-7-realtime | notes | merged | Agent variant (assemblyai-stt-3-7-realtime-agent) is a latency-tuned variant of the sam... | WS01A + WS05 notes merged |
| nvidia/parakeet-tdt-0.6b-v3 | version | merged | v3 (Hugging Face revision 541d1f99c6b0, last modified 2026-08-05) | Hub API re-checked 2026-12-14 (S-WS12CONFA-003) |
| nvidia/parakeet-tdt-0.6b-v3 | release_date | other | 2025-08-14 | card 'Release Date: Huggingface 08/14/2025' (S-WS12CONFA-003) |
| nvidia/parakeet-tdt-0.6b-v3 | architecture | merged | FastConformer-TDT: FastConformer encoder + Token-and-Duration Transducer (TDT) decoder;... | card architecture + tokenizer sections (S-WS12CONFA-003); WS02's 'XL' qualifier not found on the v3 card |
| nvidia/parakeet-tdt-0.6b-v3 | license_weights | other | CC-BY-4.0 | card + Hub tag (S-WS12CONFA-003); format only |
| nvidia/parakeet-tdt-0.6b-v3 | languages | kept | 25 European languages (bg, hr, cs, da, nl, en, et, fi, fr, de, el, hu, it, lv, lt, mt, ... | 25; same list as Hub tags (S-WS12CONFA-003) |
| nvidia/parakeet-tdt-0.6b-v3 | keyword_prompting | kept | none (Together: prompt field accepted but ignored for non-Whisper models) | none on card (S-WS12CONFA-003); kept value adds the Together note (S-WS01C-015) |
| nvidia/parakeet-tdt-0.6b-v3 | streaming | new | simulated | card 'Streaming with Parakeet models' = NeMo chunked/buffered inference script (S-WS12CONFA-003): neither 'none' nor native |
| nvidia/parakeet-tdt-0.6b-v3 | long_form | kept | Card: up to 24 min with full attention (A100 80GB) or up to 3 h with local attention; T... | kept value includes the card text plus Together's 4 h limit (S-WS01C-022, S-WS01C-015) |
| nvidia/parakeet-tdt-0.6b-v3 | confidence | kept | medium | card re-verified; host routes not re-checked; lower value kept |
| nvidia/parakeet-tdt-0.6b-v3 | notes | merged | HF card (re-checked 2026-12-13 and 2026-12-14, S-WS01C-022, S-WS12CONFA-003): word- and... | WS01C + WS02 notes merged |
| qwen/qwen3-asr-0.6b | openness | other | open-source | brief s2.4: OSI licence on weights (Apache-2.0, S-WS12CONFA-004) and code (QwenLM/Qwen3-ASR Apache-2.0, S-WS09-036); WS09 'licence-OSI' |
| qwen/qwen3-asr-0.6b | version | merged | Hugging Face revision 5eb144179a02 (last modified 2026-01-30) | Hub API re-checked 2026-12-14 (S-WS12CONFA-004) |
| qwen/qwen3-asr-0.6b | release_date | other | 2026-01-29 | QwenLM/Qwen3-ASR README news '2026.1.29: ... released the Qwen3-ASR series' (S-WS02-106) |
| qwen/qwen3-asr-0.6b | architecture | new | AuT audio encoder (attention-encoder-decoder pretrained; 180M parameters, hidden size 8... | technical report section 2.1 (S-WS12CONFA-011, S-WS07-053) |
| qwen/qwen3-asr-0.6b | parameters | kept | ~0.94B in safetensors (named 0.6B) | same fact; Hub 938,008,576 BF16 (S-WS12CONFA-004) |
| qwen/qwen3-asr-0.6b | license_weights | other | Apache-2.0 | Hub tag (S-WS12CONFA-004); format only |
| qwen/qwen3-asr-0.6b | languages | kept | 30 languages + 22 Chinese dialects | card: '30 languages and 22 Chinese dialects' = '52 languages and dialects' (S-WS12CONFA-004); same fact, kept value is clearer |
| qwen/qwen3-asr-0.6b | punctuation_casing | other | yes | technical report output-template example is punctuated and cased (S-WS12CONFA-011); no explicit statement on card/README (S-WS12CONFA-004, S-WS12CONFA-012) |
| qwen/qwen3-asr-0.6b | keyword_prompting | merged | context biasing: free-text context placed in the system prompt is used as background kn... | technical report SFT section (S-WS12CONFA-011, S-WS07-053) |
| qwen/qwen3-asr-0.6b | notes | merged | WS10 ID-018 caveat: 'word' timestamps need the separate Qwen3-ForcedAligner-0.6B (11 la... | WS01C + WS02 notes merged |
| google/chirp_3 | name | kept | Chirp 3: Transcription (Cloud Speech-to-Text V2) | official name 'Chirp 3: Transcription' (S-WS12CONFA-026) |
| google/chirp_3 | developer | kept | Google | same organisation |
| google/chirp_3 | category | kept | dedicated-asr | rule 2: ASR model with optional diarization -> dedicated-asr + native_diarization 'yes' (S-WS12CONFA-026) |
| google/chirp_3 | commercial_use | kept | yes | commercial cloud API (S-WS01A-046) |
| google/chirp_3 | language_detection | kept | yes | 'provides diarization and automatic language detection' (S-WS12CONFA-026) |
| google/chirp_3 | punctuation_casing | kept | yes | automatic punctuation and capitalization GA (S-WS12CONFA-026) |
| google/chirp_3 | keyword_prompting | kept | PhraseSet adaptation (1,000 phrases per request; boost values ignored); custom prompt (... | PhraseSet adaptation GA, up to 1,000 phrases, boost ignored; custom prompt Preview (S-WS12CONFA-026) |
| google/chirp_3 | diarization_notes | merged | Recognize and BatchRecognize only, not StreamingRecognize (chirp_3 itself supports Stre... | WS01A + WS05 texts merged |
| microsoft/phi-4-multimodal-instruct | openness | other | open-source | brief s2.4: MIT weights (Hub tag, S-WS12CONFA-005) + MIT modelling code in the repo (S-WS09-231); WS09 'licence-OSI' |
| microsoft/phi-4-multimodal-instruct | version | merged | Hugging Face revision 93f923e1a772 (last modified 2025-12-10); Microsoft Foundry version 2 | Hub API re-checked 2026-12-14 (S-WS12CONFA-005); Foundry (S-WS01C-060) |
| microsoft/phi-4-multimodal-instruct | release_date | kept | 2025-02 | card 'Release date: February 2025' (S-WS12CONFA-005); WS02's 2025-02-24 is the Hub createdAt, not a vendor date |
| microsoft/phi-4-multimodal-instruct | architecture | merged | Multimodal transformer (text, image and audio inputs): pretrained Phi-4-Mini-Instruct b... | card Model section + vLLM LoRA instructions (S-WS12CONFA-005) |
| microsoft/phi-4-multimodal-instruct | license_weights | other | MIT | Hub tag + LICENSE (S-WS12CONFA-005, S-WS09-231); format only |
| microsoft/phi-4-multimodal-instruct | keyword_prompting | kept | prompt | same fact (free-form prompt) |
| microsoft/phi-4-multimodal-instruct | confidence | other | medium | card re-verified 2026-12-14 (S-WS12CONFA-005) |
| microsoft/phi-4-multimodal-instruct | notes | merged | gated: no. release_date = card 'Release date: February 2025' (S-WS02-043, re-checked S-... | WS01C + WS02 notes merged |
| coherelabs/cohere-transcribe-2.0-nano | openness | other | open-source | REVISED by WS12 conflict review 2026-12-14, see conflict-review.md: shard A kept open-weight (card wording; no code in the HF repo; WS09 code licence NIV, S-WS12CONFA-006, S-WS09-114). Nano config model_type cohere_asr_v2 (S-WS12CONFA-027) = the Apache-2.0 Transformers code co-authored by Cohere (S-WS12CONFC-004), same basis as the sibling coherelabs/cohere-transcribe-2.0 (shard C) |
| coherelabs/cohere-transcribe-2.0-nano | version | merged | cohere-transcribe-2.0-nano (Hugging Face revision bb5db01cc629, last modified 2026-12-11) | Hub API re-checked 2026-12-14 (S-WS12CONFA-006) |
| coherelabs/cohere-transcribe-2.0-nano | parameters | merged | 450M (card and Cohere docs; 456M in Hub safetensors) | card '450M' + Hub 456,018,823 (S-WS12CONFA-006, S-WS01C-112) |
| coherelabs/cohere-transcribe-2.0-nano | license_weights | other | Apache-2.0 | Hub tag (S-WS12CONFA-006); format only |
| coherelabs/cohere-transcribe-2.0-nano | languages | merged | 14 (ar, de, el, en, es, fr, it, ja, ko, nl, pl, pt, vi, zh) | Hub language tags + card (S-WS12CONFA-006); count unchanged |
| coherelabs/cohere-transcribe-2.0-nano | notes | merged | Added in the WS10 audit (ID-006) for the Cohere own-API route and merged with WS02's re... | WS01C + WS02 notes merged |

## WS12 conflict review edits (2026-12-14)

The adversarial review (`data/reconcile/conflict-review.md`) changed this shard's overrides as follows. Fields marked `new` were not in conflicts.json; they are consequences of decisions above.

| model | field | decision | final value (short) | evidence |
|---|---|---|---|---|
| m-bain/whisperx | weights_available | other (review) | true | See the WhisperX section; consistent with the other open cascades; avoids a false exclusion from the local boards (S-WS12CONFA-014) |
| m-bain/whisperx | weights_url | new (review) | https://github.com/m-bain/whisperX (no weights of its own; third-party downloads listed) | README (S-WS12CONFA-014), alignment.py (S-WS06-401) |
| m-bain/whisperx | native_diarization | new (review) | yes | built-in optional --diarize stage using pyannote community-1 (S-WS12CONFA-014); consistent with category asr+diarization-service |
| m-bain/whisperx | notes | merged (review) | decision sentences rewritten for weights_available / native_diarization | all earlier facts kept |
| coherelabs/cohere-transcribe-2.0-nano | openness | other (review) | open-source | S-WS12CONFA-027, S-WS12CONFC-004; aligned with coherelabs/cohere-transcribe-2.0 |
| coherelabs/cohere-transcribe-2.0-nano | license_code | new (review) | Apache-2.0 (Transformers cohere_asr_v2, Cohere + HF) | S-WS12CONFC-004, S-WS12CONFA-027; was null |
| coherelabs/cohere-transcribe-2.0-nano | notes | merged (review) | WS12 openness sentence rewritten | earlier facts kept |
| mistralai/voxtral-mini-4b-realtime-2602 | license_code | new (review) | Apache-2.0 (mistralai/mistral-common) | supports the open-source decision; S-WS09-073 (GitHub licence API re-checked 2026-12-14); was null |
| qwen/qwen3-asr-0.6b | license_code | new (review) | Apache-2.0 (QwenLM/Qwen3-ASR) | supports the open-source decision; S-WS09-036 (GitHub licence API re-checked 2026-12-14); was null |
| microsoft/phi-4-multimodal-instruct | license_code | new (review) | MIT (modelling code in the HF repo) | supports the open-source decision; S-WS09-231 (Hub API re-checked 2026-12-14: licence mit, modeling_phi4mm.py in the repo); was null |
